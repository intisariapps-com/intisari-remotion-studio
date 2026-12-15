import React from 'react';
import { SAFE_ZONES, TYPOGRAPHY } from '../../theme/designTokens';

export interface HeaderBadgeProps {
  category: string;
  title: string;
  themeColor?: string;
}

export const HeaderBadge: React.FC<HeaderBadgeProps> = ({
  category,
  title,
  themeColor = '#dc2626',
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: SAFE_ZONES.headerZone.top,
        left: 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 10,
        fontFamily: TYPOGRAPHY.fontFamily,
      }}
    >
      {/* Category Pill */}
      <div
        style={{
          background: `linear-gradient(90deg, ${themeColor}, #f97316)`,
          color: '#ffffff',
          fontSize: TYPOGRAPHY.headerBadge.fontSize,
          fontWeight: TYPOGRAPHY.headerBadge.fontWeight,
          letterSpacing: TYPOGRAPHY.headerBadge.letterSpacing,
          padding: '10px 32px',
          borderRadius: 9999,
          textTransform: 'uppercase',
          boxShadow: `0 8px 24px ${themeColor}66`,
        }}
      >
        {category}
      </div>

      {/* Scene Title */}
      <h2
        style={{
          fontSize: TYPOGRAPHY.sceneTitle.fontSize,
          fontWeight: TYPOGRAPHY.sceneTitle.fontWeight,
          color: '#f8fafc',
          marginTop: 18,
          marginBottom: 0,
          textShadow: '0 4px 12px rgba(0,0,0,0.85)',
          letterSpacing: TYPOGRAPHY.sceneTitle.letterSpacing,
        }}
      >
        {title}
      </h2>
    </div>
  );
};

