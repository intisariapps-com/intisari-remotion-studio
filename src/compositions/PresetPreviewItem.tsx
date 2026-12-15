import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import type { PresetId } from '../presets/registry';
import type { ResolvedStoryboardScene } from '../types/storyboard';
import { HeroHookTitle } from '../components/storyboard/HeroHookTitle';
import { SplitDossierScene } from '../components/storyboard/SplitDossierScene';
import { SplitQuoteScene } from '../components/storyboard/SplitQuoteScene';
import { SplitStatQuoteScene } from '../components/presets/SplitStatQuoteScene';
import { CornerGlassChecklistScene } from '../components/presets/CornerGlassChecklistScene';
import { ChapterCornerStampScene } from '../components/presets/ChapterCornerStampScene';
import { SplitMetricBarsScene } from '../components/presets/SplitMetricBarsScene';
import { SplitFeedScene } from '../components/storyboard/SplitFeedScene';
import { NewspaperHighlightScene } from '../components/presets/NewspaperHighlightScene';
import { TimelineTrackerScene } from '../components/presets/TimelineTrackerScene';
import { BreakingNewsChyron } from '../components/presets/BreakingNewsChyron';
import { BigStatCounterScene } from '../components/presets/BigStatCounterScene';
import { PriceSurgeCard } from '../components/presets/PriceSurgeCard';
import { SurvivalHudBars } from '../components/presets/SurvivalHudBars';
import { ChapterTitleCard } from '../components/presets/ChapterTitleCard';
import { SplitComparisonScene } from '../components/presets/SplitComparisonScene';
import { CalloutSpotlightOverlay } from '../components/presets/CalloutSpotlightOverlay';
import { MapPinFlyoverScene } from '../components/presets/MapPinFlyoverScene';
import { ClockFlipCard } from '../components/presets/clocks/ClockFlipCard';
import { ClockAnalogSweep } from '../components/presets/clocks/ClockAnalogSweep';
import { ClockRadialArc } from '../components/presets/clocks/ClockRadialArc';
import { ClockSubwayLed } from '../components/presets/clocks/ClockSubwayLed';
import { ClockRollingDigits } from '../components/presets/clocks/ClockRollingDigits';
import { ClockCctvRec } from '../components/presets/clocks/ClockCctvRec';
import { DominoCascadeScene } from '../components/presets/DominoCascadeScene';
import { KineticCenterTitleScene } from '../components/presets/KineticCenterTitleScene';
import { ChatMessageThreadScene } from '../components/presets/ChatMessageThreadScene';
import { SplitChecklistScene } from '../components/presets/SplitChecklistScene';
import { FunnelDropVizScene } from '../components/presets/FunnelDropVizScene';
import { PayslipDeductionCardScene } from '../components/presets/PayslipDeductionCardScene';
import { EvidenceBoardStringsScene } from '../components/presets/EvidenceBoardStringsScene';
import { MilestoneLadderClimbScene } from '../components/presets/MilestoneLadderClimbScene';
import { RiskGaugeNeedleScene } from '../components/presets/RiskGaugeNeedleScene';
import { SplitBeforeAfterWipeScene } from '../components/presets/SplitBeforeAfterWipeScene';
import { ElevatorDispatchRouterScene } from '../components/presets/ElevatorDispatchRouterScene';
import { INSTALLED_PRESET_COMPONENTS } from '../presets/installedPresetsComponents';
import { INSTALLED_PRESET_SAMPLE_PROPS } from '../presets/installedPresetsMeta';
import { CinematicOverlay } from '../components/elements/CinematicOverlay';

export interface PresetPreviewItemProps {
  presetId: PresetId;
  [key: string]: unknown;
}

const SAMPLE_DARK = 'samples/sample_scene_dark.svg';
const SAMPLE_ALT = 'samples/sample_scene_alt.svg';

