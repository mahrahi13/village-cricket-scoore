import React, { useEffect, useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart2,
  Check,
  Copy,
  Crown,
  MapPin,
  Trophy,
  WifiOff,
} from 'lucide-react';
import { motion } from 'motion/react';
import { VictoryCelebrationFx } from './overlay/VictoryCelebrationFx';
import { db } from '../firebase';
import { Match, Team, Tournament } from '../types/vcl';
import {
  DeliveryDoc,
  InningsDoc,
  LiveScoreStateDoc,
  subscribeMatchDeliveries,
  subscribeMatchDoc,
  subscribeMatchInnings,
  subscribeMatchScoreState,
} from '../utils/firestoreService';
import {
  fallbackScoreStateFromMatch,
  readLocalLiveSnapshot,
  readPublicMatchCache,
  savePublicMatchCache,
} from '../utils/liveSyncBridge';
import { computeTournamentAnalyticsStandings } from '../utils/tournamentAnalytics';
import { EngineState } from '../utils/cricketEngine';
import {
  PublicInningsScorecard,
  buildPublicScorecards,
} from '../utils/publicScorecard';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { TeamCrest, VclLogo } from './VclLogo';

interface PublicLivePageProps {
  match: Match;
  tournament?: Tournament;
  teams: Team[];
  matches?: Match[];
  mode?: 'live' | 'scorecard';
  onBackHome: () => void;
  onOpenLiveHub: () => void;
  onOpenMatchLive: (matchId: string) => void;
  onOpenMatchScorecard: (matchId: string) => void;
  onOpenTournament?: (tournamentId: string) => void;
}

type PublicTab = 'scorecard' | 'deliveries' | 'standings';

