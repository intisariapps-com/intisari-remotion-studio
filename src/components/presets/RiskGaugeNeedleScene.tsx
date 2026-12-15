import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CanvasScale, clamp, easeOut, FONT_BODY, FONT_DISPLAY } from './presetUtils';

export type GaugeZone = { label: string; max: number; color: string };

export type RiskGaugeNeedleProps = {
  backgroundAssetPath?: string;
  eyebrow: string;
  fromPercent: number;
  toPercent: number;
  zones?: GaugeZone[];
  statusBadge: string;
  caption: string;
  accentColor?: string;
};

const BG = '#0a0f1d';
const CX = 640;
const CY = 428;
const R = 244;
const TH = 44;

const DEFAULT_ZONES: GaugeZone[] = [
  { label: 'AMAN', max: 30, color: '#22c55e' },
  { label: 'WASPADA', max: 60, color: '#eab308' },
  { label: 'BAHAYA', max: 100, color: '#ef4444' },
];

const ang = (p: number) => Math.PI * (1 - p / 100);
const pt = (a: number, r: number): [number, number] => [CX + r * Math.cos(a), CY - r * Math.sin(a)];
const arcPath = (p0: number, p1: number, r0 = R - TH, r1 = R): string => {
  const [ox0, oy0] = pt(ang(p0), r1);
  const [ox1, oy1] = pt(ang(p1), r1);
  const [ix0, iy0] = pt(ang(p0), r0);
  const [ix1, iy1] = pt(ang(p1), r0);
  return `M${ox0} ${oy0} A${r1} ${r1} 0 0 1 ${ox1} ${oy1} L${ix1} ${iy1} A${r0} ${r0} 0 0 0 ${ix0} ${iy0} Z`;
};

/**
 * Preset Galeri #29 (`risk-gauge-needle`): Speedometer busur risiko 180 derajat dengan
 * jarum pegas underdamped, mikrotremor zona bahaya, dan badge status adaptif.
 */
export const RiskGaugeNeedleScene: React.FC<RiskGaugeNeedleProps> = ({
  backgroundAssetPath,
  eyebrow,
  fromPercent,
  toPercent,
  zones,
  statusBadge,
  caption,
  accentColor = '#ef4444',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const safeFrom = clamp(Number.isFinite(fromPercent) ? fromPercent : 0, 0, 100);
  const safeTo = clamp(Number.isFinite(toPercent) ? toPercent : 50, 0, 100);
  const safeZones = Array.isArray(zones) && zones.length > 0 ? zones : DEFAULT_ZONES;

  const fade = easeOut(frame / 20);
  const sweep = easeOut(frame / 20) * 100;

  const prog = spring({
    frame: Math.max(0, frame - 20),
    fps,
    durationInFrames: 75,
    config: { damping: 9, stiffness: 70, mass: 0.9 },
  });

  let val = safeFrom;
  if (frame >= 20 && frame < 95) {
    val = safeFrom + (safeTo - safeFrom) * prog;
  } else if (frame >= 95) {
    const k = frame - 95;
    val = safeTo + (frame < 120 ? 0.9 * Math.sin(k * 1.7) * Math.exp(-k / 16) : 0);
  }
  val = clamp(val, 0, 100);

  const bounds = safeZones.map((z, i) => ({
    ...z,
    min: i === 0 ? 0 : safeZones[i - 1].max,
  }));
  const active = bounds.find((z) => val <= z.max) ?? bounds[bounds.length - 1];
  const lastIdx = bounds.length - 1;
  const badge = easeOut((frame - 120) / 12);
  const cap = easeOut((frame - 128) / 14);

  return (
    <CanvasScale background={BG} backgroundAssetPath={backgroundAssetPath}>
      <svg width={1280} height={720} style={{ position: 'absolute', left: 0, top: 0 }}>
        {bounds.map((z, i) => {
          const span = Math.max(1, z.max - z.min);
          if (sweep <= z.min) return null;
          const end = Math.min(z.max, z.min + span * clamp((sweep - z.min) / span));
          const isActive = z === active;
          let op = frame < 20 ? 0.5 * fade : isActive || safeTo >= z.max ? 1 : 0.45;
          if (i === lastIdx && frame >= 95) op = 0.85 + 0.15 * Math.sin((frame - 95) * 0.45);
          return <path key={`${z.label}-${i}`} d={arcPath(z.min, end)} fill={z.color} fillOpacity={op} />;
        })}
        {Array.from({ length: 11 }, (_, i) => i * 10).map((p) => {
          const [x0, y0] = pt(ang(p), R + 8);
          const [x1, y1] = pt(ang(p), R + 22);
          return (
            <line
              key={p}
              x1={x0}
              y1={y0}
              x2={x1}
              y2={y1}
              stroke="#94a3b8"
              strokeOpacity={0.6 * fade}
              strokeWidth={1.5}
            />
          );
        })}
        {bounds.map((z, i) => {
          const [x, y] = pt(ang((z.min + z.max) / 2), R + 52);
          return (
            <text
              key={`${z.label}-lbl-${i}`}
              x={x}
              y={y}
              fill={z.color}
              fillOpacity={0.9 * fade}
              fontFamily={FONT_BODY}
              fontWeight={700}
              fontSize={20}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {z.label}
            </text>
          );
        })}
        <g transform={`rotate(${(val - 50) * 1.8} ${CX} ${CY})`} opacity={fade}>
          <polygon points={`${CX},${CY - (R - TH - 14)} ${CX - 9},${CY} ${CX + 9},${CY}`} fill="#f1f5f9" />
        </g>
        <circle cx={CX} cy={CY} r={20} fill="#f1f5f9" opacity={fade} />
        <circle cx={CX} cy={CY} r={8} fill={BG} />
      </svg>

      <div
        style={{
          position: 'absolute',
          top: 54,
          left: 48,
          right: 48,
          textAlign: 'center',
          fontFamily: FONT_BODY,
          fontWeight: 700,
          fontSize: 26,
          letterSpacing: 2,
          color: '#94a3b8',
          opacity: fade,
        }}
      >
        {eyebrow}
      </div>

      <div
        style={{
          position: 'absolute',
          top: 454,
          width: '100%',
          textAlign: 'center',
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontSize: 94,
          lineHeight: '104px',
          color: active.color,
          opacity: fade,
        }}
      >
        {Math.round(val)}%
      </div>

      {badge > 0 && statusBadge && (
        <div
          style={{
            position: 'absolute',
            top: 572,
            left: '50%',
            minWidth: 190,
            maxWidth: 700,
            padding: '6px 28px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `3px solid ${accentColor}`,
            borderRadius: 10,
            background: 'rgba(60,15,20,0.92)',
            color: accentColor,
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: 34,
            whiteSpace: 'nowrap',
            opacity: clamp(badge * 1.5),
            transform: `translateX(-50%) scale(${1 + 0.25 * (1 - badge)})`,
          }}
        >
          {statusBadge}
        </div>
      )}

      {caption && (
        <div
          style={{
            position: 'absolute',
            top: 646,
            left: 48,
            right: 48,
            textAlign: 'center',
            fontFamily: FONT_BODY,
            fontWeight: 500,
            fontSize: 28,
            color: '#cbd5e1',
            opacity: cap,
          }}
        >
          {caption}
        </div>
      )}
    </CanvasScale>
  );
};

export default RiskGaugeNeedleScene;
