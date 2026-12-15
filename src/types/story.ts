export interface WordTimestamp {
  word: string;
  raw: string;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
}

export interface SceneData {
  sceneId: string;
  title: string;
  subtitle: string;
  themeColor: string;
  bgType: string;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  words: WordTimestamp[];
}

export interface NarrationManifest {
  title: string;
  ratio: string;
  resolution: {
    width: number;
    height: number;
  };
  fps: number;
  totalDuration: number;
  totalFrames: number;
  voiceoverFile: string;
  bgmFile: string;
  scenes: SceneData[];
  words: WordTimestamp[];
  [key: string]: unknown;
}

