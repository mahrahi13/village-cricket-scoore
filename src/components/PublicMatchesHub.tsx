import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BarChart2, MapPin, Radio, Search, WifiOff } from 'lucide-react';
import { BallType, Match, MatchStatus, Team, Tournament } from '../types/vcl';
import {
  LiveScoreStateDoc,
  subscribeMatchScoreState,
  subscribePublishedMatches,
} from '../utils/firestoreService';
import {
  fallbackScoreStateFromMatch,
  readLocalLiveSnapshot,
  readPublicMatchCache,
} from '../utils/liveSyncBridge';
import { filterMatches } from '../utils/filters';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { TeamCrest, VclLogo } from './VclLogo';

interface PublicMatchesHubProps {
  matches: Match[];
  teams: Team[];
  tournaments: Tournament[];
  onBackHome: () => void;
  onOpenMatchLive: (matchId: string) => void;
  onOpenMatchScorecard: (matchId: string) => void;
  onOpenTournament?: (tournamentId: string) => void;
}

const STATUS_FILTERS: Array<MatchStatus | 'ALL'> = ['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'];
const BALL_FILTERS: Array<BallType | 'ALL'> = [
  'ALL',
  'Tape Tennis',
  'Hard Tennis',
  'Leather Ball',
];

export const PublicMatchesHub: React.FC<PublicMatchesHubProps> = ({
  matches,
  teams,
  tournaments,
  onBackHome,
  onOpenMatchLive,
  onOpenMatchScorecard,
  onOpenTournament,
}) => {
  const { lang } = useLanguage();
  const [liveMatches, setLiveMatches] = useState<Match[]>(matches);
  const [scoreByMatch, setScoreByMatch] = useState<Record<string, LiveScoreStateDoc>>({});
  const [statusFilter, setStatusFilter] = useState<MatchStatus | 'ALL'>('ALL');
  const [ballFilter, setBallFilter] = useState<BallType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isOnline, setIsOnline] = useState(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [isRealtimeActive, setIsRealtimeActive] = useState(false);

  useEffect(() => {
    setLiveMatches(matches);
  }, [matches]);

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

  // Real-time published matches list from Firestore
  useEffect(() => {
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribePublishedMatches((rows) => {
        if (rows.length > 0) {
          setLiveMatches(rows);
          setIsRealtimeActive(true);
        }
      });
    } catch {
      // Fall back to preloaded or sample matches when offline
    }
    return () => unsub?.();
  }, []);

  // Load local/cached snapshots immediately and listen for cross-tab storage updates
  useEffect(() => {
    const hydrateLocal = () => {
      const next: Record<string, LiveScoreStateDoc> = {};
      for (const m of liveMatches) {
        const local = readLocalLiveSnapshot(m.id)?.scoreState;
        const cached = readPublicMatchCache(m.id)?.scoreState;
        if (local) next[m.id] = local;
        else if (cached) next[m.id] = cached;
      }
      setScoreByMatch((prev) => ({ ...prev, ...next }));
    };
    hydrateLocal();

    const handleStorage = (e: StorageEvent) => {
      if (!e.key) return;
      if (e.key.startsWith('vcl_live_snapshot_') && e.newValue) {
        const matchId = e.key.replace('vcl_live_snapshot_', '');
        const snap = readLocalLiveSnapshot(matchId);
        if (snap) {
          setScoreByMatch((prev) => ({ ...prev, [matchId]: snap.scoreState }));
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [liveMatches]);

  // Attach realtime score_state listeners only for active LIVE matches (bounded <= 6 for quota efficiency)
  const activeLiveIds = useMemo(
    () =>
      liveMatches
        .filter((m) => m.status === 'LIVE')
        .slice(0, 6)
        .map((m) => m.id),
    [liveMatches]
  );

  const activeLiveKey = activeLiveIds.join(',');

  useEffect(() => {
    if (!activeLiveKey || !isRealtimeActive) return;
    const ids = activeLiveKey.split(',').filter(Boolean);
    const unsubs = ids.map((id) =>
      subscribeMatchScoreState(id, (state) => {
        if (state) {
          setScoreByMatch((prev) => ({ ...prev, [id]: state }));
        }
      })
    );
    return () => {
      for (const u of unsubs) u();
    };
  }, [activeLiveKey, isRealtimeActive]);

  const teamMap = useMemo(() => new Map(teams.map((tm) => [tm.id, tm])), [teams]);
  const tournamentMap = useMemo(
    () => new Map(tournaments.map((tr) => [tr.id, tr])),
    [tournaments]
  );

  const filtered = useMemo(() => {
    const base = filterMatches(
      liveMatches,
      teams,
      tournaments,
      searchQuery,
      statusFilter,
      ballFilter
    );
    const rank: Record<string, number> = { LIVE: 0, INNINGS_BREAK: 1, UPCOMING: 2, COMPLETED: 3 };
    return [...base].sort((a, b) => (rank[a.status] ?? 4) - (rank[b.status] ?? 4));
  }, [liveMatches, teams, tournaments, searchQuery, statusFilter, ballFilter]);

  return (
    <div
      data-testid="public-live-hub"
      className="min-h-screen bg-[#071426] text-white flex flex-col"
    >
      {/* Compact Single-Row Sticky Header (Public Read-Only) */}
      <header className="sticky top-0 z-30 h-14 bg-[#071426]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{lang === 'bn' ? 'হোম' : 'Home'}</span>
            </button>
            <VclLogo size={26} compact />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-slate-300 inline-flex items-center gap-1.5 whitespace-nowrap">
              {!isOnline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-[#FF8A24]" />
                  <span>{lang === 'bn' ? 'অফলাইন ক্যাশ' : 'Offline Cache'}</span>
                </>
              ) : (
                <>
                  <Radio className="w-3.5 h-3.5 text-[#00D9FF]" />
                  <span>
                    {isRealtimeActive
                      ? lang === 'bn'
                        ? 'রিয়েলটাইম লাইভ'
                        : 'Realtime Live'
                      : lang === 'bn'
                        ? 'ম্যাচ সেন্টার'
                        : 'Match Center'}
                  </span>
                </>
              )}
            </span>
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-6">
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#00D9FF]">
                {lang === 'bn'
                  ? 'বাংলাদেশ গ্রাসরুটস ক্রিকেট ম্যাচ সেন্টার'
                  : 'Bangladesh Grassroots Cricket · Public Match Center'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight mt-0.5 text-balance">
                {lang === 'bn' ? 'লাইভ ক্রিকেট স্কোর ও ফিক্সচার' : 'Live Cricket Scores & Fixtures'}
              </h1>
            </div>

            {/* Compact Search */}
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'bn' ? 'দল বা ভেন্যু খুঁজুন...' : 'Search team, venue, tournament...'}
                aria-label="Search live matches"
                className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl bg-[#10233D] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00D9FF]"
              />
            </div>
          </div>

          {/* Interactive Filters (Mobile-Friendly Touch Targets) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Filter matches by status"
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#10233D] border border-white/10"
            >
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'bg-[#00D9FF] text-[#071426]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {st === 'ALL' ? (lang === 'bn' ? 'সব ম্যাচ' : 'All Matches') : st}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Filter matches by ball format"
              className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#10233D] border border-white/10"
            >
              {BALL_FILTERS.map((ball) => (
                <button
                  key={ball}
                  type="button"
                  onClick={() => setBallFilter(ball)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    ballFilter === ball
                      ? 'bg-[#FF8A24] text-[#071426]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {ball === 'ALL' ? (lang === 'bn' ? 'সব ফরম্যাট' : 'All Formats') : ball}
                </button>
              ))}
            </div>
          </div>

          {onOpenTournament && tournaments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium mr-1">
                {lang === 'bn' ? 'টুর্নামেন্ট পয়েন্ট টেবিল:' : 'Tournaments & Points Tables:'}
              </span>
              {tournaments.map((trn) => (
                <button
                  key={trn.id}
                  type="button"
                  onClick={() => onOpenTournament(trn.id)}
                  className="px-2.5 py-1 rounded-lg border border-white/15 bg-[#10233D] text-slate-200 hover:border-[#00D9FF]/50 hover:text-[#00D9FF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {trn.shortCode} · {trn.name}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Match Cards Grid */}
        {filtered.length === 0 ? (
          <section className="p-8 rounded-2xl bg-[#10233D] border border-white/10 text-center space-y-3">
            <p className="text-base font-semibold text-white">No matching fixtures found.</p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setBallFilter('ALL');
                setSearchQuery('');
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00D9FF] text-[#071426] text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </section>
        ) : (
          <section
            aria-label="Public matches list"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {filtered.map((match) => {
              const teamA = teamMap.get(match.teamAId);
              const teamB = teamMap.get(match.teamBId);
              const tourney = tournamentMap.get(match.tournamentId);
              const liveState = scoreByMatch[match.id] ?? fallbackScoreStateFromMatch(match);
              const currentStatus = liveState.status;
              const isActive = currentStatus === 'LIVE' || currentStatus === 'INNINGS_BREAK';

              return (
                <article
                  key={match.id}
                  data-testid={`hub-match-card-${match.id}`}
                  className="p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      {onOpenTournament && tourney ? (
                        <button
                          type="button"
                          onClick={() => onOpenTournament(tourney.id)}
                          className="text-slate-300 hover:text-[#00D9FF] truncate cursor-pointer text-left"
                        >
                          {tourney.shortCode} · {match.ballType} · {match.overs} ov
                        </button>
                      ) : (
                        <span className="text-slate-300 truncate">
                          {tourney?.shortCode ?? 'VCL'} · {match.ballType} · {match.overs} ov
                        </span>
                      )}
                      <span
                        className={`font-bold shrink-0 ${
                          currentStatus === 'LIVE'
                            ? 'text-[#FF8A24]'
                            : currentStatus === 'INNINGS_BREAK'
                              ? 'text-[#00D9FF]'
                              : currentStatus === 'UPCOMING'
                                ? 'text-[#00D9FF]'
                                : 'text-slate-300'
                        }`}
                      >
                        {currentStatus.replace('_', ' ')}
                      </span>
                    </div>

                    <h2 className="font-display text-xl font-bold text-white leading-snug">
                      {match.matchNumber}
                    </h2>

                    {/* Teams & Live Score */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {teamA && (
                            <TeamCrest
                              shortCode={teamA.shortCode}
                              primaryColor={teamA.primaryColor}
                              secondaryColor={teamA.secondaryColor}
                              logoUrl={teamA.logoUrl}
                              size="sm"
                            />
                          )}
                          <span className="text-sm font-semibold text-white truncate">
                            {teamA?.name ?? 'Team A'}
                          </span>
                        </div>
                        {liveState.battingTeamId === teamA?.id &&
                          (isActive || liveState.runs > 0) && (
                            <span className="font-mono-tabular text-base font-bold text-white shrink-0">
                              {liveState.runs}/{liveState.wickets}{' '}
                              <span className="text-xs text-[#00D9FF] font-normal">
                                ({liveState.oversDisplay})
                              </span>
                            </span>
                          )}
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {teamB && (
                            <TeamCrest
                              shortCode={teamB.shortCode}
                              primaryColor={teamB.primaryColor}
                              secondaryColor={teamB.secondaryColor}
                              logoUrl={teamB.logoUrl}
                              size="sm"
                            />
                          )}
                          <span className="text-sm font-semibold text-white truncate">
                            {teamB?.name ?? 'Team B'}
                          </span>
                        </div>
                        {liveState.battingTeamId === teamB?.id &&
                          (isActive || liveState.runs > 0) && (
                            <span className="font-mono-tabular text-base font-bold text-white shrink-0">
                              {liveState.runs}/{liveState.wickets}{' '}
                              <span className="text-xs text-[#00D9FF] font-normal">
                                ({liveState.oversDisplay})
                              </span>
                            </span>
                          )}
                      </div>
                    </div>

                    {/* Recent Balls or Match Meta */}
                    {isActive && liveState.recentBalls.length > 0 ? (
                      <div className="flex items-center gap-1.5 pt-1">
                        {liveState.recentBalls.slice(-6).map((b, idx) => (
                          <span
                            key={`${b}-${idx}`}
                            className={`min-w-7 h-7 px-1 rounded flex items-center justify-center font-mono-tabular text-xs font-bold border ${
                              b.includes('W') && !b.includes('Wd')
                                ? 'bg-red-500/20 border-red-400/50 text-red-200'
                                : b === '4' || b === '6'
                                  ? 'bg-[#00D9FF]/20 border-[#00D9FF]/50 text-[#00D9FF]'
                                  : 'bg-[#071426] border-white/10 text-slate-200'
                            }`}
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <p className="text-xs text-slate-300 flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#00D9FF] shrink-0" />
                      <span className="truncate">
                        {match.resultSummary
                          ? match.resultSummary
                          : liveState.targetRuns !== undefined
                            ? `Target ${liveState.targetRuns} · CRR ${liveState.currentRunRate.toFixed(2)}`
                            : `${match.venue} · ${match.scheduledAt}`}
                      </span>
                    </p>
                  </div>

                  {/* Read-only Navigation CTAs */}
                  <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      data-testid={`open-live-${match.id}`}
                      onClick={() => onOpenMatchLive(match.id)}
                      className="min-h-[44px] px-3 py-2 rounded-xl bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'bn' ? 'লাইভ স্কোর' : 'Live Center'}
                    </button>
                    <button
                      type="button"
                      data-testid={`open-scorecard-${match.id}`}
                      onClick={() => onOpenMatchScorecard(match.id)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-[#071426] text-xs font-semibold text-white hover:border-[#FF8A24]/60 cursor-pointer whitespace-nowrap"
                    >
                      <BarChart2 className="w-3.5 h-3.5 text-[#FF8A24]" />
                      <span>{lang === 'bn' ? 'স্কোরকার্ড' : 'Scorecard'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
};
