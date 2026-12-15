import React from 'react';
import { ICON_SVG_DEFINITIONS, resolveSceneIconKind } from '../../utils/iconTokens';

export interface SceneIconProps {
  icon?: string | null;
  size?: number;
  color?: string;
}

/**
 * Komponen ikon hybrid: merender emoji Unicode apa adanya atau token ikon kebab-case
 * (seperti `file-text`, `shield-check`, `piggy-bank`) menjadi SVG vektor tajam.
 */
export const SceneIcon: React.FC<SceneIconProps> = ({
  icon,
  size = 28,
  color = '#f8fafc',
}) => {
  const resolved = resolveSceneIconKind(icon);

  if (resolved.kind === 'emoji') {
    return (
      <span style={{ fontSize: size, lineHeight: 1, display: 'inline-flex', alignItems: 'center' }}>
        {resolved.value}
      </span>
    );
  }

  const def = ICON_SVG_DEFINITIONS[resolved.token] ?? ICON_SVG_DEFINITIONS['badge-check'];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {def.rects?.map((r, i) => (
        <rect key={`r-${i}`} x={r.x} y={r.y} width={r.width} height={r.height} rx={r.rx ?? 0} />
      ))}
      {def.circles?.map((c, i) => (
        <circle key={`c-${i}`} cx={c.cx} cy={c.cy} r={c.r} />
      ))}
      {def.paths.map((d, i) => (
        <path key={`p-${i}`} d={d} />
      ))}
    </svg>
  );
};
