import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  PresetCanvas,
  SceneIcon,
  clamp,
  FONT_DISPLAY,
  FONT_BODY,
  PALETTE,
  type PresetSceneBaseProps,
} from '../../presets/sdk';

export interface AtmosphericCurtainOpacityProps extends PresetSceneBaseProps {
  eyebrow?: string;
  title?: string;
  surfaceLabel?: string;
  surfaceStatus?: string;
  upperLabel?: string;
  upperStatus?: string;
  opacityPercent?: number;
  accentColor?: string;
}

export const AtmosphericCurtainOpacityScene: React.FC<AtmosphericCurtainOpacityProps> = ({
  backgroundAssetPath,
  backdropMode = 'soft-scrim',
  eyebrow = 'ANALISIS ATMOSFER',
  title = 'TIRAI GELAP ATMOSFER',
  surfaceLabel = 'PERMUKAAN BUMI',
  surfaceStatus = 'Langit Gelap Konstan',
  upperLabel = 'LAPISAN ATAS',
  upperStatus = 'Komposisi Masih Berubah',
  opacityPercent = 96,
  accentColor = PALETTE.accentAmber,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const curtainSweep = interpolate(frame, [15, 75], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pulse = 0.65 + 0.35 * Math.sin(frame / 14);
  const pct = clamp(opacityPercent, 0, 100);
  const shownPct = Math.round(pct * curtainSweep);

  return (
    <PresetCanvas
      backgroundAssetPath={backgroundAssetPath}
      backdropMode={backdropMode}
      style={{ padding: 64, justifyContent: 'space-between' }}
    >
      <div style={{ opacity: enter, transform: `translateY(${(1 - enter) * 20}px)` }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 16px',
            borderRadius: 999,
            backgroundColor: PALETTE.surface,
            border: `1px solid ${accentColor}`,
            fontFamily: FONT_BODY,
            fontSize: 20,
            fontWeight: 700,
            color: accentColor,
            letterSpacing: 1.5,
          }}
        >
          <SceneIcon icon="👁️" size={22} color={accentColor} />
          <span>{eyebrow}</span>
        </div>
        <div
          style={{
            marginTop: 18,
            fontFamily: FONT_DISPLAY,
            fontSize: 64,
            fontWeight: 700,
            color: PALETTE.textPrimary,
            letterSpacing: 1,
          }}
        >
          {title}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          border: `1px solid ${PALETTE.border}`,
          borderRadius: 20,
          padding: 36,
          opacity: enter,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: accentColor, fontWeight: 700 }}>{upperLabel}</div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 28, color: PALETTE.textPrimary, fontWeight: 600 }}>{upperStatus}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: PALETTE.textMuted }}>OPASITAS PENGHALANG</div>
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 56, color: accentColor, fontWeight: 700 }}>{shownPct}%</div>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            height: 68,
            borderRadius: 12,
            backgroundColor: '#020617',
            overflow: 'hidden',
            border: `1px solid ${PALETTE.border}`,
          }}
        >
          <div
            style={{
              width: `${shownPct}%`,
              height: '100%',
              background: `linear-gradient(90deg, #1e293b 0%, #0f172a 70%, ${accentColor} 100%)`,
              opacity: pulse,
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: PALETTE.accentBlue, fontWeight: 700 }}>{surfaceLabel}</div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 26, color: PALETTE.textSecondary }}>{surfaceStatus}</div>
          </div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 20, color: PALETTE.textMuted }}>
            Sinyal Tembus: {100 - shownPct}%
          </div>
        </div>
      </div>
    </PresetCanvas>
  );
};

export default AtmosphericCurtainOpacityScene;
