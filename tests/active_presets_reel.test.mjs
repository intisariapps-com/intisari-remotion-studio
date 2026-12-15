import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActivePresetsReel,
  EMPTY_REEL_FALLBACK_FRAMES,
  formatTimecodeSec,
} from '../src/utils/activePresetsReel.ts';

const makeScene = (overrides) => ({
  id: 'ADEGAN_01',
  index: 0,
  isCover: false,
  mediaType: 'image',
  assetPath: 'storyboard/ADEGAN_01.jpg',
  start: 0,
  end: 4,
  duration: 4,
  startFrame: 0,
  endFrame: 120,
  durationInFrames: 120,
  playbackRate: 1,
  actualVideoDurationSec: null,
  kenBurnsMode: 'zoom-in',
  cameraPreset: 'dramatic-zoom-in',
  overlay: null,
  narrative: '',
  ...overrides,
});

describe('ActiveProjectPresets Reel Builder Suite (TDD Isolation)', () => {
  it('Memadatkan hanya adegan ber-preset (melewati adegan polos, overlay-only, & absorbedBySceneId)', () => {
    const manifest = {
      fps: 30,
      totalFrames: 900,
      coverOffsetFrames: 30,
      heroHook: null,
      scenes: [
        makeScene({ id: 'ADEGAN_01', index: 0, startFrame: 0, endFrame: 120, durationInFrames: 120 }),
        makeScene({
          id: 'ADEGAN_02',
          index: 1,
          startFrame: 120,
          endFrame: 240,
          durationInFrames: 120,
          overlay: { text: 'Hanya Overlay', position: 'center', durationSec: 2 },
        }),
        makeScene({
          id: 'ADEGAN_03',
          index: 2,
          startFrame: 240,
          endFrame: 480,
          durationInFrames: 240,
          dossierCard: { sceneId: 'ADEGAN_03', topBadge: 'INFO', title: 'TES', bullets: [], bottomPill: 'OK' },
        }),
        makeScene({
          id: 'ADEGAN_04',
          index: 3,
          startFrame: 360,
          endFrame: 480,
          durationInFrames: 120,
          absorbedBySceneId: 'ADEGAN_03',
        }),
        makeScene({
          id: 'ADEGAN_05',
          index: 4,
          startFrame: 600,
          endFrame: 780,
          durationInFrames: 180,
          scenePreset: { sceneId: 'ADEGAN_05', presetId: 'elevator-dispatch-router', props: {} },
        }),
      ],
    };

    const reel = buildActivePresetsReel(manifest);
    assert.equal(reel.isEmpty, false);
    assert.equal(reel.items.length, 2);
    assert.equal(reel.items[0].sceneId, 'ADEGAN_03');
    assert.equal(reel.items[0].reelStartFrame, 0);
    assert.equal(reel.items[0].audioStartFromFrame, 210);
    assert.equal(reel.items[0].audioDelayFrames, 0);

    assert.equal(reel.items[1].sceneId, 'ADEGAN_05');
    assert.equal(reel.items[1].primaryTag, 'elevator-dispatch-router');
    assert.equal(reel.items[1].reelStartFrame, 240);
    assert.equal(reel.items[1].sourceTimecode, '00:20');
    assert.equal(reel.totalReelFrames, 420);
  });

  it('Edge Case HeroHook: memperluas durasi cover pendek (3f) ke heroHookEndFrame & mengumpulkan latar overlap', () => {
    const manifest = {
      fps: 30,
      totalFrames: 600,
      coverOffsetFrames: 3,
      heroHook: {
        style: 'cinematic-3tier',
        eyebrow: 'TEST',
        headline: 'MATAHARI TIDAK TERBIT',
        subPrefix: '',
        subHighlight: 'HARI 1',
        durationInFrames: 145,
      },
      scenes: [
        makeScene({ id: 'COVER', index: 0, isCover: true, startFrame: 0, endFrame: 3, durationInFrames: 3 }),
        makeScene({ id: 'ADEGAN_01', index: 1, startFrame: 3, endFrame: 180, durationInFrames: 177 }),
        makeScene({
          id: 'ADEGAN_02',
          index: 2,
          startFrame: 180,
          endFrame: 330,
          durationInFrames: 150,
          quoteCard: { sceneId: 'ADEGAN_02', quoteText: 'Kutipan kunci' },
        }),
      ],
    };

    const reel = buildActivePresetsReel(manifest);
    assert.equal(reel.items.length, 2);
    assert.equal(reel.items[0].isHeroHook, true);
    assert.equal(reel.items[0].durationInFrames, 145);
    assert.equal(reel.items[0].backgroundScenes.length, 2);
    assert.equal(reel.items[0].audioStartFromFrame, 0);
    assert.equal(reel.items[0].audioDelayFrames, 3);
    assert.equal(reel.items[1].reelStartFrame, 145);
    assert.equal(reel.totalReelFrames, 295);
  });

  it('Edge Case 0 Preset: mengembalikan isEmpty=true dengan fallback 90 frames dan formatTimecodeSec valid', () => {
    const reel = buildActivePresetsReel({
      fps: 30,
      totalFrames: 300,
      coverOffsetFrames: 0,
      heroHook: null,
      scenes: [makeScene({ id: 'ADEGAN_01', startFrame: 0, endFrame: 300, durationInFrames: 300 })],
    });
    assert.equal(reel.isEmpty, true);
    assert.equal(reel.items.length, 0);
    assert.equal(reel.totalReelFrames, EMPTY_REEL_FALLBACK_FRAMES);
    assert.equal(formatTimecodeSec(74.8), '01:14');
  });

  it('Memetakan sfxCues lokal (localStartFrame) ke masing-masing klip preset di reel', () => {
    const reel = buildActivePresetsReel({
      fps: 30,
      totalFrames: 600,
      coverOffsetFrames: 0,
      heroHook: null,
      audioDesign: {
        bgm: null,
        sfxCues: [
          { id: 'sfx-a', assetPath: 'audio-library/a.wav', startFrame: 297, durationInFrames: 20, volume: 0.8, reason: 'preset:split-dossier' },
          { id: 'sfx-b', assetPath: 'audio-library/b.wav', startFrame: 314, durationInFrames: 20, volume: 0.75, reason: 'preset:bullet' },
          { id: 'sfx-outside', assetPath: 'audio-library/c.wav', startFrame: 50, durationInFrames: 20, volume: 0.7, reason: 'other' },
        ],
      },
      scenes: [
        makeScene({ id: 'ADEGAN_01', index: 0, startFrame: 0, endFrame: 300, durationInFrames: 300 }),
        makeScene({
          id: 'ADEGAN_02',
          index: 1,
          startFrame: 300,
          endFrame: 500,
          durationInFrames: 200,
          dossierCard: { sceneId: 'ADEGAN_02', topBadge: 'X', title: 'Y', bullets: [], bottomPill: 'Z' },
        }),
      ],
    });

    assert.equal(reel.items.length, 1);
    assert.equal(reel.items[0].sfxCues.length, 2);
    assert.equal(reel.items[0].sfxCues[0].id, 'sfx-a');
    assert.equal(reel.items[0].sfxCues[0].localStartFrame, 0);
    assert.equal(reel.items[0].sfxCues[1].id, 'sfx-b');
    assert.equal(reel.items[0].sfxCues[1].localStartFrame, 14);
  });

  it('Opsi includeOverlays: true menyertakan adegan overlay secara kronologis dengan tag overlay:<variant>', () => {
    const manifest = {
      fps: 30,
      totalFrames: 720,
      coverOffsetFrames: 0,
      heroHook: null,
      scenes: [
        makeScene({
          id: 'ADEGAN_005',
          index: 0,
          startFrame: 0,
          endFrame: 90,
          durationInFrames: 90,
          overlay: {
            text: 'HARI KE-1',
            position: 'center',
            durationSec: 2,
            variant: 'center-time-stamp',
          },
        }),
        makeScene({
          id: 'ADEGAN_006',
          index: 1,
          startFrame: 90,
          endFrame: 270,
          durationInFrames: 180,
          scenePreset: { sceneId: 'ADEGAN_006', presetId: 'split-dossier', props: {} },
        }),
        makeScene({
          id: 'ADEGAN_011',
          index: 2,
          startFrame: 270,
          endFrame: 390,
          durationInFrames: 120,
          overlay: {
            text: 'SENSOR RUSAK?',
            position: 'center',
            durationSec: 2.4,
            variant: 'center-alert-impact',
          },
        }),
      ],
    };

    const presetsOnly = buildActivePresetsReel(manifest);
    assert.equal(presetsOnly.items.length, 1);

    const withOverlays = buildActivePresetsReel(manifest, { includeOverlays: true });
    assert.equal(withOverlays.isEmpty, false);
    assert.equal(withOverlays.items.length, 3);
    assert.equal(withOverlays.items[0].sceneId, 'ADEGAN_005');
    assert.equal(withOverlays.items[0].primaryTag, 'overlay:center-time-stamp');
    assert.equal(withOverlays.items[0].isOverlay, true);
    assert.equal(withOverlays.items[1].sceneId, 'ADEGAN_006');
    assert.equal(withOverlays.items[1].primaryTag, 'split-dossier');
    assert.equal(withOverlays.items[1].isOverlay, false);
    assert.equal(withOverlays.items[2].sceneId, 'ADEGAN_011');
    assert.equal(withOverlays.items[2].primaryTag, 'overlay:center-alert-impact');
    assert.equal(withOverlays.totalReelFrames, 390);
  });
});
