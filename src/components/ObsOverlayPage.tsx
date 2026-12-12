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
  subscribeBroadcastSettings,
  subscribeMatchDoc,
  subscribeMatchInnings,
  subscribeMatchScoreState,
} from '../utils/firestoreService';
import {
  fallbackScoreStateFromMatch,
  readLocalBroadcastSettings,
  readLocalLiveSnapshot,
} from '../utils/liveSyncBridge';
import { VclLogo } from './VclLogo';
import {
  CompactLowerThirdGraphic,
  FourAnimationGraphic,
  InningsBreakGraphic,
  MainScoreboardGraphic,
  MatchIntroGraphic,
  MatchResultGraphic,
  OverCompleteGraphic,
  PlayerOfMatchGraphic,
  SixAnimationGraphic,
  TossResultGraphic,
  VerticalScoreboardGraphic,
  WicketAnimationGraphic,
  loadSeenAnimationIds,
  mergeSeenAnimationIds,
  normalizeAnimationType,
  saveSeenAnimationIds,
  shouldTriggerOverlayAnimation,
  type OverlayAnimationEvent,
  type OverlayRenderData,
} from './overlay';

interface ObsCanvasStageProps {
  data: OverlayRenderData;
  activeAlert: OverlayAnimationEvent | null;
  layoutOverride?: BroadcastSettingsDoc['layoutMode'];
  containerWidth?: number;
  containerHeight?: number;
  forceLandscape1920?: boolean;
}

