import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  MapPin,
  Pencil,
  Plus,
  Shield,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Match, Player, Team, Tournament } from '../../types/vcl';
import {
  getTournamentCompletionRate,
  getTournamentFixtures,
} from '../../utils/selectors';
import {
  MIN_BOWLERS_PER_TEAM,
  formatPlayerRoleLabel,
  isBowlerRole,
  isPlayerCaptain,
  sortSquadCaptainFirst,
} from '../../utils/managementHelpers';
import { computeTournamentAnalyticsStandings } from '../../utils/tournamentAnalytics';
import { TeamCrest } from '../VclLogo';

function isSafeMediaUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
}

interface TournamentDetailModalProps {
  tournament: Tournament;
  teams: Team[];
  matches: Match[];
  isAdmin: boolean;
  onClose: () => void;
  onEditTournament: (t: Tournament) => void;
  onOpenAnalytics?: (t: Tournament) => void;
  onScheduleMatch: () => void;
  onOpenScorer: (matchId: string) => void;
  onInspectMatch: (match: Match) => void;
}

export const TournamentDetailModal: React.FC<TournamentDetailModalProps> = ({
  tournament,
  teams,
  matches,
  isAdmin,
  onClose,
  onEditTournament,
  onOpenAnalytics,
  onScheduleMatch,
  onOpenScorer,
  onInspectMatch,
}) => {
  const [activeTab, setActiveTab] = useState<'fixtures' | 'standings'>('fixtures');
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const fixtures = getTournamentFixtures(matches, tournament.id);
  const standings = computeTournamentAnalyticsStandings({
    tournament,
    tournamentId: tournament.id,
    teams,
    matches,
  });
  const completionPct = getTournamentCompletionRate(tournament);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trn-detail-title"
    >
      <div className="w-full max-w-4xl bg-[#10233D] border border-white/15 rounded-xl overflow-hidden text-white max-h-[90vh] flex flex-col">
        {/* Banner Header */}
        <div className="relative bg-[#071426] border-b border-white/10">
          {isSafeMediaUrl(tournament.bannerUrl) && (
            <img
              src={tournament.bannerUrl}
              alt={`${tournament.name} banner`}
              referrerPolicy="no-referrer"
              className="w-full h-36 object-cover opacity-35"
            />
          )}
          <div
            className={`${
              isSafeMediaUrl(tournament.bannerUrl) ? 'absolute inset-0 bg-gradient-to-t from-[#071426] via-[#071426]/70 to-transparent' : ''
            } px-6 py-5 flex items-start justify-between gap-4`}
          >
            <div className="flex items-center gap-4 min-w-0">
              {isSafeMediaUrl(tournament.logoUrl) ? (
                <img
                  src={tournament.logoUrl}
                  alt={`${tournament.name} logo`}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover border border-white/20 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-[#10233D] border border-[#00D9FF]/30 flex items-center justify-center shrink-0">
                  <Trophy className="w-6 h-6 text-[#00D9FF]" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs text-slate-300 truncate">
                  {tournament.shortCode} · {tournament.ballType} · {tournament.oversPerInnings} Overs (
                  {tournament.format})
                  {tournament.stageFormat ? ` · ${tournament.stageFormat}` : ''}
                </p>
                <h2
                  id="trn-detail-title"
                  className="font-display text-2xl font-bold text-white truncate mt-0.5"
                >
                  {tournament.name}
                </h2>
                <p className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#00D9FF]" />
                    {tournament.venue}, {tournament.district}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Calendar className="w-3.5 h-3.5 text-[#FF8A24]" />
                    {tournament.startDate}
                    {tournament.endDate ? ` → ${tournament.endDate}` : ''}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEditTournament(tournament);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close tournament details"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Sub-header & Tabs */}
        <div className="px-6 py-3 border-b border-white/10 bg-[#071426]/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#071426] border border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab('fixtures')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'fixtures'
                  ? 'bg-[#00D9FF] text-[#071426]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Fixtures ({fixtures.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('standings')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                activeTab === 'standings'
                  ? 'bg-[#00D9FF] text-[#071426]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Standings ({standings.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="font-mono-tabular">
              Progress: {tournament.matchesCompleted}/{tournament.matchesTotal} ({completionPct}%)
            </span>
            {onOpenAnalytics && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAnalytics(tournament);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] font-semibold hover:bg-[#00D9FF]/10 cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Full Analytics</span>
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onScheduleMatch();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF8A24] text-[#071426] font-semibold hover:bg-[#FFA04D] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Fixture</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {activeTab === 'fixtures' ? (
            fixtures.length === 0 ? (
              <div className="p-8 rounded-xl bg-[#071426] border border-white/10 text-center space-y-2">
                <p className="text-sm font-semibold text-white">No fixtures scheduled yet.</p>
                <p className="text-xs text-slate-400">
                  Schedule matches under this tournament to populate fixtures and live scores.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#071426]">
                {fixtures.map((m) => {
                  const teamA = teamMap.get(m.teamAId);
                  const teamB = teamMap.get(m.teamBId);
                  return (
                    <div
                      key={m.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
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
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-300 font-medium">{m.matchNumber}</span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400 font-mono-tabular">{m.scheduledAt}</span>
                        </div>
                        <p className="font-semibold text-white mt-1">
                          {teamA?.name ?? 'TBA'} vs {teamB?.name ?? 'TBA'}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {m.resultSummary ?? m.tossSummary}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenScorer(m.id);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#FF8A24] text-[#071426] hover:bg-[#FFA04D] cursor-pointer"
                        >
                          Score
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspectMatch(m);
                          }}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : standings.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#071426] border border-white/10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No teams registered yet.</p>
              <p className="text-xs text-slate-400">
                Register teams into {tournament.shortCode} to view points and Net Run Rate standings.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#071426]">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400">
                    <th className="py-3 px-4 font-medium">#</th>
                    <th className="py-3 px-4 font-medium">Team</th>
                    <th className="py-3 px-3 font-medium text-right">P</th>
                    <th className="py-3 px-3 font-medium text-right">W</th>
                    <th className="py-3 px-3 font-medium text-right">L</th>
                    <th className="py-3 px-3 font-medium text-right">T</th>
                    <th className="py-3 px-3 font-medium text-right">NR</th>
                    <th className="py-3 px-3 font-medium text-right">Pts</th>
                    <th className="py-3 px-4 font-medium text-right">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {standings.map((row, idx) => (
                    <tr key={row.team.id} className="hover:bg-white/5">
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <TeamCrest
                            shortCode={row.team.shortCode}
                            primaryColor={row.team.primaryColor}
                            secondaryColor={row.team.secondaryColor}
                            logoUrl={row.team.logoUrl}
                            size="sm"
                          />
                          <div>
                            <p className="font-semibold text-white">{row.team.name}</p>
                            <p className="text-xs text-slate-400">Capt. {row.team.captainName}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-slate-200">
                        {row.played}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-[#00D9FF]">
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
                      <td className="py-3 px-4 text-right font-mono-tabular text-slate-200">
                        {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface TeamSquadModalProps {
  team: Team;
  tournament?: Tournament;
  players: Player[];
  allPlayers: Player[];
  isAdmin: boolean;
  onClose: () => void;
  onEditTeam: (team: Team) => void;
  onSetCaptain?: (team: Team, captainName: string) => void;
  onAddPlayerToTeam: (teamId: string) => void;
  onEditPlayer: (player: Player) => void;
  onReassignPlayerTeam: (player: Player, targetTeamId: string) => void;
  onDeletePlayer: (player: Player) => void;
}

export const TeamSquadModal: React.FC<TeamSquadModalProps> = ({
  team,
  tournament,
  players,
  allPlayers,
  isAdmin,
  onClose,
  onEditTeam,
  onSetCaptain,
  onAddPlayerToTeam,
  onEditPlayer,
  onReassignPlayerTeam,
  onDeletePlayer,
}) => {
  const otherPlayers = allPlayers.filter((p) => p.teamId !== team.id);
  const [transferPlayerId, setTransferPlayerId] = useState(otherPlayers[0]?.id ?? '');
  const effectiveTransferId = otherPlayers.some((p) => p.id === transferPlayerId)
    ? transferPlayerId
    : (otherPlayers[0]?.id ?? '');

  const orderedPlayers = sortSquadCaptainFirst(players, team.captainName);
  const bowlerCount = players.filter((p) => isBowlerRole(p.role)).length;
  const needsBowlers = bowlerCount < MIN_BOWLERS_PER_TEAM;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="squad-modal-title"
    >
      <div className="w-full max-w-3xl bg-[#10233D] border border-white/15 rounded-xl overflow-hidden text-white max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-white/10 bg-[#071426]/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <TeamCrest
              shortCode={team.shortCode}
              primaryColor={team.primaryColor}
              secondaryColor={team.secondaryColor}
              logoUrl={team.logoUrl}
              size="lg"
            />
            <div className="min-w-0">
              <h2 id="squad-modal-title" className="font-display text-2xl font-bold truncate">
                {team.name} · Squad ({players.length})
              </h2>
              <p className="text-xs text-slate-300 truncate">
                <span className="text-[#F5C451] font-semibold">Captain: {team.captainName}</span>
                {team.managerName ? ` · Manager: ${team.managerName}` : ''}
                {tournament ? ` · ${tournament.name}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditTeam(team);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Team</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close squad modal"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div
            className={`px-4 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
              needsBowlers
                ? 'bg-[#FF8A24]/10 border-[#FF8A24]/45 text-[#FFD1A1]'
                : 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
            }`}
          >
            <span className="font-semibold">
              Bowlers & All-Rounders: {bowlerCount} / {MIN_BOWLERS_PER_TEAM}{' '}
              {needsBowlers
                ? `(Add at least ${MIN_BOWLERS_PER_TEAM - bowlerCount} more)`
                : '(Ready)'}
            </span>
            <span className="text-[11px] opacity-85">Captain is always listed first</span>
          </div>

          {isAdmin && (
            <div className="p-4 rounded-xl bg-[#071426] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <select
                  aria-label="Assign existing player to squad"
                  value={effectiveTransferId}
                  onChange={(e) => setTransferPlayerId(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#10233D] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF] max-w-xs"
                >
                  {otherPlayers.length === 0 ? (
                    <option value="">No external players available</option>
                  ) : (
                    otherPlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.jerseyNumber} {p.name} ({formatPlayerRoleLabel(p.role)})
                      </option>
                    ))
                  )}
                </select>
                <button
                  type="button"
                  disabled={!effectiveTransferId}
                  onClick={() => {
                    const target = otherPlayers.find((p) => p.id === effectiveTransferId);
                    if (target) {
                      onReassignPlayerTeam(target, team.id);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#00D9FF]/40 text-xs font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/10 disabled:opacity-40 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Transfer to Squad</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddPlayerToTeam(team.id);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00D9FF] text-[#071426] text-xs font-semibold hover:bg-[#33E1FF] cursor-pointer shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register New Player</span>
              </button>
            </div>
          )}

          {orderedPlayers.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#071426] border border-white/10 text-center space-y-2">
              <Shield className="w-7 h-7 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-white">No players in this squad yet.</p>
              <p className="text-xs text-slate-400">
                Register new players (minimum {MIN_BOWLERS_PER_TEAM} bowlers) or transfer existing players into {team.shortCode}.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#071426]">
              {orderedPlayers.map((p) => {
                const isCap = isPlayerCaptain(p, team.captainName);
                return (
                  <div
                    key={p.id}
                    className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isCap ? 'bg-[#F5C451]/8' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isSafeMediaUrl(p.photoUrl) ? (
                        <img
                          src={p.photoUrl}
                          alt={p.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-lg object-cover border border-white/15 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-[#10233D] border border-white/15 flex items-center justify-center font-mono-tabular text-xs font-bold text-[#00D9FF] shrink-0">
                          #{p.jerseyNumber}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate flex items-center gap-2">
                          <span>{p.name}</span>
                          {isCap && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F5C451] text-[#071426] text-[10px] font-extrabold uppercase tracking-wide shrink-0">
                              Captain
                            </span>
                          )}
                          <span className="font-mono-tabular text-xs text-slate-400 shrink-0">
                            #{p.jerseyNumber}
                          </span>
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          <span className={isBowlerRole(p.role) ? 'text-[#00D9FF] font-medium' : ''}>
                            {formatPlayerRoleLabel(p.role)}
                          </span>{' '}
                          · {p.battingStyle} · {p.bowlingStyle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <div className="text-xs font-mono-tabular text-slate-300">
                        <span>{p.matches}M</span>
                        <span className="mx-1.5 text-slate-500">·</span>
                        <span className="text-white font-semibold">{p.runs}R</span>
                        <span className="mx-1.5 text-slate-500">·</span>
                        <span className="text-[#00D9FF]">{p.wickets}W</span>
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-1.5">
                          {onSetCaptain && !isCap && (
                            <button
                              type="button"
                              onClick={() => onSetCaptain(team, p.name)}
                              className="px-2 py-1 rounded-lg border border-[#F5C451]/45 text-[11px] font-semibold text-[#F5C451] hover:bg-[#F5C451]/15 cursor-pointer whitespace-nowrap"
                            >
                              Make C
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditPlayer(p);
                            }}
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
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface PlayerProfileModalProps {
  player: Player;
  team?: Team;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (player: Player) => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  player,
  team,
  isAdmin,
  onClose,
  onEdit,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-profile-title"
    >
      <div className="w-full max-w-lg bg-[#10233D] border border-white/15 rounded-xl overflow-hidden text-white">
        <div className="px-6 py-4 border-b border-white/10 bg-[#071426]/60 flex items-center justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            {isSafeMediaUrl(player.photoUrl) ? (
              <img
                src={player.photoUrl}
                alt={player.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border border-white/20 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-[#071426] border border-[#00D9FF]/40 flex items-center justify-center font-mono-tabular text-lg font-bold text-[#00D9FF] shrink-0">
                #{player.jerseyNumber}
              </div>
            )}
            <div className="min-w-0">
              <h2 id="player-profile-title" className="font-display text-2xl font-bold truncate">
                {player.name}
              </h2>
              <p className="text-xs text-slate-300 truncate">
                {team?.name ?? 'Unassigned Team'} · {player.role} · Jersey #{player.jerseyNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close player profile"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#071426] border border-white/10">
              <p className="text-slate-400">Batting Style</p>
              <p className="font-semibold text-white mt-0.5">{player.battingStyle}</p>
            </div>
            <div className="p-3 rounded-lg bg-[#071426] border border-white/10">
              <p className="text-slate-400">Bowling Style</p>
              <p className="font-semibold text-white mt-0.5">{player.bowlingStyle || 'None'}</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-300 mb-2">Career Statistics</p>
            <div className="grid grid-cols-5 gap-2 text-center">
              <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10">
                <p className="text-[11px] text-slate-400">Mat</p>
                <p className="font-mono-tabular text-base font-bold text-white mt-0.5">
                  {player.matches}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10">
                <p className="text-[11px] text-slate-400">Runs</p>
                <p className="font-mono-tabular text-base font-bold text-white mt-0.5">
                  {player.runs}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10">
                <p className="text-[11px] text-slate-400">SR</p>
                <p className="font-mono-tabular text-base font-bold text-[#00D9FF] mt-0.5">
                  {player.strikeRate.toFixed(1)}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10">
                <p className="text-[11px] text-slate-400">Wkts</p>
                <p className="font-mono-tabular text-base font-bold text-[#FF8A24] mt-0.5">
                  {player.wickets}
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-[#071426] border border-white/10">
                <p className="text-[11px] text-slate-400">Econ</p>
                <p className="font-mono-tabular text-base font-bold text-white mt-0.5">
                  {player.economy > 0 ? player.economy.toFixed(2) : '-'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Close
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(player);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Profile & Stats</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
