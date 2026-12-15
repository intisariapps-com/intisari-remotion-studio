---
name: remotion-storyboard-assembler
description: Standar perakitan video MP4 hybrid (gabungan gambar .jpg dan klip video .mp4) dari folder Storyboard JSON + audio voiceover + Whisper transcript di Remotion dengan aturan prioritas video-over-image, verifikasi durasi fisik MP4, dan sinkronisasi cover offset.
version: 1.0.0
---

# Remotion Storyboard Assembler Skill

Skill ini adalah pedoman wajib ketika merakit proyek storyboard eksternal (seperti keluaran `intisariShortMovie`: `Storyboard_*.json`, `ADEGAN_*.jpg`, `ADEGAN_*.mp4`, audio `.wav`/`.mp3`, dan `whisper_transcript.json`) menjadi video MP4 utuh menggunakan Remotion.

---

## 1. Aturan Prioritas Media Mutlak (Video-over-Image)

1. **Video Selalu Menang atas Gambar**:
   - Jika pada satu adegan terdapat berkas gambar (`.jpg`/`.png`/`.webp`) **dan** berkas video (`.mp4`/`.webm`), resolver WAJIB memilih **VIDEO SAJA (`mediaType: 'video'`)** dan mengabaikan gambarnya.
2. **Penanganan Perbedaan Padding Digit Nama Berkas**:
   - Perhatikan bahwa `ADEGAN_01.jpg` (2 digit) sering berpasangan dengan `ADEGAN_001.mp4` (3 digit).
   - Urutan pengecekan resolver:
     1. `scene.video_file` jika ada di disk.
     2. `scene.asset_file` jika berekstensi `.mp4`/`.webm` dan ada di disk.
     3. Scan pola nomor adegan (`ADEGAN_<pad2>.mp4`, `ADEGAN_<pad3>.mp4`, `<scene.id>.mp4`) di folder sumber.
     4. Jika tidak ada video sama sekali → pilih gambar (`scene.image` / `scene.asset_file`) dengan `mediaType: 'image'`.
3. **Audio Video Klip Wajib Muted**:
   - Semua `<OffthreadVideo />` wajib diberi prop `muted` agar suara bawaan klip AI tidak bertabrakan dengan trek audio voiceover utama.

---

## 2. Verifikasi Durasi Fisik Media (Jangan Percaya JSON Mentah)

> [!IMPORTANT]
> Field `video_duration` di JSON storyboard sering tidak akurat (misalnya tertulis `5` detik padahal file `.mp4` fisiknya `10.006` detik).

1. **Wajib Baca Header Fisik `.mp4`**:
   - Gunakan parser header `mvhd` atom (di `scripts/prepare_storyboard.mjs`) atau `ffprobe` untuk membaca durasi fisik aktual setiap berkas `.mp4`.
   - Aturan `playbackRate`:
     - Jika `actualVideoDuration >= sceneDuration` → gunakan **`playbackRate = 1.0`** (kecepatan normal 100%, terpotong rapi oleh batas `<Sequence>`).
     - Jika `actualVideoDuration < sceneDuration` → gunakan *safety fallback* `playbackRate = Math.max(0.5, actualVideoDuration / sceneDuration)` agar video mengalir mulus hingga akhir adegan tanpa membeku/blank.
2. **Multi-Keyframe Camera Motion Engine untuk Adegan Gambar (`mediaType: 'image'`)**:
   - Gunakan `<Img src={staticFile(...)} />` (bukan `<img>` HTML biasa) agar Remotion menunggu gambar selesai dimuat sebelum merender frame.
   - Hitung gerak kamera melalui `src/utils/cameraMotionEngine.ts` yang menyediakan **7 preset kamera sinematik**: `dramatic-zoom-in`, `reveal-zoom-out`, `pan-right`, `pan-left`, `tilt-up`, `handheld-drift`, dan `impact-punch` (multi-keyframe 3 titik + *brightness flash* halus).
   - `selectCameraMotionPreset()` mendeteksi kata kunci emosi dari `narrative`/`editing_notes` (aksi → `impact-punch`, tegang/gelap → `handheld-drift`, vertikal/air naik → `tilt-up`) dan mencegah pengulangan preset identik berturut-turut.
   - Mendukung *override* manual melalui field opsional `keyframes: [{ at, scale, x, y, rotate }]` (`at` bernilai `0..1`) pada JSON adegan.
   - **Aturan Overscan Safety**: Preset dengan translasi/rotasi wajib mempertahankan `scale >= 1.15` agar tepi kanvas tidak pernah bocor hitam.

---

## 3. Sinkronisasi Audio & Cover Offset (Anti-Drift)

