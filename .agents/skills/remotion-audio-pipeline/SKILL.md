---
name: remotion-audio-pipeline
description: Standar teknis dan troubleshooting pipeline audio Remotion 9:16: sintesis TTS edge-tts, pembuatan BGM ambient Python, sinkronisasi manifest timestamp kata, auto-ducking volume per frame, dan validasi durasi deterministik.
version: 1.0.0
---

# Remotion Audio Pipeline Skill

Skill ini menjadi panduan teknis saat membuat, memodifikasi, atau mendebug alur audio pada proyek `REMOTIONAPPS` (Voiceover TTS, BGM, *auto-ducking*, dan sinkronisasi frame).

---

## 1. Komponen Utama Pipeline Audio

| Komponen | Lokasi Berkas | Tanggung Jawab |
| :--- | :--- | :--- |
| Generator TTS & Manifest | `scripts/generate_audio.py` | Menyintesis suara `edge-tts` (`id-ID-ArdiNeural`) ke `public/audio/voiceover.mp3` dan membangun `public/data/narration_manifest.json`. |
| Generator BGM Ambient | `scripts/generate_bgm.py` | Menghasilkan musik latar ambient D minor 9 (16-bit Stereo, 44.1 kHz) ke `public/audio/bgm_ambient.wav`. |
| Logika Auto-Ducking | `src/utils/audioDucking.ts` | Menghitung volume BGM per frame (`0.12` saat vokal aktif ±4 frame margin, `0.32` saat jeda). |
| Multi-Track Audio Mixer | `src/compositions/AudioMixer.tsx` | Memutar `<Audio />` voiceover (`volume={1.0}`) dan BGM (`loop`, volume dinamis dari `calculateBgmVolume`). |
| Pengujian Sinkronisasi | `tests/story_audio_sync.test.mjs` | Memvalidasi logika ducking dan integritas timestamp audio sebelum render. |

---

## 2. Aturan Sinkronisasi Frame Deterministik

1. **Satuan Waktu `edge-tts`**:
   - Event `SentenceBoundary` memberikan `offset` dan `duration` dalam satuan **100 nanodetik** (`1 detik = 10_000_000` unit).
   - Konversi wajib: `offset_sec = chunk["offset"] / 10_000_000.0`.
2. **Pemecahan Kata & Konversi Frame**:
   - Standar FPS proyek: **30 FPS**.
   - Setiap kata wajib memiliki `start`, `end` (detik), `startFrame = int(start * 30)`, dan `endFrame = int(end * 30)`.
3. **Padding Akhir Video**:
   - Tambahkan padding jeda sekitar **1,2 detik** setelah kalimat terakhir (`total_duration_with_padding = round(total_duration + 1.2, 2)`) agar video tidak terpotong mendadak saat vokal selesai.
   - `totalFrames` di `narration_manifest.json` dibaca langsung oleh `src/Root.tsx` sebagai `durationInFrames` komposisi `StoryVideo`.

---

## 3. Checklist Pencegahan Error Umum (Troubleshooting)

1. **Ketidakcocokan Ekstensi BGM (`.mp3` vs `.wav`)**:
   - Perhatikan bahwa `scripts/generate_bgm.py` menghasilkan `public/audio/bgm_ambient.wav`, sedangkan default `scripts/generate_audio.py` menulis `"bgmFile": "audio/bgm_ambient.mp3"`.
   - **Wajib pastikan** berkas fisik yang direferensikan oleh `manifest.bgmFile` benar-benar ada di dalam folder `public/`. Gunakan salah satu:
     - Konversi `bgm_ambient.wav` ke `bgm_ambient.mp3` menggunakan FFmpeg, **atau**
     - Samakan nilai `"bgmFile"` di `scripts/generate_audio.py` menjadi `"audio/bgm_ambient.wav"`.
2. **Path `staticFile()` di Remotion**:
   - Nilai `voiceoverFile` dan `bgmFile` pada manifest harus relatif terhadap direktori `public/` (contoh: `"audio/voiceover.mp3"`, **bukan** `"public/audio/voiceover.mp3"`).
3. **Standar Auto-Ducking**:
   - Gunakan margin **±4 frame** di sekitar `startFrame` dan `endFrame` setiap kata agar transisi volume BGM tidak terasa patah di antara kata yang rapat.
   - Volume vokal aktif: `0.12`; volume jeda: `0.32`.
4. **Codec Output Rendering**:
   - `scripts/render_story.mjs` menggunakan `codec: 'h264'`, `audioCodec: 'aac'`, `audioBitrate: '192k'`, `pixelFormat: 'yuv420p'`. Jangan menurunkan bitrate audio di bawah `192k` untuk menjaga kejernihan narasi dan sub-bass BGM.

---

## 4. Panduan SFX Transisi & Audio Reaktif

1. **Sound Effects (SFX) Terukur**:
   - Simpan aset SFX di `public/audio/sfx/` (misalnya `whoosh.mp3`, `pop.mp3`, `thunder.mp3`) dan muat menggunakan `staticFile('audio/sfx/...')` di dalam `<Sequence from={triggerFrame} durationInFrames={...}>`.
   - Jaga volume SFX pada rentang **`0.25` – `0.45`** agar mempertegas transisi babak atau kemunculan elemen tanpa menenggelamkan voiceover (`volume={1.0}`).
2. **Visualisasi Audio Reaktif (Opsional)**:
   - Jika komposisi membutuhkan animasi reaktif terhadap *beat* atau amplitudo suara (waveform, pulse glow, equalizer), gunakan `useAudioData()` dan `visualizeAudio()` dari `@remotion/media-utils` agar kalkulasi tetap 100% deterministik per frame saat headless render.

---

## 5. Urutan Eksekusi & Verifikasi

```powershell
# 1. Generate voiceover & manifest
python scripts/generate_audio.py

# 2. Generate BGM (jika belum ada)
python scripts/generate_bgm.py

# 3. Verifikasi unit test sinkronisasi audio (TDD gatekeeper)
npm test
```
