---
name: remotion-visual-consistency
description: Standar rekayasa visual, ritme gerak, dan sistem desain video Remotion 9:16 agar seluruh produksi video selalu identik, berirama sama, dan konsisten lintas topik apa pun.
version: 1.0.0
---

# Remotion Visual Consistency & Design System Skill

Skill ini adalah **pedoman wajib** bagi agen AI dan pengembang saat merancang, memodifikasi, atau memproduksi video Remotion baru di workspace ini. Tujuannya adalah memastikan setiap video memiliki "DNA produksi" yang seragam, sinematik, dan profesional.

---

## 1. Palet Warna DNA (Color Hierarchy)

Setiap video WAJIB menggunakan palet warna terpusat dari `src/theme/designTokens.ts`:
- **Base Canvas**: Void Dark (`#030712`, `#0a0f1d`). DILARANG menggunakan latar belakang putih atau abu-abu terang.
- **Brand Signature Accent**: Golden Amber (`#facc15` / `#f59e0b`) untuk menyorot kata aktif subtitle karaoke dan garis data penting.
- **Warna Semantik Emosional**:
  - **Konflik / Bahaya / Ketimpangan**: Crimson Rose (`#f43f5e`, `#ef4444`)
  - **Otoritas / Regulasi / Institusi**: Slate Indigo (`#6366f1`, `#475569`)
  - **Harapan / Solusi / Pertumbuhan**: Emerald Cyan (`#10b981`, `#0ea5e9`)

---

## 2. Grid Tata Letak 9:16 & Safe Zones (1080 x 1920 px)

Untuk mencegah elemen penting terpotong atau tertutup antarmuka TikTok/Instagram Reels/Shorts, gunakan grid berikut:
1. **Header Safe Zone (140 px - 280 px)**:
   - Gunakan `<HeaderBadge />` untuk menampilkan topik utama dan judul babak.
2. **Visual Focus Canvas (300 px - 1300 px)**:
   - Kanvas utama untuk grafis vektor SVG, diagram data, atau partikel adegan.
3. **Kinetic Subtitle Zone (1300 px - 1650 px / bottom: 340 px)**:
   - Kotak kapsul *frosted glass* subtitle karaoke. Maksimal 5-6 kata ditampilkan sekaligus.
4. **Bottom Sterile Zone (1650 px - 1920 px)**:
   - Area 270 px di bawah WAJIB KOSONG dari teks informasi/tombol agar tidak bertabrakan dengan UI aplikasi media sosial.

---

## 3. Fisika Gerak Baku (Spring Physics Presets)

DILARANG menggunakan transisi CSS sembarangan. Gunakan preset dari `src/utils/motionPresets.ts`:
- **`SPRING_CARD`** (`damping: 12, stiffness: 100, mass: 0.8`):
  - Kemunculan kartu informasi, infografis, atau pop-up.
- **`SPRING_SUBTITLE`** (`damping: 15, stiffness: 120, mass: 0.6`):
  - Pembesaran skala kata aktif (`scale: 1.08`) yang cepat dan tidak melelahkan mata.
- **`KEN_BURNS_STANDARD`**:
  - Gerakan perlahan kamera latar dengan pembesaran dari skala `1.0` ke `1.10`.

---

## 4. Resep Remotion Elements & Overlays

Setiap komposisi video vertikal wajib menyertakan komponen `<CinematicOverlay />`:
1. **Vignette**: Gradien radial tepi layar (`radial-gradient(circle, transparent 60%, rgba(0,0,0,0.75) 100%)`).
2. **Subtle Film Grain**: Tekstur bintik film SVG noise dengan opasitas rendah (`opacity: 0.04`) untuk sentuhan film dokumenter.
3. **Ambient Glow**: Lingkaran cahaya berpendar di belakang kanvas grafis (`filter: blur(60px)`).

---

## 5. Transisi Adegan (@remotion/transitions)

Untuk transisi antar-babak, gunakan pustaka resmi `@remotion/transitions`:
```tsx
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';

<TransitionSeries>
  <TransitionSeries.Sequence durationInFrames={180}>
    <SceneOne />
  </TransitionSeries.Sequence>
  <TransitionSeries.Transition
    presentation={fade()}
    timing={linearTiming({ durationInFrames: 15 })}
  />
  <TransitionSeries.Sequence durationInFrames={180}>
    <SceneTwo />
  </TransitionSeries.Sequence>
</TransitionSeries>
```

---

## 6. Standar Audio & Auto-Ducking

- **Voiceover Rate**: 130 – 145 kata per menit (WPM).
- **Auto-Ducking**:
  - Saat ada vokal: Volume BGM turun otomatis ke `0.12`.
  - Saat jeda kalimat: Volume BGM naik halus ke `0.32`.
- **Durasi per Babak**: Maksimal 5.0 hingga 7.5 detik per adegan.

---

## 7. Font Guardrails & Stabilitas Tipografi Angka

1. **Anti-Fallback Font saat Headless Render**:
   - Gunakan `@remotion/fonts` (`loadFont()` dengan `staticFile()`) atau `@remotion/google-fonts` dan WAJIB pastikan pemuatan font selesai (`await waitUntilDone()` / `delayRender()`) sebelum frame pertama dirender agar tidak pernah terjadi *font fallback* atau *flicker* pada hasil MP4.
   - Hindari memuat font melalui `<link>` eksternal tanpa mekanisme tunggu Remotion.
2. **Stabilitas Angka / Counter (`tabular-nums`)**:
   - Setiap elemen angka yang berubah dinamis per frame (persentase, counter statistik, timer, progress bar) WAJIB menerapkan CSS `fontVariantNumeric: 'tabular-nums'` agar lebar digit tetap konsisten dan teks tidak bergetar ke kiri/kanan saat animasi berjalan.

