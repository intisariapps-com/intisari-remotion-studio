import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin'],
});

export interface BreakingNewsChyronProps {
  backgroundAssetPath?: string;
  channelBadge: string;
  frequencyLabel: string;
  headline: string;
  subHeadline: string;
  tickerText: string;
  accentColor?: string;
  fps: number;
}

const WAVE_BARS = Array.from({ length: 20 }, (_, i) => i);

export const BreakingNewsChyron: React.FC<BreakingNewsChyronProps> = ({
  backgroundAssetPath,
  channelBadge,
  frequencyLabel,
  headline,
  subHeadline,
  tickerText,
  accentColor = '#ef4444',
  fps,
}) => {
  const frame = useCurrentFrame();

  const barEnter = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.85 },
  });

  const liveDotOpacity = Math.sin(frame * 0.25) > 0 ? 1 : 0.25;
  const tickerX = interpolate(frame, [0, 150], [0, -780]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#050811', overflow: 'hidden' }}>
      {backgroundAssetPath ? (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.72,
          }}
        />
      ) : null}

      {/* Gradient pelindung bawah untuk chyron */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(5,8,17,0.55) 0%, rgba(5,8,17,0.12) 45%, rgba(5,8,17,0.92) 85%, rgba(5,8,17,0.98) 100%)',
        }}
      />

      {/* Top-Left Live Emergency Pill + Waveform */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 64,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 18,
          padding: '12px 24px',
          borderRadius: 12,
          backgroundColor: 'rgba(10, 15, 28, 0.86)',
          border: `2px solid ${accentColor}`,
          boxShadow: `0 12px 32px ${accentColor}33`,
        }}
      >
        <div
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            backgroundColor: accentColor,
            opacity: liveDotOpacity,
            boxShadow: `0 0 12px ${accentColor}`,
          }}
        />
        <span
          style={{
            fontFamily: oswaldFont,
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: '#ffffff',
            textTransform: 'uppercase',
          }}
        >
          {channelBadge}
        </span>
        <span style={{ color: '#475569', fontSize: 24 }}>|</span>
        <span
          style={{
            fontFamily: interFont,
            fontSize: 22,
            fontWeight: 700,
            color: '#cbd5e1',
            letterSpacing: '0.06em',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {frequencyLabel}
        </span>

        {/* Equalizer Audio Radio */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            height: 28,
            marginLeft: 8,
          }}
        >
          {WAVE_BARS.map((idx) => {
            const h = 6 + Math.abs(Math.sin(frame * 0.22 + idx * 0.7)) * 20;
            return (
              <div
                key={idx}
                style={{
                  width: 4,
                  height: h,
                  borderRadius: 2,
                  backgroundColor: accentColor,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Bottom Broadcast Chyron */}
      <div
        style={{
          position: 'absolute',
          left: 64,
          right: 64,
          bottom: 58,
          opacity: barEnter,
          transform: `translateY(${interpolate(barEnter, [0, 1], [60, 0])}px)`,
        }}
      >
        {/* Pita Label Atas */}
        <div style={{ display: 'inline-flex', alignItems: 'center' }}>
          <div
            style={{
              backgroundColor: accentColor,
              color: '#ffffff',
              fontFamily: oswaldFont,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              padding: '8px 26px',
              borderTopLeftRadius: 10,
              borderTopRightRadius: 10,
            }}
          >
            BREAKING NEWS · DARURAT NASIONAL
          </div>
        </div>

        {/* Blok Headline Utama */}
        <div
          style={{
            backgroundColor: 'rgba(11, 18, 32, 0.94)',
            borderLeft: `8px solid ${accentColor}`,
            padding: '26px 36px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.72)',
          }}
        >
          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 58,
              fontWeight: 700,
              color: '#ffffff',
              textTransform: 'uppercase',
              letterSpacing: '0.02em',
              lineHeight: 1.08,
            }}
          >
            {headline}
          </div>
          <div
            style={{
              fontFamily: interFont,
              fontSize: 26,
              fontWeight: 600,
              color: '#cbd5e1',
              marginTop: 10,
            }}
          >
            {subHeadline}
          </div>
        </div>

        {/* Running Ticker Bawah */}
        <div
          style={{
            backgroundColor: '#020617',
            borderTop: '1.5px solid rgba(148, 163, 184, 0.22)',
            padding: '12px 24px',
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            borderBottomLeftRadius: 10,
            borderBottomRightRadius: 10,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              fontFamily: interFont,
              fontSize: 22,
              fontWeight: 700,
              color: '#fbbf24',
              letterSpacing: '0.04em',
              transform: `translateX(${tickerX}px)`,
            }}
          >
            {tickerText} &nbsp;&nbsp;•&nbsp;&nbsp; {tickerText}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
