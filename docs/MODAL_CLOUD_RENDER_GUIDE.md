# Panduan Lengkap Serverless Cloud Render Remotion di `Modal.com`

Dokumen ini adalah panduan operasional dan referensi arsitektur yang **sudah teruji berjalan (*production-proven*)** untuk merender komposisi `StoryboardMovie` di [`D:\REMOTIONAPPS`](../) menggunakan container serverless **Modal.com**.

---

## 1. Prasyarat & Keamanan Kredensial

1. **Python Global + SDK Modal**:
   - Terpasang di Python sistem (`python -m modal --version` → teruji pada `1.5.5`), serta profil autentikasi aktif di `%USERPROFILE%\.modal.toml` (mis. `faldi-intisariclipper`).
2. **Berkas `.env` Lokal *(Jangan Pernah Di-commit)***:
   - Pastikan file `.env` di root `D:\REMOTIONAPPS` berisi 3 variabel Modal (lihat format pada [`.env.example`](../.env.example)):
     ```dotenv
     MODAL_TOKEN_ID=<isi_token_id>
     MODAL_TOKEN_SECRET=<isi_token_secret>
     MODAL_PROFILE=<nama_profil_modal>
     ```
   - Keamanan berlapis:
     - [`.gitignore`](../.gitignore) mengecualikan `.env`, `.env.*` *(kecuali `.env.example`)*, `.modal/`, `__pycache__/`, `*.py[cod]`.
     - [`.dockerignore`](../.dockerignore) mengecualikan `.env*`, `node_modules/`, `out/`, `.git/`, `presets-gallery/`, dan NTFS junction Windows (`public/storyboard/`, `public/audio-library/`, `public/data/storyboard_manifest.json`) agar tidak pernah terbawa ke image Linux.
3. **Wrapper UTF-8 Windows ([`scripts/modal.ps1`](../scripts/modal.ps1))**:
   - Selalu panggil CLI Modal di PowerShell Windows melalui `scripts/modal.ps1` (yang menyetel `PYTHONUTF8=1` & `PYTHONIOENCODING=utf-8`), karena output simbol Unicode Modal dapat error pada codepage bawaan Windows (`cp1252`).

---

## 2. Arsitektur Serverless & Anatomi Berkas

### Peta Komponen
| Berkas | Peran |
| :--- | :--- |
| [`src/utils/modalPayloadPlanner.ts`](../src/utils/modalPayloadPlanner.ts) | Pure TypeScript planner: memindai `storyboard_manifest.json` secara rekursif (`storyboard/` & `audio-library/`), membagi rentang frame (`computeFrameChunks`), menyusun `ModalJobSpec`, dan mem-parse argumen CLI (`parseModalCliArgs`). |
| [`scripts/render_modal_cli.mjs`](../scripts/render_modal_cli.mjs) | Orkestrator 1 perintah lokal (`npm run render:modal`): otomatis memanggil `prepare_storyboard.mjs` bila path folder episode diberikan, lalu memanggil `--dry-run` atau `modal.ps1 run modal_render.py`. |
| [`scripts/modal_render.py`](../scripts/modal_render.py) | Aplikasi Modal (`intisari-remotion-render`) + definisi Docker image Linux + sinkronisasi selektif `modal.Volume` (`intisari-remotion-render-vol`) + eksekusi Opsi A (`render_single_remote`) atau Opsi B (`prepare_bundle_remote` → `render_chunk_remote.map` → `assemble_chunks_remote`). |
| [`scripts/modal_render_worker.mjs`](../scripts/modal_render_worker.mjs) | Runner Node.js di dalam container Linux (`--mode=plan \| bundle \| chunk \| single \| audio`) menggunakan `@remotion/bundler` dan `@remotion/renderer` dengan opsi Linux Chromium aman (`no-sandbox`, `disable-dev-shm-usage`, `enableMultiProcessOnLinux`). |
| [`scripts/modal.ps1`](../scripts/modal.ps1) | Wrapper PowerShell UTF-8 untuk `python -m modal`. |
| [`tests/modal_render_planner.test.mjs`](../tests/modal_render_planner.test.mjs) | Suite unit test TDD terisolasi (memverifikasi chunking, deduplikasi aset, CLI argumen, tanpa panggilan cloud sungguhan). |

### Diagram Alur Eksekusi (`Opsi B Distributed` & `Opsi A Single`)

