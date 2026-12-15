import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { computeFunnelMetrics, type FunnelStageInput } from '../../utils/wave2PresetMath';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['600', '700', '800'], subsets: ['latin'] });

export interface FunnelDropVizSceneProps {
  backgroundAssetPath?: string;
  eyebrow?: string;
  title: string;
  stages: FunnelStageInput[];
  bottomLabel?: string;
  accentColor?: string;
  fps: number;
  durationInFrames: number;
}

/**
 * Preset Galeri #25 (`funnel-drop-viz`): Corong penyaringan bertingkat
 * (mis. 300 Pelamar -> 60 Tes -> 12 Wawancara -> 3 Diterima) dengan rasio konversi otomatis.
 */
export const FunnelDropVizScene: React.FC<FunnelDropVizSceneProps> = ({
  backgroundAssetPath,
  eyebrow = 'RASIO PENYARINGAN',
  title,
  stages,
  bottomLabel,
  accentColor = '#38bdf8',
  fps,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const safeStages = (stages ?? []).slice(0, 5);
  const summary = computeFunnelMetrics(safeStages);
  const safeDur = Math.max(60, durationInFrames);

  const headerEnter = spring({ frame, fps, config: { damping: 14, stiffness: 120, mass: 0.8 } });
  const footerCue = Math.round(safeDur * 0.65);
  const footerPop = spring({ frame: Math.max(0, frame - footerCue), fps, config: { damping: 14, stiffness: 125, mass: 0.78 } });

  return (
    <AbsoluteFill style={{ backgroundColor: '#040711', overflow: 'hidden' }}>
      {backgroundAssetPath ? (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(14px) brightness(0.2)', transform: 'scale(1.06)' }}
        />
      ) : null}

      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          padding: '60px 120px',
          gap: 28,
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', opacity: headerEnter, transform: `translateY(${interpolate(headerEnter, [0, 1], [-18, 0])}px)` }}>
          <div style={{ fontFamily: interFont, fontSize: 18, fontWeight: 800, color: accentColor, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
            {eyebrow}
          </div>
          <div style={{ fontFamily: oswaldFont, fontSize: 60, fontWeight: 700, color: '#ffffff', textTransform: 'uppercase', marginTop: 4 }}>
            {title}
          </div>
        </div>

        {/* Batang Corong Bertingkat */}
        <div style={{ width: '100%', maxWidth: 1180, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          {summary.stages.map((st, idx) => {
            const cue = typeof st.revealFrame === 'number' ? st.revealFrame : 8 + idx * 14;
            const enter = spring({ frame: Math.max(0, frame - cue), fps, config: { damping: 14, stiffness: 125, mass: 0.8 } });
            const targetWidth = Math.max(42, st.widthPercent);
            const currentWidth = interpolate(enter, [0, 1], [14, targetWidth]);
            const isLast = idx === summary.stages.length - 1;
            const barColor = isLast ? '#f43f5e' : accentColor;
            const animatedNum = Math.round(interpolate(enter, [0, 1], [0, st.count]));

            return (
              <div
                key={`${st.label}-${idx}`}
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  opacity: enter,
                }}
              >
                <div
                  style={{
                    width: `${currentWidth}%`,
                    minWidth: 480,
                    padding: '16px 28px',
                    borderRadius: 14,
                    background: `linear-gradient(90deg, ${barColor}30 0%, rgba(15, 23, 42, 0.92) 100%)`,
                    border: `2px solid ${barColor}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 20,
                    boxShadow: isLast ? `0 0 28px ${barColor}44` : '0 12px 30px rgba(0,0,0,0.45)',
                  }}
                >
                  <span style={{ fontFamily: interFont, fontSize: 22, fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap' }}>
                    {st.label}
                  </span>
                  <span style={{ fontFamily: oswaldFont, fontSize: 34, fontWeight: 700, color: barColor, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    {animatedNum.toLocaleString('id-ID')}{st.unit ? ` ${st.unit}` : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Rasio Kelolosan */}
        <div
          style={{
            marginTop: 6,
            padding: '12px 32px',
            borderRadius: 999,
            backgroundColor: 'rgba(244, 63, 94, 0.16)',
            border: '2px solid #f43f5e',
            fontFamily: interFont,
            fontSize: 22,
            fontWeight: 800,
            color: '#fecdd3',
            fontVariantNumeric: 'tabular-nums',
            opacity: footerPop,
            transform: `scale(${interpolate(footerPop, [0, 1], [0.92, 1])})`,
          }}
        >
          {bottomLabel ?? `RASIO LOLOS AKHIR: ${summary.conversionPercent}% (${summary.finalCount} DARI ${summary.topCount})`}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
