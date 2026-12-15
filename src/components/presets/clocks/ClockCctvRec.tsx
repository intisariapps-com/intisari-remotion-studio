import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadJetBrains } from '@remotion/google-fonts/JetBrainsMono';

const { fontFamily: monoFont } = loadJetBrains('normal', { weights: ['700'], subsets: ['latin'] });

export interface ClockCctvRecProps {
  backgroundAssetPath: string;
  cameraId?: string;
  datePrefix?: string;
  startSeconds?: number; // misal 23*3600 + 40*60 + 10
  fps: number;
}

const formatClock = (totalSec: number): string => {
  const s = totalSec % 86400;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
};

export const ClockCctvRec: React.FC<ClockCctvRecProps> = ({
  backgroundAssetPath,
  cameraId = 'CAM-02 // MEZZANINE SOUTH',
  datePrefix = '2026-12-12',
  startSeconds = 23 * 3600 + 40 * 60 + 10,
  fps,
}) => {
  const frame = useCurrentFrame();
  const elapsedSec = Math.floor(frame / fps);
  const frameInSec = frame % fps;
  const recVisible = Math.floor(frame / 15) % 2 === 0;
  const zoom = interpolate(frame, [0, 150], [1.02, 1.08], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const cornerStyle: React.CSSProperties = {
    position: 'absolute',
    width: 64,
    height: 64,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    borderStyle: 'solid',
    borderWidth: 0,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(backgroundAssetPath)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'contrast(1.12) saturate(0.72) brightness(0.82)',
          transform: `scale(${zoom})`,
        }}
      />

      {/* Scanline halus CCTV */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.2) 0px, rgba(0,0,0,0.2) 1px, transparent 1px, transparent 4px)',
          pointerEvents: 'none',
        }}
      />

      {/* 4 Sudut Viewfinder */}
      <div style={{ ...cornerStyle, top: 48, left: 56, borderTopWidth: 4, borderLeftWidth: 4 }} />
      <div style={{ ...cornerStyle, top: 48, right: 56, borderTopWidth: 4, borderRightWidth: 4 }} />
      <div style={{ ...cornerStyle, bottom: 48, left: 56, borderBottomWidth: 4, borderLeftWidth: 4 }} />
      <div style={{ ...cornerStyle, bottom: 48, right: 56, borderBottomWidth: 4, borderRightWidth: 4 }} />

      {/* Pojok Kiri Atas: REC Indicator */}
      <div
        style={{
          position: 'absolute',
          top: 72,
          left: 88,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontFamily: monoFont,
          fontSize: 32,
          color: '#ffffff',
          textShadow: '0 2px 10px rgba(0,0,0,0.9)',
        }}
      >
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: '50%',
            backgroundColor: '#ef4444',
            opacity: recVisible ? 1 : 0.15,
            boxShadow: '0 0 18px #ef4444',
          }}
        />
        <span>REC</span>
      </div>

      {/* Pojok Kanan Atas: Kamera & Kualitas */}
      <div
        style={{
          position: 'absolute',
          top: 74,
          right: 88,
          fontFamily: monoFont,
          fontSize: 26,
          color: '#e2e8f0',
          textShadow: '0 2px 10px rgba(0,0,0,0.9)',
          letterSpacing: '0.08em',
        }}
      >
        {cameraId}
      </div>

      {/* Pojok Kiri Bawah: Live Timestamp */}
      <div
        style={{
          position: 'absolute',
          bottom: 72,
          left: 88,
          fontFamily: monoFont,
          fontSize: 36,
          color: '#ffffff',
          fontVariantNumeric: 'tabular-nums',
          textShadow: '0 2px 12px rgba(0,0,0,0.95)',
        }}
      >
        {datePrefix} &nbsp;{formatClock(startSeconds + elapsedSec)}:{String(frameInSec).padStart(2, '0')}
      </div>

      {/* Pojok Kanan Bawah: Audio/Battery Indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: 76,
          right: 88,
          fontFamily: monoFont,
          fontSize: 24,
          color: '#facc15',
          textShadow: '0 2px 10px rgba(0,0,0,0.9)',
        }}
      >
        BAT 20% · IR-NIGHT
      </div>
    </AbsoluteFill>
  );
};
