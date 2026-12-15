import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { SpannedMediaSlice } from '../../types/storyboard';
import { SpannedMediaImage } from '../storyboard/SpannedMediaImage';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['600', '700', '800'], subsets: ['latin'] });

export interface TimelineNodeItem {
  label: string;
  status: string;
  detail: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface TimelineTrackerSceneProps {
  backgroundAssetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  title: string;
  nodes: TimelineNodeItem[];
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

export const TimelineTrackerScene: React.FC<TimelineTrackerSceneProps> = ({
  backgroundAssetPath,
  spannedMedia,
  title,
  nodes,
  accentColor = '#38bdf8',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeDuration = Math.max(1, durationInFrames);

  // Progres garis timeline: sinkron ke revealFrame tiap node jika tersedia, atau linear smooth
  const hasCueFrames =
    nodes.length > 1 && nodes.every((n) => typeof n.revealFrame === 'number');

  let progress = 0;
  if (hasCueFrames) {
    for (let i = 0; i < nodes.length - 1; i++) {
      const f0 = nodes[i].revealFrame ?? 0;
      const f1 = Math.max(f0 + 1, nodes[i + 1].revealFrame ?? safeDuration);
      if (frame >= f1) {
        progress = i + 1;
      } else if (frame >= f0) {
        progress =
          i +
          interpolate(frame, [f0, f1], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.bezier(0.25, 0.8, 0.25, 1),
          });
        break;
      }
    }
  } else {
    progress = interpolate(frame, [15, safeDuration - 20], [0, Math.max(0, nodes.length - 1)], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.25, 0.8, 0.25, 1),
    });
  }
  const activeIdx = Math.min(nodes.length - 1, Math.round(progress));
  const linePercent = nodes.length > 1 ? (progress / (nodes.length - 1)) * 100 : 100;

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712', overflow: 'hidden' }}>
      <AbsoluteFill style={{ filter: 'blur(6px) brightness(0.28)', transform: 'scale(1.06)' }}>
        <SpannedMediaImage
          fallbackAssetPath={backgroundAssetPath}
          spannedMedia={spannedMedia}
          totalFrames={safeDuration}
        />
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: '80px 110px',
          gap: 60,
        }}
      >
        <div
          style={{
            fontFamily: oswaldFont,
            fontSize: 66,
            color: '#ffffff',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            textShadow: '0 6px 24px rgba(0,0,0,0.85)',
          }}
        >
          {title}
        </div>

        {/* Bar Kronologi Horizontal */}
        <div style={{ position: 'relative', width: '100%', padding: '30px 0' }}>
          {/* Track Dasar */}
          <div
            style={{
              position: 'absolute',
              top: 52,
              left: 40,
              right: 40,
              height: 8,
              borderRadius: 4,
              backgroundColor: 'rgba(255,255,255,0.16)',
            }}
          />
          {/* Track Aktif Menyala */}
          <div
            style={{
              position: 'absolute',
              top: 52,
              left: 40,
              width: `calc((100% - 80px) * ${linePercent / 100})`,
              height: 8,
              borderRadius: 4,
              backgroundColor: accentColor,
              boxShadow: `0 0 24px ${accentColor}`,
            }}
          />

          {/* Nodes */}
          <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 2 }}>
            {nodes.map((node, idx) => {
              const isReached = progress >= idx - 0.15;
              const isActive = idx === activeIdx;
              const pop = spring({
                frame: isReached ? Math.max(0, frame - idx * 24) : 0,
                fps,
                config: { damping: 12, stiffness: 140, mass: 0.7 },
              });
              return (
                <div
                  key={node.label}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    width: 310,
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: '50%',
                      backgroundColor: isReached ? accentColor : '#1e293b',
                      border: `4px solid ${isActive ? '#ffffff' : 'rgba(255,255,255,0.25)'}`,
                      boxShadow: isActive ? `0 0 32px ${accentColor}` : 'none',
                      transform: `scale(${isActive ? 1.22 : isReached ? 0.9 + pop * 0.1 : 0.85})`,
                    }}
                  />
                  <div
                    style={{
                      fontFamily: oswaldFont,
                      fontSize: 38,
                      color: isActive ? accentColor : '#ffffff',
                      marginTop: 22,
                      letterSpacing: '0.05em',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {node.label}
                  </div>
                  <div
                    style={{
                      marginTop: 14,
                      backgroundColor: isActive ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.55)',
                      border: `2px solid ${isActive ? accentColor : 'rgba(255,255,255,0.12)'}`,
                      borderRadius: 14,
                      padding: '16px 20px',
                      width: '100%',
                      opacity: isReached ? 1 : 0.4,
                    }}
                  >
                    <div style={{ fontFamily: interFont, fontSize: 22, fontWeight: 800, color: '#ffffff' }}>
                      {node.status}
                    </div>
                    <div style={{ fontFamily: interFont, fontSize: 18, fontWeight: 600, color: '#cbd5e1', marginTop: 6 }}>
                      {node.detail}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
