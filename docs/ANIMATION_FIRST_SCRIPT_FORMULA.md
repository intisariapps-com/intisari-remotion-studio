# 📐 Rumus Naskah *Animation-First* (`REMOTIONAPPS` × `intisariShortMovie`)

Dokumen ini adalah panduan penulisan naskah **Animation-First Scripting** agar setiap episode video (baik Short `<= 2` menit, Mid `3–6` menit, maupun Long `7–15` menit) secara alami memicu variasi animasi motion graphics premium dari **31 Preset Resmi `REMOTIONAPPS`** (6 kategori) tanpa terasa dipaksakan dan tanpa memicu *visual fatigue*.

---

## 1. Rumus 8 Pola Kalimat Pemicu 31 Preset Resmi

| # | Momen Naskah | Rumus Pola Kalimat | Preset Remotion yang Terpicu |
| :-: | :--- | :--- | :--- |
| **1** | **Hook (`0:00–0:05`)** | *"[Premis/Pertanyaan] + [Kejadian Besar] + [Angka/Durasi Ekstrem]"*<br/>Contoh: *"Bagaimana jika matahari tidak terbit selama **30 hari**?"* | `hero-hook-title` |
| **2** | **Profil / 3 Fakta (`0:20–0:50`)** | *"Ini kamu, [Nama]. [Fakta 1: Pekerjaan/Lokasi]. [Fakta 2: Aset/Kondisi]. [Fakta 3: Situasi Awal]."* | `split-dossier` |
| **3** | **Cek HP / 3 Berita (`0:50–1:40`)** | *"Sambil [aktivitas], kamu menggulir HP. Ada [info 1], ada [info 2], ada [info 3]... dan 1 berita kecil yang kamu lewati begitu saja: [pemicu krisis]."* | `split-feed` *(+ scroll-dismiss)* |
| **4** | **Kutipan Berita / Laporan Resmi** | *"Menurut laporan [BMKG/media/aturan], **[1 kalimat fakta kunci yang layak distabilo]**."* | `newspaper-highlight` |
| **5** | **Penanda Waktu / Jam Spesifik** | Sebutkan **jam/durasi angka** (bukan sekadar *"pagi/malam"*): *"Pukul **05:00**..."*, *"**6 jam** kemudian..."*, *"Baterai tinggal **4 jam**..."*, *"Rekaman kamera **23:40**..."* | `clock-flip-card`, `clock-subway-led`, `clock-analog-sweep`, `clock-radial-arc`, `clock-rolling-digits`, `clock-cctv-rec` |
| **6** | **Angka Naik / Turun Drastis** | Selalu sebutkan **angka awal → angka akhir**: *"Dari **48 ton**, kini tersisa **12 ton**..."*, *"Suhu anjlok dari **32°C** ke **-4°C**..."* | `big-stat-counter` |
| **7** | **Dilema 2 Pilihan / Sebelum vs Sesudah** | *"Jika pilih [Opsi A], hasilnya [Angka X]. Tapi jika pilih [Opsi B], hasilnya [Angka Y]."* | `split-comparison` |
| **8** | **Rute, Objek Kunci, & Kronologi** | • **Asal → Tujuan**: *"Dari [Lokasi A] ke [Lokasi B] dalam [X hari]"*<br/>• **Objek Krusial**: *"Di balik [nama objek] setebal [ukuran]..."*<br/>• **Rekap 4 Tonggak**: *"Hari 1... Hari 7... Hari 15... Hari 30..."* | `map-pin-flyover`<br/>`callout-spotlight`<br/>`timeline-tracker` |

---

## 2. Standar Kepadatan & Pacing Ideal (Short / Mid / Long)

Mengikuti standar retensi *video editing* modern (**Arsitektur 3 Lapisan: Macro 35–45% · Micro tiap 3–6 detik · Breathing Room 55–65%**):

| Tier Durasi Episode | Interval Visual Anchor | Target Total Preset (`heroHook` + `scenePresets`) | Porsi Layar Grafis | Kuota Inovasi Preset Baru | Batas Celah Kosong (*Max Gap*) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Short (`<= 2` menit)** | Tiap **15 – 25 detik** | **4 – 6 preset** | 40% – 50% | **1 – 2 preset baru** | `<= 30` detik |
| **Mid (`3 – 6` menit)** | Tiap **25 – 40 detik** | **7 – 11 preset** | 35% – 45% | **1 – 3 preset baru** | `<= 45` detik |
| **Long (`7 – 15` menit)** | Tiap **35 – 55 detik** | **12 – 18 preset** | 30% – 45% | **2 – 4 preset baru** | `<= 60` detik |

