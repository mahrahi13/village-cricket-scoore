import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { Match, Player, Team, Tournament } from '../types/vcl';
import {
  BroadcastSettingsDoc,
  InningsDoc,
  LiveScoreStateDoc,
  OverlayManualAnimationType,
  OverlayThemeId,
  subscribeBroadcastSettings,
  subscribeMatchDoc,
  subscribeMatchInnings,
  subscribeMatchScoreState,
  markMatchExistsInFirestore,
} from '../utils/firestoreService';
import {
  fallbackScoreStateFromMatch,
  readLocalBroadcastSettings,
  readLocalLiveSnapshot,
} from '../utils/liveSyncBridge';
import { VclLogo } from './VclLogo';
import {
  BowlerCardGraphic,
  CompactLowerThirdGraphic,
  FourAnimationGraphic,
  InningsBreakGraphic,
  MainScoreboardGraphic,
  MatchIntroGraphic,
  MatchResultGraphic,
  NoBallAnimationGraphic,
  OverCompleteGraphic,
  OverlayTemplateRenderer,
  PartnershipCardGraphic,
  PlayerCardGraphic,
  PlayerOfMatchGraphic,
  SixAnimationGraphic,
  SquadListGraphic,
  TossResultGraphic,
  VerticalScoreboardGraphic,
  VictoryCelebrationFx,
  WicketAnimationGraphic,
  DEFAULT_OVERLAY_CLIENT_OPTIONS,
  DEFAULT_OVERLAY_THEME,
  getEventDurationByMode,
  getOverlayAlertDurationMs,
  getOverlaySizeScale,
  isEventAnimationAllowed,
  isValidOverlayTemplateId,
  loadSeenAnimationIds,
  mergeSeenAnimationIds,
  normalizeAnimationType,
  normalizeOverlayThemeId,
  parseOverlayClientOptions,
  playOverlayCueSound,
  resolveEffectiveVisibility,
  resolveMatchResultDetails,
  resolveOverlayTemplate,
  resolveOverlayTheme,
  saveSeenAnimationIds,
  shouldTriggerOverlayAnimation,
  type OverlayAnimationEvent,
  type OverlayAnimationIntensity,
  type OverlayAnimationIntensityMode,
  type OverlayClientOptions,
  type OverlayPlacement,
  type OverlayRenderData,
  type OverlaySizeMode,
  type OverlayTemplateId,
  type OverlayVisibilityConfig,
} from './overlay';

interface ObsCanvasStageProps {
  data: OverlayRenderData;
  activeAlert: OverlayAnimationEvent | null;
  layoutOverride?: BroadcastSettingsDoc['layoutMode'];
  themeOverride?: OverlayThemeId;
  templateIdOverride?: OverlayTemplateId;
  visibilityOverride?: Partial<OverlayVisibilityConfig>;
  sizeOverride?: OverlaySizeMode;
  placementOverride?: OverlayPlacement;
  safeAreaOverride?: number;
  animationIntensityModeOverride?: OverlayAnimationIntensityMode;
  sponsorTextOverride?: string;
  intensityOverride?: OverlayAnimationIntensity;
  showSponsorOverride?: boolean;
  showRunRateOverride?: boolean;
  showRecentBallsOverride?: boolean;
  containerWidth?: number;
  containerHeight?: number;
  forceLandscape1920?: boolean;
  forcePortrait1080?: boolean;
  previewSwapTick?: number;
}

