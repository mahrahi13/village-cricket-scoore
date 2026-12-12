import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  ExternalLink,
  RefreshCw,
  Shield,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { Match, Player, Team, Tournament } from '../types/vcl';
import {
  computeTournamentAnalyticsStandings,
  computeTournamentLeaderboards,
  getTournamentPointsConfig,
  groupFixturesByStage,
  PlayerAnalyticsRow,
  TournamentStandingRow,
} from '../utils/tournamentAnalytics';
import { TeamCrest } from './VclLogo';

type AnalyticsSubTab = 'standings' | 'fixtures' | 'teams' | 'leaderboards';
type LeaderboardCategory =
  | 'runs'
  | 'wickets'
  | 'strikeRate'
  | 'economy'
  | 'potm'
  | 'mvp';

interface TournamentAnalyticsPanelProps {
  tournaments: Tournament[];
  selectedTournamentId: string;
  onSelectTournament: (tournamentId: string) => void;
  teams: Team[];
  players: Player[];
  matches: Match[];
  isAdmin?: boolean;
  onRecalculateStandings?: (tournamentId: string) => void;
  onMarkNoResult?: (matchId: string) => void;
  onOpenScorer?: (matchId: string) => void;
  onOpenMatchLive?: (matchId: string) => void;
  onOpenMatchScorecard?: (matchId: string) => void;
  onInspectMatch?: (match: Match) => void;
  onOpenPublicTournament?: (tournamentId: string) => void;
}

const LEADERBOARD_TABS: Array<{ id: LeaderboardCategory; label: string }> = [
  { id: 'runs', label: 'Top Run Scorers' },
  { id: 'wickets', label: 'Top Wicket Takers' },
  { id: 'strikeRate', label: 'Best Batting SR' },
  { id: 'economy', label: 'Best Economy' },
  { id: 'potm', label: 'Player of the Match' },
  { id: 'mvp', label: 'MVP Leaderboard' },
];

