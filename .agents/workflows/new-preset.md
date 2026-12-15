---
description: Merancang, mengimplementasikan, menguji, dan mendaftarkan preset animasi Remotion baru menggunakan Preset SDK (src/presets/sdk.tsx).
---

Saat dipanggil, lakukan langkah-langkah berikut secara berurutan:

1. **Baca Kontrak Inovasi & Preset SDK**:
   - Baca `.agents/skills/remotion-animation-inventor/SKILL.md` dan `src/presets/sdk.tsx`.
   - Tentukan `presetId` (kebab-case unik), kategori baku (`hook`, `split-screen`, `editorial`, `data-viz`, `map-callout`, atau `clock-time`), dukungan responsif 16:9 & 9:16, serta prop `triggerKeyword` (Whisper Cue Sync).

2. **Tulis Unit Test Terlebih Dahulu (TDD)**:
   - Ekstrak fungsi kalkulasi/normalisasi prop murni ke `src/utils/` bila diperlukan dan tambahkan test suite di `tests/*.test.mjs`.

3. **Implementasikan Komponen Preset (`< 1.000` baris)**:
   - Buat komponen di `src/components/presets/<NamaPreset>Scene.tsx` memakai primitif `<PresetCanvas>` / `<SplitTiltedStage>`, `<SceneIcon />`, `FONT_DISPLAY`, `FONT_BODY`, `PALETTE`, dan `getRevealFrame` dari `src/presets/sdk.tsx`.
   - Daftarkan pada `src/presets/registry.ts`, `src/components/storyboard/StoryboardPresetRenderer.tsx`, `src/compositions/PresetPreviewItem.tsx`, dan `docs/PRESET_CATALOG.md`.

4. **Validasi & Render Preview Galeri Parsial (`--only`)**:
   ```bash
   npx tsc --noEmit
   npm test
   npm run render:presets-gallery -- --only=<preset-id-baru>
   ```
   - Verifikasi video preview `.mp4` dan thumbnail `.png` terbentuk di `presets-gallery/<kategori>/` lalu tampilkan ringkasannya kepada pengguna.
