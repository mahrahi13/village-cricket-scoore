import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Menu,
  X,
  Tv,
  Smartphone,
  Trophy,
  BarChart3,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import {
  AdminSession,
  BallType,
  Match,
  MatchStatus,
  Team,
  Tournament,
} from '../types/vcl';
import { filterMatches } from '../utils/filters';
import { getPrimaryLiveMatch, getTournamentCompletionRate } from '../utils/selectors';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { TeamCrest, VclLogo } from './VclLogo';
import { MatchPreviewModal } from './MatchPreviewModal';

interface LandingPageProps {
  tournaments: Tournament[];
  teams: Team[];
  matches: Match[];
  session: AdminSession | null;
  onNavigateLogin: () => void;
  onNavigateAdmin: () => void;
  onOpenLiveHub: () => void;
  onOpenPublicLive: (matchId: string) => void;
  onOpenScorecard?: (matchId: string) => void;
  onOpenTournament?: (tournamentId: string) => void;
  onOpenObsOverlay: (matchId: string) => void;
}

const BALL_FILTERS: Array<BallType | 'ALL'> = [
  'ALL',
  'Tape Tennis',
  'Hard Tennis',
  'Leather Ball',
];

const STATUS_FILTERS: Array<MatchStatus | 'ALL'> = [
  'ALL',
  'LIVE',
  'UPCOMING',
  'COMPLETED',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  tournaments,
  teams,
  matches,
  session,
  onNavigateLogin,
  onNavigateAdmin,
  onOpenLiveHub,
  onOpenPublicLive,
  onOpenScorecard,
  onOpenTournament,
  onOpenObsOverlay,
}) => {
  const [statusFilter, setStatusFilter] = useState<MatchStatus | 'ALL'>('ALL');
  const [ballFilter, setBallFilter] = useState<BallType | 'ALL'>('ALL');
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useLanguage();

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const tournamentMap = useMemo(
    () => new Map(tournaments.map((t) => [t.id, t])),
    [tournaments]
  );

  const primaryLiveMatch = useMemo(() => getPrimaryLiveMatch(matches), [matches]);

  const filteredMatches = useMemo(
    () => filterMatches(matches, teams, tournaments, '', statusFilter, ballFilter),
    [matches, teams, tournaments, statusFilter, ballFilter]
  );

  const primaryCtaHandler = session ? onNavigateAdmin : onNavigateLogin;
  const primaryCtaLabel = session ? t('openConsole') : t('adminLogin');

  return (
    <div className="min-h-screen bg-[#071426] text-white flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#071426]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00D9FF] rounded">
            <VclLogo size={32} />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={onOpenLiveHub}
              className="text-[#00D9FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer font-semibold"
            >
              Live Scores
            </button>
            <a
              href="#matches"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('navMatches')}
            </a>
            <a
              href="#tournaments"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('navTournaments')}
            </a>
            <a
              href="#teams"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('navTeams')}
            </a>
            <a
              href="#broadcast"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('navBroadcast')}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={primaryCtaHandler}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg border border-white/15 text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#10233D] px-4 py-4 space-y-3">
            <nav className="flex flex-col gap-2 text-sm font-medium text-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLiveHub();
                }}
                className="py-2 px-2 rounded hover:bg-white/5 text-left text-[#00D9FF] font-semibold cursor-pointer"
              >
                Live Scores
              </button>
              <a
                href="#matches"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-white/5"
              >
                Matches
              </a>
              <a
                href="#tournaments"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-white/5"
              >
                Tournaments
              </a>
              <a
                href="#teams"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-white/5"
              >
                Teams
              </a>
              <a
                href="#broadcast"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-2 rounded hover:bg-white/5"
              >
                Broadcast
              </a>
            </nav>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                primaryCtaHandler();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] cursor-pointer"
            >
              {primaryCtaLabel}
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-between py-2"
            >
              <div className="space-y-5">
                <p className="text-xs font-medium tracking-wider text-[#00D9FF]">
                  {t('brandTagline')}
                </p>
                <h1 className="font-display text-[clamp(2.5rem,4.8vw,4.25rem)] font-bold leading-[0.98] tracking-tight text-white text-balance">
                  {t('heroHeadline')}
                </h1>
                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                  {t('heroSubtitle')}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={primaryCtaHandler}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{session ? t('goToDashboard') : t('launchConsole')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLiveHub}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{t('exploreMatches')}</span>
                  </button>
                </div>
              </div>

              {primaryLiveMatch && (
                <div className="mt-8 p-5 rounded-xl bg-[#10233D] border border-white/10">
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
                    <div className="text-xs text-slate-300 truncate">
                      <span className="font-semibold text-[#FF8A24]">LIVE</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {tournamentMap.get(primaryLiveMatch.tournamentId)?.name ?? 'Featured Match'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedMatch(primaryLiveMatch)}
                      className="text-xs font-semibold text-[#00D9FF] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {t('viewScorecardPreview')}
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {teamMap.get(primaryLiveMatch.teamAId)?.name} vs{' '}
                        {teamMap.get(primaryLiveMatch.teamBId)?.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{primaryLiveMatch.tossSummary}</p>
                    </div>
                    <div className="text-left sm:text-right font-mono-tabular">
                      <p className="text-2xl font-bold text-white">
                        {primaryLiveMatch.scoreRuns ?? 0}/{primaryLiveMatch.scoreWickets ?? 0}
                      </p>
                      <p className="text-xs text-[#00D9FF]">
                        {primaryLiveMatch.oversBowled} / {primaryLiveMatch.overs} ov · CRR{' '}
                        {primaryLiveMatch.currentRunRate?.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 relative rounded-xl overflow-hidden border border-white/10 bg-[#10233D] min-h-[280px] lg:min-h-full"
            >
              <img
                src="/src/assets/images/hero_cricket_floodlights_1796918868853.jpg"
                alt="Evening local cricket tournament match under floodlights in Bangladesh"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/90 via-[#071426]/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-[#00D9FF] font-medium">
                    Built for District & Union Grounds
                  </p>
                  <p className="font-display text-2xl font-bold text-white mt-0.5">
                    Floodlight Knockouts to Full-Day League Fixtures
                  </p>
                </div>
                <span className="font-mono-tabular text-xs text-slate-200 bg-[#071426]/85 px-3 py-1.5 rounded border border-white/15">
                  1920 x 1080 OBS Ready
                </span>
              </div>
            </motion.div>
          </div>

          {/* Full-width 4-pillar capability strip below hero split */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl bg-[#10233D] border border-white/10">
              <Trophy className="w-5 h-5 text-[#FF8A24] mb-3" />
              <h2 className="font-semibold text-white text-base">{t('pillarFormatsTitle')}</h2>
              <p className="text-sm text-slate-300 mt-1">{t('pillarFormatsDesc')}</p>
            </div>
            <div className="p-5 rounded-xl bg-[#10233D] border border-white/10">
              <Smartphone className="w-5 h-5 text-[#00D9FF] mb-3" />
              <h2 className="font-semibold text-white text-base">{t('pillarMobileTitle')}</h2>
              <p className="text-sm text-slate-300 mt-1">{t('pillarMobileDesc')}</p>
            </div>
            <div className="p-5 rounded-xl bg-[#10233D] border border-white/10">
              <Tv className="w-5 h-5 text-[#00D9FF] mb-3" />
              <h2 className="font-semibold text-white text-base">{t('pillarObsTitle')}</h2>
              <p className="text-sm text-slate-300 mt-1">{t('pillarObsDesc')}</p>
            </div>
            <div className="p-5 rounded-xl bg-[#10233D] border border-white/10">
              <BarChart3 className="w-5 h-5 text-[#FF8A24] mb-3" />
              <h2 className="font-semibold text-white text-base">{t('pillarStandingsTitle')}</h2>
              <p className="text-sm text-slate-300 mt-1">{t('pillarStandingsDesc')}</p>
            </div>
          </div>
        </section>

        {/* Match Center Section */}
        <section id="matches" className="border-t border-white/10 bg-[#0A1A30]/55 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xs font-medium text-[#00D9FF]">{t('matchCenter')}</p>
                  <button
                    type="button"
                    onClick={onOpenLiveHub}
                    className="text-xs font-semibold text-[#FF8A24] hover:underline cursor-pointer"
                  >
                    Open /live Center →
                  </button>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mt-1">
                  {t('fixturesTitle')}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Filter matches by status"
                  className="flex items-center gap-1 p-1 rounded-lg bg-[#10233D] border border-white/10"
                >
                  {STATUS_FILTERS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        statusFilter === status
                          ? 'bg-[#00D9FF] text-[#071426] font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {status === 'ALL' ? t('allMatches') : status}
                    </button>
                  ))}
                </div>

                <div
                  role="group"
                  aria-label="Filter matches by ball type"
                  className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#10233D] border border-white/10"
                >
                  {BALL_FILTERS.map((ball) => (
                    <button
                      key={ball}
                      type="button"
                      onClick={() => setBallFilter(ball)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        ballFilter === ball
                          ? 'bg-[#FF8A24] text-[#071426] font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {ball === 'ALL' ? t('allFormats') : ball}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredMatches.length === 0 ? (
              <div className="p-10 rounded-xl bg-[#10233D] border border-white/10 text-center">
                <p className="text-white font-semibold">No fixtures match your selected filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setBallFilter('ALL');
                  }}
                  className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] cursor-pointer"
                >
                  {t('resetFilters')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredMatches.map((match) => {
                  const teamA = teamMap.get(match.teamAId);
                  const teamB = teamMap.get(match.teamBId);
                  const tournament = tournamentMap.get(match.tournamentId);

                  return (
                    <article
                      key={match.id}
                      className="flex flex-col justify-between p-5 rounded-xl bg-[#10233D] border border-white/10 hover:border-[#00D9FF]/40 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                          <span className="truncate">{tournament?.shortCode ?? 'VCL'} · {match.ballType}</span>
                          <span
                            className={`font-semibold shrink-0 ${
                              match.status === 'LIVE'
                                ? 'text-[#FF8A24]'
                                : match.status === 'UPCOMING'
                                  ? 'text-[#00D9FF]'
                                  : 'text-slate-400'
                            }`}
                          >
                            {match.status}
                          </span>
                        </div>

                        <h3 className="font-display text-xl font-bold text-white mt-2">
                          {match.matchNumber}
                        </h3>

                        <div className="mt-4 space-y-2.5">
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
                              <span className="text-sm font-medium text-white truncate">
                                {teamA?.name ?? 'Team A'}
                              </span>
                            </div>
                            {match.status === 'LIVE' && match.battingTeamId === teamA?.id && (
                              <span className="font-mono-tabular text-sm font-bold text-white">
                                {match.scoreRuns}/{match.scoreWickets} ({match.oversBowled})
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
                              <span className="text-sm font-medium text-white truncate">
                                {teamB?.name ?? 'Team B'}
                              </span>
                            </div>
                            {match.status === 'LIVE' && match.battingTeamId === teamB?.id && (
                              <span className="font-mono-tabular text-sm font-bold text-white">
                                {match.scoreRuns}/{match.scoreWickets} ({match.oversBowled})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pt-4 border-t border-white/10 space-y-3">
                        <p className="text-xs text-slate-300 line-clamp-1">
                          {match.status === 'COMPLETED' && match.resultSummary
                            ? match.resultSummary
                            : `${match.venue} · ${match.scheduledAt}`}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedMatch(match)}
                          className="w-full py-2 px-3 text-xs font-semibold rounded-lg bg-[#071426] border border-white/15 text-white hover:border-[#00D9FF]/50 hover:text-[#00D9FF] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>{t('inspectMatch')}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Broadcast & Ground Showcase */}
        <section id="broadcast" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 rounded-xl overflow-hidden border border-white/10 bg-[#10233D] flex flex-col">
              <div className="aspect-video w-full overflow-hidden">
                <img
                  src="/src/assets/images/broadcast_obs_studio_1796918868016.jpg"
                  alt="Sports broadcast control room running cricket scoreboard overlays"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#00D9FF]">OBS Broadcast Architecture</p>
                  <h2 className="font-display text-3xl font-bold text-white mt-1">
                    Transparent 1920 x 1080 Browser Overlays for Local Streamers
                  </h2>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Designed for Facebook Live and YouTube tournament broadcasters in Bangladesh.
                    Add a single transparent browser source in OBS Studio for automatic boundary
                    graphics, toss cards, and live run-rate bars.
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <span>16:9 Broadcast</span>
                  <span aria-hidden="true">·</span>
                  <span>Compact Lower-Third</span>
                  <span aria-hidden="true">·</span>
                  <span>Vertical 9:16 Reels Stream</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/10 bg-[#10233D] flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <img
                  src="/src/assets/images/cricket_match_action_1796918870414.jpg"
                  alt="Local batter hitting a cover drive during a hard tennis tournament"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#FF8A24]">Ground-Ready Operations</p>
                  <h3 className="font-display text-2xl font-bold text-white mt-1">
                    Built for Every Village Ground & Night Cup
                  </h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Organize squads, track player career tallies, and publish clean match schedules
                    from one unified administrative hub.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={primaryCtaHandler}
                  className="mt-5 w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer"
                >
                  {session ? 'Open Admin Dashboard' : 'Sign In as Tournament Admin'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Tournaments & Teams Directory */}
        <section id="tournaments" className="border-t border-white/10 bg-[#0A1A30]/55 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-medium text-[#00D9FF]">{t('activeCompetitions')}</p>
                  <h2 className="font-display text-3xl font-bold text-white mt-1">
                    {t('regionalTournaments')}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={primaryCtaHandler}
                  className="text-sm font-medium text-[#00D9FF] hover:underline cursor-pointer"
                >
                  Manage tournaments in Admin Console
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#10233D]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs text-slate-400">
                      <th className="py-3.5 px-5 font-medium">Tournament</th>
                      <th className="py-3.5 px-4 font-medium">District & Venue</th>
                      <th className="py-3.5 px-4 font-medium">Format</th>
                      <th className="py-3.5 px-4 font-medium text-right">Teams</th>
                      <th className="py-3.5 px-4 font-medium text-right">Progress</th>
                      <th className="py-3.5 px-5 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-sm">
                    {tournaments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 px-5 text-center text-slate-400">
                          No tournaments published yet. Create your first tournament from the Admin Console.
                        </td>
                      </tr>
                    ) : tournaments.map((t) => {
                      const pct = getTournamentCompletionRate(t);
                      return (
                        <tr key={t.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3.5 px-5 font-semibold text-white">
                            {onOpenTournament ? (
                              <button
                                type="button"
                                onClick={() => onOpenTournament(t.id)}
                                className="text-left hover:text-[#00D9FF] transition-colors cursor-pointer"
                              >
                                {t.name}
                              </button>
                            ) : (
                              t.name
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-300">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>
                                {t.district} · {t.venue}
                              </span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                            {t.ballType} · {t.oversPerInnings} ov
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-tabular text-white">
                            {t.teamCount}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-300">
                            {t.matchesCompleted}/{t.matchesTotal} ({pct}%)
                          </td>
                          <td className="py-3.5 px-5 text-right font-semibold text-xs whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-3">
                              <span
                                className={
                                  t.status === 'ACTIVE'
                                    ? 'text-[#00D9FF]'
                                    : t.status === 'UPCOMING'
                                      ? 'text-[#FF8A24]'
                                      : 'text-slate-400'
                                }
                              >
                                {t.status}
                              </span>
                              {onOpenTournament && (
                                <button
                                  type="button"
                                  onClick={() => onOpenTournament(t.id)}
                                  className="text-[#00D9FF] hover:underline cursor-pointer"
                                >
                                  Standings →
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div id="teams">
              <div className="mb-6">
                <p className="text-xs font-medium text-[#FF8A24]">{t('registeredSquads')}</p>
                <h2 className="font-display text-3xl font-bold text-white mt-1">
                  {t('featuredClubs')}
                </h2>
              </div>

              {teams.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#10233D] border border-white/10 text-center text-sm text-slate-400">
                  No teams registered yet. Add clubs and squads from the Admin Console.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {teams.slice(0, 8).map((team) => (
                  <div
                    key={team.id}
                    className="p-4 rounded-xl bg-[#10233D] border border-white/10 flex items-center gap-3.5"
                  >
                    <TeamCrest
                      shortCode={team.shortCode}
                      primaryColor={team.primaryColor}
                      secondaryColor={team.secondaryColor}
                      logoUrl={team.logoUrl}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-white text-sm truncate">{team.name}</p>
                      <p className="text-xs text-slate-400 truncate">
                        {team.district} · Capt. {team.captainName}
                      </p>
                      <p className="text-xs font-mono-tabular text-[#00D9FF] mt-1">
                        {team.wins}W-{team.losses}L · NRR {team.nrr >= 0 ? `+${team.nrr.toFixed(2)}` : team.nrr.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#071426] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <VclLogo size={24} compact />
            <span>Village Cricket Live · Your Game. Your Broadcast.</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#matches" className="hover:text-white transition-colors">
              Matches
            </a>
            <a href="#tournaments" className="hover:text-white transition-colors">
              Tournaments
            </a>
            <button
              type="button"
              onClick={primaryCtaHandler}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {primaryCtaLabel}
            </button>
          </div>
        </div>
      </footer>

      <MatchPreviewModal
        match={selectedMatch}
        teams={teams}
        tournaments={tournaments}
        onClose={() => setSelectedMatch(null)}
        onOpenAdmin={primaryCtaHandler}
        onOpenPublicLive={onOpenPublicLive}
        onOpenScorecard={onOpenScorecard}
        onOpenObsOverlay={onOpenObsOverlay}
      />
    </div>
  );
};