```mermaid
flowchart TD
    U["User: npm run render:modal '<path_episode>'"] --> T["Gatekeeper: npm test (67 unit test TDD)"]
    T --> CLI["scripts/render_modal_cli.mjs"]
    CLI -- "Jika path folder diberikan" --> PREP["prepare_storyboard.mjs -> public/data/storyboard_manifest.json"]
    CLI -- "Tanpa path (pakai aktif)" --> PLAN
    PREP --> PLAN["modal_render.py: build job spec + cek delta file di Modal Volume"]
    PLAN -- "Upload file baru/berubah saja" --> VOL["Modal Volume: /episodes/<slug>/public/ (data/, storyboard/, audio-library/)"]
    VOL --> MODE{"Mode Render"}

    MODE -- "--mode=distributed (Default / Opsi B)" --> BND["prepare_bundle_remote (8c/16G): Webpack bundle 1x + verifikasi durationInFrames"]
    BND --> MAP["render_chunk_remote.map (12x worker 8c/16G paralel): render chunk h264 + aac 256k"]
    MAP --> ASM["assemble_chunks_remote: ffmpeg -f concat -c:v copy -c:a aac -b:a 192k +faststart"]

    MODE -- "--mode=single (Opsi A)" --> SNG["render_single_remote (16c/32G): bundle + renderMedia tunggal"]

    ASM --> DL["Download MP4 dari Modal Volume -> ./out/<EpisodeSlug>.mp4"]
    SNG --> DL
```

---

## 3. Cara Penggunaan (Semua Perintah Siap Pakai)

Seluruh perintah dijalankan dari root proyek dan otomatis melewati gerbang `npm test`:

1. **Render Full 1 Perintah Langsung dari Path Folder Episode (12 Chunk Paralel — Default)**:
   ```bash
   npm run render:modal "./examples/demo-episode"
   ```
2. **Render Episode yang Sudah Aktif (`prepare:storyboard` sudah dijalankan sebelumnya)**:
   ```bash
   npm run render:modal
   ```
3. **Dry-Run Lokal Tanpa Biaya Cloud (`0` panggilan Modal — cek jumlah berkas, MB, dan chunk)**:
   ```bash
   npm run render:modal "./examples/demo-episode" -- --dry-run
   ```
4. **Smoke Test 15 Detik Pertama (`frames 0–449`)**:
   ```bash
   npm run render:modal:smoke
   # atau sertakan path episode:
   npm run render:modal:smoke "/path/ke/folder_episode"
   ```
5. **Mode Single High-CPU (`16 cores / 32 GiB`, cocok untuk video pendek / uji cepat hemat biaya)**:
   ```bash
   npm run render:modal:single
   # atau sertakan path + rentang frame spesifik + tanpa subtitle:
   npm run render:modal "/path/ke/folder_episode" -- --mode=single --frames=0-900 --no-subtitles
   ```
6. **Opsi Tambahan Lainnya (disisipkan setelah `--`)**:
   - `--chunks=8` atau `--chunks=16`: mengatur jumlah chunk paralel pada mode `distributed` (default `12`).
   - `--force-upload`: memaksa unggah ulang seluruh berkas aset ke Modal Volume walau ukurannya sama.

---

## 4. Konfigurasi Container Linux & Pola Teknis Wajib Dipertahankan

Agar container Linux di Modal selalu berjalan mulus tanpa error browser, font, atau manifest:

1. **Paket Sistem Linux (`remotion_image` di `scripts/modal_render.py`)**:
   - Node.js **22 LTS** (`setup_22.x`): **wajib >= 22.6** karena proyek memakai `node --experimental-strip-types` untuk skrip `.ts`/`.mjs`.
   - FFmpeg + Chrome shared libraries (`libnss3`, `libdbus-1-3`, `libatk1.0-0`, `libgbm-dev`, `libxrandr2`, `libxkbcommon-dev`, `libxfixes3`, `libxcomposite1`, `libxdamage1`, `libatk-bridge2.0-0`, `libpango-1.0-0`, `libcairo2`, `libcups2`, serta deteksi dinamis `libasound2t64 || libasound2`).
   - Paket Font (`fonts-dejavu-core` + **`fonts-noto-color-emoji`**): wajib agar teks & ikon emoji Unicode pada `<SceneIcon />` tidak menjadi kotak kosong (`□`).
   - Gunakan **`npm install --no-audit --no-fund`** *(bukan `npm ci`)* di container Linux karena `package-lock.json` yang dibuat di Windows tidak menyertakan paket opsional platform Linux (`@emnapi/*`).
   - Salin [`public/data/narration_manifest.json`](../public/data/narration_manifest.json) dengan `copy=True` ke `/app/public/data/narration_manifest.json` karena [`src/Root.tsx`](../src/Root.tsx) mengimpornya secara statis saat kompilasi Webpack.
2. **Layout Volume Tanpa Symlink (`public/` vs `work/`)**:
   - **Dilarang** memakai symlink untuk `storyboard_manifest.json` atau folder `storyboard/` menuju `bundle()`: `bundle()` melewati/gagal meneruskan symlink sehingga `StoryboardMovie` jatuh ke fallback `300 frames` (404 `/public/data/storyboard_manifest.json`).
   - Letakkan seluruh berkas asli episode di `/vol/episodes/<slug>/public/` (`data/storyboard_manifest.json`, `storyboard/*`, `audio-library/*`) dan pisahkan direktori kerja ke `/vol/episodes/<slug>/work/` (`_bundle/`, `_chunks/`) agar `bundle({ publicDir })` tidak menyalin dirinya sendiri secara rekursif.
   - Selalu panggil `volume.reload()` sebelum membaca hasil container lain, dan `volume.commit()` setelah menulis ke `/vol/`.
