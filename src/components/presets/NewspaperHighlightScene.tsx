import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['500', '700', '800'], subsets: ['latin'] });

export interface NewspaperHighlightSceneProps {
  backgroundAssetPath: string;
  publication: string;
  dateLabel: string;
  headline: string;
  leadBefore: string;
  highlightedClause: string;
  leadAfter: string;
  highlightColor?: string;
  fps: number;
}

export const NewspaperHighlightScene: React.FC<NewspaperHighlightSceneProps> = ({
  backgroundAssetPath,
  publication,
  dateLabel,
  headline,
  leadBefore,
  highlightedClause,
  leadAfter,
  highlightColor = '#facc15',
  fps,
}) => {
  const frame = useCurrentFrame();

  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 100, mass: 0.9 },
  });

  // Efek stabilo marker menyapu kalimat kunci dari kiri ke kanan
  const highlightProgress = interpolate(frame, [26, 68], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const gentleDrift = interpolate(frame, [0, 165], [1.0, 1.05], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#05080f', overflow: 'hidden' }}>
      {/* Latar foto gelap buram */}
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'blur(10px) brightness(0.32) saturate(0.6)',
          transform: `scale(${gentleDrift * 1.06})`,
        }}
      />

      {/* Kliping Koran / Artikel Miring */}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: 100 }}>
        <div
          style={{
            width: 1260,
            backgroundColor: '#f8f5ee',
            color: '#111827',
            borderRadius: 12,
            padding: '54px 68px',
            boxShadow: '0 36px 90px rgba(0, 0, 0, 0.8)',
            border: '2px solid rgba(17, 24, 39, 0.15)',
            opacity: cardEnter,
            transform: `translateY(${interpolate(cardEnter, [0, 1], [60, 0])}px) scale(${interpolate(cardEnter, [0, 1], [0.92, gentleDrift])}) rotate(-1.4deg)`,
          }}
        >
          {/* Header Koran */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '4px solid #111827',
              paddingBottom: 14,
              marginBottom: 24,
            }}
          >
            <span style={{ fontFamily: oswaldFont, fontSize: 32, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
              {publication}
            </span>
            <span style={{ fontFamily: interFont, fontSize: 20, fontWeight: 700, color: '#4b5563' }}>
              {dateLabel}
            </span>
          </div>

          {/* Judul Berita */}
          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 64,
              lineHeight: 1.08,
              textTransform: 'uppercase',
              color: '#0f172a',
              marginBottom: 26,
            }}
          >
            {headline}
          </div>

          {/* Paragraf dengan Stabilo Marker Animasi */}
          <div
            style={{
              fontFamily: interFont,
              fontSize: 34,
              lineHeight: 1.55,
              fontWeight: 500,
              color: '#1f2937',
            }}
          >
            <span>{leadBefore}</span>
            <span
              style={{
                fontWeight: 800,
                color: '#0f172a',
                padding: '2px 10px',
                borderRadius: 6,
                background: `linear-gradient(90deg, ${highlightColor} ${highlightProgress}%, transparent ${highlightProgress}%)`,
                boxDecorationBreak: 'clone',
                WebkitBoxDecorationBreak: 'clone',
              }}
            >
              {highlightedClause}
            </span>
            <span>{leadAfter}</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
