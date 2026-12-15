export interface SvgIconDef {
  paths: readonly string[];
  circles?: ReadonlyArray<{ cx: number; cy: number; r: number }>;
  rects?: ReadonlyArray<{ x: number; y: number; width: number; height: number; rx?: number }>;
}

/**
 * Kamus vektor SVG gaya Lucide (viewBox 0 0 24 24) untuk token ikon kebab-case
 * agar nama ikon dari JSON/AI tidak pernah tampil sebagai teks mentah di layar.
 */
export const ICON_SVG_DEFINITIONS: Record<string, SvgIconDef> = {
  'file-text': {
    paths: [
      'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
      'M14 2v6h6',
      'M16 13H8',
      'M16 17H8',
      'M10 9H8',
    ],
  },
  image: {
    rects: [{ x: 3, y: 3, width: 18, height: 18, rx: 2 }],
    circles: [{ cx: 8.5, cy: 8.5, r: 1.5 }],
    paths: ['M21 15l-5-5L5 21'],
  },
  shield: {
    paths: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  },
  'shield-check': {
    paths: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  },
  'badge-check': {
    paths: [
      'M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76z',
      'M9 12l2 2 4-4',
    ],
  },
  calendar: {
    rects: [{ x: 3, y: 4, width: 18, height: 18, rx: 2 }],
    paths: ['M16 2v4', 'M8 2v4', 'M3 10h18'],
  },
  ruler: {
    paths: [
      'M21.3 8.7L8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z',
      'M7.5 10.5l2 2',
      'M10.5 7.5l2 2',
      'M13.5 4.5l2 2',
      'M4.5 13.5l2 2',
    ],
  },
  'eye-off': {
    paths: [
      'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94',
      'M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19',
      'M14.12 14.12a3 3 0 1 1-4.24-4.24',
      'M1 1l22 22',
    ],
  },
  briefcase: {
    rects: [{ x: 2, y: 7, width: 20, height: 14, rx: 2 }],
    paths: ['M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16'],
  },
  'search-check': {
    circles: [{ cx: 11, cy: 11, r: 8 }],
    paths: ['M21 21l-4.3-4.3', 'M8 11l2 2 4-4'],
  },
  'piggy-bank': {
    paths: [
      'M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z',
      'M2 9v1c0 1.1.9 2 2 2h1',
    ],
  },
  'message-square': {
    paths: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
  },
  backpack: {
    rects: [{ x: 4, y: 8, width: 16, height: 13, rx: 3 }],
    paths: ['M9 8V5a3 3 0 0 1 6 0v3', 'M8 14h8', 'M9 14v3', 'M15 14v3'],
  },
  compass: {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z'],
  },
  wrench: {
    paths: [
      'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
    ],
  },
  'graduation-cap': {
    paths: ['M22 10v6', 'M2 10l10-5 10 5-10 5z', 'M6 12v5c3 3 9 3 12 0v-5'],
  },
  clock: {
    circles: [{ cx: 12, cy: 12, r: 10 }],
    paths: ['M12 6v6l4 2'],
  },
  factory: {
    paths: [
      'M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z',
      'M17 18h1',
      'M12 18h1',
      'M7 18h1',
    ],
  },
  coffee: {
    paths: [
      'M17 8h1a4 4 0 1 1 0 8h-1',
      'M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z',
      'M6 2v2',
      'M10 2v2',
      'M14 2v2',
    ],
  },
  wallet: {
    rects: [{ x: 2, y: 5, width: 20, height: 14, rx: 2 }],
    paths: ['M2 10h20', 'M16 14h2'],
  },
  coins: {
    circles: [{ cx: 8, cy: 8, r: 6 }],
    paths: ['M18.09 10.37A6 6 0 1 1 10.34 18', 'M7 6h1v4', 'M16.71 13.88l.7.71-2.82 2.82'],
  },
  'alert-triangle': {
    paths: [
      'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
      'M12 9v4',
      'M12 17h.01',
    ],
  },
  'trending-up': {
    paths: ['M23 6l-9.5 9.5-5-5L1 18', 'M17 6h6v6'],
  },
  check: {
    paths: ['M20 6L9 17l-5-5'],
  },
  x: {
    paths: ['M18 6L6 18', 'M6 6l12 12'],
  },
  zap: {
    paths: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
  },
  droplet: {
    paths: ['M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'],
  },
  flame: {
    paths: [
      'M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z',
    ],
  },
  truck: {
    rects: [{ x: 1, y: 3, width: 15, height: 13, rx: 1 }],
    paths: ['M16 8h4l3 3v5h-7V8z'],
    circles: [
      { cx: 5.5, cy: 18.5, r: 2.5 },
      { cx: 18.5, cy: 18.5, r: 2.5 },
    ],
  },
  home: {
    paths: ['M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10'],
  },
  users: {
    paths: ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M23 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
    circles: [{ cx: 9, cy: 7, r: 4 }],
  },
  phone: {
    rects: [{ x: 5, y: 2, width: 14, height: 20, rx: 2 }],
    paths: ['M12 18h.01'],
  },
  lock: {
    rects: [{ x: 3, y: 11, width: 18, height: 11, rx: 2 }],
    paths: ['M7 11V7a5 5 0 0 1 10 0v4'],
  },
};

export const SUPPORTED_ICON_TOKENS: readonly string[] = Object.keys(ICON_SVG_DEFINITIONS);

const GENERIC_FALLBACK_TOKEN = 'badge-check';

const ICON_ALIASES: Record<string, string> = {
  document: 'file-text',
  doc: 'file-text',
  photo: 'image',
  picture: 'image',
  warning: 'alert-triangle',
  alert: 'alert-triangle',
  money: 'wallet',
  cash: 'coins',
  graduate: 'graduation-cap',
  time: 'clock',
  work: 'briefcase',
  chat: 'message-square',
  message: 'message-square',
};

export type ResolvedSceneIcon =
  | { kind: 'emoji'; value: string }
  | { kind: 'svg'; token: string };

/**
 * Membedakan emoji Unicode vs token ikon ASCII (seperti nama Lucide `file-text`, `shield-check`).
 * Seluruh string ASCII dipetakan ke SVG vektor atau fallback emblem agar tidak pernah meluber sebagai teks mentah.
 */
export const resolveSceneIconKind = (rawIcon: string | null | undefined): ResolvedSceneIcon => {
  const trimmed = (rawIcon || '').trim();
  if (!trimmed) {
    return { kind: 'svg', token: GENERIC_FALLBACK_TOKEN };
  }

  // Jika mengandung karakter non-ASCII (emoji Unicode), render langsung sebagai emoji
  if (/[^\x00-\x7F]/.test(trimmed)) {
    return { kind: 'emoji', value: trimmed };
  }

  const normalized = trimmed.toLowerCase().replace(/\s+/g, '-');
  if (ICON_SVG_DEFINITIONS[normalized]) {
    return { kind: 'svg', token: normalized };
  }
  const aliased = ICON_ALIASES[normalized];
  if (aliased && ICON_SVG_DEFINITIONS[aliased]) {
    return { kind: 'svg', token: aliased };
  }

  return { kind: 'svg', token: GENERIC_FALLBACK_TOKEN };
};
