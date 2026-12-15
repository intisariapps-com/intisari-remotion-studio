import React from 'react';
import { AbsoluteFill, Sequence, useVideoConfig } from 'remotion';
import { SplitFeedScene } from '../components/storyboard/SplitFeedScene';
import { NewspaperHighlightScene } from '../components/presets/NewspaperHighlightScene';
import { TimelineTrackerScene } from '../components/presets/TimelineTrackerScene';
import { BigStatCounterScene } from '../components/presets/BigStatCounterScene';
import { SplitComparisonScene } from '../components/presets/SplitComparisonScene';
import { CalloutSpotlightOverlay } from '../components/presets/CalloutSpotlightOverlay';
import { MapPinFlyoverScene } from '../components/presets/MapPinFlyoverScene';
import { CinematicOverlay } from '../components/elements/CinematicOverlay';

const SEG_FRAMES = 165; // 5.5 detik per preset @ 30 FPS (7 x 5.5s = 38.5 detik = 1155 frames)

const LabelChip: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      position: 'absolute',
      top: 24,
      right: 28,
      zIndex: 30,
      backgroundColor: 'rgba(3, 7, 18, 0.85)',
      border: '1.5px solid rgba(250, 204, 21, 0.7)',
      color: '#facc15',
      fontFamily: 'system-ui, sans-serif',
      fontSize: 20,
      fontWeight: 800,
      letterSpacing: '0.08em',
      padding: '8px 18px',
      borderRadius: 999,
      textTransform: 'uppercase',
    }}
  >
    {text}
  </div>
);

export const PresetsShowcase: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: '#030712' }}>
      {/* 1. Preset #3: SplitFeedScene (Social Feed + Scroll-Dismiss) */}
      <Sequence from={0} durationInFrames={SEG_FRAMES}>
        <SplitFeedScene
          assetPath="storyboard/ADEGAN_03.jpg"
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
          durationInFrames={SEG_FRAMES}
        />
        <LabelChip text="1/7 · PRESET #3: SplitFeedScene (Social Feed + Scroll Dismiss)" />
      </Sequence>

      {/* 2. Opsi A: NewspaperHighlightScene (Vox Style) */}
      <Sequence from={SEG_FRAMES * 1} durationInFrames={SEG_FRAMES}>
        <NewspaperHighlightScene
          backgroundAssetPath="storyboard/ADEGAN_15.jpg"
          publication="BERITA DUNIA · EDISI KHUSUS"
          dateLabel="LAPORAN METEOROLOGI"
          headline="GUNUNG API RAKSASA MELETUS DI BELAHAN BUMI JAUH"
          leadBefore="Sebuah berita kecil yang hampir semua orang lewati: "
          highlightedClause="abunya naik sampai ke lapisan atas atmosfer"
          leadAfter=" dan mulai memblokir sinar matahari secara perlahan."
          highlightColor="#facc15"
          fps={fps}
        />
        <LabelChip text="2/7 · OPSI A: NewspaperHighlightScene (Vox Stabilo)" />
      </Sequence>

      {/* 3. Opsi B: TimelineTrackerScene (Johnny Harris / Vox) */}
      <Sequence from={SEG_FRAMES * 2} durationInFrames={SEG_FRAMES}>
        <TimelineTrackerScene
          backgroundAssetPath="storyboard/ADEGAN_28.jpg"
          title="KRONOLOGI SURVIVAL 10 HARI"
          accentColor="#38bdf8"
          nodes={[
            { label: 'HARI 0', status: 'Terjebak', detail: 'Pintu anti-banjir terkunci' },
            { label: 'HARI 4', status: '36 Liter Air', detail: 'Stok menipis, air tercemar' },
            { label: 'HARI 7', status: 'Dilema Pintu', detail: '2 orang mengetuk sekat baja' },
            { label: 'HARI 10', status: 'Evakuasi', detail: 'Tim penyelamat tiba' },
          ]}
          fps={fps}
          durationInFrames={SEG_FRAMES}
        />
        <LabelChip text="3/7 · OPSI B: TimelineTrackerScene (Kronologi)" />
      </Sequence>

      {/* 4. Opsi C: BigStatCounterScene (MagnatesMedia) */}
      <Sequence from={SEG_FRAMES * 3} durationInFrames={SEG_FRAMES}>
        <BigStatCounterScene
          backgroundAssetPath="storyboard/ADEGAN_57.jpg"
          eyebrow="SISA PERSEDIAAN AIR BERSIH"
          fromValue={48}
          toValue={16}
          unit="LITER"
          maxValue={48}
          caption="Turun drastis untuk 4 orang — hanya cukup bertahan 2 hari lagi"
          accentColor="#f43f5e"
          fps={fps}
          durationInFrames={SEG_FRAMES}
        />
        <LabelChip text="4/7 · OPSI C: BigStatCounterScene (Counter + Bar)" />
      </Sequence>

      {/* 5. Opsi D: SplitComparisonScene (VS / Before-After) */}
      <Sequence from={SEG_FRAMES * 4} durationInFrames={SEG_FRAMES}>
        <SplitComparisonScene
          left={{
            assetPath: 'storyboard/ADEGAN_92.jpg',
            tag: 'TETAP BERDUA',
            metric: '6 HARI',
            headline: '24 liter cukup untuk 2 orang (4 L/hari)',
            accentColor: '#38bdf8',
          }}
          right={{
            assetPath: 'storyboard/ADEGAN_93.jpg',
            tag: 'BUKA PINTU (4 ORANG)',
            metric: '3 HARI',
            headline: 'Kebutuhan melonjak jadi 8 L/hari',
            accentColor: '#f43f5e',
          }}
          centerBadge="VS"
          fps={fps}
        />
        <LabelChip text="5/7 · OPSI D: SplitComparisonScene (VS Comparison)" />
      </Sequence>

      {/* 6. Opsi E: CalloutSpotlightOverlay (SVG EvolvePath Pointer) */}
      <Sequence from={SEG_FRAMES * 5} durationInFrames={SEG_FRAMES}>
        <CalloutSpotlightOverlay
          assetPath="storyboard/COVER.jpg"
          targetX={960}
          targetY={540}
          labelX={1240}
          labelY={250}
          title="PINTU SEKAT BAJA"
          subtitle="Menahan ratusan kilogram tekanan hidrostatis air terowongan"
          accentColor="#facc15"
          fps={fps}
        />
        <LabelChip text="6/7 · OPSI E: CalloutSpotlightOverlay (SVG Arrow)" />
      </Sequence>

      {/* 7. Opsi F: MapPinFlyoverScene (Johnny Harris Vector Map) */}
      <Sequence from={SEG_FRAMES * 6} durationInFrames={SEG_FRAMES}>
        <MapPinFlyoverScene
          title="JALUR SEBARAN ABU ATMOSFER"
          originLabel="GUNUNG API RAKSASA"
          destLabel="INDONESIA"
          distanceLabel="SEBARAN STRATOSFER · +14 HARI"
          accentColor="#38bdf8"
          fps={fps}
        />
        <LabelChip text="7/7 · OPSI F: MapPinFlyoverScene (Vector Route)" />
      </Sequence>

      <CinematicOverlay vignetteOpacity={0.35} filmGrainOpacity={0.025} />
    </AbsoluteFill>
  );
};
