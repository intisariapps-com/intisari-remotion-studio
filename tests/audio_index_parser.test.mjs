import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applySfxGain,
  DEFAULT_SFX_GAIN,
  MAX_SFX_VOLUME,
  parseAudioAssetsIndex,
  resolveAudioDesign,
} from '../src/utils/audioIndexParser.ts';

const MOCK_INDEX_TEXT = `
# Header comment
[AUDIO_MAIN] id|kat|dur|loop|mood|use|rel_path
knock-door-commons-154603433|SFX|3.71s|no|tegang|ketukan pintu|Source/SFX/Knock_on_door.wav
darkness-terminus-void-155133711|Musik|669.13s|yes|gelap; tegang|dark ambient|Source/Music/Darkness_Terminus_Void.opus
foley-card-slide|SFX_Kit|-|no|auto-scan|foley-card-slide|Source/SFX_Kit/foley/foley-card-slide.wav
click-tap-soft|SFX_Kit|-|no|auto-scan|click-tap-soft|Source/SFX_Kit/interface/click-tap-soft.wav

[SFX_KIT_173] id|kat|dur|sync|int|mood|use|rel_path
sfxkit_whoosh_fast_soft|whoosh|0.25s|0.10s|halus|netral|Pergantian adegan|Source/SFX_Kit/whoosh/whoosh-fast-soft.wav
sfxkit_boom_hit_medium|boom_bass|1.30s|0.04s|sedang|dramatis|Judul besar|Source/SFX_Kit/boom_bass/boom-hit-medium.wav
sfxkit_cinematic_thunder_big|cinematic_hit|3.81s|0.01s|kuat|megah|Petir|Source/SFX_Kit/cinematic_hit/cinematic-thunder-big.wav
`;

