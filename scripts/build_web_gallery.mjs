/**
 * CLI Pembangun Halaman Interactive Web Gallery (`npm run build:gallery`).
 * - Default: menulis `docs/gallery/index.html` (offline-ready memakai `../../presets-gallery`).
 * - Opsi `--site-dir <dir>` (dipakai GitHub Actions Pages): menulis `<dir>/index.html`
 *   dengan `mediaBasePath: './presets-gallery'` dan menyalin `presets-gallery/` ke `<dir>/presets-gallery/`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRESET_CATEGORIES, PRESET_REGISTRY } from '../src/presets/registry.ts';
import { buildWebGalleryHtml } from '../src/utils/webGalleryBuilder.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function parseSiteDir(argv) {
  const idx = argv.indexOf('--site-dir');
  if (idx !== -1 && argv[idx + 1]) {
    return path.resolve(argv[idx + 1]);
  }
  const inline = argv.find((a) => a.startsWith('--site-dir='));
  if (inline) {
    return path.resolve(inline.slice('--site-dir='.length));
  }
  return null;
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function main() {
  const siteDir = parseSiteDir(process.argv.slice(2));

  // 1. Selalu bangun docs/gallery/index.html (lokal / repo)
  const docsGalleryDir = path.join(REPO_ROOT, 'docs', 'gallery');
  fs.mkdirSync(docsGalleryDir, { recursive: true });
  const localHtml = buildWebGalleryHtml({
    presets: PRESET_REGISTRY,
    categories: PRESET_CATEGORIES,
    mediaBasePath: '../../presets-gallery',
    repoUrl: 'https://github.com/intisariapps-com/intisari-remotion-studio',
  });
  const localIndexPath = path.join(docsGalleryDir, 'index.html');
  fs.writeFileSync(localIndexPath, localHtml, 'utf-8');
  console.log(`🌐 Interactive Web Gallery (${PRESET_REGISTRY.length} presets) -> ${localIndexPath}`);

  // 2. Opsional bangun bundel deploy GitHub Pages (`--site-dir _site`)
  if (siteDir) {
    fs.mkdirSync(siteDir, { recursive: true });
    const siteHtml = buildWebGalleryHtml({
      presets: PRESET_REGISTRY,
      categories: PRESET_CATEGORIES,
      mediaBasePath: './presets-gallery',
      repoUrl: 'https://github.com/intisariapps-com/intisari-remotion-studio',
    });
    fs.writeFileSync(path.join(siteDir, 'index.html'), siteHtml, 'utf-8');
    fs.writeFileSync(path.join(siteDir, '.nojekyll'), '', 'utf-8');

    const gallerySrc = path.join(REPO_ROOT, 'presets-gallery');
    if (fs.existsSync(gallerySrc)) {
      copyDirRecursive(gallerySrc, path.join(siteDir, 'presets-gallery'));
    }
    console.log(`🚀 GitHub Pages bundle siap -> ${siteDir}`);
  }
}

main();
