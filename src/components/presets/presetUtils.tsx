import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';

export {
  clamp,
  easeInOut,
  easeOut,
  parseFirstNumber,
  replaceFirstNumber,
} from '../../utils/wave3PresetMath';

const { fontFamily: oswaldFont } = loadOswald('normal', { weights: ['700'], subsets: ['latin'] });
const { fontFamily: interFont } = loadInter('normal', { weights: ['500', '600', '700', '800'], subsets: ['latin'] });

export const BASE_W = 1280;
export const BASE_H = 720;

export const FONT_DISPLAY = oswaldFont;
export const FONT_BODY = interFont;

export interface CanvasScaleProps {
  children: React.ReactNode;
  background?: string;
  backgroundAssetPath?: string;
  backgroundOpacity?: number;
}

/**
 * Wrapper kanvas koordinat logis `1280x720` yang otomatis diskalakan ke resolusi Remotion aktif (720p galeri maupun 1080p produksi).
 */
export const CanvasScale: React.FC<CanvasScaleProps> = ({
  children,
  background = '#030712',
  backgroundAssetPath,
  backgroundOpacity = 0.14,
}) => {
  const { width, height } = useVideoConfig();
  const scale = Math.min(width / BASE_W, height / BASE_H);

  return (
    <AbsoluteFill style={{ backgroundColor: background, overflow: 'hidden' }}>
      {backgroundAssetPath && (
        <Img
          src={staticFile(backgroundAssetPath)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: backgroundOpacity,
            filter: 'saturate(0.35) contrast(1.08)',
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: BASE_W,
          height: BASE_H,
          transform: `translate(-50%, -50%) scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
