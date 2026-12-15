import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildModalJobSpec,
  collectModalPayloadAssets,
  computeFrameChunks,
  parseModalCliArgs,
} from '../src/utils/modalPayloadPlanner.ts';

describe('Modal Cloud Render Payload Planner Suite (TDD Isolation)', () => {
  it('computeFrameChunks membagi totalFrames tanpa celah/tumpang-tindih dan menghormati sub-range', () => {
    const chunks = computeFrameChunks(100, 3);
    assert.deepEqual(chunks, [
      [0, 33],
      [34, 66],
      [67, 99],
    ]);

    const clamped = computeFrameChunks(5, 12);
    assert.equal(clamped.length, 5);
    assert.deepEqual(clamped[0], [0, 0]);
    assert.deepEqual(clamped[4], [4, 4]);

    const sub = computeFrameChunks(26954, 4, [100, 449]);
    assert.equal(sub.length, 4);
    assert.equal(sub[0][0], 100);
    assert.equal(sub[sub.length - 1][1], 449);
    const totalCovered = sub.reduce((acc, [s, e]) => acc + (e - s + 1), 0);
    assert.equal(totalCovered, 350);
  });

  it('collectModalPayloadAssets hanya mengambil assetPath storyboard & audioDesign yang terpakai tanpa duplikasi', () => {
    const mockManifest = {
      title: 'Mencari Kerja di Indonesia!',
      fps: 30,
      totalFrames: 900,
      audioFile: 'storyboard/naskah.wav',
      scenes: [
        { id: 'COVER', assetPath: 'storyboard/COVER.jpg' },
        {
          id: 'ADEGAN_01',
          assetPath: 'storyboard/ADEGAN_01.jpg',
          spannedMediaSlices: [
            { assetPath: 'storyboard/ADEGAN_01.jpg' },
            { assetPath: 'storyboard/ADEGAN_02.jpg' },
          ],
          scenePreset: {
            presetId: 'split-comparison',
            props: { left: { assetPath: 'storyboard/ADEGAN_03.jpg' } },
          },
        },
        { id: 'ADEGAN_02', assetPath: 'storyboard/ADEGAN_02.jpg' },
      ],
      audioDesign: {
        bgm: { id: 'bgm_tense', assetPath: 'audio-library/BGM/tense.mp3' },
        sfxCues: [
          { sceneId: 'ADEGAN_01', assetPath: 'audio-library/SFX/whoosh.wav' },
          { sceneId: 'ADEGAN_02', assetPath: 'audio-library/SFX/whoosh.wav' },
        ],
      },
    };

    const assets = collectModalPayloadAssets(mockManifest);
    assert.deepEqual(assets.storyboardFiles, [
      'ADEGAN_01.jpg',
      'ADEGAN_02.jpg',
      'ADEGAN_03.jpg',
      'COVER.jpg',
      'naskah.wav',
    ]);
    assert.deepEqual(assets.audioLibraryFiles, [
      'BGM/tense.mp3',
      'SFX/whoosh.wav',
    ]);
  });

  it('buildModalJobSpec mendukung mode distributed default, single fallback, dan flag smoke', () => {
    const mockManifest = {
      title: 'Mencari Kerja di Indonesia',
      fps: 30,
      totalFrames: 26954,
      audioFile: 'storyboard/naskah.wav',
      scenes: [{ id: 'COVER', assetPath: 'storyboard/COVER.jpg' }],
    };

    const distJob = buildModalJobSpec(mockManifest, {
      mode: 'distributed',
      chunks: 12,
      showSubtitles: false,
    });
    assert.equal(distJob.episodeSlug, 'Mencari_Kerja_di_Indonesia');
    assert.equal(distJob.mode, 'distributed');
    assert.equal(distJob.showSubtitles, false);
    assert.equal(distJob.chunks.length, 12);
    assert.equal(distJob.chunks[0][0], 0);
    assert.equal(distJob.chunks[11][1], 26953);

    const smokeSingle = buildModalJobSpec(mockManifest, {
      mode: 'single',
      smoke: true,
    });
    assert.equal(smokeSingle.mode, 'single');
    assert.deepEqual(smokeSingle.frameRange, [0, 449]);
    assert.deepEqual(smokeSingle.chunks, [[0, 449]]);
    assert.equal(smokeSingle.outputFileName, 'Mencari_Kerja_di_Indonesia_smoke_15s.mp4');
  });

  it('parseModalCliArgs mem-parse path folder posisional, --source, dan meneruskan flag Modal secara aman', () => {
    const pos = parseModalCliArgs(['/projects/episodes/Episode_A', '--smoke']);
    assert.equal(pos.sourceDir, '/projects/episodes/Episode_A');
    assert.equal(pos.dryRun, false);
    assert.deepEqual(pos.modalArgs, ['--smoke']);

    const explicit = parseModalCliArgs([
      '--source',
      'C:\\Ep_B',
      '--mode=single',
      '--chunks',
      '6',
      '--no-subtitles',
      '--dry-run',
    ]);
    assert.equal(explicit.sourceDir, 'C:\\Ep_B');
    assert.equal(explicit.dryRun, true);
    assert.deepEqual(explicit.modalArgs, [
      '--mode',
      'single',
      '--chunks',
      '6',
      '--no-subtitles',
      '--dry-run',
    ]);
  });
});
