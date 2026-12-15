---
description: Memandu pemilihan mode render MP4 (Smoke 15s, Presets Only, Lokal Sequential Chunk, atau Modal Cloud) dengan pre-flight TDD gatekeeper.
---

Saat dipanggil, lakukan langkah-langkah berikut secara berurutan:

1. **Verifikasi Manifest Aktif & Kesehatan Proyek**:
   - Pastikan `public/data/storyboard_manifest.json` tersedia (jika belum, jalankan `npm run prepare:storyboard -- --source "<folder_episode>"` terlebih dahulu).
   - Jalankan validasi tipe dan unit test:
     ```bash
     npm run build
     ```
   - Jika ada error atau test gagal, **HENTIKAN** proses render dan tampilkan detail masalahnya.

2. **Konfirmasi Mode Render ke Pengguna**:
   Tanyakan mode render yang diinginkan jika belum ditentukan:
   - **Smoke Test 15 detik pertama**: `npm run render:storyboard:smoke`
   - **Hanya Klip Ber-Preset (terpisah)**: `npm run render:storyboard:presets`
   - **Hanya Klip Ber-Animasi & Overlay (terpisah)**: `npm run render:storyboard:animated`
   - **Render Penuh Lokal (Hemat RAM Sequential Chunking otomatis)**: `npm run render:storyboard`
   - **Render Penuh Paralel di Modal Cloud**: `npm run render:modal` (cek prasyarat di `docs/MODAL_CLOUD_RENDER_GUIDE.md`)
   - **Interactive Studio Launcher + Pre-Flight ETA**: `npm run studio`

3. **Eksekusi & Laporan Output**:
   - Jalankan perintah yang dipilih pengguna hingga selesai.
   - Verifikasi file MP4 output di folder `out/` beserta ukuran berkas (MB) dan durasi render aktual.
