import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  canReuseLocalChunkPlan,
  computeManifestFingerprint,
  computeSafeLocalConcurrency,
  planLocalSequentialChunks,
  shouldUseLocalChunks,
} from '../src/utils/localChunkPlanner.ts';

describe('Local Sequential Chunk Render & Adaptive Concurrency Suite (TDD Isolation)', () => {
  it('computeSafeLocalConcurrency membatasi tab Chromium sesuai RAM (16 GB -> 3) & mendukung override', () => {
    assert.equal(computeSafeLocalConcurrency(8, 8), 2);
    assert.equal(computeSafeLocalConcurrency(15.8, 12), 3);
    assert.equal(computeSafeLocalConcurrency(24, 12), 4);
    assert.equal(computeSafeLocalConcurrency(32, 16), 6);
    assert.equal(computeSafeLocalConcurrency(15.8, 12, 2), 2);
  });

  it('shouldUseLocalChunks aktif otomatis untuk video panjang (> 6000f) dan mati pada smoke/animated/noChunks', () => {
    assert.equal(shouldUseLocalChunks(24488), true);
    assert.equal(shouldUseLocalChunks(3000), false);
    assert.equal(shouldUseLocalChunks(24488, { noChunks: true }), false);
    assert.equal(shouldUseLocalChunks(24488, { isSmoke: true }), false);
    assert.equal(shouldUseLocalChunks(24488, { hasExplicitFrameRange: true }), false);
  });

  it('planLocalSequentialChunks membagi 24.488 frames tanpa celah maupun tumpang tindih', () => {
    const chunks = planLocalSequentialChunks(24488, 3000);
    assert.equal(chunks.length, 9);
    assert.equal(chunks[0].startFrame, 0);
    assert.equal(chunks[0].endFrame, 2999);
    assert.equal(chunks[0].fileName, 'chunk_000.mp4');

    let total = 0;
    for (let i = 0; i < chunks.length; i++) {
      total += chunks[i].frameCount;
      if (i > 0) {
        assert.equal(chunks[i].startFrame, chunks[i - 1].endFrame + 1);
      }
    }
    assert.equal(total, 24488);
    assert.equal(chunks[chunks.length - 1].endFrame, 24487);
  });

  it('canReuseLocalChunkPlan hanya mengizinkan Auto-Resume bila fingerprint manifest & opsi 100% cocok', () => {
    const fpA = computeManifestFingerprint('{"title":"A"}', true);
    const fpB = computeManifestFingerprint('{"title":"B"}', true);
    assert.notEqual(fpA, fpB);

    const current = { manifestHash: fpA, totalFrames: 24488, chunkSize: 3000, showSubtitles: true };
    assert.equal(canReuseLocalChunkPlan({ ...current }, current), true);
    assert.equal(canReuseLocalChunkPlan({ ...current, manifestHash: fpB }, current), false);
    assert.equal(canReuseLocalChunkPlan({ ...current, showSubtitles: false }, current), false);
    assert.equal(canReuseLocalChunkPlan(null, current), false);
  });
});
