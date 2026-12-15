import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BASE_H,
  BASE_W,
  CanvasScale,
  easeInOut,
  easeOut,
  FONT_BODY,
  FONT_DISPLAY,
  parseFirstNumber,
  replaceFirstNumber,
} from './presetUtils';

export type WipeSide = {
  tag: string;
  metric: string;
  headline: string;
  accentColor?: string;
};

export type SplitBeforeAfterWipeProps = {
  backgroundAssetPath?: string;
  before: WipeSide;
  after: WipeSide;
  deltaBadge: string;
  wipeDirection?: 'left-to-right' | 'right-to-left';
};

const BG_B = '#0b1220';
const BG_A = '#1c1305';

const Panel: React.FC<{
  side: WipeSide;
  after: boolean;
  opacity: number;
  dy: number;
  metric: string;
}> = ({ side, after, opacity, dy, metric }) => {
  const accent = side.accentColor ?? (after ? '#f59e0b' : '#94a3b8');
  const metricSize = metric.length > 10 ? 132 : metric.length > 7 ? 160 : 190;

  return (
    <div style={{ position: 'absolute', inset: 0, background: after ? BG_A : BG_B }}>
      <div
        style={{
          position: 'absolute',
          top: 146 + dy,
          left: '50%',
          transform: 'translateX(-50%)',
          minWidth: 200,
          maxWidth: 760,
          padding: '10px 28px',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: `2px solid ${accent}99`,
          borderRadius: 10,
          color: accent,
          fontFamily: FONT_BODY,
          fontWeight: 700,
          fontSize: 28,
          whiteSpace: 'nowrap',
          opacity,
        }}
      >
        {side.tag}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 230 + dy,
          left: 40,
          right: 40,
          textAlign: 'center',
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontSize: metricSize,
          lineHeight: '205px',
          color: after ? '#ffffff' : '#cbd5e1',
          opacity,
        }}
      >
        {metric}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 458 + dy,
          left: 60,
          right: 60,
          textAlign: 'center',
          fontFamily: FONT_BODY,
          fontWeight: 500,
          fontSize: side.headline.length > 34 ? 36 : 44,
          color: after ? '#fde68a' : '#94a3b8',
          opacity,
        }}
      >
        {side.headline}
      </div>
    </div>
  );
};

/**
 * Preset Galeri #30 (`split-before-after-wipe`): Sapuan layar penuh Before -> After
 * dengan divider garis putih SVG, count-up angka otomatis, dan delta badge kontras.
 */
export const SplitBeforeAfterWipeScene: React.FC<SplitBeforeAfterWipeProps> = ({
  backgroundAssetPath,
  before,
  after,
  deltaBadge,
  wipeDirection = 'left-to-right',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const safeBefore: WipeSide = before ?? { tag: 'SEBELUM', metric: 'Rp 5 jt', headline: 'Kondisi awal' };
  const safeAfter: WipeSide = after ?? { tag: 'SESUDAH', metric: 'Rp 9 jt', headline: 'Kondisi akhir' };

  const inP = spring({ frame, fps, durationInFrames: 20, config: { damping: 12 } });
  const fade = easeOut(frame / 20);
  const wipe = easeInOut((frame - 35) / 60);
  const ltr = wipeDirection === 'left-to-right';
  const xd = ltr ? BASE_W * wipe : BASE_W * (1 - wipe);
  const clip = ltr ? `inset(0 ${BASE_W - xd}px 0 0)` : `inset(0 0 0 ${xd}px)`;
  const showDivider = frame >= 35 && frame < 100;

  const from = parseFirstNumber(safeBefore.metric);
  const to = parseFirstNumber(safeAfter.metric);
  const k = easeOut((frame - 95) / 30);
  const afterMetric = replaceFirstNumber(safeAfter.metric, from + (to - from) * k);
  const badge = spring({ frame: Math.max(0, frame - 125), fps, durationInFrames: 25, config: { damping: 9 } });

  return (
    <CanvasScale background={BG_B} backgroundAssetPath={backgroundAssetPath}>
      <Panel side={safeBefore} after={false} opacity={fade} dy={(1 - inP) * 40} metric={safeBefore.metric} />
      <div style={{ position: 'absolute', inset: 0, clipPath: clip }}>
        <Panel side={safeAfter} after opacity={1} dy={0} metric={afterMetric} />
      </div>
      {showDivider && (
        <>
          <div style={{ position: 'absolute', left: xd - 1.5, top: 0, width: 3, height: BASE_H, background: '#ffffff' }} />
          <svg width={52} height={52} style={{ position: 'absolute', left: xd - 26, top: BASE_H / 2 - 26 }}>
            <circle cx={26} cy={26} r={26} fill="#ffffff" />
            <path
              d="M20 18 L12 26 L20 34 M32 18 L40 26 L32 34"
              stroke="#1e293b"
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </>
      )}
      {frame >= 125 && deltaBadge && (
        <div
          style={{
            position: 'absolute',
            top: 545,
            left: '50%',
            minWidth: 260,
            maxWidth: 760,
            padding: '10px 36px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '4px solid #f59e0b',
            borderRadius: 14,
            background: '#78350f',
            color: '#fde68a',
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: 56,
            whiteSpace: 'nowrap',
            opacity: Math.min(1, badge * 1.5),
            transform: `translateX(-50%) scale(${Math.max(0.01, badge)})`,
            boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
          }}
        >
          {deltaBadge}
        </div>
      )}
    </CanvasScale>
  );
};

export default SplitBeforeAfterWipeScene;
