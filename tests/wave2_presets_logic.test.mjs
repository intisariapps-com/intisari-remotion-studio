import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFunnelMetrics,
  computePayslipTotals,
} from '../src/utils/wave2PresetMath.ts';
import {
  applyMultiSceneSpans,
  buildCueSyncReport,
} from '../src/utils/multiSceneSpanResolver.ts';

describe('Wave 2 Presets Math & Whisper Cue Sync Suite (TDD Isolation)', () => {
  it('computeFunnelMetrics menghitung rasio kelolosan dan lebar bar proporsional tanpa pembagian nol', () => {
    const res = computeFunnelMetrics([
      { label: 'Pelamar Awal', count: 300 },
      { label: 'Tes Fisik', count: 60 },
      { label: 'Wawancara', count: 12 },
      { label: 'Diterima', count: 3 },
    ]);

    assert.equal(res.topCount, 300);
    assert.equal(res.finalCount, 3);
    assert.equal(res.conversionPercent, 1);
    assert.equal(res.stages[0].widthPercent, 100);
    assert.equal(res.stages[1].widthPercent, 20);
    assert.equal(res.stages[3].widthPercent, 1);

    const emptySafe = computeFunnelMetrics([]);
    assert.equal(emptySafe.topCount, 0);
    assert.equal(emptySafe.conversionPercent, 0);
  });

  it('computePayslipTotals menghitung total potongan, gaji bersih, dan persen sisa secara presisi', () => {
    const res = computePayslipTotals(3200000, [
      { label: 'Potongan Seragam', amount: 450000 },
      { label: 'Iuran Wajib', amount: 250000 },
      { label: 'Denda Terlambat', amount: 100000 },
    ]);

    assert.equal(res.grossAmount, 3200000);
    assert.equal(res.totalDeductions, 800000);
    assert.equal(res.netAmount, 2400000);
    assert.equal(res.remainingPercent, 75);
  });

  it('applyMultiSceneSpans & buildCueSyncReport mendukung triggerKeyword untuk messages[] & items[]', () => {
    const mockScenes = [
      {
        id: 'ADEGAN_10',
        index: 10,
        isCover: false,
        mediaType: 'image',
        assetPath: 'storyboard/ADEGAN_10.jpg',
        start: 10,
        end: 18,
        duration: 8,
        startFrame: 300,
        endFrame: 540,
        durationInFrames: 240,
        playbackRate: 1,
        actualVideoDurationSec: null,
        kenBurnsMode: 'zoom-in',
        cameraPreset: 'dramatic-zoom-in',
        overlay: null,
        narrative: 'Alumni bertanya orang dalam',
        scenePreset: {
          sceneId: 'ADEGAN_10',
          presetId: 'chat-message-thread',
          props: {
            headerTitle: 'Grup Alumni',
            messages: [
              { sender: 'Budi', text: 'Ada loker?', triggerKeyword: 'alumni' },
              { sender: 'Andi', text: 'Tanya pamanmu', triggerKeyword: 'paman' },
            ],
          },
        },
      },
    ];
    const mockWords = [
      { word: 'grup', start: 10.5, end: 10.8, startFrame: 315, endFrame: 324 },
      { word: 'alumni', start: 11.2, end: 11.5, startFrame: 336, endFrame: 345 },
      { word: 'tanya', start: 13.0, end: 13.3, startFrame: 390, endFrame: 399 },
      { word: 'paman', start: 13.5, end: 13.9, startFrame: 405, endFrame: 417 },
    ];

    const resolved = applyMultiSceneSpans(mockScenes, mockWords);
    const msgs = resolved[0].scenePreset.props.messages;
    assert.equal(typeof msgs[0].revealFrame, 'number');
    assert.ok(msgs[1].revealFrame > msgs[0].revealFrame);

    const report = buildCueSyncReport(resolved, mockWords);
    assert.equal(report.total, 2);
    assert.equal(report.matched, 2);
    assert.deepEqual(report.fallbacks, []);
  });
});
