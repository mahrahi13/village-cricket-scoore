import {
  BallType,
  DashboardStats,
  FormatBreakdownItem,
  Match,
  Player,
  Team,
  Tournament,
} from '../types/vcl';

export function getDashboardStats(
  tournaments: Tournament[],
  teams: Team[],
  players: Player[],
  matches: Match[]
): DashboardStats {
  let liveMatches = 0;
  let upcomingMatches = 0;
  let completedMatches = 0;

  for (const match of matches) {
    if (match.status === 'LIVE') liveMatches += 1;
    else if (match.status === 'UPCOMING') upcomingMatches += 1;
    else if (match.status === 'COMPLETED') completedMatches += 1;
  }

  return {
    totalMatches: matches.length,
    liveMatches,
    upcomingMatches,
    completedMatches,
    totalTournaments: tournaments.length,
    totalTeams: teams.length,
    totalPlayers: players.length,
  };
}

export function getFormatBreakdown(
  tournaments: Tournament[],
  matches: Match[]
): FormatBreakdownItem[] {
  const ballTypes: BallType[] = ['Tape Tennis', 'Hard Tennis', 'Leather Ball'];
  const totalMatches = matches.length;

  return ballTypes.map((ballType) => {
    const matchesCount = matches.filter((m) => m.ballType === ballType).length;
    const tournamentsCount = tournaments.filter((t) => t.ballType === ballType).length;
    const percentage =
      totalMatches === 0 ? 0 : Math.round((matchesCount / totalMatches) * 100);

    return {
      ballType,
      matchesCount,
      tournamentsCount,
      percentage,
    };
  });
}

export function getPrimaryLiveMatch(matches: Match[]): Match | undefined {
  return matches.find((m) => m.status === 'LIVE') ?? matches[0];
}

export function getTournamentCompletionRate(tournament: Tournament): number {
  if (tournament.matchesTotal <= 0) return 0;
  const pct = Math.round((tournament.matchesCompleted / tournament.matchesTotal) * 100);
  return Math.max(0, Math.min(100, pct));
}

export interface StandingRow {
  team: Team;
  played: number;
  wins: number;
  losses: number;
  ties: number;
  noResults: number;
  points: number;
  nrr: number;
}

export function getTournamentFixtures(matches: Match[], tournamentId: string): Match[] {
  const orderWeight: Record<Match['status'], number> = {
    LIVE: 0,
    INNINGS_BREAK: 1,
    UPCOMING: 2,
    COMPLETED: 3,
  };
  return matches
    .filter((m) => m.tournamentId === tournamentId)
    .slice()
    .sort((a, b) => (orderWeight[a.status] ?? 4) - (orderWeight[b.status] ?? 4));
}

export function getTournamentStandings(teams: Team[], tournamentId: string): StandingRow[] {
  return teams
    .filter((team) => team.tournamentId === tournamentId)
    .map((team) => {
      const ties = team.ties ?? 0;
      const noResults = team.noResults ?? 0;
      const points = team.points ?? team.wins * 2 + ties + noResults;
      return {
        team,
        played: team.matchesPlayed,
        wins: team.wins,
        losses: team.losses,
        ties,
        noResults,
        points,
        nrr: team.nrr,
      };
    })
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.nrr !== a.nrr) return b.nrr - a.nrr;
      return b.wins - a.wins;
    });
}
