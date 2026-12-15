import React from 'react';
import type {
  ResolvedProjectStyleProfile,
  ResolvedStoryboardScene,
  ScenePresetConfig,
} from '../../types/storyboard';
import { SplitDossierScene } from './SplitDossierScene';
import { SplitQuoteScene } from './SplitQuoteScene';
import { SplitStatQuoteScene } from '../presets/SplitStatQuoteScene';
import { CornerGlassChecklistScene } from '../presets/CornerGlassChecklistScene';
import { ChapterCornerStampScene } from '../presets/ChapterCornerStampScene';
import { SplitMetricBarsScene } from '../presets/SplitMetricBarsScene';
import { SplitFeedScene } from './SplitFeedScene';
import { NewspaperHighlightScene } from '../presets/NewspaperHighlightScene';
import { TimelineTrackerScene } from '../presets/TimelineTrackerScene';
import { BreakingNewsChyron } from '../presets/BreakingNewsChyron';
import { BigStatCounterScene } from '../presets/BigStatCounterScene';
import { PriceSurgeCard } from '../presets/PriceSurgeCard';
import { SurvivalHudBars } from '../presets/SurvivalHudBars';
import { ChapterTitleCard } from '../presets/ChapterTitleCard';
import { SplitComparisonScene } from '../presets/SplitComparisonScene';
import { CalloutSpotlightOverlay } from '../presets/CalloutSpotlightOverlay';
import { MapPinFlyoverScene } from '../presets/MapPinFlyoverScene';
import { ClockFlipCard } from '../presets/clocks/ClockFlipCard';
import { ClockAnalogSweep } from '../presets/clocks/ClockAnalogSweep';
import { ClockRadialArc } from '../presets/clocks/ClockRadialArc';
import { ClockSubwayLed } from '../presets/clocks/ClockSubwayLed';
import { ClockRollingDigits } from '../presets/clocks/ClockRollingDigits';
import { ClockCctvRec } from '../presets/clocks/ClockCctvRec';
import { DominoCascadeScene } from '../presets/DominoCascadeScene';
import { KineticCenterTitleScene } from '../presets/KineticCenterTitleScene';
import { ChatMessageThreadScene } from '../presets/ChatMessageThreadScene';
import { SplitChecklistScene } from '../presets/SplitChecklistScene';
import { FunnelDropVizScene } from '../presets/FunnelDropVizScene';
import { PayslipDeductionCardScene } from '../presets/PayslipDeductionCardScene';
import { EvidenceBoardStringsScene } from '../presets/EvidenceBoardStringsScene';
import { MilestoneLadderClimbScene } from '../presets/MilestoneLadderClimbScene';
import { RiskGaugeNeedleScene } from '../presets/RiskGaugeNeedleScene';
import { SplitBeforeAfterWipeScene } from '../presets/SplitBeforeAfterWipeScene';
import { ElevatorDispatchRouterScene } from '../presets/ElevatorDispatchRouterScene';
import {
  normalizeSurvivalHudItems,
  normalizeTimelineNodes,
  parseHoursElapsed,
} from '../../utils/presetPropSanitizer';
import { INSTALLED_PRESET_COMPONENTS } from '../../presets/installedPresetsComponents';
import { normalizePresetDisplayMode } from '../../utils/presetDisplayMode';
import { resolvePresetVisualSignature } from '../../utils/projectStyleProfile';
import { PresetDisplayModeWrapper } from './PresetDisplayModeWrapper';

export interface StoryboardPresetRendererProps {
  scene: ResolvedStoryboardScene;
  scenePreset: ScenePresetConfig;
  fps: number;
  styleProfile?: ResolvedProjectStyleProfile | null;
}

/**
 * Dispatcher generik yang menerjemahkan konfigurasi `scenePresets[]` dari `storyboard_effects.json`
 * ke komponen preset Remotion yang sesuai secara 100% Zero-Hardcode.
 */