1. **Deteksi Cover Offset**:
   - Jika adegan pertama (`scenes[0]`) adalah cover (`is_cover === true` atau `id === 'COVER'`) yang menempati `0.0s .. coverEnd`, sementara audio `.wav` & `whisper_transcript.json` dimulai pada `0.0s` (awal narasi `ADEGAN_001`):
   - WAJIB geser `<Audio />` voiceover dengan `<Sequence from={coverOffsetFrames}>` dan geser seluruh timestamp kata `whisper_transcript.json` sebesar `+coverOffsetSeconds` (`+coverOffsetFrames`).
   - Verifikasi: `lastScene.end ≈ actualAudioDuration + coverOffsetSeconds`.
2. **Zero Gap & Zero Overlap**:
   - Hitung `startFrame = Math.round(scene.start * fps)` dan `endFrame = Math.round(scene.end * fps)`, lalu pastikan `durationInFrames = Math.max(1, endFrame - startFrame)` agar tidak pernah terjadi frame hitam di antara adegan.

---

## 4. Filter `text_overlay` & Subtitle

1. **Pisahkan `OVERLAY:` dan `TEKS_GAMBAR:`**:
   - Hanya string dengan prefix `OVERLAY:` (misal `OVERLAY: 23:40 (tengah atas, 2.0s)`) yang diparsing dan ditampilkan oleh `<StoryboardOverlayText />`.
   - Prefix `TEKS_GAMBAR:` **wajib diabaikan** karena itu hanya catatan teks yang sudah tergambar di dalam ilustrasi AI.
2. **Subtitle Default ON**:
   - Komponen `<StoryboardSubtitle />` membaca `words[]` hasil offset dari `whisper_transcript.json` dan aktif secara default (`showSubtitles: true`) dengan gaya kontras tinggi pada zona aman bawah 16:9.

---

## 5. Preset Reusable: Hero Hook Title & Split-Screen Dossier Card

Setiap kali pengguna melampirkan **folder storyboard baru**, AI WAJIB menawarkan preset animasi reusable berikut yang disimpan di `storyboard_effects.json` (di dalam folder sumber atau `public/data/storyboard_effects.json`, **0% hardcode teks cerita di kode React**):

1. **Opsi Judul Pembuka (`heroHook`)**:
   - Baca `title`, `palette_lock`, dan 3 adegan pertama dari `Storyboard_*.json`, lalu tawarkan **3–5 opsi teks Hero Hook** beserta pilihan preset gaya (`cinematic-3tier`, `minimal-badge`, `none`) dan warna aksen.
   - Saat `heroHook` aktif (`style !== 'none'`), `OVERLAY:` kotak lama pada `COVER` otomatis dinonaktifkan agar tidak bertumpuk.
2. **Standar Wajib Konfigurasi `storyboard_effects.json` (Zero-Hardcode)**:
   - **Wajib baca `.agents/skills/remotion-narrative-director/SKILL.md`** terlebih dahulu sebelum memilih preset (*Zero Forced Preset Rule* & *Semantic Fit Gate*).
   - **Multi-Scene Span (`endSceneId`) & In-Frame Slideshow**: Apabila 1 gagasan narasi tersebar di 2–4 adegan berurutan, WAJIB cantumkan `endSceneId` agar animasi tidak terpotong di tengah kalimat dan gambar adegan berikutnya masuk otomatis sebagai *crossfade slideshow* di dalam bingkai.
   - **Whisper Narrative Cue Sync (`triggerKeyword`)**: WAJIB cantumkan `triggerKeyword` pada setiap bullet (`dossierCards`), card (`split-feed`), dan node (`timeline-tracker`), lalu verifikasi `Cue Sync Report` saat `prepare:storyboard` menunjukkan **0 fallback**.
   - **Persistent Corner HUD (`cornerHud`)**: Default `style: "day-progress"` di pojok kanan-atas (`rightLabel` + glowing dot + `subLabel` lokasi), otomatis sembunyi di `COVER` & saat preset layar penuh tampil.
   - **Selective Emphasis Subtitles (`subtitlePolicy`)**: Default `mode: "emphasis-only"`, `layout: "lower-left-pill"` (kotak gelap pojok kiri-bawah berstrip aksen vertikal kiri + ikon + 1 kalimat tegas; otomatis mematikan `OVERLAY` bawaan JSON yang duplikat).
   - **Dispatcher Generik `scenePresets[]`**: Pasang preset bergantian (`split-feed`, `newspaper-highlight`, `clock-flip-card`, `clock-radial-arc`, `breaking-news-chyron`, `price-surge-card`, `chapter-title-card`, `split-comparison`, `timeline-tracker`, dll.) hanya pada adegan `image` yang lulus *Semantic Fit Gate* (jangan menimpa video `.mp4` dan pastikan seluruh prop jam/teks 100% sesuai narasi).
