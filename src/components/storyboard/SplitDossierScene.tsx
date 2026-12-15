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
import type { DossierTheme, ResolvedStoryboardScene, SplitDossierConfig } from '../../types/storyboard';
import { SpannedMediaImage } from './SpannedMediaImage';
import { SceneIcon } from '../common/SceneIcon';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin'],
});

const THEME_PALETTES: Record<
  DossierTheme,
  { bgFrom: string; bgTo: string; accent: string; accentText: string }
> = {
  'dark-amber': {
    bgFrom: '#2b1e16',
    bgTo: '#0e0a08',
    accent: '#f59e0b',
    accentText: '#0b0f19',
  },
  'storm-cyan': {
    bgFrom: '#132030',
    bgTo: '#060a12',
    accent: '#38bdf8',
    accentText: '#04121f',
  },
  'crimson-alert': {
    bgFrom: '#2c1218',
    bgTo: '#0c0608',
    accent: '#f43f5e',
    accentText: '#ffffff',
  },
};

export interface SplitDossierSceneProps {
  scene: ResolvedStoryboardScene;
  dossier: SplitDossierConfig;
  fps: number;
}

export const SplitDossierScene: React.FC<SplitDossierSceneProps> = ({
  scene,
  dossier,
  fps,
}) => {
  const frame = useCurrentFrame();
  const totalFrames = Math.max(1, scene.durationInFrames);
  const palette = THEME_PALETTES[dossier.theme || 'dark-amber'];

  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 105, mass: 0.9 },
  });

  const titleEnter = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 15, stiffness: 115, mass: 0.8 },
  });

  const underlineWidth = interpolate(frame, [10, 26], [0, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const imgZoom = interpolate(frame, [0, totalFrames], [1.0, 1.07], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bgShift = (frame * 0.4) % 48;

  const pillDelay = dossier.bottomPillRevealFrame ?? 16 + dossier.bullets.length * 8;
  const pillEnter = spring({
    frame: Math.max(0, frame - pillDelay),
    fps,
    config: { damping: 12, stiffness: 130, mass: 0.7 },
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 30% 45%, ${palette.bgFrom} 0%, ${palette.bgTo} 85%)`,
        overflow: 'hidden',
      }}
    >
      {/* Pola garis diagonal halus */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 2px, transparent 2px, transparent 24px)',
          backgroundPosition: `${bgShift}px ${bgShift}px`,
        }}
      />

      {/* Layout Split-Screen 1920x1080 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: '90px 88px 130px 88px',
          gap: 64,
          boxSizing: 'border-box',
        }}
      >
        {/* Sisi Kiri (~57%): Kartu Media Berbingkai Putih Miring */}
        <div
          style={{
            position: 'relative',
            flex: '0 0 57%',
            height: 610,
            opacity: cardEnter,
            transform: `translateX(${interpolate(cardEnter, [0, 1], [-70, 0])}px) scale(${interpolate(cardEnter, [0, 1], [0.94, 1])}) rotate(-1.2deg)`,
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
              fallbackAssetPath={scene.assetPath}
              spannedMedia={scene.spannedMedia}
              totalFrames={totalFrames}
            />
          </div>

          {/* Tag Sudut Kiri Atas */}
          <div
            style={{
              position: 'absolute',
              top: -22,
              left: 30,
              backgroundColor: palette.accent,
              color: palette.accentText,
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
            {dossier.topBadge}
          </div>
        </div>

        {/* Sisi Kanan (~38%): Panel Info Terstruktur */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
          }}
        >
          {/* Judul Condensed */}
          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 66,
              fontWeight: 700,
              letterSpacing: '0.03em',
              color: '#ffffff',
              textTransform: 'uppercase',
              lineHeight: 1.05,
              opacity: titleEnter,
              transform: `translateY(${interpolate(titleEnter, [0, 1], [18, 0])}px)`,
            }}
          >
            {dossier.title}
          </div>

          {/* Garis Aksen Tumbuh */}
          <div
            style={{
              width: underlineWidth,
              height: 5,
              borderRadius: 3,
              backgroundColor: palette.accent,
              marginTop: 12,
              marginBottom: dossier.bullets.length >= 4 ? 24 : 34,
            }}
          />

          {/* Daftar Poin Bullet Berikon Bulat (Staggered, mendukung hingga 4 poin) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: dossier.bullets.length >= 4 ? 18 : 24,
              width: '100%',
            }}
          >
            {dossier.bullets.slice(0, 4).map((item, idx) => {
              const bulletStart = item.revealFrame ?? 14 + idx * 8;
              const isCompact = dossier.bullets.length >= 4;
              const itemSpring = spring({
                frame: Math.max(0, frame - bulletStart),
                fps,
                config: { damping: 14, stiffness: 120, mass: 0.75 },
              });
              return (
                <div
                  key={`${idx}-${item.text}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: isCompact ? 18 : 20,
                    opacity: itemSpring,
                    transform: `translateX(${interpolate(itemSpring, [0, 1], [28, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      width: isCompact ? 56 : 64,
                      height: isCompact ? 56 : 64,
                      borderRadius: '50%',
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      border: `2.5px solid ${palette.accent}`,
                      boxShadow: `0 0 18px ${palette.accent}33`,
                    }}
                  >
                    <SceneIcon
                      icon={item.icon}
                      size={isCompact ? 26 : 30}
                      color={palette.accent}
                    />
                  </div>
                  <span
                    style={{
                      fontFamily: interFont,
                      fontSize: isCompact ? 25 : 28,
                      fontWeight: 700,
                      color: '#f8fafc',
                      lineHeight: 1.28,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {item.text}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Status Pill Badge Bawah */}
          <div
            style={{
              marginTop: 36,
              backgroundColor: palette.accent,
              color: palette.accentText,
              fontFamily: oswaldFont,
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '10px 26px',
              borderRadius: 10,
              opacity: pillEnter,
              transform: `scale(${interpolate(pillEnter, [0, 1], [0.85, 1])})`,
              boxShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
            }}
          >
            {dossier.bottomPill}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
