/**
 * Pure logic untuk validasi, Import Sandbox Guard, code generation Auto-Registry,
 * dan sinkronisasi katalog untuk Terminal ZIP Preset Bundle Installer (`npm run install:preset`).
 * Dirancang 100% murni tanpa I/O langsung agar mudah diuji secara terisolasi lewat Node TDD.
 */

export const VALID_PRESET_CATEGORIES = new Set([
  'hook',
  'split-screen',
  'editorial',
  'data-viz',
  'map-callout',
  'clock-time',
]);

export interface NormalizedPresetMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  bestFor: string;
  componentName: string;
  fileName: string;
  durationInFrames: number;
  thumbnailFrame: number;
  sampleProps: Record<string, unknown>;
}

export interface PresetMetaValidationResult {
  valid: boolean;
  errors: string[];
  normalized: NormalizedPresetMeta;
}

export interface TsxAuditResult {
  valid: boolean;
  errors: string[];
  imports: string[];
}

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PASCAL_RE = /^[A-Z][A-Za-z0-9]*$/;

export const validatePresetMeta = (
  raw: unknown,
  existingIds: ReadonlySet<string>,
): PresetMetaValidationResult => {
  const errors: string[] = [];
  const obj = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;

  const id = String(obj.id ?? '').trim();
  const name = String(obj.name ?? '').trim();
  const category = String(obj.category ?? '').trim();
  const description = String(obj.description ?? '').trim();
  const bestFor = String(obj.bestFor ?? '').trim();
  const componentName = String(obj.componentName ?? '').trim();
  const rawDuration = Number(obj.durationInFrames ?? 150);
  const durationInFrames = Number.isFinite(rawDuration) && rawDuration >= 30 ? Math.round(rawDuration) : 150;
  const rawThumb = Number(obj.thumbnailFrame ?? Math.round(durationInFrames * 0.7));
  const thumbnailFrame =
    Number.isFinite(rawThumb) && rawThumb >= 0 && rawThumb < durationInFrames
      ? Math.round(rawThumb)
      : Math.max(0, Math.round(durationInFrames * 0.7));

  if (!id || !KEBAB_RE.test(id)) {
    errors.push(`Field 'id' harus format kebab-case valid (contoh: 'tectonic-strata-uplift'), ditemukan: '${id}'.`);
  } else if (existingIds.has(id)) {
    errors.push(`Preset ID '${id}' sudah terdaftar di katalog/installedPresets.`);
  }

  if (!name) {
    errors.push("Field 'name' wajib diisi.");
  }
  if (!VALID_PRESET_CATEGORIES.has(category)) {
    errors.push(
      `Field 'category' tidak valid: '${category}'. Kategori resmi: ${Array.from(VALID_PRESET_CATEGORIES).join(', ')}.`,
    );
  }
  if (!description) {
    errors.push("Field 'description' wajib diisi.");
  }
  if (!bestFor) {
    errors.push("Field 'bestFor' wajib diisi.");
  }
  if (!componentName || !PASCAL_RE.test(componentName)) {
    errors.push(`Field 'componentName' harus format PascalCase valid (contoh: 'MyCustomScene'), ditemukan: '${componentName}'.`);
  }

  const hasValidSampleProps =
    obj.sampleProps !== null && typeof obj.sampleProps === 'object' && !Array.isArray(obj.sampleProps);
  if (!hasValidSampleProps) {
    errors.push("Field 'sampleProps' wajib berupa object JSON (boleh {} bila semua props opsional).");
  }

  const rawFileName = String(obj.fileName ?? `${componentName || 'CustomPreset'}.tsx`).trim();
  const fileName = rawFileName.endsWith('.tsx') ? rawFileName : `${rawFileName}.tsx`;

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      id,
      name,
      category,
      description,
      bestFor,
      componentName,
      fileName,
      durationInFrames,
      thumbnailFrame,
      sampleProps: hasValidSampleProps ? (obj.sampleProps as Record<string, unknown>) : {},
    },
  };
};

