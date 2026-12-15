import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { evolvePath } from '@remotion/paths';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['700', '800'], subsets: ['latin'] });

export interface CalloutSpotlightOverlayProps {
  assetPath: string;
  targetX: number; // koordinat 1920x1080
  targetY: number;
  labelX: number;
  labelY: number;
  title: string;
  subtitle: string;
  accentColor?: string;
  fps: number;
}

export const CalloutSpotlightOverlay: React.FC<CalloutSpotlightOverlayProps> = ({
  assetPath,
  targetX,
  targetY,
  labelX,
  labelY,
  title,
  subtitle,
  accentColor = '#facc15',
  fps,
}) => {
  const frame = useCurrentFrame();

  const zoom = interpolate(frame, [0, 165], [1.0, 1.09], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const lineProgress = interpolate(frame, [14, 46], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const elbowX = targetX + (labelX - targetX) * 0.45;
  const pathD = `M ${targetX} ${targetY} L ${elbowX} ${labelY + 42} L ${labelX} ${labelY + 42}`;
  const evolved = evolvePath(lineProgress, pathD);

  const pulse = 1 + 0.18 * Math.sin(frame * 0.25);
  const labelPop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 14, stiffness: 120, mass: 0.75 },
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <Img
        src={staticFile(assetPath)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
        }}
      />

      {/* Vignette Spotlight yang menyorot titik target */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle 280px at ${targetX}px ${targetY}px, rgba(0,0,0,0) 0%, rgba(3,7,18,0.62) 100%)`,
        }}
      />

      {/* Garis Panah SVG & Lingkaran Target */}
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        {/* Radar Ring Berdenyut */}
        <circle
          cx={targetX}
          cy={targetY}
          r={48 * pulse}
          fill="none"
          stroke={accentColor}
          strokeWidth={3}
          opacity={0.55}
        />
        <circle cx={targetX} cy={targetY} r={16} fill={accentColor} stroke="#ffffff" strokeWidth={4} />

        {/* Garis Callout Evolving */}
        <path
          d={pathD}
          fill="none"
          stroke={accentColor}
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={evolved.strokeDasharray}
          strokeDashoffset={evolved.strokeDashoffset}
        />
      </svg>

      {/* Kartu Label Callout */}
      <div
        style={{
          position: 'absolute',
          left: labelX,
          top: labelY,
          backgroundColor: 'rgba(9, 13, 24, 0.9)',
          border: `2.5px solid ${accentColor}`,
          borderRadius: 16,
          padding: '20px 30px',
          maxWidth: 520,
          boxShadow: `0 20px 50px rgba(0,0,0,0.75), 0 0 30px ${accentColor}33`,
          opacity: labelPop,
          transform: `scale(${interpolate(labelPop, [0, 1], [0.88, 1])})`,
        }}
      >
        <div style={{ fontFamily: oswaldFont, fontSize: 40, color: accentColor, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
          {title}
        </div>
        <div style={{ fontFamily: interFont, fontSize: 24, fontWeight: 700, color: '#f8fafc', marginTop: 6 }}>
          {subtitle}
        </div>
      </div>
    </AbsoluteFill>
  );
};
