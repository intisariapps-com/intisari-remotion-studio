import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { SpannedMediaSlice } from '../../types/storyboard';
import { SpannedMediaImage } from '../storyboard/SpannedMediaImage';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['500', '600', '700', '800'], subsets: ['latin'] });

export interface ChatMessageItem {
  sender: string;
  text: string;
  isSelf?: boolean;
  timeLabel?: string;
  revealFrame?: number;
}

export interface ChatMessageThreadSceneProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  headerTitle: string;
  headerSubtitle?: string;
  topBadge?: string;
  accentColor?: string;
  messages: ChatMessageItem[];
  fps: number;
  durationInFrames: number;
}

/**
 * Preset Galeri #23 (`chat-message-thread`): Simulasi percakapan pesan singkat/grup WA
 * di sisi kiri dipadukan bingkai visual adegan sinematik di sisi kanan.
 */
export const ChatMessageThreadScene: React.FC<ChatMessageThreadSceneProps> = ({
  assetPath,
  spannedMedia,
  headerTitle,
  headerSubtitle = 'Online · Obrolan Terbaru',
  topBadge = 'PESAN MASUK',
  accentColor = '#38bdf8',
  messages,
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeMsgs = (messages ?? []).slice(0, 4);
  const safeDur = Math.max(60, durationInFrames);

  const panelEnter = spring({ frame, fps, config: { damping: 14, stiffness: 120, mass: 0.85 } });
  const mediaEnter = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 15, stiffness: 105, mass: 0.9 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#050811', overflow: 'hidden' }}>
      <Img
        src={staticFile(assetPath)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(18px) brightness(0.22)', transform: 'scale(1.08)' }}
      />

      <AbsoluteFill
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '64px 76px',
          gap: 54,
        }}
      >
        {/* Sisi Kiri: UI Percakapan Pesan Singkat */}
        <div
          style={{
            flex: '0 0 50%',
            backgroundColor: 'rgba(10, 16, 30, 0.94)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: 24,
            overflow: 'hidden',
            boxShadow: '0 28px 65px rgba(0,0,0,0.75)',
            opacity: panelEnter,
            transform: `translateX(${interpolate(panelEnter, [0, 1], [-45, 0])}px)`,
          }}
        >
          {/* Header Kontak / Grup */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '20px 26px',
              backgroundColor: 'rgba(17, 24, 39, 0.95)',
              borderBottom: `2px solid ${accentColor}55`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 999,
                  backgroundColor: `${accentColor}26`,
                  border: `2px solid ${accentColor}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: oswaldFont,
                  fontSize: 22,
                  color: '#f8fafc',
                }}
              >
                {(headerTitle || 'G').trim().charAt(0).toUpperCase()}
              </div>
              <div>
                <div style={{ fontFamily: oswaldFont, fontSize: 28, fontWeight: 700, color: '#f8fafc', lineHeight: 1.05 }}>
                  {headerTitle}
                </div>
                <div style={{ fontFamily: interFont, fontSize: 15, fontWeight: 600, color: '#94a3b8', marginTop: 4 }}>
                  {headerSubtitle}
                </div>
              </div>
            </div>
            <div
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: `${accentColor}22`,
                color: accentColor,
                fontFamily: interFont,
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: '0.12em',
              }}
            >
              {topBadge}
            </div>
          </div>

          {/* Bubble Chat Staggered */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '24px 26px', minHeight: 370 }}>
            {safeMsgs.map((msg, idx) => {
              const defaultCue = 12 + idx * Math.round((safeDur * 0.62) / Math.max(1, safeMsgs.length));
              const triggerFrame = typeof msg.revealFrame === 'number' ? msg.revealFrame : defaultCue;
              const pop = spring({
                frame: Math.max(0, frame - triggerFrame),
                fps,
                config: { damping: 13, stiffness: 135, mass: 0.72 },
              });
              const isSelf = Boolean(msg.isSelf);
              if (frame < triggerFrame) return null;

              return (
                <div
                  key={`${msg.sender}-${idx}`}
                  style={{
                    alignSelf: isSelf ? 'flex-end' : 'flex-start',
                    maxWidth: '84%',
                    backgroundColor: isSelf ? `${accentColor}28` : 'rgba(30, 41, 59, 0.92)',
                    border: `1px solid ${isSelf ? `${accentColor}88` : 'rgba(255,255,255,0.1)'}`,
                    borderRadius: isSelf ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    padding: '14px 18px',
                    opacity: pop,
                    transform: `translateY(${interpolate(pop, [0, 1], [18, 0])}px) scale(${interpolate(pop, [0, 1], [0.95, 1])})`,
                  }}
                >
                  <div style={{ fontFamily: interFont, fontSize: 13, fontWeight: 800, color: isSelf ? accentColor : '#cbd5e1', marginBottom: 4 }}>
                    {msg.sender}
                  </div>
                  <div style={{ fontFamily: interFont, fontSize: 22, fontWeight: 600, color: '#f8fafc', lineHeight: 1.32 }}>
                    {msg.text}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 6, fontFamily: interFont, fontSize: 12, color: '#94a3b8' }}>
                    <span>{msg.timeLabel ?? `08:0${idx + 1}`}</span>
                    {isSelf ? <span style={{ color: accentColor }}>✓✓</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sisi Kanan: Bingkai Visual Adegan */}
        <div
          style={{
            flex: 1,
            height: 620,
            borderRadius: 16,
            padding: 12,
            backgroundColor: '#f8fafc',
            boxShadow: '0 28px 65px rgba(0,0,0,0.75)',
            opacity: mediaEnter,
            transform: `rotate(1.2deg) translateY(${interpolate(mediaEnter, [0, 1], [28, 0])}px)`,
          }}
        >
          <div style={{ width: '100%', height: '100%', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
            <SpannedMediaImage
              fallbackAssetPath={assetPath}
              spannedMedia={spannedMedia}
              totalFrames={safeDur}
            />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
