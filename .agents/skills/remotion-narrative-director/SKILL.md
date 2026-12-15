---
name: remotion-narrative-director
description: Standar penyutradaraan naratif untuk memilih preset animasi Remotion agar 100% selaras dengan makna narasi, visual adegan, dan ritme storytelling (Zero Forced Preset & Semantic Fit Gate — mencegah pemasangan preset yang random atau dipaksakan).
version: 1.2.0
---

# Remotion Narrative Director Skill (Semantic Fit Gate)

Skill ini wajib dibaca **sebelum menyusun `storyboard_effects.json`** untuk episode baru mana pun. Tujuannya adalah memastikan setiap animasi terasa organik, sinematik, dan mendukung cerita — **bukan** sekadar menempel preset secara random.

---

## 0. Langkah 0 Wajib di Awal Proyek: *Project Style Profile Lock* (`styleProfile`)

Sebelum memilih 1 pun preset untuk episode baru, AI **WAJIB** menetapkan (atau menanyakan bila preferensi belum disebut) blok `styleProfile` di `storyboard_effects.json` agar identitas visual **Intisari** konsisten satu episode penuh dan tidak meniru mentah gaya channel lain:
- **`visualSignature`** *(identitas bingkai & panggung split)*:
  - `editorial-clean` — Bingkai tegak `0deg` hairline + *corner brackets* (ideal untuk sains, investigasi, dokumenter serius).
  - `fullbleed-scrim` — Ilustrasi 100% penuh layar + gradien lokal asimetris untuk teks *Zero-Box* (ideal untuk drama, emosi, sinematik alam).
  - `tilted-storycard` — Kartu miring `±1.2deg` berbingkai putih + partikel (ideal untuk storytelling kasual/survival/finansial populer).
- **`pacingProfile`** *(ritme jeda)*: `cinematic-breath` (`35–60s`), `balanced-explainer` (`20–35s`), atau `high-retention-pulse` (`10–20s`).

---

## 1. Aturan Emas: *Zero Forced Preset*

1. **Lebih Baik Ilustrasi Murni daripada Preset yang Dipaksakan**:
   - Jangan pernah memasang preset hanya demi memenuhi kuota jumlah animasi.
   - Jika sebuah adegan memiliki ilustrasi aksi/emosi yang kuat dan tidak ada preset yang cocok 100% dengan struktur kalimat narasinya, **biarkan tampil penuh** dengan gerak kamera sinematik (`cameraMotionEngine.ts`) + **Corner HUD** pojok kanan-atas + (opsional) **`lower-left-pill`** di pojok kiri-bawah.
2. **Jangan Menimpa Klip Video (`.mp4`)**:
   - Seluruh adegan bertipe `video` wajib tampil utuh tanpa preset penutup.
3. **Wajib Bukti Narasi Sebelum Memasang Preset**:
   - Sebelum menulis `storyboard_effects.json`, AI wajib mencocokkan kutipan kalimat narasi aktual + `whisper_transcript.json` dengan Matriks *Semantic Fit Gate* di bawah ini.

---

## 2. Matriks *Semantic Fit Gate* & *Anti-Patterns*

