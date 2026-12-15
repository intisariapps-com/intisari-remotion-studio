import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectSceneAnimationTags,
  selectAnimatedClips,
} from '../src/utils/animatedClipsSelector.ts';

const MOCK_MANIFEST = {
  fps: 30,
  heroHook: {
    style: 'cinematic-3tier',
    eyebrow: 'BAGAIMANA JIKA',
    headline: 'MATI LISTRIK TOTAL',
    subPrefix: 'SELAMA ',
    subHighlight: '30 HARI',
    subSuffix: '?',
  },
  scenes: [
    {
      id: 'COVER',
      index: 0,
      isCover: true,
      mediaType: 'image',
      assetPath: 'storyboard/COVER.jpg',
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
      dossierCard: null,
      overlay: null,
      narrative: '',
    },
    {
      id: 'ADEGAN_001',
      index: 1,
      isCover: false,
      mediaType: 'video',
      assetPath: 'storyboard/ADEGAN_001.mp4',
      start: 4,
      end: 9,
      duration: 5,
      startFrame: 120,
      endFrame: 270,
      durationInFrames: 150,
      playbackRate: 1,
      actualVideoDurationSec: 10.01,
      kenBurnsMode: 'pan-right',
      cameraPreset: 'reveal-zoom-out',
      dossierCard: null,
      overlay: { text: '30 HARI TANPA LISTRIK', position: 'top-center', durationSec: 2.0 },
      narrative: 'Bagaimana jika listrik padam?',
    },
    {
      id: 'ADEGAN_004',
      index: 2,
      isCover: false,
      mediaType: 'image',
      assetPath: 'storyboard/ADEGAN_04.jpg',
      start: 9,
      end: 13,
      duration: 4,
      startFrame: 270,
      endFrame: 390,
      durationInFrames: 120,
      playbackRate: 1,
      actualVideoDurationSec: null,
      kenBurnsMode: 'zoom-out',
      cameraPreset: 'handheld-drift',
      dossierCard: null,
      overlay: null,
      narrative: 'Adegan polos tanpa UI.',
    },
    {
      id: 'ADEGAN_009',
      index: 3,
      isCover: false,
      mediaType: 'image',
      assetPath: 'storyboard/ADEGAN_09.jpg',
      start: 13,
      end: 18,
      duration: 5,
      startFrame: 390,
      endFrame: 540,
      durationInFrames: 150,
      playbackRate: 1,
      actualVideoDurationSec: null,
      kenBurnsMode: 'pan-left',
      cameraPreset: 'dramatic-zoom-in',
      dossierCard: {
        sceneId: 'ADEGAN_009',
        theme: 'dark-amber',
        topBadge: 'PROFIL',
        title: 'KONDISI AWAL RAKA',
        bullets: [{ icon: '🏠', text: 'Kamar kos 3x3m' }],
        bottomPill: 'STOK MINIM',
      },
      overlay: null,
      narrative: 'Kondisi awal Raka.',
    },
  ],
};

describe('Animated Clips Partial Render Selector Suite (TDD Isolation)', () => {
  it('Mode default (all-ui) memilih Hero Hook, Overlay UI, dan Dossier Card serta melewati adegan polos', () => {
    const clips = selectAnimatedClips(MOCK_MANIFEST);
    assert.equal(clips.length, 3);
    assert.deepEqual(
      clips.map((c) => c.sceneId),
      ['COVER', 'ADEGAN_001', 'ADEGAN_009']
    );
    assert.equal(clips[0].fileName, '01_COVER_heroHook.mp4');
    assert.equal(clips[0].startFrame, 0);
    assert.equal(clips[0].endFrame, 119);
    assert.equal(clips[1].fileName, '02_ADEGAN_001_overlay.mp4');
    assert.equal(clips[2].fileName, '03_ADEGAN_009_dossier.mp4');
    assert.equal(clips[2].durationSec, 5);
  });

  it('Mode --only=presets hanya memilih Hero Hook dan Dossier Card (tanpa overlay teks standar)', () => {
    const clips = selectAnimatedClips(MOCK_MANIFEST, { only: 'presets' });
    assert.equal(clips.length, 2);
    assert.deepEqual(
      clips.map((c) => c.sceneId),
      ['COVER', 'ADEGAN_009']
    );
  });

  it('Filter --scenes memilih adegan spesifik (case-insensitive) untuk revisi cepat', () => {
    const clips = selectAnimatedClips(MOCK_MANIFEST, {
      sceneIds: ['adegan_009', 'ADEGAN_004'],
    });
    assert.equal(clips.length, 2);
    assert.equal(clips[0].sceneId, 'ADEGAN_004');
    assert.equal(clips[0].primaryTag, 'custom');
    assert.equal(clips[1].sceneId, 'ADEGAN_009');
    assert.equal(clips[1].primaryTag, 'dossier');
  });

  it('detectSceneAnimationTags mengembalikan array kosong saat tidak ada elemen UI aktif dan mendeteksi tag quote', () => {
    assert.deepEqual(detectSceneAnimationTags(MOCK_MANIFEST.scenes[2], true), []);
    assert.deepEqual(detectSceneAnimationTags(MOCK_MANIFEST.scenes[0], false), []);
    const quoteScene = {
      ...MOCK_MANIFEST.scenes[2],
      quoteCard: {
        sceneId: 'ADEGAN_004',
        quoteText: 'Berhenti berharap pada siapa pun.',
      },
    };
    assert.deepEqual(detectSceneAnimationTags(quoteScene, true), ['quote']);
    const presetClips = selectAnimatedClips(
      { ...MOCK_MANIFEST, scenes: [quoteScene] },
      { only: 'presets' }
    );
    assert.equal(presetClips.length, 1);
    assert.equal(presetClips[0].fileName, '01_ADEGAN_004_quote.mp4');
  });
});
