import type { WordTimestamp } from '../types/story';

export const calculateBgmVolume = (frame: number, words: WordTimestamp[]): number => {
  // Cek apakah frame saat ini berada dalam rentang pengucapan kata (dengan margin 4 frame)
  const isVoiceActive = words.some(
    (w) => frame >= w.startFrame - 4 && frame <= w.endFrame + 4
  );

  // Auto-Ducking: 0.12 saat suara narator aktif, 0.32 saat jeda/hening
  return isVoiceActive ? 0.12 : 0.32;
};

