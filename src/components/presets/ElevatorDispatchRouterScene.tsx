import React from 'react';
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneIcon } from '../common/SceneIcon';
import { CanvasScale, easeOut, FONT_BODY, FONT_DISPLAY } from './presetUtils';
import {
  computeElevatorDispatchState,
  normalizeElevatorFloors,
  type ElevatorFloorStop,
} from '../../utils/elevatorRouterMath';

export interface ElevatorDispatchRouterProps {
  backgroundAssetPath?: string;
  eyebrow?: string;
  title: string;
  floors: ElevatorFloorStop[];
  footerCallout?: string;
  accentColor?: string;
  fps?: number;
  durationInFrames?: number;
}

const BG_COLOR = '#0a0f1d';
const AMBER = '#f59e0b';
const EMERALD = '#22c55e';

/**
 * Preset Galeri #31 (`elevator-dispatch-router`): Visualisasi algoritma penjadwalan poros lift
 * antar-lantai yang menyatukan rute panggilan searah untuk menurunkan waktu tunggu gedung.
 * Mendukung galeri 16:9 (`CanvasScale`) dan format vertikal 9:16 secara adaptif.
 */
export const ElevatorDispatchRouterScene: React.FC<ElevatorDispatchRouterProps> = ({
  backgroundAssetPath,
  eyebrow = 'ALGORITMA PENJADWALAN',
  title,
  floors,
  footerCallout = 'EFISIENSI RUTE OPTIMAL',
  accentColor = '#38bdf8',
  fps: fpsProp,
  durationInFrames: durProp,
}) => {
  const frame = useCurrentFrame();
  const { fps: cfgFps, durationInFrames: cfgDur, width, height } = useVideoConfig();
  const fps = fpsProp ?? cfgFps;
  const durationInFrames = durProp ?? cfgDur;
  const isPortrait = height > width;

  const normFloors = normalizeElevatorFloors(floors);
  const state = computeElevatorDispatchState(normFloors, frame, durationInFrames);

  const headerIn = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const panelIn = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 18, stiffness: 110 } });
  const stampScale = 0.88 + 0.12 * easeOut(state.stampProgress);

  const floorToY = (floorNum: number, trackH: number) => {
    const ratio = (state.maxFloor - floorNum) / Math.max(1, state.maxFloor - 1);
    return 18 + ratio * (trackH - 36);
  };

  const renderShaftPanel = (trackH: number) => {
    const cabinY = floorToY(state.cabinFloor, trackH);
    const topY = floorToY(state.maxFloor, trackH);
    const guideFloors = [state.maxFloor, Math.round(state.maxFloor * 0.67), Math.round(state.maxFloor * 0.33), 1];

    return (
      <div
        style={{
          position: 'relative',
          background: 'rgba(15, 23, 42, 0.88)',
          border: `1.5px solid ${accentColor}44`,
          borderRadius: 18,
          padding: isPortrait ? '20px 22px' : '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 20px 44px rgba(0,0,0,0.45)',
          transform: `translateY(${(1 - panelIn) * 26}px)`,
          opacity: panelIn,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', color: accentColor }}>
            <SceneIcon icon="zap" size={16} color={accentColor} />
            <span>POROS RUTE AKTIF</span>
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 18, color: '#f8fafc', fontVariantNumeric: 'tabular-nums' }}>
            LT {String(Math.max(1, Math.round(state.cabinFloor))).padStart(2, '0')}
          </div>
        </div>

        <div style={{ position: 'relative', height: trackH, width: '100%' }}>
          <svg width="100%" height={trackH} viewBox={`0 0 360 ${trackH}`} preserveAspectRatio="none">
            {guideFloors.map((gf) => {
              const gy = floorToY(gf, trackH);
              return (
                <g key={gf}>
                  <line x1={52} y1={gy} x2={342} y2={gy} stroke="#1e293b" strokeDasharray="5 5" strokeWidth={1.2} />
                  <text x={8} y={gy + 4} fill="#64748b" fontSize={12} fontFamily={FONT_BODY} fontWeight={700}>
                    L{String(gf).padStart(2, '0')}
                  </text>
                </g>
              );
            })}

            {/* Dua jalur poros vertikal */}
            <rect x={108} y={10} width={54} height={trackH - 20} rx={10} fill="#0f172a" stroke="#334155" strokeWidth={1.5} />
            <rect x={212} y={10} width={54} height={trackH - 20} rx={10} fill="#0f172a" stroke="#1e293b" strokeWidth={1.5} />

            {/* Garis rute cyan yang menyatukan panggilan searah */}
            <line
              x1={135}
              y1={topY}
              x2={135}
              y2={cabinY}
              stroke={accentColor}
              strokeWidth={4}
              strokeLinecap="round"
            />

            {/* Kabin B (standby di lantai bawah) */}
            <rect
              x={220}
              y={floorToY(Math.max(1, Math.round(2 + state.cabinProgress * 2)), trackH) - 16}
              width={38}
              height={32}
              rx={7}
              fill="#1e293b"
              stroke="#475569"
              strokeWidth={1.5}
            />

            {/* Titik penumpang & stop lantai tujuan */}
            {state.floorStates.map((fs, i) => {
              const fy = floorToY(fs.floorNumber, trackH);
              const dotColor = fs.reached ? EMERALD : AMBER;
              return (
                <g key={`${fs.floor}-${i}`}>
                  <line x1={162} y1={fy} x2={292} y2={fy} stroke={fs.reached ? `${EMERALD}88` : `${AMBER}66`} strokeWidth={2} />
                  <circle cx={135} cy={fy} r={fs.reached ? 7 : 6} fill={dotColor} />
                  {!fs.reached && <circle cx={135} cy={fy} r={11} fill="none" stroke={AMBER} strokeOpacity={0.45} strokeWidth={1.5} />}
                  <rect x={286} y={fy - 13} width={66} height={26} rx={7} fill={fs.reached ? `${EMERALD}22` : `${AMBER}22`} stroke={dotColor} strokeWidth={1.2} />
                  <text x={319} y={fy + 4} textAnchor="middle" fill={dotColor} fontSize={12} fontFamily={FONT_BODY} fontWeight={800}>
                    {fs.floor}
                  </text>
                </g>
              );
            })}

            {/* Kabin A (aktif menyatukan rute) */}
            <g transform={`translate(115, ${cabinY - 18})`}>
              <rect width={40} height={36} rx={8} fill={accentColor} />
              <rect x={7} y={7} width={26} height={14} rx={3} fill="#082f49" />
              <circle cx={20} cy={28} r={3} fill="#e0f2fe" />
            </g>
          </svg>
        </div>
      </div>
    );
  };

  const renderRightCards = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 14 : 12, flex: 1 }}>
      {/* Kartu Metrik Waktu Tunggu Gedung */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 12,
          transform: `translateY(${(1 - panelIn) * 20}px)`,
          opacity: panelIn,
        }}
      >
        <div style={{ background: 'rgba(15, 23, 42, 0.9)', border: `1.5px solid ${accentColor}55`, borderRadius: 14, padding: '14px 16px' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.06em' }}>
            WAKTU TUNGGU GEDUNG
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: isPortrait ? 40 : 38, color: accentColor, lineHeight: 1.1, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
            {state.waitTimeSec} <span style={{ fontSize: 18, color: '#cbd5e1' }}>DETIK</span>
          </div>
        </div>
        <div style={{ background: 'rgba(15, 23, 42, 0.9)', border: `1.5px solid ${state.remainingWaiting === 0 ? EMERALD : AMBER}55`, borderRadius: 14, padding: '14px 16px' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: '0.06em' }}>
            ANTREAN TERSISA
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: isPortrait ? 40 : 38, color: state.remainingWaiting === 0 ? EMERALD : AMBER, lineHeight: 1.1, marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>
            {state.remainingWaiting} <span style={{ fontSize: 18, color: '#cbd5e1' }}>/ {state.totalWaiting} ORG</span>
          </div>
        </div>
      </div>

      {/* Daftar Lantai yang Disatukan */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {state.floorStates.map((fs, idx) => {
          const itemIn = spring({ frame: Math.max(0, frame - (10 + idx * 5)), fps, config: { damping: 16, stiffness: 130 } });
          const badgeColor = fs.reached ? EMERALD : fs.active ? accentColor : AMBER;
          return (
            <div
              key={`${fs.floor}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: fs.reached ? 'rgba(34, 197, 94, 0.12)' : 'rgba(15, 23, 42, 0.85)',
                border: `1.5px solid ${badgeColor}${fs.reached || fs.active ? 'bb' : '44'}`,
                borderRadius: 14,
                padding: isPortrait ? '15px 18px' : '13px 16px',
                transform: `translateX(${(1 - itemIn) * 28}px)`,
                opacity: itemIn,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    minWidth: 68,
                    textAlign: 'center',
                    fontFamily: FONT_DISPLAY,
                    fontSize: 24,
                    color: '#f8fafc',
                    background: `${badgeColor}26`,
                    border: `1px solid ${badgeColor}88`,
                    borderRadius: 10,
                    padding: '4px 10px',
                  }}
                >
                  {fs.floor}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 16, fontWeight: 700, color: '#e2e8f0' }}>
                  <SceneIcon icon="users" size={18} color={badgeColor} />
                  <span>{fs.waiting} Penumpang</span>
                </div>
              </div>
              <div
                style={{
                  fontFamily: FONT_BODY,
                  fontSize: 13,
                  fontWeight: 800,
                  letterSpacing: '0.07em',
                  color: fs.reached ? '#052e16' : badgeColor,
                  background: fs.reached ? EMERALD : `${badgeColor}1f`,
                  borderRadius: 999,
                  padding: '6px 14px',
                }}
              >
                {fs.reached ? `✓ ${fs.status}` : fs.status}
              </div>
            </div>
          );
        })}
      </div>

      {/* Stempel / Callout Kesimpulan */}
      <div
        style={{
          marginTop: 'auto',
          background: `linear-gradient(90deg, ${accentColor}26, rgba(34, 197, 94, 0.18))`,
          border: `1.5px solid ${state.stampProgress > 0.2 ? EMERALD : accentColor}88`,
          borderRadius: 14,
          padding: isPortrait ? '16px 20px' : '13px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          opacity: 0.35 + 0.65 * state.stampProgress,
          transform: `scale(${stampScale})`,
        }}
      >
        <div style={{ fontFamily: FONT_BODY, fontSize: isPortrait ? 16 : 15, fontWeight: 800, color: '#f8fafc', letterSpacing: '0.04em' }}>
          {footerCallout}
        </div>
        <div
          style={{
            flexShrink: 0,
            fontFamily: FONT_DISPLAY,
            fontSize: 14,
            letterSpacing: '0.08em',
            color: '#052e16',
            background: EMERALD,
            borderRadius: 8,
            padding: '5px 12px',
          }}
        >
          RUTE OPTIMAL
        </div>
      </div>
    </div>
  );

  const renderContent = (portrait: boolean) => (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: portrait ? 'center' : 'space-between',
        gap: portrait ? 28 : 22,
        padding: portrait ? '150px 56px 210px' : '44px 56px 42px',
        boxSizing: 'border-box',
      }}
    >
      {/* Header */}
      <div style={{ transform: `translateY(${(1 - headerIn) * -18}px)`, opacity: headerIn }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: portrait ? 16 : 14, fontWeight: 800, letterSpacing: '0.14em', color: accentColor }}>
          <SceneIcon icon="zap" size={18} color={accentColor} />
          <span>{eyebrow}</span>
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: portrait ? 56 : 50, fontWeight: 700, color: '#f8fafc', lineHeight: 1.08, marginTop: 6, letterSpacing: '0.02em' }}>
          {title}
        </div>
      </div>

      {/* Body Adaptif */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: portrait ? '1fr' : '420px 1fr',
          gap: portrait ? 22 : 28,
          flex: portrait ? undefined : 1,
          alignItems: 'stretch',
        }}
      >
        {renderShaftPanel(portrait ? 410 : 420)}
        {renderRightCards()}
      </div>
    </div>
  );

  if (isPortrait) {
    return (
      <AbsoluteFill style={{ backgroundColor: BG_COLOR, overflow: 'hidden' }}>
        {backgroundAssetPath && (
          <Img
            src={staticFile(backgroundAssetPath)}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.14,
              filter: 'saturate(0.35) contrast(1.08)',
            }}
          />
        )}
        {renderContent(true)}
      </AbsoluteFill>
    );
  }

  return (
    <CanvasScale background={BG_COLOR} backgroundAssetPath={backgroundAssetPath}>
      {renderContent(false)}
    </CanvasScale>
  );
};
