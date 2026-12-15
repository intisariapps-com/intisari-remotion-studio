import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadJetBrains } from '@remotion/google-fonts/JetBrainsMono';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';

const { fontFamily: monoFont } = loadJetBrains('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });

export interface ClockSubwayLedProps {
  backgroundAssetPath: string;
  stationName?: string;
  displayTime?: string;
  alertStatus?: string;
  ledColor?: string;
  fps: number;
}

export const ClockSubwayLed: React.FC<ClockSubwayLedProps> = ({
  backgroundAssetPath,
  stationName = 'PERON SELATAN · JALUR 2',
  displayTime = '23:40',
  alertStatus = 'KERETA TERAKHIR · PINTU BANJIR AKTIF',
  ledColor = '#f43f5e',
  fps,
}) => {
  const frame = useCurrentFrame();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const blink = Math.floor(frame / 14) % 2 === 0;
  const [hh, mm] = displayTime.split(':');

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(6px) brightness(0.28)', transform: 'scale(1.06)' }}
      />
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          opacity: enter,
          transform: `scale(${interpolate(enter, [0, 1], [0.92, 1])})`,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 980,
            backgroundColor: '#090b10',
            border: '4px solid #334155',
            borderRadius: 20,
            padding: '44px 64px',
            boxShadow: `0 30px 90px rgba(0,0,0,0.88), inset 0 0 40px ${ledColor}22`,
            textAlign: 'center',
            overflow: 'hidden',
          }}
        >
          {/* Scanline CRT halus */}
          <AbsoluteFill
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 2px, transparent 2px, transparent 5px)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ fontFamily: oswaldFont, fontSize: 32, color: '#94a3b8', letterSpacing: '0.18em' }}>
            {stationName}
          </div>

          <div
            style={{
              fontFamily: monoFont,
              fontSize: 188,
              lineHeight: 1.05,
              color: ledColor,
              margin: '18px 0',
              fontVariantNumeric: 'tabular-nums',
              textShadow: `0 0 36px ${ledColor}cc, 0 0 80px ${ledColor}55`,
            }}
          >
            <span>{hh}</span>
            <span style={{ opacity: blink ? 1 : 0.18 }}>:</span>
            <span>{mm}</span>
          </div>

          <div
            style={{
              display: 'inline-block',
              fontFamily: monoFont,
              fontSize: 24,
              color: blink ? '#ffffff' : ledColor,
              backgroundColor: `${ledColor}26`,
              border: `1.5px solid ${ledColor}`,
              borderRadius: 8,
              padding: '10px 24px',
              letterSpacing: '0.12em',
            }}
          >
            ● {alertStatus}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
