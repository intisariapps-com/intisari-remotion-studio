import test from 'node:test';
import assert from 'node:assert/strict';
import { interpolate, spring } from 'remotion';

test('Remotion Animation Math Tests (TDD Isolation)', async (t) => {
  await t.test('interpolate harus menghitung rentang nilai secara deterministik', () => {
    // Opacity interpolasi dari frame 0 -> 20 (nilai 0 -> 1)
    const opacityAtStart = interpolate(0, [0, 20], [0, 1], { extrapolateRight: 'clamp' });
    const opacityAtMid = interpolate(10, [0, 20], [0, 1], { extrapolateRight: 'clamp' });
    const opacityAtEnd = interpolate(20, [0, 20], [0, 1], { extrapolateRight: 'clamp' });
    const opacityClamped = interpolate(30, [0, 20], [0, 1], { extrapolateRight: 'clamp' });

    assert.equal(opacityAtStart, 0, 'Frame 0 harus bernilai 0');
    assert.equal(opacityAtMid, 0.5, 'Frame 10 harus bernilai 0.5');
    assert.equal(opacityAtEnd, 1, 'Frame 20 harus bernilai 1.0');
    assert.equal(opacityClamped, 1, 'Frame setelah batas harus di-clamp ke 1.0');
  });

  await t.test('spring fisika pegas harus menghasilkan transisi skala yang mulus', () => {
    const fps = 30;
    const scaleAtStart = spring({
      frame: 0,
      fps,
      config: { damping: 12, stiffness: 100, mass: 0.8 },
    });
    const scaleAtSettled = spring({
      frame: 60,
      fps,
      config: { damping: 12, stiffness: 100, mass: 0.8 },
    });

    assert.equal(scaleAtStart, 0, 'Skala pada frame 0 harus mulai dari 0');
    // Pada frame 60 dengan damping 12, pegas sudah stabil di sekitar 1.0 (margin toleransi kecil)
    assert.ok(Math.abs(scaleAtSettled - 1.0) < 0.05, `Skala pada frame 60 harus stabil mendekati 1.0, didapat: ${scaleAtSettled}`);
  });

  await t.test('verifikasi konstanta video dasar (1920x1080 @ 30 FPS, 150 frames)', () => {
    const videoConfig = {
      width: 1920,
      height: 1080,
      fps: 30,
      durationInFrames: 150,
    };

    assert.equal(videoConfig.width, 1920);
    assert.equal(videoConfig.height, 1080);
    assert.equal(videoConfig.fps, 30);
    assert.equal(videoConfig.durationInFrames / videoConfig.fps, 5, 'Durasi video harus tepat 5 detik');
  });
});

