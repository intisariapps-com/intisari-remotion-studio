import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

export interface MapPinFlyoverSceneProps {
  title: string;
  originLabel: string;
  destLabel: string;
  distanceLabel: string;
  accentColor?: string;
  fps: number;
}

export const MapPinFlyoverScene: React.FC<MapPinFlyoverSceneProps> = ({
  title,
  originLabel,
  destLabel,
  distanceLabel,
  accentColor = '#38bdf8',
  fps,
}) => {
  const frame = useCurrentFrame();

  const routeProgress = interpolate(frame, [18, 95], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.25, 0.8, 0.25, 1),
  });

  // Kurva rute melengkung dari titik asal (kiri) ke tujuan (kanan)
  const routePath = 'M 380 420 Q 960 170 1480 620';
  const evolved = evolvePath(routeProgress, routePath);

  const originPop = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 12, stiffness: 130 } });
  const destPop = spring({ frame: Math.max(0, frame - 88), fps, config: { damping: 12, stiffness: 130 } });
  const pulse = 1 + 0.32 * Math.sin(frame * 0.22);

  const mapZoom = interpolate(frame, [0, 165], [1.0, 1.07], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 50% 45%, #111c2d 0%, #050912 90%)',
        overflow: 'hidden',
      }}
    >
      {/* Grid Blueprint Peta Vektor */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.08) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          transform: `scale(${mapZoom})`,
        }}
      />

      {/* Judul Atas */}
      <div
        style={{
          position: 'absolute',
          top: 56,
          left: 80,
          fontFamily: oswaldFont,
          fontSize: 54,
          color: '#ffffff',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          textShadow: '0 6px 24px rgba(0,0,0,0.8)',
        }}
      >
        {title}
      </div>

      {/* SVG Peta Vektor Abstrak + Rute & Pin */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, transform: `scale(${mapZoom})` }}>
        {/* Siluet Daratan Abstrak */}
        <path
          d="M 180 340 L 420 290 L 560 410 L 480 540 L 240 500 Z"
          fill="rgba(148, 163, 184, 0.14)"
          stroke="rgba(148, 163, 184, 0.35)"
          strokeWidth={2}
        />
        <path
          d="M 1220 560 L 1460 530 L 1680 610 L 1600 720 L 1300 690 Z"
          fill="rgba(56, 189, 248, 0.16)"
          stroke="rgba(56, 189, 248, 0.45)"
          strokeWidth={2}
        />

        {/* Garis Rute Bayangan */}
        <path d={routePath} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={6} strokeDasharray="14 14" />

        {/* Garis Rute Aktif Menggambar Otomatis */}
        <path
          d={routePath}
          fill="none"
          stroke={accentColor}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={evolved.strokeDasharray}
          strokeDashoffset={evolved.strokeDashoffset}
        />

        {/* Pin Asal */}
        <g opacity={originPop}>
          <circle cx={380} cy={420} r={42 * pulse} fill="none" stroke="#f43f5e" strokeWidth={3} opacity={0.5} />
          <circle cx={380} cy={420} r={16} fill="#f43f5e" stroke="#ffffff" strokeWidth={4} />
        </g>

        {/* Pin Tujuan */}
        <g opacity={destPop}>
          <circle cx={1480} cy={620} r={46 * pulse} fill="none" stroke={accentColor} strokeWidth={3} opacity={0.6} />
          <circle cx={1480} cy={620} r={16} fill={accentColor} stroke="#ffffff" strokeWidth={4} />
        </g>
      </svg>

      {/* Label Titik Asal */}
      <div
        style={{
          position: 'absolute',
          left: 240,
          top: 472,
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          border: '2px solid #f43f5e',
          borderRadius: 12,
          padding: '12px 22px',
          fontFamily: interFont,
          fontSize: 24,
          fontWeight: 800,
          color: '#ffffff',
          opacity: originPop,
        }}
      >
        🌋 {originLabel}
      </div>

      {/* Badge Jarak / Informasi Tengah */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 290,
          transform: 'translateX(-50%)',
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          border: `2px solid ${accentColor}`,
          borderRadius: 999,
          padding: '10px 28px',
          fontFamily: oswaldFont,
          fontSize: 30,
          color: accentColor,
          letterSpacing: '0.06em',
          opacity: interpolate(routeProgress, [0.35, 0.65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
        }}
      >
        {distanceLabel}
      </div>

      {/* Label Titik Tujuan */}
      <div
        style={{
          position: 'absolute',
          left: 1300,
          top: 676,
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          border: `2px solid ${accentColor}`,
          borderRadius: 12,
          padding: '12px 22px',
          fontFamily: interFont,
          fontSize: 24,
          fontWeight: 800,
          color: '#ffffff',
          opacity: destPop,
        }}
      >
        📍 {destLabel}
      </div>
    </AbsoluteFill>
  );
};
