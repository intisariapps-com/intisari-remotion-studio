import React from 'react';
import { Audio, Sequence, staticFile } from 'remotion';
import type { ResolvedAudioDesign, StoryboardWordTimestamp } from '../../types/storyboard';

export interface StoryboardAudioMixerProps {
  audioFile: string;
  coverOffsetFrames: number;
  words: StoryboardWordTimestamp[];
  audioDesign?: ResolvedAudioDesign | null;
}

const calculateDuckingVolume = (
  frame: number,
  words: StoryboardWordTimestamp[],
  activeVol: number,
  pauseVol: number
): number => {
  const isVoiceActive = words.some(
    (w) => frame >= w.startFrame - 4 && frame <= w.endFrame + 4
  );
  return isVoiceActive ? activeVol : pauseVol;
};

export const StoryboardAudioMixer: React.FC<StoryboardAudioMixerProps> = ({
  audioFile,
  coverOffsetFrames,
  words,
  audioDesign,
}) => {
  const bgm = audioDesign?.bgm ?? null;
  const sfxCues = audioDesign?.sfxCues ?? [];

  return (
    <>
      {/* Trek 1: Voiceover Utama dengan Cover Offset Presisi */}
      {audioFile ? (
        <Sequence from={coverOffsetFrames}>
          <Audio src={staticFile(audioFile)} volume={1.0} />
        </Sequence>
      ) : null}

      {/* Trek 2: Musik Latar (BGM) dengan Auto-Ducking terhadap Whisper Transcript */}
      {bgm ? (
        <Audio
          src={staticFile(bgm.assetPath)}
          loop={bgm.loop}
          volume={(frame) =>
            calculateDuckingVolume(frame, words, bgm.activeVolume, bgm.pauseVolume)
          }
        />
      ) : null}

      {/* Trek 3: Seluruh SFX Cues (Auto-SFX Preset + Custom SFX Cues dengan Sync Peak Offset) */}
      {sfxCues.map((cue, idx) => (
        <Sequence
          key={`${idx}-${cue.id}-${cue.startFrame}`}
          from={cue.startFrame}
          durationInFrames={cue.durationInFrames}
        >
          <Audio src={staticFile(cue.assetPath)} volume={cue.volume} />
        </Sequence>
      ))}
    </>
  );
};
