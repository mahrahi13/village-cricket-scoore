import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { BallType, Match, MatchStatus, Team, Tournament } from '../../types/vcl';
import { filterMatches } from '../../utils/filters';
import { TeamCrest } from '../VclLogo';

interface MatchesSectionProps {
  matches: Match[];
  teams: Team[];
  tournaments: Tournament[];
  isAdmin?: boolean;
  onOpenSchedule: () => void;
  onEditMatch: (match: Match) => void;
  onManageLineupToss: (match: Match) => void;
  onDeleteMatch: (match: Match) => void;
  onInspectMatch: (match: Match) => void;
  onOpenScorer: (matchId: string) => void;
  onOpenPublicLive: (matchId: string) => void;
  onOpenObsOverlay: (matchId: string) => void;
}

export const MatchesSection: React.FC<MatchesSectionProps> = ({
  matches,
  teams,
  tournaments,
  isAdmin = true,
  onOpenSchedule,
  onEditMatch,
  onManageLineupToss,
  onDeleteMatch,
  onInspectMatch,
  onOpenScorer,
  onOpenPublicLive,
  onOpenObsOverlay,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<MatchStatus | 'ALL'>('ALL');
  const [ballFilter, setBallFilter] = useState<BallType | 'ALL'>('ALL');

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const tournamentMap = useMemo(
    () => new Map(tournaments.map((t) => [t.id, t])),
    [tournaments]
  );

  const filtered = useMemo(
    () => filterMatches(matches, teams, tournaments, query, statusFilter, ballFilter),
    [matches, teams, tournaments, query, statusFilter, ballFilter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search matches"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search fixture, team, or ground..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#10233D] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00D9FF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#10233D] border border-white/10">
            {(['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'] as Array<MatchStatus | 'ALL'>).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-[#FF8A24] text-[#071426] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {st === 'ALL' ? 'All Statuses' : st}
                </button>
              )
            )}
          </div>

          <select
            aria-label="Filter matches by ball format"
            value={ballFilter}
            onChange={(e) => setBallFilter(e.target.value as BallType | 'ALL')}
            className="px-3 py-2 rounded-lg bg-[#10233D] border border-white/10 text-xs font-medium text-white focus:outline-none focus:border-[#00D9FF]"
          >
            <option value="ALL">All Ball Types</option>
            <option value="Tape Tennis">Tape Tennis</option>
            <option value="Hard Tennis">Hard Tennis</option>
            <option value="Leather Ball">Leather Ball</option>
          </select>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenSchedule}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Match</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-3">
          <p className="text-white font-semibold">No matches match your search.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('ALL');
              setBallFilter('ALL');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((m) => {
              const teamA = teamMap.get(m.teamAId);
              const teamB = teamMap.get(m.teamBId);
              const trn = tournamentMap.get(m.tournamentId);
              const xiCountA = m.teamAPlayingXI?.length ?? 0;
              const xiCountB = m.teamBPlayingXI?.length ?? 0;

              return (
                <article
                  key={m.id}
                  className="p-4 rounded-xl bg-[#10233D] border border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">
                      {m.matchNumber} · {trn?.shortCode ?? 'VCL'}
                    </span>
                    <span
                      className={`font-semibold ${
                        m.status === 'LIVE'
                          ? 'text-[#FF8A24]'
                          : m.status === 'UPCOMING'
                            ? 'text-[#00D9FF]'
                            : 'text-slate-400'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {teamA && (
                      <TeamCrest
                        shortCode={teamA.shortCode}
                        primaryColor={teamA.primaryColor}
                        secondaryColor={teamA.secondaryColor}
                        logoUrl={teamA.logoUrl}
                        size="sm"
                      />
                    )}
                    <span className="font-semibold text-sm text-white">
                      {teamA?.name ?? 'TBA'} vs {teamB?.name ?? 'TBA'}
                    </span>
                  </div>

                  <div className="text-xs text-slate-300 space-y-1">
                    <p className="text-slate-400">{m.tossSummary}</p>
                    <p>
                      {m.ballType} · {m.overs} ov ({m.format}) ·{' '}
                      <span className="font-mono-tabular text-[#00D9FF]">
                        XI: {xiCountA}/{xiCountB}
                      </span>
                    </p>
                    <p className="font-mono-tabular text-slate-200">
                      {m.status === 'LIVE' && m.scoreRuns !== undefined
                        ? `${m.scoreRuns}/${m.scoreWickets ?? 0} (${m.oversBowled} ov)`
                        : m.status === 'COMPLETED' && m.resultSummary
                          ? m.resultSummary
                          : m.scheduledAt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onOpenScorer(m.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] cursor-pointer"
                    >
                      Score
                    </button>
                    <button
                      type="button"
                      onClick={() => onManageLineupToss(m)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>XI & Toss</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPublicLive(m.id)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:border-[#00D9FF]/50 cursor-pointer"
                    >
                      Live
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenObsOverlay(m.id)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:border-[#00D9FF]/50 cursor-pointer"
                    >
                      OBS
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectMatch(m)}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-white hover:bg-white/10 cursor-pointer"
                    >
                      Preview
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditMatch(m)}
                          aria-label={`Edit ${m.matchNumber} (mobile)`}
                          className="p-1.5 rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMatch(m)}
                          aria-label={`Delete ${m.matchNumber} (mobile)`}
                          className="p-1.5 rounded-lg border border-white/15 text-[#FF8A24] hover:bg-[#FF8A24]/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-white/10 bg-[#10233D]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-3.5 px-5 font-medium">Fixture</th>
                  <th className="py-3.5 px-4 font-medium">Teams</th>
                  <th className="py-3.5 px-4 font-medium">Format, Venue & XI</th>
                  <th className="py-3.5 px-4 font-medium">Score / Schedule</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((m) => {
                  const teamA = teamMap.get(m.teamAId);
                  const teamB = teamMap.get(m.teamBId);
                  const trn = tournamentMap.get(m.tournamentId);
                  const xiCountA = m.teamAPlayingXI?.length ?? 0;
                  const xiCountB = m.teamBPlayingXI?.length ?? 0;

                  return (
                    <tr key={m.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-white">{m.matchNumber}</p>
                        <p className="text-xs text-slate-400">{trn?.shortCode ?? 'VCL'}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          {teamA && (
                            <TeamCrest
                              shortCode={teamA.shortCode}
                              primaryColor={teamA.primaryColor}
                              secondaryColor={teamA.secondaryColor}
                              logoUrl={teamA.logoUrl}
                              size="sm"
                            />
                          )}
                          <span className="font-medium text-white">
                            {teamA?.name ?? 'TBA'} vs {teamB?.name ?? 'TBA'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 truncate max-w-xs">
                          {m.tossSummary}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">
                        <p>
                          {m.ballType} · {m.overs} ov ({m.format})
                        </p>
                        <p className="text-slate-400">{m.venue}</p>
                        <p className="font-mono-tabular text-[11px] text-[#00D9FF] mt-0.5">
                          XI: {xiCountA}/{xiCountB} players
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-200">
                        {m.status === 'LIVE' && m.scoreRuns !== undefined
                          ? `${m.scoreRuns}/${m.scoreWickets ?? 0} (${m.oversBowled} ov)`
                          : m.status === 'COMPLETED' && m.resultSummary
                            ? m.resultSummary
                            : m.scheduledAt}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold">
                        <span
                          className={
                            m.status === 'LIVE'
                              ? 'text-[#FF8A24]'
                              : m.status === 'UPCOMING'
                                ? 'text-[#00D9FF]'
                                : 'text-slate-400'
                          }
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenScorer(m.id)}
                            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] transition-colors cursor-pointer"
                          >
                            Score
                          </button>
                          <button
                            type="button"
                            onClick={() => onManageLineupToss(m)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 transition-colors cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>XI & Toss</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenPublicLive(m.id)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:border-[#00D9FF]/50 hover:text-[#00D9FF] transition-colors cursor-pointer"
                          >
                            Live
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenObsOverlay(m.id)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:border-[#00D9FF]/50 hover:text-[#00D9FF] transition-colors cursor-pointer"
                          >
                            OBS
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectMatch(m)}
                            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            Preview
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditMatch(m)}
                                aria-label={`Edit ${m.matchNumber}`}
                                className="p-1.5 rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteMatch(m)}
                                aria-label={`Delete ${m.matchNumber}`}
                                className="p-1.5 rounded-lg border border-white/15 text-[#FF8A24] hover:bg-[#FF8A24]/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
