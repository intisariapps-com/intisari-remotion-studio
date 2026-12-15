---
description: Menjalankan gatekeeper unit test, memvalidasi aset audio/manifest, dan merender video narasi 9:16 (StoryVideo) ke format MP4.
---

Saat dipanggil, lakukan langkah-langkah berikut secara berurutan:

1. **Verifikasi Kelengkapan Aset Pra-Render**:
   - Pastikan berkas `public/data/narration_manifest.json` ada dan valid (JSON dapat dibaca, `totalFrames > 0`, `scenes` dan `words` tidak kosong).
   - Baca field `voiceoverFile` dan `bgmFile` dari `public/data/narration_manifest.json`, lalu verifikasi bahwa kedua berkas audio tersebut benar-benar ada di dalam direktori `public/`.
   - Jika salah satu aset audio hilang, hentikan proses render dan sarankan menjalankan `python scripts/generate_audio.py` atau `python scripts/generate_bgm.py` terlebih dahulu.

2. **Eksekusi Gatekeeper Pengujian (Fail-Fast TDD)**:
   - Jalankan seluruh unit test proyek:
     ```powershell
     npm test
     ```
   - Jika ada test yang gagal, **HENTIKAN** proses rendering dan tampilkan detail kegagalan untuk diperbaiki terlebih dahulu.

3. **Render Video 9:16 ke MP4**:
   - Jalankan pipeline rendering komposisi `StoryVideo`:
     ```powershell
     npm run render:story
     ```
   - Tunggu hingga proses bundling Webpack, render frame headless Chromium, dan encoding FFmpeg (H.264 + AAC 192k + `yuv420p`) selesai.

4. **Laporan Hasil Render**:
   - Verifikasi keberadaan berkas output `out/StoryVideo_9x16.mp4` beserta ukuran berkasnya.
   - Sajikan ringkasan: lokasi berkas output, resolusi (`1080x1920`), FPS, durasi (detik & frame), serta status pengujian.
