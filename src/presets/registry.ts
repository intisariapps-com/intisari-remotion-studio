import { INSTALLED_PRESETS_META } from './installedPresetsMeta.ts';

export type BuiltinPresetId =
  | 'hero-hook-title'
  | 'chapter-title-card'
  | 'chapter-corner-stamp'
  | 'kinetic-center-title'
  | 'split-dossier'
  | 'split-quote'
  | 'split-stat-quote'
  | 'split-feed'
  | 'split-comparison'
  | 'newspaper-highlight'
  | 'corner-glass-checklist'
  | 'timeline-tracker'
  | 'breaking-news-chyron'
  | 'big-stat-counter'
  | 'split-metric-bars'
  | 'price-surge-card'
  | 'survival-hud-bars'
  | 'domino-cascade'
  | 'chat-message-thread'
  | 'split-checklist'
  | 'funnel-drop-viz'
  | 'payslip-deduction-card'
  | 'evidence-board-strings'
  | 'milestone-ladder-climb'
  | 'risk-gauge-needle'
  | 'split-before-after-wipe'
  | 'elevator-dispatch-router'
  | 'callout-spotlight'
  | 'map-pin-flyover'
  | 'clock-flip-card'
  | 'clock-analog-sweep'
  | 'clock-radial-arc'
  | 'clock-subway-led'
  | 'clock-rolling-digits'
  | 'clock-cctv-rec';

export type PresetId = BuiltinPresetId | (string & {});

export type PresetCategory =
  | 'hook'
  | 'split-screen'
  | 'editorial'
  | 'data-viz'
  | 'map-callout'
  | 'clock-time';

export interface PresetCategoryMeta {
  id: PresetCategory;
  folderName: string;
  title: string;
  description: string;
}

export const PRESET_CATEGORIES: readonly PresetCategoryMeta[] = [
  {
    id: 'hook',
    folderName: '01-Hooks-and-Chapters',
    title: 'Hooks & Chapter Breakers',
    description: 'Pembuka 0–5 detik pertama, judul babak dramatis, dan transisi antar-fase cerita.',
  },
  {
    id: 'split-screen',
    folderName: '02-Split-Screen-Cards',
    title: 'Split-Screen Narrative Cards',
    description: 'Kartu media berbingkai putih dipadukan informasi terstruktur, kutipan, feed, atau perbandingan VS.',
  },
  {
    id: 'editorial',
    folderName: '03-Editorial-and-Media',
    title: 'Editorial, Broadcast & Chronology',
    description: 'Kliping koran stabilo, siaran darurat breaking news, dan kronologi timeline perjalanan waktu.',
  },
  {
    id: 'data-viz',
    folderName: '04-Data-and-Survival-HUD',
    title: 'Data Visualization & Survival HUD',
    description: 'Angka statistik raksasa, lonjakan harga/suhu ekstrem, dan meteran multi-sumber daya bertahan hidup.',
  },
  {
    id: 'map-callout',
    folderName: '05-Maps-and-Callouts',
    title: 'Maps, Routes & Object Callouts',
    description: 'Peta rute geografis dan sorotan objek spesifik dengan radar ring + panah SVG.',
  },
  {
    id: 'clock-time',
    folderName: '06-Clocks-and-Time',
    title: 'Clocks, Timers & Time-Lapse',
    description: '6 gaya jam dan penunjuk waktu sinematik dari split-flap mekanis hingga CCTV viewfinder.',
  },
] as const;

export interface PresetRegistryEntry {
  id: PresetId;
  name: string;
  category: PresetCategory;
  description: string;
  bestFor: string;
  durationInFrames: number;
  thumbnailFrame: number;
  previewVideo: string;
  thumbnail: string;
  componentPath: string;
}

