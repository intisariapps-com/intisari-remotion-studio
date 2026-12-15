# Semantic Fit Gate & Anti-Monoton Rules

Aturan penyutradaraan wajib agar `storyboard_effects.json` terasa organik, sinematik, tidak dipaksakan, dan bebas duplikasi visual.

---

## 1. *Zero Forced Preset* & Anti-Video-Override
1. **Jangan Memaksakan Preset**: Jika sebuah adegan memiliki ilustrasi aksi/emosi kuat dan narasinya tidak cocok 100% dengan pola preset, biarkan tampil murni dengan gerak kamera sinematik (`cameraMotionEngine`) + `CornerStatusHud` / `lower-left-pill`.
2. **Video `.mp4` Dilarang Tertimpa Preset Layar Penuh**:
   - Adegan yang termasuk `video_scenes` (`.mp4` fisik di disk) **DILARANG** dimasukkan ke `dossierCards[]`, `quoteCards[]`, maupun `scenePresets[]`.
   - Untuk adegan video yang punya catatan `OVERLAY:`, gunakan hanya `lower-third-editorial` atau `center-time-stamp` singkat (`durationSec <= 2.8`) agar video tetap terlihat dominan.

---

## 2. Matriks *Semantic Fit Gate*
| Preset | Wajib / Cocok Bila… | Dilarang Bila… |
| :--- | :--- | :--- |
| **`split-quote`** | Kalimat refleksi filosofis, monolog batin, atau tesis utama cerita. | Narasi aksi fisik deskriptif. |
| **`split-dossier`** | Daftar **3 fakta konkret** / profil tokoh / 3–4 rincian berurutan (`endSceneId` + `triggerKeyword`). | Hanya 1 fakta tunggal. |
| **`split-feed`** | Narasi menyebut scrolling HP/medsos + 1 berita terlewat (*scroll-dismiss*). | Berita tunggal tanpa konteks feed. |
| **`split-comparison`** | Dilema eksplisit 2 pilihan (`A vs B`) atau perbandingan harga tunai vs cicilan. | Narasi satu arah tanpa pembanding. |
| **`domino-cascade`** | Narasi eksplisit tentang efek domino / keputusan kecil yang memicu rantai biaya/masalah beruntun. | Hanya 1 kejadian terisolasi. |
| **`price-surge-card`** | Ada **angka awal → angka akhir melonjak drastis** (`Rp6.000 → Rp25.000`). | Hanya 1 nominal tanpa perbandingan sebelum→sesudah. |
| **`big-stat-counter`** | Penurunan/lonjakan 1 angka statistik dramatis (mis. saldo jatuh ke `Rp40.000`). | Tidak ada angka kunci. |
| **`survival-hud-bars`** | Rekap serentak **3–4 meteran sumber daya** (Air, Baterai, Tunai, Pangan). | Menutupi adegan inventaris detail (pakai `split-dossier`). |
| **`newspaper-highlight`** | Kutipan berita resmi/laporan riset/pasal dengan 1 klausa kunci tajam. | Dialog biasa. |
| **`breaking-news-chyron`** | Siaran radio darurat, pengumuman pemerintah/BMKG/otoritas. | Obrolan warga. |
| **`timeline-tracker`** | Rekap kronologi 3+ titik waktu (`Hari 1 → 7 → 15`). | Hanya membahas 1 waktu. |
| **`clock-*`** | Narasi menyebut jam/durasi/baterai (`09:00 -> 10:00`, `02:00 PAGI`, `18%`). Wajib isi semua prop teks! | Membiarkan teks sampel stasiun default. |

---

## 3. Aturan Anti-Monoton & Anti-Duplikasi `overlayStyleOverrides[]`
1. **5 Varian Sinematik Bebas Kotak Kaku**:
   - `center-editorial-title`, `center-time-stamp`, `center-kinetic-split`, `center-alert-impact`, `lower-third-editorial` (+ `top-pill` hanya bila terpaksa).
2. **Zero Consecutive Same Style**:
   - Dua entri berurutan di `overlayStyleOverrides[]` **dilarang** memakai `variant` yang sama berturut-turut.
3. **Zero Duplikasi dengan `CornerStatusHud`**:
   - Varian `center-*` otomatis menyembunyikan `CornerStatusHud` saat adegan aktif.
   - Jika memakai `lower-third-editorial` atau `top-pill` pada adegan yang sama dengan milestone `CornerHud`, masukkan `sceneId` ke `cornerHud.hideOnSceneIds[]` atau pastikan teksnya tidak mengulang label milestone!
