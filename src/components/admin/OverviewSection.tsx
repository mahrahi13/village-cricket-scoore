import React, { useState } from 'react';
import {
  Plus,
  Calendar,
  Activity,
  Tv,
  ArrowUpRight,
  Trophy,
  Users,
  Shield,
} from 'lucide-react';
import {
  ActivityLogItem,
  AdminTab,
  DashboardStats,
  FormatBreakdownItem,
  Match,
  Team,
  Tournament,
} from '../../types/vcl';
import { getTournamentCompletionRate } from '../../utils/selectors';
import { TeamCrest } from '../VclLogo';

interface OverviewSectionProps {
  stats: DashboardStats;
  formatBreakdown: FormatBreakdownItem[];
  tournaments: Tournament[];
  teams: Team[];
  matches: Match[];
  activities: ActivityLogItem[];
  isAdmin?: boolean;
  onNavigateTab: (tab: AdminTab) => void;
  onInspectMatch: (match: Match) => void;
  onOpenScorer: (matchId: string) => void;
  onOpenPublicLive: (matchId: string) => void;
  onOpenCreateTournament: () => void;
  onOpenScheduleMatch: () => void;
  onOpenRegisterTeam: () => void;
  onOpenAddPlayer: () => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  stats,
  formatBreakdown,
  tournaments,
  teams,
  matches,
  activities,
  isAdmin = true,
  onNavigateTab,
  onInspectMatch,
  onOpenScorer,
  onOpenPublicLive,
  onOpenCreateTournament,
  onOpenScheduleMatch,
  onOpenRegisterTeam,
  onOpenAddPlayer,
}) => {
  const liveMatches = matches.filter((m) => m.status === 'LIVE');
  const upcomingMatches = matches.filter((m) => m.status === 'UPCOMING');
  const [selectedLiveId, setSelectedLiveId] = useState<string>(liveMatches[0]?.id ?? '');

  const activePreviewMatch =
    liveMatches.find((m) => m.id === selectedLiveId) ?? liveMatches[0] ?? matches[0];

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const tournamentMap = new Map(tournaments.map((t) => [t.id, t]));

  const kpiCards = [
    { label: 'Total Matches', value: stats.totalMatches, accent: 'text-white' },
    { label: 'Live Matches', value: stats.liveMatches, accent: 'text-[#FF8A24]' },
    { label: 'Upcoming Matches', value: stats.upcomingMatches, accent: 'text-[#00D9FF]' },
    { label: 'Completed Matches', value: stats.completedMatches, accent: 'text-slate-200' },
    { label: 'Total Tournaments', value: stats.totalTournaments, accent: 'text-white' },
    { label: 'Total Teams', value: stats.totalTeams, accent: 'text-white' },
    { label: 'Total Players', value: stats.totalPlayers, accent: 'text-white' },
  ];

  return (
    <div className="space-y-6">
      {/* 7 Required KPI Metrics */}
      <section aria-label="Key metrics">
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3.5">
          {kpiCards.map((kpi, idx) => (
            <div
              key={kpi.label}
              className={`p-4 rounded-xl bg-[#10233D] border border-white/10 flex flex-col justify-between ${
                idx === 0 ? 'col-span-2 sm:col-span-2 xl:col-span-1' : ''
              }`}
            >
              <span className="text-xs text-slate-400 font-medium">{kpi.label}</span>
              <span className={`font-mono-tabular text-3xl font-bold mt-2 ${kpi.accent}`}>
                {kpi.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Actions */}
      {isAdmin && (
        <section aria-label="Quick actions" className="p-4 rounded-xl bg-[#10233D] border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Quick Actions</h2>
              <p className="text-xs text-slate-400">
                Create tournaments, schedule fixtures, and register squads.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenCreateTournament}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>New Tournament</span>
              </button>
              <button
                type="button"
                onClick={onOpenScheduleMatch}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Schedule Match</span>
              </button>
              <button
                type="button"
                onClick={onOpenRegisterTeam}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Register Team</span>
              </button>
              <button
                type="button"
                onClick={onOpenAddPlayer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Add Player</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Main Split: Live Match Preview + Upcoming Fixtures */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Live Match Preview */}
        <section className="xl:col-span-7 p-5 rounded-xl bg-[#10233D] border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-[#FF8A24]" />
                <h2 className="font-display text-xl font-bold text-white">Live Match Preview</h2>
              </div>
              {liveMatches.length > 1 && (
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#071426] border border-white/10">
                  {liveMatches.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedLiveId(m.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                        activePreviewMatch?.id === m.id
                          ? 'bg-[#00D9FF] text-[#071426] font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Live {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activePreviewMatch ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span>
                    {tournamentMap.get(activePreviewMatch.tournamentId)?.name} ·{' '}
                    {activePreviewMatch.ballType}
                  </span>
                  <span className="font-semibold text-[#FF8A24]">{activePreviewMatch.status}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg bg-[#071426] border border-white/10">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      {teamMap.get(activePreviewMatch.teamAId)?.name} vs{' '}
                      {teamMap.get(activePreviewMatch.teamBId)?.name}
                    </p>
                    <p className="text-xs text-slate-400">{activePreviewMatch.tossSummary}</p>
                  </div>

                  {activePreviewMatch.scoreRuns !== undefined && (
                    <div className="text-right font-mono-tabular">
                      <p className="text-3xl font-bold text-white">
                        {activePreviewMatch.scoreRuns}/{activePreviewMatch.scoreWickets ?? 0}
                      </p>
                      <p className="text-xs text-[#00D9FF]">
                        {activePreviewMatch.oversBowled} / {activePreviewMatch.overs} ov · CRR{' '}
                        {activePreviewMatch.currentRunRate?.toFixed(2)}
                      </p>
                    </div>
                  )}
                </div>

                {activePreviewMatch.batters && activePreviewMatch.bowler && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <p className="text-slate-400 font-medium">Current Batters</p>
                      {activePreviewMatch.batters.map((b) => (
                        <div key={b.name} className="flex justify-between text-slate-200">
                          <span>
                            {b.name}
                            {b.onStrike ? ' *' : ''}
                          </span>
                          <span className="font-mono-tabular font-semibold">
                            {b.runs} ({b.balls})
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-slate-400 font-medium">Current Bowler & Over</p>
                      <div className="flex justify-between text-slate-200">
                        <span>{activePreviewMatch.bowler.name}</span>
                        <span className="font-mono-tabular font-semibold">
                          {activePreviewMatch.bowler.overs}-0-
                          {activePreviewMatch.bowler.runsConceded}-
                          {activePreviewMatch.bowler.wickets}
                        </span>
                      </div>
                      {activePreviewMatch.recentBalls && (
                        <div className="flex items-center gap-1.5 pt-1">
                          {activePreviewMatch.recentBalls.map((ball, i) => (
                            <span
                              key={`${ball}-${i}`}
                              className="w-6 h-6 rounded flex items-center justify-center font-mono-tabular text-[11px] font-semibold bg-[#071426] border border-white/10 text-slate-200"
                            >
                              {ball}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="py-8 text-sm text-slate-400">No active matches available.</p>
            )}
          </div>

          {activePreviewMatch && (
            <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('matches')}
                className="text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
              >
                View all {stats.totalMatches} fixtures
              </button>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenScorer(activePreviewMatch.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] text-xs font-semibold cursor-pointer"
                >
                  Open Live Scorer
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPublicLive(activePreviewMatch.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00D9FF] hover:underline cursor-pointer"
                >
                  <span>Public Match Center</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Upcoming Fixtures */}
        <section className="xl:col-span-5 p-5 rounded-xl bg-[#10233D] border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#00D9FF]" />
                <h2 className="font-display text-xl font-bold text-white">Upcoming Fixtures</h2>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenScheduleMatch}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00D9FF] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              )}
            </div>

            {upcomingMatches.length === 0 ? (
              <p className="py-8 text-sm text-slate-400">No upcoming fixtures scheduled.</p>
            ) : (
              <ul className="divide-y divide-white/10 mt-2">
                {upcomingMatches.slice(0, 4).map((m) => {
                  const teamA = teamMap.get(m.teamAId);
                  const teamB = teamMap.get(m.teamBId);
                  return (
                    <li key={m.id} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {teamA && (
                          <TeamCrest
                            shortCode={teamA.shortCode}
                            primaryColor={teamA.primaryColor}
                            secondaryColor={teamA.secondaryColor}
                            logoUrl={teamA.logoUrl}
                            size="sm"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {teamA?.shortCode ?? 'TBA'} vs {teamB?.shortCode ?? 'TBA'} ·{' '}
                            {m.matchNumber}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {m.scheduledAt} · {m.ballType} ({m.overs} ov)
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectMatch(m)}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer shrink-0"
                      >
                        Details
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => onNavigateTab('matches')}
              className="text-xs font-medium text-[#00D9FF] hover:underline cursor-pointer"
            >
              Manage Match Schedule
            </button>
          </div>
        </section>
      </div>

      {/* Bottom Split: Performance Statistics + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Performance Statistics */}
        <section className="xl:col-span-6 p-5 rounded-xl bg-[#10233D] border border-white/10 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h2 className="font-display text-xl font-bold text-white">
              Performance & Format Statistics
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('tournaments')}
              className="text-xs font-medium text-[#00D9FF] hover:underline cursor-pointer"
            >
              All Tournaments
            </button>
          </div>

          <div className="space-y-3.5">
            <p className="text-xs font-medium text-slate-400">Matches by Ball Format</p>
            {formatBreakdown.map((item) => (
              <div key={item.ballType} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200 font-medium">
                    {item.ballType} ({item.tournamentsCount}{' '}
                    {item.tournamentsCount === 1 ? 'tournament' : 'tournaments'})
                  </span>
                  <span className="font-mono-tabular text-white font-semibold">
                    {item.matchesCount} {item.matchesCount === 1 ? 'match' : 'matches'} (
                    {item.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#071426] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      item.ballType === 'Tape Tennis'
                        ? 'bg-[#00D9FF]'
                        : item.ballType === 'Hard Tennis'
                          ? 'bg-[#FF8A24]'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <p className="text-xs font-medium text-slate-400">Tournament Fixture Completion</p>
            {tournaments.slice(0, 3).map((t) => {
              const rate = getTournamentCompletionRate(t);
              return (
                <div key={t.id} className="flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-200 truncate">{t.name}</span>
                  <span className="font-mono-tabular text-slate-300 shrink-0">
                    {t.matchesCompleted}/{t.matchesTotal} ({rate}%)
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Activity */}
        <section className="xl:col-span-6 p-5 rounded-xl bg-[#10233D] border border-white/10">
          <div className="flex items-center gap-2 pb-3 border-b border-white/10">
            <Activity className="w-4 h-4 text-[#00D9FF]" />
            <h2 className="font-display text-xl font-bold text-white">Recent Activity</h2>
          </div>

          <ul className="divide-y divide-white/10 mt-2">
            {activities.slice(0, 6).map((act) => (
              <li key={act.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{act.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{act.detail}</p>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                  {act.timestampLabel}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
