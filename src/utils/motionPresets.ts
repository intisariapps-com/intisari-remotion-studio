import type { SpringConfig } from 'remotion';
import { interpolate } from 'remotion';

export const SPRING_CONFIGS = {
  // Animasi kemunculan kartu/infografis (mantap, berbobot, snappy)
  card: {
    damping: 12,
    stiffness: 100,
    mass: 0.8,
    overshootClamping: false,
  } satisfies SpringConfig,

  // Animasi pembesaran kata subtitle karaoke (ringan, lincah)
  subtitle: {
    damping: 15,
    stiffness: 120,
    mass: 0.6,
    overshootClamping: false,
  } satisfies SpringConfig,

  // Animasi pop-up ikon / badge notifikasi
  pop: {
    damping: 10,
    stiffness: 140,
    mass: 0.5,
    overshootClamping: false,
  } satisfies SpringConfig,
} as const;

/**
 * Menghitung skala Ken-Burns gerakan kamera perlahan
 */
export const calculateKenBurnsScale = (
  sceneProgress: number,
  sceneDuration: number,
  startScale: number = 1.0,
  targetScale: number = 1.10
): number => {
  return interpolate(
    sceneProgress,
    [0, Math.max(1, sceneDuration)],
    [startScale, targetScale],
    { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' }
  );
};
