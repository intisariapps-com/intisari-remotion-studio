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

export interface DualSensorAttenuationProps extends PresetSceneBaseProps {
  eyebrow?: string;
  title?: string;
  orbitalLabel?: string;
  orbitalValue?: number;
  orbitalUnit?: string;
  surfaceLabel?: string;
  surfaceValue?: number;
  surfaceUnit?: string;
  accentColor?: string;
}

export const DualSensorAttenuationScene: React.FC<DualSensorAttenuationProps> = ({
  backgroundAssetPath,
  backdropMode = 'soft-scrim',
  eyebrow = 'TELEMETRI RADIASI',
  title = 'PERBEDAAN SENSOR EKSTREM',
  orbitalLabel = 'LUAR ATMOSFER',
  orbitalValue = 100,
  orbitalUnit = '% RADIASI',
  surfaceLabel = 'PERMUKAAN BUMI',
  surfaceValue = 3,
  surfaceUnit = '% CAHAYA',
  accentColor = PALETTE.accentAmber,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 120 } });
  const prog = interpolate(frame, [10, 65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const orbPct = clamp(orbitalValue, 0, 100) * prog;
  const surfPct = clamp(surfaceValue, 0, 100) * prog;

  return (
    <PresetCanvas
      backgroundAssetPath={backgroundAssetPath}
      backdropMode={backdropMode}
      style={{ padding: 64, justifyContent: 'center', gap: 36 }}
    >
      <div style={{ opacity: enter }}>
        <div style={{ fontFamily: FONT_BODY, fontSize: 20, fontWeight: 700, color: accentColor, letterSpacing: 1.5 }}>
          {eyebrow}
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 58, fontWeight: 700, color: PALETTE.textPrimary, marginTop: 8 }}>
          {title}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 32, opacity: enter }}>
        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            border: `2px solid ${accentColor}`,
            borderRadius: 20,
            padding: 32,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: accentColor, fontFamily: FONT_BODY, fontSize: 20, fontWeight: 700 }}>
            <SceneIcon icon="☀️" size={24} color={accentColor} />
            <span>{orbitalLabel}</span>
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 84, fontWeight: 700, color: PALETTE.textPrimary, marginTop: 12 }}>
            {Math.round(orbPct)}
            <span style={{ fontSize: 28, color: PALETTE.textSecondary, marginLeft: 10 }}>{orbitalUnit}</span>
          </div>
          <div style={{ height: 16, borderRadius: 8, backgroundColor: '#020617', marginTop: 20, overflow: 'hidden' }}>
            <div style={{ width: `${orbPct}%`, height: '100%', backgroundColor: accentColor }} />
          </div>
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            border: `2px solid ${PALETTE.accentRed}`,
            borderRadius: 20,
            padding: 32,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: PALETTE.accentRed, fontFamily: FONT_BODY, fontSize: 20, fontWeight: 700 }}>
            <SceneIcon icon="⚠️" size={24} color={PALETTE.accentRed} />
            <span>{surfaceLabel}</span>
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 84, fontWeight: 700, color: PALETTE.accentRed, marginTop: 12 }}>
            {Math.round(surfPct)}
            <span style={{ fontSize: 28, color: PALETTE.textSecondary, marginLeft: 10 }}>{surfaceUnit}</span>
          </div>
          <div style={{ height: 16, borderRadius: 8, backgroundColor: '#020617', marginTop: 20, overflow: 'hidden' }}>
            <div style={{ width: `${surfPct}%`, height: '100%', backgroundColor: PALETTE.accentRed }} />
          </div>
        </div>
      </div>
    </PresetCanvas>
  );
};

export default DualSensorAttenuationScene;
