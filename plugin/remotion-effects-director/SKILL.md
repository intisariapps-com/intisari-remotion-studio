---
name: remotion-effects-director
description: '[v2.0.0] Sutradara efek animasi Remotion lintas-platform (Gemini Web, Antigravity, Codex, Claude). Mengubah remotion_storyboard_lean.txt v2 atau Storyboard_*.json + whisper_transcript.json (+ opsional available_assets_index_*.txt) menjadi storyboard_effects.json tervalidasi penuh + ZIP Preset Bundle siap pasang via npm run install:preset (Langkah 0 Project styleProfile editorial-clean/fullbleed-scrim/tilted-storycard, Preset SDK v2 ../../presets/sdk, 37 preset resmi termasuk split-stat-quote, corner-glass-checklist, chapter-corner-stamp, & split-metric-bars, Visual-Aware Prompt Gate, Combinatorial 3-Axis Remix, displayMode non-blocking, injeksi overlayStyleOverrides[].text, dan 0 fallback Whisper Cue Sync).'
---

# Remotion Effects Director v2.0.0

Skill ini menyusun berkas **`storyboard_effects.json`** yang siap langsung dijalankan oleh engine lokal **`intisari-remotion-studio` (`D:\REMOTIONAPPS`)** tanpa menimpa klip video `.mp4`, tanpa duplikasi `CornerStatusHud`, dan **0 fallback** pada Whisper Cue Sync.

---

## Input dari Pengguna
Minta pengguna mengunggah/melampirkan:
1. **`remotion_storyboard_lean.txt`** *(direkomendasikan — hemat ~85% token, sudah tervalidasi fisik)* **ATAU** `Storyboard_*.json` (wajib salah satu)
2. `whisper_transcript.json` (wajib untuk *Cue Sync* akurat)
3. *(Opsional)* `available_assets_index_*.txt` (untuk verifikasi ID BGM & SFX resmi)
4. *(Opsional)* Daftar adegan video aktual (`--video-scenes ADEGAN_001,ADEGAN_002`) jika berbeda dari `VERIFIED_VIDEOS` / `media_inventory`.

### Membaca Konteks `remotion_storyboard_lean.txt` (v2) & `media_inventory` JSON
Bila pengguna melampirkan `remotion_storyboard_lean.txt` atau `Storyboard_*.json` tervalidasi:
- **`SOURCE_DIR: <path>` (di TXT) atau `media_inventory.source_dir` (di JSON)**: ambil path absolut folder episode ini secara persis untuk mengisi perintah PowerShell di Langkah 4 (**JANGAN** tulis placeholder `<path_folder_episode>` jika salah satunya tersedia!).
- **`MODE:` & `VERIFIED_VIDEOS:` / `VIDEO:<file> (<dur>s)` vs `IMAGE:<file>`**: sumber kebenaran fisik klip `.mp4` (dilarang ditimpa preset layar penuh) dan gambar still.
- **`STYLE:` & `PALETTE:`**: gaya visual global episode (ditulis 1× di header).
- **`CHARACTER_TAGS:` & tag `@Nama` di `VISUAL:`**: tag `@Nama` (misal `@Kamu`, `@Fajar`) menandakan karakter hadir di adegan; deskripsi fisik karakter sengaja dipangkas agar `VISUAL:` langsung menyorot aksi, objek, dan latar adegan.
- **`OVERLAY:"..."`**: perintah eksplisit agar Remotion **menambahkan overlay teks animasi** (`overlayStyleOverrides[]`).
- **`IN_IMAGE_TEXT:"..."` + `[PROTECT TEXT: STATIC]`**: teks sudah tercetak di dalam gambar — **dilarang** menumpuk overlay teks ganda di area atas.
- **`EDITING:`**: arahan kamera/ritme/hook dari penulis storyboard untuk menyelaraskan preset & pacing.

---

## Alur Wajib 4 Langkah (Hybrid: Python Tools + Penyutradaraan AI)