export const StoryboardPresetRenderer: React.FC<StoryboardPresetRendererProps> = ({
  scene,
  scenePreset,
  fps,
  styleProfile = null,
}) => {
  const p = (scenePreset.props ?? {}) as Record<string, any>;
  const durationInFrames = Math.max(1, scene.durationInFrames);
  const bg = (p.backgroundAssetPath as string | undefined) || scene.assetPath;
  const displayMode = normalizePresetDisplayMode(scenePreset.displayMode);

  const renderPresetContent = (): React.ReactNode => {
    switch (scenePreset.presetId) {
    case 'split-dossier':
      return (
        <SplitDossierScene
          scene={scene}
          dossier={{
            sceneId: scene.id,
            endSceneId: scenePreset.endSceneId,
            theme: p.theme,
            topBadge: p.topBadge ?? 'DOSSIER',
            title: p.title ?? '',
            bullets: Array.isArray(p.bullets) ? p.bullets : [],
            bottomPill: p.bottomPill ?? '',
            bottomPillTriggerKeyword: p.bottomPillTriggerKeyword,
            bottomPillRevealFrame: p.bottomPillRevealFrame,
          }}
          fps={fps}
        />
      );

    case 'split-quote':
      return (
        <SplitQuoteScene
          scene={scene}
          quote={{
            sceneId: scene.id,
            endSceneId: scenePreset.endSceneId,
            theme: p.theme,
            topBadge: p.topBadge,
            quoteText: p.quoteText ?? '',
            attribution: p.attribution,
            particles: p.particles,
            dayCounter: p.dayCounter,
          }}
          fps={fps}
        />
      );

    case 'split-stat-quote':
      return (
        <SplitStatQuoteScene
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          spannedMedia={scene.spannedMedia}
          eyebrow={p.eyebrow ?? ''}
          bigStat={String(p.bigStat ?? '')}
          statSubtitle={p.statSubtitle}
          quoteText={p.quoteText ?? ''}
          attribution={p.attribution}
          cornerBadge={p.cornerBadge ?? p.topBadge}
          mediaSide={p.mediaSide === 'left' ? 'left' : (p.mediaSide === 'right' ? 'right' : styleProfile?.defaultMediaSide ?? 'right')}
          visualSignature={resolvePresetVisualSignature(p.visualSignature, styleProfile, 'tilted-storycard')}
          particles={p.particles ?? styleProfile?.defaultParticles ?? 'snow'}
          accentColor={p.accentColor ?? styleProfile?.accentColor ?? '#38bdf8'}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'corner-glass-checklist':
      return (
        <CornerGlassChecklistScene
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          spannedMedia={scene.spannedMedia}
          eyebrow={p.eyebrow}
          title={p.title ?? ''}
          corner={p.corner === 'top-right' ? 'top-right' : 'top-left'}
          items={Array.isArray(p.items) ? p.items : []}
          footerNote={p.footerNote}
          accentColor={p.accentColor ?? styleProfile?.accentColor ?? '#38bdf8'}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'chapter-corner-stamp':
      return (
        <ChapterCornerStampScene
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          spannedMedia={scene.spannedMedia}
          dayLabel={p.dayLabel ?? ''}
          title={p.title ?? ''}
          subtitle={p.subtitle}
          corner={p.corner === 'bottom-left' ? 'bottom-left' : 'top-left'}
          accentColor={p.accentColor ?? styleProfile?.accentColor ?? '#f59e0b'}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'split-metric-bars':
      return (
        <SplitMetricBarsScene
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          spannedMedia={scene.spannedMedia}
          eyebrow={p.eyebrow ?? ''}
          title={p.title ?? ''}
          bars={Array.isArray(p.bars) ? p.bars : []}
          bottomNote={p.bottomNote}
          cornerBadge={p.cornerBadge ?? p.topBadge}
          mediaSide={p.mediaSide === 'left' ? 'left' : (p.mediaSide === 'right' ? 'right' : styleProfile?.defaultMediaSide ?? 'right')}
          visualSignature={resolvePresetVisualSignature(p.visualSignature, styleProfile, 'editorial-clean')}
          particles={p.particles ?? styleProfile?.defaultParticles ?? 'none'}
          accentColor={p.accentColor ?? styleProfile?.accentColor ?? '#38bdf8'}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'split-feed':
      return (
        <SplitFeedScene
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          spannedMedia={scene.spannedMedia}
          cardMode={p.cardMode ?? 'social-feed'}
          contextIcon={p.contextIcon ?? '📱'}
          contextText={p.contextText ?? ''}
          sectionTitle={p.sectionTitle ?? 'BERANDA'}
          topBadge={p.topBadge ?? 'UPDATE'}
          accentColor={p.accentColor ?? '#f59e0b'}
          cards={Array.isArray(p.cards) ? p.cards : []}
          dismissedCard={p.dismissedCard}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'newspaper-highlight':
      return (
        <NewspaperHighlightScene
          backgroundAssetPath={bg}
          publication={p.publication ?? 'LAPORAN KHUSUS'}
          dateLabel={p.dateLabel ?? 'BERITA TERKINI'}
          headline={p.headline ?? ''}
          leadBefore={p.leadBefore ?? ''}
          highlightedClause={p.highlightedClause ?? ''}
          leadAfter={p.leadAfter ?? ''}
          highlightColor={p.highlightColor ?? '#facc15'}
          fps={fps}
        />
      );

    case 'timeline-tracker':
      return (
        <TimelineTrackerScene
          backgroundAssetPath={bg}
          spannedMedia={scene.spannedMedia}
          title={p.title ?? 'KRONOLOGI'}
          accentColor={p.accentColor ?? '#38bdf8'}
          nodes={normalizeTimelineNodes(p)}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'breaking-news-chyron':
      return (
        <BreakingNewsChyron
          backgroundAssetPath={bg}
          channelBadge={p.channelBadge ?? 'RADIO DARURAT'}
          frequencyLabel={p.frequencyLabel ?? 'FM 98.4'}
          headline={p.headline ?? ''}
          subHeadline={p.subHeadline ?? ''}
          tickerText={p.tickerText ?? ''}
          accentColor={p.accentColor ?? '#ef4444'}
          fps={fps}
        />
      );

    case 'big-stat-counter':
      return (
        <BigStatCounterScene
          backgroundAssetPath={bg}
          eyebrow={p.eyebrow ?? ''}
          fromValue={Number(p.fromValue ?? 0)}
          toValue={Number(p.toValue ?? 0)}
          unit={p.unit ?? ''}
          maxValue={Number(p.maxValue ?? Math.max(p.fromValue ?? 100, p.toValue ?? 100))}
          caption={p.caption ?? ''}
          accentColor={p.accentColor ?? '#f43f5e'}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'price-surge-card':
      return (
        <PriceSurgeCard
          backgroundAssetPath={bg}
          eyebrow={p.eyebrow ?? ''}
          itemLabel={p.itemLabel ?? ''}
          beforeValue={Number(p.beforeValue ?? 0)}
          afterValue={Number(p.afterValue ?? 0)}
          currencyPrefix={p.currencyPrefix ?? 'Rp'}
          surgeBadge={p.surgeBadge ?? '+100%'}
          caption={p.caption ?? ''}
          accentColor={p.accentColor ?? '#f43f5e'}
          fps={fps}
        />
      );

    case 'survival-hud-bars':
      return (
        <SurvivalHudBars
          backgroundAssetPath={bg}
          dayBadge={p.dayBadge ?? p.eyebrow ?? 'STATUS'}
          title={p.title ?? 'STATUS BERTAHAN HIDUP'}
          items={normalizeSurvivalHudItems(p)}
          fps={fps}
        />
      );

    case 'chapter-title-card':
      return (
        <ChapterTitleCard
          backgroundAssetPath={bg}
          chapterNumber={p.chapterNumber ?? '01'}
          eyebrow={p.eyebrow ?? ''}
          title={p.title ?? ''}
          subtitle={p.subtitle ?? ''}
          accentColor={p.accentColor ?? '#f59e0b'}
          fps={fps}
        />
      );

    case 'split-comparison': {
      const leftImg =
        p.left?.assetPath || scene.spannedMedia?.[0]?.assetPath || scene.assetPath;
      const rightImg =
        p.right?.assetPath ||
        scene.spannedMedia?.[scene.spannedMedia.length - 1]?.assetPath ||
        scene.assetPath;
      return (
        <SplitComparisonScene
          left={{
            assetPath: leftImg,
            tag: p.left?.tag ?? 'OPSI A',
            metric: p.left?.metric ?? '',
            headline: p.left?.headline ?? '',
            accentColor: p.left?.accentColor ?? '#38bdf8',
          }}
          right={{
            assetPath: rightImg,
            tag: p.right?.tag ?? 'OPSI B',
            metric: p.right?.metric ?? '',
            headline: p.right?.headline ?? '',
            accentColor: p.right?.accentColor ?? '#f43f5e',
          }}
          centerBadge={p.centerBadge ?? 'VS'}
          fps={fps}
        />
      );
    }

    case 'callout-spotlight':
      return (
        <CalloutSpotlightOverlay
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          targetX={Number(p.targetX ?? 960)}
          targetY={Number(p.targetY ?? 540)}
          labelX={Number(p.labelX ?? 1240)}
          labelY={Number(p.labelY ?? 260)}
          title={p.title ?? ''}
          subtitle={p.subtitle ?? ''}
          accentColor={p.accentColor ?? '#facc15'}
          fps={fps}
        />
      );

    case 'map-pin-flyover':
      return (
        <MapPinFlyoverScene
          title={p.title ?? ''}
          originLabel={p.originLabel ?? ''}
          destLabel={p.destLabel ?? ''}
          distanceLabel={p.distanceLabel ?? ''}
          accentColor={p.accentColor ?? '#38bdf8'}
          fps={fps}
        />
      );

    case 'clock-flip-card': {
      const parseClockTuple = (val: unknown, fallback: [string, string]): [string, string] => {
        if (Array.isArray(val) && val.length >= 2) {
          return [String(val[0]), String(val[1])];
        }
        if (typeof val === 'string' && val.includes(':')) {
          const [h, m] = val.split(':');
          return [h.trim().padStart(2, '0'), m.trim().padStart(2, '0')];
        }
        return fallback;
      };
      return (
        <ClockFlipCard
          backgroundAssetPath={bg}
          eyebrow={(p.eyebrow as string | undefined) || (p.topLabel as string | undefined)}
          fromTime={parseClockTuple(p.fromTime, ['23', '59'])}
          toTime={parseClockTuple(p.toTime, ['00', '00'])}
          caption={(p.caption as string | undefined) || (p.bottomLabel as string | undefined)}
          accentColor={p.accentColor}
          fps={fps}
        />
      );
    }

    case 'clock-analog-sweep':
      return (
        <ClockAnalogSweep
          backgroundAssetPath={bg}
          {...p}
          hoursElapsed={parseHoursElapsed(p.hoursElapsed, 6)}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'clock-radial-arc':
      return (
        <ClockRadialArc
          backgroundAssetPath={bg}
          headerTag={(p.headerTag as string | undefined) || (p.label as string | undefined)}
          displayMode={p.displayMode}
          startMinutes={p.startMinutes}
          endMinutes={p.endMinutes}
          fromPercent={p.fromPercent}
          toPercent={p.toPercent}
          centerSubLabel={p.centerSubLabel}
          footerLabel={(p.footerLabel as string | undefined) || (p.subText as string | undefined)}
          accentColor={p.accentColor}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'clock-subway-led':
      return <ClockSubwayLed backgroundAssetPath={bg} {...p} fps={fps} />;

    case 'clock-rolling-digits':
      return (
        <ClockRollingDigits
          backgroundAssetPath={bg}
          {...p}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'clock-cctv-rec':
      return <ClockCctvRec backgroundAssetPath={bg} {...p} fps={fps} />;

    case 'kinetic-center-title':
      return (
        <KineticCenterTitleScene
          backgroundAssetPath={bg}
          variant={p.variant}
          eyebrow={p.eyebrow}
          title={p.title ?? ''}
          subtitle={p.subtitle}
          accentColor={p.accentColor}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'domino-cascade':
      return (
        <DominoCascadeScene
          backgroundAssetPath={bg}
          eyebrow={p.eyebrow ?? 'EFEK DOMINO'}
          title={p.title ?? ''}
          steps={Array.isArray(p.steps) ? p.steps : []}
          bottomCallout={p.bottomCallout}
          accentColor={p.accentColor}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'chat-message-thread':
      return (
        <ChatMessageThreadScene
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          spannedMedia={scene.spannedMedia}
          headerTitle={p.headerTitle ?? 'OBROLAN'}
          headerSubtitle={p.headerSubtitle}
          topBadge={p.topBadge}
          accentColor={p.accentColor}
          messages={Array.isArray(p.messages) ? p.messages : []}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'split-checklist':
      return (
        <SplitChecklistScene
          assetPath={(p.assetPath as string | undefined) || scene.assetPath}
          spannedMedia={scene.spannedMedia}
          topBadge={p.topBadge}
          title={p.title ?? ''}
          items={Array.isArray(p.items) ? p.items : []}
          verdictLabel={p.verdictLabel}
          verdictTone={p.verdictTone}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'funnel-drop-viz':
      return (
        <FunnelDropVizScene
          backgroundAssetPath={bg}
          eyebrow={p.eyebrow}
          title={p.title ?? ''}
          stages={Array.isArray(p.stages) ? p.stages : []}
          bottomLabel={p.bottomLabel}
          accentColor={p.accentColor}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'payslip-deduction-card':
      return (
        <PayslipDeductionCardScene
          backgroundAssetPath={bg}
          eyebrow={p.eyebrow}
          title={p.title ?? ''}
          currencyPrefix={p.currencyPrefix}
          grossLabel={p.grossLabel}
          grossAmount={Number(p.grossAmount ?? 0)}
          deductions={Array.isArray(p.deductions) ? p.deductions : []}
          netLabel={p.netLabel}
          accentColor={p.accentColor}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    case 'evidence-board-strings':
      return (
        <EvidenceBoardStringsScene
          backgroundAssetPath={bg}
          title={p.title ?? ''}
          cards={Array.isArray(p.cards) ? p.cards : []}
          conclusionStamp={p.conclusionStamp ?? ''}
          accentColor={p.accentColor}
        />
      );

    case 'milestone-ladder-climb':
      return (
        <MilestoneLadderClimbScene
          backgroundAssetPath={bg}
          title={p.title ?? ''}
          steps={Array.isArray(p.steps) ? p.steps : []}
          caption={p.caption ?? ''}
          accentColor={p.accentColor}
        />
      );

    case 'risk-gauge-needle':
      return (
        <RiskGaugeNeedleScene
          backgroundAssetPath={bg}
          eyebrow={p.eyebrow ?? ''}
          fromPercent={Number(p.fromPercent ?? 0)}
          toPercent={Number(p.toPercent ?? 50)}
          zones={Array.isArray(p.zones) ? p.zones : undefined}
          statusBadge={p.statusBadge ?? ''}
          caption={p.caption ?? ''}
          accentColor={p.accentColor}
        />
      );

    case 'split-before-after-wipe':
      return (
        <SplitBeforeAfterWipeScene
          backgroundAssetPath={bg}
          before={p.before}
          after={p.after}
          deltaBadge={p.deltaBadge ?? ''}
          wipeDirection={p.wipeDirection}
        />
      );

    case 'elevator-dispatch-router':
      return (
        <ElevatorDispatchRouterScene
          backgroundAssetPath={bg}
          eyebrow={p.eyebrow}
          title={p.title ?? ''}
          floors={Array.isArray(p.floors) ? p.floors : []}
          footerCallout={p.footerCallout}
          accentColor={p.accentColor}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );

    default: {
      const CustomPresetComponent = INSTALLED_PRESET_COMPONENTS[scenePreset.presetId];
      if (!CustomPresetComponent) {
        return null;
      }
      return (
        <CustomPresetComponent
          {...p}
          backgroundAssetPath={p.backgroundAssetPath ?? bg}
          fps={fps}
          durationInFrames={durationInFrames}
        />
      );
    }
    }
  };

  const content = renderPresetContent();
  if (!content) {
    return null;
  }

  if (displayMode !== 'fullscreen') {
    const accent = typeof p.accentColor === 'string' && p.accentColor.trim() ? p.accentColor : '#f59e0b';
    return (
      <PresetDisplayModeWrapper
        scene={scene}
        displayMode={displayMode}
        accentColor={accent}
        fps={fps}
      >
        {content}
      </PresetDisplayModeWrapper>
    );
  }

  return <>{content}</>;
};