| Preset | Kapan **WAJIB / COCOK** Dipakai | **ANTI-PATTERN (DILARANG!)** |
| :--- | :--- | :--- |
| **`split-quote`** | **HANYA** untuk kalimat refleksi mendalam, prinsip hidup, monolog batin, atau kutipan filosofis (*"Berhenti berharap pada siapa pun yang tidak tinggal di gangmu sendiri."*). | **DILARANG** untuk narasi aksi deskriptif fisik (*"Delapan penghuni kos membuka pintu kamar dan menyapa di teras..."*). |
| **`split-stat-quote`** | **Angka/fakta kunci tajam + kutipan/alasan tokoh** dalam 1 adegan (`-2 KG` + *"Untuk uang transport."*). Ilustrasi dominan (~57%) miring ±1.2deg + Zero-Box teks. | Jangan dipakai bila tidak ada angka/fakta sorotan yang berpasangan dengan kutipan/alasan. |
| **`split-dossier`** | Daftar **3 fakta konkret** / profil tokoh / inventaris stok barang yang disebut berurutan. Wajib pakai `endSceneId` jika tersebar di 2–4 adegan + `triggerKeyword` per bullet. | Jangan dipakai jika narasi hanya menyebut 1 fakta tunggal tanpa daftar poin. |
| **`split-feed`** | Narasi eksplisit menyebut menggulir layar HP / medsos / 3 info sehari-hari + 1 berita kecil yang dilewati (*scroll-dismiss*). Wajib `endSceneId` + `triggerKeyword`. | Jangan dipakai untuk narasi berita tunggal tanpa konteks scrolling/daftar feed. |
| **`newspaper-highlight`** | Kutipan laporan resmi, berita media, hasil riset, atau pengumuman dengan **1 klausa kunci tajam** yang layak distabilo. | Jangan dipakai untuk dialog karakter biasa. |
| **`breaking-news-chyron`** | Siaran radio darurat, breaking news TV, atau pernyataan resmi otoritas (BMKG/energi/pemerintah). | Jangan dipakai untuk percakapan antar warga. |
| **`price-surge-card`** | Narasi eksplisit menyebut **angka awal → angka akhir melonjak drastis** (`Rp6.000 → Rp25.000`, suhu ekstrem, inflasi). | Jangan dipakai jika hanya menyebut satu angka tanpa pembanding sebelum→sesudah. |
| **`survival-hud-bars`** | **HANYA** saat narasi secara eksplisit merangkum **3–4 metrik stok sekaligus** (Air + Baterai + Uang + Makanan) dalam 1 blok rekap umum. | **DILARANG** menutupi adegan inventaris barang konkret (beras/telur/lilin) yang ilustrasinya kaya detail — gunakan `split-dossier`! |
| **`clock-flip-card` / `clock-radial-arc`** | Narasi eksplisit menyebut pergantian jam (`14:15 → 18:15`), hitungan jam berlalu, atau sisa baterai/daya (`18%`). Wajib verifikasi 100% teks prop sesuai narasi (0 teks sampel default). | **DILARANG** membiarkan prop default sampel (*`DAY 01 // LAMPU DARURAT`*, *`23:59`*) bocor ke episode nyata! |
| **`split-comparison`** | Dilema eksplisit 2 pilihan (`Jika pilih A = hasil X` vs `Jika pilih B = hasil Y`) atau sebelum vs sesudah. | Jangan dipakai untuk narasi linear satu arah. |
| **`timeline-tracker`** | Rekap kronologi berurutan (`Hari 1 → Hari 7 → Hari 15 → Hari 30`). Wajib `endSceneId` jika tersebar lintas adegan + `triggerKeyword` per node. | Jangan dipakai jika hanya membahas 1 hari tunggal. |
| **`chapter-title-card`** | Transisi babak besar / lompatan waktu signifikan (`BABAK III · HARI KE-10`) setelah klimaks kecil. | Jangan dipasang terlalu sering (maksimal 1–2× per video 8–12 menit). |
| **`chapter-corner-stamp`** | Penanda hari/lokasi ringan bebas kotak di sudut kiri-atas di atas ilustrasi 100% penuh (`HARI KE-16 · SUMUR TUA`). | Jangan ditumpuk jika adegan sudah memiliki overlay `top-left` atau `corner-glass-checklist`. |
| **`corner-glass-checklist`** | Daftar belanja, langkah taktis `1-2-3`, atau poin coret merah (*strikethrough*) di pojok atas tanpa menutup ilustrasi utama. | Jangan melebihi 5 item; selalu sertakan `triggerKeyword` per item. |
| **`split-metric-bars`** | Perbandingan 2–4 batang proporsional (efisiensi, durasi, kapasitas) adaptif `styleProfile` (`editorial-clean`/`fullbleed-scrim`/`tilted-storycard`). | Jangan mengarang angka `%` fiktif jika naskah tidak menyiratkan perbandingan relatif yang jelas. |
| **`lower-left-pill`** (`emphasisCallouts`) | **Pilihan utama** untuk momen aksi kunci, aturan singkat (`Aturan #1: ...`), atau fakta penting 1 baris **tanpa menutupi ilustrasi**. | Jangan menumpuk di adegan yang sudah memakai preset split-screen/layar penuh. |

---

## 3. Visual-Aware Prompt Gate (*Wajib Baca `VISUAL` / `image_prompt`*)

Selain `NARASI`, AI **WAJIB** membaca `VISUAL` / `image_prompt`, `Shot Type`, dan `@Karakter` sebelum memilih preset, `displayMode`, atau `backdropMode`:

| Sinyal di `VISUAL` / `image_prompt` | Mode Tampilan Wajib | Aturan Penyutradaraan |
| :--- | :--- | :--- |
| **`Close-Up` / Emosi Karakter / Klimaks Alam** (`@Ratna`, `@Arman`, *"smiling"*, *"dawn light"*) | **`transparent`** (`overlay` *zero-box* / `lower-left-pill`) | **DILARANG** menutup wajah/cahaya dengan preset opaque. Biarkan ilustrasi 100% terang & utuh. |
| **Lokasi Kaya Detail (`Wide Shot`, Posko, Lab, Jalan) + Fakta/Kutipan** | **`SplitTiltedStage`** (`split-stat-quote` / `split-quote`) atau **`displayMode: "split-left-media"`** | Ilustrasi tampil dominan (~50–57%) di satu sisi, teks/grafik di sisi seberang tanpa kotak berat. |
| **`Unoccupied scene` / Monitor / Grafik dengan *negative space*** | **`backdropMode: "transparent"`** / **`"soft-scrim"`** atau **`displayMode: "floating-card"`** | Grafik/callout/PiP melayang di sudut aman tanpa mematikan ilustrasi latar. |

---

## 4. Checklist Verifikasi Wajib Sebelum Selesai
1. [ ] Setiap preset yang dipasang punya alasan semantik kuat dari kalimat narasi aktual (tidak ada preset random/dipaksakan) dan durasi ketat (**maksimal ~6–15 detik**, tidak menutupi adegan lain terlalu lama).
2. [ ] Seluruh preset yang dipilih sudah lolos **Visual-Aware Prompt Gate** (gunakan `displayMode: "split-left-media" | "floating-card"` atau `backdropMode: "transparent" | "soft-scrim"` bila ilustrasi adegan kaya detail).
3. [ ] Seluruh gagasan yang melintasi 2+ adegan sudah memakai `endSceneId` (Multi-Scene Span) dan `triggerKeyword` per item.
4. [ ] Output `Cue Sync Report` saat `npm run prepare:storyboard` menunjukkan **0 fallback**.
5. [ ] Seluruh preset jam (`clock-*`) sudah menggunakan prop teks yang 100% sesuai narasi (tidak ada teks sampel default).
