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
import type {
  DossierTheme,
  ResolvedStoryboardScene,
  SplitQuoteConfig,
} from '../../types/storyboard';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interItalicFont } = loadInter('italic', {
  weights: ['700', '800'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});

const THEME_PALETTES: Record<
  DossierTheme,
  { bgFrom: string; bgTo: string; accent: string; accentText: string; particleColor: string }
> = {
  'storm-cyan': {
    bgFrom: '#162436',
    bgTo: '#060a12',
    accent: '#38bdf8',
    accentText: '#04121f',
    particleColor: 'rgba(226, 232, 240, 0.72)',
  },
  'dark-amber': {
    bgFrom: '#2b1e16',
    bgTo: '#0e0a08',
    accent: '#f59e0b',
    accentText: '#0b0f19',
    particleColor: 'rgba(251, 191, 36, 0.55)',
  },
  'crimson-alert': {
    bgFrom: '#2c1218',
    bgTo: '#0c0608',
    accent: '#f43f5e',
    accentText: '#ffffff',
    particleColor: 'rgba(251, 113, 133, 0.55)',
  },
};

// 28 partikel deterministik (tanpa Math.random) untuk efek salju/debu/bara sinematik
const AMBIENT_PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  baseX: ((i * 73 + 19) % 100) * 19.2,
  baseY: ((i * 41 + 11) % 100) * 10.8,
  size: 2.5 + ((i * 7) % 6),
  speedY: 0.45 + ((i * 13) % 10) * 0.12,
  driftX: (((i % 5) - 2) * 0.25),
  opacity: 0.22 + ((i * 11) % 7) * 0.08,
  blur: i % 4 === 0 ? 1.5 : 0,
}));

export interface SplitQuoteSceneProps {
  scene: ResolvedStoryboardScene;
  quote: SplitQuoteConfig;
  fps: number;
}

