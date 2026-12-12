import {
  BallType,
  Match,
  MatchStatus,
  Player,
  PlayerRole,
  Team,
  Tournament,
  TournamentStatus,
} from '../types/vcl';

export function filterTournaments(
  tournaments: Tournament[],
  query: string,
  ballType: BallType | 'ALL',
  status: TournamentStatus | 'ALL'
): Tournament[] {
  const normalized = query.trim().toLowerCase();
  return tournaments.filter((item) => {
    if (ballType !== 'ALL' && item.ballType !== ballType) return false;
    if (status !== 'ALL' && item.status !== status) return false;
    if (!normalized) return true;
    return (
      item.name.toLowerCase().includes(normalized) ||
      item.district.toLowerCase().includes(normalized) ||
      item.venue.toLowerCase().includes(normalized) ||
      item.shortCode.toLowerCase().includes(normalized)
    );
  });
}

export function filterMatches(
  matches: Match[],
  teams: Team[],
  tournaments: Tournament[],
  query: string,
  status: MatchStatus | 'ALL',
  ballType: BallType | 'ALL'
): Match[] {
  const normalized = query.trim().toLowerCase();
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const tournamentMap = new Map(tournaments.map((t) => [t.id, t]));

  return matches.filter((match) => {
    if (status !== 'ALL' && match.status !== status) return false;
    if (ballType !== 'ALL' && match.ballType !== ballType) return false;
    if (!normalized) return true;

    const teamA = teamMap.get(match.teamAId);
    const teamB = teamMap.get(match.teamBId);
    const tournament = tournamentMap.get(match.tournamentId);

    return (
      match.matchNumber.toLowerCase().includes(normalized) ||
      match.venue.toLowerCase().includes(normalized) ||
      (teamA?.name.toLowerCase().includes(normalized) ?? false) ||
      (teamB?.name.toLowerCase().includes(normalized) ?? false) ||
      (tournament?.name.toLowerCase().includes(normalized) ?? false)
    );
  });
}

export function filterTeams(
  teams: Team[],
  query: string,
  tournamentId: string | 'ALL'
): Team[] {
  const normalized = query.trim().toLowerCase();
  return teams.filter((team) => {
    if (tournamentId !== 'ALL' && team.tournamentId !== tournamentId) return false;
    if (!normalized) return true;
    return (
      team.name.toLowerCase().includes(normalized) ||
      team.shortCode.toLowerCase().includes(normalized) ||
      team.district.toLowerCase().includes(normalized) ||
      team.captainName.toLowerCase().includes(normalized)
    );
  });
}

export function filterPlayers(
  players: Player[],
  teams: Team[],
  query: string,
  role: PlayerRole | 'ALL',
  teamId: string | 'ALL'
): Player[] {
  const normalized = query.trim().toLowerCase();
  const teamMap = new Map(teams.map((t) => [t.id, t]));

  return players.filter((player) => {
    if (role !== 'ALL' && player.role !== role) return false;
    if (teamId !== 'ALL' && player.teamId !== teamId) return false;
    if (!normalized) return true;
    const team = teamMap.get(player.teamId);
    return (
      player.name.toLowerCase().includes(normalized) ||
      player.bowlingStyle.toLowerCase().includes(normalized) ||
      (team?.name.toLowerCase().includes(normalized) ?? false)
    );
  });
}
