import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CAMERA_PRESETS,
  computeCameraMotion,
  selectCameraMotionPreset,
} from '../src/utils/cameraMotionEngine.ts';

describe('Multi-Keyframe Camera Motion Engine Suite (TDD Isolation)', () => {
  it('Seluruh 7 preset menghasilkan nilai transform deterministik tanpa NaN dan mematuhi overscan safety', () => {
    const duration = 120; // 4 detik @ 30 FPS

    for (const preset of ALL_CAMERA_PRESETS) {
      for (const frame of [0, 12, 60, 120]) {
        const state = computeCameraMotion(frame, duration, preset);
        assert.equal(Number.isFinite(state.scale), true, `${preset} scale NaN di frame ${frame}`);
        assert.equal(Number.isFinite(state.translateX), true, `${preset} translateX NaN`);
        assert.equal(Number.isFinite(state.translateY), true, `${preset} translateY NaN`);
        assert.equal(Number.isFinite(state.rotateDeg), true, `${preset} rotateDeg NaN`);
        assert.equal(Number.isFinite(state.brightness), true, `${preset} brightness NaN`);
        assert.ok(state.scale >= 1.0, `${preset} scale (${state.scale}) harus >= 1.0`);

        // Jika ada translasi besar (> 20px), scale harus >= 1.14 agar tepi tidak bocor hitam
        if (Math.abs(state.translateX) > 20 || Math.abs(state.translateY) > 20) {
          assert.ok(
            state.scale >= 1.14,
            `${preset} overscan safety gagal: scale=${state.scale}, tx=${state.translateX}, ty=${state.translateY}`
          );
        }
      }
    }
  });

  it('Preset impact-punch menghasilkan lonjakan skala cepat pada 12 frame pertama dan flash brightness halus', () => {
    const start = computeCameraMotion(0, 120, 'impact-punch');
    const punchPeak = computeCameraMotion(12, 120, 'impact-punch');
    const end = computeCameraMotion(120, 120, 'impact-punch');

    assert.ok(punchPeak.scale - start.scale >= 0.1, 'Hentakan 12 frame pertama harus naik >= 0.10');
    assert.ok(end.scale >= punchPeak.scale, 'Setelah hentakan tetap lanjut dorongan halus');
    assert.ok(start.brightness > 1.05 && end.brightness === 1.0, 'Flash brightness harus mereda ke 1.0');
  });

  it('Custom keyframes[] manual diinterpolasi secara presisi antar titik progres (0..1)', () => {
    const custom = [
      { at: 0, scale: 1.0, x: -40, y: 0, rotate: 0 },
      { at: 0.5, scale: 1.2, x: 0, y: -20, rotate: 1.0 },
      { at: 1, scale: 1.1, x: 40, y: 10, rotate: -0.5 },
    ];

    const f0 = computeCameraMotion(0, 100, 'dramatic-zoom-in', custom);
    const f50 = computeCameraMotion(50, 100, 'dramatic-zoom-in', custom);
    const f100 = computeCameraMotion(100, 100, 'dramatic-zoom-in', custom);

    assert.equal(f0.scale, 1.0);
    assert.equal(f0.translateX, -40);
    assert.ok(Math.abs(f50.scale - 1.2) < 0.001);
    assert.ok(Math.abs(f50.translateY - -20) < 0.001);
    assert.ok(Math.abs(f50.rotateDeg - 1.0) < 0.001);
    assert.ok(Math.abs(f100.scale - 1.1) < 0.001);
    assert.ok(Math.abs(f100.translateX - 40) < 0.001);
  });

  it('selectCameraMotionPreset memilih preset sesuai kata kunci konteks dan mencegah duplikasi berurutan', () => {
    const actionPreset = selectCameraMotionPreset(
      { id: 'ADEGAN_005', narrative: 'Suara gemuruh keras dan pintu terbanting!', start: 0, end: 4 },
      5,
      null
    );
    assert.equal(actionPreset, 'impact-punch');

    const tensionPreset = selectCameraMotionPreset(
      { id: 'ADEGAN_012', narrative: 'Lampu padam dalam gelap pekat dan dingin menggigil.', start: 0, end: 4 },
      12,
      actionPreset
    );
    assert.equal(tensionPreset, 'handheld-drift');

    const verticalPreset = selectCameraMotionPreset(
      { id: 'ADEGAN_018', narrative: 'Air terus naik menyentuh tangga dan plafon atas.', start: 0, end: 4 },
      18,
      tensionPreset
    );
    assert.equal(verticalPreset, 'tilt-up');

    // Jika 2 adegan berturut-turut punya kata kunci sama, preset kedua tidak boleh identik
    const nextAction = selectCameraMotionPreset(
      { id: 'ADEGAN_006', narrative: 'Semburan air menghantam pintu!', start: 4, end: 8 },
      6,
      'impact-punch'
    );
    assert.notEqual(nextAction, 'impact-punch');
  });
});
