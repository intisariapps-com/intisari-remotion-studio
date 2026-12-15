import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getHeroHookEndFrame,
  resolveSceneForegroundWindow,
  shouldHideCornerHud,
} from '../src/utils/emphasisSubtitleFilter.ts';

describe('Opening HeroHook Anti-Collision & Timing Precision Suite (TDD Isolation)', () => {
  it('getHeroHookEndFrame menghitung batas frame akhir HeroHook dengan aman', () => {
    assert.equal(getHeroHookEndFrame(null, 26954), 0);
    assert.equal(getHeroHookEndFrame({ style: 'none', durationInFrames: 90 }, 26954), 0);
    assert.equal(getHeroHookEndFrame({ style: 'cinematic-3tier', durationInFrames: 90 }, 26954), 90);
    assert.equal(getHeroHookEndFrame({ style: 'cinematic-3tier' }, 26954), 145);
    assert.equal(getHeroHookEndFrame({ style: 'cinematic-3tier', durationInFrames: 120 }, 60), 60);
  });

  it('shouldHideCornerHud menyembunyikan CornerHUD selama HeroHook aktif meski adegan polos', () => {
    const plainScene = {
      id: 'ADEGAN_01',
      isCover: false,
      dossierCard: null,
      quoteCard: null,
      scenePreset: null,
      overlay: null,
    };
    const cornerHud = {
      enabled: true,
      hideOnCover: true,
      hideOnSceneIds: [],
      milestones: [{ fromSceneId: 'ADEGAN_01', label: 'SD', startFrame: 30 }],
    };

    assert.equal(shouldHideCornerHud(plainScene, cornerHud, false), false);
    assert.equal(shouldHideCornerHud(plainScene, cornerHud, true), true);
  });

  it('resolveSceneForegroundWindow menunda foreground saat span cukup dan menyembunyikan saat sisa < 36 frames', () => {
    // ADEGAN_01 tunggal (30..110 = 80f), HeroHook 0..90 -> sisa 20f (< 36f) -> skip foreground agar tidak kepotong
    const shortOverlap = resolveSceneForegroundWindow(
      { startFrame: 30, endFrame: 110, durationInFrames: 80 },
      90
    );
    assert.deepEqual(shortOverlap, {
      delayFrames: 60,
      foregroundDuration: 20,
      showForeground: false,
    });

    // ADEGAN_01 -> ADEGAN_02 span (30..241 = 211f), HeroHook 0..90 -> delay 60f, tampil penuh 151f
    const spannedOverlap = resolveSceneForegroundWindow(
      { startFrame: 30, endFrame: 241, durationInFrames: 211 },
      90
    );
    assert.deepEqual(spannedOverlap, {
      delayFrames: 60,
      foregroundDuration: 151,
      showForeground: true,
    });

    // Adegan setelah HeroHook (ADEGAN_52: 6648..6894) -> tanpa delay
    const laterScene = resolveSceneForegroundWindow(
      { startFrame: 6648, endFrame: 6894, durationInFrames: 246 },
      90
    );
    assert.deepEqual(laterScene, {
      delayFrames: 0,
      foregroundDuration: 246,
      showForeground: true,
    });
  });
});