export const TournamentAnalyticsPanel: React.FC<TournamentAnalyticsPanelProps> = ({
  tournaments,
  selectedTournamentId,
  onSelectTournament,
  teams,
  players,
  matches,
  isAdmin = false,
  onRecalculateStandings,
  onMarkNoResult,
  onOpenScorer,
  onOpenMatchLive,
  onOpenMatchScorecard,
  onInspectMatch,
  onOpenPublicTournament,
}) => {
  const [subTab, setSubTab] = useState<AnalyticsSubTab>('standings');
  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardCategory>('runs');

  const selectedTournament = useMemo(
    () =>
      tournaments.find((t) => t.id === selectedTournamentId) ?? tournaments[0],
    [tournaments, selectedTournamentId]
  );

  const tournamentId = selectedTournament?.id ?? '';

  const pointsConfig = useMemo(
    () => getTournamentPointsConfig(selectedTournament),
    [selectedTournament]
  );

  const standings = useMemo(
    () =>
      tournamentId
        ? computeTournamentAnalyticsStandings({
            tournament: selectedTournament,
            tournamentId,
            teams,
            matches,
          })
        : [],
    [selectedTournament, tournamentId, teams, matches]
  );

  const leaderboards = useMemo(
    () =>
      tournamentId
        ? computeTournamentLeaderboards({
            tournament: selectedTournament,
            tournamentId,
            teams,
            players,
            matches,
          })
        : null,
    [selectedTournament, tournamentId, teams, players, matches]
  );

  const tournamentMatches = useMemo(
    () => matches.filter((m) => m.tournamentId === tournamentId),
    [matches, tournamentId]
  );

  const stageGroups = useMemo(
    () => groupFixturesByStage(tournamentMatches),
    [tournamentMatches]
  );

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const championTeam = selectedTournament?.championTeamId
    ? teamMap.get(selectedTournament.championTeamId)
    : undefined;

  const groupedStandings = useMemo(() => {
    if (selectedTournament?.stageFormat !== 'Group + Knockout') {
      return [{ groupName: 'Points Table', rows: standings }];
    }
    const groups = new Map<string, TournamentStandingRow[]>();
    for (const row of standings) {
      const g = row.groupName || 'Group A';
      const list = groups.get(g) ?? [];
      list.push(row);
      groups.set(g, list);
    }
    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([groupName, rows]) => ({
        groupName,
        rows: rows.map((row, idx) => ({ ...row, position: idx + 1 })),
      }));
  }, [selectedTournament, standings]);

  const activeLeaderboardRows: PlayerAnalyticsRow[] = useMemo(() => {
    if (!leaderboards) return [];
    switch (leaderboardTab) {
      case 'runs':
        return leaderboards.topRunScorers;
      case 'wickets':
        return leaderboards.topWicketTakers;
      case 'strikeRate':
        return leaderboards.bestStrikeRate;
      case 'economy':
        return leaderboards.bestEconomy;
      case 'potm':
        return leaderboards.potmLeaderboard;
      case 'mvp':
        return leaderboards.mvpLeaderboard;
      default:
        return leaderboards.topRunScorers;
    }
  }, [leaderboards, leaderboardTab]);

  if (!selectedTournament) {
    return (
      <div className="p-8 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-2">
        <Trophy className="w-8 h-8 text-slate-400 mx-auto" />
        <p className="text-base font-semibold text-white">No tournaments available yet.</p>
        <p className="text-xs text-slate-400">
          Create a tournament and register teams to view points tables and player leaderboards.
        </p>
      </div>
    );
  }

  const maxRunRatePeak = Math.max(
    1,
    ...standings.map((s) => Math.max(s.runRateFor, s.runRateAgainst))
  );

  return (
    <div className="space-y-5">
      {/* Tournament Selector & Action Strip */}
      <div className="p-4 sm:p-5 rounded-xl bg-[#10233D] border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
          <div className="shrink-0">
            <label htmlFor="analytics-tournament-select" className="sr-only">
              Select tournament
            </label>
            <select
              id="analytics-tournament-select"
              value={selectedTournament.id}
              onChange={(e) => onSelectTournament(e.target.value)}
              className="px-3.5 py-2 rounded-lg bg-[#071426] border border-white/15 text-sm font-semibold text-white focus:outline-none focus:border-[#00D9FF] max-w-full"
            >
              {tournaments.map((trn) => (
                <option key={trn.id} value={trn.id}>
                  {trn.name} ({trn.shortCode})
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 text-xs text-slate-300 space-y-0.5">
            <p className="truncate">
              <span className="text-[#00D9FF] font-semibold">
                {selectedTournament.stageFormat ?? 'League'}
              </span>
              {' · '}
              {selectedTournament.format} ({selectedTournament.oversPerInnings} Ov)
              {' · '}
              {selectedTournament.ballType}
              {' · '}
              {selectedTournament.venue}, {selectedTournament.district}
            </p>
            <p className="font-mono-tabular text-slate-400 truncate">
              Points Rule: Win {pointsConfig.win} · Tie {pointsConfig.tie} · NR{' '}
              {pointsConfig.noResult} · Loss {pointsConfig.loss}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenPublicTournament && (
            <button
              type="button"
              onClick={() => onOpenPublicTournament(selectedTournament.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#00D9FF]" />
              <span>Open Public Hub</span>
            </button>
          )}
          {isAdmin && onRecalculateStandings && (
            <button
              type="button"
              onClick={() => onRecalculateStandings(selectedTournament.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00D9FF] text-[#071426] text-xs font-semibold hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recalculate Standings</span>
            </button>
          )}
        </div>
      </div>

      {/* Champion & Player of the Tournament Banner */}
      {(championTeam || selectedTournament.playerOfTournament) && (
        <div className="px-4 py-3 rounded-xl bg-[#10233D] border border-[#FF8A24]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-white">
            <Trophy className="w-4 h-4 text-[#FF8A24] shrink-0" />
            <span>
              {championTeam ? (
                <>
                  Champion:{' '}
                  <strong className="text-[#FF8A24]">{championTeam.name}</strong>
                </>
              ) : (
                <>Tournament Honors</>
              )}
              {championTeam && selectedTournament.playerOfTournament ? ' · ' : ''}
              {selectedTournament.playerOfTournament && (
                <>
                  Player of the Tournament:{' '}
                  <strong className="text-[#00D9FF]">
                    {selectedTournament.playerOfTournament}
                  </strong>
                </>
              )}
            </span>
          </div>
          <span className="font-mono-tabular text-slate-400">
            {selectedTournament.startDate}
            {selectedTournament.endDate ? ` → ${selectedTournament.endDate}` : ''}
          </span>
        </div>
      )}

      {/* 5 KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-[#10233D] border border-white/10">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Fixtures Completed
          </p>
          <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {leaderboards?.summary.completedMatches ?? selectedTournament.matchesCompleted}
            <span className="text-sm text-slate-400 font-normal">
              /{Math.max(tournamentMatches.length, selectedTournament.matchesTotal)}
            </span>
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#10233D] border border-white/10">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            No Results
          </p>
          <p className="font-mono-tabular text-2xl font-bold text-[#FF8A24] mt-1">
            {leaderboards?.summary.noResultMatches ?? 0}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#10233D] border border-white/10">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Total Runs
          </p>
          <p className="font-mono-tabular text-2xl font-bold text-[#00D9FF] mt-1">
            {leaderboards?.summary.totalRunsScored ?? 0}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#10233D] border border-white/10">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Total Wickets
          </p>
          <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {leaderboards?.summary.totalWicketsTaken ?? 0}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#10233D] border border-white/10 col-span-2 sm:col-span-1">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Highest Team Total
          </p>
          <p className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {leaderboards?.summary.highestTeamScore ?? 0}
          </p>
        </div>
      </div>

      {/* Primary Section Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#10233D] border border-white/10 w-fit max-w-full overflow-x-auto">
        {(
          [
            { id: 'standings', label: 'Points Table & NRR', icon: Trophy },
            { id: 'fixtures', label: `Fixtures & Results (${tournamentMatches.length})`, icon: Calendar },
            { id: 'teams', label: `Team Statistics (${standings.length})`, icon: Shield },
            { id: 'leaderboards', label: 'Leaderboards & Awards', icon: Award },
          ] as Array<{
            id: AnalyticsSubTab;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
          }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#00D9FF] text-[#071426]'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: POINTS TABLE & NRR */}
      {subTab === 'standings' && (
        <div className="space-y-4">
          {standings.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">
                No teams registered in {selectedTournament.name}.
              </p>
              <p className="text-xs text-slate-400">
                Assign teams to this tournament to compute ICC Net Run Rate and standings.
              </p>
            </div>
          ) : (
            groupedStandings.map((group) => (
              <section
                key={group.groupName}
                className="rounded-xl bg-[#10233D] border border-white/10 overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold text-white">
                    {group.groupName}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Q = Playoff Qualifier · All-out innings scaled to scheduled overs
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400 bg-[#071426]/60">
                        <th className="py-3 px-4 font-medium">Pos</th>
                        <th className="py-3 px-4 font-medium">Team</th>
                        <th className="py-3 px-3 font-medium text-right">P</th>
                        <th className="py-3 px-3 font-medium text-right">W</th>
                        <th className="py-3 px-3 font-medium text-right">L</th>
                        <th className="py-3 px-3 font-medium text-right">T</th>
                        <th className="py-3 px-3 font-medium text-right">NR</th>
                        <th className="py-3 px-3 font-medium text-right">Pts</th>
                        <th className="py-3 px-3 font-medium text-right">NRR</th>
                        <th className="py-3 px-3 font-medium text-right">For</th>
                        <th className="py-3 px-3 font-medium text-right">Against</th>
                        <th className="py-3 px-4 font-medium text-right">Form</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {group.rows.map((row) => (
                        <tr key={row.team.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4 font-mono-tabular text-xs text-slate-300">
                            {row.position}
                            {row.qualified && (
                              <span
                                className="ml-1.5 text-[#00D9FF] font-bold"
                                title="Qualifying position"
                              >
                                Q
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5 min-w-[160px]">
                              <TeamCrest
                                shortCode={row.team.shortCode}
                                primaryColor={row.team.primaryColor}
                                secondaryColor={row.team.secondaryColor}
                                logoUrl={row.team.logoUrl}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-white truncate">
                                  {row.team.name}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">
                                  {row.team.shortCode} · Capt. {row.team.captainName}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-200">
                            {row.played}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-[#00D9FF] font-semibold">
                            {row.wins}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-300">
                            {row.losses}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-300">
                            {row.ties}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-[#FF8A24]">
                            {row.noResults}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular font-bold text-white">
                            {row.points}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono-tabular font-semibold ${
                              row.nrr > 0
                                ? 'text-[#00D9FF]'
                                : row.nrr < 0
                                  ? 'text-[#FF8A24]'
                                  : 'text-slate-300'
                            }`}
                          >
                            {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-xs text-slate-300 whitespace-nowrap">
                            {row.ballsFacedAdjusted > 0
                              ? `${row.runsFor}/${row.oversFacedDisplay}`
                              : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-xs text-slate-300 whitespace-nowrap">
                            {row.ballsBowledAdjusted > 0
                              ? `${row.runsAgainst}/${row.oversBowledDisplay}`
                              : '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1">
                              {row.formStreak.length === 0 ? (
                                <span className="text-xs text-slate-500">—</span>
                              ) : (
                                row.formStreak.map((code, i) => (
                                  <span
                                    key={`${row.team.id}-f-${i}`}
                                    className={`w-6 h-6 rounded inline-flex items-center justify-center font-mono-tabular text-[11px] font-bold border ${
                                      code === 'W'
                                        ? 'bg-[#00D9FF]/15 border-[#00D9FF]/40 text-[#00D9FF]'
                                        : code === 'L'
                                          ? 'bg-[#071426] border-white/15 text-slate-400'
                                          : 'bg-[#FF8A24]/15 border-[#FF8A24]/40 text-[#FF8A24]'
                                    }`}
                                  >
                                    {code}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="px-5 py-3 border-t border-white/10 bg-[#071426]/40 text-[11px] text-slate-400">
                  Official ICC NRR Formula: (Runs Scored / Adjusted Overs Faced) − (Runs
                  Conceded / Adjusted Overs Bowled). Teams bowled out before their quota are
                  assigned full scheduled overs; No Result matches award points and are excluded
                  from NRR overs.
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* TAB 2: FIXTURES & RESULTS */}
      {subTab === 'fixtures' && (
        <div className="space-y-4">
          {stageGroups.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">
                No fixtures scheduled for {selectedTournament.name}.
              </p>
              <p className="text-xs text-slate-400">
                Schedule league or knockout matches to track outcomes here.
              </p>
            </div>
          ) : (
            stageGroups.map((group) => (
              <section
                key={group.stage}
                className="rounded-xl bg-[#10233D] border border-white/10 overflow-hidden"
              >
                <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">
                    {group.stage}
                  </h2>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {group.fixtures.length} Match{group.fixtures.length === 1 ? '' : 'es'}
                  </span>
                </div>

                <div className="divide-y divide-white/10">
                  {group.fixtures.map((m) => {
                    const teamA = teamMap.get(m.teamAId);
                    const teamB = teamMap.get(m.teamBId);
                    return (
                      <div
                        key={m.id}
                        className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className={`font-semibold ${
                                m.status === 'LIVE'
                                  ? 'text-[#FF8A24]'
                                  : m.status === 'UPCOMING'
                                    ? 'text-[#00D9FF]'
                                    : 'text-slate-300'
                              }`}
                            >
                              {m.status === 'INNINGS_BREAK' ? 'INNINGS BREAK' : m.status}
                            </span>
                            <span className="text-slate-500">·</span>
                            <span className="font-semibold text-white">{m.matchNumber}</span>
                            <span className="text-slate-500">·</span>
                            <span className="text-slate-400 font-mono-tabular">
                              {m.scheduledAt}
                            </span>
                            <span className="text-slate-500">·</span>
                            <span className="text-slate-400">{m.venue}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-sm sm:text-base font-bold text-white">
                            <span>{teamA?.name ?? m.teamAId}</span>
                            {m.innings1Summary && (
                              <span className="font-mono-tabular text-[#00D9FF] text-xs sm:text-sm">
                                {teamMap.get(m.innings1Summary.battingTeamId)?.shortCode}:{' '}
                                {m.innings1Summary.runs}/{m.innings1Summary.wickets} (
                                {m.innings1Summary.oversDisplay} ov)
                              </span>
                            )}
                            <span className="text-slate-500 text-xs font-normal">vs</span>
                            <span>{teamB?.name ?? m.teamBId}</span>
                            {m.innings2Summary && (
                              <span className="font-mono-tabular text-[#FF8A24] text-xs sm:text-sm">
                                {teamMap.get(m.innings2Summary.battingTeamId)?.shortCode}:{' '}
                                {m.innings2Summary.runs}/{m.innings2Summary.wickets} (
                                {m.innings2Summary.oversDisplay} ov)
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-300">
                            {m.resultSummary ?? m.tossSummary}
                            {m.playerOfMatch ? ` · POTM: ${m.playerOfMatch}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isAdmin && onMarkNoResult && m.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => onMarkNoResult(m.id)}
                              className="px-3 py-1.5 rounded-lg border border-[#FF8A24]/40 text-xs font-semibold text-[#FF8A24] hover:bg-[#FF8A24]/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Mark No Result
                            </button>
                          )}
                          {isAdmin && onOpenScorer && (
                            <button
                              type="button"
                              onClick={() => onOpenScorer(m.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#FF8A24] text-[#071426] text-xs font-semibold hover:bg-[#FFA04D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              {m.status === 'COMPLETED' ? 'View Scorer' : 'Open Scorer'}
                            </button>
                          )}
                          {isAdmin && onInspectMatch && (
                            <button
                              type="button"
                              onClick={() => onInspectMatch(m)}
                              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Preview
                            </button>
                          )}
                          {onOpenMatchLive && (
                            <button
                              type="button"
                              onClick={() => onOpenMatchLive(m.id)}
                              className="px-3 py-1.5 rounded-lg border border-[#00D9FF]/40 text-xs font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Live Center
                            </button>
                          )}
                          {onOpenMatchScorecard && (
                            <button
                              type="button"
                              onClick={() => onOpenMatchScorecard(m.id)}
                              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Scorecard
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* TAB 3: TEAM STATISTICS */}
      {subTab === 'teams' && (
        <div className="space-y-4">
          {standings.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#10233D] border border-white/10 text-center">
              <p className="text-sm font-semibold text-white">No teams to compare yet.</p>
            </div>
          ) : (
            <section className="rounded-xl bg-[#10233D] border border-white/10 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#00D9FF]" />
                  <h2 className="font-display text-lg font-bold text-white">
                    Team Scoring Rate & Comparative Metrics
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  Run Rate For vs Run Rate Against (Adjusted Overs)
                </span>
              </div>

              <div className="divide-y divide-white/10">
                {standings.map((row) => {
                  const forWidth = Math.min(
                    100,
                    Math.round((row.runRateFor / maxRunRatePeak) * 100)
                  );
                  const againstWidth = Math.min(
                    100,
                    Math.round((row.runRateAgainst / maxRunRatePeak) * 100)
                  );
                  return (
                    <div
                      key={row.team.id}
                      className="p-4 sm:px-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                    >
                      <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                        <TeamCrest
                          shortCode={row.team.shortCode}
                          primaryColor={row.team.primaryColor}
                          secondaryColor={row.team.secondaryColor}
                          logoUrl={row.team.logoUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {row.team.name}
                          </p>
                          <p className="text-xs text-slate-400 font-mono-tabular">
                            Win Rate {row.winRate}% · Highest Total{' '}
                            {row.highestScore > 0 ? row.highestScore : '—'}
                          </p>
                        </div>
                      </div>

                      <div className="lg:col-span-5 space-y-2">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-mono-tabular">
                            <span className="text-slate-300">
                              Scoring Rate ({row.runsFor} runs / {row.oversFacedDisplay} ov)
                            </span>
                            <span className="text-[#00D9FF] font-semibold">
                              {row.runRateFor.toFixed(2)} RPO
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#071426] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#00D9FF]"
                              style={{ width: `${forWidth}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-mono-tabular">
                            <span className="text-slate-300">
                              Conceding Rate ({row.runsAgainst} runs / {row.oversBowledDisplay} ov)
                            </span>
                            <span className="text-[#FF8A24] font-semibold">
                              {row.runRateAgainst.toFixed(2)} RPO
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#071426] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#FF8A24]"
                              style={{ width: `${againstWidth}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-4 font-mono-tabular text-xs">
                        <div className="text-right">
                          <p className="text-slate-400">Points</p>
                          <p className="text-base font-bold text-white">{row.points}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-slate-400">NRR</p>
                          <p
                            className={`text-base font-bold ${
                              row.nrr >= 0 ? 'text-[#00D9FF]' : 'text-[#FF8A24]'
                            }`}
                          >
                            {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: LEADERBOARDS & PLAYER STATISTICS */}
      {subTab === 'leaderboards' && leaderboards && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#10233D] border border-white/10 w-fit max-w-full overflow-x-auto">
            {LEADERBOARD_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLeaderboardTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  leaderboardTab === tab.id
                    ? 'bg-[#FF8A24] text-[#071426]'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeLeaderboardRows.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-2">
              <Zap className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-white">
                No qualified performances recorded for this category yet.
              </p>
              <p className="text-xs text-slate-400">
                Complete matches with ball-by-ball player stats to populate tournament
                leaderboards.
              </p>
            </div>
          ) : (
            <>
              {/* Top 3 Performers Highlight Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activeLeaderboardRows.slice(0, 3).map((p, idx) => {
                  const primaryMetric =
                    leaderboardTab === 'runs'
                      ? `${p.runs} Runs`
                      : leaderboardTab === 'wickets'
                        ? `${p.wickets} Wkts`
                        : leaderboardTab === 'strikeRate'
                          ? `${p.strikeRate.toFixed(1)} SR`
                          : leaderboardTab === 'economy'
                            ? `${p.economy.toFixed(2)} Econ`
                            : leaderboardTab === 'potm'
                              ? `${p.potmAwards} POTM`
                              : `${p.mvpPoints} Pts`;
                  const secondaryMetric =
                    leaderboardTab === 'runs'
                      ? `SR ${p.strikeRate.toFixed(1)} · ${p.fours}x4 · ${p.sixes}x6`
                      : leaderboardTab === 'wickets'
                        ? `Econ ${p.economy.toFixed(2)} · ${p.oversDisplay} ov`
                        : leaderboardTab === 'strikeRate'
                          ? `${p.runs} runs (${p.ballsFaced} balls)`
                          : leaderboardTab === 'economy'
                            ? `${p.runsConceded} runs in ${p.oversDisplay} ov`
                            : leaderboardTab === 'potm'
                              ? `${p.runs}R · ${p.wickets}W`
                              : `${p.runs}R · ${p.wickets}W · ${p.potmAwards} POTM`;

                  return (
                    <div
                      key={p.playerId}
                      className="p-4 rounded-xl bg-[#10233D] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-slate-400">
                          Rank #{idx + 1} · {p.teamShortCode}
                        </p>
                        <p className="font-display text-lg font-bold text-white truncate mt-0.5">
                          {p.name}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {secondaryMetric}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-tabular text-xl font-bold text-[#00D9FF]">
                          {primaryMetric}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono-tabular">
                          {p.matches} Mat
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Full Leaderboard Table */}
              <section className="rounded-xl bg-[#10233D] border border-white/10 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#FF8A24]" />
                    <h2 className="font-display text-lg font-bold text-white">
                      {LEADERBOARD_TABS.find((t) => t.id === leaderboardTab)?.label}
                    </h2>
                  </div>
                  {(leaderboardTab === 'strikeRate' || leaderboardTab === 'economy') && (
                    <span className="text-xs text-slate-400">
                      {leaderboardTab === 'strikeRate'
                        ? `Minimum qualification: ${leaderboards.summary.minBallsForStrikeRate} balls faced`
                        : `Minimum qualification: ${(
                            leaderboards.summary.minBallsForEconomy / 6
                          ).toFixed(0)} overs bowled`}
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400 bg-[#071426]/60">
                        <th className="py-3 px-4 font-medium">#</th>
                        <th className="py-3 px-4 font-medium">Player</th>
                        <th className="py-3 px-3 font-medium">Team</th>
                        <th className="py-3 px-3 font-medium text-right">Mat</th>
                        <th className="py-3 px-3 font-medium text-right">Runs</th>
                        <th className="py-3 px-3 font-medium text-right">Balls</th>
                        <th className="py-3 px-3 font-medium text-right">4s/6s</th>
                        <th className="py-3 px-3 font-medium text-right">SR</th>
                        <th className="py-3 px-3 font-medium text-right">Wkts</th>
                        <th className="py-3 px-3 font-medium text-right">Overs</th>
                        <th className="py-3 px-3 font-medium text-right">Econ</th>
                        <th className="py-3 px-3 font-medium text-right">POTM</th>
                        <th className="py-3 px-4 font-medium text-right">MVP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {activeLeaderboardRows.map((p, idx) => (
                        <tr key={p.playerId} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4 font-mono-tabular text-xs text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-white whitespace-nowrap">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {p.role}
                              {p.jerseyNumber > 0 ? ` · #${p.jerseyNumber}` : ''}
                            </p>
                          </td>
                          <td className="py-3 px-3 text-xs font-semibold text-slate-300 whitespace-nowrap">
                            {p.teamShortCode}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-300">
                            {p.matches}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular font-bold text-white">
                            {p.runs}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-300">
                            {p.ballsFaced}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-300 whitespace-nowrap">
                            {p.fours}/{p.sixes}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-[#00D9FF]">
                            {p.strikeRate.toFixed(1)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular font-bold text-[#FF8A24]">
                            {p.wickets}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-300">
                            {p.oversDisplay}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-slate-200">
                            {p.economy > 0 ? p.economy.toFixed(2) : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular text-white">
                            {p.potmAwards}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#00D9FF]">
                            {p.mvpPoints}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* Match-by-Match Player of the Match Honors */}
          {leaderboards.potmMatches.length > 0 && (
            <section className="rounded-xl bg-[#10233D] border border-white/10 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-2">
                <Award className="w-4 h-4 text-[#FF8A24]" />
                <h3 className="font-display text-base font-bold text-white">
                  Match-by-Match Player of the Match Winners
                </h3>
              </div>
              <div className="divide-y divide-white/10">
                {leaderboards.potmMatches.map((award) => (
                  <div
                    key={award.matchId}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white">{award.matchNumber}</span>
                      <span className="mx-2 text-slate-500">·</span>
                      <span className="text-slate-300">{award.winnerText}</span>
                    </div>
                    <div className="font-semibold text-[#FF8A24]">
                      {award.playerOfMatch}
                      {award.teamShortCode ? ` (${award.teamShortCode})` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
