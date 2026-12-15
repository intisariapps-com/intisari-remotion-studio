import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scaffoldEffectsFromStoryboard } from '../src/utils/overlayEffectsScaffolder.ts';

describe('Overlay-to-Preset Scaffolder Suite (TDD Isolation)', () => {
  it('Mendeteksi COVER OVERLAY menjadi heroHook cinematic-3tier', () => {
    const config = scaffoldEffectsFromStoryboard({
      rawStoryboard: {
        title: 'Satu Keputusan Kecil yang Bikin Kamu Terjebak Utang',
        aspect_ratio: '16:9',
        scenes: [
          {
            id: 'COVER',
            is_cover: true,
            text_overlay: 'OVERLAY: CUMA SEGINI, KOK? (judul thumbnail kontras)',
          },
          {
            id: 'ADEGAN_01',
            narrative: 'Kamu punya gaji tetap.',
          },
        ],
      },
    });

    assert.equal(config.heroHook?.style, 'cinematic-3tier');
    assert.equal(config.heroHook?.subHighlight, 'CUMA SEGINI, KOK?');
  });

  it('Memetakan pola jam ke clock-* hanya pada adegan image dan melewati adegan video', () => {
    const config = scaffoldEffectsFromStoryboard({
      rawStoryboard: {
        title: 'Tes Jam & Video',
        aspect_ratio: '16:9',
        scenes: [
          {
            id: 'ADEGAN_02',
            media_mode: 'video',
            narrative: 'Tiga tahun kemudian.',
            text_overlay: 'OVERLAY: 08:00 -> 09:00 BERUBAH (tengah-atas, 00:05-00:08)',
          },
          {
            id: 'ADEGAN_40',
            media_mode: 'still',
            narrative: 'Uang masuk jam sembilan pagi, lalu jam sepuluh pagi habis.',
            text_overlay: 'OVERLAY: 09:00 -> 10:00 HABIS (tengah-atas, 03:16-03:19)',
          },
          {
            id: 'ADEGAN_48',
            media_mode: 'still',
            narrative: 'Layar ponsel menyala pukul dua pagi.',
            text_overlay: 'OVERLAY: 02:00 PAGI (tengah-atas, 03:56-03:59)',
          },
        ],
      },
      videoSceneIds: new Set(['ADEGAN_02']),
    });

    const presets = config.scenePresets ?? [];
    assert.equal(presets.some((p) => p.sceneId === 'ADEGAN_02'), false);
    const flip = presets.find((p) => p.sceneId === 'ADEGAN_40');
    assert.equal(flip?.presetId, 'clock-flip-card');
    assert.equal(flip?.props?.fromTime, '09:00');
    assert.equal(flip?.props?.toTime, '10:00');

    const analog = presets.find((p) => p.sceneId === 'ADEGAN_48');
    assert.equal(analog?.presetId, 'clock-analog-sweep');
    assert.equal(analog?.props?.label, '02:00 PAGI');
    assert.ok(typeof analog?.props?.subtitle === 'string' && analog.props.subtitle.length > 0);
  });

  it('Memetakan pola VS ke split-comparison dan penanda waktu ke cornerHud.milestones[]', () => {
    const config = scaffoldEffectsFromStoryboard({
      rawStoryboard: {
        title: 'Tes VS & CornerHUD',
        aspect_ratio: '16:9',
        scenes: [
          {
            id: 'ADEGAN_06',
            media_mode: 'still',
            narrative: 'Hari gajian pertamamu.',
            text_overlay: 'OVERLAY: HARI GAJIAN #1 (tengah-atas, 00:26-00:29)',
          },
          {
            id: 'ADEGAN_26',
            media_mode: 'still',
            narrative: 'Di bulan ketiga kamu beli aksesori.',
            text_overlay: 'OVERLAY: BULAN KE-3 (tengah-atas, 02:06-02:09)',
          },
          {
            id: 'ADEGAN_58',
            media_mode: 'still',
            narrative: 'Kebutuhan yang nyata, atau keinginan untuk merasa mampu hari ini?',
            text_overlay: 'OVERLAY: KEBUTUHAN VS KEINGINAN (tengah-atas, 04:46-04:49)',
          },
        ],
      },
    });

    assert.equal(config.cornerHud?.style, 'day-progress');
    assert.equal(config.cornerHud?.milestones.length, 2);
    assert.equal(config.cornerHud?.milestones[0].fromSceneId, 'ADEGAN_06');
    assert.equal(config.cornerHud?.milestones[1].label, 'BULAN KE-3');

    const vsPreset = config.scenePresets?.find((p) => p.sceneId === 'ADEGAN_58');
    assert.equal(vsPreset?.presetId, 'split-comparison');
    assert.equal(vsPreset?.props?.centerBadge, 'VS');
  });

  it('Memetakan sisa OVERLAY nominal & gap TEKS_GAMBAR ke emphasisCallouts lower-left-pill', () => {
    const config = scaffoldEffectsFromStoryboard({
      rawStoryboard: {
        title: 'Tes Callouts',
        aspect_ratio: '16:9',
        scenes: [
          {
            id: 'ADEGAN_11',
            media_mode: 'still',
            narrative: 'Kamu memesan kopi susu seharga tiga puluh lima ribu rupiah.',
            image_prompt: 'iced coffee cup on wooden counter',
            text_overlay: 'TEKS_GAMBAR: KOPI SUSU',
          },
          {
            id: 'ADEGAN_13',
            media_mode: 'still',
            narrative: 'Tiga puluh lima ribu tidak akan membuatmu miskin.',
            text_overlay: 'OVERLAY: RP 35.000 (tengah-atas, 01:01-01:04)',
          },
        ],
      },
    });

    assert.equal(config.subtitlePolicy?.mode, 'emphasis-only');
    assert.equal(config.subtitlePolicy?.layout, 'lower-left-pill');
    const callouts = config.subtitlePolicy?.emphasisCallouts ?? [];
    assert.equal(callouts.some((c) => c.sceneId === 'ADEGAN_11'), true);
    assert.equal(callouts.some((c) => c.sceneId === 'ADEGAN_13'), true);
  });
});
