import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { SpannedMediaSlice } from '../../types/storyboard';
import { SpannedMediaImage } from '../storyboard/SpannedMediaImage';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['500', '600', '700', '800'], subsets: ['latin'] });

export type ChecklistItemStatus = 'pass' | 'fail' | 'warn';

export interface SplitChecklistItem {
  label: string;
  status: ChecklistItemStatus;
  note?: string;
  revealFrame?: number;
}

export interface SplitChecklistSceneProps {
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  topBadge?: string;
  title: string;
  items: SplitChecklistItem[];
  verdictLabel?: string;
  verdictTone?: ChecklistItemStatus;
  fps: number;
  durationInFrames: number;
}

const STATUS_COLORS: Record<ChecklistItemStatus, string> = {
  pass: '#10b981',
  fail: '#f43f5e',
  warn: '#f59e0b',
};

const STATUS_SYMBOL: Record<ChecklistItemStatus, string> = {
  pass: '✓',
  fail: '✕',
  warn: '!',
};

/**
 * Preset Galeri #24 (`split-checklist`): Kartu syarat/dokumen dengan status centang/silang
 * beranimasi dan stempel keputusan akhir di sisi kanan.
 */
export const SplitChecklistScene: React.FC<SplitChecklistSceneProps> = ({
  assetPath,
  spannedMedia,
  topBadge = 'VERIFIKASI SYARAT',
  title,
  items,
  verdictLabel,
  verdictTone = 'fail',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeItems = (items ?? []).slice(0, 4);
  const safeDur = Math.max(60, durationInFrames);

  const cardEnter = spring({ frame, fps, config: { damping: 15, stiffness: 110, mass: 0.9 } });
  const verdictTrigger = Math.round(safeDur * 0.68);
  const verdictPop = spring({
    frame: Math.max(0, frame - verdictTrigger),
    fps,
    config: { damping: 11, stiffness: 150, mass: 0.7 },
  });
  const verdictColor = STATUS_COLORS[verdictTone] ?? '#f43f5e';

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
          gap: 56,
        }}
      >
        {/* Sisi Kiri: Media Dokumen Berbingkai */}
        <div
          style={{
            flex: '0 0 46%',
            height: 620,
            borderRadius: 16,
            padding: 12,
            backgroundColor: '#f8fafc',
            boxShadow: '0 28px 65px rgba(0,0,0,0.75)',
            opacity: cardEnter,
            transform: `rotate(-1.2deg) translateY(${interpolate(cardEnter, [0, 1], [32, 0])}px)`,
            position: 'relative',
          }}
        >
          <div style={{ width: '100%', height: '100%', borderRadius: 10, overflow: 'hidden', position: 'relative' }}>
            <SpannedMediaImage
              fallbackAssetPath={assetPath}
              spannedMedia={spannedMedia}
              totalFrames={safeDur}
            />
          </div>
          <div
            style={{
              position: 'absolute',
              top: 26,
              left: 26,
              padding: '8px 18px',
              borderRadius: 8,
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              borderLeft: `4px solid ${verdictColor}`,
              fontFamily: interFont,
              fontSize: 15,
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: '#f8fafc',
            }}
          >
            {topBadge}
          </div>
        </div>

        {/* Sisi Kanan: Daftar Checklist & Stempel Hasil */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 54,
              fontWeight: 700,
              color: '#ffffff',
              lineHeight: 1.04,
              textTransform: 'uppercase',
            }}
          >
            {title}
          </div>
          <div style={{ width: 92, height: 5, borderRadius: 4, backgroundColor: verdictColor }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
            {safeItems.map((item, idx) => {
              const cue = typeof item.revealFrame === 'number' ? item.revealFrame : 12 + idx * 14;
              const enter = spring({
                frame: Math.max(0, frame - cue),
                fps,
                config: { damping: 14, stiffness: 135, mass: 0.72 },
              });
              const toneColor = STATUS_COLORS[item.status] ?? '#f59e0b';
              return (
                <div
                  key={`${item.label}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18,
                    padding: '15px 22px',
                    borderRadius: 14,
                    backgroundColor: 'rgba(15, 23, 42, 0.88)',
                    border: `1px solid ${toneColor}44`,
                    opacity: enter,
                    transform: `translateX(${interpolate(enter, [0, 1], [32, 0])}px)`,
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 999,
                      backgroundColor: `${toneColor}24`,
                      border: `2px solid ${toneColor}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: interFont,
                      fontSize: 20,
                      fontWeight: 800,
                      color: toneColor,
                      flexShrink: 0,
                    }}
                  >
                    {STATUS_SYMBOL[item.status] ?? '✓'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: interFont, fontSize: 23, fontWeight: 700, color: '#f8fafc', lineHeight: 1.2 }}>
                      {item.label}
                    </div>
                    {item.note ? (
                      <div style={{ fontFamily: interFont, fontSize: 15, fontWeight: 600, color: '#94a3b8', marginTop: 4 }}>
                        {item.note}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {verdictLabel && frame >= verdictTrigger ? (
            <div
              style={{
                alignSelf: 'flex-start',
                marginTop: 8,
                padding: '10px 26px',
                borderRadius: 10,
                border: `3px solid ${verdictColor}`,
                backgroundColor: `${verdictColor}20`,
                fontFamily: oswaldFont,
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: '0.14em',
                color: verdictColor,
                opacity: verdictPop,
                transform: `rotate(-2deg) scale(${interpolate(verdictPop, [0, 1], [1.45, 1])})`,
              }}
            >
              {verdictLabel}
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
