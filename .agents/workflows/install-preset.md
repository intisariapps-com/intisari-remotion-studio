---
description: Memasang bundel preset animasi komunitas atau hasil AI Web (.zip / folder) via npm run install:preset lengkap dengan Sandbox Guard dan verifikasi thumbnail.
---

Saat dipanggil, lakukan langkah-langkah berikut secara berurutan:

1. **Verifikasi Sumber Bundel Preset**:
   - Minta path berkas `.zip` (atau folder) bundel preset jika pengguna belum menyertakannya.
   - Jalankan dry-run terlebih dahulu bila ragu terhadap isi bundel:
     ```bash
     npm run install:preset -- --from "<path_bundle.zip>" --dry-run
     ```

2. **Jalankan Instalasi Otomatis (Import Sandbox Guard + Atomic Rollback)**:
   ```bash
   npm run install:preset -- --from "<path_bundle.zip>"
   ```
   - Installer otomatis memvalidasi `preset.meta.json`, memeriksa keamanan import `.tsx`, memperbarui `installedPresetsMeta.ts` & `installedPresetsComponents.ts`, menjalankan `npx tsc --noEmit` + `npm test`, menyinkronkan katalog, dan merender preview 5 detik (`presets-gallery/<kategori>/<id>.mp4` & `.png`).
   - Jika validasi gagal, installer otomatis melakukan *atomic rollback* agar repo tetap bersih.

3. **Konfirmasi Hasil ke Pengguna**:
   - Laporkan `presetId` yang berhasil terpasang, lokasi thumbnail `.png` di `presets-gallery/`, dan tawarkan membuka Remotion Studio (`npm run start`) untuk review.
