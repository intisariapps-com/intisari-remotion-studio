import React from 'react';
import { Audio, staticFile } from 'remotion';
import { WordTimestamp } from '../types/story';
import { calculateBgmVolume } from '../utils/audioDucking';

export interface AudioMixerProps {
  voiceoverFile: string;
  bgmFile: string;
  words: WordTimestamp[];
}

export const AudioMixer: React.FC<AudioMixerProps> = ({
  voiceoverFile,
  bgmFile,
  words,
}) => {
  return (
    <>
      {/* Trek 1: Voiceover Utama Narator */}
      <Audio
        src={staticFile(voiceoverFile)}
        volume={1.0}
      />

      {/* Trek 2: Musik Latar Sinematik dengan Auto-Ducking */}
      <Audio
        src={staticFile(bgmFile)}
        volume={(frame) => calculateBgmVolume(frame, words)}
        loop
      />
    </>
  );
};