3. **Fallback Aman**:
   - Jika folder storyboard baru tidak memiliki `storyboard_effects.json`, `scripts/prepare_storyboard.mjs` tetap berjalan normal tanpa error.
4. **Desain Audio Zero-Copy (`audioDesign` + `available_assets_index_*.txt`)**:
   - Hubungkan folder `Audio_Library/Source` ke `public/audio-library` via Windows Directory Junction (di-gitignore).
   - Gunakan ID resmi dari `available_assets_index_*.txt` di blok `audioDesign` pada `storyboard_effects.json` (`bgmId`, `presetAutoSfx: true`, dan `sfxCues[]` per `sceneId`).
   - Parser otomatis menerapkan kompensasi puncak bunyi (`-Math.round(syncSec * fps)`) untuk SFX transisi (`whoosh`/`riser`) dan mengaktifkan BGM Auto-Ducking terhadap transkrip Whisper.

---

## 6. Arsitektur Pemisahan Engine vs Episode & Alur Kerja Folder Baru

1. **Pemisahan Bersih (Engine Publik vs Data Episode Pribadi)**:
   - **Engine (`REMOTIONAPPS/src/`, `scripts/`, `presets-gallery/`)**: 100% reusable & bebas hardcode teks cerita. Preset visual baru ditambahkan di sini agar otomatis tersedia untuk semua episode berikutnya.
   - **Data & Konfigurasi Episode (`<folder_episode>/storyboard_effects.json`)**: Simpan pilihan `heroHook`, `dossierCards[]`, dan `audioDesign` langsung di dalam folder storyboard episode tersebut (**1 Folder = 1 Episode Utuh**) agar puluhan episode tidak saling menimpa.
   - **Slot Kerja Aktif (`public/storyboard`, `public/audio-library`, `public/data/storyboard_manifest.json`)**: Hanyalah *junction zero-copy* & manifest aktif (dikecualikan di `.gitignore`).
   - **Penamaan Output Anti-Timpa**: `scripts/render_storyboard.mjs` otomatis menamai hasil MP4 mengikuti slug judul episode (`out/<Episode_Slug>.mp4` / `out/<Episode_Slug>_smoke_15s.mp4`).

2. **Alur Standar Saat Pengguna Melampirkan Folder Baru**:
   - **Langkah 1**: Audit folder sumber (cek `.jpg` vs `.mp4`, durasi fisik header MP4/WAV, Cover Offset).
   - **Langkah 2**: Tawarkan **3–5 opsi Hero Hook**, kandidat adegan untuk **15 Preset** (Dossier, Feed, Clock, Timeline, dll.), dan rekomendasi **BGM + SFX** dari `available_assets_index_*.txt`.
   - **Langkah 3 (STUDIO-FIRST — TANPA AUTO-RENDER)**: Simpan pilihan pengguna ke `<folder_baru>/storyboard_effects.json`, siapkan manifest, validasi TDD, lalu **langsung arahkan/buka Remotion Studio di browser** agar pengguna dapat memeriksa & menyesuaikan seluruh animasi secara *real-time* (JANGAN langsung merender MP4 sebelum pengguna meminta):
     ```powershell
     # 1. Pindahkan junction aktif & bangun manifest episode baru
     npm run prepare:storyboard -- --source "C:\path\ke\folder_episode_baru"

     # 2. Jalankan gatekeeper unit test (TDD)
     npm test

     # 3. STANDAR UTAMA: Buka Remotion Studio di browser (http://localhost:3000) untuk preview & penyesuaian instan
     npm run start
     ```
   - **PENGECUALIAN — Saat Menambahkan Preset Animasi Baru atau Meng-update Preset Lama**:
     - Wajib langsung merender **hanya preset baru / yang diperbarui saja** (jangan render ulang preset lain yang tidak berubah), lalu lampirkan preview visual PNG-nya ke pengguna:
       ```powershell
       npm run render:presets-gallery -- --only=<preset-id-baru>,<preset-id-update>
       ```
   - **Langkah 4 (HANYA ATAS PERMINTAAN PENGGUNA setelah review di Studio selesai)**:
     ```powershell
     # Opsi A: Render klip ber-animasi/UI saja (terpisah per adegan di out/animated/<Episode_Slug>/)
     npm run render:storyboard:animated
     # Opsional: hanya Preset utama (Hero Hook + Dossier + Quote) atau adegan spesifik
     npm run render:storyboard:presets
     npm run render:storyboard:animated -- --scenes=ADEGAN_009,ADEGAN_036

     # Opsi B: Render penuh ke MP4 (out/<Episode_Slug>.mp4)
     npm run render:storyboard
     ```
