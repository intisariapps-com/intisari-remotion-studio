import React from 'react';
import { Easing, interpolate, spring, useVideoConfig } from 'remotion';
import { loadFont as loadOswald } from '@remotion/google-fonts/Oswald';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import type { ResolvedCornerHud, ResolvedStoryboardScene } from '../../types/storyboard';
import { shouldHideCornerHud } from '../../utils/emphasisSubtitleFilter';
import { SceneIcon } from '../common/SceneIcon';

const { fontFamily: oswaldFont } = loadOswald('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const { fontFamily: interFont } = loadInter('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});

export interface CornerStatusHudProps {
  cornerHud?: ResolvedCornerHud | null;
  scenes: ResolvedStoryboardScene[];
  frame: number;
  isHeroHookActive?: boolean;
}

export const CornerStatusHud: React.FC<CornerStatusHudProps> = ({
  cornerHud,
  scenes,
  frame,
  isHeroHookActive = false,
}) => {
  const { fps } = useVideoConfig();
  if (!cornerHud || !cornerHud.enabled || cornerHud.milestones.length === 0) {
    return null;
  }

  const activeScene = scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ?? null;
  if (shouldHideCornerHud(activeScene, cornerHud, isHeroHookActive)) {
    return null;
  }

  // Temukan milestone terakhir yang sudah dilewati oleh frame saat ini
  let activeMilestoneIdx = -1;
  for (let i = 0; i < cornerHud.milestones.length; i++) {
    if (frame >= cornerHud.milestones[i].startFrame) {
      activeMilestoneIdx = i;
    } else {
      break;
    }
  }
  if (activeMilestoneIdx === -1) {
    return null;
  }

  const milestone = cornerHud.milestones[activeMilestoneIdx];
  const prevMilestone = activeMilestoneIdx > 0 ? cornerHud.milestones[activeMilestoneIdx - 1] : null;
  const framesSinceChange = Math.max(0, frame - milestone.startFrame);

  const pulseSpring = spring({
    frame: framesSinceChange,
    fps,
    config: { damping: 14, stiffness: 130, mass: 0.75 },
  });

  const targetProgress = Math.max(0, Math.min(1, milestone.progress ?? 0));
  const prevProgress = Math.max(0, Math.min(1, prevMilestone?.progress ?? 0));
  const animatedProgress = interpolate(framesSinceChange, [0, 28], [prevProgress, targetProgress], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const accent = cornerHud.accentColor || '#f59e0b';
  const scalePop = interpolate(pulseSpring, [0, 0.5, 1], [0.94, 1.03, 1.0]);

  // Gaya 2: location-clock (pill ringkas lokasi & waktu)
  if (cornerHud.style === 'location-clock') {
    const dotOpacity = Math.sin(frame * 0.2) > 0 ? 1 : 0.35;
    return (
      <div
        style={{
          position: 'absolute',
          top: 34,
          right: 44,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: '12px 22px',
          borderRadius: 999,
          backgroundColor: 'rgba(8, 13, 24, 0.82)',
          border: `1.5px solid ${accent}66`,
          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.5)',
          transform: `scale(${scalePop})`,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: accent,
            opacity: dotOpacity,
            boxShadow: `0 0 10px ${accent}`,
          }}
        />
        <span
          style={{
            fontFamily: oswaldFont,
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: '0.06em',
            color: '#f8fafc',
            textTransform: 'uppercase',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {milestone.label}
        </span>
        {milestone.subLabel ? (
          <span
            style={{
              fontFamily: interFont,
              fontSize: 18,
              fontWeight: 600,
              color: '#94a3b8',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            · {milestone.subLabel}
          </span>
        ) : null}
      </div>
    );
  }

  // Gaya 3: mini-metric (badge angka ringkas)
  if (cornerHud.style === 'mini-metric') {
    return (
      <div
        style={{
          position: 'absolute',
          top: 34,
          right: 44,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: '12px 22px',
          borderRadius: 12,
          backgroundColor: 'rgba(10, 17, 30, 0.84)',
          borderLeft: `4px solid ${accent}`,
          borderTop: '1px solid rgba(148,163,184,0.25)',
          borderRight: '1px solid rgba(148,163,184,0.25)',
          borderBottom: '1px solid rgba(148,163,184,0.25)',
          boxShadow: '0 14px 32px rgba(0, 0, 0, 0.52)',
          transform: `scale(${scalePop})`,
          pointerEvents: 'none',
        }}
      >
        {milestone.icon ? <SceneIcon icon={milestone.icon} size={24} color={accent} /> : null}
        <div>
          <div
            style={{
              fontFamily: oswaldFont,
              fontSize: 28,
              fontWeight: 700,
              color: '#f8fafc',
              letterSpacing: '0.04em',
              lineHeight: 1.05,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {milestone.label}
          </div>
          {milestone.subLabel ? (
            <div
              style={{
                fontFamily: interFont,
                fontSize: 15,
                fontWeight: 600,
                color: accent,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginTop: 2,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {milestone.subLabel}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // Gaya 1 (Default): day-progress (kotak kaca gelap + label + ikon + progress bar + subLabel)
  return (
    <div
      style={{
        position: 'absolute',
        top: 34,
        right: 44,
        minWidth: 244,
        padding: '14px 20px',
        borderRadius: 12,
        backgroundColor: 'rgba(10, 17, 30, 0.8)',
        border: '1.5px solid rgba(148, 163, 184, 0.28)',
        boxShadow: '0 14px 34px rgba(0, 0, 0, 0.5)',
        transform: `scale(${scalePop})`,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <span
          style={{
            fontFamily: oswaldFont,
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: '#f8fafc',
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {milestone.label}
        </span>
        {milestone.rightLabel ? (
          <span
            style={{
              fontFamily: interFont,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: accent,
              textTransform: 'uppercase',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {milestone.rightLabel}
          </span>
        ) : milestone.icon ? (
          <SceneIcon icon={milestone.icon} size={24} color={accent} />
        ) : null}
      </div>

      {/* Progress Bar + Glowing Dot */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 5,
          borderRadius: 999,
          backgroundColor: 'rgba(255, 255, 255, 0.16)',
          marginTop: 10,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            width: `${animatedProgress * 100}%`,
            height: '100%',
            borderRadius: 999,
            backgroundColor: accent,
            boxShadow: `0 0 10px ${accent}88`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: `${animatedProgress * 100}%`,
            width: 9,
            height: 9,
            borderRadius: '50%',
            backgroundColor: accent,
            transform: 'translate(-50%, -50%)',
            boxShadow: `0 0 10px ${accent}`,
          }}
        />
      </div>

      {milestone.subLabel ? (
        <div
          style={{
            fontFamily: interFont,
            fontSize: 15,
            fontWeight: 600,
            letterSpacing: '0.06em',
            color: '#94a3b8',
            textTransform: 'uppercase',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {milestone.subLabel}
        </div>
      ) : null}
    </div>
  );
};
