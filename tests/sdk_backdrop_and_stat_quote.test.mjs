import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSplitTiltedGeometry,
  normalizeSdkBackdropMode,
  resolveSdkBackdropStyle,
} from '../src/utils/sdkBackdropStyle.ts';

describe('Visual-Aware Preset SDK Backdrop & SplitTiltedStage Suite (TDD Isolation)', () => {
  it('normalizeSdkBackdropMode menerima transparent/soft-scrim/dark-stage dan fallback aman ke dark-stage', () => {
    assert.equal(normalizeSdkBackdropMode('transparent'), 'transparent');
    assert.equal(normalizeSdkBackdropMode('soft-scrim'), 'soft-scrim');
    assert.equal(normalizeSdkBackdropMode('dark-stage'), 'dark-stage');
    assert.equal(normalizeSdkBackdropMode(undefined), 'dark-stage');
    assert.equal(normalizeSdkBackdropMode('invalid'), 'dark-stage');
  });

  it('resolveSdkBackdropStyle mode transparent menjaga brightness 1.0 tanpa scrim paksa', () => {
    const style = resolveSdkBackdropStyle('transparent');
    assert.equal(style.mode, 'transparent');
    assert.equal(style.imageBrightness, 1);
    assert.equal(style.scrimGradient, null);
    assert.equal(style.containerBackground, 'transparent');
  });

  it('resolveSdkBackdropStyle mode soft-scrim menjaga visual tetap terang (>= 0.8) dengan scrim ringan (<= 0.45)', () => {
    const style = resolveSdkBackdropStyle('soft-scrim');
    assert.equal(style.mode, 'soft-scrim');
    assert.ok(style.imageBrightness >= 0.8 && style.imageBrightness <= 1.0);
    assert.ok(style.edgeOpacity > 0 && style.edgeOpacity <= 0.45);
    assert.ok(style.scrimGradient && style.scrimGradient.includes('rgba('));
  });

  it('resolveSdkBackdropStyle mode dark-stage dengan scrimOpacity=0 tidak memaksa gelap minimum 0.4', () => {
    const style = resolveSdkBackdropStyle('dark-stage', 0);
    assert.equal(style.edgeOpacity, 0);
    assert.equal(style.scrimGradient, null);
    assert.ok(style.imageBrightness >= 0.9);
  });

  it('computeSplitTiltedGeometry menempatkan media miring +1.2deg di kanan & -1.2deg di kiri (16:9 dan 9:16)', () => {
    const right16 = computeSplitTiltedGeometry('right', 1920, 1080);
    assert.equal(right16.mediaSide, 'right');
    assert.equal(right16.tiltDeg, 1.2);
    assert.ok(right16.mediaBox.width / 1920 >= 0.54 && right16.mediaBox.width / 1920 <= 0.62);
    assert.ok(right16.mediaBox.x > right16.textBox.x + right16.textBox.width);
    assert.ok(right16.mediaBox.x + right16.mediaBox.width <= 1920);

    const left16 = computeSplitTiltedGeometry('left', 1920, 1080);
    assert.equal(left16.mediaSide, 'left');
    assert.equal(left16.tiltDeg, -1.2);
    assert.ok(left16.textBox.x > left16.mediaBox.x + left16.mediaBox.width);

    const portrait = computeSplitTiltedGeometry('right', 1080, 1920);
    for (const val of [
      portrait.mediaBox.x,
      portrait.mediaBox.y,
      portrait.mediaBox.width,
      portrait.mediaBox.height,
      portrait.textBox.x,
      portrait.textBox.y,
      portrait.textBox.width,
      portrait.textBox.height,
    ]) {
      assert.ok(Number.isFinite(val) && val >= 0);
    }
    assert.ok(portrait.mediaBox.x + portrait.mediaBox.width <= 1080.5);
    assert.ok(portrait.textBox.y + portrait.textBox.height <= 1920.5);
  });
});