const MOCK_DOSSIER_SCENE: ResolvedStoryboardScene = {
  id: 'SAMPLE_DOSSIER',
  index: 0,
  isCover: false,
  mediaType: 'image',
  assetPath: SAMPLE_DARK,
  start: 0,
  end: 5,
  duration: 5,
  startFrame: 0,
  endFrame: 150,
  durationInFrames: 150,
  playbackRate: 1,
  actualVideoDurationSec: null,
  kenBurnsMode: 'zoom-in',
  cameraPreset: 'dramatic-zoom-in',
  overlay: null,
  narrative: 'Sample dossier preview',
};

export const PresetPreviewItem: React.FC<PresetPreviewItemProps> = ({ presetId }) => {
  const { fps, durationInFrames } = useVideoConfig();

  const renderPreset = () => {
    switch (presetId) {
      case 'hero-hook-title':
        return (
          <AbsoluteFill>
            <Img src={staticFile(SAMPLE_DARK)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <HeroHookTitle
              config={{
                style: 'cinematic-3tier',
                eyebrow: 'BAGAIMANA JIKA KAMU',
                headline: 'TERJEBAK DI BAWAH TANAH',
                subPrefix: 'SELAMA ',
                subHighlight: '10 HARI',
                subSuffix: '?',
                accentColor: '#38bdf8',
                durationInFrames,
              }}
              fps={fps}
            />
          </AbsoluteFill>
        );

      case 'chapter-title-card':
        return (
          <ChapterTitleCard
            backgroundAssetPath={SAMPLE_DARK}
            chapterNumber="02"
            eyebrow="BABAK II · HARI KE-10"
            title="KRISIS LOGISTIK & AIR"
            subtitle="Sisa Uang Tunai: Rp65.000 · Jaringan Listrik Belum Pulih"
            accentColor="#f59e0b"
            fps={fps}
          />
        );

      case 'chapter-corner-stamp':
        return (
          <ChapterCornerStampScene
            assetPath={SAMPLE_ALT}
            dayLabel="HARI KE-16"
            title="SUMUR TUA DI BELAKANG RUMAH"
            subtitle="Air tanah 10 meter di bawah permukaan tetap cair"
            corner="top-left"
            accentColor="#f59e0b"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'corner-glass-checklist':
        return (
          <CornerGlassChecklistScene
            assetPath={SAMPLE_DARK}
            eyebrow="STRATEGI HARI KE-9"
            title="PRIORITAS LOGISTIK"
            corner="top-left"
            items={[
              { text: 'Beras 20 kg & kacang hijau', style: 'check', badge: 'WAJIB' },
              { text: 'Tiga tabung gas cadangan', style: 'check' },
              { text: 'Jaket mahal non-esensial', style: 'cross', badge: 'LEWATI' },
            ]}
            footerNote="Keputusan minggu pertama menentukan daya tahan."
            accentColor="#38bdf8"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'split-metric-bars':
        return (
          <SplitMetricBarsScene
            assetPath={SAMPLE_ALT}
            eyebrow="EFISIENSI PANGAN"
            title="DAYA KENYANG PER TAKARAN"
            bars={[
              { label: 'Bubur Hangat', valueLabel: '3× LEBIH HEMAT', percent: 92, color: '#22c55e' },
              { label: 'Nasi Biasa', valueLabel: '1× TAKARAN', percent: 36, color: '#94a3b8' },
              { label: 'Mi Instan', valueLabel: 'CEPAT LAPAR', percent: 24, color: '#f59e0b' },
            ]}
            bottomNote="Mengubah cara memasak memperpanjang cadangan beras 2× lipat."
            cornerBadge="HARI KE-180"
            mediaSide="right"
            visualSignature="editorial-clean"
            accentColor="#38bdf8"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'split-dossier':
        return (
          <SplitDossierScene
            scene={MOCK_DOSSIER_SCENE}
            dossier={{
              sceneId: 'SAMPLE_DOSSIER',
              theme: 'dark-amber',
              topBadge: 'SEBELUM KRISIS',
              title: 'KONDISI AWAL',
              bullets: [
                { icon: '🚇', text: 'Ruang bawah tanah sedalam 2 tingkat' },
                { icon: '💧', text: '48 liter air bersih & 18 bungkus biskuit' },
                { icon: '⏱️', text: 'Batas bertahan maksimal 12 hari' },
              ],
              bottomPill: 'PINTU KELUAR TERKUNCI',
            }}
            fps={fps}
          />
        );

      case 'split-quote':
        return (
          <SplitQuoteScene
            scene={MOCK_DOSSIER_SCENE}
            quote={{
              sceneId: 'SAMPLE_QUOTE',
              theme: 'storm-cyan',
              topBadge: 'HARI 97',
              quoteText: 'Berhenti berharap pada siapa pun yang tidak tinggal di gangmu sendiri.',
              attribution: 'Malam itu',
              particles: 'snow',
              dayCounter: {
                label: 'HARI 97',
                subLabel: '268 HARI LAGI',
                progress: 97 / 365,
                icon: '❄️',
              },
            }}
            fps={fps}
          />
        );

      case 'split-stat-quote':
        return (
          <SplitStatQuoteScene
            assetPath={SAMPLE_ALT}
            eyebrow="KABAR BEREDAR"
            bigStat="-2 KG"
            statSubtitle="dipotong per karung"
            quoteText="Untuk uang transport."
            attribution="— Ketua RT"
            cornerBadge="HARI 90"
            mediaSide="right"
            particles="snow"
            accentColor="#38bdf8"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'split-feed':
        return (
          <SplitFeedScene
            assetPath={SAMPLE_ALT}
            cardMode="social-feed"
            contextIcon="🍚"
            contextText="Nasi bungkus Rp12.000"
            sectionTitle="BERANDA"
            topBadge="SEBELUM SALJU"
            accentColor="#f59e0b"
            cards={[
              { avatarLetter: 'B', avatarColor: '#ec4899', author: 'Berita Terkini', timeAgo: 'baru saja', headline: 'Pejabat pamer mobil baru 🚗' },
              { avatarLetter: 'I', avatarColor: '#22c55e', author: 'Info Pasar', timeAgo: 'baru saja', headline: 'Harga cabai naik lagi 🌶️' },
              { avatarLetter: 'G', avatarColor: '#6366f1', author: 'Grup Keluarga', timeAgo: 'baru saja', headline: 'Video lucu 😂😂' },
            ]}
            dismissedCard={{
              avatarLetter: '!',
              avatarColor: '#f59e0b',
              author: 'Berita Dunia',
              timeAgo: '1m lalu',
              headline: '🌋 Gunung api raksasa meletus, abu naik ke atmosfer...',
            }}
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'newspaper-highlight':
        return (
          <NewspaperHighlightScene
            backgroundAssetPath={SAMPLE_DARK}
            publication="BERITA DUNIA · EDISI KHUSUS"
            dateLabel="LAPORAN METEOROLOGI"
            headline="GUNUNG API RAKSASA MELETUS DI BELAHAN BUMI JAUH"
            leadBefore="Sebuah berita kecil yang hampir semua orang lewati: "
            highlightedClause="abunya naik sampai ke lapisan atas atmosfer"
            leadAfter=" dan mulai memblokir sinar matahari secara perlahan."
            highlightColor="#facc15"
            fps={fps}
          />
        );

      case 'timeline-tracker':
        return (
          <TimelineTrackerScene
            backgroundAssetPath={SAMPLE_ALT}
            title="KRONOLOGI SURVIVAL 10 HARI"
            accentColor="#38bdf8"
            nodes={[
              { label: 'HARI 0', status: 'Terjebak', detail: 'Pintu anti-banjir terkunci' },
              { label: 'HARI 4', status: '36 Liter Air', detail: 'Stok menipis, air tercemar' },
              { label: 'HARI 7', status: 'Dilema Pintu', detail: '2 orang mengetuk sekat baja' },
              { label: 'HARI 10', status: 'Evakuasi', detail: 'Tim penyelamat tiba' },
            ]}
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'breaking-news-chyron':
        return (
          <BreakingNewsChyron
            backgroundAssetPath={SAMPLE_DARK}
            channelBadge="RADIO DARURAT"
            frequencyLabel="FM 98.4 · OTORITAS ENERGI"
            headline="PEMULIHAN JARINGAN LISTRIK BUTUH BERMINGGU-MINGGU"
            subHeadline="Badai geomagnetik memicu kerusakan berantai pada gardu induk tegangan ekstra tinggi di Jawa & Sumatra."
            tickerText="HARI KE-1: POMPA AIR SUMUR BOR BERHENTI TOTAL • WARGA DIMINTA HEMAT AIR BERSIH & BATERAI PONSEL • JANGAN NYALAKAN API DI RUANG TERTUTUP"
            accentColor="#ef4444"
            fps={fps}
          />
        );

      case 'big-stat-counter':
        return (
          <BigStatCounterScene
            backgroundAssetPath={SAMPLE_DARK}
            eyebrow="SISA PERSEDIAAN AIR BERSIH"
            fromValue={48}
            toValue={16}
            unit="LITER"
            maxValue={48}
            caption="Turun drastis untuk 4 orang — hanya cukup bertahan 2 hari lagi"
            accentColor="#f43f5e"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'price-surge-card':
        return (
          <PriceSurgeCard
            backgroundAssetPath={SAMPLE_ALT}
            eyebrow="6 JAM SETELAH BLACKOUT"
            itemLabel="HARGA AIR GALON ISI ULANG"
            beforeValue={6000}
            afterValue={25000}
            currencyPrefix="Rp"
            surgeBadge="+316%"
            caption="Melonjak lebih dari 4 kali lipat di warung ujung gang — lalu habis dalam 2 jam."
            accentColor="#f43f5e"
            fps={fps}
          />
        );

      case 'survival-hud-bars':
        return (
          <SurvivalHudBars
            backgroundAssetPath={SAMPLE_DARK}
            dayBadge="HARI KE-10"
            title="STATUS BERTAHAN HIDUP"
            items={[
              { icon: '💧', label: 'AIR BERSIH', valueText: '18 / 50 L', fromPercent: 100, toPercent: 36, statusTag: 'MENIPIS', color: '#38bdf8' },
              { icon: '🔋', label: 'BATERAI PONSEL', valueText: '18%', fromPercent: 85, toPercent: 18, statusTag: 'KRITIS', color: '#f43f5e' },
              { icon: '💵', label: 'SISA UANG TUNAI', valueText: 'Rp65.000', fromPercent: 100, toPercent: 15, statusTag: 'KRITIS', color: '#f59e0b' },
              { icon: '🍚', label: 'STOK BERAS & PANGAN', valueText: '5 HARI', fromPercent: 90, toPercent: 42, statusTag: 'WASPADA', color: '#22c55e' },
            ]}
            fps={fps}
          />
        );

      case 'split-comparison':
        return (
          <SplitComparisonScene
            left={{
              assetPath: SAMPLE_DARK,
              tag: 'TETAP BERDUA',
              metric: '6 HARI',
              headline: '24 liter cukup untuk 2 orang (4 L/hari)',
              accentColor: '#38bdf8',
            }}
            right={{
              assetPath: SAMPLE_ALT,
              tag: 'BUKA PINTU (4 ORANG)',
              metric: '3 HARI',
              headline: 'Kebutuhan melonjak jadi 8 L/hari',
              accentColor: '#f43f5e',
            }}
            centerBadge="VS"
            fps={fps}
          />
        );

      case 'callout-spotlight':
        return (
          <CalloutSpotlightOverlay
            assetPath={SAMPLE_DARK}
            targetX={960}
            targetY={530}
            labelX={1240}
            labelY={250}
            title="PINTU SEKAT BAJA"
            subtitle="Menahan ratusan kilogram tekanan hidrostatis air terowongan"
            accentColor="#facc15"
            fps={fps}
          />
        );

      case 'map-pin-flyover':
        return (
          <MapPinFlyoverScene
            title="JALUR SEBARAN ABU ATMOSFER"
            originLabel="GUNUNG API RAKSASA"
            destLabel="INDONESIA"
            distanceLabel="SEBARAN STRATOSFER · +14 HARI"
            accentColor="#38bdf8"
            fps={fps}
          />
        );

      case 'clock-flip-card':
        return <ClockFlipCard backgroundAssetPath={SAMPLE_DARK} fps={fps} />;

      case 'clock-analog-sweep':
        return (
          <ClockAnalogSweep
            backgroundAssetPath={SAMPLE_DARK}
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'clock-radial-arc':
        return (
          <ClockRadialArc
            backgroundAssetPath={SAMPLE_ALT}
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'clock-subway-led':
        return <ClockSubwayLed backgroundAssetPath={SAMPLE_DARK} fps={fps} />;

      case 'clock-rolling-digits':
        return (
          <ClockRollingDigits
            backgroundAssetPath={SAMPLE_ALT}
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'clock-cctv-rec':
        return <ClockCctvRec backgroundAssetPath={SAMPLE_DARK} fps={fps} />;

      case 'kinetic-center-title':
        return (
          <KineticCenterTitleScene
            backgroundAssetPath={SAMPLE_ALT}
            variant="center-editorial-title"
            eyebrow="BABAK I · TITIK BALIK"
            title="HARI GAJIAN #1"
            subtitle="SATU KEPUTUSAN KECIL MENGUBAH ARUS KAS"
            accentColor="#f59e0b"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'domino-cascade':
        return (
          <DominoCascadeScene
            backgroundAssetPath={SAMPLE_DARK}
            eyebrow="EFEK BERANTAI"
            title="SATU KEPUTUSAN MEMICU BERIKUTNYA"
            steps={[
              { label: 'HARI 1', metric: 'Rp 35 RB', detail: 'Kopi susu harian terasa ringan' },
              { label: 'BULAN 1', metric: 'Rp 500 RB', detail: 'Cicilan ponsel 0% terasa ramah' },
              { label: 'BULAN 3', metric: '+AKSESORI', detail: 'Earbuds & pelindung menyusul' },
              { label: 'BULAN 8', metric: 'BAYAR NANTI', detail: 'Gaji habis sebelum disentuh' },
            ]}
            bottomCallout="JEBAKAN INI TIDAK PERNAH BEKERJA SENDIRIAN"
            accentColor="#f59e0b"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'chat-message-thread':
        return (
          <ChatMessageThreadScene
            assetPath={SAMPLE_DARK}
            headerTitle="GRUP ALUMNI SMK"
            headerSubtitle="28 anggota · info loker kawasan"
            topBadge="JALUR ORANG DALAM"
            accentColor="#38bdf8"
            messages={[
              { sender: 'Deni', text: 'Ada loker pabrik komponen minggu ini?', timeLabel: '07:12' },
              { sender: 'Rizal', text: 'Sudah tutup bro, slot masuk lewat kenalan dalam.', timeLabel: '07:14', isSelf: true },
              { sender: 'Bima', text: 'Bawa map coklat tetap nggak dipanggil...', timeLabel: '07:15' },
            ]}
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'split-checklist':
        return (
          <SplitChecklistScene
            assetPath={SAMPLE_ALT}
            topBadge="AUDIT SYARAT KONTRAK"
            title="SYARAT LOWONGAN TERBARU"
            items={[
              { label: 'Usia Maksimal 23 Tahun', status: 'pass', note: 'Terpenuhi untuk lulusan baru' },
              { label: 'Tinggi Badan Minimum', status: 'pass', note: '165 cm (L) / 160 cm (P)' },
              { label: 'Pengalaman Min. 1 Tahun', status: 'fail', note: 'Mustahil bagi lulusan baru 2 minggu' },
            ]}
            verdictLabel="TIDAK LOLOS SELEKSI"
            verdictTone="fail"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'funnel-drop-viz':
        return (
          <FunnelDropVizScene
            backgroundAssetPath={SAMPLE_DARK}
            eyebrow="SELEKSI BURSA KERJA"
            title="DARI RATUSAN PELAMAR HINGGA POSISI FINAL"
            stages={[
              { label: 'Pelamar Antre Lapangan', count: 300, unit: 'Orang' },
              { label: 'Lolos Tes Fisik & Hitung', count: 60, unit: 'Orang' },
              { label: 'Wawancara Pos Satpam', count: 15, unit: 'Orang' },
              { label: 'Diterima Kontrak 90 Hari', count: 3, unit: 'Orang' },
            ]}
            accentColor="#38bdf8"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'payslip-deduction-card':
        return (
          <PayslipDeductionCardScene
            backgroundAssetPath={SAMPLE_ALT}
            eyebrow="SLIP BULAN PERTAMA"
            title="POTONGAN KONTRAK ALIH DAYA"
            grossLabel="Gaji UMK di Kertas"
            grossAmount={3200000}
            deductions={[
              { label: 'Potongan Seragam Kerja', amount: 450000 },
              { label: 'Iuran Administrasi Wajib', amount: 250000 },
              { label: 'Denda Mesin Absensi', amount: 150000 },
            ]}
            netLabel="Yang Masuk ke Rekening"
            accentColor="#f59e0b"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      case 'evidence-board-strings':
        return (
          <EvidenceBoardStringsScene
            title="SEMUANYA TERHUBUNG"
            conclusionStamp="POLA TERBENTUK"
            accentColor="#ef4444"
            cards={[
              { icon: 'calendar', label: 'JAN', detail: 'Langganan baru Rp 99 rb' },
              { icon: 'wallet', label: 'MAR', detail: 'Cicilan gawai tanpa pikir' },
              { icon: 'alert-triangle', label: 'JUN', detail: 'Dana darurat habis' },
            ]}
          />
        );

      case 'milestone-ladder-climb':
        return (
          <MilestoneLadderClimbScene
            title="TANGGA KEBEBASAN FINANSIAL"
            caption="Satu anak tangga per bulan"
            accentColor="#22c55e"
            steps={[
              { label: 'Dana darurat', value: 'Rp 10 jt', fromValue: 0 },
              { label: 'Lunas utang', value: 'Rp 0 jt', fromValue: 5 },
              { label: 'Mulai investasi', value: 'Rp 1 jt/bln', fromValue: 0 },
            ]}
          />
        );

      case 'risk-gauge-needle':
        return (
          <RiskGaugeNeedleScene
            eyebrow="RASIO CICILAN"
            fromPercent={10}
            toPercent={62}
            statusBadge="BAHAYA"
            caption="Batas sehat adalah 30% dari gaji"
            zones={[
              { label: 'AMAN', max: 30, color: '#22c55e' },
              { label: 'WASPADA', max: 45, color: '#eab308' },
              { label: 'BAHAYA', max: 100, color: '#ef4444' },
            ]}
          />
        );

      case 'split-before-after-wipe':
        return (
          <SplitBeforeAfterWipeScene
            before={{ tag: 'TAHUN 1', metric: 'Rp 5 jt', headline: 'Gaji pertama' }}
            after={{ tag: 'TAHUN 5', metric: 'Rp 9 jt', headline: 'Tabungan tetap nol', accentColor: '#f59e0b' }}
            deltaBadge="+80%"
            wipeDirection="left-to-right"
          />
        );

      case 'elevator-dispatch-router':
        return (
          <ElevatorDispatchRouterScene
            eyebrow="ALGORITMA PENJADWALAN"
            title="MENYATUKAN RUTE ANTAR-LANTAI"
            floors={[
              { floor: 'LT 12', waiting: 4, status: 'DIJEMPUT' },
              { floor: 'LT 08', waiting: 7, status: 'GABUNG RUTE' },
              { floor: 'LT 03', waiting: 2, status: 'PRIORITAS' },
            ]}
            footerCallout="MENCEGAH PENUMPUKAN ANTREAN DI LANTAI LAIN"
            accentColor="#38bdf8"
            fps={fps}
            durationInFrames={durationInFrames}
          />
        );

      default: {
        const CustomPresetComponent = INSTALLED_PRESET_COMPONENTS[presetId];
        if (!CustomPresetComponent) {
          return null;
        }
        const sampleProps = INSTALLED_PRESET_SAMPLE_PROPS[presetId] ?? {};
        return (
          <CustomPresetComponent
            backgroundAssetPath={SAMPLE_DARK}
            fps={fps}
            durationInFrames={durationInFrames}
            {...sampleProps}
          />
        );
      }
    }
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712' }}>
      {renderPreset()}
      <CinematicOverlay vignetteOpacity={0.35} filmGrainOpacity={0.025} />
    </AbsoluteFill>
  );
};
