/**
 * Remotion Design System Tokens
 * Sumber kebenaran tunggal (Single Source of Truth) untuk styling video.
 */

export const COLORS = {
  // Latar Belakang Dasar (Dark Void)
  background: {
    dark: '#030712',
    midnight: '#0a0f1d',
    card: 'rgba(255, 255, 255, 0.08)',
    cardBorder: 'rgba(255, 255, 255, 0.16)',
    cardShadow: '0 30px 60px rgba(0, 0, 0, 0.45)',
  },

  // Aksen Merek Utama (Brand DNA)
  accent: {
    primary: '#facc15',      // Golden Amber untuk sorotan utama
    primaryGlow: 'rgba(250, 204, 21, 0.65)',
    secondary: '#0ea5e9',    // Brand Cyan
    secondaryGlow: 'rgba(14, 165, 233, 0.5)',
  },

  // Palet Semantik Emosional
  semantic: {
    conflict: '#f43f5e',     // Rose / Merah untuk masalah, bahaya, ketimpangan
    authority: '#6366f1',    // Indigo untuk hukum, institusi, fakta
    hope: '#10b981',         // Emerald untuk solusi, optimisme, pemuda
    warning: '#f59e0b',      // Amber
  },

  // Tipografi
  text: {
    title: '#ffffff',
    subtitle: '#cbd5e1',
    muted: '#94a3b8',
    activeSubtitle: '#facc15',
  },
} as const;

export const SAFE_ZONES = {
  width: 1080,
  height: 1920,
  
  // Koordinat batas zona vertikal
  statusBarTop: 140,
  headerZone: {
    top: 140,
    bottom: 280,
  },
  visualCanvas: {
    top: 300,
    bottom: 1300,
    optimalWidth: 800,
    optimalHeight: 800,
  },
  subtitleZone: {
    bottom: 340, // Jarak dari dasar layar
    maxWords: 6,
  },
  bottomSterileZone: 270, // Ruang steril dari tombol UI TikTok/Reels
} as const;

export const TYPOGRAPHY = {
  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  headerBadge: {
    fontSize: 22,
    fontWeight: 800,
    letterSpacing: 4,
  },
  sceneTitle: {
    fontSize: 34,
    fontWeight: 800,
    letterSpacing: 1,
  },
  subtitleActive: {
    fontSize: 48,
    fontWeight: 900,
  },
  subtitleInactive: {
    fontSize: 42,
    fontWeight: 700,
  },
} as const;

export const AUDIO_TOKENS = {
  ducking: {
    voiceActiveVolume: 0.12,
    voicePauseVolume: 0.32,
    transitionFrames: 4,
  },
} as const;

