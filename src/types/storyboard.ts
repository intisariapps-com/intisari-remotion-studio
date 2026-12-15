import type { PresetCategory, PresetId } from '../presets/registry';

export type StoryboardMediaType = 'video' | 'image';

export type KenBurnsMode = 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';

export type CameraMotionPreset =
  | 'dramatic-zoom-in'
  | 'reveal-zoom-out'
  | 'pan-right'
  | 'pan-left'
  | 'tilt-up'
  | 'handheld-drift'
  | 'impact-punch';

export interface CameraKeyframePoint {
  at: number; // 0.0 .. 1.0 (progres dalam adegan)
  scale: number;
  x: number;
  y: number;
  rotate?: number;
}

export interface CameraMotionFrameState {
  scale: number;
  translateX: number;
  translateY: number;
  rotateDeg: number;
  brightness: number;
}

export type HeroHookStyle = 'cinematic-3tier' | 'minimal-badge' | 'none';

export interface HeroHookConfig {
  style: HeroHookStyle;
  eyebrow: string;
  headline: string;
  subPrefix: string;
  subHighlight: string;
  subSuffix?: string;
  accentColor?: string;
  durationInFrames?: number;
}

export type DossierTheme = 'dark-amber' | 'storm-cyan' | 'crimson-alert';

export interface DossierBulletItem {
  icon: string;
  text: string;
  triggerKeyword?: string;
  revealFrame?: number;
}

export interface SplitDossierConfig {
  sceneId: string;
  endSceneId?: string;
  theme?: DossierTheme;
  topBadge: string;
  title: string;
  bullets: DossierBulletItem[];
  bottomPill: string;
  bottomPillTriggerKeyword?: string;
  bottomPillRevealFrame?: number;
}

export interface QuoteDayCounterConfig {
  label: string;
  subLabel: string;
  progress: number; // 0.0 .. 1.0
  icon?: string;
}

export interface SplitQuoteConfig {
  sceneId: string;
  endSceneId?: string;
  theme?: DossierTheme;
  topBadge?: string;
  quoteText: string;
  attribution?: string;
  particles?: 'snow' | 'dust' | 'embers' | 'none';
  dayCounter?: QuoteDayCounterConfig;
}

export type CornerHudStyle = 'day-progress' | 'location-clock' | 'mini-metric';

export interface CornerHudMilestone {
  fromSceneId: string;
  label: string;
  rightLabel?: string;
  subLabel?: string;
  progress?: number; // 0.0 .. 1.0
  icon?: string;
}

export interface CornerHudConfig {
  enabled?: boolean;
  style?: CornerHudStyle;
  accentColor?: string;
  hideOnCover?: boolean;
  hideOnSceneIds?: string[];
  milestones: CornerHudMilestone[];
}

export interface ResolvedCornerHudMilestone extends CornerHudMilestone {
  startFrame: number;
}

export interface ResolvedCornerHud {
  enabled: boolean;
  style: CornerHudStyle;
  accentColor: string;
  hideOnCover: boolean;
  hideOnSceneIds: string[];
  milestones: ResolvedCornerHudMilestone[];
}

export type SubtitleMode = 'all' | 'emphasis-only' | 'off';
export type SubtitleLayout = 'center-kinetic' | 'lower-left-pill';

export interface EmphasisCalloutItem {
  sceneId: string;
  icon?: string;
  text: string;
}

export interface SubtitlePolicyConfig {
  mode: SubtitleMode;
  layout?: SubtitleLayout;
  autoDetect?: boolean;
  emphasisSceneIds?: string[];
  emphasisCallouts?: EmphasisCalloutItem[];
  highlightPhrases?: string[];
  accentColor?: string;
}

export interface AudioAssetIndexEntry {
  id: string;
  category: string;
  durationSec: number | null;
  syncOffsetSec: number;
  loopable: boolean;
  mood: string;
  relPath: string;
  assetPath: string;
}

export interface CustomSfxCueConfig {
  sceneId: string;
  sfxId: string;
  volume?: number;
  offsetFrames?: number;
}

export interface VideoAudioOverrideConfig {
  sceneId: string;
  enabled: boolean;
  volume?: number;
}

export interface StoryboardAudioDesignConfig {
  bgmId?: string;
  bgmActiveVolume?: number;
  bgmPauseVolume?: number;
  sfxGain?: number;
  videoAudioEnabled?: boolean;
  videoAudioVolume?: number;
  videoAudioOverrides?: VideoAudioOverrideConfig[];
  presetAutoSfx?: boolean;
  sfxCues?: CustomSfxCueConfig[];
}

export interface ResolvedBgmTrack {
  id: string;
  assetPath: string;
  activeVolume: number;
  pauseVolume: number;
  loop: boolean;
}

export interface ResolvedSfxCue {
  id: string;
  assetPath: string;
  startFrame: number;
  durationInFrames: number;
  volume: number;
  reason: string;
}

export interface ResolvedAudioDesign {
  bgm: ResolvedBgmTrack | null;
  sfxCues: ResolvedSfxCue[];
}

export type PresetDisplayMode = 'fullscreen' | 'split-left-media' | 'floating-card';

export type VisualSignature = 'editorial-clean' | 'fullbleed-scrim' | 'tilted-storycard';
export type PacingProfile = 'cinematic-breath' | 'balanced-explainer' | 'high-retention-pulse';

export interface ProjectStyleProfileConfig {
  visualSignature?: VisualSignature;
  pacingProfile?: PacingProfile;
  defaultMediaSide?: 'right' | 'left';
  defaultParticles?: 'snow' | 'dust' | 'embers' | 'none';
  accentColor?: string;
}

