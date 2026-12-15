import React from 'react';
import { random, useCurrentFrame } from 'remotion';
import {
  CanvasScale,
  clamp,
  easeInOut,
  easeOut,
  FONT_BODY,
  FONT_DISPLAY,
  parseFirstNumber,
  replaceFirstNumber,
} from './presetUtils';

export type LadderStep = {
  label: string;
  value: string;
  fromValue?: number;
  icon?: string;
  triggerKeyword?: string;
  revealFrame?: number;
};

export type MilestoneLadderClimbProps = {
  backgroundAssetPath?: string;
  title: string;
  steps: LadderStep[]; // 3 anak tangga direkomendasikan (2-5)
  caption: string;
  accentColor?: string;
};

const BG = '#030712';
const BASE = 620;

/**
 * Preset Galeri #28 (`milestone-ladder-climb`): Tangga progres bertingkat dengan
 * marker melompat parabolik, counter nilai otomatis, dan partikel selebrasi di puncak.
 */
export const MilestoneLadderClimbScene: React.FC<MilestoneLadderClimbProps> = ({
  backgroundAssetPath,
  title,
  steps,
  caption,
  accentColor = '#22c55e',
}) => {
  const frame = useCurrentFrame();
  const rawSteps = Array.isArray(steps) && steps.length >= 2 ? steps : [
    { label: 'Tahap 1', value: 'Rp 1 jt', fromValue: 0 },
    { label: 'Tahap 2', value: 'Rp 5 jt', fromValue: 0 },
    { label: 'Tahap 3', value: 'Rp 10 jt', fromValue: 0 },
  ];
  const n = Math.min(Math.max(rawSteps.length, 2), 5);
  const bw = 990 / n;
  const x0 = 145;
  const hs = rawSteps.slice(0, n).map((_, i) => 130 + (220 * i) / Math.max(1, n - 1));
  const tops = hs.map((h) => BASE - h);

  const arr: number[] = [];
  rawSteps.slice(0, n).forEach((s, i) => {
    const baseF =
      typeof s.revealFrame === 'number' && Number.isFinite(s.revealFrame) ? Math.max(24, s.revealFrame) : 38 + 28 * i;
    arr.push(i > 0 && baseF < arr[i - 1] + 18 ? arr[i - 1] + 18 : baseF);
  });

  const celebrateStart = arr[n - 1] + 16;
  const captionStart = Math.min(120, celebrateStart + 8);

  const P: Array<[number, number]> = [
    [70, BASE - 30],
    ...tops.map((t, i): [number, number] => [x0 + bw * i + bw / 2, t - 34]),
  ];

  const marker = (): [number, number] | null => {
    if (frame < 20) return null;
    for (let i = 0; i < n; i++) {
      const dep = arr[i] - 18;
      if (frame < dep) return P[i];
      if (frame <= arr[i]) {
        const t = easeInOut((frame - dep) / 18);
        const a = P[i];
        const b = P[i + 1];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 70 * Math.sin(Math.PI * t)];
      }
    }
    return P[n];
  };

  const m = marker();
  const titleA = easeOut(frame / 15);
  const cap = easeOut((frame - captionStart) / 15);
  const glow = 0.5 + 0.5 * Math.sin((frame - celebrateStart) * 0.35);

  return (
    <CanvasScale background={BG} backgroundAssetPath={backgroundAssetPath}>
      <svg width={1280} height={720} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <pattern id="mlc-dots" width={40} height={40} patternUnits="userSpaceOnUse">
            <circle cx={0} cy={0} r={1.2} fill="#1e293b" />
          </pattern>
        </defs>
        <rect width={1280} height={720} fill="url(#mlc-dots)" />
      </svg>

      <div
        style={{
          position: 'absolute',
          top: 38,
          left: 48,
          right: 48,
          textAlign: 'center',
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontSize: title.length > 32 ? 50 : 62,
          lineHeight: '74px',
          color: '#ffffff',
          opacity: titleA,
        }}
      >
        {title}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 128,
          left: 520,
          width: 240,
          height: 3,
          background: accentColor,
          opacity: titleA,
        }}
      />

      {rawSteps.slice(0, n).map((s, i) => {
        const g = easeOut((frame - i * 4) / 14);
        if (g <= 0) return null;
        const h = hs[i] * g;
        const lit = easeOut((frame - arr[i]) / 8);
        const k = easeOut((frame - arr[i]) / 16);
        const target = parseFirstNumber(s.value);
        const from = s.fromValue ?? 0;
        const shown = replaceFirstNumber(s.value, from + (target - from) * k);
        const bg = `rgb(${Math.round(23 + (14 - 23) * lit)},${Math.round(30 + (83 - 30) * lit)},${Math.round(
          48 + (45 - 48) * lit
        )})`;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x0 + bw * i + 4,
              top: BASE - h,
              width: bw - 8,
              height: h,
              boxSizing: 'border-box',
              borderRadius: 10,
              background: bg,
              border: `3px solid ${lit > 0 ? accentColor : '#475569'}`,
              overflow: 'hidden',
              boxShadow:
                i === n - 1 && frame >= celebrateStart ? `0 0 ${14 + 14 * glow}px ${accentColor}66` : 'none',
            }}
          >
            {g > 0.9 && (
              <>
                <div
                  style={{
                    marginTop: 16,
                    padding: '0 12px',
                    textAlign: 'center',
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: n >= 4 ? 21 : 25,
                    color: '#e2e8f0',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {s.label}
                </div>
                <div
                  style={{
                    marginTop: 4,
                    padding: '0 8px',
                    textAlign: 'center',
                    fontFamily: FONT_DISPLAY,
                    fontWeight: 700,
                    fontSize: n >= 4 ? 44 : 56,
                    color: lit > 0 ? accentColor : '#94a3b8',
                  }}
                >
                  {shown}
                </div>
                {lit > 0.5 && (
                  <svg width={26} height={26} style={{ position: 'absolute', right: 12, top: 10 }}>
                    <circle cx={13} cy={13} r={13} fill={accentColor} />
                    <path
                      d="M7 13 L12 18 L20 8"
                      stroke="#030712"
                      strokeWidth={3}
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </>
            )}
          </div>
        );
      })}

      {frame >= celebrateStart &&
        frame < celebrateStart + 30 &&
        Array.from({ length: 40 }, (_, i) => {
          const t = frame - celebrateStart;
          const vx = random(`cx${i}`) * 2 - 1;
          const vy = 5 + random(`cy${i}`) * 7;
          const colors = [accentColor, '#fbbf24', '#ffffff', '#38bdf8'];
          const c = colors[Math.floor(random(`cc${i}`) * colors.length)];
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: P[n][0] + vx * t * 7 - 4,
                top: P[n][1] - vy * t + 0.55 * t * t - 4,
                width: 8,
                height: 8,
                borderRadius: 4,
                background: c,
                opacity: clamp(1 - t / 30),
              }}
            />
          );
        })}

      {m && (
        <div
          style={{
            position: 'absolute',
            left: m[0] - 22,
            top: m[1] - 22,
            width: 44,
            height: 44,
            borderRadius: 22,
            background: '#f1f5f9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
          }}
        >
          <div style={{ width: 18, height: 18, borderRadius: 9, background: '#030712' }} />
        </div>
      )}

      {caption && (
        <div
          style={{
            position: 'absolute',
            top: 650,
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

export default MilestoneLadderClimbScene;
