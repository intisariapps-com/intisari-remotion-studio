import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_CATEGORIES,
  PRESET_REGISTRY,
  findPendingProposedPresets,
  getPresetById,
  getPresetsByCategory,
} from '../src/presets/registry.ts';
import { INSTALLED_PRESETS_META } from '../src/presets/installedPresetsMeta.ts';

describe('Public Preset Registry Integrity Suite (TDD Isolation)', () => {
  it('Memiliki seluruh preset resmi dalam 6 kategori baku tanpa duplikasi ID dan format kebab-case valid', () => {
    assert.equal(PRESET_CATEGORIES.length, 6);
    assert.equal(PRESET_REGISTRY.length, 35 + INSTALLED_PRESETS_META.length);
    assert.ok(getPresetById('split-quote'), 'Preset split-quote wajib terdaftar');
    assert.ok(getPresetById('split-stat-quote'), 'Preset split-stat-quote wajib terdaftar');
    assert.equal(getPresetById('split-stat-quote')?.category, 'split-screen');
    assert.ok(getPresetById('corner-glass-checklist'), 'Preset corner-glass-checklist wajib terdaftar');
    assert.equal(getPresetById('corner-glass-checklist')?.category, 'editorial');
    assert.ok(getPresetById('chapter-corner-stamp'), 'Preset chapter-corner-stamp wajib terdaftar');
    assert.equal(getPresetById('chapter-corner-stamp')?.category, 'hook');
    assert.ok(getPresetById('split-metric-bars'), 'Preset split-metric-bars wajib terdaftar');
    assert.equal(getPresetById('split-metric-bars')?.category, 'data-viz');
    assert.ok(getPresetById('chapter-title-card'), 'Preset chapter-title-card wajib terdaftar');
    assert.ok(getPresetById('price-surge-card'), 'Preset price-surge-card wajib terdaftar');
    assert.ok(getPresetById('survival-hud-bars'), 'Preset survival-hud-bars wajib terdaftar');
    assert.ok(getPresetById('breaking-news-chyron'), 'Preset breaking-news-chyron wajib terdaftar');
    assert.ok(getPresetById('domino-cascade'), 'Preset domino-cascade wajib terdaftar');
    assert.ok(getPresetById('kinetic-center-title'), 'Preset kinetic-center-title wajib terdaftar');
    assert.ok(getPresetById('chat-message-thread'), 'Preset chat-message-thread wajib terdaftar');
    assert.ok(getPresetById('split-checklist'), 'Preset split-checklist wajib terdaftar');
    assert.ok(getPresetById('funnel-drop-viz'), 'Preset funnel-drop-viz wajib terdaftar');
    assert.ok(getPresetById('payslip-deduction-card'), 'Preset payslip-deduction-card wajib terdaftar');
    assert.ok(getPresetById('evidence-board-strings'), 'Preset evidence-board-strings wajib terdaftar');
    assert.ok(getPresetById('milestone-ladder-climb'), 'Preset milestone-ladder-climb wajib terdaftar');
    assert.ok(getPresetById('risk-gauge-needle'), 'Preset risk-gauge-needle wajib terdaftar');
    assert.ok(getPresetById('split-before-after-wipe'), 'Preset split-before-after-wipe wajib terdaftar');
    assert.ok(getPresetById('elevator-dispatch-router'), 'Preset elevator-dispatch-router wajib terdaftar');

    const clockPresets = getPresetsByCategory('clock-time');
    assert.ok(clockPresets.length >= 6);

    const validCategoryIds = new Set(PRESET_CATEGORIES.map((c) => c.id));
    const ids = new Set();

    for (const preset of PRESET_REGISTRY) {
      assert.match(preset.id, /^[a-z0-9-]+$/, `ID "${preset.id}" harus kebab-case`);
      assert.equal(ids.has(preset.id), false, `ID duplikat ditemukan: ${preset.id}`);
      assert.equal(validCategoryIds.has(preset.category), true, `Kategori tidak valid: ${preset.category}`);
      ids.add(preset.id);
    }
  });

  it('Setiap preset memiliki path previewVideo & thumbnail berbasis subfolder kategori di presets-gallery/<category>/', () => {
    for (const preset of PRESET_REGISTRY) {
      assert.equal(preset.previewVideo, `presets-gallery/${preset.category}/${preset.id}.mp4`);
      assert.equal(preset.thumbnail, `presets-gallery/${preset.category}/${preset.id}.png`);
      assert.ok(preset.durationInFrames >= 90, `${preset.id} minimal 3 detik (90 frames)`);
      assert.ok(
        preset.thumbnailFrame > 0 && preset.thumbnailFrame < preset.durationInFrames,
        `${preset.id} thumbnailFrame harus di dalam rentang durasi`
      );
      assert.ok(preset.description.length > 20, `${preset.id} harus punya deskripsi jelas`);
      assert.ok(preset.bestFor.length > 15, `${preset.id} harus punya rekomendasi bestFor`);
    }
  });

  it('getPresetById mengembalikan entri yang tepat dan undefined untuk ID tidak dikenal', () => {
    const feed = getPresetById('split-feed');
    assert.equal(feed?.name, 'Split-Screen Social Feed / Alert Log');
    assert.equal(getPresetById('non-existent-preset'), undefined);
  });

  it('findPendingProposedPresets hanya mengembalikan usulan blueprint yang belum ada di PRESET_REGISTRY', () => {
    assert.deepEqual(findPendingProposedPresets(undefined), []);
    const pending = findPendingProposedPresets([
      { id: 'domino-cascade', targetSceneId: 'ADEGAN_05' },
      { id: 'custom-orbit-map', targetSceneId: 'ADEGAN_12' },
      { id: '   ', targetSceneId: 'ADEGAN_14' },
    ]);
    assert.equal(pending.length, 1);
    assert.equal(pending[0].id, 'custom-orbit-map');
    assert.equal(pending[0].targetSceneId, 'ADEGAN_12');
  });
});
