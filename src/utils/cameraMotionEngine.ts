import { Easing, interpolate } from 'remotion';
import type {
  CameraKeyframePoint,
  CameraMotionFrameState,
  CameraMotionPreset,
  RawStoryboardScene,
} from '../types/storyboard';

export const ALL_CAMERA_PRESETS: readonly CameraMotionPreset[] = [
  'dramatic-zoom-in',
  'reveal-zoom-out',
  'pan-right',
  'pan-left',
  'tilt-up',
  'handheld-drift',
  'impact-punch',
] as const;

const REGULAR_CYCLE: readonly CameraMotionPreset[] = [
  'dramatic-zoom-in',
  'pan-right',
  'reveal-zoom-out',
  'pan-left',
  'tilt-up',
];

const IMPACT_KEYWORDS =
  /\b(gemuruh|terbanting|menghantam|semburan|berlari|teriak|berteriak|pecah|ketukan|darurat|listrik|panik|hantam|ledak|terseret)\b/i;

const TENSION_KEYWORDS =
  /\b(gelap|padam|dingin|menggigil|gemetar|sunyi|pengap|oksigen|hipotermia|terjebak|bakteri|takut|berat|napas|sekarat|mati|tenggelam)\b/i;

const VERTICAL_KEYWORDS =
  /\b(naik|turun|tangga|plafon|langit-langit|atas|bawah|menatap|tinggi|kedalaman|saluran|ventilasi|dinding)\b/i;

/**
 * Memilih preset gerak kamera secara deterministik berdasarkan konteks narasi
 * sekaligus mencegah dua adegan berurutan memakai preset yang sama.
 */
export const selectCameraMotionPreset = (
  scene: Pick<RawStoryboardScene, 'id' | 'is_cover' | 'narrative' | 'editing_notes'>,
  index: number,
  prevPreset: CameraMotionPreset | null
): CameraMotionPreset => {
  if (scene.is_cover || scene.id.toUpperCase() === 'COVER') {
    return 'dramatic-zoom-in';
  }

  const contextText = `${scene.narrative || ''} ${scene.editing_notes || ''}`;
  let chosen: CameraMotionPreset;

  if (IMPACT_KEYWORDS.test(contextText)) {
    chosen = 'impact-punch';
  } else if (TENSION_KEYWORDS.test(contextText)) {
    chosen = 'handheld-drift';
  } else if (VERTICAL_KEYWORDS.test(contextText)) {
    chosen = 'tilt-up';
  } else {
    chosen = REGULAR_CYCLE[index % REGULAR_CYCLE.length];
  }

  // Hindari pengulangan preset identik pada 2 adegan berturut-turut
  if (prevPreset && chosen === prevPreset) {
    const fallbackIdx = (index + 1) % REGULAR_CYCLE.length;
    chosen = REGULAR_CYCLE[fallbackIdx];
    if (chosen === prevPreset) {
      chosen = REGULAR_CYCLE[(fallbackIdx + 1) % REGULAR_CYCLE.length];
    }
  }

  return chosen;
};

const interpolateCustomKeyframes = (
  progress: number,
  keyframes: CameraKeyframePoint[]
): CameraMotionFrameState => {
  const sorted = [...keyframes].sort((a, b) => a.at - b.at);
  if (sorted.length === 1) {
    const k = sorted[0];
    return {
      scale: Math.max(1.0, k.scale),
      translateX: k.x,
      translateY: k.y,
      rotateDeg: k.rotate ?? 0,
      brightness: 1.0,
    };
  }

  const inputRange = sorted.map((k) => k.at);
  const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

  const scale = interpolate(
    progress,
    inputRange,
    sorted.map((k) => Math.max(1.0, k.scale)),
    clamp
  );
  const translateX = interpolate(
    progress,
    inputRange,
    sorted.map((k) => k.x),
    clamp
  );
  const translateY = interpolate(
    progress,
    inputRange,
    sorted.map((k) => k.y),
    clamp
  );
  const rotateDeg = interpolate(
    progress,
    inputRange,
    sorted.map((k) => k.rotate ?? 0),
    clamp
  );

  return { scale, translateX, translateY, rotateDeg, brightness: 1.0 };
};

