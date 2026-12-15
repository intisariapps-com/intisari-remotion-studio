import React from 'react';
import { AbsoluteFill, interpolate, spring, useVideoConfig } from 'remotion';
import type {
  ResolvedStoryboardScene,
  StoryboardWordTimestamp,
  SubtitlePolicyConfig,
} from '../../types/storyboard';
import { COLORS, TYPOGRAPHY } from '../../theme/designTokens';
import { SPRING_CONFIGS } from '../../utils/motionPresets';
import {
  isWordEmphasized,
  selectActiveSubtitleChunk,
} from '../../utils/emphasisSubtitleFilter';
import { SceneIcon } from '../common/SceneIcon';

export interface StoryboardSubtitleProps {
  words: StoryboardWordTimestamp[];
  scenes?: ResolvedStoryboardScene[];
  policy?: SubtitlePolicyConfig | null;
  frame: number;
  isHeroHookActive?: boolean;
}

export const StoryboardSubtitle: React.FC<StoryboardSubtitleProps> = ({
  words,
  scenes = [],
  policy = null,
  frame,
  isHeroHookActive = false,
}) => {
  const { fps } = useVideoConfig();
  const mode = policy?.mode ?? 'all';
  if (mode === 'off' || isHeroHookActive) return null;

  const emphasisAccent = policy?.accentColor || '#f59e0b';
  const layout = policy?.layout ?? (mode === 'emphasis-only' ? 'lower-left-pill' : 'center-kinetic');

  // 1. Prioritas: Emphasis Callout eksplisit per adegan (pojok kiri-bawah: strip aksen + ikon + teks ringkas)
  const activeScene = scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ?? null;
  if (mode === 'emphasis-only' && activeScene && !activeScene.isCover && !activeScene.dossierCard && !activeScene.quoteCard) {
    const callout = (policy?.emphasisCallouts ?? []).find(
      (c) => c.sceneId.toUpperCase() === activeScene.id.toUpperCase()
    );
    if (callout) {
      const localFrame = Math.max(0, frame - activeScene.startFrame);
      const enter = spring({
        frame: localFrame,
        fps,
        config: { damping: 14, stiffness: 125, mass: 0.75 },
      });
      const exitOpacity = interpolate(
        frame,
        [Math.max(activeScene.startFrame, activeScene.endFrame - 10), activeScene.endFrame],
        [1, 0],
        { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
      );

      return (
        <AbsoluteFill
          style={{
            justifyContent: 'flex-end',
            alignItems: 'flex-start',
            paddingBottom: 56,
            paddingLeft: 64,
            paddingRight: 96,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              backgroundColor: 'rgba(10, 15, 24, 0.88)',
              borderLeft: `7px solid ${emphasisAccent}`,
              borderTop: '1px solid rgba(255, 255, 255, 0.12)',
              borderRight: '1px solid rgba(255, 255, 255, 0.12)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 10,
              padding: '16px 28px 16px 22px',
              boxShadow: '0 14px 36px rgba(0, 0, 0, 0.72)',
              opacity: enter * exitOpacity,
              transform: `translateX(${interpolate(enter, [0, 1], [-36, 0])}px)`,
              maxWidth: '72%',
            }}
          >
            {callout.icon ? (
              <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center' }}>
                <SceneIcon icon={callout.icon} size={30} color={emphasisAccent} />
              </span>
            ) : null}
            <span
              style={{
                fontFamily: TYPOGRAPHY.fontFamily,
                fontSize: 34,
                fontWeight: 700,
                color: '#f8fafc',
                lineHeight: 1.22,
                letterSpacing: '0.01em',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {callout.text}
            </span>
          </div>
        </AbsoluteFill>
      );
    }
  }

  // 2. Jalur Whisper Transcript (otomatis filter penekanan saat emphasis-only, atau penuh saat mode 'all')
  const active = selectActiveSubtitleChunk({
    words,
    scenes,
    frame,
    policy,
  });

  if (!active) {
    return null;
  }

  const { chunk, startIdx, activeWordIdx, isEmphasisMode, highlightPhrases } = active;

  // Gaya Lower-Left Key-Moment Pill (persis referensi: strip kuning kiri + teks bersih pojok kiri-bawah)
  if (layout === 'lower-left-pill') {
    const chunkStartFrame = chunk[0]?.startFrame ?? frame;
    const enter = spring({
      frame: Math.max(0, frame - chunkStartFrame),
      fps,
      config: { damping: 14, stiffness: 130, mass: 0.75 },
    });

    return (
      <AbsoluteFill
        style={{
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
          paddingBottom: 56,
          paddingLeft: 64,
          paddingRight: 96,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px 12px',
            backgroundColor: 'rgba(10, 15, 24, 0.88)',
            borderLeft: `7px solid ${emphasisAccent}`,
            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
            borderRight: '1px solid rgba(255, 255, 255, 0.12)',
            borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: 10,
            padding: '16px 28px 16px 22px',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.72)',
            opacity: enter,
            transform: `translateX(${interpolate(enter, [0, 1], [-32, 0])}px)`,
            maxWidth: '72%',
          }}
        >
          {chunk.map((wordObj, idx) => {
            const isKeyWord = isWordEmphasized(wordObj.word, highlightPhrases);
            return (
              <span
                key={`${startIdx + idx}-${wordObj.word}`}
                style={{
                  fontFamily: TYPOGRAPHY.fontFamily,
                  fontSize: 34,
                  fontWeight: isKeyWord ? 800 : 700,
                  lineHeight: 1.22,
                  color: isKeyWord ? emphasisAccent : '#f8fafc',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {wordObj.word}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  // Gaya Center-Kinetic (default untuk mode 'all')
  return (
    <AbsoluteFill
      style={{
        justifyContent: 'flex-end',
        alignItems: 'center',
        paddingBottom: 54,
        paddingLeft: 96,
        paddingRight: 96,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '10px 14px',
          background: 'rgba(3, 7, 18, 0.78)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 16,
          padding: '14px 28px',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.65)',
          maxWidth: '86%',
        }}
      >
        {chunk.map((wordObj, idx) => {
          const isCurrent = startIdx + idx === activeWordIdx;
          const isPassed = frame > wordObj.endFrame;
          const isKeyWord = isEmphasisMode && isWordEmphasized(wordObj.word, highlightPhrases);

          const popScale = isCurrent
            ? spring({
                frame: Math.max(0, frame - wordObj.startFrame),
                fps,
                config: SPRING_CONFIGS.subtitle,
                from: 1.0,
                to: 1.08,
              })
            : 1.0;

          const color =
            isCurrent || isKeyWord
              ? emphasisAccent
              : isPassed
                ? COLORS.text.subtitle
                : COLORS.text.title;

          return (
            <span
              key={`${startIdx + idx}-${wordObj.word}`}
              style={{
                fontFamily: TYPOGRAPHY.fontFamily,
                fontSize: 40,
                fontWeight: isCurrent || isKeyWord ? 800 : 600,
                lineHeight: 1.25,
                color,
                transform: `scale(${popScale})`,
                display: 'inline-block',
                textShadow:
                  isCurrent || isKeyWord
                    ? `0 0 18px ${emphasisAccent}77, 0 2px 8px rgba(0,0,0,0.9)`
                    : '0 2px 8px rgba(0,0,0,0.9)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {wordObj.word}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