3. **Audio+Video Paralel di Setiap Chunk (Jangan Pre-Render WAV Sekuensial)**:
   - Setiap chunk worker merender segmen `[start, end]` sekaligus audio (`h264` + `aac 256k`), lalu `assemble_chunks_remote` melakukan `ffmpeg -f concat -safe 0 -c:v copy -c:a aac -b:a 192k -movflags +faststart`.
   - Menghindari `renderMedia({ codec: 'wav' })` berdurasi penuh satu container yang berjalan sekuensial (>9 menit untuk 26.954 frame).
4. **Chromium Flags untuk Root Container**:
   - `enableMultiProcessOnLinux: true` dan `flags: { 'no-sandbox': true, 'disable-dev-shm-usage': true }`.

---

## 5. Benchmark Produksi & Pemantauan Biaya Resmi

### Data Hasil Uji Nyata Pertama (`2026-12-14`)
- **Episode**: `Mencari_Kerja_di_Indonesia_60c4` (`26.954 frames`, `1920x1080 @ 30 FPS`, durasi video `14m58.64s`).
- **Payload Upload**: `206` berkas (`91,88 MB`) — delta upload berikutnya hanya **2,2 detik** bila media tidak berubah.
- **Output Final**: [`out/Mencari_Kerja_di_Indonesia.mp4`](../out/Mencari_Kerja_di_Indonesia.mp4) (**566,62 MB**).
- **Total Waktu End-to-End**: **740,9 detik** (~12 menit 21 detik; mencakup bundle, 12 worker paralel `8c/16GiB` + 2× *preemption auto-retry* Modal, `ffmpeg concat` 15x real-time, dan download MP4 ke lokal).
- **Rincian Biaya Resmi (`modal billing` API — Workspace `faldi-intisariclipper`)**:
  - CPU: **\$0.5730** | Memory: **\$0.1938** | Network Egress: **\$0.000012** *(ditanggung allowance)*
  - **Total biaya per 1 video penuh 15 menit (Opsi B 12 chunk)**: **\$0.7668** *(~Rp 12.200)*
  - **Tagihan ke kartu (`billed_cost`)**: **\$0.00** *(terpotong kuota gratis **\$30/bulan** Modal Starter; cukup untuk ~38–39 video penuh 15 menit per bulan)*.

### Perintah Cek Billing & Pemantauan Kontainer
```powershell
# Ringkasan pemakaian & sisa kredit bulan berjalan
.\scripts\modal.ps1 billing summary --for "this month" --json

# Rincian biaya per app & resource (CPU / Memory / Egress) hari ini
.\scripts\modal.ps1 billing report --for "today" -r h --tz local --show-resources

# Cek app / container yang sedang aktif & hentikan paksa jika perlu
.\scripts\modal.ps1 app list --json
.\scripts\modal.ps1 container list --json
.\scripts\modal.ps1 app stop <app_id> --yes
```

---

## 6. Ringkasan Troubleshooting yang Pernah Teratasi

| Gejala Error | Akar Masalah | Solusi Permanen yang Terpasang |
| :--- | :--- | :--- |
| `npm ci` gagal (`Missing @emnapi/core` / `@emnapi/runtime`) | Lockfile Windows tidak memuat modul opsional biner Linux x64. | Image Docker memakai `npm install --no-audit --no-fund`. |
| `durationInFrames was evaluated to be 300` / 404 `storyboard_manifest.json` | `bundle()` tidak meneruskan symlink Windows-style/Linux di `public/`. | Gunakan `publicDir` nyata `/vol/episodes/<slug>/public` tanpa symlink + validasi `selectComposition().durationInFrames` usai bundle. |
| Container `prepare_bundle_and_audio_remote` menggantung >9 menit | `renderMedia({ codec: 'wav' })` mengeksekusi 26.954 frame secara sekuensial di 1 container. | Hapus pre-render WAV; tiap chunk merender `h264` + `aac` paralel lalu digabung `ffmpeg concat`. |
| Error `UnicodeEncodeError` di terminal Windows saat deploy/run | Codepage PowerShell Windows (`cp1252`) menolak karakter status CLI Modal. | Eksekusi selalu melalui `scripts/modal.ps1` (`PYTHONUTF8=1`). |
| `Container terminated due to preemption` di tengah `Function.map()` | Worker spot Modal diambil alih sementara saat beban cloud tinggi. | Ditangani otomatis oleh Modal (*automatic retry with same input*) tanpa intervensi manual. |