describe('Audio Assets Index Parser & Sync Offset Suite (TDD Isolation)', () => {
  it('Mem-parse [AUDIO_MAIN] (7 kolom) dan [SFX_KIT_173] (8 kolom + sync detik) dengan akurat', () => {
    const index = parseAudioAssetsIndex(MOCK_INDEX_TEXT, 'audio-library');
    assert.equal(index.size, 7);

    const bgm = index.get('darkness-terminus-void-155133711');
    assert.equal(bgm?.loopable, true);
    assert.equal(bgm?.durationSec, 669.13);
    assert.equal(bgm?.assetPath, 'audio-library/Music/Darkness_Terminus_Void.opus');

    const whoosh = index.get('sfxkit_whoosh_fast_soft');
    assert.equal(whoosh?.syncOffsetSec, 0.1);
    assert.equal(whoosh?.durationSec, 0.25);
    assert.equal(whoosh?.assetPath, 'audio-library/SFX_Kit/whoosh/whoosh-fast-soft.wav');
  });

  it('Menerapkan sync peak-offset, BGM auto-ducking, Auto-SFX preset, dan custom sfxCues per sceneId', () => {
    const index = parseAudioAssetsIndex(MOCK_INDEX_TEXT, 'audio-library');
    const mockScenes = [
      { id: 'COVER', startFrame: 0, durationInFrames: 30, mediaType: 'image', cameraPreset: 'dramatic-zoom-in', dossierCard: null },
      { id: 'ADEGAN_018', startFrame: 300, durationInFrames: 150, mediaType: 'image', cameraPreset: 'impact-punch', dossierCard: { sceneId: 'ADEGAN_018', topBadge: 'A', title: 'B', bullets: [{ icon: '1', text: 'a' }, { icon: '2', text: 'b' }], bottomPill: 'C' } },
      { id: 'ADEGAN_075', startFrame: 600, durationInFrames: 120, mediaType: 'image', cameraPreset: 'impact-punch', dossierCard: null },
    ];

    const resolved = resolveAudioDesign({
      audioDesign: {
        bgmId: 'darkness-terminus-void-155133711',
        bgmActiveVolume: 0.12,
        bgmPauseVolume: 0.26,
        presetAutoSfx: true,
        sfxCues: [
          { sceneId: 'ADEGAN_075', sfxId: 'knock-door-commons-154603433', volume: 0.42 },
          { sceneId: 'ADEGAN_999', sfxId: 'tidak-ada', volume: 0.5 }, // Harus diabaikan aman
        ],
      },
      audioIndex: index,
      scenes: mockScenes,
      hasHeroHook: true,
      fps: 30,
    });

    assert.equal(resolved.bgm?.id, 'darkness-terminus-void-155133711');
    assert.equal(resolved.bgm?.activeVolume, 0.12);
    assert.equal(resolved.bgm?.pauseVolume, 0.26);

    // Hero Hook boom di frame 0
    const heroBoom = resolved.sfxCues.find((c) => c.reason === 'preset:hero-hook-title');
    assert.equal(heroBoom?.id, 'sfxkit_boom_hit_medium');
    assert.equal(heroBoom?.startFrame, 0);

    // Dossier slide di ADEGAN_018 (frame 300) + 2 click bullet (+14f, +22f)
    const dossierSlide = resolved.sfxCues.find((c) => c.reason === 'preset:split-dossier:ADEGAN_018');
    assert.equal(dossierSlide?.startFrame, 300);
    const bulletClicks = resolved.sfxCues.filter((c) => c.reason.startsWith('preset:dossier-bullet:ADEGAN_018'));
    assert.equal(bulletClicks.length, 2);

    // Impact punch whoosh pada ADEGAN_075 (frame 600) digeser -3 frame (0.10s * 30 FPS) -> frame 597!
    const impactWhoosh = resolved.sfxCues.find((c) => c.reason === 'camera:impact-punch:ADEGAN_075');
    assert.equal(impactWhoosh?.startFrame, 597);

    // Custom knock door di ADEGAN_075 (frame 600) dengan kalibrasi DEFAULT_SFX_GAIN (2.2x)
    const knock = resolved.sfxCues.find((c) => c.id === 'knock-door-commons-154603433');
    assert.equal(knock?.startFrame, 600);
    assert.equal(knock?.volume, applySfxGain(0.42, DEFAULT_SFX_GAIN));
  });

  it('Mengalibrasi gain SFX (clamp MAX_SFX_VOLUME) dan memicu Auto-SFX untuk quoteCard & scenePreset tanpa duplikasi custom', () => {
    assert.equal(applySfxGain(0.35, 2.2), 0.77);
    assert.equal(applySfxGain(0.95, 2.5), MAX_SFX_VOLUME);

    const index = parseAudioAssetsIndex(MOCK_INDEX_TEXT, 'audio-library');
    const mockScenes = [
      { id: 'ADEGAN_10', startFrame: 300, durationInFrames: 150, mediaType: 'image', cameraPreset: 'dramatic-zoom-in', dossierCard: null, quoteCard: { sceneId: 'ADEGAN_10', quoteText: 'Kutipan' } },
      { id: 'ADEGAN_20', startFrame: 600, durationInFrames: 150, mediaType: 'image', cameraPreset: 'dramatic-zoom-in', dossierCard: null, scenePreset: { sceneId: 'ADEGAN_20', presetId: 'split-comparison', props: {} } },
      { id: 'ADEGAN_30', startFrame: 900, durationInFrames: 150, mediaType: 'image', cameraPreset: 'dramatic-zoom-in', dossierCard: null, scenePreset: { sceneId: 'ADEGAN_30', presetId: 'breaking-news-chyron', props: {} } },
    ];

    const resolved = resolveAudioDesign({
      audioDesign: {
        presetAutoSfx: true,
        sfxGain: 2.0,
        sfxCues: [{ sceneId: 'ADEGAN_30', sfxId: 'sfxkit_cinematic_thunder_big', volume: 0.4 }],
      },
      audioIndex: index,
      scenes: mockScenes,
      hasHeroHook: false,
      fps: 30,
    });

    const quoteSfx = resolved.sfxCues.find((c) => c.reason === 'preset:split-quote:ADEGAN_10');
    assert.ok(quoteSfx, 'quoteCard wajib mendapat Auto-SFX');
    assert.equal(quoteSfx.volume, 0.72);

    const presetSfx = resolved.sfxCues.find((c) => c.reason === 'preset:split-comparison:ADEGAN_20');
    assert.ok(presetSfx, 'scenePreset wajib mendapat Auto-SFX');
    assert.equal(presetSfx.id, 'sfxkit_whoosh_fast_soft');

    // ADEGAN_30 punya custom SFX -> tidak boleh ada Auto-SFX dobel
    const dupAuto = resolved.sfxCues.find((c) => c.reason === 'preset:breaking-news-chyron:ADEGAN_30');
    assert.equal(dupAuto, undefined);
    const custom30 = resolved.sfxCues.find((c) => c.reason === 'custom:ADEGAN_30');
    assert.equal(custom30?.volume, 0.8);
  });
});
