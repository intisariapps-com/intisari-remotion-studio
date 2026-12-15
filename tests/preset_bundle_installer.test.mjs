import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validatePresetMeta,
  auditPresetTsxSource,
  generateInstalledPresetsMetaSource,
  generateInstalledPresetsComponentsSource,
  buildCatalogMarkdownRow,
  patchPluginOfficialPresetsSource,
} from '../src/utils/presetBundleInstaller.ts';

test('Preset Bundle Installer Suite (TDD Isolation)', async (t) => {
  await t.test('validatePresetMeta menerima metadata valid dan menolak ID/kategori/componentName tidak valid', () => {
    const valid = validatePresetMeta(
      {
        id: 'tectonic-strata-uplift',
        name: 'Tectonic Strata Uplift',
        category: 'data-viz',
        description: 'Visualisasi pengangkatan lapisan lempeng tektonik bertahap.',
        bestFor: 'Geologi, sejarah bumi, perubahan lapisan sedimen.',
        componentName: 'TectonicStrataUpliftScene',
        durationInFrames: 150,
        thumbnailFrame: 105,
        sampleProps: {
          title: 'PENGANGKATAN TEKTONIK',
          layers: [{ label: 'Kapur', depth: '120 jt thn' }],
        },
      },
      new Set(['hero-hook-title', 'split-quote']),
    );
    assert.equal(valid.valid, true, `Unexpected errors: ${valid.errors.join('; ')}`);
    assert.equal(valid.normalized.id, 'tectonic-strata-uplift');
    assert.equal(valid.normalized.fileName, 'TectonicStrataUpliftScene.tsx');

    const bad = validatePresetMeta(
      {
        id: 'Bad_ID',
        name: '',
        category: 'unknown-cat',
        description: '',
        bestFor: '',
        componentName: 'badComponent',
        sampleProps: null,
      },
      new Set(['Bad_ID']),
    );
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.some((e) => e.toLowerCase().includes('kebab-case')));
    assert.ok(bad.errors.some((e) => e.toLowerCase().includes('kategori')));
    assert.ok(bad.errors.some((e) => e.toLowerCase().includes('pascalcase')));
    assert.ok(bad.errors.some((e) => e.toLowerCase().includes('sampleprops')));

    const dup = validatePresetMeta(
      {
        id: 'hero-hook-title',
        name: 'Duplikat',
        category: 'hook',
        description: 'Tes duplikat',
        bestFor: 'Tes',
        componentName: 'DupScene',
        sampleProps: {},
      },
      new Set(['hero-hook-title']),
    );
    assert.equal(dup.valid, false);
    assert.ok(dup.errors.some((e) => e.toLowerCase().includes('sudah terdaftar')));
  });

  await t.test('auditPresetTsxSource (Import Sandbox Guard) meloloskan SDK resmi dan menolak import/API berbahaya', () => {
    const cleanTsx = `
import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PresetCanvas, SceneIcon, clamp, easeOut, FONT_DISPLAY } from '../../presets/sdk';

export const TectonicStrataUpliftScene: React.FC<{ title?: string }> = ({ title = 'TES' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps });
  return <PresetCanvas>{title}{clamp(s)}{easeOut(0.5)}<SceneIcon icon="flame" />{FONT_DISPLAY}</PresetCanvas>;
};
export default TectonicStrataUpliftScene;
`;
    const ok = auditPresetTsxSource(cleanTsx, 'TectonicStrataUpliftScene');
    assert.equal(ok.valid, true, `Unexpected errors: ${ok.errors.join('; ')}`);

    const unsafeTsx = `
import React from 'react';
import fs from 'node:fs';
import { execSync } from 'child_process';

export const EvilScene: React.FC = () => {
  const secret = process.env.API_KEY;
  eval('1+1');
  fetch('https://example.com');
  return <div>{secret}</div>;
};
`;
    const fail = auditPresetTsxSource(unsafeTsx, 'EvilScene');
    assert.equal(fail.valid, false);
    assert.ok(fail.errors.some((e) => e.includes('node:fs')));
    assert.ok(fail.errors.some((e) => e.includes('child_process')));
    assert.ok(fail.errors.some((e) => e.toLowerCase().includes('eval')));
    assert.ok(fail.errors.some((e) => e.toLowerCase().includes('fetch')));
    assert.ok(fail.errors.some((e) => e.includes('process.env')));

    const missingExport = `
import React from 'react';
import { PresetCanvas } from '../../presets/sdk';
const LocalOnly = () => <PresetCanvas />;
`;
    const noExp = auditPresetTsxSource(missingExport, 'ExpectedScene');
    assert.equal(noExp.valid, false);
    assert.ok(noExp.errors.some((e) => e.includes('ExpectedScene')));
  });

  await t.test('generateInstalledPresetsMetaSource & ComponentsSource menghasilkan kode TS deterministik', () => {
    const entries = [
      {
        id: 'tectonic-strata-uplift',
        name: 'Tectonic Strata Uplift',
        category: 'data-viz',
        description: 'Animasi pengangkatan strata tektonik.',
        bestFor: 'Geologi dan sejarah bumi.',
        componentName: 'TectonicStrataUpliftScene',
        fileName: 'TectonicStrataUpliftScene.tsx',
        durationInFrames: 150,
        thumbnailFrame: 105,
        sampleProps: { title: 'TEKTONIK' },
      },
    ];
    const metaSrc = generateInstalledPresetsMetaSource(entries);
    assert.ok(metaSrc.includes("id: 'tectonic-strata-uplift'"));
    assert.ok(metaSrc.includes("previewVideo: 'presets-gallery/data-viz/tectonic-strata-uplift.mp4'"));
    assert.ok(metaSrc.includes('export const INSTALLED_PRESET_SAMPLE_PROPS'));

    const compSrc = generateInstalledPresetsComponentsSource(entries);
    assert.ok(compSrc.includes("import { TectonicStrataUpliftScene } from '../components/presets/TectonicStrataUpliftScene';"));
    assert.ok(compSrc.includes("'tectonic-strata-uplift': TectonicStrataUpliftScene,"));
  });

  await t.test('buildCatalogMarkdownRow & patchPluginOfficialPresetsSource menambah ID baru tanpa duplikasi', () => {
    const row = buildCatalogMarkdownRow({
      id: 'tectonic-strata-uplift',
      name: 'Tectonic Strata Uplift',
      category: 'data-viz',
      description: 'Animasi pengangkatan strata tektonik.',
      bestFor: 'Geologi',
      componentName: 'TectonicStrataUpliftScene',
      fileName: 'TectonicStrataUpliftScene.tsx',
      durationInFrames: 150,
      thumbnailFrame: 105,
      sampleProps: {},
    });
    assert.ok(row.includes('`tectonic-strata-uplift`'));
    assert.ok(row.includes('presets-gallery/data-viz/tectonic-strata-uplift.png'));

    const samplePy = `OFFICIAL_PRESETS: Set[str] = {\n    "hero-hook-title",\n    "elevator-dispatch-router",\n}\n`;
    const patched1 = patchPluginOfficialPresetsSource(samplePy, ['tectonic-strata-uplift']);
    assert.ok(patched1.changed);
    assert.ok(patched1.content.includes('"tectonic-strata-uplift",'));

    const patched2 = patchPluginOfficialPresetsSource(patched1.content, ['tectonic-strata-uplift']);
    assert.equal(patched2.changed, false);
  });
});