### Langkah 0 — Penetapan `styleProfile` di Awal Proyek (Anti-Copycat)
Sebelum menyusun `scenePresets[]`, tetapkan blok `styleProfile` pada `storyboard_effects.json` sesuai karakter cerita:
- `visualSignature`: `"editorial-clean"` (sains/investigasi/dokumenter serius — bingkai tegak hairline + corner brackets), `"fullbleed-scrim"` (drama/sinematik penuh layar — teks Zero-Box di atas gradien lokal), atau `"tilted-storycard"` (storytelling kasual/survival — kartu miring ±1.2deg).
- `pacingProfile`: `"cinematic-breath"` | `"balanced-explainer"` | `"high-retention-pulse"`.

### Langkah 1 — Pre-Flight Analysis (`tools/pre_flight_analyzer.py`)
Jika runtime Python tersedia, jalankan terlebih dahulu:
```bash
python tools/pre_flight_analyzer.py --storyboard <remotion_storyboard_lean.txt | Storyboard.json> --whisper <whisper_transcript.json> [--video-scenes ADEGAN_001,ADEGAN_002]
```
Skrip ini memetakan:
- Daftar `video_scenes` yang **DILARANG** ditimpa preset layar penuh.
- Daftar seluruh `OVERLAY:` dan audit gap `TEKS_GAMBAR:` yang belum tertulis di `image_prompt`.
- Kandidat *Visual Anchor* (jam, perbandingan `VS`, lonjakan angka, efek domino, kutipan refleksi, penanda fase `HARI/BULAN/TAHUN`).

