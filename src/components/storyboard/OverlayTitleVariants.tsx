import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { ParsedOverlay } from '../../types/storyboard';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin'],
});

export interface OverlayTitleVariantsProps {
  overlay: ParsedOverlay;
  localFrame: number;
  fps: number;
  fadeOut: number;
}

const extractWatermarkToken = (text: string): string | null => {
  const numMatch = text.match(/(\d+)/);
  if (!numMatch) return null;
  return numMatch[1].padStart(2, '0');
};

/**
 * Merender 5 varian overlay sinematik tanpa kotak berat (center editorial, time-stamp,
 * kinetic split, alert impact, dan lower-third editorial) agar visual selalu segar & anti-monoton.
 */
export const OverlayTitleVariants: React.FC<OverlayTitleVariantsProps> = ({
  overlay,
  localFrame,
  fps,
  fadeOut,
}) => {
  const variant = overlay.variant ?? 'center-editorial-title';
  const accent =
    overlay.accentColor || (variant === 'center-alert-impact' ? '#f43f5e' : '#f59e0b');

  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 118, mass: 0.82 },
  });
  const lineGrow = interpolate(localFrame, [4, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const subSpring = spring({
    frame: Math.max(0, localFrame - 7),
    fps,
    config: { damping: 15, stiffness: 120, mass: 0.8 },
  });

  if (variant === 'lower-third-editorial') {
    return (
      <AbsoluteFill
        style={{
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
          paddingLeft: 72,
          paddingBottom: 68,
          paddingRight: 120,
          pointerEvents: 'none',
          opacity: enter * fadeOut,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'stretch',
            gap: 20,
            transform: `translateX(${interpolate(enter, [0, 1], [-48, 0])}px)`,
          }}
        >
          <div
            style={{
              width: 7,
              borderRadius: 4,
              backgroundColor: accent,
              boxShadow: `0 0 18px ${accent}88`,
              transform: `scaleY(${lineGrow})`,
              transformOrigin: 'top center',
            }}
          />
          <div
            style={{
              background: 'linear-gradient(90deg, rgba(3, 7, 18, 0.86) 0%, rgba(3, 7, 18, 0.45) 85%, rgba(3, 7, 18, 0) 100%)',
              padding: '12px 48px 12px 20px',
              borderRadius: '0 10px 10px 0',
            }}
          >
            {overlay.eyebrow ? (
              <div
                style={{
                  fontFamily: interFont,
                  fontSize: 20,
                  fontWeight: 800,
                  letterSpacing: '0.2em',
                  color: accent,
                  textTransform: 'uppercase',
                  marginBottom: 4,
                }}
              >
                {overlay.eyebrow}
              </div>
            ) : null}
            <div
              style={{
                fontFamily: oswaldFont,
                fontSize: 52,
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '0.03em',
                lineHeight: 1.08,
                textTransform: 'uppercase',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.85)',
              }}
            >
              {overlay.text}
            </div>
            {overlay.subtitle ? (
              <div
                style={{
                  fontFamily: interFont,
                  fontSize: 22,
                  fontWeight: 600,
                  color: '#e2e8f0',
                  marginTop: 6,
                  opacity: subSpring,
                }}
              >
                {overlay.subtitle}
              </div>
            ) : null}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (variant === 'center-kinetic-split') {
    const parts = overlay.text.split(/\s*[|·]\s*/);
    const leftText = parts[0] || overlay.text;
    const rightText = parts[1] || overlay.subtitle || '';
    const leftX = interpolate(enter, [0, 1], [-80, 0]);
    const rightX = interpolate(enter, [0, 1], [80, 0]);

    return (
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          pointerEvents: 'none',
          opacity: fadeOut,
        }}
      >
        <AbsoluteFill
          style={{
            opacity: enter,
            background:
              'radial-gradient(ellipse 75% 42% at 50% 50%, rgba(3, 7, 18, 0.68) 0%, rgba(3, 7, 18, 0.24) 60%, rgba(3, 7, 18, 0) 100%)',
          }}
        />
        <div
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            maxWidth: '88%',
          }}
        >
          {overlay.eyebrow ? (
            <div
              style={{
                fontFamily: interFont,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: '0.26em',
                color: accent,
                textTransform: 'uppercase',
                opacity: enter,
              }}
            >
              {overlay.eyebrow}
            </div>
          ) : null}
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            <span
              style={{
                fontFamily: oswaldFont,
                fontSize: 78,
                fontWeight: 700,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.02em',
                transform: `translateX(${leftX}px)`,
                opacity: enter,
                textShadow: '0 8px 28px rgba(0, 0, 0, 0.9)',
              }}
            >
              {leftText}
            </span>
            {rightText ? (
              <>
                <div
                  style={{
                    width: 5,
                    height: 68,
                    borderRadius: 3,
                    backgroundColor: accent,
                    boxShadow: `0 0 22px ${accent}`,
                    transform: `scaleY(${lineGrow})`,
                  }}
                />
                <span
                  style={{
                    fontFamily: oswaldFont,
                    fontSize: 78,
                    fontWeight: 700,
                    color: accent,
                    textTransform: 'uppercase',
                    letterSpacing: '0.02em',
                    transform: `translateX(${rightX}px)`,
                    opacity: enter,
                    textShadow: `0 8px 28px rgba(0, 0, 0, 0.9), 0 0 24px ${accent}55`,
                  }}
                >
                  {rightText}
                </span>
              </>
            ) : null}
          </div>
          {overlay.subtitle && parts.length > 1 ? (
            <div
              style={{
                fontFamily: interFont,
                fontSize: 26,
                fontWeight: 600,
                color: '#f1f5f9',
                opacity: subSpring,
                textShadow: '0 4px 16px rgba(0,0,0,0.88)',
              }}
            >
              {overlay.subtitle}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    );
  }

  // Varian center-editorial-title, center-time-stamp, dan center-alert-impact
  const watermark = variant === 'center-time-stamp' ? extractWatermarkToken(overlay.text) : null;
  const isAlert = variant === 'center-alert-impact';
  const textBlur = interpolate(localFrame, [0, 12], [6, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        opacity: fadeOut,
      }}
    >
      <AbsoluteFill
        style={{
          opacity: enter,
          background: isAlert
            ? 'radial-gradient(ellipse 74% 48% at 50% 50%, rgba(28, 5, 12, 0.72) 0%, rgba(3, 7, 18, 0.28) 62%, rgba(3, 7, 18, 0) 100%)'
            : 'radial-gradient(ellipse 72% 46% at 50% 50%, rgba(3, 7, 18, 0.64) 0%, rgba(3, 7, 18, 0.22) 60%, rgba(3, 7, 18, 0) 100%)',
        }}
      />

      {watermark ? (
        <div
          style={{
            position: 'absolute',
            fontFamily: oswaldFont,
            fontSize: 320,
            fontWeight: 700,
            color: accent,
            opacity: enter * 0.16,
            letterSpacing: '-0.03em',
            fontVariantNumeric: 'tabular-nums',
            userSelect: 'none',
          }}
        >
          {watermark}
        </div>
      ) : null}

      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          maxWidth: '84%',
          transform: `translateY(${interpolate(enter, [0, 1], [22, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
          filter: textBlur > 0.2 ? `blur(${textBlur}px)` : undefined,
        }}
      >
        {overlay.eyebrow ? (
          <div
            style={{
              fontFamily: interFont,
              fontSize: 24,
              fontWeight: 800,
              letterSpacing: `${interpolate(localFrame, [0, 14], [0.16, 0.28], { extrapolateRight: 'clamp' })}em`,
              color: accent,
              textTransform: 'uppercase',
              textShadow: '0 2px 16px rgba(0,0,0,0.85)',
              marginBottom: 8,
              opacity: enter,
            }}
          >
            {overlay.eyebrow}
          </div>
        ) : null}

        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 88,
            fontWeight: 700,
            color: '#ffffff',
            textTransform: 'uppercase',
            letterSpacing: '0.02em',
            lineHeight: 1.04,
            textShadow: isAlert
              ? `0 10px 36px rgba(0,0,0,0.95), 0 0 28px ${accent}66`
              : '0 10px 36px rgba(0,0,0,0.95)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {overlay.text}
        </div>

        <div
          style={{
            width: 340,
            height: 4,
            borderRadius: 2,
            marginTop: 14,
            background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
            boxShadow: `0 0 18px ${accent}99`,
            transform: `scaleX(${lineGrow})`,
          }}
        />

        {overlay.subtitle ? (
          <div
            style={{
              fontFamily: interFont,
              fontSize: 28,
              fontWeight: 600,
              color: '#f1f5f9',
              marginTop: 14,
              opacity: subSpring,
              transform: `translateY(${interpolate(subSpring, [0, 1], [10, 0])}px)`,
              textShadow: '0 4px 18px rgba(0,0,0,0.9)',
            }}
          >
            {overlay.subtitle}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
