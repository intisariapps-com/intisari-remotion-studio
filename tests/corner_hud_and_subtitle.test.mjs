import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildStoryboardManifest } from '../src/utils/storyboardResolver.ts';
import {
  isWordEmphasized,
  selectActiveSubtitleChunk,
  shouldHideCornerHud,
} from '../src/utils/emphasisSubtitleFilter.ts';

const MOCK_SCENES = [
  {
    id: 'COVER',
    is_cover: true,
    image: 'COVER.jpg',
    start: 0,
    end: 4,
    narrative: 'Bagaimana jika listrik padam 30 hari?',
  },
  {
    id: 'ADEGAN_001',
    is_cover: false,
    image: 'ADEGAN_01.jpg',
    start: 4,
    end: 9,
    narrative: 'Ini hari pertama yang terasa biasa saja.',
  },
  {
    id: 'ADEGAN_002',
    is_cover: false,
    image: 'ADEGAN_02.jpg',
    start: 9,
    end: 15,
    narrative: 'Harga air galon melonjak dari Rp6.000 menjadi Rp25.000 dalam enam jam.',
  },
  {
    id: 'ADEGAN_003',
    is_cover: false,
    image: 'ADEGAN_03.jpg',
    start: 15,
    end: 21,
    narrative: 'Kondisi awal Raka di kamar kos.',
  },
  {
    id: 'ADEGAN_004',
    is_cover: false,
    image: 'ADEGAN_04.jpg',
    start: 21,
    end: 27,
    narrative: 'Berhenti berharap pada siapa pun.',
  },
];

const MOCK_WORDS = [
  // ADEGAN_001 (narasi deskriptif biasa, frame 120..269)
  { word: 'Ini', start: 0.2, end: 0.5 },
  { word: 'hari', start: 0.5, end: 0.9 },
  { word: 'pertama', start: 0.9, end: 1.4 },
  { word: 'yang', start: 1.4, end: 1.7 },
  { word: 'terasa', start: 1.7, end: 2.2 },
  { word: 'biasa', start: 2.2, end: 2.7 },
  { word: 'saja.', start: 2.7, end: 3.1 },
  // ADEGAN_002 (ada angka nominal Rp25.000 -> auto-detect emphasis, frame 270..449)
  { word: 'Harga', start: 5.2, end: 5.6 },
  { word: 'air', start: 5.6, end: 5.9 },
  { word: 'galon', start: 5.9, end: 6.4 },
  { word: 'melonjak', start: 6.4, end: 7.0 },
  { word: 'menjadi', start: 7.0, end: 7.5 },
  { word: 'Rp25.000', start: 7.5, end: 8.3 },
  { word: 'seketika.', start: 8.3, end: 9.0 },
  // ADEGAN_003 (ada dossierCard -> wajib auto-suppress, frame 450..629)
  { word: 'Kondisi', start: 11.2, end: 11.8 },
  { word: 'kritis', start: 11.8, end: 12.5 },
  { word: '50', start: 12.5, end: 13.0 },
  { word: 'liter', start: 13.0, end: 13.6 },
];