const isAllowedImportSpecifier = (spec: string): boolean => {
  if (spec === 'react' || spec === 'remotion' || spec === 'lucide-react') {
    return true;
  }
  if (spec.startsWith('@remotion/')) {
    return true;
  }
  if (
    spec === '../../presets/sdk' ||
    spec === '../../presets/sdk.tsx' ||
    spec === '../common/SceneIcon' ||
    spec.startsWith('../../utils/')
  ) {
    return true;
  }
  return false;
};

const FORBIDDEN_RUNTIME_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'eval()', regex: /\beval\s*\(/ },
  { label: 'new Function()', regex: /\bnew\s+Function\s*\(/ },
  { label: 'fetch()', regex: /\bfetch\s*\(/ },
  { label: 'XMLHttpRequest', regex: /\bXMLHttpRequest\b/ },
  { label: 'process.env', regex: /\bprocess\.env\b/ },
  { label: 'require()', regex: /\brequire\s*\(/ },
  { label: 'dangerouslySetInnerHTML', regex: /\bdangerouslySetInnerHTML\b/ },
];

export const auditPresetTsxSource = (source: string, expectedComponentName: string): TsxAuditResult => {
  const errors: string[] = [];
  const imports: string[] = [];
  const text = String(source ?? '');

  if (!text.trim()) {
    return { valid: false, errors: ['Kode sumber .tsx kosong.'], imports };
  }

  const importRegex = /(?:import\s+(?:type\s+)?[\s\S]*?\s+from\s+|import\s+)['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = importRegex.exec(text)) !== null) {
    const spec = match[1].trim();
    imports.push(spec);
    if (!isAllowedImportSpecifier(spec)) {
      errors.push(
        `Import terlarang/tidak dikenal '${spec}'. Hanya diizinkan: react, remotion, @remotion/*, ../../presets/sdk, ../common/SceneIcon, ../../utils/*.`,
      );
    }
  }

  for (const rule of FORBIDDEN_RUNTIME_PATTERNS) {
    if (rule.regex.test(text)) {
      errors.push(`Pola runtime terlarang terdeteksi: ${rule.label} (Import Sandbox Guard).`);
    }
  }

  const escapedName = expectedComponentName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const namedExportRe = new RegExp(
    `export\\s+(?:const|function|class)\\s+${escapedName}\\b|export\\s*\\{[^}]*\\b${escapedName}\\b[^}]*\\}`,
  );
  if (!namedExportRe.test(text)) {
    errors.push(
      `Komponen yang diharapkan 'export const ${expectedComponentName}' (named export) tidak ditemukan pada berkas .tsx.`,
    );
  }

  return { valid: errors.length === 0, errors, imports };
};

const quoteSingle = (value: string): string =>
  `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ')}'`;

export const generateInstalledPresetsMetaSource = (
  entries: ReadonlyArray<NormalizedPresetMeta>,
): string => {
  const sorted = [...entries].sort((a, b) => a.id.localeCompare(b.id));
  const metaItems = sorted
    .map((e) => {
      const previewVideo = `presets-gallery/${e.category}/${e.id}.mp4`;
      const thumbnail = `presets-gallery/${e.category}/${e.id}.png`;
      const componentPath = `src/components/presets/${e.fileName}`;
      return [
        '  {',
        `    id: ${quoteSingle(e.id)},`,
        `    name: ${quoteSingle(e.name)},`,
        `    category: ${quoteSingle(e.category)},`,
        `    description: ${quoteSingle(e.description)},`,
        `    bestFor: ${quoteSingle(e.bestFor)},`,
        `    durationInFrames: ${e.durationInFrames},`,
        `    thumbnailFrame: ${e.thumbnailFrame},`,
        `    previewVideo: ${quoteSingle(previewVideo)},`,
        `    thumbnail: ${quoteSingle(thumbnail)},`,
        `    componentPath: ${quoteSingle(componentPath)},`,
        `    componentName: ${quoteSingle(e.componentName)},`,
        '  },',
      ].join('\n');
    })
    .join('\n');

  const samplePropsEntries = sorted
    .map((e) => `  ${quoteSingle(e.id)}: ${JSON.stringify(e.sampleProps, null, 2).replace(/\n/g, '\n  ')},`)
    .join('\n');

  return [
    '/**',
    ' * AUTO-GENERATED FILE — Dikelola otomatis oleh `scripts/install_preset_bundle.mjs`.',
    ' * Berisi metadata murni (Pure TS tanpa JSX) untuk preset kustom yang dipasang lewat `npm run install:preset`.',
    ' */',
    "import type { PresetCategory } from './registry';",
    '',
    'export interface InstalledPresetMetaEntry {',
    '  id: string;',
    '  name: string;',
    '  category: PresetCategory;',
    '  description: string;',
    '  bestFor: string;',
    '  durationInFrames: number;',
    '  thumbnailFrame: number;',
    '  previewVideo: string;',
    '  thumbnail: string;',
    '  componentPath: string;',
    '  componentName: string;',
    '}',
    '',
    sorted.length > 0
      ? `export const INSTALLED_PRESETS_META: ReadonlyArray<InstalledPresetMetaEntry> = [\n${metaItems}\n];`
      : 'export const INSTALLED_PRESETS_META: ReadonlyArray<InstalledPresetMetaEntry> = [];',
    '',
    sorted.length > 0
      ? `export const INSTALLED_PRESET_SAMPLE_PROPS: Record<string, Record<string, unknown>> = {\n${samplePropsEntries}\n};`
      : 'export const INSTALLED_PRESET_SAMPLE_PROPS: Record<string, Record<string, unknown>> = {};',
    '',
  ].join('\n');
};

export const generateInstalledPresetsComponentsSource = (
  entries: ReadonlyArray<NormalizedPresetMeta>,
): string => {
  const sorted = [...entries].sort((a, b) => a.id.localeCompare(b.id));
  const importLines = sorted
    .map((e) => {
      const baseName = e.fileName.replace(/\.tsx?$/i, '');
      return `import { ${e.componentName} } from '../components/presets/${baseName}';`;
    })
    .join('\n');

  const mapLines = sorted
    .map((e) => `  ${quoteSingle(e.id)}: ${e.componentName},`)
    .join('\n');

  return [
    '/**',
    ' * AUTO-GENERATED FILE — Dikelola otomatis oleh `scripts/install_preset_bundle.mjs`.',
    ' * Memetakan ID preset kustom ke komponen React untuk StoryboardPresetRenderer & PresetPreviewItem.',
    ' */',
    "import type React from 'react';",
    ...(importLines ? [importLines] : []),
    '',
    sorted.length > 0
      ? `export const INSTALLED_PRESET_COMPONENTS: Record<string, React.ComponentType<any>> = {\n${mapLines}\n};`
      : 'export const INSTALLED_PRESET_COMPONENTS: Record<string, React.ComponentType<any>> = {};',
    '',
  ].join('\n');
};

export const buildCatalogMarkdownRow = (entry: NormalizedPresetMeta): string => {
  const thumb = `presets-gallery/${entry.category}/${entry.id}.png`;
  const video = `presets-gallery/${entry.category}/${entry.id}.mp4`;
  const desc = entry.description.replace(/\|/g, '/');
  const best = entry.bestFor.replace(/\|/g, '/');
  return `| \`${entry.id}\` | **${entry.name}** | ![${entry.id}](${thumb}) | [MP4](${video}) | ${desc} *Cocok untuk:* ${best} |`;
};

export const patchPluginOfficialPresetsSource = (
  pythonSource: string,
  newIds: ReadonlyArray<string>,
): { changed: boolean; content: string; addedIds: string[] } => {
  const match = pythonSource.match(/(OFFICIAL_PRESETS\s*:\s*Set\[str\]\s*=\s*\{)([\s\S]*?)(\n\})/);
  if (!match) {
    return { changed: false, content: pythonSource, addedIds: [] };
  }
  const existingBody = match[2];
  const addedIds = newIds.filter((id) => !existingBody.includes(`"${id}"`) && !existingBody.includes(`'${id}'`));
  if (addedIds.length === 0) {
    return { changed: false, content: pythonSource, addedIds: [] };
  }
  const insertion = addedIds.map((id) => `\n    "${id}",`).join('');
  const updated = pythonSource.replace(match[0], `${match[1]}${existingBody}${insertion}${match[3]}`);
  return { changed: true, content: updated, addedIds };
};