export const ObsCanvasStage: React.FC<ObsCanvasStageProps> = ({
  data,
  activeAlert,
  layoutOverride,
  containerWidth,
  containerHeight,
  forceLandscape1920 = false,
}) => {
  const effectiveLayout = layoutOverride ?? data.settings.layoutMode;
  const isVertical = effectiveLayout === '9:16';
  const isLowerThird = effectiveLayout === 'LOWER_THIRD';

  const usePortraitCanvas =
    !forceLandscape1920 &&
    isVertical &&
    typeof containerWidth === 'number' &&
    typeof containerHeight === 'number' &&
    containerHeight > containerWidth;

  const canvasW = usePortraitCanvas ? 1080 : 1920;
  const canvasH = usePortraitCanvas ? 1920 : 1080;

  const scale = useMemo(() => {
    if (!containerWidth || !containerHeight) return 1;
    return Math.min(containerWidth / canvasW, containerHeight / canvasH);
  }, [canvasH, canvasW, containerHeight, containerWidth]);

  const { activeOverlayGraphic, showSponsorBanner } = data.settings;

  const renderCenterGraphic = () => {
    if (activeAlert) {
      if (activeAlert.type === 'FOUR') {
        return <FourAnimationGraphic key={`anim-${activeAlert.eventId}`} data={data} />;
      }
      if (activeAlert.type === 'SIX') {
        return <SixAnimationGraphic key={`anim-${activeAlert.eventId}`} data={data} />;
      }
      if (activeAlert.type === 'WICKET') {
        return <WicketAnimationGraphic key={`anim-${activeAlert.eventId}`} data={data} />;
      }
      if (activeAlert.type === 'OVER_COMPLETE') {
        return <OverCompleteGraphic key={`anim-${activeAlert.eventId}`} data={data} />;
      }
    }

    switch (activeOverlayGraphic) {
      case 'MATCH_INTRO':
        return <MatchIntroGraphic key="card-match-intro" data={data} />;
      case 'TOSS':
        return <TossResultGraphic key="card-toss" data={data} />;
      case 'OVER_COMPLETE':
        return <OverCompleteGraphic key="card-over-complete" data={data} />;
      case 'INNINGS_BREAK':
        return <InningsBreakGraphic key="card-innings-break" data={data} />;
      case 'RESULT':
        return <MatchResultGraphic key="card-result" data={data} />;
      case 'POTM':
        return <PlayerOfMatchGraphic key="card-potm" data={data} />;
      default:
        return null;
    }
  };

  return (
    <div
      style={{
        width: `${canvasW * scale}px`,
        height: `${canvasH * scale}px`,
      }}
      className="relative overflow-hidden bg-transparent shrink-0"
    >
      <div
        data-testid="obs-canvas-stage"
        data-canvas={`${canvasW}x${canvasH}`}
        data-layout={effectiveLayout}
        style={{
          width: `${canvasW}px`,
          height: `${canvasH}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="bg-transparent text-white relative flex flex-col justify-between p-10 pointer-events-none select-none"
      >
        {/* Top Broadcast Bug & Format Tag */}
        <div className="flex items-start justify-between gap-6">
          {showSponsorBanner && !isLowerThird ? (
            <div className="inline-flex items-center gap-3.5 px-5 py-2.5 rounded-xl bg-[#071426]/92 border border-white/20 shadow-2xl">
              <VclLogo size={26} compact />
              <span className="font-display text-base font-bold tracking-wide text-[#00D9FF] uppercase">
                {data.tournament?.name ?? 'VILLAGE CRICKET LIVE'}
              </span>
            </div>
          ) : (
            <div />
          )}

          <div className="px-4 py-2 rounded-xl bg-[#071426]/92 border border-[#FF8A24]/45 font-mono-tabular text-sm font-bold text-[#FF8A24] tracking-wider uppercase shadow-xl">
            {data.match.ballType} · {data.scoreState.oversPerInnings ?? data.match.overs} OV
          </div>
        </div>

        {/* Center Stinger Animations & Broadcast Cards */}
        <div className="flex-1 flex items-center justify-center px-6">
          <AnimatePresence mode="wait">{renderCenterGraphic()}</AnimatePresence>
        </div>

        {/* Bottom Scoreboard Graphic (Main 16:9 / Compact Lower-Third / Vertical 9:16) */}
        <div
          className={
            isVertical
              ? usePortraitCanvas
                ? 'w-full'
                : 'w-[608px] mx-auto'
              : 'w-full'
          }
        >
          <AnimatePresence mode="wait">
            {isVertical ? (
              <VerticalScoreboardGraphic key="score-vertical" data={data} />
            ) : isLowerThird ? (
              <CompactLowerThirdGraphic key="score-lower-third" data={data} />
            ) : (
              <MainScoreboardGraphic key="score-main" data={data} />
            )}
          </AnimatePresence>
        </div>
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
  const alertTimerRef = useRef<number | undefined>(undefined);
  const [activeAlert, setActiveAlert] = useState<OverlayAnimationEvent | null>(null);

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

    if (alertTimerRef.current) {
      window.clearTimeout(alertTimerRef.current);
    }
    setActiveAlert({ eventId, type });
    alertTimerRef.current = window.setTimeout(() => {
      setActiveAlert(null);
    }, 3600);
  };

  useEffect(() => {
    let unsubScore: (() => void) | undefined;
    let unsubSettings: (() => void) | undefined;
    let unsubMatch: (() => void) | undefined;
    let unsubInnings: (() => void) | undefined;
    let cancelled = false;

    const attachIfPublished = async () => {
      try {
        const matchSnap = await getDoc(doc(db, 'matches', match.id));
        if (cancelled || !matchSnap.exists() || matchSnap.data()?.published !== true) {
          return;
        }
        unsubMatch = subscribeMatchDoc(match.id, (nextMatch) => {
          if (nextMatch) setLiveMatch(nextMatch);
        });
        unsubInnings = subscribeMatchInnings(match.id, (rows) => {
          setInningsDocs(rows);
        });
        unsubScore = subscribeMatchScoreState(match.id, (next) => {
          if (!next) return;
          const isInitial = !initialScoreHydratedRef.current;
          initialScoreHydratedRef.current = true;
          setScoreState(next);
          triggerAnimationIfNew(next.lastAnimationEventId, next.lastAnimationType, isInitial);
        });
        unsubSettings = subscribeBroadcastSettings(match.id, (next) => {
          if (!next) return;
          const isInitial = !initialSettingsHydratedRef.current;
          initialSettingsHydratedRef.current = true;
          setSettings(next);
          triggerAnimationIfNew(next.manualAnimationEventId, next.manualAnimationType, isInitial);
        });
      } catch {
        // Fallback to local snapshot updates when Firestore isn't seeded yet
      }
    };

    void attachIfPublished();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === `vcl_live_snapshot_${match.id}` && e.newValue) {
        const snap = readLocalLiveSnapshot(match.id);
        if (snap) {
          setScoreState(snap.scoreState);
          triggerAnimationIfNew(
            snap.scoreState.lastAnimationEventId,
            snap.scoreState.lastAnimationType,
            false
          );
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

    return () => {
      cancelled = true;
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      unsubScore?.();
      unsubSettings?.();
      unsubMatch?.();
      unsubInnings?.();
      window.removeEventListener('storage', handleStorage);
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

  return (
    <div
      data-testid="obs-overlay-root"
      data-layout={queryLayout ?? settings.layoutMode}
      className="w-screen h-screen bg-transparent overflow-hidden flex items-center justify-center pointer-events-none"
    >
      <ObsCanvasStage
        data={renderData}
        activeAlert={activeAlert}
        layoutOverride={queryLayout ?? undefined}
        containerWidth={viewportSize.w}
        containerHeight={viewportSize.h}
      />
    </div>
  );
};