Contoh komposisi seimbang untuk **Video Long-Form (10–12 Menit)**:
- **1×** `hero-hook-title` (`0:00–0:05`)
- **2–3×** `clock-*` (di pergantian jam/hari penting)
- **2–3×** `split-dossier`, `split-feed`, `split-checklist`, atau `split-quote` (pengenalan karakter, inventaris, scrolling berita, & refleksi)
- **3–4×** `data-viz` (`big-stat-counter`, `split-comparison`, `kinetic-stat-counter`, `risk-gauge-needle`, `domino-chain-cascade`, `compound-curve-chart`, `elevator-dispatch-router`, dll.)
- **2–3×** `editorial` / `map-callout` (`newspaper-highlight`, `evidence-board-strings`, `milestone-ladder-climb`, `timeline-tracker`, `callout-spotlight`, `map-pin-flyover`)
- **Breathing Room (55%–65% durasi):** klip video `.mp4` sinematik + gambar `.jpg` bersih dengan gerak kamera *Ken Burns* pada momen emosional atau pengantar cerita agar mata penonton tidak lelah (*anti visual fatigue*).

---

## 3. Blok Prompt Siap Copy-Paste (Untuk Generator Naskah `intisariShortMovie` / AI)

Salin blok di bawah ini dan tempelkan langsung ke **System Prompt / Instruksi Tambahan** saat membuat naskah episode baru:

```text
ATURAN PENULISAN NASKAH ANIMATION-FIRST (WAJIB UNTUK MOTION GRAPHICS REMOTION):
Jangan menulis naskah seperti cerpen abstrak yang datar. Setiap 45–60 detik naskah, WAJIB sisipkan minimal 1 "Visual Anchor" konkret berikut agar video kaya variasi animasi:

1. HOOK 3-BAGIAN (Detik 0–5): Mulai dengan premis kuat + kejadian besar + angka ekstrem (contoh: "Bagaimana jika X terjadi selama 30 hari?").
2. PROFIL 3 FAKTA (Menit 0–1): Perkenalkan tokoh/kondisi awal dengan tepat 3 fakta konkret (pekerjaan/lokasi, aset/stok awal, kondisi rumah/keluarga) → memicu Split-Screen Dossier Card.
3. MOMEN LAYAR HP / 3 BERITA (Menit 1–2): Sisipkan 1 adegan tokoh menggulir HP/berita berisi 3 info singkat sehari-hari + 1 berita kecil pemicu krisis yang dilewati begitu saja → memicu Split-Screen Social Feed + Scroll-Dismiss.
4. KUTIPAN RESMI / BERITA: Sisipkan minimal 1 kutipan laporan resmi/media berisi 1 kalimat kunci tajam yang bisa distabilo → memicu Newspaper Highlight.
5. JAM & DURASI SPESIFIK (2–3 kali): Sebutkan angka jam/durasi nyata (misal "Pukul 05:00", "23:40", "6 jam berlalu", "Baterai sisa 4 jam") saat berpindah babak → memicu Preset Jam (Flip Clock / Analog / Radial / Subway LED / CCTV).
6. ANGKA BERUBAH A → B (1–2 kali): Sebutkan perubahan angka konkret (misal "dari 48 liter tersisa 16 liter", "suhu turun dari 32°C ke -4°C") → memicu Big Stat Counter.
7. DILEMA 2 OPSI / VS (1 kali di klimaks): Buat perbandingan eksplisit "Jika pilih A = hasil X, jika pilih B = hasil Y" → memicu Split Comparison VS.
8. RUTE / OBJEK / KRONOLOGI (1–2 kali): Sebutkan jarak asal→tujuan, 1 benda krusial dengan detail ukuran/tekanan, atau rekap 4 tonggak hari → memicu Map Flyover / Callout Spotlight / Timeline Tracker.

FORMAT CATATAN EDITING (OPSIONAL):
Pada setiap adegan yang memiliki Visual Anchor, tambahkan tag preset di `editing_notes`, contoh:
- [PRESET:hero-hook-title]
- [PRESET:split-dossier]
- [PRESET:split-feed]
- [PRESET:newspaper-highlight]
- [PRESET:clock-flip-card] / [PRESET:clock-subway-led] / [PRESET:clock-analog-sweep] / [PRESET:clock-radial-arc]
- [PRESET:big-stat-counter]
- [PRESET:split-comparison]
- [PRESET:timeline-tracker] / [PRESET:callout-spotlight] / [PRESET:map-pin-flyover]
```