export interface ResolvedProjectStyleProfile {
  visualSignature: VisualSignature;
  pacingProfile: PacingProfile;
  defaultMediaSide: 'right' | 'left';
  defaultParticles: 'snow' | 'dust' | 'embers' | 'none';
  accentColor: string;
}

export interface ScenePresetConfig {
  sceneId: string;
  endSceneId?: string;
  presetId: PresetId;
  displayMode?: PresetDisplayMode;
  props?: Record<string, unknown>;
}

export interface ProposedNewPresetConfig {
  id: string;
  name?: string;
  category: PresetCategory;
  targetSceneId: string;
  endSceneId?: string;
  narrativeReason?: string;
  visualLayout: string;
  animationTimeline: string;
  props?: Record<string, unknown>;
}

export interface StoryboardEffectsConfig {
  styleProfile?: ProjectStyleProfileConfig;
  heroHook?: HeroHookConfig;
  dossierCards?: SplitDossierConfig[];
  quoteCards?: SplitQuoteConfig[];
  scenePresets?: ScenePresetConfig[];
  overlayStyleOverrides?: OverlayStyleOverrideConfig[];
  cornerHud?: CornerHudConfig;
  subtitlePolicy?: SubtitlePolicyConfig;
  audioDesign?: StoryboardAudioDesignConfig;
  proposedNewPresets?: ProposedNewPresetConfig[];
}

export interface RawStoryboardScene {
  id: string;
  is_cover?: boolean;
  headline?: string;
  narrative?: string;
  duration?: number;
  media_mode?: string;
  video_duration?: number;
  text_overlay?: string | null;
  image_prompt?: string | null;
  editing_notes?: string | null;
  keyframes?: CameraKeyframePoint[];
  image?: string | null;
  video_file?: string | null;
  asset_file?: string | null;
  start?: number;
  end?: number;
}

export interface RawStoryboardJson {
  title: string;
  aspect_ratio?: string;
  scenes: RawStoryboardScene[];
}

export interface RawWhisperWord {
  word: string;
  start: number;
  end: number;
}

export type OverlayVisualVariant =
  | 'center-editorial-title'
  | 'center-time-stamp'
  | 'center-kinetic-split'
  | 'center-alert-impact'
  | 'lower-third-editorial'
  | 'top-pill';

export interface OverlayStyleOverrideConfig {
  sceneId: string;
  variant: OverlayVisualVariant;
  text?: string;
  eyebrow?: string;
  subtitle?: string;
  accentColor?: string;
  durationSec?: number;
}

export interface ParsedOverlay {
  text: string;
  position: 'top-center' | 'center' | 'bottom-center';
  durationSec: number | null;
  variant?: OverlayVisualVariant;
  eyebrow?: string;
  subtitle?: string;
  accentColor?: string;
}

export type EditorOverlayRenderMode = 'remotion-overlay' | 'upgraded-to-preset';

export interface EditorOverlayEntry {
  sceneId: string;
  rawTextOverlay: string;
  text: string;
  position: ParsedOverlay['position'];
  startSec: number;
  endSec: number;
  durationSec: number;
  startFrame: number;
  endFrame: number;
  renderMode: EditorOverlayRenderMode;
  upgradedReason?: string;
}

export interface TeksGambarWarning {
  sceneId: string;
  rawTextOverlay: string;
  expectedText: string;
  reason: string;
}

export interface SpannedMediaSlice {
  sceneId: string;
  assetPath: string;
  startLocalFrame: number;
  endLocalFrame: number;
}

export interface ResolvedStoryboardScene {
  id: string;
  index: number;
  isCover: boolean;
  mediaType: StoryboardMediaType;
  assetPath: string;
  spannedMedia?: SpannedMediaSlice[];
  absorbedBySceneId?: string | null;
  start: number;
  end: number;
  duration: number;
  startFrame: number;
  endFrame: number;
  durationInFrames: number;
  playbackRate: number;
  actualVideoDurationSec: number | null;
  videoAudioVolume?: number;
  kenBurnsMode: KenBurnsMode;
  cameraPreset: CameraMotionPreset;
  customKeyframes?: CameraKeyframePoint[];
  dossierCard?: SplitDossierConfig | null;
  quoteCard?: SplitQuoteConfig | null;
  scenePreset?: ScenePresetConfig | null;
  overlay: ParsedOverlay | null;
  narrative: string;
}

export interface StoryboardWordTimestamp {
  word: string;
  start: number;
  end: number;
  startFrame: number;
  endFrame: number;
}

export interface StoryboardManifest {
  title: string;
  aspectRatio: string;
  resolution: {
    width: number;
    height: number;
  };
  fps: number;
  totalDuration: number;
  totalFrames: number;
  audioFile: string;
  audioDurationSec: number;
  coverOffsetSeconds: number;
  coverOffsetFrames: number;
  stats: {
    totalScenes: number;
    videoScenes: number;
    imageScenes: number;
    overlayCount: number;
    dossierCardCount?: number;
    quoteCardCount?: number;
    scenePresetCount?: number;
  };
  heroHook?: HeroHookConfig | null;
  styleProfile?: ResolvedProjectStyleProfile | null;
  cornerHud?: ResolvedCornerHud | null;
  subtitlePolicy?: SubtitlePolicyConfig | null;
  audioDesign?: ResolvedAudioDesign | null;
  editorOverlays?: EditorOverlayEntry[];
  teksGambarWarnings?: TeksGambarWarning[];
  scenes: ResolvedStoryboardScene[];
  words: StoryboardWordTimestamp[];
  [key: string]: unknown;
}