export const PublicLivePage: React.FC<PublicLivePageProps> = ({
  match,
  tournament,
  teams,
  matches,
  mode = 'live',
  onBackHome,
  onOpenLiveHub,
  onOpenMatchLive,
  onOpenMatchScorecard,
  onOpenTournament,
}) => {
  const [activeTab, setActiveTab] = useState<PublicTab>('scorecard');
  const [selectedInnings, setSelectedInnings] = useState<'ALL' | 1 | 2>(
    mode === 'scorecard' ? 'ALL' : 1
  );
  const [copied, setCopied] = useState(false);
  const { t, lang } = useLanguage();

  const [liveMatch, setLiveMatch] = useState<Match>(match);
  useEffect(() => {
    setLiveMatch(match);
  }, [match]);

  useEffect(() => {
    if (mode === 'scorecard') {
      setActiveTab('scorecard');
      setSelectedInnings('ALL');
    }
  }, [mode, match.id]);

  const [scoreState, setScoreState] = useState<LiveScoreStateDoc>(() => {
    const local = readLocalLiveSnapshot(match.id)?.scoreState;
    const cached = readPublicMatchCache(match.id)?.scoreState;
    return local ?? cached ?? fallbackScoreStateFromMatch(match);
  });

  const [localEngine, setLocalEngine] = useState<EngineState | undefined>(() => {
    return readLocalLiveSnapshot(match.id)?.engineState;
  });

  const [deliveries, setDeliveries] = useState<DeliveryDoc[]>(() => {
    return readPublicMatchCache(match.id)?.deliveries ?? [];
  });

  const [inningsDocs, setInningsDocs] = useState<InningsDoc[]>(() => {
    return readPublicMatchCache(match.id)?.inningsDocs ?? [];
  });

  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let unsubMatch: (() => void) | undefined;
    let unsubScore: (() => void) | undefined;
    let unsubDel: (() => void) | undefined;
    let unsubInn: (() => void) | undefined;
    let cancelled = false;

    const attachIfPublished = async () => {
      try {
        const matchSnap = await getDoc(doc(db, 'matches', match.id));
        if (cancelled || !matchSnap.exists() || matchSnap.data()?.published !== true) {
          return;
        }
        setIsRealtimeConnected(true);
        unsubMatch = subscribeMatchDoc(match.id, (nextMatch) => {
          if (nextMatch) setLiveMatch(nextMatch);
        });
        unsubScore = subscribeMatchScoreState(match.id, (next) => {
          if (next) {
            setScoreState(next);
            const prevCache = readPublicMatchCache(match.id);
            savePublicMatchCache(match.id, {
              scoreState: next,
              deliveries: prevCache?.deliveries,
              inningsDocs: prevCache?.inningsDocs,
              cachedAtIso: new Date().toISOString(),
            });
          }
        });
        unsubDel = subscribeMatchDeliveries(match.id, (rows) => {
          setDeliveries(rows);
          const prevCache = readPublicMatchCache(match.id);
          savePublicMatchCache(match.id, {
            scoreState: prevCache?.scoreState,
            deliveries: rows,
            inningsDocs: prevCache?.inningsDocs,
            cachedAtIso: new Date().toISOString(),
          });
        });
        unsubInn = subscribeMatchInnings(match.id, (rows) => {
          setInningsDocs(rows);
          const prevCache = readPublicMatchCache(match.id);
          savePublicMatchCache(match.id, {
            scoreState: prevCache?.scoreState,
            deliveries: prevCache?.deliveries,
            inningsDocs: rows,
            cachedAtIso: new Date().toISOString(),
          });
        });
      } catch {
        // Fallback cleanly to local snapshot / offline cache when Firestore is offline or unseeded
      }
    };

    void attachIfPublished();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === `vcl_live_snapshot_${match.id}` && e.newValue) {
        const snap = readLocalLiveSnapshot(match.id);
        if (snap) {
          setScoreState(snap.scoreState);
          setLocalEngine(snap.engineState);
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      cancelled = true;
      unsubMatch?.();
      unsubScore?.();
      unsubDel?.();
      unsubInn?.();
      window.removeEventListener('storage', handleStorage);
    };
  }, [match.id]);

  // Keep active innings selected automatically in live mode when switching to 2nd innings
  useEffect(() => {
    if (mode === 'live') {
      setSelectedInnings(scoreState.inningsNumber);
    }
  }, [mode, scoreState.inningsNumber]);

  const teamA = useMemo(
    () => teams.find((t) => t.id === liveMatch.teamAId),
    [teams, liveMatch.teamAId]
  );
  const teamB = useMemo(
    () => teams.find((t) => t.id === liveMatch.teamBId),
    [teams, liveMatch.teamBId]
  );
  const battingTeam = useMemo(
    () =>
      teams.find((t) => t.id === (scoreState.battingTeamId ?? liveMatch.teamAId)) ?? teamA,
    [teams, scoreState.battingTeamId, liveMatch.teamAId, teamA]
  );

  const standings = useMemo(
    () =>
      tournament
        ? computeTournamentAnalyticsStandings({
            tournament,
            tournamentId: tournament.id,
            teams,
            matches: matches ?? [liveMatch],
          })
        : [],
    [teams, tournament, matches, liveMatch]
  );

  const scorecards: PublicInningsScorecard[] = useMemo(
    () =>
      buildPublicScorecards({
        match: liveMatch,
        scoreState,
        deliveries,
        inningsDocs,
        localEngine,
      }),
    [liveMatch, scoreState, deliveries, inningsDocs, localEngine]
  );

  const activeScorecard = useMemo(
    () =>
      scorecards.find((sc) => sc.inningsNumber === scoreState.inningsNumber) ??
      scorecards[scorecards.length - 1],
    [scorecards, scoreState.inningsNumber]
  );

  const visibleScorecards = useMemo(() => {
    if (mode === 'scorecard' || selectedInnings === 'ALL') {
      return scorecards;
    }
    const found = scorecards.find((sc) => sc.inningsNumber === selectedInnings);
    return found ? [found] : scorecards;
  }, [mode, scorecards, selectedInnings]);

  const currentBatters = useMemo(() => {
    if (!activeScorecard) return [];
    const creaseNames = [scoreState.strikerName, scoreState.nonStrikerName].filter(
      (n): n is string => Boolean(n)
    );
    if (creaseNames.length > 0) {
      const matched = creaseNames
        .map((name) => activeScorecard.batters.find((b) => b.name === name))
        .filter((b): b is NonNullable<typeof b> => Boolean(b));
      if (matched.length > 0) return matched;
    }
    const notOut = activeScorecard.batters.filter((b) => !b.isOut);
    if (notOut.length > 0) return notOut.slice(0, 2);
    return activeScorecard.batters.slice(0, 2);
  }, [activeScorecard, scoreState.strikerName, scoreState.nonStrikerName]);

  const currentBowler = useMemo(() => {
    if (scoreState.bowlerName && activeScorecard) {
      const matched = activeScorecard.bowlers.find((b) => b.name === scoreState.bowlerName);
      if (matched) return matched;
    }
    if (activeScorecard && activeScorecard.bowlers.length > 0) {
      return activeScorecard.bowlers[activeScorecard.bowlers.length - 1];
    }
    return undefined;
  }, [activeScorecard, scoreState.bowlerName]);

  const totalOvers = scoreState.oversPerInnings ?? localEngine?.oversPerInnings ?? liveMatch.overs;
  const ballsRemaining = Math.max(0, totalOvers * 6 - scoreState.legalBalls);
  const runsNeeded =
    scoreState.targetRuns !== undefined
      ? Math.max(0, scoreState.targetRuns - scoreState.runs)
      : undefined;

  const displayDeliveries = useMemo(() => {
    if (deliveries.length > 0) return deliveries;
    if (localEngine && localEngine.deliveries.length > 0) {
      return [...localEngine.deliveries].reverse().map((d) => ({
        deliveryId: d.deliveryId,
        eventId: d.eventId,
        inningsNumber: d.inningsNumber,
        overNumber: d.overNumber,
        ballInOver: d.ballInOver,
        strikerName: d.strikerName,
        nonStrikerName: d.nonStrikerName,
        bowlerName: d.bowlerName,
        runsBat: d.runsBat,
        extraType: d.extraType,
        extraRuns: d.extraRuns,
        isLegalDelivery: d.isLegalDelivery,
        isWicket: d.isWicket,
        dismissalType: d.dismissalType,
        label: d.label,
      }));
    }
    return [];
  }, [deliveries, localEngine]);

  const handleCopyShareLink = async () => {
    const sharePath =
      mode === 'scorecard' ? `/scorecard/${liveMatch.id}` : `/live/${liveMatch.id}`;
    const shareUrl = `${window.location.origin}${sharePath}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div
      data-testid={mode === 'scorecard' ? 'public-scorecard-page' : 'public-live-page'}
      className="min-h-screen bg-[#071426] text-white flex flex-col"
    >
      {/* Compact Sticky Header (< 56px, read-only public navigation) */}
      <header className="sticky top-0 z-30 h-14 bg-[#071426]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-full flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenLiveHub}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('allMatchesBtn')}</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Village Cricket Live Home"
              className="cursor-pointer shrink-0"
            >
              <VclLogo size={24} compact />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#00D9FF]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {copied ? t('copiedUrl') : t('shareLink')}
              </span>
            </button>
            <button
              type="button"
              data-testid="toggle-live-scorecard-route"
              onClick={() =>
                mode === 'scorecard'
                  ? onOpenMatchLive(liveMatch.id)
                  : onOpenMatchScorecard(liveMatch.id)
              }
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>
                {mode === 'scorecard'
                  ? lang === 'bn'
                    ? 'লাইভ সেন্টার'
                    : 'Live Center'
                  : lang === 'bn'
                    ? 'পূর্ণ স্কোরকার্ড'
                    : 'Full Scorecard'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* Hero Scoreboard Card */}
        <section className="p-4 sm:p-6 rounded-2xl bg-[#10233D] border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="public-match-status"
                className={`font-bold ${
                  scoreState.status === 'LIVE'
                    ? 'text-[#FF8A24]'
                    : scoreState.status === 'COMPLETED'
                      ? 'text-slate-200'
                      : 'text-[#00D9FF]'
                }`}
              >
                {scoreState.status.replace('_', ' ')}
              </span>
              <span aria-hidden="true">·</span>
              <span>{tournament?.name ?? 'VCL Match Center'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {liveMatch.ballType} ({liveMatch.format})
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 text-slate-300">
              {!isOnline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-[#FF8A24]" />
                  <span>Offline Cached View</span>
                </>
              ) : (
                <>
                  <Activity className="w-3.5 h-3.5 text-[#00D9FF]" />
                  <span>
                    {isRealtimeConnected ? 'Firestore Realtime Sync' : 'Live Match Preview'}
                  </span>
                </>
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-7 space-y-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                {liveMatch.matchNumber}
              </h1>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                {teamA && (
                  <div className="flex items-center gap-2.5">
                    <TeamCrest
                      shortCode={teamA.shortCode}
                      primaryColor={teamA.primaryColor}
                      secondaryColor={teamA.secondaryColor}
                      logoUrl={teamA.logoUrl}
                      size="md"
                    />
                    <span className="text-sm sm:text-base font-semibold text-white">
                      {teamA.name}
                    </span>
                  </div>
                )}
                <span className="text-xs text-slate-400 font-bold">VS</span>
                {teamB && (
                  <div className="flex items-center gap-2.5">
                    <TeamCrest
                      shortCode={teamB.shortCode}
                      primaryColor={teamB.primaryColor}
                      secondaryColor={teamB.secondaryColor}
                      logoUrl={teamB.logoUrl}
                      size="md"
                    />
                    <span className="text-sm sm:text-base font-semibold text-white">
                      {teamB.name}
                    </span>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-300 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#00D9FF] mt-0.5 shrink-0" />
                <span>
                  {liveMatch.venue} · {liveMatch.tossSummary}
                </span>
              </p>

              {/* Match Result Winner Card & Celebration Animation */}
              {(liveMatch.resultSummary ||
                liveMatch.playerOfMatch ||
                scoreState.status === 'COMPLETED') &&
                (() => {
                  const winningTeam =
                    (liveMatch.winnerTeamId
                      ? liveMatch.winnerTeamId === teamA?.id
                        ? teamA
                        : liveMatch.winnerTeamId === teamB?.id
                          ? teamB
                          : undefined
                      : undefined) ??
                    (liveMatch.resultSummary && teamA && liveMatch.resultSummary.toLowerCase().includes(teamA.name.toLowerCase())
                      ? teamA
                      : liveMatch.resultSummary && teamB && liveMatch.resultSummary.toLowerCase().includes(teamB.name.toLowerCase())
                        ? teamB
                        : undefined);

                  return (
                    <motion.div
                      data-testid="public-match-result"
                      initial={{ opacity: 0, scale: 0.96, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="relative overflow-hidden p-4 rounded-xl border border-amber-400/50 bg-gradient-to-br from-amber-500/15 via-[#091830] to-[#071426] space-y-2.5"
                    >
                      {winningTeam && (
                        <VictoryCelebrationFx
                          primaryColor={winningTeam.primaryColor}
                          secondaryColor={winningTeam.secondaryColor}
                          intensity="subtle"
                        />
                      )}
                      <div className="relative z-10 flex items-center gap-3">
                        {winningTeam ? (
                          <div className="relative shrink-0">
                            <TeamCrest
                              shortCode={winningTeam.shortCode}
                              primaryColor={winningTeam.primaryColor}
                              secondaryColor={winningTeam.secondaryColor}
                              logoUrl={winningTeam.logoUrl}
                              size="md"
                            />
                            <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-amber-400 text-[#1A1002] flex items-center justify-center shadow">
                              <Crown className="w-3 h-3" />
                            </span>
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                            <Trophy className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                            {winningTeam ? 'Match Winner · Champions' : 'Official Match Result'}
                          </p>
                          <p className="text-sm sm:text-base font-extrabold text-white leading-snug">
                            {liveMatch.resultSummary || `${winningTeam?.name ?? 'Match Complete'} win!`}
                          </p>
                        </div>
                      </div>

                      {liveMatch.playerOfMatch && (
                        <p className="relative z-10 pt-2 border-t border-white/10 text-xs font-semibold text-[#00D9FF] flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          <span>Player of the Match: {liveMatch.playerOfMatch}</span>
                        </p>
                      )}
                    </motion.div>
                  );
                })()}
            </div>

            {/* Live Score Panel */}
            <div className="md:col-span-5 p-4 rounded-xl bg-[#071426] border border-[#00D9FF]/35 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#00D9FF] truncate">
                  {localEngine?.isSuperOver ? 'Super Over · ' : ''}Innings{' '}
                  {scoreState.inningsNumber} · {battingTeam?.name ?? 'Batting'}
                </span>
                {activeScorecard && (
                  <span className="font-mono-tabular text-slate-300 shrink-0">
                    P&apos;ship {activeScorecard.partnership.runs} (
                    {activeScorecard.partnership.balls})
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-2.5">
                <span
                  data-testid="public-hero-score"
                  className="font-mono-tabular text-4xl sm:text-5xl font-bold text-white leading-none"
                >
                  {scoreState.runs}/{scoreState.wickets}
                </span>
                <span className="font-mono-tabular text-base sm:text-lg text-slate-300">
                  ({scoreState.oversDisplay}/{totalOvers} ov)
                </span>
              </div>

              <div className="font-mono-tabular text-xs text-slate-300 space-y-0.5 pt-1">
                <p>
                  CRR <strong className="text-white">{scoreState.currentRunRate.toFixed(2)}</strong>
                  {scoreState.requiredRunRate !== undefined
                    ? ` · RRR ${scoreState.requiredRunRate.toFixed(2)}`
                    : ''}
                </p>
                {scoreState.targetRuns !== undefined && runsNeeded !== undefined && (
                  <p className="text-[#FF8A24] font-semibold">
                    Target {scoreState.targetRuns} · Need {runsNeeded} runs from {ballsRemaining}{' '}
                    balls
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Current Batters, Current Bowler, & Partnership Live Strip */}
          {scoreState.status !== 'UPCOMING' && (
            <div
              data-testid="public-live-crease"
              className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-white/10"
            >
              <div className="md:col-span-6 p-3.5 rounded-xl bg-[#071426] border border-white/10 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                  <span>CURRENT BATTERS</span>
                  {activeScorecard && (
                    <span className="font-mono-tabular text-[#00D9FF]">
                      Partnership: {activeScorecard.partnership.runs} (
                      {activeScorecard.partnership.balls})
                    </span>
                  )}
                </div>
                {currentBatters.length === 0 ? (
                  <p className="text-xs text-slate-400">Waiting for batters at the crease.</p>
                ) : (
                  <div className="space-y-1.5 font-mono-tabular text-xs sm:text-sm">
                    {currentBatters.map((b) => (
                      <div key={b.name} className="flex items-center justify-between gap-2">
                        <span className="font-sans font-semibold text-white truncate">
                          {b.name}
                          {b.onStrike ? <span className="text-[#FF8A24] ml-1">*</span> : ''}
                        </span>
                        <span className="text-slate-200 shrink-0">
                          <strong className="text-white">{b.runs}</strong> ({b.balls}) · {b.fours}x4{' '}
                          {b.sixes}x6 · SR {b.strikeRate}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-6 p-3.5 rounded-xl bg-[#071426] border border-white/10 space-y-2">
                <p className="text-[11px] font-semibold text-slate-400">CURRENT BOWLER</p>
                {!currentBowler ? (
                  <p className="text-xs text-slate-400">Waiting for opening spell.</p>
                ) : (
                  <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <span className="font-semibold text-white truncate">{currentBowler.name}</span>
                    <span className="font-mono-tabular text-[#00D9FF] font-semibold shrink-0">
                      {currentBowler.overs}-{currentBowler.maidens}-{currentBowler.runsConceded}-
                      <strong className="text-[#FF8A24]">{currentBowler.wickets}</strong> (Econ{' '}
                      {currentBowler.economy})
                    </span>
                  </div>
                )}

                {scoreState.recentBalls.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-slate-400 mr-1">Recent:</span>
                    {scoreState.recentBalls.slice(-8).map((b, idx) => (
                      <span
                        key={`${b}-${idx}`}
                        className={`min-w-7 h-7 px-1.5 rounded flex items-center justify-center font-mono-tabular text-xs font-bold border ${
                          b.includes('W') && !b.includes('Wd')
                            ? 'bg-red-500/20 border-red-400/50 text-red-200'
                            : b === '4' || b === '6'
                              ? 'bg-[#00D9FF]/20 border-[#00D9FF]/50 text-[#00D9FF]'
                              : 'bg-[#10233D] border-white/15 text-slate-200'
                        }`}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Innings Summary Pills */}
          {inningsDocs.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {inningsDocs.map((inn) => {
                const innTeam = teams.find((t) => t.id === inn.battingTeamId);
                return (
                  <div
                    key={inn.inningsNumber}
                    className="p-3 rounded-xl bg-[#071426] border border-white/10 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-slate-200">
                      Innings {inn.inningsNumber}: {innTeam?.name ?? inn.battingTeamId}
                    </span>
                    <span className="font-mono-tabular font-bold text-white">
                      {inn.runs}/{inn.wickets} ({inn.oversDisplay} ov)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Match center sections"
            className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#10233D] border border-white/10 w-fit"
          >
            {(
              [
                ['scorecard', t('tabScorecard')],
                ['deliveries', t('tabCommentary')],
                ['standings', t('tabStandings')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                onClick={() => setActiveTab(id)}
                className={`min-h-[42px] px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === id
                    ? 'bg-[#00D9FF] text-[#071426]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === 'scorecard' && scorecards.length > 1 && (
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#10233D] border border-white/10">
              {(['ALL', 1, 2] as const).map((innChoice) => (
                <button
                  key={String(innChoice)}
                  type="button"
                  onClick={() => setSelectedInnings(innChoice)}
                  className={`min-h-[38px] px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                    selectedInnings === innChoice
                      ? 'bg-[#FF8A24] text-[#071426]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {innChoice === 'ALL' ? 'All Innings' : `Innings ${innChoice}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Full Scorecard Tab (Batting + Bowling + Extras + Fall of Wickets + Partnerships) */}
        {activeTab === 'scorecard' && (
          <div className="space-y-6">
            {visibleScorecards.map((card) => {
              const innTeam = teams.find((t) => t.id === card.battingTeamId);
              return (
                <div
                  key={card.inningsNumber}
                  data-testid={`innings-scorecard-${card.inningsNumber}`}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-5"
                >
                  {/* Full Batting Scorecard + Extras */}
                  <section className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {innTeam && (
                          <TeamCrest
                            shortCode={innTeam.shortCode}
                            primaryColor={innTeam.primaryColor}
                            secondaryColor={innTeam.secondaryColor}
                            logoUrl={innTeam.logoUrl}
                            size="sm"
                          />
                        )}
                        <h2 className="font-display text-xl font-bold text-white truncate">
                          Innings {card.inningsNumber}: {innTeam?.name ?? t('battingScorecard')}
                        </h2>
                      </div>
                      <span className="font-mono-tabular text-sm font-bold text-[#00D9FF]">
                        {card.runs}/{card.wickets} ({card.oversDisplay} ov)
                      </span>
                    </div>

                    {card.batters.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        Batting scorecard updates once play begins in the scorer console.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead>
                            <tr className="text-xs text-slate-400 border-b border-white/10">
                              <th className="py-2 pr-2 font-medium">Batter</th>
                              <th className="py-2 px-2 font-medium text-right">R</th>
                              <th className="py-2 px-2 font-medium text-right">B</th>
                              <th className="py-2 px-2 font-medium text-right">4s</th>
                              <th className="py-2 px-2 font-medium text-right">6s</th>
                              <th className="py-2 pl-2 font-medium text-right">SR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/10 font-mono-tabular">
                            {card.batters.map((b) => (
                              <tr key={b.name}>
                                <td className="py-2.5 pr-2 font-sans">
                                  <p className="font-semibold text-white">
                                    {b.name}
                                    {b.onStrike ? (
                                      <span className="text-[#FF8A24] ml-1">*</span>
                                    ) : null}
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    {b.isOut ? b.dismissalText : 'Not out'}
                                  </p>
                                </td>
                                <td className="py-2.5 px-2 text-right font-bold text-white">
                                  {b.runs}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {b.balls}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {b.fours}
                                </td>
                                <td className="py-2.5 px-2 text-right text-slate-300">
                                  {b.sixes}
                                </td>
                                <td className="py-2.5 pl-2 text-right text-[#00D9FF]">
                                  {b.strikeRate}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Extras & Partnership Summary */}
                    <div
                      data-testid={`extras-summary-${card.inningsNumber}`}
                      className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300"
                    >
                      <span>
                        <strong className="text-white">Extras: {card.extras.total}</strong>{' '}
                        <span className="font-mono-tabular text-slate-400">
                          (Wd {card.extras.wides}, Nb {card.extras.noBalls}, B {card.extras.byes}, Lb{' '}
                          {card.extras.legByes}, Pen {card.extras.penalty})
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[#00D9FF]">
                        Partnership: {card.partnership.runs} ({card.partnership.balls})
                      </span>
                    </div>
                  </section>

                  {/* Full Bowling Scorecard + Fall of Wickets */}
                  <section className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-bold text-white pb-2.5 border-b border-white/10">
                        {t('bowlingFigures')}
                      </h2>
                      {card.bowlers.length === 0 ? (
                        <p className="text-sm text-slate-400 mt-3">
                          No bowling spells recorded yet.
                        </p>
                      ) : (
                        <div className="overflow-x-auto mt-2">
                          <table className="w-full text-left text-xs sm:text-sm">
                            <thead>
                              <tr className="text-xs text-slate-400 border-b border-white/10">
                                <th className="py-2 pr-2 font-medium">Bowler</th>
                                <th className="py-2 px-1.5 font-medium text-right">O</th>
                                <th className="py-2 px-1.5 font-medium text-right">M</th>
                                <th className="py-2 px-1.5 font-medium text-right">R</th>
                                <th className="py-2 px-1.5 font-medium text-right">W</th>
                                <th className="py-2 pl-1.5 font-medium text-right">Econ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/10 font-mono-tabular">
                              {card.bowlers.map((bw) => (
                                <tr key={bw.name}>
                                  <td className="py-2.5 pr-2 font-sans font-medium text-white">
                                    {bw.name}
                                  </td>
                                  <td className="py-2.5 px-1.5 text-right text-slate-300">
                                    {bw.overs}
                                  </td>
                                  <td className="py-2.5 px-1.5 text-right text-slate-300">
                                    {bw.maidens}
                                  </td>
                                  <td className="py-2.5 px-1.5 text-right text-slate-300">
                                    {bw.runsConceded}
                                  </td>
                                  <td className="py-2.5 px-1.5 text-right font-bold text-[#FF8A24]">
                                    {bw.wickets}
                                  </td>
                                  <td className="py-2.5 pl-1.5 text-right text-[#00D9FF]">
                                    {bw.economy}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Fall of Wickets */}
                    <div
                      data-testid={`fow-summary-${card.inningsNumber}`}
                      className="pt-3 border-t border-white/10 space-y-2"
                    >
                      <h3 className="text-xs font-semibold text-slate-400">Fall of Wickets</h3>
                      {card.fallOfWickets.length === 0 ? (
                        <p className="text-xs text-slate-400">No wickets fallen in this innings.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {card.fallOfWickets.map((fow) => (
                            <span
                              key={fow.wicketNumber}
                              className="px-2.5 py-1 rounded-lg bg-[#071426] border border-white/10 text-xs font-mono-tabular text-slate-200"
                            >
                              {fow.wicketNumber}-{fow.score} ({fow.batterName}, {fow.overs})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Partnerships Breakdown */}
                    <div
                      data-testid={`partnerships-summary-${card.inningsNumber}`}
                      className="pt-3 border-t border-white/10 space-y-2"
                    >
                      <h3 className="text-xs font-semibold text-slate-400">Partnerships</h3>
                      {card.partnerships.length === 0 ? (
                        <p className="text-xs text-slate-400">
                          Partnership data updates as deliveries are bowled.
                        </p>
                      ) : (
                        <ul className="space-y-1.5 text-xs">
                          {card.partnerships.map((p) => (
                            <li
                              key={`${p.wicketNumber}-${p.batter1Name}`}
                              className="px-2.5 py-1.5 rounded-lg bg-[#071426] border border-white/10 flex items-center justify-between gap-2"
                            >
                              <span className="text-slate-200 truncate">
                                <span className="text-slate-400 mr-1.5">#{p.wicketNumber}</span>
                                {p.batter1Name} &amp; {p.batter2Name}
                                {p.isUnbeaten ? (
                                  <span className="text-[#00D9FF] ml-1">(unbroken)</span>
                                ) : null}
                              </span>
                              <span className="font-mono-tabular font-semibold text-white shrink-0">
                                {p.runs} ({p.balls})
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </section>
                </div>
              );
            })}
          </div>
        )}

        {/* Deliveries Tab */}
        {activeTab === 'deliveries' && (
          <section className="p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-4">
            <h2 className="font-display text-xl font-bold text-white pb-2 border-b border-white/10">
              {t('ballTimeline')}
            </h2>
            {displayDeliveries.length === 0 ? (
              <p className="text-sm text-slate-400">
                No ball-by-ball deliveries streamed yet for this fixture.
              </p>
            ) : (
              <ul className="divide-y divide-white/10">
                {displayDeliveries.map((d) => (
                  <li key={d.deliveryId} className="py-3 flex items-center justify-between gap-4">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        Inn {d.inningsNumber} · Over {d.overNumber}.{d.ballInOver} · {d.bowlerName}{' '}
                        to {d.strikerName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {d.isWicket
                          ? `OUT (${d.dismissalType || 'Wicket'})`
                          : d.extraType !== 'NONE'
                            ? `${d.extraType.replace('_', ' ')} (+${d.extraRuns})`
                            : `${d.runsBat} run${d.runsBat === 1 ? '' : 's'} off the bat`}
                      </p>
                    </div>
                    <span
                      className={`min-w-10 h-9 px-2.5 rounded-lg flex items-center justify-center font-mono-tabular text-sm font-bold border shrink-0 ${
                        d.isWicket
                          ? 'bg-red-500/20 border-red-400/50 text-red-200'
                          : d.runsBat === 4 || d.runsBat === 6
                            ? 'bg-[#00D9FF]/20 border-[#00D9FF]/50 text-[#00D9FF]'
                            : 'bg-[#071426] border-white/15 text-white'
                      }`}
                    >
                      {d.label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Tournament Points Table & NRR Tab */}
        {activeTab === 'standings' && (
          <section className="p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[#FF8A24]" />
                <h2 className="font-display text-xl font-bold text-white">
                  {tournament?.name ?? 'Tournament'} Standings &amp; NRR
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-slate-400">Sorted by Points, then Net Run Rate</span>
                {tournament && onOpenTournament && (
                  <button
                    type="button"
                    onClick={() => onOpenTournament(tournament.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#00D9FF]/40 text-xs font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/10 cursor-pointer whitespace-nowrap"
                  >
                    Tournament Analytics Hub →
                  </button>
                )}
              </div>
            </div>

            {standings.length === 0 ? (
              <p className="text-sm text-slate-400">No teams assigned to this tournament yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="text-xs text-slate-400 border-b border-white/10">
                      <th className="py-3 pr-3 font-medium">Pos</th>
                      <th className="py-3 px-3 font-medium">Team</th>
                      <th className="py-3 px-3 font-medium text-right">P</th>
                      <th className="py-3 px-3 font-medium text-right">W</th>
                      <th className="py-3 px-3 font-medium text-right">L</th>
                      <th className="py-3 px-3 font-medium text-right">T</th>
                      <th className="py-3 px-3 font-medium text-right">NR</th>
                      <th className="py-3 px-3 font-medium text-right">Pts</th>
                      <th className="py-3 pl-3 font-medium text-right">NRR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-mono-tabular">
                    {standings.map((row, idx) => (
                      <tr key={row.team.id}>
                        <td className="py-3 pr-3 text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-3 font-sans">
                          <div className="flex items-center gap-2.5">
                            <TeamCrest
                              shortCode={row.team.shortCode}
                              primaryColor={row.team.primaryColor}
                              secondaryColor={row.team.secondaryColor}
                              logoUrl={row.team.logoUrl}
                              size="sm"
                            />
                            <span className="font-semibold text-white">{row.team.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-slate-300">{row.played}</td>
                        <td className="py-3 px-3 text-right text-[#00D9FF]">{row.wins}</td>
                        <td className="py-3 px-3 text-right text-slate-300">{row.losses}</td>
                        <td className="py-3 px-3 text-right text-slate-300">{row.ties}</td>
                        <td className="py-3 px-3 text-right text-[#FF8A24]">{row.noResults}</td>
                        <td className="py-3 px-3 text-right font-bold text-white">{row.points}</td>
                        <td
                          className={`py-3 pl-3 text-right font-semibold ${
                            row.nrr >= 0 ? 'text-[#00D9FF]' : 'text-[#FF8A24]'
                          }`}
                        >
                          {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
