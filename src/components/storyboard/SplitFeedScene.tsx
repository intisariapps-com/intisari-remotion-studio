import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { SpannedMediaSlice } from '../../types/storyboard';
import { SpannedMediaImage } from './SpannedMediaImage';
import { SceneIcon } from '../common/SceneIcon';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export interface FeedCardItem {
  avatarLetter: string;
  avatarColor: string;
  author: string;
  timeAgo: string;
  headline: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface SplitFeedSceneProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  cardMode?: 'social-feed' | 'alert-log';
  contextIcon: string;
  contextText: string;
  sectionTitle: string;
  topBadge: string;
  accentColor?: string;
  cards: FeedCardItem[];
  dismissedCard?: FeedCardItem | null;
  fps: number;
  durationInFrames: number;
}

export const SplitFeedScene: React.FC<SplitFeedSceneProps> = ({
  assetPath,
  spannedMedia,
  cardMode = 'social-feed',
  contextIcon,
  contextText,
  sectionTitle,
  topBadge,
  accentColor = '#f59e0b',
  cards,
  dismissedCard,
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDuration = Math.max(1, durationInFrames);

  const mediaEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 105, mass: 0.9 },
  });
  const imgZoom = interpolate(frame, [0, safeDuration], [1.0, 1.07], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const underlineWidth = interpolate(frame, [8, 24], [0, 145], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const bgShift = (frame * 0.4) % 48;

  // Animasi kartu ke-4 (scroll-dismiss: muncul tepat di revealFrame lalu tersapu cepat)
  const dismissStart =
    typeof dismissedCard?.revealFrame === 'number'
      ? Math.min(Math.max(0, safeDuration - 36), dismissedCard.revealFrame)
      : Math.min(safeDuration - 45, 78);
  const dismissIn = spring({
    frame: Math.max(0, frame - dismissStart),
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.7 },
  });
  const dismissSwipeOut = interpolate(
    frame,
    [dismissStart + 26, dismissStart + 44],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.55, 0, 1, 0.45),
    }
  );

  const isSocial = cardMode === 'social-feed';

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 70% 45%, #2b1e16 0%, #0e0a08 85%)',
        overflow: 'hidden',
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 2px, transparent 2px, transparent 24px)',
          backgroundPosition: `${bgShift}px ${bgShift}px`,
        }}
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: '84px 86px 100px 86px',
          gap: 60,
          boxSizing: 'border-box',
        }}
      >
        {/* Sisi Kiri (~39%): Context + Judul + Tumpukan Kartu Feed */}
        <div style={{ flex: '0 0 39%', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Context Pill Atas */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                border: `2.5px solid ${accentColor}`,
                backgroundColor: 'rgba(255,255,255,0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
              }}
            >
              <SceneIcon icon={contextIcon} size={26} color={accentColor} />
            </div>
            <span
              style={{
                fontFamily: interFont,
                fontSize: 27,
                fontWeight: 700,
                color: '#f8fafc',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {contextText}
            </span>
          </div>

          {/* Judul Section */}
          <div>
            <div
              style={{
                fontFamily: oswaldFont,
                fontSize: 60,
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '0.03em',
                textTransform: 'uppercase',
                lineHeight: 1.05,
              }}
            >
              {sectionTitle}
            </div>
            <div
              style={{
                width: underlineWidth,
                height: 5,
                borderRadius: 3,
                backgroundColor: accentColor,
                marginTop: 8,
              }}
            />
          </div>

          {/* 3 Kartu Feed Utama */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 6 }}>
            {cards.slice(0, 3).map((card, idx) => {
              const cardStart = card.revealFrame ?? 12 + idx * 16;
              const enter = spring({
                frame: Math.max(0, frame - cardStart),
                fps,
                config: { damping: 14, stiffness: 120, mass: 0.75 },
              });
              return (
                <div
                  key={`${idx}-${card.author}`}
                  style={{
                    backgroundColor: isSocial ? '#ffffff' : 'rgba(15, 23, 42, 0.88)',
                    border: isSocial ? 'none' : `1.5px solid ${accentColor}66`,
                    borderRadius: 16,
                    padding: '16px 20px',
                    boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                    opacity: enter,
                    transform: `translateY(${interpolate(enter, [0, 1], [34, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        backgroundColor: card.avatarColor,
                        color: '#ffffff',
                        fontFamily: interFont,
                        fontWeight: 800,
                        fontSize: 16,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {card.avatarLetter}
                    </div>
                    <span
                      style={{
                        fontFamily: interFont,
                        fontSize: 18,
                        fontWeight: 700,
                        color: isSocial ? '#1e293b' : '#f8fafc',
                      }}
                    >
                      {card.author}
                    </span>
                    <span
                      style={{
                        fontFamily: interFont,
                        fontSize: 16,
                        color: isSocial ? '#94a3b8' : '#94a3b8',
                      }}
                    >
                      · {card.timeAgo}
                    </span>
                  </div>
                  <div
                    style={{
                      fontFamily: interFont,
                      fontSize: 22,
                      fontWeight: 800,
                      color: isSocial ? '#0f172a' : '#ffffff',
                      marginTop: 10,
                    }}
                  >
                    {card.headline}
                  </div>
                  {isSocial ? (
                    <div
                      style={{
                        display: 'flex',
                        gap: 20,
                        marginTop: 10,
                        fontFamily: interFont,
                        fontSize: 15,
                        fontWeight: 600,
                        color: '#64748b',
                      }}
                    >
                      <span>❤️ Suka</span>
                      <span>💬 Komentar</span>
                      <span>↗️ Bagikan</span>
                    </div>
                  ) : null}
                </div>
              );
            })}

            {/* Kartu ke-4 Opsional: Scroll-Dismiss (Dilewati begitu saja) */}
            {dismissedCard && frame >= dismissStart ? (
              <div
                style={{
                  backgroundColor: '#fef3c7',
                  border: '2px solid #f59e0b',
                  borderRadius: 16,
                  padding: '14px 18px',
                  boxShadow: '0 14px 32px rgba(0,0,0,0.5)',
                  opacity: dismissIn * (1 - dismissSwipeOut),
                  transform: `translateX(${interpolate(dismissSwipeOut, [0, 1], [0, -140])}px) translateY(${interpolate(dismissIn, [0, 1], [28, 0]) - dismissSwipeOut * 24}px)`,
                }}
              >
                <div style={{ fontFamily: interFont, fontSize: 15, fontWeight: 800, color: '#b45309' }}>
                  {dismissedCard.author} · {dismissedCard.timeAgo} (dilewati...)
                </div>
                <div style={{ fontFamily: interFont, fontSize: 20, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
                  {dismissedCard.headline}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Sisi Kanan (~56%): Kartu Media Berbingkai Putih Miring +1.2deg */}
        <div
          style={{
            position: 'relative',
            flex: '0 0 56%',
            height: 620,
            opacity: mediaEnter,
            transform: `translateX(${interpolate(mediaEnter, [0, 1], [70, 0])}px) scale(${interpolate(mediaEnter, [0, 1], [0.94, 1])}) rotate(1.2deg)`,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 22,
              border: '5px solid rgba(255, 255, 255, 0.92)',
              overflow: 'hidden',
              boxShadow: '0 30px 70px rgba(0, 0, 0, 0.68)',
              backgroundColor: '#030712',
            }}
          >
            <SpannedMediaImage
              fallbackAssetPath={assetPath}
              spannedMedia={spannedMedia}
              totalFrames={safeDuration}
            />
          </div>

          <div
            style={{
              position: 'absolute',
              top: -22,
              left: 30,
              backgroundColor: accentColor,
              color: '#0b0f19',
              fontFamily: oswaldFont,
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '8px 24px',
              borderRadius: 10,
              boxShadow: '0 10px 24px rgba(0, 0, 0, 0.45)',
            }}
          >
            {topBadge}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
