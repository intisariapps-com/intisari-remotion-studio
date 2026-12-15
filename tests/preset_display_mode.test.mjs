import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDisplayModeLayout,
  normalizePresetDisplayMode,
} from '../src/utils/presetDisplayMode.ts';

describe('PresetDisplayMode Non-Blocking Layout Suite (TDD Isolation)', () => {
  it('normalizePresetDisplayMode mengembalikan fullscreen untuk input kosong/invalid dan menerima mode valid', () => {
    assert.equal(normalizePresetDisplayMode(undefined), 'fullscreen');
    assert.equal(normalizePresetDisplayMode(null), 'fullscreen');
    assert.equal(normalizePresetDisplayMode('unknown-mode'), 'fullscreen');
    assert.equal(normalizePresetDisplayMode('fullscreen'), 'fullscreen');
    assert.equal(normalizePresetDisplayMode('split-left-media'), 'split-left-media');
    assert.equal(normalizePresetDisplayMode('floating-card'), 'floating-card');
  });

  it('computeDisplayModeLayout split-left-media (16:9) menjaga media kiri dan kartu preset kanan proporsional dalam kanvas', () => {
    const layout = computeDisplayModeLayout('split-left-media', 1920, 1080);
    assert.equal(layout.mode, 'split-left-media');
    assert.ok(layout.presetScale > 0.35 && layout.presetScale < 0.75, `Skala tak wajar: ${layout.presetScale}`);
    assert.ok(layout.mediaBox.x >= 0 && layout.mediaBox.width > 600);
    assert.ok(layout.presetBox.x >= layout.mediaBox.x + layout.mediaBox.width);
    assert.ok(layout.presetBox.x + layout.presetBox.width <= 1920);
    assert.ok(layout.presetBox.y >= 0 && layout.presetBox.y + layout.presetBox.height <= 1080);
  });

  it('computeDisplayModeLayout floating-card (16:9) menempatkan kartu PiP di sudut kanan-bawah tanpa keluar kanvas', () => {
    const layout = computeDisplayModeLayout('floating-card', 1920, 1080);
    assert.equal(layout.mode, 'floating-card');
    assert.equal(layout.mediaBox.width, 1920);
    assert.equal(layout.mediaBox.height, 1080);
    assert.ok(layout.presetScale > 0.3 && layout.presetScale < 0.6);
    assert.ok(layout.presetBox.x > 800, 'Floating card harus di sisi kanan');
    assert.ok(layout.presetBox.y > 350, 'Floating card harus di zona bawah');
    assert.ok(layout.presetBox.x + layout.presetBox.width <= 1920);
    assert.ok(layout.presetBox.y + layout.presetBox.height <= 1080);
  });

  it('computeDisplayModeLayout kompatibel dengan kanvas vertikal 9:16 (1080x1920) tanpa NaN atau overflow', () => {
    for (const mode of ['split-left-media', 'floating-card']) {
      const layout = computeDisplayModeLayout(mode, 1080, 1920);
      for (const num of [
        layout.presetScale,
        layout.mediaBox.x,
        layout.mediaBox.y,
        layout.mediaBox.width,
        layout.mediaBox.height,
        layout.presetBox.x,
        layout.presetBox.y,
        layout.presetBox.width,
        layout.presetBox.height,
      ]) {
        assert.ok(Number.isFinite(num) && num >= 0, `Nilai invalid ${num} pada mode ${mode}`);
      }
      assert.ok(layout.presetBox.x + layout.presetBox.width <= 1080.5);
      assert.ok(layout.presetBox.y + layout.presetBox.height <= 1920.5);
    }
  });
});