### Langkah 2 — Penyusunan Draft `storyboard_effects.json`
Baca `references/preset-catalog-22.md`, `references/semantic-fit-gate.md`, `references/multi-scene-and-pacing.md`, dan `references/animation-inventor-bridge.md` (serta pelajari contoh emas di `examples/`), lalu susun draft dengan prinsip:
1. **Zero Forced Preset, Visual-Aware Prompt Gate, Duration-Scaled Density & Unified Chronological `scenePresets[]`**: tulis **seluruh preset episode (termasuk `split-dossier`, `split-quote`, `split-stat-quote`, `corner-glass-checklist`, `chapter-corner-stamp`, `split-metric-bars`) ke dalam SATU array `scenePresets[]` yang berurutan kronologis menaik** sesuai alur narasi (durasi ideal **`6–15 detik`**, jangan menahan 1 preset > 16 detik menutupi adegan lain). Wajib baca `VISUAL` / `image_prompt`, `Shot Type`, dan `@Karakter`: gunakan `displayMode: "split-left-media" | "floating-card"` pada preset data-viz/editorial agar ilustrasi kaya detail tetap terlihat utuh, dan biarkan klimaks emosional/*Close-Up* tampil layar penuh. Pilih dari **37 preset resmi** hanya bila cocok 100%; jangan timpa klip `.mp4`. Selalu sertakan `subtitlePolicy` (`mode: "emphasis-only"`, `layout: "lower-left-pill"`) dan `heroHook.durationInFrames` **`120–150`**.
2. **Multi-Scene Span (`endSceneId`) & `triggerKeyword`**: gabungkan 2–4 adegan berurutan (target `6–15s`) dalam satu gagasan dengan kata kunci aktual dari `whisper_transcript.json`.
3. **Cinematic Center Overlay & Injeksi Penekanan (`overlayStyleOverrides[]`)**: ubah catatan `OVERLAY:` menjadi 5 varian bebas kotak kaku (`center-editorial-title`, `center-time-stamp`, `center-kinetic-split`, `center-alert-impact`, `lower-third-editorial`) dengan aturan **Zero Consecutive Same Style** dan **0 duplikasi `CornerStatusHud`**. Pada episode panjang, Anda juga dapat menyuntikkan overlay penekanan mandiri di adegan non-overlay dengan mengisi field `text`, `eyebrow`, `subtitle`, dan `durationSec` pada `overlayStyleOverrides[]`.
4. **All-6 Clock Guard, Audio Video & Kontrak Ikon**: setiap preset `clock-*` wajib mengisi seluruh prop teks sesuai cerita (`hoursElapsed` pada `clock-analog-sweep` wajib angka `> 0`), seluruh field `icon` wajib memakai emoji Unicode atau token resmi di `SUPPORTED_ICON_TOKENS`, maksimal 4 bullet pada `split-dossier`, dan bila episode memiliki klip `.mp4` (`video_scenes`), sertakan `"videoAudioEnabled": true, "videoAudioVolume": 0.8` di `audioDesign` (dapat dimatikan dengan `false` atau diatur per adegan lewat `videoAudioOverrides[]`).
5. **Combinatorial Preset Synthesis & Pembuatan Animasi Baru (ZIP Preset Bundle via `Preset SDK v2`)**: bila ada momen klimaks/metafora cerita unik yang belum terwakili oleh **37 preset resmi**, gabungkan 3 Sumbu DNA (*Framing* `PresetCanvas(backdropMode="transparent"|"soft-scrim")` / `SplitTiltedStage(visualSignature=...)` × *1–2 Information Modules* `BigStat`+`Quote`/`Checklist`/`VectorDiagram` × *Atmosphere*):
   - **Mode A — ZIP Preset Bundle (Recommended saat Python sandbox aktif di Gemini Web / Claude Web):** Tulis file `.tsx` nyata memakai kontrak `references/preset-sdk-contract.md` (`import { PresetCanvas, SplitTiltedStage, SceneIcon, ... } from '../../presets/sdk'`) + `preset.meta.json`, lalu jalankan `python tools/pack_preset_bundle.py --staging ./staging --effects ./storyboard_effects.json --output ./<Episode>_remotion_bundle.zip` sehingga pengguna cukup mengunduh **1 file ZIP** dan memasangnya lewat menu `[i]` di `npm run studio` (atau `npm run install:preset -- --from "<path.zip>"`).
   - **Mode B — Blueprint Fallback (tanpa Python sandbox):** Bila runtime tidak bisa menghasilkan ZIP, simpan spesifikasi di **`proposedNewPresets[]`** dalam `storyboard_effects.json` + blok `NEW_PRESET_BLUEPRINT` sesuai `references/animation-inventor-bridge.md`.
   - **Penting:** Tetap dilarang menulis ID preset baru ke `scenePresets[]` sebelum preset tersebut terpasang lewat `npm run install:preset` (atau sertakan fallback aman hingga terpasang).

### Langkah 3 — Validasi Gatekeeper (`tools/effects_validator.py`)
Wajib lolos dengan exit code `0` sebelum menyerahkan file ke pengguna:
```bash
python tools/effects_validator.py --effects <storyboard_effects.json> --storyboard <remotion_storyboard_lean.txt | Storyboard.json> --whisper <whisper_transcript.json> [--audio-index <available_assets_index.txt>] [--video-scenes ...]
```
Jika gagal, perbaiki bagian yang ditolak (preset invalid, video override, clock prop kosong, overlay monoton berurutan, span invalid, cue fallback > 0, atau ID audio salah) lalu validasi ulang hingga exit code `0`.

### Langkah 4 — Output Final & Perintah Lokal
Keluarkan `storyboard_effects.json` sebagai berkas siap unduh/simpan ke folder episode lokal, beserta perintah standar (*Studio-First*). **Jika `SOURCE_DIR:` (di `remotion_storyboard_lean.txt`) atau `media_inventory.source_dir` (di `Storyboard_*.json`) tersedia, isi `--source` langsung dengan path absolut tersebut (siap copy-paste tanpa placeholder)**:
```powershell
npm run prepare:storyboard -- --source "<isi_dari_SOURCE_DIR_atau_media_inventory.source_dir>"
npm run start
```
*(Bila menghasilkan `<Episode>_remotion_bundle.zip` berisi preset `.tsx` baru, berikan link unduh ZIP tersebut beserta perintah: `npm run install:preset -- --from "<path_zip_downloads>"` atau cukup tekan `[i]` di `npm run studio`. Bila hanya berupa `proposedNewPresets[]`, sertakan blok **`NEW_PRESET_BLUEPRINT`** + perintah `npm run render:presets-gallery -- --only=<id-baru>`.)*
