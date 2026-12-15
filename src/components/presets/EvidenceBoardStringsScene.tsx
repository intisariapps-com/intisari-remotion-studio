import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneIcon } from '../common/SceneIcon';
import { CanvasScale, clamp, easeOut, FONT_BODY, FONT_DISPLAY } from './presetUtils';

export type EvidenceCard = {
  icon: string;
  label: string;
  detail: string;
  triggerKeyword?: string;
  revealFrame?: number;
};

export type EvidenceBoardStringsProps = {
  backgroundAssetPath?: string;
  title: string;
  cards: EvidenceCard[]; // 2-4 kartu direkomendasikan
  conclusionStamp: string;
  accentColor?: string;
};

const BG = '#030712';
const CW = 356;
const CH = 226;
const POS: Array<[number, number]> = [
  [235, 325],
  [640, 418],
  [1045, 325],
  [640, 240],
];
const ROT = [-3, 2, 3, 0];

const pinOf = (i: number, sc: number): [number, number] => {
  const t = (ROT[i] * Math.PI) / 180;
  const dy = (-CH / 2 + 14) * sc;
  return [POS[i][0] - dy * Math.sin(t), POS[i][1] + dy * Math.cos(t)];
};

/**
 * Preset Galeri #27 (`evidence-board-strings`): Papan investigasi dengan pin kartu bukti
 * berurut, benang merah animasi (SVG quadratic bezier), dan stempel kesimpulan akhir.
 */
export const EvidenceBoardStringsScene: React.FC<EvidenceBoardStringsProps> = ({
  backgroundAssetPath,
  title,
  cards,
  conclusionStamp,
  accentColor = '#ef4444',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const safeCards = Array.isArray(cards) ? cards : [];
  const n = Math.min(safeCards.length, 4);
  const last = Math.max(0, n - 1);

  const dropFrames = safeCards.slice(0, n).map((c, i) =>
    typeof c.revealFrame === 'number' && Number.isFinite(c.revealFrame) ? Math.max(8, c.revealFrame) : 20 + 15 * i
  );
  const hasCustomCues = safeCards.slice(0, n).some((c) => typeof c.revealFrame === 'number');
  const stampStart =
    hasCustomCues && n > 0 ? Math.min(130, Math.max(95, dropFrames[last] + 22)) : 120;
  const pulseStart = Math.max(60, stampStart - 35);

  const sc = 1 + 0.1 * easeOut((frame - stampStart) / 15);
  const titleA = easeOut(frame / 20);
  const stamp = easeOut((frame - stampStart) / 10);
  const pins = Array.from({ length: n }, (_, i) => pinOf(i, i === last ? sc : 1));

  return (
    <CanvasScale background={BG} backgroundAssetPath={backgroundAssetPath}>
      <svg width={1280} height={720} style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs>
          <pattern id="eb-dots" width={40} height={40} patternUnits="userSpaceOnUse">
            <circle cx={0} cy={0} r={1.3} fill="#1e293b" />
          </pattern>
        </defs>
        <rect width={1280} height={720} fill="url(#eb-dots)" />
        {pins.slice(1).map((q, j) => {
          const p = pins[j];
          const arriveF = dropFrames[j + 1] + 10;
          const prog = clamp((frame - arriveF) / 15);
          if (prog <= 0) return null;
          const pulse =
            frame >= pulseStart && frame < stampStart ? 0.55 + 0.45 * Math.sin((frame - pulseStart) * 0.5 - j) : 1;
          const d = `M${p[0]} ${p[1]} Q${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2 + 110} ${q[0]} ${q[1]}`;
          return (
            <path
              key={j}
              d={d}
              stroke={accentColor}
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - prog}
              strokeOpacity={pulse}
            />
          );
        })}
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
          fontSize: title.length > 26 ? 54 : 68,
          lineHeight: '78px',
          color: '#ffffff',
          opacity: titleA,
          letterSpacing: '0.02em',
        }}
      >
        {title}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 132,
          left: 560,
          width: 160,
          height: 3,
          background: accentColor,
          opacity: titleA,
        }}
      />

      {safeCards.slice(0, n).map((c, i) => {
        const startF = dropFrames[i];
        const t = (frame - startF) / 25;
        if (t <= 0) return null;
        const drop =
          -300 *
          (1 -
            spring({
              frame: Math.max(0, frame - startF),
              fps,
              durationInFrames: 25,
              config: { damping: 10, stiffness: 90 },
            }));
        const hi = i === last && frame >= stampStart;
        const s = i === last ? sc : 1;
        const labelText = String(c.label || '');
        const detailText = String(c.detail || '');
        const labelFontSize = labelText.length > 15 ? 24 : labelText.length > 10 ? 28 : 34;
        const detailFontSize = detailText.length > 52 ? 17 : detailText.length > 34 ? 19 : 21;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: POS[i][0] - CW / 2,
              top: POS[i][1] - CH / 2,
              width: CW,
              height: CH,
              boxSizing: 'border-box',
              padding: '28px 22px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              overflow: 'hidden',
              borderRadius: 14,
              background: '#171e30',
              border: `${hi ? 3 : 2}px solid ${hi ? accentColor : '#475569'}`,
              transform: `translateY(${drop}px) rotate(${ROT[i]}deg) scale(${s})`,
              opacity: clamp(t * 2.5),
              boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: CW / 2 - 7,
                top: 8,
                width: 14,
                height: 14,
                borderRadius: 7,
                background: accentColor,
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ flexShrink: 0 }}>
                <SceneIcon icon={c.icon || 'file-text'} size={40} color={hi ? accentColor : '#fbbf24'} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  style={{
                    fontFamily: FONT_BODY,
                    fontWeight: 700,
                    fontSize: 15,
                    letterSpacing: '0.06em',
                    color: '#94a3b8',
                  }}
                >
                  KEJADIAN {i + 1}
                </div>
                <div
                  style={{
                    fontFamily: FONT_DISPLAY,
                    fontWeight: 700,
                    fontSize: labelFontSize,
                    lineHeight: 1.12,
                    color: '#ffffff',
                    marginTop: 2,
                  }}
                >
                  {labelText}
                </div>
              </div>
            </div>
            <div
              style={{
                fontFamily: FONT_BODY,
                fontWeight: 500,
                fontSize: detailFontSize,
                lineHeight: 1.32,
                color: '#cbd5e1',
              }}
            >
              {detailText}
            </div>
          </div>
        );
      })}

      {frame >= stampStart && conclusionStamp && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 582,
            minWidth: 340,
            maxWidth: 960,
            padding: '10px 36px',
            boxSizing: 'border-box',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `4px solid ${accentColor}`,
            borderRadius: 12,
            background: '#450a0a',
            color: accentColor,
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: 48,
            whiteSpace: 'nowrap',
            opacity: clamp(stamp * 1.5),
            transform: `translateX(-50%) rotate(-8deg) scale(${1 + 0.6 * (1 - stamp)})`,
            boxShadow: '0 14px 36px rgba(0,0,0,0.55)',
          }}
        >
          {conclusionStamp}
        </div>
      )}
    </CanvasScale>
  );
};

export default EvidenceBoardStringsScene;
