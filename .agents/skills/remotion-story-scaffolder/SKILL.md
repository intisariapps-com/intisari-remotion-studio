---
name: remotion-story-scaffolder
description: Panduan penyusunan struktur manifest cerita (NarrationManifest), pemetaan babak (SceneData), tema warna, efek visual latar, serta aturan modularitas komponen Remotion 9:16 agar konsisten dan terjaga di bawah 1000 baris per berkas.
version: 1.0.0
---

# Remotion Story Scaffolder Skill

Skill ini memandu agen AI dan pengembang saat menyusun cerita/episode baru, memperluas jenis latar belakang (`bgType`), atau memodifikasi struktur komposisi `StoryVideo` di workspace `REMOTIONAPPS`.

---

## 1. Kontrak Data Manifest (`src/types/story.ts`)

Setiap episode video vertikal 9:16 WAJIB mematuhi antarmuka `NarrationManifest` yang tersimpan di `public/data/narration_manifest.json`:

- **Level Root (`NarrationManifest`)**:
  - `title`: Judul utama cerita.
  - `ratio`: `"9:16"`, `resolution`: `{ width: 1080, height: 1920 }`, `fps`: `30`.
  - `totalDuration` (detik) & `totalFrames` (`int(totalDuration * fps)`).
  - `voiceoverFile` & `bgmFile` (path relatif terhadap `public/`).
  - `scenes`: Array `SceneData[]`.
  - `words`: Array `WordTimestamp[]` (daftar datar seluruh kata untuk `AudioMixer` dan `SubtitleKinetic`).
- **Level Babak (`SceneData`)**:
  - `sceneId`: Identitas unik (`scene_1`, `scene_2`, dst.).
  - `title` & `subtitle`: Ditampilkan pada `<HeaderBadge />` dan elemen judul babak.
  - `themeColor`: Kode hex dari palet `src/theme/designTokens.ts` (misal `#0ea5e9`, `#6366f1`, `#f43f5e`, `#eab308`).
  - `bgType`: Kunci pemetaan latar visual pada `src/compositions/VisualBackground.tsx` (saat ini mendukung `map_gold`, `rain_justice`, `dark_city`, `youth_light`).
  - `start`, `end`, `startFrame`, `endFrame`, `durationInFrames`, dan `words`.

---

## 2. Arsitektur Layer `StoryVideo.tsx` (Urutan Z-Index Baku)

Saat menyusun atau memodifikasi komposisi cerita vertikal 9:16, pertahankan urutan tumpukan layer berikut di dalam `<VideoContainer9x16>`:

1. **`<AudioMixer />`** — Trek audio Voiceover + BGM *auto-ducking*.
2. **`<VisualBackground />`** — Latar visual tematik berdasarkan `currentScene.bgType` dengan efek Ken-Burns.
3. **Layer Efek Atmosfer / Partikel** — Contoh: `<RainEffect />` (aktif hanya pada babak yang membutuhkan).
4. **`<HeaderBadge />`** — Badge kategori dan judul babak pada *Header Safe Zone* (`140px–280px`).
5. **`<SubtitleKinetic />`** — Subtitle karaoke aktif pada *Kinetic Subtitle Zone* (`1300px–1650px`).
6. **`<CinematicOverlay />`** — Terpasang di dalam `VideoContainer9x16` (vignette, subtle film grain, ambient glow).

---

## 3. Aturan Modularitas & Batas 1000 Baris

1. **Jangan Mempergemuk `StoryVideo.tsx` atau `VisualBackground.tsx`**:
   - Jika menambahkan `bgType` visual SVG baru yang kompleks, ekstrak visual tersebut ke berkas terpisah di `src/components/scenes/<NamaScene>.tsx` lalu impor di `VisualBackground.tsx`.
2. **Hindari Hardcode Topik di Komponen Reusable**:
   - Apabila memperluas dukungan multi-episode, pindahkan metadata spesifik episode (seperti label `category` pada `<HeaderBadge />` atau flag `rainIntensity` per scene) ke dalam `NarrationManifest` / `SceneData` di `src/types/story.ts` dan `scripts/generate_audio.py`, bukan di-hardcode di `StoryVideo.tsx`.
3. **Konsistensi Visual Wajib**:
   - Selalu padukan skill ini dengan `.agents/skills/remotion-visual-consistency/SKILL.md` untuk warna (`designTokens.ts`), *safe zone* 9:16, dan *spring physics* (`motionPresets.ts`).

---

## 4. Verifikasi Pasca-Scaffolding

Setiap kali menambahkan atau mengubah skema cerita/babak:
1. Perbarui `docs/srs/remotion_architecture.md` jika kontrak `NarrationManifest` atau struktur berkas berubah (atau jalankan `/sync-docs`).
2. Jalankan `npm test` untuk memastikan `tests/composition.test.mjs`, `tests/design_system.test.mjs`, dan `tests/story_audio_sync.test.mjs` lulus 100%.
