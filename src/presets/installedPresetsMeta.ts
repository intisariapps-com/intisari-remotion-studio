/**
 * AUTO-GENERATED FILE — Dikelola otomatis oleh `scripts/install_preset_bundle.mjs`.
 * Berisi metadata murni (Pure TS tanpa JSX) untuk preset kustom yang dipasang lewat `npm run install:preset`.
 */
import type { PresetCategory } from './registry';

export interface InstalledPresetMetaEntry {
  id: string;
  name: string;
  category: PresetCategory;
  description: string;
  bestFor: string;
  durationInFrames: number;
  thumbnailFrame: number;
  previewVideo: string;
  thumbnail: string;
  componentPath: string;
  componentName: string;
}

export const INSTALLED_PRESETS_META: ReadonlyArray<InstalledPresetMetaEntry> = [
  {
    id: 'atmospheric-curtain-opacity',
    name: 'Atmospheric Curtain Opacity',
    category: 'data-viz',
    description: 'Visualisasi lapisan tirai atmosfer gelap dengan kurva opasitas dan pembacaan spektrum cahaya yang masih menembus ke permukaan.',
    bestFor: 'Fenomena atmosfer, pengaburan cahaya matahari, perubahan lingkungan tersembunyi.',
    durationInFrames: 180,
    thumbnailFrame: 120,
    previewVideo: 'presets-gallery/data-viz/atmospheric-curtain-opacity.mp4',
    thumbnail: 'presets-gallery/data-viz/atmospheric-curtain-opacity.png',
    componentPath: 'src/components/presets/AtmosphericCurtainOpacityScene.tsx',
    componentName: 'AtmosphericCurtainOpacityScene',
  },
  {
    id: 'dual-sensor-attenuation',
    name: 'Dual Sensor Attenuation',
    category: 'data-viz',
    description: 'Perbandingan dua meteran sensor radiasi (luar atmosfer vs permukaan bumi) dengan animasi penurunan intensitas cahaya ekstrem.',
    bestFor: 'Perbandingan data satelit dan permukaan, anomali radiasi, kesenjangan instrumen.',
    durationInFrames: 180,
    thumbnailFrame: 120,
    previewVideo: 'presets-gallery/data-viz/dual-sensor-attenuation.mp4',
    thumbnail: 'presets-gallery/data-viz/dual-sensor-attenuation.png',
    componentPath: 'src/components/presets/DualSensorAttenuationScene.tsx',
    componentName: 'DualSensorAttenuationScene',
  },
];

export const INSTALLED_PRESET_SAMPLE_PROPS: Record<string, Record<string, unknown>> = {
  'atmospheric-curtain-opacity': {
    "eyebrow": "ANALISIS ATMOSFER · HARI KE-19",
    "title": "TIRAI GELAP DI BALIK LANGIT",
    "surfaceLabel": "PERMUKAAN BUMI",
    "surfaceStatus": "Gelap Konstan · Cahaya Terhalang",
    "upperLabel": "LAPISAN ATAS ATMOSFER",
    "upperStatus": "Sifat Bahan Masih Berubah",
    "opacityPercent": 96,
    "accentColor": "#f59e0b"
  },
  'dual-sensor-attenuation': {
    "eyebrow": "TELEMETRI RADIASI · HARI KE-2",
    "title": "DISKRIPANSI LUAR ATMOSFER VS PERMUKAAN",
    "orbitalLabel": "LUAR ATMOSFER",
    "orbitalValue": 100,
    "orbitalUnit": "% RADIASI",
    "surfaceLabel": "PERMUKAAN BUMI",
    "surfaceValue": 3,
    "surfaceUnit": "% CAHAYA",
    "accentColor": "#f59e0b"
  },
};
