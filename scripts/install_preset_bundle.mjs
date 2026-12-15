/**
 * Terminal ZIP Preset Bundle Auto-Installer (`npm run install:preset`).
 * Memasang 1 atau lebih preset animasi `.tsx` + `preset.meta.json` (dari file .zip atau folder
 * buatan Gemini Web / Claude Web), menjalankan Import Sandbox Guard, Atomic Snapshot & Rollback
 * atas `npx tsc --noEmit` & `npm test`, menyinkronkan katalog, dan merender preview 5 detik.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

import { PRESET_REGISTRY } from '../src/presets/registry.ts';
import {
  INSTALLED_PRESETS_META,
  INSTALLED_PRESET_SAMPLE_PROPS,
} from '../src/presets/installedPresetsMeta.ts';
import {
  auditPresetTsxSource,
  buildCatalogMarkdownRow,
  generateInstalledPresetsComponentsSource,
  generateInstalledPresetsMetaSource,
  patchPluginOfficialPresetsSource,
  validatePresetMeta,
} from '../src/utils/presetBundleInstaller.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_PLUGIN_DIR =
  process.env.REMOTION_PLUGIN_DIR ||
  path.join(REPO_ROOT, 'plugin', 'remotion-effects-director');

function parseArgs(argv) {
  const opts = {
    from: '',
    episodeDir: '',
    pluginDir: DEFAULT_PLUGIN_DIR,
    skipRender: false,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--from' && argv[i + 1]) {
      opts.from = argv[++i];
    } else if (arg.startsWith('--from=')) {
      opts.from = arg.slice('--from='.length);
    } else if (arg === '--episode-dir' && argv[i + 1]) {
      opts.episodeDir = argv[++i];
    } else if (arg.startsWith('--episode-dir=')) {
      opts.episodeDir = arg.slice('--episode-dir='.length);
    } else if (arg === '--plugin-dir' && argv[i + 1]) {
      opts.pluginDir = argv[++i];
    } else if (arg === '--skip-render') {
      opts.skipRender = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    }
  }
  return opts;
}

function extractZipToTemp(zipPath) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'remotion_preset_bundle_'));
  const pyCode = [
    'import sys, zipfile',
    'with zipfile.ZipFile(sys.argv[1], "r") as zf:',
    '    zf.extractall(sys.argv[2])',
  ].join('\n');
  const res = spawnSync('python', ['-c', pyCode, zipPath, tempDir], {
    encoding: 'utf-8',
  });
  if (res.status !== 0) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    throw new Error(`Gagal mengekstrak ZIP '${zipPath}': ${res.stderr || res.stdout}`);
  }
  return tempDir;
}

function findFilesRecursive(dir, targetName, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__MACOSX' || entry.name === '__pycache__' || entry.name === 'node_modules') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findFilesRecursive(full, targetName, results);
    } else if (entry.isFile() && entry.name.toLowerCase() === targetName.toLowerCase()) {
      results.push(full);
    }
  }
  return results;
}

function runCommand(cmd, args) {
  const isWin = process.platform === 'win32';
  const executable = isWin && (cmd === 'npm' || cmd === 'npx') ? `${cmd}.cmd` : cmd;
  return spawnSync(executable, args, {
    cwd: REPO_ROOT,
    encoding: 'utf-8',
    shell: isWin && executable.endsWith('.cmd'),
  });
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.from) {
    console.error('❌ Argumen wajib: --from "<path_file.zip_atau_folder>"');
    console.error('   Contoh: npm run install:preset -- --from "./downloads/Episode_remotion_bundle.zip"');
    process.exit(1);
  }

  const sourcePath = path.resolve(opts.from);
  if (!fs.existsSync(sourcePath)) {
    console.error(`❌ Sumber tidak ditemukan: ${sourcePath}`);
    process.exit(1);
  }

  let tempExtractDir = null;
  const snapshots = new Map();
  const createdFiles = [];

  const rollback = () => {
    for (const filePath of createdFiles) {
      if (fs.existsSync(filePath)) {
        fs.rmSync(filePath, { force: true });
      }
    }
    for (const [filePath, prevContent] of snapshots.entries()) {
      fs.writeFileSync(filePath, prevContent, 'utf-8');
    }
  };

  try {
    let scanRoot = sourcePath;
    if (fs.statSync(sourcePath).isFile()) {
      if (!sourcePath.toLowerCase().endsWith('.zip')) {
        throw new Error('Berkas sumber harus berupa arsip .zip atau folder preset.');
      }
      console.log(`📦 Mengekstrak ZIP preset bundle: ${path.basename(sourcePath)}`);
      tempExtractDir = extractZipToTemp(sourcePath);
      scanRoot = tempExtractDir;
    }

    const metaFiles = findFilesRecursive(scanRoot, 'preset.meta.json');
    const bundledEffectsFiles = findFilesRecursive(scanRoot, 'storyboard_effects.json');
    if (metaFiles.length === 0) {
      throw new Error('Tidak ditemukan berkas preset.meta.json di dalam sumber bundle.');
    }

    const existingIds = new Set(PRESET_REGISTRY.map((p) => p.id));
    const batchIds = new Set();
    const validatedItems = [];
    const allErrors = [];

    for (const metaPath of metaFiles) {
      const folder = path.dirname(metaPath);
      const rawMeta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
      const metaCheck = validatePresetMeta(rawMeta, new Set([...existingIds, ...batchIds]));
      if (!metaCheck.valid) {
        allErrors.push(`[${path.basename(folder)}] ${metaCheck.errors.join(' | ')}`);
        continue;
      }
      const norm = metaCheck.normalized;
      let tsxPath = path.join(folder, norm.fileName);
      if (!fs.existsSync(tsxPath)) {
        const tsxCandidates = fs.readdirSync(folder).filter((f) => f.endsWith('.tsx'));
        if (tsxCandidates.length === 1) {
          tsxPath = path.join(folder, tsxCandidates[0]);
          norm.fileName = `${norm.componentName}.tsx`;
        } else {
          allErrors.push(`[${norm.id}] Berkas komponen '${norm.fileName}' tidak ditemukan di ${folder}.`);
          continue;
        }
      }

      const tsxSource = fs.readFileSync(tsxPath, 'utf-8');
      const audit = auditPresetTsxSource(tsxSource, norm.componentName);
      if (!audit.valid) {
        allErrors.push(`[${norm.id}] Sandbox Guard gagal: ${audit.errors.join(' | ')}`);
        continue;
      }

      batchIds.add(norm.id);
      validatedItems.push({ meta: norm, tsxSource });
    }

    if (allErrors.length > 0) {
      console.error('❌ Validasi Preset Bundle GAGAL (0 berkas repo diubah):');
      for (const err of allErrors) {
        console.error(`   - ${err}`);
      }
      process.exit(1);
    }

    console.log(`✅ Validasi & Import Sandbox Guard LULUS untuk ${validatedItems.length} preset baru:`);
    for (const item of validatedItems) {
      console.log(`   • ${item.meta.id} (${item.meta.category}) -> ${item.meta.fileName}`);
    }
    if (bundledEffectsFiles.length > 0) {
      console.log(`   • Terdeteksi storyboard_effects.json di dalam bundle.`);
    }

    if (opts.dryRun) {
      console.log('🧪 Mode --dry-run aktif: seluruh audit lulus, tidak ada file yang ditulis.');
      process.exit(0);
    }

    // Simpan snapshot sebelum menyentuh file produksi
    const metaRegistryFile = path.join(REPO_ROOT, 'src', 'presets', 'installedPresetsMeta.ts');
    const compRegistryFile = path.join(REPO_ROOT, 'src', 'presets', 'installedPresetsComponents.ts');
    const catalogFile = path.join(REPO_ROOT, 'docs', 'PRESET_CATALOG.md');

    for (const f of [metaRegistryFile, compRegistryFile, catalogFile]) {
      if (fs.existsSync(f)) {
        snapshots.set(f, fs.readFileSync(f, 'utf-8'));
      }
    }

    // 1. Salin file .tsx preset baru
    const presetsDir = path.join(REPO_ROOT, 'src', 'components', 'presets');
    for (const item of validatedItems) {
      const destTsx = path.join(presetsDir, item.meta.fileName);
      if (fs.existsSync(destTsx)) {
        snapshots.set(destTsx, fs.readFileSync(destTsx, 'utf-8'));
      } else {
        createdFiles.push(destTsx);
      }
      fs.writeFileSync(destTsx, item.tsxSource, 'utf-8');
    }

    // 2. Regenerasi installedPresetsMeta.ts & installedPresetsComponents.ts
    const prevNormalized = INSTALLED_PRESETS_META.map((m) => ({
      id: m.id,
      name: m.name,
      category: m.category,
      description: m.description,
      bestFor: m.bestFor,
      componentName: m.componentName,
      fileName: path.basename(m.componentPath),
      durationInFrames: m.durationInFrames,
      thumbnailFrame: m.thumbnailFrame,
      sampleProps: INSTALLED_PRESET_SAMPLE_PROPS[m.id] ?? {},
    }));
    const combinedEntries = [...prevNormalized, ...validatedItems.map((i) => i.meta)];
    fs.writeFileSync(metaRegistryFile, generateInstalledPresetsMetaSource(combinedEntries), 'utf-8');
    fs.writeFileSync(compRegistryFile, generateInstalledPresetsComponentsSource(combinedEntries), 'utf-8');

    // 3. Gatekeeper TypeScript & TDD (Atomic Rollback bila gagal)
    console.log('🛡️  Menjalankan Gatekeeper: npx tsc --noEmit ...');
    const tscRes = runCommand('npx', ['tsc', '--noEmit']);
    if (tscRes.status !== 0) {
      rollback();
      console.error('❌ TypeScript Check GAGAL — Atomic Rollback selesai (repo tetap bersih):');
      console.error(tscRes.stdout || tscRes.stderr);
      process.exit(1);
    }

    console.log('🛡️  Menjalankan Gatekeeper: npm test ...');
    const testRes = runCommand('npm', ['test']);
    if (testRes.status !== 0) {
      rollback();
      console.error('❌ Unit Test GAGAL — Atomic Rollback selesai (repo tetap bersih):');
      console.error(testRes.stdout || testRes.stderr);
      process.exit(1);
    }
    console.log('✅ Gatekeeper TypeScript (0 error) & TDD (100% pass) LULUS!');

    // 4. Sinkronkan docs/PRESET_CATALOG.md
    if (fs.existsSync(catalogFile)) {
      let catalogMd = fs.readFileSync(catalogFile, 'utf-8');
      const newRows = validatedItems
        .filter((i) => !catalogMd.includes(`\`${i.meta.id}\``))
        .map((i) => buildCatalogMarkdownRow(i.meta));
      if (newRows.length > 0) {
        if (!catalogMd.includes('## Custom Installed Presets')) {
          catalogMd +=
            '\n\n---\n\n## Custom Installed Presets (via `npm run install:preset`)\n\n' +
            '| ID | Nama | Thumbnail | Preview | Deskripsi |\n' +
            '| :--- | :--- | :---: | :---: | :--- |\n';
        }
        catalogMd = `${catalogMd.trimEnd()}\n${newRows.join('\n')}\n`;
        fs.writeFileSync(catalogFile, catalogMd, 'utf-8');
        console.log(`📘 docs/PRESET_CATALOG.md diperbarui (+${newRows.length} baris).`);
      }
    }

    // 5. Sinkronkan OFFICIAL_PRESETS pada plugin lokal (opsional jika direktori tersedia)
    const pluginValidatorPath = path.join(opts.pluginDir, 'tools', 'effects_validator.py');
    if (fs.existsSync(pluginValidatorPath)) {
      const pySrc = fs.readFileSync(pluginValidatorPath, 'utf-8');
      const patched = patchPluginOfficialPresetsSource(
        pySrc,
        validatedItems.map((i) => i.meta.id),
      );
      if (patched.changed) {
        fs.writeFileSync(pluginValidatorPath, patched.content, 'utf-8');
        console.log(`🔌 Plugin lokal OFFICIAL_PRESETS tersinkron (+${patched.addedIds.join(', ')}).`);
      }
    }

    // 6. Salin storyboard_effects.json ke folder episode bila diminta
    if (opts.episodeDir && bundledEffectsFiles.length > 0 && fs.existsSync(opts.episodeDir)) {
      const destFx = path.join(opts.episodeDir, 'storyboard_effects.json');
      if (fs.existsSync(destFx)) {
        fs.copyFileSync(destFx, `${destFx}.bak`);
      }
      fs.copyFileSync(bundledEffectsFiles[0], destFx);
      console.log(`📄 storyboard_effects.json disalin ke ${destFx}`);
    }

    // 7. Render Preview 5 Detik parsial
    const onlyCsv = validatedItems.map((i) => i.meta.id).join(',');
    if (!opts.skipRender) {
      console.log(`🎬 Merender preview 5 detik untuk: ${onlyCsv} ...`);
      const renderRes = runCommand('npm', ['run', 'render:presets-gallery', '--', `--only=${onlyCsv}`]);
      if (renderRes.status !== 0) {
        console.error('⚠️  Preset terpasang & lulus TDD, namun render preview gagal:');
        console.error(renderRes.stdout || renderRes.stderr);
        process.exit(1);
      }
    }

    console.log('\n====================================================');
    console.log(`🎉 SELESAI! ${validatedItems.length} preset baru siap digunakan di Remotion Studio.`);
    console.log(`   IDs: ${onlyCsv}`);
    console.log('====================================================');
  } catch (err) {
    rollback();
    console.error(`❌ Gagal memasang preset bundle: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  } finally {
    if (tempExtractDir && fs.existsSync(tempExtractDir)) {
      fs.rmSync(tempExtractDir, { recursive: true, force: true });
    }
  }
}

main();
