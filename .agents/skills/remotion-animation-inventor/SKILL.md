---
name: remotion-animation-inventor
description: Protokol wajib inovasi animasi berkelanjutan agar AI selalu berpikir ulang merancang animasi/preset baru yang segar di setiap episode (anti-monoton) dan langsung mendaftarkannya ke katalog resmi (`PRESET_REGISTRY`, `presets-gallery/`, dan `docs/PRESET_CATALOG.md`).
version: 1.3.0
---

# Remotion Animation Inventor Skill (Anti-Monoton & Catalog Growth)

Skill ini wajib dibaca **setiap kali menangani episode storyboard baru** (bersama `remotion-narrative-director` & `remotion-storyboard-assembler`). Tujuannya memastikan visual video **selalu berevolusi dan tidak pernah terasa seperti daur ulang template lama**.

---

## 1. Matriks Kepadatan Animasi Ideal (*Duration-Scaled Density Budget*)

Berdasarkan standar retensi *video editing* modern (YouTube Shorts vs Long-Form Explainer gaya *Vox* / *Johnny Harris*), kepadatan animasi wajib menyeimbangkan ***cognitive offloading*** (membantu otak mencerna info) dan ***breathing room*** (mencegah *visual fatigue* / *sensory exhaustion*):

| Tier Durasi Episode | Interval Preset Utama | Target Total Preset (`heroHook` + `scenePresets`) | Porsi Layar Grafis (Macro) | Kuota Inovasi Preset Baru (`proposedNewPresets`) | Batas Maksimal Celah Kosong (*Max Gap*) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Short (`<= 2` menit)** | Tiap **15 – 25 detik** | **4 – 6 preset** | 40% – 50% | **1 – 2 preset baru** | `<= 30` detik |
| **Mid (`3 – 6` menit)** | Tiap **25 – 40 detik** | **7 – 11 preset** | 35% – 45% | **1 – 3 preset baru** | `<= 45` detik |
| **Long (`7 – 15` menit)** | Tiap **35 – 55 detik** | **12 – 18 preset** | 30% – 45% | **2 – 4 preset baru** | `<= 60` detik |

### Arsitektur 3 Lapisan (*Macro – Micro – Breathing Room*)
1. **Macro Animation (35%–45% durasi):** Full-screen presets (`scenePresets[]`) pada momen *Hook*, *Data/Angka*, *Mekanisme*, *Perbandingan*, *Timeline*, dan *Climax*. Gunakan `endSceneId` (2–4 adegan, durasi 6–15 detik) agar animasi sempat dicerna, bukan berkedip cepat.
2. **Micro Animation (tiap 3–6 detik):** Evolusi visual ringan agar mata tetap aktif — *Whisper-synced bullet/node reveal* (`triggerKeyword`), `CornerStatusHud`, *selective lower-left subtitle*, dan gerak kamera halus (*Ken Burns*).
3. **Breathing Room (55%–65% durasi):** Momen emosional, transisi cerita, atau klip video `.mp4` sinematik sengaja dibiarkan bersih tanpa kotak grafis berat agar tercipta kontras ritme (*Pacing Rollercoaster*). Hindari porsi grafis `> 65%` karena memicu *visual fatigue*.
4. **Distribusi Babak (*Act Coverage*) & *Max Gap Rule*:** Preset tidak boleh menumpuk di awal saja — wajib tersebar merata di **Opening**, **Setup/Mekanisme**, **Escalation/Data**, dan **Climax/Takeaway**, tanpa celah kosong melebihi *Max Gap* tier durasi (kecuali klimaks emosional murni).

---

## 2. Aturan Wajib Sebelum Menyusun `storyboard_effects.json`

1. **Fresh Animation Audit (Audit Kebaruan Episode — Proporsional Durasi)**:
   - Tinjau naskah, **sinyal `VISUAL` / `image_prompt`**, `styleProfile` proyek, metafora visual utama, dan daftar `OVERLAY:` / `TEKS_GAMBAR:` episode baru terhadap daftar preset resmi di `src/presets/registry.ts` (**37+ preset**).
   - Tanyakan secara aktif: *"Momen kunci atau metafora apa saja di episode ini yang belum terwakili secara optimal oleh katalog preset saat ini, atau berisiko terasa monoton bila hanya memakai kotak/kartu lama?"*
   - Jangan berhenti pada 1 animasi pertama yang ditemukan: gunakan kuota inovasi sesuai tabel durasi (**1–2** untuk Short, **1–3** untuk Mid, **2–4** untuk Long) bila memang ada metafora cerita baru yang lolos *Semantic Fit Gate* (bukan dipaksakan).