export const ObsCanvasStage: React.FC<ObsCanvasStageProps> = ({
  data,
  activeAlert,
  layoutOverride,
  themeOverride,
  templateIdOverride,
  visibilityOverride,
  sizeOverride,
  placementOverride,
  safeAreaOverride,
  animationIntensityModeOverride,
  sponsorTextOverride,
  intensityOverride = 'medium',
  showSponsorOverride,
  showRunRateOverride = true,
  showRecentBallsOverride = true,
  containerWidth,
  containerHeight,
  forceLandscape1920 = false,
  forcePortrait1080 = false,
  previewSwapTick = 0,
}) => {
  const effectiveLayout = layoutOverride ?? data.settings.layoutMode;
  const effectiveThemeId = themeOverride ?? data.settings.overlayTheme ?? DEFAULT_OVERLAY_THEME;
  const activeTheme = resolveOverlayTheme(effectiveThemeId);

  const rawTemplateId = templateIdOverride ?? data.settings.templateId;
  const resolvedTpl = resolveOverlayTemplate(
    isValidOverlayTemplateId(rawTemplateId) ? rawTemplateId : effectiveThemeId
  );
  const useCustomTemplateRenderer = true;

  const effectiveSize: OverlaySizeMode = sizeOverride ?? data.settings.overlaySize ?? 'normal';
  const effectivePlacement: OverlayPlacement =
    placementOverride ?? data.settings.overlayPlacement ?? 'center';
  const effectiveSafeArea = Math.max(
    0,
    Math.min(96, Math.round(safeAreaOverride ?? data.settings.safeAreaPx ?? 40))
  );
  const effectiveIntensityMode: OverlayAnimationIntensityMode =
    animationIntensityModeOverride ??
    data.settings.animationIntensity ??
    (intensityOverride === 'low' ? 'subtle' : 'standard');
  const effectiveSponsorText = sponsorTextOverride ?? data.settings.sponsorText ?? '';

  const effectiveVisibility: OverlayVisibilityConfig = useMemo(() => {
    const base = resolveEffectiveVisibility(
      visibilityOverride ?? (data.settings.visibilityFlags as Partial<OverlayVisibilityConfig> | undefined)
    );
    if (!showRunRateOverride) {
      base.showCurrentRunRate = false;
      base.showRequiredRunRate = false;
    }
    if (!showRecentBallsOverride) {
      base.showLastSixBalls = false;
      base.showCurrentOverBalls = false;
    }
    if (showSponsorOverride === false) {
      base.showTournamentLogo = false;
      base.showSponsorText = false;
    }
    return base;
  }, [
    data.settings.visibilityFlags,
    showRecentBallsOverride,
    showRunRateOverride,
    showSponsorOverride,
    visibilityOverride,
  ]);

  const themedData: OverlayRenderData = useMemo(
    () =>
      data.settings.overlayTheme === effectiveThemeId
        ? data
        : {
            ...data,
            settings: {
              ...data.settings,
              overlayTheme: effectiveThemeId,
            },
          },
    [data, effectiveThemeId]
  );

  const isVertical = effectiveLayout === '9:16';
  const isLowerThird = false;

  const usePortraitCanvas =
    forcePortrait1080 ||
    (!forceLandscape1920 &&
      isVertical &&
      typeof containerWidth === 'number' &&
      typeof containerHeight === 'number' &&
      containerHeight > containerWidth);

  const canvasW = usePortraitCanvas ? 1080 : 1920;
  const canvasH = usePortraitCanvas ? 1920 : 1080;

  const scale = useMemo(() => {
    if (!containerWidth || !containerHeight) return 1;
    return Math.min(containerWidth / canvasW, containerHeight / canvasH);
  }, [canvasH, canvasW, containerHeight, containerWidth]);

  // Avoid CSS transform: scale(1) layer rasterization blur when OBS runs at exact native 1920x1080
  const isExact1to1 = Math.abs(scale - 1) < 0.001;

  const { activeOverlayGraphic, showSponsorBanner } = themedData.settings;
  const effectiveShowSponsor =
    showSponsorOverride !== undefined ? showSponsorBanner && showSponsorOverride : showSponsorBanner;
  const isLowIntensity = effectiveIntensityMode === 'subtle' || intensityOverride === 'low';
  const sizeScale = getOverlaySizeScale(effectiveSize);


  const renderCenterGraphic = () => {
    if (activeAlert) {
      if (activeAlert.type === 'FOUR') {
        return <FourAnimationGraphic key={`anim-${activeAlert.eventId}`} data={themedData} />;
      }
      if (activeAlert.type === 'SIX') {
        return <SixAnimationGraphic key={`anim-${activeAlert.eventId}`} data={themedData} />;
      }
      if (activeAlert.type === 'NO_BALL') {
        return <NoBallAnimationGraphic key={`anim-${activeAlert.eventId}`} data={themedData} />;
      }
      if (activeAlert.type === 'WICKET') {
        return <WicketAnimationGraphic key={`anim-${activeAlert.eventId}`} data={themedData} />;
      }
      if (activeAlert.type === 'OVER_COMPLETE') {
        return <OverCompleteGraphic key={`anim-${activeAlert.eventId}`} data={themedData} />;
      }
      if (activeAlert.type === 'NEW_BOWLER') {
        return (
          <BowlerCardGraphic
            key={`anim-${activeAlert.eventId}`}
            data={themedData}
            kicker="NEW BOWLER INTO THE ATTACK"
            ignoreSpotlight
          />
        );
      }
      if (activeAlert.type === 'NEW_BATTER') {
        return (
          <PlayerCardGraphic
            key={`anim-${activeAlert.eventId}`}
            data={themedData}
            kicker="NEW BATTER AT THE CREASE"
            ignoreSpotlight
          />
        );
      }
      if (activeAlert.type === 'INNINGS_BREAK') {
        return <InningsBreakGraphic key={`anim-${activeAlert.eventId}`} data={themedData} />;
      }
      if (activeAlert.type === 'MATCH_RESULT') {
        return (
          <MatchResultGraphic
            key={`anim-${activeAlert.eventId}`}
            data={themedData}
            celebrationIntensity={isLowIntensity ? 'subtle' : 'full'}
            showProgressBar
            hideBackdropFx
          />
        );
      }
    }

    // Automatically show Innings Break card during the mid-match break if admin hasn't picked another card
    if (themedData.scoreState.status === 'INNINGS_BREAK' && activeOverlayGraphic === 'NONE') {
      return <InningsBreakGraphic key="auto-innings-break" data={themedData} />;
    }

    // Automatically show Champion Winner Card & celebration effects once match is COMPLETED
    if (
      (themedData.scoreState.status === 'COMPLETED' || themedData.match.status === 'COMPLETED') &&
      activeOverlayGraphic === 'NONE'
    ) {
      return (
        <MatchResultGraphic
          key="auto-match-result"
          data={themedData}
          celebrationIntensity="subtle"
          hideBackdropFx
        />
      );
    }

    switch (activeOverlayGraphic) {
      case 'MATCH_INTRO':
        return <MatchIntroGraphic key="card-match-intro" data={themedData} />;
      case 'TOSS':
        return <TossResultGraphic key="card-toss" data={themedData} />;
      case 'OVER_COMPLETE':
        return <OverCompleteGraphic key="card-over-complete" data={themedData} />;
      case 'INNINGS_BREAK':
        return <InningsBreakGraphic key="card-innings-break" data={themedData} />;
      case 'RESULT':
        return (
          <MatchResultGraphic
            key="card-result"
            data={themedData}
            celebrationIntensity="subtle"
            hideBackdropFx
          />
        );
      case 'POTM':
        return <PlayerOfMatchGraphic key="card-potm" data={themedData} />;
      case 'PLAYER_CARD':
        return <PlayerCardGraphic key="card-player" data={themedData} />;
      case 'BOWLER_CARD':
        return (
          <BowlerCardGraphic
            key="card-bowler"
            data={themedData}
            kicker="BOWLER SPOTLIGHT SUMMARY"
          />
        );
      case 'PARTNERSHIP':
        return <PartnershipCardGraphic key="card-partnership" data={themedData} />;
      case 'SQUAD_LIST':
        return <SquadListGraphic key="card-squad-list" data={themedData} />;
      default:
        return null;
    }
  };

  return (
    <div
      style={{
        width: `${isExact1to1 ? canvasW : canvasW * scale}px`,
        height: `${isExact1to1 ? canvasH : canvasH * scale}px`,
      }}
      className="relative overflow-hidden bg-transparent shrink-0"
    >
      <div
        data-testid="obs-canvas-stage"
        data-canvas={`${canvasW}x${canvasH}`}
        data-layout={effectiveLayout}
        data-theme={effectiveThemeId}
        data-template={useCustomTemplateRenderer ? resolvedTpl.id : 'legacy'}
        style={{
          width: `${canvasW}px`,
          height: `${canvasH}px`,
          padding: `${effectiveSafeArea}px`,
          ...(isExact1to1
            ? {}
            : {
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }),
          textRendering: 'geometricPrecision',
          WebkitFontSmoothing: 'antialiased',
        }}
        className="bg-transparent text-white relative flex flex-col justify-between pointer-events-none select-none antialiased"
      >
        {/* Full-canvas Victory Fireworks & Confetti layer scoped cleanly to 1920x1080/1080x1920 stage */}
        {(() => {
          const isWinAlert = activeAlert?.type === 'MATCH_RESULT';
          const isAutoWin =
            effectiveVisibility.showMatchResultCard &&
            (themedData.scoreState.status === 'COMPLETED' || themedData.match.status === 'COMPLETED') &&
            activeOverlayGraphic === 'NONE';
          const isResultCard = activeOverlayGraphic === 'RESULT' && !activeAlert;
          if (!isWinAlert && !isAutoWin && !isResultCard) return null;
          if (effectiveIntensityMode === 'off') return null;
          const res = resolveMatchResultDetails(themedData);
          if (res.outcomeKind !== 'WIN' && !isWinAlert) return null;
          return (
            <VictoryCelebrationFx
              primaryColor={res.winnerTeam?.primaryColor || activeTheme.primaryAccent}
              secondaryColor={res.winnerTeam?.secondaryColor || activeTheme.secondaryAccent}
              intensity={isWinAlert && !isLowIntensity ? 'full' : 'subtle'}
              className="z-0"
            />
          );
        })()}

        {/* Top Broadcast Bug & Format Tag */}
        <div className="relative z-10 flex items-start justify-between gap-6">
          {effectiveShowSponsor &&
          !isLowerThird &&
          (effectiveVisibility.showVclLogo ||
            effectiveVisibility.showTournamentLogo ||
            effectiveVisibility.showTournamentName ||
            (effectiveVisibility.showSponsorText && effectiveSponsorText)) ? (
            <div
              className={`inline-flex items-center gap-3.5 px-6 py-3 ${activeTheme.shapeClass} ${activeTheme.bugSurfaceClass}`}
            >
              {effectiveVisibility.showVclLogo && <VclLogo size={32} compact />}
              <div className="flex flex-col leading-tight">
                {(effectiveVisibility.showTournamentName || effectiveVisibility.showTournamentLogo) && (
                  <span
                    style={{ color: activeTheme.isLight ? '#0F172A' : activeTheme.primaryAccent }}
                    className="font-display text-2xl font-extrabold tracking-wide uppercase leading-none"
                  >
                    {themedData.tournament?.name ?? 'VILLAGE CRICKET LIVE'}
                  </span>
                )}
                {effectiveVisibility.showSponsorText && effectiveSponsorText && (
                  <span className="text-xs font-semibold tracking-wider uppercase opacity-85 mt-1">
                    {effectiveSponsorText}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3">
            {effectiveVisibility.showVenue && themedData.match.venue && (
              <div
                className={`px-4 py-2.5 ${activeTheme.shapeClass} ${activeTheme.bugSurfaceClass} text-sm font-semibold uppercase tracking-wide opacity-90`}
              >
                {themedData.match.venue}
              </div>
            )}
            {effectiveVisibility.showMatchStatus && (
              <div
                style={{ color: activeTheme.isLight ? '#B45309' : activeTheme.secondaryAccent }}
                className={`px-5 py-2.5 ${activeTheme.shapeClass} ${activeTheme.bugSurfaceClass} font-mono-tabular text-lg font-extrabold tracking-wider uppercase leading-none`}
              >
                {themedData.scoreState.status === 'LIVE' ? 'LIVE · ' : ''}
                {themedData.match.ballType} · {themedData.scoreState.oversPerInnings ?? themedData.match.overs} OV
              </div>
            )}
          </div>
        </div>

        {/* Center Stinger Animations & Broadcast Cards */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-6">
          <AnimatePresence mode="wait">{renderCenterGraphic()}</AnimatePresence>
        </div>

        {/* Bottom Scoreboard Graphic (25-Template Design Renderer OR Legacy Fallback) */}
        <div
          style={
            sizeScale !== 1
              ? {
                  transform: `scale(${sizeScale})`,
                  transformOrigin:
                    effectivePlacement === 'left'
                      ? 'bottom left'
                      : effectivePlacement === 'right'
                      ? 'bottom right'
                      : 'bottom center',
                }
              : undefined
          }
          className={`relative z-10 ${
            isVertical
              ? usePortraitCanvas
                ? 'w-full'
                : 'w-[608px] mx-auto'
              : 'w-full'
          }`}
        >
          <AnimatePresence mode="wait">
            {useCustomTemplateRenderer ? (
              <OverlayTemplateRenderer
                key={`tpl-${resolvedTpl.id}`}
                templateId={resolvedTpl.id}
                data={themedData}
                visibility={effectiveVisibility}
                activeAlert={activeAlert}
                sizeMode={effectiveSize}
                placement={effectivePlacement}
                sponsorText={effectiveSponsorText}
                animationIntensity={effectiveIntensityMode}
                isVertical={isVertical}
                previewSwapTick={previewSwapTick}
              />
            ) : isVertical ? (
              <VerticalScoreboardGraphic
                key="score-vertical"
                data={themedData}
                activeAlert={activeAlert}
                showRunRate={effectiveVisibility.showCurrentRunRate || effectiveVisibility.showRequiredRunRate}
                showRecentBalls={effectiveVisibility.showLastSixBalls || effectiveVisibility.showCurrentOverBalls}
              />
            ) : isLowerThird ? (
              <CompactLowerThirdGraphic
                key="score-lower-third"
                data={themedData}
                activeAlert={activeAlert}
                showRunRate={effectiveVisibility.showCurrentRunRate || effectiveVisibility.showRequiredRunRate}
                showRecentBalls={effectiveVisibility.showLastSixBalls || effectiveVisibility.showCurrentOverBalls}
              />
            ) : (
              <MainScoreboardGraphic
                key="score-main"
                data={themedData}
                activeAlert={activeAlert}
                showRunRate={effectiveVisibility.showCurrentRunRate || effectiveVisibility.showRequiredRunRate}
                showRecentBalls={effectiveVisibility.showLastSixBalls || effectiveVisibility.showCurrentOverBalls}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Optional subtle corner watermark (off by default) */}
        {effectiveVisibility.showWatermark && (
          <div className="absolute bottom-3 right-5 z-20 text-[13px] font-bold uppercase tracking-[0.22em] text-white/35">
            Village Cricket Live
          </div>
        )}
      </div>
    </div>
  );
};

interface ObsOverlayPageProps {
  match: Match;
  tournament?: Tournament;
  teams: Team[];
  players?: Player[];
}

export const ObsOverlayPage: React.FC<ObsOverlayPageProps> = ({
  match,
  tournament,
  teams,
  players = [],
}) => {
  const [liveMatch, setLiveMatch] = useState<Match>(match);
  useEffect(() => {
    setLiveMatch(match);
  }, [match]);

  const [scoreState, setScoreState] = useState<LiveScoreStateDoc>(() => {
    return readLocalLiveSnapshot(match.id)?.scoreState ?? fallbackScoreStateFromMatch(match);
  });

  const [inningsDocs, setInningsDocs] = useState<InningsDoc[]>([]);

  const [settings, setSettings] = useState<BroadcastSettingsDoc>(() => {
    return (
      readLocalBroadcastSettings(match.id) ?? {
        layoutMode: '16:9',
        activeOverlayGraphic: 'NONE',
        showSponsorBanner: true,
        overlayTheme: DEFAULT_OVERLAY_THEME,
      }
    );
  });

  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => {
    if (typeof window === 'undefined') return { w: 1920, h: 1080 };
    return { w: window.innerWidth, h: window.innerHeight };
  });

  // Track seen animation IDs in both memory and localStorage so refresh/reconnect never replays old stingers
  const seenIdsRef = useRef<string[]>(loadSeenAnimationIds(match.id));
  const initialScoreHydratedRef = useRef<boolean>(false);
  const initialSettingsHydratedRef = useRef<boolean>(false);
  const prevScoreStatusRef = useRef<LiveScoreStateDoc['status'] | null>(null);
  const alertTimerRef = useRef<number | undefined>(undefined);
  const alertQueueRef = useRef<OverlayAnimationEvent[]>([]);
  const activeAlertRef = useRef<OverlayAnimationEvent | null>(null);
  const [activeAlert, setActiveAlert] = useState<OverlayAnimationEvent | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const initialIds: string[] = [];
    if (scoreState.lastAnimationEventId) initialIds.push(scoreState.lastAnimationEventId);
    if (settings.manualAnimationEventId) initialIds.push(settings.manualAnimationEventId);
    if (initialIds.length > 0) {
      let merged = loadSeenAnimationIds(match.id);
      for (const id of initialIds) {
        merged = mergeSeenAnimationIds(merged, id);
      }
      seenIdsRef.current = merged;
      saveSeenAnimationIds(match.id, merged);
    }
    initialScoreHydratedRef.current = false;
    initialSettingsHydratedRef.current = false;
    prevScoreStatusRef.current = null;
    alertQueueRef.current = [];
    activeAlertRef.current = null;
    setActiveAlert(null);
    // Intentionally scoped to match.id transitions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.id]);

  const queryLayout = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('layout');
    if (param === 'lower-third') return 'LOWER_THIRD';
    if (param === '9:16') return '9:16';
    if (param === '16:9') return '16:9';
    return null;
  }, []);

  const queryTheme = useMemo<OverlayThemeId | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('theme');
    if (!param) return null;
    return normalizeOverlayThemeId(param);
  }, []);

  const queryTemplate = useMemo<OverlayTemplateId | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('template');
    if (!param || !isValidOverlayTemplateId(param)) return null;
    return param;
  }, []);

  const clientOptions = useMemo<OverlayClientOptions>(() => {
    if (typeof window === 'undefined') return DEFAULT_OVERLAY_CLIENT_OPTIONS;
    return parseOverlayClientOptions(window.location.search);
  }, []);

  const effectiveIntensity: OverlayAnimationIntensity = prefersReducedMotion
    ? 'low'
    : clientOptions.intensity;
  const effectiveIntensityRef = useRef<OverlayAnimationIntensity>(effectiveIntensity);
  effectiveIntensityRef.current = effectiveIntensity;

  const effectiveIntensityMode: OverlayAnimationIntensityMode = prefersReducedMotion
    ? 'subtle'
    : settings.animationIntensity ?? (clientOptions.intensity === 'low' ? 'subtle' : 'standard');
  const effectiveIntensityModeRef = useRef<OverlayAnimationIntensityMode>(effectiveIntensityMode);
  effectiveIntensityModeRef.current = effectiveIntensityMode;

  const settingsVisibilityRef = useRef<OverlayVisibilityConfig>(
    resolveEffectiveVisibility(settings.visibilityFlags as Partial<OverlayVisibilityConfig> | undefined)
  );
  settingsVisibilityRef.current = resolveEffectiveVisibility(
    settings.visibilityFlags as Partial<OverlayVisibilityConfig> | undefined
  );

  // Enforce true alpha transparency on document root for OBS Browser Source
  useEffect(() => {
    const prevHtmlBg = document.documentElement.style.background;
    const prevBodyBg = document.body.style.background;
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    return () => {
      document.documentElement.style.background = prevHtmlBg;
      document.body.style.background = prevBodyBg;
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const playNextQueuedAlert = () => {
    const next = alertQueueRef.current.shift() ?? null;
    activeAlertRef.current = next;
    setActiveAlert(next);
    if (!next) return;

    if (clientOptions.soundEnabled) {
      playOverlayCueSound(next.type);
    }

    const durationMs =
      getEventDurationByMode(next.type, effectiveIntensityModeRef.current) ||
      getOverlayAlertDurationMs(next.type, effectiveIntensityRef.current);
    alertTimerRef.current = window.setTimeout(() => {
      alertTimerRef.current = undefined;
      playNextQueuedAlert();
    }, durationMs);
  };

  const triggerAnimationIfNew = (
    eventId: string | undefined,
    rawType: string | undefined,
    isInitialHydration: boolean
  ) => {
    const type: OverlayManualAnimationType | undefined = normalizeAnimationType(rawType);
    if (!eventId) return;

    if (!shouldTriggerOverlayAnimation(eventId, seenIdsRef.current, isInitialHydration)) {
      const merged = mergeSeenAnimationIds(seenIdsRef.current, eventId);
      seenIdsRef.current = merged;
      saveSeenAnimationIds(match.id, merged);
      return;
    }

    if (!type) return;

    const merged = mergeSeenAnimationIds(seenIdsRef.current, eventId);
    seenIdsRef.current = merged;
    saveSeenAnimationIds(match.id, merged);

    // Gate playback by Group F toggles and animationIntensity mode
    if (
      !isEventAnimationAllowed(
        type,
        settingsVisibilityRef.current,
        effectiveIntensityModeRef.current
      )
    ) {
      return;
    }

    // Bounded sequential queue (max 3 pending; drop oldest on overflow) so rapid balls never cut off animations
    const incoming: OverlayAnimationEvent = { eventId, type };
    if (!activeAlertRef.current) {
      alertQueueRef.current.push(incoming);
      playNextQueuedAlert();
    } else {
      if (alertQueueRef.current.length >= 3) {
        alertQueueRef.current.shift();
      }
      alertQueueRef.current.push(incoming);
    }
  };

  useEffect(() => {
    let unsubScore: (() => void) | undefined;
    let unsubSettings: (() => void) | undefined;
    let unsubMatch: (() => void) | undefined;
    let unsubInnings: (() => void) | undefined;
    let cancelled = false;

    const startListeners = () => {
      if (cancelled) return;
      unsubMatch = subscribeMatchDoc(match.id, (nextMatch) => {
        if (nextMatch) setLiveMatch(nextMatch);
      });
      unsubInnings = subscribeMatchInnings(match.id, (rows) => {
        setInningsDocs(rows);
      });
      unsubScore = subscribeMatchScoreState(match.id, (next) => {
        if (!next) return;
        const isInitial = !initialScoreHydratedRef.current;
        const prevStatus = prevScoreStatusRef.current;
        initialScoreHydratedRef.current = true;
        prevScoreStatusRef.current = next.status;
        setScoreState(next);
        if (!isInitial && prevStatus !== 'COMPLETED' && next.status === 'COMPLETED') {
          triggerAnimationIfNew(`auto-win-${match.id}-v${next.version}`, 'MATCH_RESULT', false);
        } else {
          triggerAnimationIfNew(next.lastAnimationEventId, next.lastAnimationType, isInitial);
        }
      });
      unsubSettings = subscribeBroadcastSettings(match.id, (next) => {
        if (!next) return;
        const isInitial = !initialSettingsHydratedRef.current;
        initialSettingsHydratedRef.current = true;
        setSettings(next);
        triggerAnimationIfNew(next.manualAnimationEventId, next.manualAnimationType, isInitial);
      });
    };

    const attachIfPublished = async () => {
      // Fast path: when match is already marked published, subscribe immediately at 0ms
      // instead of waiting for a separate blocking getDoc round-trip.
      if (match.published === true) {
        markMatchExistsInFirestore(match.id);
        startListeners();
        return;
      }
      try {
        const matchSnap = await getDoc(doc(db, 'matches', match.id));
        if (cancelled || !matchSnap.exists() || matchSnap.data()?.published !== true) {
          return;
        }
        markMatchExistsInFirestore(match.id);
        startListeners();
      } catch {
        // Retry promptly on transient Firestore/network glitches
        if (!cancelled && !retryTimer) {
          retryTimer = window.setTimeout(() => {
            retryTimer = undefined;
            void attachIfPublished();
          }, 1000);
        }
      }
    };

    let retryTimer: number | undefined;
    void attachIfPublished();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === `vcl_live_snapshot_${match.id}` && e.newValue) {
        const snap = readLocalLiveSnapshot(match.id);
        if (snap) {
          const prevStatus = prevScoreStatusRef.current;
          prevScoreStatusRef.current = snap.scoreState.status;
          setScoreState(snap.scoreState);
          if (prevStatus && prevStatus !== 'COMPLETED' && snap.scoreState.status === 'COMPLETED') {
            triggerAnimationIfNew(`auto-win-${match.id}-v${snap.scoreState.version}`, 'MATCH_RESULT', false);
          } else {
            triggerAnimationIfNew(
              snap.scoreState.lastAnimationEventId,
              snap.scoreState.lastAnimationType,
              false
            );
          }
        }
      }
      if (e.key === `vcl_broadcast_settings_${match.id}` && e.newValue) {
        const nextSettings = readLocalBroadcastSettings(match.id);
        if (nextSettings) {
          setSettings(nextSettings);
          triggerAnimationIfNew(
            nextSettings.manualAnimationEventId,
            nextSettings.manualAnimationType,
            false
          );
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(`vcl_live_channel_${match.id}`);
        channel.onmessage = (event: MessageEvent) => {
          const msg = event.data as {
            kind?: string;
            snapshot?: { scoreState: LiveScoreStateDoc };
            settings?: BroadcastSettingsDoc;
          };
          if (msg?.kind === 'SCORE_SNAPSHOT' && msg.snapshot?.scoreState) {
            const prevStatus = prevScoreStatusRef.current;
            prevScoreStatusRef.current = msg.snapshot.scoreState.status;
            setScoreState(msg.snapshot.scoreState);
            if (prevStatus && prevStatus !== 'COMPLETED' && msg.snapshot.scoreState.status === 'COMPLETED') {
              triggerAnimationIfNew(
                `auto-win-${match.id}-v${msg.snapshot.scoreState.version}`,
                'MATCH_RESULT',
                false
              );
            } else {
              triggerAnimationIfNew(
                msg.snapshot.scoreState.lastAnimationEventId,
                msg.snapshot.scoreState.lastAnimationType,
                false
              );
            }
          } else if (msg?.kind === 'BROADCAST_SETTINGS' && msg.settings) {
            setSettings(msg.settings);
            triggerAnimationIfNew(
              msg.settings.manualAnimationEventId,
              msg.settings.manualAnimationType,
              false
            );
          }
        };
      }
    } catch {
      channel = null;
    }

    return () => {
      cancelled = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      unsubScore?.();
      unsubSettings?.();
      unsubMatch?.();
      unsubInnings?.();
      window.removeEventListener('storage', handleStorage);
      channel?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.id]);

  const teamA = teams.find((t) => t.id === liveMatch.teamAId);
  const teamB = teams.find((t) => t.id === liveMatch.teamBId);
  const battingTeam =
    teams.find((t) => t.id === (scoreState.battingTeamId ?? liveMatch.teamAId)) ?? teamA;
  const bowlingTeam =
    battingTeam?.id === teamA?.id ? teamB : teamA;

  const renderData: OverlayRenderData = useMemo(
    () => ({
      match: liveMatch,
      tournament,
      teamA,
      teamB,
      battingTeam,
      bowlingTeam,
      teams,
      players,
      scoreState,
      inningsDocs,
      settings,
    }),
    [
      battingTeam,
      bowlingTeam,
      inningsDocs,
      liveMatch,
      players,
      scoreState,
      settings,
      teamA,
      teamB,
      teams,
      tournament,
    ]
  );

  const resolvedThemeId = queryTheme ?? settings.overlayTheme ?? DEFAULT_OVERLAY_THEME;

  return (
    <div
      data-testid="obs-overlay-root"
      data-layout={queryLayout ?? settings.layoutMode}
      data-theme={resolvedThemeId}
      className="w-screen h-screen bg-transparent overflow-hidden flex items-center justify-center pointer-events-none"
    >
      <ObsCanvasStage
        data={renderData}
        activeAlert={activeAlert}
        layoutOverride={queryLayout ?? undefined}
        themeOverride={queryTheme ?? undefined}
        templateIdOverride={queryTemplate ?? undefined}
        intensityOverride={effectiveIntensity}
        animationIntensityModeOverride={effectiveIntensityMode}
        showSponsorOverride={clientOptions.showSponsorBug}
        showRunRateOverride={clientOptions.showRunRate}
        showRecentBallsOverride={clientOptions.showRecentBalls}
        containerWidth={viewportSize.w}
        containerHeight={viewportSize.h}
      />
    </div>
  );
};
