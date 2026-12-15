---
description: Membuat episode cerita video baru dari naskah mentah — mendukung Mode Zero-Asset 37-Preset (9:16 atau 16:9 via new:story-v2) maupun Mode Kilat 9:16 TTS (StoryVideo).
---

Saat dipanggil, lakukan langkah-langkah berikut secara berurutan:

0. **Pilih Mode Pembuatan Cerita (Jika Belum Disebutkan)**:
   - **Mode A (Direkomendasikan — Zero-Asset 37-Preset `StoryboardMovie`, 9:16 atau 16:9)**: jalankan `npm run new:story-v2 -- --title "<Judul>" --script "<path_naskah.txt>" --ratio 9:16` (otomatis membangkitkan latar PNG gradien/grid, transkrip kata, `storyboard_effects.json` ber-37 preset dengan `0 fallback` Cue Sync + Built-in SFX, lalu memanggil `prepare:storyboard` siap review di `npm run start`).
   - **Mode B (Klasik 9:16 `StoryVideo` + `edge-tts`)**: lanjutkan langkah 1–6 di bawah ini.

1. **Baca Standar Terkait**:
   - Baca `.agents/skills/remotion-audio-pipeline/SKILL.md`, `.agents/skills/remotion-story-scaffolder/SKILL.md`, dan `.agents/skills/remotion-visual-consistency/SKILL.md` untuk memastikan seluruh standar audio, struktur manifest, dan visual 9:16 dipatuhi.

2. **Kumpulkan Parameter Episode**:
   - Jika pengguna belum menyertakan naskah, judul, kategori, dan pembagian babak, tanyakan secara ringkas:
     - **Judul & Kategori** (misal untuk `HeaderBadge`).
     - **Naskah Narasi** (target 130–145 WPM, disarankan 4 babak dengan durasi 5,0–7,5 detik per babak).
     - **Nuansa Visual (`bgType` & `themeColor`)** tiap babak menggunakan palet dari `src/theme/designTokens.ts`.

3. **Perbarui Skrip Generator & Sintesis Audio**:
   - Periksa metrik baris `scripts/generate_audio.py` sebelum memodifikasi (pastikan < 1000 baris).
   - Perbarui `NARRATION_TEXT`, `SCENE_DEFINITIONS`, dan `title` pada `scripts/generate_audio.py` sesuai naskah baru.
   - Jalankan sintesis suara narator dan manifest:
     ```powershell
     python scripts/generate_audio.py
     ```
   - Pastikan berkas `public/audio/voiceover.mp3` dan `public/data/narration_manifest.json` berhasil terbentuk dengan jumlah frame dan timestamp kata yang valid.

4. **Pastikan Aset BGM Tersedia & Sinkron**:
   - Periksa properti `bgmFile` di `public/data/narration_manifest.json` dan pastikan berkas fisik di `public/<bgmFile>` benar-benar ada.
   - Jika belum ada, jalankan `python scripts/generate_bgm.py` dan pastikan ekstensi berkas (`.wav` atau `.mp3`) sesuai dengan nilai `bgmFile` pada manifest.

5. **Sesuaikan Komposisi Jika Diperlukan**:
   - Periksa `src/compositions/StoryVideo.tsx` (misalnya prop `category` pada `<HeaderBadge />` atau kondisi efek partikel) serta `src/compositions/VisualBackground.tsx` jika ada `bgType` baru.

6. **Validasi Gatekeeper (TDD)**:
   - Jalankan pengujian unit untuk memastikan sinkronisasi audio, manifest, dan design system lolos 100%:
     ```powershell
     npm test
     ```
   - Laporkan ringkasan durasi video, jumlah frame, jumlah kata, dan status pengujian, lalu tawarkan untuk melanjutkan ke `/render-story` atau pratinjau `npm run start`.