/**
 * Menghitung state transform kamera multi-keyframe pada frame lokal adegan.
 * Semua preset mematuhi aturan overscan safety agar tepi kanvas tidak pernah bocor hitam.
 */
export const computeCameraMotion = (
  localFrame: number,
  durationInFrames: number,
  preset: CameraMotionPreset,
  customKeyframes?: CameraKeyframePoint[]
): CameraMotionFrameState => {
  const safeDuration = Math.max(1, durationInFrames);
  const clampedFrame = Math.min(safeDuration, Math.max(0, localFrame));
  const progress = clampedFrame / safeDuration;

  if (customKeyframes && customKeyframes.length > 0) {
    return interpolateCustomKeyframes(progress, customKeyframes);
  }

  const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
  const smoothEase = Easing.bezier(0.22, 1, 0.36, 1);
  const inOutEase = Easing.bezier(0.42, 0, 0.58, 1);

  switch (preset) {
    case 'dramatic-zoom-in': {
      const scale = interpolate(progress, [0, 0.35, 1], [1.02, 1.09, 1.18], {
        ...clamp,
        easing: smoothEase,
      });
      const rotateDeg = interpolate(progress, [0, 1], [0, 1.1], {
        ...clamp,
        easing: inOutEase,
      });
      return { scale, translateX: 0, translateY: 0, rotateDeg, brightness: 1.0 };
    }

    case 'reveal-zoom-out': {
      const scale = interpolate(progress, [0, 0.4, 1], [1.2, 1.11, 1.02], {
        ...clamp,
        easing: smoothEase,
      });
      const rotateDeg = interpolate(progress, [0, 1], [-0.9, 0], {
        ...clamp,
        easing: inOutEase,
      });
      return { scale, translateX: 0, translateY: 0, rotateDeg, brightness: 1.0 };
    }

    case 'pan-right': {
      const translateX = interpolate(progress, [0, 1], [-72, 72], {
        ...clamp,
        easing: inOutEase,
      });
      const scale = interpolate(progress, [0, 0.5, 1], [1.16, 1.18, 1.16], clamp);
      return { scale, translateX, translateY: 0, rotateDeg: 0, brightness: 1.0 };
    }

    case 'pan-left': {
      const translateX = interpolate(progress, [0, 1], [72, -72], {
        ...clamp,
        easing: inOutEase,
      });
      const scale = interpolate(progress, [0, 0.5, 1], [1.16, 1.18, 1.16], clamp);
      return { scale, translateX, translateY: 0, rotateDeg: 0, brightness: 1.0 };
    }

    case 'tilt-up': {
      const translateY = interpolate(progress, [0, 1], [48, -48], {
        ...clamp,
        easing: inOutEase,
      });
      const scale = interpolate(progress, [0, 1], [1.16, 1.2], clamp);
      return { scale, translateX: 0, translateY, rotateDeg: 0, brightness: 1.0 };
    }

    case 'handheld-drift': {
      const scale = interpolate(progress, [0, 1], [1.1, 1.16], {
        ...clamp,
        easing: inOutEase,
      });
      const t = clampedFrame / 30;
      const translateX = Number((Math.sin(t * 1.45) * 10 + Math.cos(t * 0.7) * 4).toFixed(2));
      const translateY = Number((Math.cos(t * 1.15) * 7 + Math.sin(t * 0.6) * 3).toFixed(2));
      const rotateDeg = Number((Math.sin(t * 0.9) * 0.55).toFixed(3));
      return { scale, translateX, translateY, rotateDeg, brightness: 1.0 };
    }

    case 'impact-punch': {
      const punchFrame = Math.min(12, Math.max(1, Math.floor(safeDuration * 0.25)));
      const scale = interpolate(
        clampedFrame,
        [0, punchFrame, safeDuration],
        [1.02, 1.14, 1.19],
        {
          ...clamp,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }
      );
      const brightness = interpolate(clampedFrame, [0, punchFrame], [1.12, 1.0], clamp);
      const rotateDeg = interpolate(
        clampedFrame,
        [0, punchFrame, safeDuration],
        [0, 0.85, 0.2],
        clamp
      );
      return { scale, translateX: 0, translateY: 0, rotateDeg, brightness };
    }
  }
};
