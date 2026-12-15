import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createBuiltinSfxIndex,
  parseAudioAssetsIndex,
  resolveAudioDesign,
} from '../src/utils/audioIndexParser.ts';

test('Procedural Built-in SFX & Audio Index Fallback Suite (TDD Isolation)', async (t) => {
  await t.test('createBuiltinSfxIndex menyediakan 6 slot SFX prosedural dan alias Auto-SFX baku', () => {
    const idx = createBuiltinSfxIndex('sfx-builtin');
    assert.ok(idx.size >= 6, 'Minimal harus memuat 6 efek prosedural');

    assert.equal(idx.get('builtin_whoosh')?.assetPath, 'sfx-builtin/sfx_whoosh.wav');
    assert.equal(idx.get('builtin_pop')?.assetPath, 'sfx-builtin/sfx_pop.wav');
    assert.equal(idx.get('builtin_tick')?.assetPath, 'sfx-builtin/sfx_tick.wav');
    assert.equal(idx.get('builtin_impact')?.assetPath, 'sfx-builtin/sfx_impact.wav');
    assert.equal(idx.get('builtin_riser')?.assetPath, 'sfx-builtin/sfx_riser.wav');
    assert.equal(idx.get('builtin_chime')?.assetPath, 'sfx-builtin/sfx_chime.wav');

    // Alias baku agar resolveAudioDesign(presetAutoSfx: true) langsung menyala
    assert.equal(idx.get('sfxkit_boom_hit_medium')?.assetPath, 'sfx-builtin/sfx_impact.wav');
    assert.equal(idx.get('sfxkit_whoosh_fast_soft')?.assetPath, 'sfx-builtin/sfx_whoosh.wav');
    assert.equal(idx.get('click-tap-soft')?.assetPath, 'sfx-builtin/sfx_pop.wav');
  });

  await t.test('resolveAudioDesign memakai Built-in SFX saat Audio_Library eksternal kosong', () => {
    const builtinIndex = createBuiltinSfxIndex('sfx-builtin');
    const resolved = resolveAudioDesign({
      audioDesign: { presetAutoSfx: true },
      audioIndex: builtinIndex,
      hasHeroHook: true,
      fps: 30,
      scenes: [
        {
          id: 'COVER',
          startFrame: 0,
          durationInFrames: 90,
          mediaType: 'image',
          cameraPreset: 'slow-zoom-in',
        },
        {
          id: 'ADEGAN_01',
          startFrame: 90,
          durationInFrames: 120,
          mediaType: 'image',
          cameraPreset: 'slow-pan-right',
          scenePreset: {
            sceneId: 'ADEGAN_01',
            presetId: 'corner-glass-checklist',
            props: { title: 'Test', items: [] },
          },
        },
        {
          id: 'ADEGAN_02',
          startFrame: 210,
          durationInFrames: 120,
          mediaType: 'image',
          cameraPreset: 'slow-zoom-out',
          scenePreset: {
            sceneId: 'ADEGAN_02',
            presetId: 'clock-flip-card',
            props: { fromTime: '00:00', toTime: '01:00' },
          },
        },
      ],
    });

    assert.equal(resolved.bgm, null);
    assert.ok(resolved.sfxCues.length >= 3, `Harus menghasilkan >= 3 SFX cue, didapat ${resolved.sfxCues.length}`);
    assert.ok(
      resolved.sfxCues.every((cue) => cue.assetPath.startsWith('sfx-builtin/')),
      'Semua SFX fallback harus berasal dari sfx-builtin/'
    );
  });

  await t.test('Audio_Library eksternal tetap menjadi prioritas mutlak bila tersedia', () => {
    const extIndex = parseAudioAssetsIndex(
      [
        '[SFX_KIT_173]',
        'sfxkit_boom_hit_medium | boom | 1.5s | 0.2s | - | tense | - | Source/SFX_Kit/boom_ext.wav',
        'sfxkit_whoosh_fast_soft | whoosh | 0.8s | 0.1s | - | fast | - | Source/SFX_Kit/whoosh_ext.wav',
      ].join('\n'),
      'audio-library'
    );
    const resolved = resolveAudioDesign({
      audioDesign: { presetAutoSfx: true },
      audioIndex: extIndex,
      hasHeroHook: true,
      fps: 30,
      scenes: [
        {
          id: 'ADEGAN_01',
          startFrame: 90,
          durationInFrames: 120,
          mediaType: 'image',
          cameraPreset: 'slow-zoom-in',
          scenePreset: {
            sceneId: 'ADEGAN_01',
            presetId: 'split-metric-bars',
            props: {},
          },
        },
      ],
    });

    assert.equal(resolved.sfxCues[0]?.assetPath, 'audio-library/SFX_Kit/boom_ext.wav');
    assert.equal(resolved.sfxCues[1]?.assetPath, 'audio-library/SFX_Kit/whoosh_ext.wav');
  });
});
