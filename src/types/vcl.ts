export type BallType = 'Tape Tennis' | 'Hard Tennis' | 'Leather Ball';

export type MatchFormat = 'T10' | 'T12' | 'T15' | 'T20' | 'Custom';

export type MatchStatus = 'LIVE' | 'UPCOMING' | 'INNINGS_BREAK' | 'COMPLETED';

export type MatchResultType = 'WIN' | 'TIE' | 'NO_RESULT';

export type TournamentStatus = 'ACTIVE' | 'UPCOMING' | 'COMPLETED';

export type PlayerRole = 'Batter' | 'Bowler' | 'All-Rounder' | 'Wicketkeeper';

export type UserRole = 'ADMIN' | 'SCORER';

export type RouteView =
  | 'home'
  | 'login'
  | 'admin'
  | 'scoring'
  | 'liveHub'
  | 'live'
  | 'scorecard'
  | 'tournament'
  | 'overlay';

export type AdminTab =
  | 'overview'
  | 'tournaments'
  | 'analytics'
  | 'matches'
  | 'teams'
  | 'players'
  | 'settings';

export type TournamentStageFormat = 'League' | 'Knockout' | 'Group + Knockout';

export type TossDecision = 'BAT' | 'BOWL';

export type FormResultCode = 'W' | 'L' | 'T' | 'NR';

export interface Tournament {
  id: string;
  name: string;
  shortCode: string;
  district: string;
  venue: string;
  ballType: BallType;
  format: MatchFormat;
  stageFormat?: TournamentStageFormat;
  oversPerInnings: number;
  teamCount: number;
  matchesTotal: number;
  matchesCompleted: number;
  status: TournamentStatus;
  startDate: string;
  endDate?: string;
  organizer: string;
  logoUrl?: string;
  bannerUrl?: string;
  winPoints?: number;
  tiePoints?: number;
  noResultPoints?: number;
  championTeamId?: string;
  playerOfTournament?: string;
}

export interface Team {
  id: string;
  name: string;
  shortCode: string;
  district: string;
  tournamentId: string;
  groupName?: string;
  captainName: string;
  managerName?: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  matchesPlayed: number;
  wins: number;
  losses: number;
  ties?: number;
  noResults?: number;
  points?: number;
  nrr: number;
  runsFor?: number;
  ballsFacedAdjusted?: number;
  runsAgainst?: number;
  ballsBowledAdjusted?: number;
  highestScore?: number;
  formStreak?: FormResultCode[];
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
  role: PlayerRole;
  battingStyle: 'Right-hand bat' | 'Left-hand bat';
  bowlingStyle: string;
  photoUrl?: string;
  jerseyNumber: number;
  matches: number;
  runs: number;
  ballsFaced?: number;
  fours?: number;
  sixes?: number;
  highestScore?: number;
  wickets: number;
  oversBalls?: number;
  runsConceded?: number;
  maidens?: number;
  potmAwards?: number;
  strikeRate: number;
  economy: number;
}

export interface LiveBatterLine {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  onStrike: boolean;
}

export interface LiveBowlerLine {
  name: string;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
}

export interface MatchInningsSummary {
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  scheduledOvers: number;
  isAllOut: boolean;
  oversDisplay: string;
  maxWickets?: number;
}

export interface MatchPlayerPerformance {
  playerId: string;
  name: string;
  teamId: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  oversBalls: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
}

export interface Match {
  id: string;
  matchNumber: string;
  tournamentId: string;
  teamAId: string;
  teamBId: string;
  venue: string;
  scheduledAt: string;
  overs: number;
  ballType: BallType;
  format: MatchFormat;
  stageLabel?: string;
  status: MatchStatus;
  tossSummary: string;
  tossWinnerTeamId?: string;
  tossDecision?: TossDecision;
  teamAPlayingXI?: string[];
  teamBPlayingXI?: string[];
  battingOrderTeamA?: string[];
  battingOrderTeamB?: string[];
  assignedScorerIds?: string[];
  battingFirstTeamId?: string;
  inningsNumber?: 1 | 2;
  battingTeamId?: string;
  scoreRuns?: number;
  scoreWickets?: number;
  oversBowled?: string;
  targetRuns?: number;
  currentRunRate?: number;
  requiredRunRate?: number;
  recentBalls?: string[];
  batters?: LiveBatterLine[];
  bowler?: LiveBowlerLine;
  resultType?: MatchResultType;
  winnerTeamId?: string;
  loserTeamId?: string;
  resultSummary?: string;
  playerOfMatch?: string;
  potmPlayerId?: string;
  innings1Summary?: MatchInningsSummary;
  innings2Summary?: MatchInningsSummary;
  playerPerformances?: MatchPlayerPerformance[];
  statsApplied?: boolean;
  published?: boolean;
}

export interface ActivityLogItem {
  id: string;
  title: string;
  detail: string;
  category: 'MATCH' | 'TOURNAMENT' | 'TEAM' | 'PLAYER';
  timestampLabel: string;
}

export interface AdminSession {
  uid?: string;
  email: string;
  displayName: string;
  role: UserRole;
  assignedMatchIds?: string[];
  signedInAt: string;
  isLocalPreview?: boolean;
}

export interface DashboardStats {
  totalMatches: number;
  liveMatches: number;
  upcomingMatches: number;
  completedMatches: number;
  totalTournaments: number;
  totalTeams: number;
  totalPlayers: number;
}

export interface FormatBreakdownItem {
  ballType: BallType;
  matchesCount: number;
  tournamentsCount: number;
  percentage: number;
}
