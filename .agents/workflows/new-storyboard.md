---
description: Merakit episode storyboard dokumenter/explainer hybrid (Image + Video + Whisper + 37 Preset Sinematik) dan menyiapkannya untuk review di Remotion Studio.
---

Saat dipanggil, lakukan langkah-langkah berikut secara berurutan:

1. **Baca Standar Wajib Penyutradaraan & Perakitan**:
   - Baca `.agents/skills/remotion-narrative-director/SKILL.md` (*Zero Forced Preset* & *Semantic Fit Gate*).
   - Baca `.agents/skills/remotion-animation-inventor/SKILL.md` (*Fresh Animation Audit* & *Zero Consecutive Same Style*).
   - Baca `.agents/skills/remotion-storyboard-assembler/SKILL.md` (*Video-over-Image*, Multi-Scene Spanning, & Studio-First).
   - Cek daftar preset aktif di `src/presets/registry.ts` atau `docs/PRESET_CATALOG.md`.

2. **Audit Folder Episode Sumber**:
   - Jika pengguna belum memberikan path folder episode, tanyakan path folder sumber (atau gunakan `./examples/demo-episode` untuk uji coba cepat).
   - Inventarisir berkas di dalam folder: storyboard JSON utama, file media (`.jpg`/`.png` vs `.mp4`), audio voiceover (`.wav`), dan `whisper_transcript.json`.

3. **Rancang `<folder_episode>/storyboard_effects.json` (Zero-Hardcode)**:
   - Tetapkan `styleProfile` (`visualSignature` + `pacingProfile`) yang serasi dengan genre episode.
   - Rancang `heroHook` pembuka (bebas tabrakan foreground), `cornerHud` (`day-progress` kanan-atas), `subtitlePolicy` (`mode: "emphasis-only"`, `layout: "lower-left-pill"` kiri-bawah), dan 1 array kronologis `scenePresets[]`.
   - Gunakan `endSceneId` bila 1 gagasan melintasi 2–4 adegan, serta cantumkan `triggerKeyword` pada setiap bullet/bar/node agar tersinkron ke Whisper (**target `0 fallback`**).

4. **Siapkan Manifest & Verifikasi TDD (Studio-First — Tanpa Auto-Render)**:
   ```bash
   npm run prepare:storyboard -- --source "<path_folder_episode>"
   npm test
   ```
   - Periksa `Cue Sync Report` pada output terminal (pastikan `0 fallback`).
   - Arahkan pengguna untuk membuka Remotion Studio (`npm run start`) dan mereview komposisi `ActiveProjectPresets` serta `StoryboardMovie` sebelum merender MP4 via `/render-video`.
