import React, { useMemo, useState } from 'react';
import { BarChart3, Calendar, Eye, MapPin, Pencil, Plus, Search, Trash2, Trophy } from 'lucide-react';
import { BallType, Tournament, TournamentStatus } from '../../types/vcl';
import { filterTournaments } from '../../utils/filters';
import { getTournamentCompletionRate } from '../../utils/selectors';

interface TournamentsSectionProps {
  tournaments: Tournament[];
  isAdmin?: boolean;
  onOpenCreate: () => void;
  onViewTournament: (tournament: Tournament) => void;
  onOpenAnalytics?: (tournament: Tournament) => void;
  onEditTournament: (tournament: Tournament) => void;
  onDeleteTournament: (tournament: Tournament) => void;
}

function isSafeMediaUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
}

export const TournamentsSection: React.FC<TournamentsSectionProps> = ({
  tournaments,
  isAdmin = true,
  onOpenCreate,
  onViewTournament,
  onOpenAnalytics,
  onEditTournament,
  onDeleteTournament,
}) => {
  const [query, setQuery] = useState('');
  const [ballFilter, setBallFilter] = useState<BallType | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<TournamentStatus | 'ALL'>('ALL');

  const filtered = useMemo(
    () => filterTournaments(tournaments, query, ballFilter, statusFilter),
    [tournaments, query, ballFilter, statusFilter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search tournaments"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tournament, district, or venue..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#10233D] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00D9FF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#10233D] border border-white/10">
            {(['ALL', 'Tape Tennis', 'Hard Tennis', 'Leather Ball'] as Array<BallType | 'ALL'>).map(
              (ball) => (
                <button
                  key={ball}
                  type="button"
                  onClick={() => setBallFilter(ball)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    ballFilter === ball
                      ? 'bg-[#00D9FF] text-[#071426] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {ball === 'ALL' ? 'All Balls' : ball}
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#10233D] border border-white/10">
            {(['ALL', 'ACTIVE', 'UPCOMING', 'COMPLETED'] as Array<TournamentStatus | 'ALL'>).map(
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
                  {st === 'ALL' ? 'All' : st}
                </button>
              )
            )}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Tournament</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-3">
          <p className="text-white font-semibold">No tournaments found.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setBallFilter('ALL');
              setStatusFilter('ALL');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((t) => {
            const pct = getTournamentCompletionRate(t);
            return (
              <article
                key={t.id}
                className="rounded-xl bg-[#10233D] border border-white/10 overflow-hidden flex flex-col justify-between"
              >
                {isSafeMediaUrl(t.bannerUrl) && (
                  <div className="h-24 w-full bg-[#071426] overflow-hidden border-b border-white/10">
                    <img
                      src={t.bannerUrl}
                      alt={`${t.name} banner`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                      <span>
                        {t.shortCode} · {t.ballType} · {t.oversPerInnings} Overs ({t.format})
                        {t.stageFormat ? ` · ${t.stageFormat}` : ''}
                      </span>
                      <span
                        className={`font-semibold ${
                          t.status === 'ACTIVE'
                            ? 'text-[#00D9FF]'
                            : t.status === 'UPCOMING'
                              ? 'text-[#FF8A24]'
                              : 'text-slate-400'
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <div className="flex items-start gap-3 mt-3">
                      {isSafeMediaUrl(t.logoUrl) ? (
                        <img
                          src={t.logoUrl}
                          alt={`${t.name} logo`}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover border border-white/15 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[#071426] border border-[#00D9FF]/30 flex items-center justify-center shrink-0">
                          <Trophy className="w-5 h-5 text-[#00D9FF]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-display text-2xl font-bold text-white leading-snug">
                          {t.name}
                        </h3>
                        <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {t.venue}, {t.district} · {t.organizer}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {t.startDate}
                        {t.endDate ? ` → ${t.endDate}` : ''}
                        <span>· {t.teamCount} Teams</span>
                      </span>
                      <span className="font-mono-tabular text-white font-semibold">
                        {t.matchesCompleted}/{t.matchesTotal} Matches ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#071426] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#00D9FF]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewTournament(t)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Fixtures & Standings</span>
                        </button>
                        {onOpenAnalytics && (
                          <button
                            type="button"
                            onClick={() => onOpenAnalytics(t)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                          >
                            <BarChart3 className="w-3.5 h-3.5 text-[#FF8A24]" />
                            <span>Analytics</span>
                          </button>
                        )}
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEditTournament(t)}
                            aria-label={`Edit ${t.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTournament(t)}
                            aria-label={`Delete ${t.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-[#FF8A24] hover:bg-[#FF8A24]/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
