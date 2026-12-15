import test from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, SAFE_ZONES, TYPOGRAPHY, AUDIO_TOKENS } from '../src/theme/designTokens.ts';
import { SPRING_CONFIGS, calculateKenBurnsScale } from '../src/utils/motionPresets.ts';

test('Design System Tokens & Consistency Suite (TDD)', async (t) => {
  await t.test('Verifikasi Validitas Rasio 9:16 dan Batas Safe Zones Vertikal', () => {
    assert.equal(SAFE_ZONES.width, 1080, 'Lebar kanvas harus 1080 px');
    assert.equal(SAFE_ZONES.height, 1920, 'Tinggi kanvas harus 1920 px');
    assert.equal(SAFE_ZONES.width / SAFE_ZONES.height, 1080 / 1920, 'Rasio aspek wajib 9:16');

    // Header harus berada di area atas aman
    assert.ok(SAFE_ZONES.headerZone.top >= 100, 'Header top margin minimal 100px');
    assert.ok(SAFE_ZONES.headerZone.bottom <= 350, 'Header tidak boleh melebihi batas 350px');

    // Subtitle dan Bottom Sterile Zone
    assert.ok(SAFE_ZONES.subtitleZone.bottom >= 300, 'Subtitle bottom margin minimal 300px');
    assert.ok(SAFE_ZONES.bottomSterileZone >= 250, 'Zona steril bawah minimal 250px untuk UI TikTok/Reels');

    // Visual Canvas di tengah
    assert.ok(SAFE_ZONES.visualCanvas.top >= SAFE_ZONES.headerZone.bottom);
    assert.ok(SAFE_ZONES.visualCanvas.bottom <= 1400);
  });

  await t.test('Verifikasi Nilai Hex & Kontras Palet Warna DNA', () => {
    const hexRegex = /^#[0-9a-fA-F]{6}$/;

    assert.ok(hexRegex.test(COLORS.background.dark), 'Latar belakang dark harus hex valid');
    assert.ok(hexRegex.test(COLORS.accent.primary), 'Aksen primary harus hex valid');
    assert.ok(hexRegex.test(COLORS.semantic.conflict), 'Warna semantic conflict harus hex valid');
    assert.ok(hexRegex.test(COLORS.semantic.authority), 'Warna semantic authority harus hex valid');
    assert.ok(hexRegex.test(COLORS.semantic.hope), 'Warna semantic hope harus hex valid');

    assert.equal(COLORS.background.dark, '#030712', 'Latar belakang wajib Dark Void #030712');
    assert.equal(COLORS.accent.primary, '#facc15', 'Aksen brand signature wajib Golden Amber #facc15');
  });

  await t.test('Verifikasi Parameter Fisika Pegas (Spring Configs)', () => {
    // Card Spring
    assert.ok(SPRING_CONFIGS.card.damping > 0);
    assert.ok(SPRING_CONFIGS.card.stiffness > 0);
    assert.ok(SPRING_CONFIGS.card.mass > 0);

    // Subtitle Spring
    assert.ok(SPRING_CONFIGS.subtitle.damping > 0);
    assert.ok(SPRING_CONFIGS.subtitle.stiffness > 0);
    assert.ok(SPRING_CONFIGS.subtitle.mass > 0);

    // Ken-Burns Scale Helper
    const scaleStart = calculateKenBurnsScale(0, 100);
    const scaleMid = calculateKenBurnsScale(50, 100);
    const scaleEnd = calculateKenBurnsScale(100, 100);

    assert.equal(scaleStart, 1.0, 'Skala Ken-Burns awal harus 1.0');
    assert.ok(Math.abs(scaleMid - 1.05) < 0.001, 'Skala pertengahan harus 1.05');
    assert.equal(scaleEnd, 1.10, 'Skala Ken-Burns akhir harus tepat 1.10');
  });

  await t.test('Verifikasi Token Audio Auto-Ducking Baku', () => {
    assert.equal(AUDIO_TOKENS.ducking.voiceActiveVolume, 0.12, 'Volume BGM saat narasi aktif harus 0.12');
    assert.equal(AUDIO_TOKENS.ducking.voicePauseVolume, 0.32, 'Volume BGM saat jeda harus 0.32');
    assert.ok(AUDIO_TOKENS.ducking.voiceActiveVolume < AUDIO_TOKENS.ducking.voicePauseVolume, 'Volume aktif harus lebih rendah dari volume jeda');
  });
});