describe('Persistent Corner HUD & Selective Emphasis Subtitles Suite (TDD Isolation)', () => {
  it('Resolver menerjemahkan cornerHud.milestones (fromSceneId -> startFrame) dan menyimpan subtitlePolicy', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: { title: 'Test HUD', aspect_ratio: '16:9', scenes: MOCK_SCENES },
      rawWords: MOCK_WORDS,
      availableFiles: new Set(['COVER.jpg', 'ADEGAN_01.jpg', 'ADEGAN_02.jpg', 'ADEGAN_03.jpg', 'ADEGAN_04.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'vo.wav',
      audioDurationSec: 23,
      fps: 30,
      effectsConfig: {
        dossierCards: [
          {
            sceneId: 'ADEGAN_003',
            topBadge: 'STOK',
            title: 'KONDISI',
            bullets: [{ icon: '💧', text: '50 liter' }],
            bottomPill: 'KRITIS',
          },
        ],
        quoteCards: [
          {
            sceneId: 'ADEGAN_004',
            quoteText: 'Berhenti berharap.',
            dayCounter: { label: 'HARI 15', subLabel: '15 HARI LAGI', progress: 0.5, icon: '⚡' },
          },
        ],
        cornerHud: {
          enabled: true,
          style: 'day-progress',
          accentColor: '#f59e0b',
          hideOnCover: true,
          milestones: [
            { fromSceneId: 'ADEGAN_001', label: 'HARI KE-1', subLabel: '29 HARI LAGI', progress: 0.03, icon: '⚡' },
            { fromSceneId: 'ADEGAN_002', label: 'HARI KE-3', subLabel: '27 HARI LAGI', progress: 0.1, icon: '📵' },
          ],
        },
        subtitlePolicy: {
          mode: 'emphasis-only',
          autoDetect: true,
          emphasisSceneIds: [],
          highlightPhrases: ['melonjak'],
        },
      },
    });

    assert.ok(manifest.cornerHud);
    assert.equal(manifest.cornerHud.milestones.length, 2);
    assert.equal(manifest.cornerHud.milestones[0].startFrame, 120);
    assert.equal(manifest.cornerHud.milestones[1].startFrame, 270);
    assert.equal(manifest.subtitlePolicy?.mode, 'emphasis-only');

    // Anti-tabrakan HUD: sembunyi di COVER dan di ADEGAN_004 (yang punya quoteCard.dayCounter)
    assert.equal(shouldHideCornerHud(manifest.scenes[0], manifest.cornerHud), true);
    assert.equal(shouldHideCornerHud(manifest.scenes[1], manifest.cornerHud), false);
    assert.equal(shouldHideCornerHud(manifest.scenes[4], manifest.cornerHud), true);
  });

  it('Mode emphasis-only menyembunyikan narasi biasa & dossierCard, tetapi menampilkan chunk berangka/penekanan', () => {
    const manifest = buildStoryboardManifest({
      rawStoryboard: { title: 'Test Sub', aspect_ratio: '16:9', scenes: MOCK_SCENES },
      rawWords: MOCK_WORDS,
      availableFiles: new Set(['COVER.jpg', 'ADEGAN_01.jpg', 'ADEGAN_02.jpg', 'ADEGAN_03.jpg', 'ADEGAN_04.jpg']),
      videoDurationsSec: new Map(),
      audioFileName: 'vo.wav',
      audioDurationSec: 23,
      fps: 30,
      effectsConfig: {
        dossierCards: [
          {
            sceneId: 'ADEGAN_003',
            topBadge: 'STOK',
            title: 'KONDISI',
            bullets: [{ icon: '💧', text: '50 liter' }],
            bottomPill: 'KRITIS',
          },
        ],
        subtitlePolicy: {
          mode: 'emphasis-only',
          autoDetect: true,
          emphasisSceneIds: [],
          highlightPhrases: [],
        },
      },
    });

    // Frame di ADEGAN_001 (narasi biasa: "Ini hari pertama yang terasa biasa saja.") -> tidak tampil
    const ordinary = selectActiveSubtitleChunk({
      words: manifest.words,
      scenes: manifest.scenes,
      frame: 140,
      policy: manifest.subtitlePolicy,
    });
    assert.equal(ordinary, null);

    // Frame di ADEGAN_002 ("...menjadi Rp25.000 seketika.") -> TAMPIL karena ada Rp25.000
    const emphasized = selectActiveSubtitleChunk({
      words: manifest.words,
      scenes: manifest.scenes,
      frame: 350,
      policy: manifest.subtitlePolicy,
    });
    assert.ok(emphasized);
    assert.equal(emphasized.isEmphasisMode, true);
    assert.equal(isWordEmphasized('Rp25.000', []), true);
    assert.equal(isWordEmphasized('biasa', []), false);

    // Frame di ADEGAN_003 (dossierCard aktif) -> AUTO-SUPPRESS meski ada kata "kritis" & "50 liter"
    const suppressed = selectActiveSubtitleChunk({
      words: manifest.words,
      scenes: manifest.scenes,
      frame: 470,
      policy: manifest.subtitlePolicy,
    });
    assert.equal(suppressed, null);

    // Mode 'off' -> selalu null
    const offRes = selectActiveSubtitleChunk({
      words: manifest.words,
      scenes: manifest.scenes,
      frame: 350,
      policy: { mode: 'off' },
    });
    assert.equal(offRes, null);

    // Mode 'all' -> tampil juga di narasi biasa (backward compatible)
    const allRes = selectActiveSubtitleChunk({
      words: manifest.words,
      scenes: manifest.scenes,
      frame: 140,
      policy: { mode: 'all' },
    });
    assert.ok(allRes);
    assert.equal(allRes.isEmphasisMode, false);
  });
});
