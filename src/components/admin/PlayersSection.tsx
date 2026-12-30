import React, { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Player, PlayerRole, Team } from '../../types/vcl';
import { filterPlayers } from '../../utils/filters';

import { formatPlayerRoleLabel, isPlayerCaptain } from '../../utils/managementHelpers';

interface PlayersSectionProps {
  players: Player[];
  teams: Team[];
  isAdmin?: boolean;
  onOpenAddPlayer: () => void;
  onViewPlayer: (player: Player) => void;
  onEditPlayer: (player: Player) => void;
  onDeletePlayer: (player: Player) => void;
}

const ROLES: Array<PlayerRole | 'ALL'> = [
  'ALL',
  'Batter',
  'Bowler',
  'All-Rounder',
  'Wicketkeeper',
];

export const PlayersSection: React.FC<PlayersSectionProps> = ({
  players,
  teams,
  isAdmin = true,
  onOpenAddPlayer,
  onViewPlayer,
  onEditPlayer,
  onDeletePlayer,
}) => {
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<PlayerRole | 'ALL'>('ALL');
  const [teamId, setTeamId] = useState<string>('ALL');

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const filtered = useMemo(() => {
    const base = filterPlayers(players, teams, query, role, teamId);
    return base.slice().sort((a, b) => {
      const aCap = isPlayerCaptain(a, teamMap.get(a.teamId)?.captainName) ? 0 : 1;
      const bCap = isPlayerCaptain(b, teamMap.get(b.teamId)?.captainName) ? 0 : 1;
      return aCap - bCap;
    });
  }, [players, teams, query, role, teamId, teamMap]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search players"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player name, team, or bowling style..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#10233D] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00D9FF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#10233D] border border-white/10">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  role === r
                    ? 'bg-[#00D9FF] text-[#071426] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {r === 'ALL' ? 'All Roles' : formatPlayerRoleLabel(r)}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter players by team"
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#10233D] border border-white/10 text-xs font-medium text-white focus:outline-none focus:border-[#00D9FF]"
          >
            <option value="ALL">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAddPlayer}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Player</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-3">
          <p className="text-white font-semibold">No players match your filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setRole('ALL');
              setTeamId('ALL');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((p) => {
              const team = teamMap.get(p.teamId);
              return (
                <article
                  key={p.id}
                  className="p-4 rounded-xl bg-[#10233D] border border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {p.photoUrl &&
                      (p.photoUrl.startsWith('https://') ||
                        p.photoUrl.startsWith('http://') ||
                        p.photoUrl.startsWith('/')) ? (
                        <img
                          src={p.photoUrl}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-[#071426] border border-white/15 flex items-center justify-center font-mono-tabular text-xs font-bold text-[#00D9FF] shrink-0">
                          #{p.jerseyNumber}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate flex items-center gap-1.5">
                          <span className="truncate">{p.name}</span>
                          {isPlayerCaptain(p, team?.captainName) && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F5C451] text-[#071426] text-[9px] font-extrabold uppercase shrink-0">
                              C
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {team?.name ?? 'Unassigned'} · {formatPlayerRoleLabel(p.role)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-2 text-center py-2 px-2 rounded-lg bg-[#071426] border border-white/10 text-xs font-mono-tabular">
                    <div>
                      <p className="text-[10px] text-slate-400">Mat</p>
                      <p className="font-semibold text-white">{p.matches}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Runs</p>
                      <p className="font-semibold text-white">{p.runs}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">SR</p>
                      <p className="font-semibold text-[#00D9FF]">{p.strikeRate.toFixed(1)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Wkts</p>
                      <p className="font-semibold text-white">{p.wickets}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Econ</p>
                      <p className="font-semibold text-slate-200">
                        {p.economy > 0 ? p.economy.toFixed(2) : '-'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onViewPlayer(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Profile</span>
                    </button>
                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditPlayer(p)}
                          aria-label={`Edit ${p.name} (mobile)`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlayer(p)}
                          aria-label={`Delete ${p.name} (mobile)`}
                          className="p-1.5 rounded-lg border border-white/15 text-[#FF8A24] hover:bg-[#FF8A24]/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
                  <th className="py-3.5 px-5 font-medium">Player</th>
                  <th className="py-3.5 px-4 font-medium">Team</th>
                  <th className="py-3.5 px-4 font-medium">Role & Style</th>
                  <th className="py-3.5 px-4 font-medium text-right">Mat</th>
                  <th className="py-3.5 px-4 font-medium text-right">Runs</th>
                  <th className="py-3.5 px-4 font-medium text-right">SR</th>
                  <th className="py-3.5 px-4 font-medium text-right">Wkts</th>
                  <th className="py-3.5 px-4 font-medium text-right">Econ</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-sm">
                {filtered.map((p) => {
                  const team = teamMap.get(p.teamId);
                  return (
                    <tr key={p.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          {p.photoUrl &&
                          (p.photoUrl.startsWith('https://') ||
                            p.photoUrl.startsWith('http://') ||
                            p.photoUrl.startsWith('/')) ? (
                            <img
                              src={p.photoUrl}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-[#071426] border border-white/15 flex items-center justify-center font-mono-tabular text-xs font-bold text-[#00D9FF] shrink-0">
                              #{p.jerseyNumber}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-white flex items-center gap-1.5">
                              <span>{p.name}</span>
                              {isPlayerCaptain(p, team?.captainName) && (
                                <span className="px-1.5 py-0.5 rounded bg-[#F5C451] text-[#071426] text-[9px] font-extrabold uppercase shrink-0">
                                  Captain
                                </span>
                              )}
                            </p>
                            <p className="text-xs font-mono-tabular text-slate-400">
                              #{p.jerseyNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {team?.name ?? 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">
                        <p className="font-medium text-white">{formatPlayerRoleLabel(p.role)}</p>
                        <p className="text-slate-400">
                          {p.battingStyle} · {p.bowlingStyle}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-200">
                        {p.matches}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-white">
                        {p.runs}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-[#00D9FF]">
                        {p.strikeRate.toFixed(1)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-white">
                        {p.wickets}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-300">
                        {p.economy > 0 ? p.economy.toFixed(2) : '-'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewPlayer(p)}
                            aria-label={`View ${p.name} career profile`}
                            className="p-1.5 rounded-lg border border-white/15 text-slate-200 hover:border-[#00D9FF]/50 hover:text-[#00D9FF] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditPlayer(p)}
                                aria-label={`Edit ${p.name}`}
                                className="p-1.5 rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePlayer(p)}
                                aria-label={`Delete ${p.name}`}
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
