import React from 'react';
import { WordTimestamp } from '../types/story';
import { COLORS, SAFE_ZONES, TYPOGRAPHY } from '../theme/designTokens';

export interface SubtitleKineticProps {
  words: WordTimestamp[];
  frame: number;
}

export const SubtitleKinetic: React.FC<SubtitleKineticProps> = ({ words, frame }) => {
  // Cari indeks kata aktif saat ini
  const activeWordIdx = words.findIndex(
    (w) => frame >= w.startFrame && frame <= w.endFrame
  );

  // Jika sedang di luar kata, fallback ke kata terdekat
  const targetIdx =
    activeWordIdx !== -1
      ? activeWordIdx
      : words.findIndex((w) => w.startFrame > frame) !== -1
      ? Math.max(0, words.findIndex((w) => w.startFrame > frame) - 1)
      : words.length - 1;

  if (targetIdx === -1 || words.length === 0) {
    return null;
  }

  // Ambil jendela kata sesuai SAFE_ZONES.subtitleZone.maxWords
  const halfWindow = Math.floor(SAFE_ZONES.subtitleZone.maxWords / 2);
  const windowStart = Math.max(0, targetIdx - halfWindow);
  const windowEnd = Math.min(words.length, targetIdx + halfWindow + 1);
  const visibleWords = words.slice(windowStart, windowEnd);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: SAFE_ZONES.subtitleZone.bottom,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        padding: '0 48px',
        pointerEvents: 'none',
        zIndex: 15,
      }}
    >
      <div
        style={{
          background: 'rgba(3, 7, 18, 0.78)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          border: `1px solid ${COLORS.background.cardBorder}`,
          borderRadius: 24,
          padding: '24px 36px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '12px 16px',
          maxWidth: 960,
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.65)',
        }}
      >
        {visibleWords.map((w, i) => {
          const isActive = frame >= w.startFrame && frame <= w.endFrame;

          return (
            <span
              key={`${w.word}-${w.startFrame}-${i}`}
              style={{
                fontFamily: TYPOGRAPHY.fontFamily,
                fontSize: isActive
                  ? TYPOGRAPHY.subtitleActive.fontSize
                  : TYPOGRAPHY.subtitleInactive.fontSize,
                fontWeight: isActive
                  ? TYPOGRAPHY.subtitleActive.fontWeight
                  : TYPOGRAPHY.subtitleInactive.fontWeight,
                color: isActive ? COLORS.accent.primary : '#e2e8f0',
                transform: isActive ? 'scale(1.08)' : 'scale(1)',
                transition: 'transform 0.1s ease',
                textShadow: isActive
                  ? `0 0 25px ${COLORS.accent.primaryGlow}, 0 2px 8px rgba(0,0,0,0.8)`
                  : '0 2px 4px rgba(0,0,0,0.6)',
                letterSpacing: 0.5,
              }}
            >
              {w.raw}
            </span>
          );
        })}
      </div>
    </div>
  );
};
