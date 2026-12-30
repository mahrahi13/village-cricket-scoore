import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { Player, Team, Tournament } from '../../types/vcl';
import { filterTeams } from '../../utils/filters';
import { MIN_BOWLERS_PER_TEAM, countTeamBowlers } from '../../utils/managementHelpers';
import { TeamCrest } from '../VclLogo';

interface TeamsSectionProps {
  teams: Team[];
  tournaments: Tournament[];
  players: Player[];
  isAdmin?: boolean;
  onOpenRegister: () => void;
  onManageSquad: (team: Team) => void;
  onEditTeam: (team: Team) => void;
  onDeleteTeam: (team: Team) => void;
}

export const TeamsSection: React.FC<TeamsSectionProps> = ({
  teams,
  tournaments,
  players,
  isAdmin = true,
  onOpenRegister,
  onManageSquad,
  onEditTeam,
  onDeleteTeam,
}) => {
  const [query, setQuery] = useState('');
  const [tournamentId, setTournamentId] = useState<string>('ALL');

  const tournamentMap = useMemo(
    () => new Map(tournaments.map((t) => [t.id, t])),
    [tournaments]
  );

  const filtered = useMemo(
    () => filterTeams(teams, query, tournamentId),
    [teams, query, tournamentId]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search teams"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search club, code, district, or captain..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#10233D] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#00D9FF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter teams by tournament"
            value={tournamentId}
            onChange={(e) => setTournamentId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#10233D] border border-white/10 text-xs font-medium text-white focus:outline-none focus:border-[#00D9FF]"
          >
            <option value="ALL">All Tournaments</option>
            {tournaments.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenRegister}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Register Team</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#10233D] border border-white/10 text-center space-y-3">
          <p className="text-white font-semibold">No teams match your filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTournamentId('ALL');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((team) => {
            const trn = tournamentMap.get(team.tournamentId);
            const squadCount = players.filter((p) => p.teamId === team.id).length;
            const bowlerCount = countTeamBowlers(players, team.id);
            const needsBowlers = bowlerCount < MIN_BOWLERS_PER_TEAM;

            return (
              <article
                key={team.id}
                className="p-5 rounded-xl bg-[#10233D] border border-white/10 flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start gap-3.5">
                  <TeamCrest
                    shortCode={team.shortCode}
                    primaryColor={team.primaryColor}
                    secondaryColor={team.secondaryColor}
                    logoUrl={team.logoUrl}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-xl font-bold text-white truncate">
                      {team.name}
                    </h3>
                    <p className="text-xs text-[#F5C451] font-medium truncate">
                      Captain: {team.captainName}
                    </p>
                    <p className="text-xs text-slate-300 truncate">
                      {team.district}
                      {team.managerName ? ` · Mgr. ${team.managerName}` : ''}
                    </p>
                    <p className="text-xs text-slate-400 truncate mt-1">
                      {trn?.name ?? 'Unassigned Tournament'}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/10">
                  <div className="grid grid-cols-5 gap-2 text-center">
                    <div>
                      <p className="text-[11px] text-slate-400">Played</p>
                      <p className="font-mono-tabular text-sm font-semibold text-white">
                        {team.matchesPlayed}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Wins</p>
                      <p className="font-mono-tabular text-sm font-semibold text-[#00D9FF]">
                        {team.wins}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">NRR</p>
                      <p className="font-mono-tabular text-sm font-semibold text-white">
                        {team.nrr >= 0 ? `+${team.nrr.toFixed(2)}` : team.nrr.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Squad</p>
                      <p className="font-mono-tabular text-sm font-semibold text-white">
                        {squadCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400">Bowlers</p>
                      <p
                        className={`font-mono-tabular text-sm font-semibold ${
                          needsBowlers ? 'text-[#FF8A24]' : 'text-emerald-400'
                        }`}
                      >
                        {bowlerCount}/{MIN_BOWLERS_PER_TEAM}
                      </p>
                    </div>
                  </div>
                  {needsBowlers && (
                    <p className="text-[11px] font-medium text-[#FF8A24] bg-[#FF8A24]/10 border border-[#FF8A24]/30 rounded-lg px-2.5 py-1.5">
                      Minimum {MIN_BOWLERS_PER_TEAM} Bowlers/All-Rounders required ({bowlerCount} added)
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onManageSquad(team)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Squad ({squadCount})</span>
                    </button>

                    {isAdmin && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditTeam(team)}
                          aria-label={`Edit ${team.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTeam(team)}
                          aria-label={`Delete ${team.name}`}
                          className="p-1.5 rounded-lg border border-white/15 text-[#FF8A24] hover:bg-[#FF8A24]/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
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
