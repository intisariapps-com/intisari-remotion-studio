---
description: Menyelaraskan dokumentasi katalog preset (docs/PRESET_CATALOG.md, docs/ANIMATION_FIRST_SCRIPT_FORMULA.md, dan README.md) terhadap PRESET_REGISTRY terbaru.
---

Saat dipanggil, lakukan langkah-langkah berikut secara berurutan:

1. **Audit Sinkronisasi 3 Titik Preset**:
   - Baca seluruh `PresetId` pada `src/presets/registry.ts` (*Single Source of Truth*).
   - Pastikan setiap `PresetId` tercatat di `docs/PRESET_CATALOG.md` beserta file preview `.mp4` dan thumbnail `.png` di `presets-gallery/<kategori>/` (jika ada yang belum ter-render, jalankan `npm run render:presets-gallery -- --only=<id>`).
   - Pastikan pola kalimat pemicu & tag `[PRESET:<id>]` tersedia di `docs/ANIMATION_FIRST_SCRIPT_FORMULA.md`.

2. **Perbarui Dokumentasi**:
   - Perbarui jumlah total preset dan daftar kategori di `README.md` serta `docs/PRESET_CATALOG.md` agar 100% sinkron dengan implementasi aktual.

3. **Verifikasi Akhir**:
   ```bash
   npx tsc --noEmit
   npm test
   ```
   - Sampaikan ringkasan dokumen yang diperbarui dan status pengujian.
