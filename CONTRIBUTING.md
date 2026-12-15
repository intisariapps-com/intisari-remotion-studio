# Panduan Kontribusi — `intisari-remotion-studio`

Terima kasih telah tertarik berkontribusi pada **Intisari Remotion Studio**! Kami sangat menyambut kontribusi **preset animasi baru**, perbaikan bug lintas-OS, peningkatan performa render, serta dokumentasi.

---

## 1. Persiapan Lingkungan

1. Pastikan menggunakan **Node.js `>= 22.6.0`** dan **Python `>= 3.10`**.
2. Fork repositori ini, lalu jalankan lokal:
   ```bash
   git clone https://github.com/<username-anda>/intisari-remotion-studio.git
   cd intisari-remotion-studio
   npm install
   npm run build
   ```
3. Pastikan `npm run build` (`npm test` + `npx tsc --noEmit`) lulus 100% sebelum memulai perubahan.

---

## 2. Cara Menambahkan Preset Animasi Baru

1. **Gunakan Preset SDK (`src/presets/sdk.tsx`)**:
   - Bungkus preset Anda dengan `<PresetCanvas>` (atau `<SplitTiltedStage>` untuk tata letak kartu ilustrasi + tipografi *Zero-Box*).
   - Gunakan helper deterministik dari SDK (`clamp`, `easeOut`, `easeInOut`, `getRevealFrame`, `FONT_DISPLAY`, `FONT_BODY`, `PALETTE`, `<SceneIcon />`).
   - Pastikan mendukung rasio **16:9 (`1920×1080`)** dan **9:16 (`1080×1920`)** serta `triggerKeyword` (Whisper Cue Sync) bila preset menampilkan daftar bullet/node/bar.
   - **Dilarang** mengimpor modul Node/sistem berbahaya (`fs`, `child_process`, `eval`, `fetch`, `process.env`) di komponen preset.
2. **Daftarkan ke Katalog & Registry**:
   - Letakkan komponen di `src/components/presets/<NamaPreset>Scene.tsx` (< 1.000 baris per berkas).
   - Daftarkan metadata di `src/presets/registry.ts`, dispatcher `src/components/storyboard/StoryboardPresetRenderer.tsx`, dan preview `src/compositions/PresetPreviewItem.tsx` (atau gunakan installer otomatis `npm run install:preset`).
   - Tambahkan baris dokumentasi di `docs/PRESET_CATALOG.md`.
3. **Render Preview Galeri Khusus Preset Baru**:
   ```bash
   npm run render:presets-gallery -- --only=<preset-id-baru>
   ```
4. **Tulis Unit Test (TDD)**:
   - Tambahkan pengujian logika kalkulasi/sanitasi preset di `tests/*.test.mjs`.

---

## 3. Aturan Pull Request (PR Checklist)

Sebelum mengajukan Pull Request ke `main`, pastikan seluruh poin berikut terpenuhi:
- [ ] `npx tsc --noEmit` lulus dengan **0 error**.
- [ ] `npm test` lulus **100%**.
- [ ] `python -m unittest tests/test_studio_launcher.py` lulus **100%**.
- [ ] Tidak ada hardcode path lokal komputer pribadi, rahasia `.env`, atau teks cerita episode tertentu di dalam `src/`.
- [ ] Setiap berkas kode dijaga ramping dan modular (`< 1.000` baris per berkas).
- [ ] Jika menambah preset baru, sertakan thumbnail `.png` & video preview `.mp4` hasil `--only=<preset-id>` di `presets-gallery/<kategori>/`.
