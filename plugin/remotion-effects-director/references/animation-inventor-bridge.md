# Protokol *Animation Inventor: ZIP Preset Bundle & Blueprint Bridge* (`remotion-effects-director` v1.8.0)

Plugin ini mendukung **2 jalur** untuk melahirkan animasi preset baru + preview video **5 detik (`150 frames @ 720p`)**:
1. **Jalur Utama — ZIP Preset Bundle (Recommended saat Python sandbox aktif di Gemini Web / Claude Web):**
   Tulis langsung kode `.tsx` yang mematuhi `references/preset-sdk-contract.md` (`import ... from '../../presets/sdk'`) + `preset.meta.json`, lalu kemas bersama `storyboard_effects.json` memakai `tools/pack_preset_bundle.py` menjadi **1 file `<Episode>_remotion_bundle.zip`**. Pengguna cukup mengunduh 1 ZIP lalu memasangnya lewat menu `[i]` di `npm run studio` atau:
   ```powershell
   npm run install:preset -- --from "./downloads/<Episode>_remotion_bundle.zip"
   ```
   Terminal lokal akan otomatis mengekstrak ZIP, menjalankan *Import Sandbox Guard*, registrasi otomatis, `npx tsc --noEmit`, `npm test` (dengan *Atomic Rollback*), sinkronisasi katalog, dan render preview 5 detik!
2. **Jalur Fallback — Blueprint Bridge (`proposedNewPresets[]`):**
   Dipakai bila sesi chat tidak memiliki Python sandbox / tombol unduh ZIP.

---

## 1. *Fresh Animation Audit* (Wajib Tiap Episode Baru — Proporsional Durasi)
Sebelum menyusun `storyboard_effects.json`, lakukan audit naskah terhadap **31 preset resmi** di `references/preset-catalog-22.md`:
1. Cari momen klimaks atau metafora visual paling kuat sesuai durasi episode — **jangan berhenti di 1 preset pertama yang ditemukan**:
   - **Short (`<= 2` menit):** target **1–2** usulan preset baru (bila ada metafora unik).
   - **Mid (`3–6` menit):** target **1–3** usulan preset baru.
   - **Long (`7–15` menit):** target **2–4** usulan preset baru.
2. Tanyakan: *"Apakah adegan kunci ini benar-benar cocok dengan 1 dari 31 preset yang sudah ada, atau akan jauh lebih berkesan bila memiliki preset visual baru?"*
3. Jika **31 preset sudah 100% cocok** (*Zero Forced Preset*), jangan mengarang preset baru hanya demi memenuhi kuota.
4. Jika muncul **pola narasi baru yang belum terwakili**, wajib buat usulan preset baru dalam **2 tempat sekaligus**:
   - Di dalam `storyboard_effects.json` pada blok root opsional **`proposedNewPresets[]`** *(lolos `effects_validator.py`!)*.
   - Di bagian akhir respons Anda kepada pengguna berupa **`NEW_PRESET_BLUEPRINT`** + perintah eksekusi lokal.

---

## 2. Aturan Keamanan Studio (`scenePresets[]` vs `proposedNewPresets[]`)
- **DILARANG** menulis `presetId` yang belum ada di katalog preset resmi ke dalam `scenePresets[]` sebelum komponen `.tsx`-nya selesai dibangun di repositori `intisari-remotion-studio`.
- Sebagai gantinya:
  1. Simpan blueprint lengkapnya di **`proposedNewPresets[]`** (`storyboard_effects.json`), dan
  2. Pada `scenePresets[]` atau `subtitlePolicy.emphasisCallouts[]`, sementara gunakan fallback aman dari 31 preset yang ada (atau biarkan `ADEGAN_XX` memakai gambar bersih hingga preset baru siap di-switch).

---

## 3. Struktur Wajib `proposedNewPresets[]` & `NEW_PRESET_BLUEPRINT`
Setiap item di `proposedNewPresets[]` wajib memiliki:
- `id`: nama `kebab-case` unik (tidak boleh sama dengan 31 preset di `OFFICIAL_PRESETS`).
- `name`: nama deskriptif (Bahasa Inggris/Indonesia profesional).
- `category`: salah satu dari 6 kategori baku (`hook` | `split-screen` | `editorial` | `data-viz` | `map-callout` | `clock-time`).
- `targetSceneId`: ID adegan target (wajib gambar/`still`, dilarang adegan `video`, serta lolos *HeroHook clearance*).
- `endSceneId?`: opsional bila melintasi 2–4 adegan.
- `narrativeReason`: kutipan kalimat narasi + alasan mengapa 31 preset yang ada belum optimal.
- `visualLayout`: deskripsi tata letak 1920×1080 ber-DNA gelap (`#030712` / `#0a0f1d`), font `Oswald` + `Inter`, ikon dari `SUPPORTED_ICON_TOKENS` / emoji Unicode.
- `animationTimeline`: pembagian animasi `150 frames` (`5 detik` preview: mis. `0–20f` masuk spring, `20–105f` progres data/SVG, `105–150f` callout/stempel akhir).
- `props`: contoh objek `props` siap pakai khusus cerita episode tersebut (tanpa teks hardcode di komponen).

---

## 4. Instruksi Hand-off ke Agent Lokal (`intisari-remotion-studio`) untuk Render Preview 5 Detik
Setiap kali Anda menyertakan `proposedNewPresets[]`, wajib lampirkan blok siap-tempel ini di Langkah 4 output agar agent lokal (Antigravity / Codex CLI) langsung membangun komponen `.tsx` dan merender preview **5 detik**:

```markdown
### Usulan Preset Baru (`NEW_PRESET_BLUEPRINT`)
- **ID & Kategori**: `<preset-id-baru>` (`<category>`)
- **Adegan Target**: `<targetSceneId>` (atau span `<targetSceneId> -> <endSceneId>`)
- **Alasan Narasi**: ...
- **Layout & Timeline (5 Detik / 150 Frames)**: ...

**Perintah untuk Agent Lokal (`intisari-remotion-studio`)**:
> Bangun preset `<preset-id-baru>` dari `proposedNewPresets[]` di `storyboard_effects.json` mengikuti skill `remotion-animation-inventor` (buat `src/components/presets/<Nama>Scene.tsx`, daftarkan ke `PRESET_REGISTRY`, `PresetPreviewItem.tsx`, `StoryboardPresetRenderer.tsx`, `docs/PRESET_CATALOG.md`, & `effects_validator.py`), lalu render preview **5 detik** menggunakan:
> ```powershell
> npm run render:presets-gallery -- --only=<preset-id-baru>
> ```
```