export const SplitQuoteScene: React.FC<SplitQuoteSceneProps> = ({ scene, quote, fps }) => {
  const frame = useCurrentFrame();
  const totalFrames = Math.max(1, scene.durationInFrames);
  const palette = THEME_PALETTES[quote.theme || 'storm-cyan'];
  const particleMode = quote.particles ?? 'snow';

  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 105, mass: 0.9 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 12, stiffness: 140, mass: 0.7 },
  });

  const barScaleY = interpolate(frame, [6, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const quoteMarkEnter = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 13, stiffness: 130, mass: 0.7 },
  });

  const imgZoom = interpolate(frame, [0, totalFrames], [1.0, 1.06], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const bgShift = (frame * 0.35) % 48;

  const words = quote.quoteText.trim().split(/\s+/).filter(Boolean);
  const attributionDelay = 16 + Math.min(words.length, 16) * 2.5;
  const attributionOpacity = interpolate(frame, [attributionDelay, attributionDelay + 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const counterEnter = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 15, stiffness: 120, mass: 0.8 },
  });

  const normalizedDayCounter = React.useMemo(() => {
    const raw = quote.dayCounter as
      | string
      | { label?: string; subLabel?: string; progress?: number; icon?: string }
      | undefined;
    if (!raw) return null;
    if (typeof raw === 'string') {
      const label = raw.trim();
      if (!label) return null;
      return { label, subLabel: '', progress: 0.72, icon: undefined as string | undefined };
    }
    const rawProgress = Number(raw.progress);
    const safeProgress = Number.isFinite(rawProgress) ? Math.max(0, Math.min(1, rawProgress)) : 0.72;
    return {
      label: String(raw.label ?? '').trim() || 'FASE',
      subLabel: String(raw.subLabel ?? '').trim(),
      progress: safeProgress,
      icon: raw.icon,
    };
  }, [quote.dayCounter]);

  const counterProgress = normalizedDayCounter
    ? interpolate(frame, [12, 42], [0, normalizedDayCounter.progress], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      })
    : 0;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 28% 46%, ${palette.bgFrom} 0%, ${palette.bgTo} 86%)`,
        overflow: 'hidden',
      }}
    >
      {/* Pola garis diagonal halus */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(255,255,255,0.032) 0px, rgba(255,255,255,0.032) 2px, transparent 2px, transparent 26px)',
          backgroundPosition: `${bgShift}px ${bgShift}px`,
        }}
      />

      {/* Partikel atmosfer melayang (salju / debu / bara) */}
      {particleMode !== 'none' ? (
        <AbsoluteFill style={{ pointerEvents: 'none' }}>
          {AMBIENT_PARTICLES.map((p) => {
            const dirY = particleMode === 'embers' ? -1 : 1;
            const y = ((p.baseY + frame * p.speedY * dirY) % 1080 + 1080) % 1080;
            const x = ((p.baseX + frame * p.driftX + Math.sin((frame + p.id * 9) * 0.04) * 10) % 1920 + 1920) % 1920;
            return (
              <div
                key={p.id}
                style={{
                  position: 'absolute',
                  left: x,
                  top: y,
                  width: p.size,
                  height: p.size,
                  borderRadius: '50%',
                  backgroundColor: palette.particleColor,
                  opacity: p.opacity,
                  filter: p.blur ? `blur(${p.blur}px)` : undefined,
                }}
              />
            );
          })}
        </AbsoluteFill>
      ) : null}

      {/* Widget Opsional Sudut Kanan-Atas: Day / Progress Counter */}
      {normalizedDayCounter ? (
        <div
          style={{
            position: 'absolute',
            top: 34,
            right: 44,
            minWidth: 248,
            padding: '14px 20px',
            borderRadius: 12,
            backgroundColor: 'rgba(10, 17, 30, 0.78)',
            border: '1.5px solid rgba(148, 163, 184, 0.28)',
            boxShadow: '0 14px 34px rgba(0, 0, 0, 0.45)',
            opacity: counterEnter,
            transform: `translateY(${interpolate(counterEnter, [0, 1], [-18, 0])}px)`,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <span
              style={{
                fontFamily: oswaldFont,
                fontSize: 34,
                fontWeight: 700,
                letterSpacing: '0.04em',
                color: '#f8fafc',
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {normalizedDayCounter.label}
            </span>
            {normalizedDayCounter.icon ? (
              <span style={{ fontSize: 28, lineHeight: 1 }}>{normalizedDayCounter.icon}</span>
            ) : null}
          </div>

          {/* Progress Bar */}
          <div
            style={{
              width: '100%',
              height: 6,
              borderRadius: 999,
              backgroundColor: 'rgba(255, 255, 255, 0.14)',
              marginTop: 10,
              marginBottom: normalizedDayCounter.subLabel ? 8 : 2,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${counterProgress * 100}%`,
                height: '100%',
                borderRadius: 999,
                backgroundColor: palette.accent,
                boxShadow: `0 0 12px ${palette.accent}88`,
              }}
            />
          </div>

          {normalizedDayCounter.subLabel ? (
            <div
              style={{
                fontFamily: interFont,
                fontSize: 16,
                fontWeight: 600,
                letterSpacing: '0.06em',
                color: '#94a3b8',
                textTransform: 'uppercase',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {normalizedDayCounter.subLabel}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Layout Split-Screen 1920x1080 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: '100px 88px 120px 88px',
          gap: 72,
          boxSizing: 'border-box',
        }}
      >
        {/* Sisi Kiri (~55%): Kartu Media Berbingkai Putih Miring */}
        <div
          style={{
            position: 'relative',
            flex: '0 0 55%',
            height: 615,
            opacity: cardEnter,
            transform: `translateX(${interpolate(cardEnter, [0, 1], [-64, 0])}px) scale(${interpolate(cardEnter, [0, 1], [0.94, 1])}) rotate(-1.2deg)`,
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 20,
              border: '5px solid rgba(248, 250, 252, 0.92)',
              overflow: 'hidden',
              boxShadow: '0 32px 72px rgba(0, 0, 0, 0.68)',
              backgroundColor: '#030712',
            }}
          >
            <Img
              src={staticFile(scene.assetPath)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${imgZoom})`,
              }}
            />
          </div>

          {/* Badge Sudut Kiri-Atas */}
          {quote.topBadge ? (
            <div
              style={{
                position: 'absolute',
                top: -22,
                left: 28,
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
                opacity: badgePop,
                transform: `scale(${interpolate(badgePop, [0, 1], [0.82, 1])})`,
              }}
            >
              {quote.topBadge}
            </div>
          ) : null}
        </div>

        {/* Sisi Kanan (~40%): Blok Kutipan Editorial dengan Garis Vertikal Aksen */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'stretch',
            gap: 28,
          }}
        >
          {/* Garis Vertikal Aksen Tumbuh */}
          <div
            style={{
              width: 5,
              borderRadius: 4,
              backgroundColor: palette.accent,
              boxShadow: `0 0 18px ${palette.accent}66`,
              transformOrigin: 'top center',
              transform: `scaleY(${barScaleY})`,
              flexShrink: 0,
            }}
          />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'flex-start',
            }}
          >
            {/* Tanda Kutip Besar */}
            <div
              style={{
                fontFamily: interItalicFont,
                fontSize: 78,
                fontWeight: 800,
                lineHeight: 0.72,
                color: palette.accent,
                marginBottom: 14,
                opacity: quoteMarkEnter,
                transform: `translateY(${interpolate(quoteMarkEnter, [0, 1], [14, 0])}px)`,
              }}
            >
              “
            </div>

            {/* Teks Kutipan Bold Italic (Staggered per Kata) */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: 12,
                rowGap: 6,
                fontFamily: interItalicFont,
                fontSize: 44,
                fontWeight: 800,
                fontStyle: 'italic',
                color: '#f8fafc',
                lineHeight: 1.24,
                letterSpacing: '-0.01em',
                textShadow: '0 4px 18px rgba(0, 0, 0, 0.45)',
              }}
            >
              {words.map((word, idx) => {
                const wordStart = 12 + idx * 2.2;
                const wordProgress = interpolate(frame, [wordStart, wordStart + 9], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: Easing.bezier(0.22, 1, 0.36, 1),
                });
                return (
                  <span
                    key={`${idx}-${word}`}
                    style={{
                      display: 'inline-block',
                      opacity: wordProgress,
                      transform: `translateY(${interpolate(wordProgress, [0, 1], [14, 0])}px)`,
                    }}
                  >
                    {word}
                  </span>
                );
              })}
            </div>

            {/* Baris Atribusi */}
            {quote.attribution ? (
              <div
                style={{
                  marginTop: 26,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  fontFamily: interFont,
                  fontSize: 24,
                  fontWeight: 500,
                  color: '#94a3b8',
                  opacity: attributionOpacity,
                  transform: `translateY(${interpolate(attributionOpacity, [0, 1], [10, 0])}px)`,
                }}
              >
                <span>— {quote.attribution}</span>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    backgroundColor: '#94a3b8',
                    display: 'inline-block',
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
