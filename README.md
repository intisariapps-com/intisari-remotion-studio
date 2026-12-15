# Intisari Remotion Studio (`intisari-remotion-studio`)

Studio produksi video dokumenter, explainer, dan short vertikal 9:16 deterministik berbasis **React + [Remotion](https://www.remotion.dev/)**. Dilengkapi **37 Preset Animasi Sinematik**, **Hybrid Storyboard Assembler (Image + Video + Whisper Cue Sync)**, **Preset SDK + ZIP Auto-Installer**, **Render Lokal Hemat RAM (Sequential Chunk)**, serta dukungan **Serverless Modal Cloud Render**.

> 🌐 **Coba Galeri Interaktif 37 Preset langsung di browser (filter 6 kategori + hover play + 1-klik Salin JSON):** **[intisariapps-com.github.io/intisari-remotion-studio](https://intisariapps-com.github.io/intisari-remotion-studio/)**
> 👉 Atau lihat katalog Markdown di **[`docs/PRESET_CATALOG.md`](docs/PRESET_CATALOG.md)** dan folder **[`presets-gallery/`](presets-gallery/)**.

---

## ✨ Fitur Utama

1. **37 Preset Animasi Sinematik dalam 6 Kategori Baku** ([`src/presets/registry.ts`](src/presets/registry.ts)):
   - **Hook & Babak (`hook`)**: `hero-hook-title`, `chapter-title-card`, `chapter-corner-stamp`, `kinetic-center-title`
   - **Split-Screen & Dokumenter (`split-screen`)**: `split-dossier`, `split-quote`, `split-stat-quote`, `split-feed`, `split-comparison`, `split-checklist`, `split-before-after-wipe`
   - **Editorial & Berita (`editorial`)**: `newspaper-highlight`, `corner-glass-checklist`, `timeline-tracker`, `breaking-news-chyron`, `chat-message-thread`, `evidence-board-strings`
   - **Visualisasi Data (`data-viz`)**: `big-stat-counter`, `split-metric-bars`, `price-surge-card`, `survival-hud-bars`, `domino-cascade`, `funnel-drop-viz`, `payslip-deduction-card`, `milestone-ladder-climb`, `risk-gauge-needle`, `elevator-dispatch-router`, `atmospheric-curtain-opacity`, `dual-sensor-attenuation`
   - **Peta & Sorotan (`map-callout`)**: `callout-spotlight`, `map-pin-flyover`
   - **Jam & Penunjuk Waktu (`clock-time`)**: `clock-flip-card`, `clock-analog-sweep`, `clock-radial-arc`, `clock-subway-led`, `clock-rolling-digits`, `clock-cctv-rec`
2. **Hybrid Storyboard Movie Assembler (`StoryboardMovie` & `ActiveProjectPresets`)**:
   - Menggabungkan ilustrasi `.jpg/.png` (7 preset gerak kamera multi-keyframe) + klip video `.mp4` (*Video-over-Image* otomatis, kontrol audio video 2-level).
   - Sinkronisasi otomatis ke timestamp kata `whisper_transcript.json` (`triggerKeyword` fuzzy matching + Cover Offset + `Cue Sync Report`).
   - *Multi-Scene Spanning* (`endSceneId` crossfade slideshow), *Corner Status HUD*, *Selective Lower-Left Subtitles*, serta *Non-Blocking Preset Display Mode* (`fullscreen`, `split-left-media`, `floating-card`).
3. **2 Jalur Produksi Cepat (Dilengkapi AI Workflows di `.agents/workflows/`)**:
   - **Jalur Utama (16:9 / 9:16 Hybrid Storyboard)**: `/new-storyboard` → review di Remotion Studio → `/render-video`.
   - **Jalur Cepat Zero-Asset (`/new-story` v2)**: ubah 1 naskah teks menjadi episode `StoryboardMovie` 9:16/16:9 terhubung 37 preset (`npm run new:story-v2`) atau video kilat 9:16 TTS (`StoryVideo` → `/render-story`).
4. **Procedural Built-in SFX & Audio QC Pre-Flight**:
   - Dilengkapi **6 SFX prosedural bebas hak cipta** di `public/sfx-builtin/` (`whoosh`, `pop`, `tick`, `impact`, `riser`, `chime`) sehingga animasi langsung bersuara tanpa perlu folder `Audio_Library` eksternal, plus **Audio QC Analyzer** (Peak dBFS, RMS, deteksi clipping/terlalu pelan) di Pre-Flight Gate.
5. **Preset SDK (`src/presets/sdk.tsx`) & Terminal ZIP Auto-Installer**:
   - Pasang preset animasi baru dari bundel `.zip` buatan komunitas atau AI Web dengan 1 perintah (`npm run install:preset`), lengkap dengan **Import Sandbox Guard** & **Atomic Rollback** jika `tsc` atau `npm test` gagal.
5. **Render Lokal Hemat RAM & Modal Cloud Paralel**:
   - **Lokal (`npm run render:storyboard`)**: *Sequential Chunking* otomatis + *Auto-Resume* berbasis fingerprint manifest + *Concurrency Adaptif*.
   - **Cloud (`npm run render:modal`)**: Render paralel di [Modal.com](https://modal.com/) — lihat [Panduan Modal Cloud Render](docs/MODAL_CLOUD_RENDER_GUIDE.md).
6. **Plugin Sutradara AI Web (`plugin/remotion-effects-director/`)**:
   - Paket skill & validator Python untuk Gemini Web / ChatGPT / Claude agar menghasilkan `storyboard_effects.json` + bundel preset `.zip` yang valid 100%.

---

## ⚡ Quickstart 60 Detik (Langsung Jalan Tanpa Siapkan Aset!)

### Prasyarat
- **Node.js `>= 22.6.0`** (wajib untuk dukungan `--experimental-strip-types`)
- **Python `>= 3.10`** (untuk Studio Launcher, Pre-Flight Gate, & jalur TTS `/new-story`)

### 3 Langkah Menjalankan Demo Bawaan
```bash
# 1. Clone repositori
git clone https://github.com/intisariapps-com/intisari-remotion-studio.git
cd intisari-remotion-studio

# 2. Instal dependensi
npm install

# 3. Jalankan episode demo (otomatis prepare examples/demo-episode/ & buka Remotion Studio)
npm run demo
```
Buka **http://localhost:3000** lalu pilih komposisi:
- **`StoryboardMovie`** — film storyboard demo lengkap (HeroHook + 2 preset sinkron Whisper + Corner HUD + Lower-Left Pill).
- **`ActiveProjectPresets`** — reel review cepat hanya adegan ber-preset dari proyek aktif.
- **`Presets-Gallery/`** — jelajahi seluruh 37 preset dalam 6 kategori.
- **`Short-9x16/StoryVideo`** — komposisi video vertikal 9:16 untuk jalur cepat `/new-story`.

---

## 🚀 Perintah Utama

| Perintah | Fungsi |
| :--- | :--- |
| `npm run demo` | Menyiapkan `examples/demo-episode/` (lengkap dengan Built-in SFX) lalu membuka Remotion Studio. |
| `npm run new:story-v2 -- --title "Judul" --ratio 9:16` | Membangun episode *Zero-Asset* terhubung 37 preset dari naskah teks tanpa gambar eksternal. |
| `npm run build:gallery` | Membangun halaman galeri web interaktif 37 preset ke `docs/gallery/index.html`. |
| `npm run generate:sfx` | Mensintesis ulang 6 berkas SFX prosedural bebas hak cipta ke `public/sfx-builtin/`. |
| `npm run studio` | Membuka **Interactive Studio Launcher** di terminal (scan proyek, pre-flight ETA, quick edit BGM/SFX, render Lokal/Modal, install ZIP preset). |
| `npm run start` | Membuka Remotion Studio (`http://localhost:3000`). |
| `npm run prepare:storyboard -- --source "<folder>"` | Menghubungkan folder episode storyboard, membangun `storyboard_manifest.json`, dan mencetak `Cue Sync Report`. |
| `npm run render:storyboard:smoke` | Render cepat 15 detik pertama (`frames 0–449`). |
| `npm run render:storyboard:presets` | Render terpisah hanya klip preset utama. |
| `npm run render:storyboard` | Render penuh MP4 lokal (otomatis *Sequential Chunking* untuk video panjang). |
| `npm run render:modal "<folder>"` | Render paralel di Modal Cloud (lihat [docs/MODAL_CLOUD_RENDER_GUIDE.md](docs/MODAL_CLOUD_RENDER_GUIDE.md)). |
| `npm run render:story` | Render video vertikal 9:16 (`StoryVideo`) dari jalur `/new-story`. |
| `npm run install:preset -- --from "<bundle.zip>"` | Memasang preset baru dari `.zip` dengan Sandbox Guard + Atomic Rollback. |
| `npm run render:presets-gallery -- --only=<id>` | Render preview 720p MP4 + thumbnail PNG untuk preset tertentu. |
| `npm test` | Menjalankan seluruh unit test TDD. |
| `npm run build` | Menjalankan `npm test` + `npx tsc --noEmit`. |

---

## 🤖 Quick Workflows & AI Skills Bawaan (`.agents/`)

Repositori ini dirancang ramah AI Coding Agent (**Antigravity, Claude Code, Codex, Cursor, Gemini CLI**). Baca [`AGENTS.md`](AGENTS.md) untuk standar lengkapnya.

### Quick Workflows (`.agents/workflows/`)
- **`/new-story`** — Buat video vertikal 9:16 dari naskah mentah (sintesis TTS `edge-tts` + BGM + manifest + test). *(Instal `pip install -r requirements-tts.txt` bila ingin memakai `edge-tts`).*
- **`/render-story`** — Validasi manifest/audio + TDD gatekeeper + render MP4 9:16.
- **`/new-storyboard`** — Rakit `storyboard_effects.json` untuk folder episode dokumenter (terapkan *Semantic Fit Gate* + *Fresh Animation Audit*) → `prepare:storyboard` → Remotion Studio.
- **`/render-video`** — Pemandu render pintar (*Smoke 15s / Presets Only / Lokal Sequential Chunk / Modal Cloud*).
- **`/new-preset`** — Buat & daftarkan preset animasi baru sesuai `src/presets/sdk.tsx` + render preview `--only=<id>`.
- **`/install-preset`** — Pasang bundel preset `.zip` komunitas + verifikasi hasil thumbnail.
- **`/sync-docs`** — Sinkronkan `PRESET_CATALOG.md`, `ANIMATION_FIRST_SCRIPT_FORMULA.md`, dan `README.md` terhadap `PRESET_REGISTRY`.

---

## ⚙️ Konfigurasi Lingkungan Opsional (`.env`)

Salin `.env.example` menjadi `.env` jika Anda ingin menyetel folder koleksi episode sendiri atau memakai **Modal Cloud**:
```bash
cp .env.example .env
```
Variabel yang didukung:
- `REMOTION_PROJECTS_DIR` — folder kumpulan episode untuk dipindai oleh `npm run studio` (default: `./examples`).
- `REMOTION_DEFAULT_SOURCE` — folder episode default untuk `npm run prepare:storyboard` (default: `./examples/demo-episode`).
- `REMOTION_AUDIO_LIBRARY_DIR` — path opsional ke pustaka BGM/SFX lokal (`Source/` + `available_assets_index_*.txt`).
- `MODAL_TOKEN_ID` & `MODAL_TOKEN_SECRET` — kredensial opsional untuk `npm run render:modal`.

---

## 🤝 Kontribusi Preset Baru

Ingin menyumbang preset animasi baru untuk komunitas? Lihat panduan lengkap di **[CONTRIBUTING.md](CONTRIBUTING.md)** yang menjelaskan kontrak **`src/presets/sdk.tsx`**, standar responsif 16:9 & 9:16, dan TDD gatekeeper.

---

## 📄 Lisensi

- **Kode `intisari-remotion-studio` & seluruh 37 preset**: berlisensi **[MIT License](LICENSE)** (`Copyright (c) 2026 intisariapps-com`).
- **Dependensi `remotion` & `@remotion/*`**: lihat **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)** — tunduk pada **[Remotion License](https://www.remotion.dev/docs/license)** (**gratis ($0, termasuk komersial)** untuk individu, freelancer, non-profit, dan tim/perusahaan dengan total **≤ 3 orang**; perusahaan dengan **≥ 4 orang** wajib memiliki Company License resmi dari Remotion).
- **Output video `.mp4`** yang Anda render dari aset Anda sendiri 100% menjadi hak milik Anda.