export const PRESET_REGISTRY: readonly PresetRegistryEntry[] = [
  {
    id: 'hero-hook-title',
    name: 'Hero Hook Title (3-Tier)',
    category: 'hook',
    description: 'Judul pembuka 3 baris tanpa kotak dengan eyebrow lebar, headline condensed besar, dan highlight kata kunci aksen.',
    bestFor: 'Hook 0–5 detik pertama video YouTube storytelling, dokumenter, atau topik "Bagaimana Jika".',
    durationInFrames: 150,
    thumbnailFrame: 60,
    previewVideo: 'presets-gallery/hook/hero-hook-title.mp4',
    thumbnail: 'presets-gallery/hook/hero-hook-title.png',
    componentPath: 'src/components/storyboard/HeroHookTitle.tsx',
  },
  {
    id: 'chapter-title-card',
    name: 'Chapter / Day Breaker Title Card',
    category: 'hook',
    description: 'Kartu pembuka babak layar penuh dengan nomor fase raksasa, garis aksen membelah horizontal, judul babak condensed, dan sub-konteks.',
    bestFor: 'Pemisah babak dramatis setiap 2–3 menit (misal BABAK II · HARI KE-10) agar ritme video panjang tidak monoton.',
    durationInFrames: 150,
    thumbnailFrame: 75,
    previewVideo: 'presets-gallery/hook/chapter-title-card.mp4',
    thumbnail: 'presets-gallery/hook/chapter-title-card.png',
    componentPath: 'src/components/presets/ChapterTitleCard.tsx',
  },
  {
    id: 'chapter-corner-stamp',
    name: 'Chapter Corner Stamp (Zero-Box)',
    category: 'hook',
    description: 'Penanda hari atau babak besar tanpa kotak di sudut kiri-atas (atau kiri-bawah) dengan garis aksen tumbuh di atas ilustrasi 100% penuh layar.',
    bestFor: 'Transisi hari/lokasi cepat tanpa menutupi fokus tengah adegan (misal HARI KE-16 · SUMUR TUA).',
    durationInFrames: 150,
    thumbnailFrame: 70,
    previewVideo: 'presets-gallery/hook/chapter-corner-stamp.mp4',
    thumbnail: 'presets-gallery/hook/chapter-corner-stamp.png',
    componentPath: 'src/components/presets/ChapterCornerStampScene.tsx',
  },
  {
    id: 'split-dossier',
    name: 'Split-Screen Dossier Card',
    category: 'split-screen',
    description: 'Kartu media berbingkai putih miring -1.2deg di kiri dengan tag sudut + 3 poin bullet berikon staggered dan status pill di kanan.',
    bestFor: 'Pengenalan karakter, ringkasan kondisi lokasi, inventaris stok, atau daftar fakta kunci.',
    durationInFrames: 150,
    thumbnailFrame: 90,
    previewVideo: 'presets-gallery/split-screen/split-dossier.mp4',
    thumbnail: 'presets-gallery/split-screen/split-dossier.png',
    componentPath: 'src/components/storyboard/SplitDossierScene.tsx',
  },
  {
    id: 'split-quote',
    name: 'Split-Screen Cinematic Quote Card',
    category: 'split-screen',
    description: 'Kartu media berbingkai putih miring -1.2deg + badge sudut di kiri, dipadukan kutipan bold italic berbaris aksen vertikal di kanan, partikel atmosfer, dan opsional day-counter.',
    bestFor: 'Kutipan reflektif tokoh, pesan moral mendalam, kalimat kunci dramatis, atau momen titik balik cerita.',
    durationInFrames: 150,
    thumbnailFrame: 95,
    previewVideo: 'presets-gallery/split-screen/split-quote.mp4',
    thumbnail: 'presets-gallery/split-screen/split-quote.png',
    componentPath: 'src/components/storyboard/SplitQuoteScene.tsx',
  },
  {
    id: 'split-stat-quote',
    name: 'Split-Screen Stat + Quote Card',
    category: 'split-screen',
    description: 'Panggung Zero-Box SplitTiltedStage: kartu ilustrasi dominan (~57%) berbingkai putih miring ±1.2deg + corner badge di satu sisi, dipadukan eyebrow, angka metrik raksasa, dan kutipan bold italic berbaris aksen di sisi seberangnya.',
    bestFor: 'Momen pengungkapan angka kunci sekaligus suara/alasan tokoh secara bersih tanpa menutupi ilustrasi adegan.',
    durationInFrames: 150,
    thumbnailFrame: 95,
    previewVideo: 'presets-gallery/split-screen/split-stat-quote.mp4',
    thumbnail: 'presets-gallery/split-screen/split-stat-quote.png',
    componentPath: 'src/components/presets/SplitStatQuoteScene.tsx',
  },
  {
    id: 'split-feed',
    name: 'Split-Screen Social Feed / Alert Log',
    category: 'split-screen',
    description: 'Layout cermin: tumpukan kartu feed medsos atau log darurat di kiri (termasuk animasi scroll-dismiss) + kartu media miring +1.2deg di kanan.',
    bestFor: 'Adegan scrolling media sosial, rentetan berita/notifikasi, atau urutan peringatan darurat.',
    durationInFrames: 150,
    thumbnailFrame: 95,
    previewVideo: 'presets-gallery/split-screen/split-feed.mp4',
    thumbnail: 'presets-gallery/split-screen/split-feed.png',
    componentPath: 'src/components/storyboard/SplitFeedScene.tsx',
  },
  {
    id: 'split-comparison',
    name: 'Split Comparison (VS / Before-After)',
    category: 'split-screen',
    description: 'Dua panel berseberangan dengan garis pembatas animasi dan badge VS di tengah untuk membandingkan dua skenario.',
    bestFor: 'Dilema dua pilihan, perbandingan sebelum vs sesudah, atau dua skenario hitungan berbeda.',
    durationInFrames: 150,
    thumbnailFrame: 80,
    previewVideo: 'presets-gallery/split-screen/split-comparison.mp4',
    thumbnail: 'presets-gallery/split-screen/split-comparison.png',
    componentPath: 'src/components/presets/SplitComparisonScene.tsx',
  },
  {
    id: 'newspaper-highlight',
    name: 'Newspaper Article Highlight (Vox Style)',
    category: 'editorial',
    description: 'Kliping artikel koran miring dengan animasi stabilo marker kuning menyapu kalimat kunci secara dramatis.',
    bestFor: 'Menyorot kutipan berita penting, pasal hukum, laporan riset, atau fakta sejarah.',
    durationInFrames: 150,
    thumbnailFrame: 85,
    previewVideo: 'presets-gallery/editorial/newspaper-highlight.mp4',
    thumbnail: 'presets-gallery/editorial/newspaper-highlight.png',
    componentPath: 'src/components/presets/NewspaperHighlightScene.tsx',
  },
  {
    id: 'corner-glass-checklist',
    name: 'Corner Glass Checklist (Full-Bleed)',
    category: 'editorial',
    description: 'Kartu frosted-glass ramping berstrip aksen vertikal di pojok atas di atas ilustrasi 100% penuh, mendukung centang hijau, coret merah strikethrough, dan langkah 1-2-3 sinkron Whisper.',
    bestFor: 'Daftar belanja, langkah taktis, atau poin pembatalan/syarat tanpa menutup ilustrasi utama.',
    durationInFrames: 150,
    thumbnailFrame: 105,
    previewVideo: 'presets-gallery/editorial/corner-glass-checklist.mp4',
    thumbnail: 'presets-gallery/editorial/corner-glass-checklist.png',
    componentPath: 'src/components/presets/CornerGlassChecklistScene.tsx',
  },
  {
    id: 'timeline-tracker',
    name: 'Timeline Chronology Tracker',
    category: 'editorial',
    description: 'Bar kronologi horizontal menyala dengan node aktif melompat mulus dan kartu status di setiap babak.',
    bestFor: 'Ringkasan perjalanan waktu (Hari 0 → Hari 10, Bulan 1 → 12, atau sejarah lintas tahun).',
    durationInFrames: 150,
    thumbnailFrame: 105,
    previewVideo: 'presets-gallery/editorial/timeline-tracker.mp4',
    thumbnail: 'presets-gallery/editorial/timeline-tracker.png',
    componentPath: 'src/components/presets/TimelineTrackerScene.tsx',
  },
  {
    id: 'breaking-news-chyron',
    name: 'Emergency Broadcast / Breaking News Chyron',
    category: 'editorial',
    description: 'Siaran berita/radio darurat dengan badge LIVE berkedip, equalizer waveform audio aktif, headline utama, dan running ticker bawah.',
    bestFor: 'Siaran radio darurat, pengumuman resmi otoritas energi/BMKG, atau laporan krisis nasional.',
    durationInFrames: 150,
    thumbnailFrame: 85,
    previewVideo: 'presets-gallery/editorial/breaking-news-chyron.mp4',
    thumbnail: 'presets-gallery/editorial/breaking-news-chyron.png',
    componentPath: 'src/components/presets/BreakingNewsChyron.tsx',
  },
  {
    id: 'big-stat-counter',
    name: 'Big Stat Counter & Bar',
    category: 'data-viz',
    description: 'Angka raksasa tabular-nums menghitung naik/turun secara halus dilengkapi progress bar menyusut/meningkat.',
    bestFor: 'Penurunan stok sumber daya, lonjakan suhu/harga, persentase krisis, atau statistik utama.',
    durationInFrames: 150,
    thumbnailFrame: 100,
    previewVideo: 'presets-gallery/data-viz/big-stat-counter.mp4',
    thumbnail: 'presets-gallery/data-viz/big-stat-counter.png',
    componentPath: 'src/components/presets/BigStatCounterScene.tsx',
  },
  {
    id: 'split-metric-bars',
    name: 'Split Metric Comparison Bars',
    category: 'data-viz',
    description: 'Perbandingan 2–4 batang proporsional dengan label nilai di atas panggung adaptif styleProfile (editorial-clean / fullbleed-scrim / tilted-storycard) + sinkron Whisper.',
    bestFor: 'Membandingkan efisiensi, kapasitas, durasi, atau kontras dua opsi tanpa menutupi ilustrasi adegan.',
    durationInFrames: 150,
    thumbnailFrame: 105,
    previewVideo: 'presets-gallery/data-viz/split-metric-bars.mp4',
    thumbnail: 'presets-gallery/data-viz/split-metric-bars.png',
    componentPath: 'src/components/presets/SplitMetricBarsScene.tsx',
  },
  {
    id: 'price-surge-card',
    name: 'Price / Metric Surge Multiplier Card',
    category: 'data-viz',
    description: 'Kartu perbandingan angka sebelum vs sesudah (Rp6.000 → Rp25.000) dengan panah menyala, badge persentase lonjakan (+316%), dan grafik tren naik tajam.',
    bestFor: 'Lonjakan harga bahan pokok/air galon saat krisis, inflasi mendadak, atau perubahan suhu ekstrem.',
    durationInFrames: 150,
    thumbnailFrame: 95,
    previewVideo: 'presets-gallery/data-viz/price-surge-card.mp4',
    thumbnail: 'presets-gallery/data-viz/price-surge-card.png',
    componentPath: 'src/components/presets/PriceSurgeCard.tsx',
  },
  {
    id: 'survival-hud-bars',
    name: 'Multi-Resource Survival HUD Bars',
    category: 'data-viz',
    description: 'Panel status bertahan hidup menampilkan 4 meteran sumber daya (Air, Baterai, Tunai, Pangan) yang menyusut/berubah serentak dengan indikator warna kritis.',
    bestFor: 'Rekap kondisi stok pertengahan cerita (Hari Ke-3 / Hari Ke-10) agar penonton langsung paham tingkat krisis.',
    durationInFrames: 150,
    thumbnailFrame: 105,
    previewVideo: 'presets-gallery/data-viz/survival-hud-bars.mp4',
    thumbnail: 'presets-gallery/data-viz/survival-hud-bars.png',
    componentPath: 'src/components/presets/SurvivalHudBars.tsx',
  },
  {
    id: 'callout-spotlight',
    name: 'Callout Spotlight & SVG Arrow',
    category: 'map-callout',
    description: 'Vignette spotlight + radar ring berdenyut + garis panah SVG (evolvePath) menunjuk objek spesifik pada adegan.',
    bestFor: 'Menjelaskan detail objek penting di layar (pintu sekat, ventilasi, alat, atau titik rawan).',
    durationInFrames: 150,
    thumbnailFrame: 85,
    previewVideo: 'presets-gallery/map-callout/callout-spotlight.mp4',
    thumbnail: 'presets-gallery/map-callout/callout-spotlight.png',
    componentPath: 'src/components/presets/CalloutSpotlightOverlay.tsx',
  },
  {
    id: 'map-pin-flyover',
    name: 'Vector Map Pin & Route Flyover',
    category: 'map-callout',
    description: 'Peta blueprint gelap dengan pulsing radar pin asal & tujuan serta kurva jalur menggambar otomatis via evolvePath.',
    bestFor: 'Menunjukkan jarak geografis, rute perjalanan, sebaran abu/cuaca, atau pergerakan antar kota/negara.',
    durationInFrames: 150,
    thumbnailFrame: 110,
    previewVideo: 'presets-gallery/map-callout/map-pin-flyover.mp4',
    thumbnail: 'presets-gallery/map-callout/map-pin-flyover.png',
    componentPath: 'src/components/presets/MapPinFlyoverScene.tsx',
  },
  {
    id: 'clock-flip-card',
    name: 'Split-Flap 3D Flip Clock',
    category: 'clock-time',
    description: 'Kartu angka mekanis 3D ala papan jadwal stasiun/bandara klasik yang melipat dengan fisika spring saat berganti jam/hari.',
    bestFor: 'Pergantian hari/jam dramatis (23:59 → 00:00), dokumenter sejarah, dan nuansa stasiun.',
    durationInFrames: 150,
    thumbnailFrame: 85,
    previewVideo: 'presets-gallery/clock-time/clock-flip-card.mp4',
    thumbnail: 'presets-gallery/clock-time/clock-flip-card.png',
    componentPath: 'src/components/presets/clocks/ClockFlipCard.tsx',
  },
  {
    id: 'clock-analog-sweep',
    name: 'Minimalist Swiss Analog Sweep',
    category: 'clock-time',
    description: 'Dial jam analog minimalis 60 tick marks dengan jarum jam/menit berputar time-lapse mulus dan jarum detik aksen emas.',
    bestFor: 'Time-lapse malam ke pagi, video esai investigatif, atau passage-of-time sinematik.',
    durationInFrames: 150,
    thumbnailFrame: 90,
    previewVideo: 'presets-gallery/clock-time/clock-analog-sweep.mp4',
    thumbnail: 'presets-gallery/clock-time/clock-analog-sweep.png',
    componentPath: 'src/components/presets/clocks/ClockAnalogSweep.tsx',
  },
  {
    id: 'clock-radial-arc',
    name: 'Documentary Radial SVG Timer',
    category: 'clock-time',
    description: 'Lingkaran progres SVG menyala dengan pembacaan monospaced tabular-nums di tengah dan metadata arsip dokumenter.',
    bestFor: 'Hitung mundur baterai lampu darurat, batas waktu survival, atau dokumenter sains/teknologi.',
    durationInFrames: 150,
    thumbnailFrame: 95,
    previewVideo: 'presets-gallery/clock-time/clock-radial-arc.mp4',
    thumbnail: 'presets-gallery/clock-time/clock-radial-arc.png',
    componentPath: 'src/components/presets/clocks/ClockRadialArc.tsx',
  },
  {
    id: 'clock-subway-led',
    name: 'Subway VFD / LED Digital Board',
    category: 'clock-time',
    description: 'Papan jadwal digital stasiun berpendar amber/merah dengan scanline halus, titik dua berkedip, dan badge status.',
    bestFor: 'Adegan stasiun bawah tanah (23:40 / 00:00), thriller survival, atau nuansa retro-tech.',
    durationInFrames: 150,
    thumbnailFrame: 80,
    previewVideo: 'presets-gallery/clock-time/clock-subway-led.mp4',
    thumbnail: 'presets-gallery/clock-time/clock-subway-led.png',
    componentPath: 'src/components/presets/clocks/ClockSubwayLed.tsx',
  },
  {
    id: 'clock-rolling-digits',
    name: 'Modern Rolling Odometer Clock',
    category: 'clock-time',
    description: 'Kapsul frosted glass modern dengan digit angka bergulir vertikal mulus (odometer scroll) tanpa bingkai berat.',
    bestFor: 'Explainer modern ala Apple/Johnny Harris, lonjakan jam cepat, atau transisi tahun.',
    durationInFrames: 150,
    thumbnailFrame: 90,
    previewVideo: 'presets-gallery/clock-time/clock-rolling-digits.mp4',
    thumbnail: 'presets-gallery/clock-time/clock-rolling-digits.png',
    componentPath: 'src/components/presets/clocks/ClockRollingDigits.tsx',
  },
  {
    id: 'clock-cctv-rec',
    name: 'Archival CCTV / Viewfinder REC',
    category: 'clock-time',
    description: 'Overlay viewfinder sudut kamera + indikator REC berkedip merah + timestamp berjalan live dan kode lokasi kamera.',
    bestFor: 'Adegan POV imersif, found footage, rekaman pengawas stasiun, atau ketegangan survival.',
    durationInFrames: 150,
    thumbnailFrame: 75,
    previewVideo: 'presets-gallery/clock-time/clock-cctv-rec.mp4',
    thumbnail: 'presets-gallery/clock-time/clock-cctv-rec.png',
    componentPath: 'src/components/presets/clocks/ClockCctvRec.tsx',
  },
  {
    id: 'kinetic-center-title',
    name: 'Kinetic Center Editorial Title',
    category: 'hook',
    description: 'Judul tengah sinematik bebas kotak kaku dengan radial scrim, garis aksen tumbuh, watermark waktu, atau split kinetik.',
    bestFor: 'Penanda fase penting, lompatan waktu (HARI GAJIAN #1, BULAN KE-3), atau judul fokus di tengah layar.',
    durationInFrames: 150,
    thumbnailFrame: 70,
    previewVideo: 'presets-gallery/hook/kinetic-center-title.mp4',
    thumbnail: 'presets-gallery/hook/kinetic-center-title.png',
    componentPath: 'src/components/presets/KineticCenterTitleScene.tsx',
  },
  {
    id: 'domino-cascade',
    name: 'Domino Chain Cascade',
    category: 'data-viz',
    description: 'Deretan kartu keputusan miring berantai yang jatuh bergiliran dan memicu akumulasi dampak finansial atau krisis.',
    bestFor: 'Menunjukkan efek domino keputusan kecil, rantai sebab-akibat, atau eskalasi pengeluaran beruntun.',
    durationInFrames: 150,
    thumbnailFrame: 105,
    previewVideo: 'presets-gallery/data-viz/domino-cascade.mp4',
    thumbnail: 'presets-gallery/data-viz/domino-cascade.png',
    componentPath: 'src/components/presets/DominoCascadeScene.tsx',
  },
  {
    id: 'chat-message-thread',
    name: 'Chat Message Thread (Split-Screen)',
    category: 'split-screen',
    description: 'Simulasi UI percakapan grup/DM bertahap dengan gelembung kiri/kanan berstempel waktu di sisi kiri dan kartu visual berbingkai di kanan.',
    bestFor: 'Adegan obrolan grup alumni, chat orang dalam, pesan penolakan HRD, atau notifikasi ponsel penting.',
    durationInFrames: 150,
    thumbnailFrame: 115,
    previewVideo: 'presets-gallery/split-screen/chat-message-thread.mp4',
    thumbnail: 'presets-gallery/split-screen/chat-message-thread.png',
    componentPath: 'src/components/presets/ChatMessageThreadScene.tsx',
  },
  {
    id: 'split-checklist',
    name: 'Split Checklist & Verdict Stamp',
    category: 'split-screen',
    description: 'Kartu media berbingkai miring di kiri dipadukan daftar verifikasi syarat centang/silang beranimasi dan stempel keputusan akhir di kanan.',
    bestFor: 'Verifikasi syarat berkas/kualifikasi kerja, aturan kontrak, atau audit kelayakan bertahap.',
    durationInFrames: 150,
    thumbnailFrame: 115,
    previewVideo: 'presets-gallery/split-screen/split-checklist.mp4',
    thumbnail: 'presets-gallery/split-screen/split-checklist.png',
    componentPath: 'src/components/presets/SplitChecklistScene.tsx',
  },
  {
    id: 'funnel-drop-viz',
    name: 'Funnel Selection Drop Viz',
    category: 'data-viz',
    description: 'Visualisasi corong penyaringan bertingkat dengan lebar batang menyusut proporsional dan lencana rasio kelolosan otomatis.',
    bestFor: 'Menunjukkan penyusutan peserta seleksi kerja (300 pelamar → 1 diterima) atau corong konversi bertahap.',
    durationInFrames: 150,
    thumbnailFrame: 110,
    previewVideo: 'presets-gallery/data-viz/funnel-drop-viz.mp4',
    thumbnail: 'presets-gallery/data-viz/funnel-drop-viz.png',
    componentPath: 'src/components/presets/FunnelDropVizScene.tsx',
  },
  {
    id: 'payslip-deduction-card',
    name: 'Payslip / Receipt Deduction Card',
    category: 'data-viz',
    description: 'Kartu rincian slip gaji atau tagihan dari nominal kotor, daftar potongan berurutan berwarna merah, hingga sisa bersih akhir yang dihitung live.',
    bestFor: 'Membedah potongan gaji kontrak (seragam, iuran, denda) atau rincian penyusutan arus kas.',
    durationInFrames: 150,
    thumbnailFrame: 125,
    previewVideo: 'presets-gallery/data-viz/payslip-deduction-card.mp4',
    thumbnail: 'presets-gallery/data-viz/payslip-deduction-card.png',
    componentPath: 'src/components/presets/PayslipDeductionCardScene.tsx',
  },
  {
    id: 'evidence-board-strings',
    name: 'Evidence Board & Red Strings',
    category: 'editorial',
    description: 'Papan investigasi gelap dengan kartu bukti jatuh memantul, terhubung benang merah kurva bezier berurutan, dan stempel kesimpulan dramatis.',
    bestFor: 'Menghubungkan 2–4 kejadian kecil atau kronologi bukti yang saling berkaitan menuju satu pola kesimpulan.',
    durationInFrames: 150,
    thumbnailFrame: 135,
    previewVideo: 'presets-gallery/editorial/evidence-board-strings.mp4',
    thumbnail: 'presets-gallery/editorial/evidence-board-strings.png',
    componentPath: 'src/components/presets/EvidenceBoardStringsScene.tsx',
  },
  {
    id: 'milestone-ladder-climb',
    name: 'Milestone Ladder Climb',
    category: 'data-viz',
    description: 'Tangga progres bertingkat dengan marker melompat parabolik, counter nilai naik-turun otomatis, dan ledakan konfeti di anak tangga puncak.',
    bestFor: 'Memvisualisasikan 2–5 tahap pencapaian finansial, pelunasan utang, atau roadmap eskalasi bertahap.',
    durationInFrames: 150,
    thumbnailFrame: 135,
    previewVideo: 'presets-gallery/data-viz/milestone-ladder-climb.mp4',
    thumbnail: 'presets-gallery/data-viz/milestone-ladder-climb.png',
    componentPath: 'src/components/presets/MilestoneLadderClimbScene.tsx',
  },
  {
    id: 'risk-gauge-needle',
    name: 'Risk Gauge Needle Speedometer',
    category: 'data-viz',
    description: 'Speedometer busur setengah lingkaran 3 zona (Aman/Waspada/Bahaya) dengan jarum pegas underdamped, getaran zona bahaya, dan badge status.',
    bestFor: 'Menunjukkan lonjakan rasio risiko, beban utang terhadap gaji, atau batas bahaya krisis dalam persen.',
    durationInFrames: 150,
    thumbnailFrame: 135,
    previewVideo: 'presets-gallery/data-viz/risk-gauge-needle.mp4',
    thumbnail: 'presets-gallery/data-viz/risk-gauge-needle.png',
    componentPath: 'src/components/presets/RiskGaugeNeedleScene.tsx',
  },
  {
    id: 'split-before-after-wipe',
    name: 'Split Before-After Wipe',
    category: 'split-screen',
    description: 'Transisi sapuan layar penuh dari kondisi Before ke After dengan garis divider SVG, angka metrik membesar otomatis, dan delta badge kontras.',
    bestFor: 'Membandingkan dua era kontras secara dramatis (Tahun 1 vs Tahun 5, Sebelum vs Sesudah) dengan satu perubahan delta.',
    durationInFrames: 150,
    thumbnailFrame: 135,
    previewVideo: 'presets-gallery/split-screen/split-before-after-wipe.mp4',
    thumbnail: 'presets-gallery/split-screen/split-before-after-wipe.png',
    componentPath: 'src/components/presets/SplitBeforeAfterWipeScene.tsx',
  },
  {
    id: 'elevator-dispatch-router',
    name: 'Elevator Dispatch Queue Router',
    category: 'data-viz',
    description: 'Visualisasi dua poros lift vertikal antar-lantai dengan garis rute cyan yang menyatukan panggilan searah, status jemput per lantai, dan counter penurunan waktu tunggu gedung.',
    bestFor: 'Menjelaskan algoritma penjadwalan lift, logika antrean bertingkat, atau optimasi rute sistem layanan.',
    durationInFrames: 150,
    thumbnailFrame: 120,
    previewVideo: 'presets-gallery/data-viz/elevator-dispatch-router.mp4',
    thumbnail: 'presets-gallery/data-viz/elevator-dispatch-router.png',
    componentPath: 'src/components/presets/ElevatorDispatchRouterScene.tsx',
  },
  ...INSTALLED_PRESETS_META.map((item): PresetRegistryEntry => ({
    id: item.id,
    name: item.name,
    category: item.category,
    description: item.description,
    bestFor: item.bestFor,
    durationInFrames: item.durationInFrames,
    thumbnailFrame: item.thumbnailFrame,
    previewVideo: item.previewVideo,
    thumbnail: item.thumbnail,
    componentPath: item.componentPath,
  })),
] as const;

export const getPresetById = (id: string): PresetRegistryEntry | undefined =>
  PRESET_REGISTRY.find((entry) => entry.id === id);

export const getPresetsByCategory = (category: PresetCategory): PresetRegistryEntry[] =>
  PRESET_REGISTRY.filter((entry) => entry.category === category);

export interface ProposedPresetRef {
  id?: string;
  targetSceneId?: string;
}

/**
 * Menyaring daftar `proposedNewPresets[]` dari `storyboard_effects.json` yang ID-nya
 * belum terdaftar di `PRESET_REGISTRY` agar CLI dapat memberi pengingat Blueprint Bridge.
 */
export const findPendingProposedPresets = <T extends ProposedPresetRef>(
  proposed: ReadonlyArray<T> | null | undefined
): T[] => {
  if (!Array.isArray(proposed) || proposed.length === 0) {
    return [];
  }
  return proposed.filter((item) => {
    const id = (item?.id ?? '').trim();
    return id.length > 0 && !getPresetById(id);
  });
};