2. **Combinatorial Preset Synthesis (Matriks Remix 3 Sumbu DNA — Anti-Monoton)**:
   - Jangan melihat katalog sebagai daftar kaku — rancang preset baru dengan **menggabungkan 3 Sumbu DNA** menggunakan primitif `src/presets/sdk.tsx`:
     - **Sumbu A — *Framing & Transparency* (ditentukan oleh `VISUAL` & `styleProfile.visualSignature`):** `PresetCanvas(backdropMode="transparent" | "soft-scrim")` untuk ilustrasi penuh layar, `SplitTiltedStage(visualSignature="editorial-clean" | "fullbleed-scrim" | "tilted-storycard", mediaSide="right" | "left")` untuk panggung *zero-box typography* yang adaptif per proyek, atau `displayMode: "floating-card"` untuk kartu PiP sudut.
     - **Sumbu B — *Information Modules* (gabungkan 1+1 modul bersih):** `BigStat` + `QuoteBlock` (seperti **`split-stat-quote`**), `MiniChart` + `MicroBullets`, `VectorDiagram` + `TimeStamp`, atau `AlertChyron` + `LiveBadge`.
     - **Sumbu C — *Atmosphere* (selaras `PALETTE` & `LOC_*`):** partikel (`snow`, `dust`, `embers`, `none`), tekstur garis diagonal halus, dan warna aksen.
   - **Aturan *Visual-First Transparency*:** Preset baru **DILARANG** menutupi/menggelapkan ilustrasi adegan secara paksa bila `VISUAL` mengandung objek/karakter penting — pilih `backdropMode="transparent"` / `"soft-scrim"` atau `SplitTiltedStage`!
3. **Aturan Anti-Monoton (*Zero Consecutive Same Style*)**:
   - **Dilarang keras** menggunakan varian overlay atau preset yang identik pada dua momen berdekatan di dalam satu episode.
   - **Dilarang keras** menampilkan teks ganda di satu frame (misal `CornerStatusHud` pojok kanan-atas dan pill `top-center` berbunyi sama) — gunakan tipe `center-*` dengan *auto-hide* `CornerStatusHud` atau ubah salah satunya menjadi pelengkap naratif.
   - Hindari kotak gelap generik bila tipografi judul tengah sinematik (`center-editorial-title`, `center-time-stamp`, `center-kinetic-split`, `center-alert-impact`) tanpa kotak jauh lebih bersih.

---

## 3. Protokol Penciptaan Preset Baru & Registrasi Katalog (5 Titik Wajib)

Setiap kali merancang animasi/preset baru, AI **WAJIB** menjadikannya aset katalog *reusable* (**0% hardcode teks episode**):

1. **Komponen Modular (`< 1.000` baris)**:
   - Buat komponen React/Remotion di `src/components/presets/<NamaPreset>Scene.tsx` memakai `spring()`, `interpolate()`, SVG `evolvePath`, atau layout tipografi editorial yang **100% dikontrol via `props`**.
2. **Daftarkan ke Registry (`src/presets/registry.ts`)**:
   - Tambahkan ID kebab-case ke union `PresetId` dan entri metadata lengkap (`name`, `category`, `description`, `bestFor`, `durationInFrames`, `thumbnailFrame`, `previewVideo`, `thumbnail`, `componentPath`) ke `PRESET_REGISTRY` dalam salah satu dari 6 kategori baku (`hook`, `split-screen`, `editorial`, `data-viz`, `map-callout`, `clock-time`).
3. **Sambungkan ke Studio & Storyboard Dispatcher**:
   - Tambahkan sampel portabel (memakai aset `public/samples/`) di `src/compositions/PresetPreviewItem.tsx` agar otomatis muncul di `<Folder>` Remotion Studio (`src/Root.tsx`).
   - Sambungkan `case '<preset-id>':` di `src/components/storyboard/StoryboardPresetRenderer.tsx`.
4. **TDD & Katalog Publik**:
   - Perbarui `tests/preset_registry.test.mjs` dan tambahkan test unit bila ada logika kalkulasi baru.
   - Tambahkan baris dokumentasi, thumbnail, tautan MP4, dan contoh JSON ke `docs/PRESET_CATALOG.md`.
5. **Render Parsial Galeri (`--only`)**:
   - Setelah `npx tsc --noEmit` (`0 error`) dan `npm test` (100% lulus), jalankan:
     ```bash
     npm run render:presets-gallery -- --only=<preset-id-baru>
     ```
     untuk menghasilkan `<category>/<preset-id-baru>.mp4`, `<category>/<preset-id-baru>.png`, serta memperbarui `presets-gallery/manifest.json` tanpa merender ulang preset lama.

---

## 4. Checklist Verifikasi Sebelum Selesai
1. [ ] Apakah total preset (`heroHook` + `scenePresets`), porsi layar grafis (30–50%), dan celah kosong (*Max Gap*) sudah sesuai **Matriks Kepadatan Durasi** (Short / Mid / Long) tanpa memicu *visual fatigue*?
2. [ ] Apakah seluruh episode baru punya variasi gaya overlay & preset tanpa pengulangan gaya berdekatan (*Zero Consecutive Same Style*) dan tersebar merata lintas babak (*Act Coverage*)?
3. [ ] Apakah 0 duplikasi teks antara overlay layar dan `CornerStatusHud`?
4. [ ] Apakah setiap preset baru 100% bebas hardcode teks episode, lolos `npm test`, dan sudah dirender via `npm run render:presets-gallery -- --only=<id>` ke `presets-gallery/` + `docs/PRESET_CATALOG.md`?
