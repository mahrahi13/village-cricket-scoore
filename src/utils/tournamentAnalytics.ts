import {
  FormResultCode,
  Match,
  MatchInningsSummary,
  MatchPlayerPerformance,
  MatchResultType,
  Player,
  PlayerRole,
  Team,
  Tournament,
} from '../types/vcl';

export interface PointsConfig {
  win: number;
  tie: number;
  noResult: number;
  loss: number;
}

export const DEFAULT_POINTS_CONFIG: PointsConfig = {
  win: 2,
  tie: 1,
  noResult: 1,
  loss: 0,
};

export function getTournamentPointsConfig(tournament?: Tournament): PointsConfig {
  return {
    win: tournament?.winPoints ?? DEFAULT_POINTS_CONFIG.win,
    tie: tournament?.tiePoints ?? DEFAULT_POINTS_CONFIG.tie,
    noResult: tournament?.noResultPoints ?? DEFAULT_POINTS_CONFIG.noResult,
    loss: DEFAULT_POINTS_CONFIG.loss,
  };
}

export function parseOversDisplayToBalls(oversDisplay?: string): number {
  if (!oversDisplay) return 0;
  const cleaned = String(oversDisplay).trim();
  const [ovPart, ballPart] = cleaned.split('.');
  const overs = Number.parseInt(ovPart || '0', 10);
  const balls = Number.parseInt(ballPart || '0', 10);
  if (!Number.isFinite(overs) || overs < 0) return 0;
  const safeBalls = Number.isFinite(balls) && balls >= 0 && balls < 6 ? balls : 0;
  return overs * 6 + safeBalls;
}

export function formatBallsAsOvers(legalBalls: number): string {
  const safe = Math.max(0, Math.floor(legalBalls));
  return `${Math.floor(safe / 6)}.${safe % 6}`;
}

/**
 * Applies the official ICC cricket NRR all-out rule:
 * If a batting side is dismissed before its full quota of overs (`isAllOut` or `wickets >= maxWickets`),
 * its overs faced divisor counts as the FULL scheduled overs for that innings.
 */
export function getAdjustedInningsBalls(
  summary: MatchInningsSummary,
  fallbackMaxWickets = 10
): number {
  const maxW = summary.maxWickets ?? fallbackMaxWickets;
  const scheduledBalls = Math.max(0, Math.round(summary.scheduledOvers * 6));
  const dismissedAllOut = Boolean(summary.isAllOut) || summary.wickets >= maxW;
  if (dismissedAllOut && scheduledBalls > 0) {
    return scheduledBalls;
  }
  return Math.max(0, Math.round(summary.legalBalls));
}

export function calculateCricketNRR(params: {
  runsFor: number;
  ballsFacedAdjusted: number;
  runsAgainst: number;
  ballsBowledAdjusted: number;
}): number {
  const { runsFor, ballsFacedAdjusted, runsAgainst, ballsBowledAdjusted } = params;
  const runRateFor = ballsFacedAdjusted > 0 ? runsFor / (ballsFacedAdjusted / 6) : 0;
  const runRateAgainst =
    ballsBowledAdjusted > 0 ? runsAgainst / (ballsBowledAdjusted / 6) : 0;
  const diff = runRateFor - runRateAgainst;
  if (!Number.isFinite(diff)) return 0;
  return Number(diff.toFixed(3));
}

export function deriveMatchOutcomeMetadata(params: {
  firstInnings: MatchInningsSummary;
  secondInnings: MatchInningsSummary;
  teamNames: Record<string, string>;
  isSuperOver?: boolean;
}): {
  resultType: MatchResultType;
  winnerTeamId?: string;
  loserTeamId?: string;
  resultSummary: string;
} {
  const { firstInnings, secondInnings, teamNames, isSuperOver } = params;
  const firstTeamName = teamNames[firstInnings.battingTeamId] ?? firstInnings.battingTeamId;
  const secondTeamName = teamNames[secondInnings.battingTeamId] ?? secondInnings.battingTeamId;
  const tag = isSuperOver ? ' (Super Over)' : '';

  if (secondInnings.runs > firstInnings.runs) {
    const maxW = secondInnings.maxWickets ?? (isSuperOver ? 2 : 10);
    const wktsRemaining = Math.max(1, maxW - secondInnings.wickets);
    return {
      resultType: 'WIN',
      winnerTeamId: secondInnings.battingTeamId,
      loserTeamId: firstInnings.battingTeamId,
      resultSummary: `${secondTeamName} won by ${wktsRemaining} wicket${
        wktsRemaining === 1 ? '' : 's'
      }${tag}`,
    };
  }

  if (secondInnings.runs === firstInnings.runs) {
    return {
      resultType: 'TIE',
      resultSummary: `Match Tied${tag}`,
    };
  }

  const runMargin = firstInnings.runs - secondInnings.runs;
  return {
    resultType: 'WIN',
    winnerTeamId: firstInnings.battingTeamId,
    loserTeamId: secondInnings.battingTeamId,
    resultSummary: `${firstTeamName} won by ${runMargin} run${runMargin === 1 ? '' : 's'}${tag}`,
  };
}

export interface TournamentStandingRow {
  position: number;
  team: Team;
  groupName: string;
  played: number;
  wins: number;
  losses: number;
  ties: number;
  noResults: number;
  points: number;
  nrr: number;
  runsFor: number;
  ballsFacedAdjusted: number;
  oversFacedDisplay: string;
  runsAgainst: number;
  ballsBowledAdjusted: number;
  oversBowledDisplay: string;
  runRateFor: number;
  runRateAgainst: number;
  highestScore: number;
  winRate: number;
  formStreak: FormResultCode[];
  qualified: boolean;
}

interface MutableTeamAccumulator {
  team: Team;
  played: number;
  wins: number;
  losses: number;
  ties: number;
  noResults: number;
  points: number;
  runsFor: number;
  ballsFacedAdjusted: number;
  runsAgainst: number;
  ballsBowledAdjusted: number;
  highestScore: number;
  formStreak: FormResultCode[];
  matchIdsCounted: number;
}

function resolveMatchInningsPair(
  match: Match
): [MatchInningsSummary, MatchInningsSummary] | null {
  if (match.innings1Summary && match.innings2Summary) {
    return [match.innings1Summary, match.innings2Summary];
  }
  return null;
}

function applyMatchToAccumulators(
  accMap: Map<string, MutableTeamAccumulator>,
  match: Match,
  pointsConfig: PointsConfig
): void {
  if (match.status !== 'COMPLETED') return;
  const accA = accMap.get(match.teamAId);
  const accB = accMap.get(match.teamBId);
  if (!accA && !accB) return;

  const resultType: MatchResultType =
    match.resultType ??
    (match.resultSummary?.toLowerCase().includes('no result')
      ? 'NO_RESULT'
      : match.winnerTeamId
        ? 'WIN'
        : match.resultSummary?.toLowerCase().includes('tied')
          ? 'TIE'
          : 'WIN');

  if (resultType === 'NO_RESULT') {
    for (const acc of [accA, accB]) {
      if (!acc) continue;
      acc.played += 1;
      acc.noResults += 1;
      acc.points += pointsConfig.noResult;
      acc.formStreak = [...acc.formStreak, 'NR' as FormResultCode].slice(-5);
      acc.matchIdsCounted += 1;
    }
    return;
  }

  const inningsPair = resolveMatchInningsPair(match);
  if (inningsPair) {
    for (const inn of inningsPair) {
      const batAcc = accMap.get(inn.battingTeamId);
      const bowlAcc = accMap.get(inn.bowlingTeamId);
      const adjBalls = getAdjustedInningsBalls(inn);
      if (batAcc) {
        batAcc.runsFor += inn.runs;
        batAcc.ballsFacedAdjusted += adjBalls;
        batAcc.highestScore = Math.max(batAcc.highestScore, inn.runs);
      }
      if (bowlAcc) {
        bowlAcc.runsAgainst += inn.runs;
        bowlAcc.ballsBowledAdjusted += adjBalls;
      }
    }
  }

  if (resultType === 'TIE') {
    for (const acc of [accA, accB]) {
      if (!acc) continue;
      acc.played += 1;
      acc.ties += 1;
      acc.points += pointsConfig.tie;
      acc.formStreak = [...acc.formStreak, 'T' as FormResultCode].slice(-5);
      acc.matchIdsCounted += 1;
    }
    return;
  }

  let winnerId = match.winnerTeamId;
  let loserId = match.loserTeamId;

  if (!winnerId && inningsPair) {
    const [i1, i2] = inningsPair;
    if (i2.runs > i1.runs) {
      winnerId = i2.battingTeamId;
      loserId = i1.battingTeamId;
    } else if (i1.runs > i2.runs) {
      winnerId = i1.battingTeamId;
      loserId = i2.battingTeamId;
    }
  }

  if (winnerId && !loserId) {
    loserId = winnerId === match.teamAId ? match.teamBId : match.teamAId;
  }

  if (winnerId) {
    const winAcc = accMap.get(winnerId);
    const loseAcc = loserId ? accMap.get(loserId) : undefined;
    if (winAcc) {
      winAcc.played += 1;
      winAcc.wins += 1;
      winAcc.points += pointsConfig.win;
      winAcc.formStreak = [...winAcc.formStreak, 'W' as FormResultCode].slice(-5);
      winAcc.matchIdsCounted += 1;
    }
    if (loseAcc) {
      loseAcc.played += 1;
      loseAcc.losses += 1;
      loseAcc.points += pointsConfig.loss;
      loseAcc.formStreak = [...loseAcc.formStreak, 'L' as FormResultCode].slice(-5);
      loseAcc.matchIdsCounted += 1;
    }
  }
}

function finalizeStandingRows(
  accumulators: MutableTeamAccumulator[],
  stageFormat?: Tournament['stageFormat'],
  nrrOverride?: Map<string, number>
): TournamentStandingRow[] {
  const rows: TournamentStandingRow[] = accumulators.map((acc) => {
    const runRateFor =
      acc.ballsFacedAdjusted > 0 ? acc.runsFor / (acc.ballsFacedAdjusted / 6) : 0;
    const runRateAgainst =
      acc.ballsBowledAdjusted > 0 ? acc.runsAgainst / (acc.ballsBowledAdjusted / 6) : 0;
    const computedNrr =
      acc.ballsFacedAdjusted > 0 || acc.ballsBowledAdjusted > 0
        ? calculateCricketNRR({
            runsFor: acc.runsFor,
            ballsFacedAdjusted: acc.ballsFacedAdjusted,
            runsAgainst: acc.runsAgainst,
            ballsBowledAdjusted: acc.ballsBowledAdjusted,
          })
        : nrrOverride?.get(acc.team.id) ?? acc.team.nrr ?? 0;

    return {
      position: 0,
      team: acc.team,
      groupName: acc.team.groupName?.trim() || 'Standings',
      played: acc.played,
      wins: acc.wins,
      losses: acc.losses,
      ties: acc.ties,
      noResults: acc.noResults,
      points: acc.points,
      nrr: computedNrr,
      runsFor: acc.runsFor,
      ballsFacedAdjusted: acc.ballsFacedAdjusted,
      oversFacedDisplay: formatBallsAsOvers(acc.ballsFacedAdjusted),
      runsAgainst: acc.runsAgainst,
      ballsBowledAdjusted: acc.ballsBowledAdjusted,
      oversBowledDisplay: formatBallsAsOvers(acc.ballsBowledAdjusted),
      runRateFor: Number(runRateFor.toFixed(2)),
      runRateAgainst: Number(runRateAgainst.toFixed(2)),
      highestScore: acc.highestScore,
      winRate: acc.played > 0 ? Math.round((acc.wins / acc.played) * 100) : 0,
      formStreak: acc.formStreak,
      qualified: false,
    };
  });

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.nrr !== a.nrr) return b.nrr - a.nrr;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.team.name.localeCompare(b.team.name);
  });

  if (stageFormat === 'Group + Knockout') {
    const groupRank = new Map<string, number>();
    for (const row of rows) {
      const rank = (groupRank.get(row.groupName) ?? 0) + 1;
      groupRank.set(row.groupName, rank);
      row.qualified = row.played > 0 && rank <= 2;
    }
  } else if (stageFormat === 'Knockout') {
    rows.forEach((row, idx) => {
      row.qualified = row.played > 0 && idx < 2;
    });
  } else {
    const playoffSlots = Math.min(4, Math.max(1, Math.floor(rows.length / 2)));
    rows.forEach((row, idx) => {
      row.qualified = row.played > 0 && idx < playoffSlots;
    });
  }

  return rows.map((row, idx) => ({ ...row, position: idx + 1 }));
}

/**
 * Computes standings & ICC NRR purely from completed matches in a tournament.
 * Used for deterministic tournament recalculations and verification tests.
 */
export function computeStandingsFromMatchSummaries(params: {
  tournament?: Tournament;
  tournamentId: string;
  teams: Team[];
  matches: Match[];
}): TournamentStandingRow[] {
  const { tournament, tournamentId, teams, matches } = params;
  const pointsConfig = getTournamentPointsConfig(tournament);
  const trnTeams = teams.filter((t) => t.tournamentId === tournamentId);
  const accMap = new Map<string, MutableTeamAccumulator>();

  for (const team of trnTeams) {
    accMap.set(team.id, {
      team,
      played: 0,
      wins: 0,
      losses: 0,
      ties: 0,
      noResults: 0,
      points: 0,
      runsFor: 0,
      ballsFacedAdjusted: 0,
      runsAgainst: 0,
      ballsBowledAdjusted: 0,
      highestScore: 0,
      formStreak: [],
      matchIdsCounted: 0,
    });
  }

  const trnMatches = matches.filter((m) => m.tournamentId === tournamentId);
  for (const match of trnMatches) {
    applyMatchToAccumulators(accMap, match, pointsConfig);
  }

  return finalizeStandingRows(
    Array.from(accMap.values()),
    tournament?.stageFormat
  );
}

/**
 * Reconciles persisted Team aggregate stats with any completed Match summaries
 * cleanly, avoiding expensive subcollection queries while ensuring NRR and points
 * update instantaneously when matches conclude or are marked No Result.
 */
export function computeTournamentAnalyticsStandings(params: {
  tournament?: Tournament;
  tournamentId: string;
  teams: Team[];
  matches: Match[];
}): TournamentStandingRow[] {
  const { tournament, tournamentId, teams, matches } = params;
  const pointsConfig = getTournamentPointsConfig(tournament);
  const trnTeams = teams.filter((t) => t.tournamentId === tournamentId);
  const matchOnlyRows = computeStandingsFromMatchSummaries({
    tournament,
    tournamentId,
    teams,
    matches,
  });
  const matchOnlyByTeam = new Map(matchOnlyRows.map((r) => [r.team.id, r]));
  const unappliedMatches = matches.filter(
    (m) =>
      m.tournamentId === tournamentId &&
      m.status === 'COMPLETED' &&
      !m.statsApplied &&
      (Boolean(m.innings1Summary && m.innings2Summary) || m.resultType === 'NO_RESULT')
  );

  const accMap = new Map<string, MutableTeamAccumulator>();
  const nrrOverrides = new Map<string, number>();

  for (const team of trnTeams) {
    const mRow = matchOnlyByTeam.get(team.id);
    const hasPersistedRunAggregates =
      team.runsFor !== undefined && team.ballsFacedAdjusted !== undefined;

    if (
      mRow &&
      mRow.played >= team.matchesPlayed &&
      (mRow.ballsFacedAdjusted > 0 || mRow.noResults > 0)
    ) {
      accMap.set(team.id, {
        team,
        played: mRow.played,
        wins: mRow.wins,
        losses: mRow.losses,
        ties: mRow.ties,
        noResults: mRow.noResults,
        points: mRow.points,
        runsFor: mRow.runsFor,
        ballsFacedAdjusted: mRow.ballsFacedAdjusted,
        runsAgainst: mRow.runsAgainst,
        ballsBowledAdjusted: mRow.ballsBowledAdjusted,
        highestScore: mRow.highestScore,
        formStreak: mRow.formStreak,
        matchIdsCounted: mRow.played,
      });
    } else {
      const ties = team.ties ?? 0;
      const noResults = team.noResults ?? 0;
      const points =
        team.points ??
        team.wins * pointsConfig.win +
          ties * pointsConfig.tie +
          noResults * pointsConfig.noResult;
      if (!hasPersistedRunAggregates) {
        nrrOverrides.set(team.id, team.nrr ?? 0);
      }
      accMap.set(team.id, {
        team,
        played: team.matchesPlayed,
        wins: team.wins,
        losses: team.losses,
        ties,
        noResults,
        points,
        runsFor: team.runsFor ?? 0,
        ballsFacedAdjusted: team.ballsFacedAdjusted ?? 0,
        runsAgainst: team.runsAgainst ?? 0,
        ballsBowledAdjusted: team.ballsBowledAdjusted ?? 0,
        highestScore: team.highestScore ?? mRow?.highestScore ?? 0,
        formStreak:
          team.formStreak && team.formStreak.length > 0
            ? team.formStreak
            : mRow?.formStreak ?? [],
        matchIdsCounted: team.matchesPlayed,
      });
    }
  }

  for (const match of unappliedMatches) {
    // Only apply deltas to teams using their persisted aggregates (those whose mRow wasn't already covering all matches)
    const filteredMap = new Map<string, MutableTeamAccumulator>();
    for (const id of [match.teamAId, match.teamBId]) {
      const acc = accMap.get(id);
      const mRow = matchOnlyByTeam.get(id);
      if (!acc) continue;
      const alreadyFullMatchDerived =
        mRow &&
        mRow.played >= acc.team.matchesPlayed &&
        (mRow.ballsFacedAdjusted > 0 || mRow.noResults > 0);
      if (!alreadyFullMatchDerived) {
        filteredMap.set(id, acc);
      }
    }
    if (filteredMap.size > 0) {
      applyMatchToAccumulators(filteredMap, match, pointsConfig);
    }
  }

  return finalizeStandingRows(
    Array.from(accMap.values()),
    tournament?.stageFormat,
    nrrOverrides
  );
}

export interface PlayerAnalyticsRow {
  playerId: string;
  name: string;
  teamId: string;
  teamShortCode: string;
  teamName: string;
  teamColor: string;
  photoUrl?: string;
  role: PlayerRole;
  jerseyNumber: number;
  matches: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  highestScore: number;
  battingAverage: number;
  strikeRate: number;
  wickets: number;
  oversBalls: number;
  oversDisplay: string;
  runsConceded: number;
  maidens: number;
  economy: number;
  bowlingAverage: number;
  potmAwards: number;
  mvpPoints: number;
  qualifiedStrikeRate: boolean;
  qualifiedEconomy: boolean;
}

export interface PotmMatchAward {
  matchId: string;
  matchNumber: string;
  winnerText: string;
  playerOfMatch: string;
  potmPlayerId?: string;
  teamShortCode?: string;
}

export interface TournamentLeaderboards {
  allPlayers: PlayerAnalyticsRow[];
  topRunScorers: PlayerAnalyticsRow[];
  topWicketTakers: PlayerAnalyticsRow[];
  bestStrikeRate: PlayerAnalyticsRow[];
  bestEconomy: PlayerAnalyticsRow[];
  potmLeaderboard: PlayerAnalyticsRow[];
  potmMatches: PotmMatchAward[];
  mvpLeaderboard: PlayerAnalyticsRow[];
  summary: {
    totalTeams: number;
    totalMatches: number;
    completedMatches: number;
    noResultMatches: number;
    totalRunsScored: number;
    totalWicketsTaken: number;
    highestTeamScore: number;
    minBallsForStrikeRate: number;
    minBallsForEconomy: number;
  };
}

function estimateBallsFromStrikeRate(runs: number, strikeRate: number): number {
  if (runs <= 0 || strikeRate <= 0) return 0;
  return Math.max(1, Math.round((runs * 100) / strikeRate));
}

function estimateOversBallsFromWicketsAndEcon(
  wickets: number,
  economy: number,
  matches: number
): { oversBalls: number; runsConceded: number } {
  if (economy <= 0 || (wickets <= 0 && matches <= 0)) {
    return { oversBalls: 0, runsConceded: 0 };
  }
  const approxOvers = Math.max(2, wickets > 0 ? Math.round(wickets * 1.4) : matches * 2);
  const oversBalls = approxOvers * 6;
  const runsConceded = Math.round(approxOvers * economy);
  return { oversBalls, runsConceded };
}

export function computeTournamentLeaderboards(params: {
  tournament?: Tournament;
  tournamentId: string;
  teams: Team[];
  players: Player[];
  matches: Match[];
  minBallsForStrikeRate?: number;
  minBallsForEconomy?: number;
}): TournamentLeaderboards {
  const {
    tournamentId,
    teams,
    players,
    matches,
    minBallsForStrikeRate = 10,
    minBallsForEconomy = 12,
  } = params;

  const trnTeams = teams.filter((t) => t.tournamentId === tournamentId);
  const trnTeamIds = new Set(trnTeams.map((t) => t.id));
  const teamMap = new Map(trnTeams.map((t) => [t.id, t]));
  const trnMatches = matches.filter((m) => m.tournamentId === tournamentId);
  const completedMatches = trnMatches.filter((m) => m.status === 'COMPLETED');
  const noResultMatches = completedMatches.filter((m) => m.resultType === 'NO_RESULT');

  const trnPlayers = players.filter((p) => trnTeamIds.has(p.teamId));
  const playerAcc = new Map<string, PlayerAnalyticsRow>();

  for (const p of trnPlayers) {
    const team = teamMap.get(p.teamId);
    const ballsFaced =
      p.ballsFaced !== undefined
        ? p.ballsFaced
        : estimateBallsFromStrikeRate(p.runs, p.strikeRate);
    const estBowl =
      p.oversBalls !== undefined && p.runsConceded !== undefined
        ? { oversBalls: p.oversBalls, runsConceded: p.runsConceded }
        : estimateOversBallsFromWicketsAndEcon(p.wickets, p.economy, p.matches);

    const sr =
      ballsFaced > 0 ? Number(((p.runs * 100) / ballsFaced).toFixed(1)) : p.strikeRate;
    const econ =
      estBowl.oversBalls > 0
        ? Number(((estBowl.runsConceded * 6) / estBowl.oversBalls).toFixed(2))
        : p.economy;

    playerAcc.set(p.id, {
      playerId: p.id,
      name: p.name,
      teamId: p.teamId,
      teamShortCode: team?.shortCode ?? 'VCL',
      teamName: team?.name ?? 'Club Squad',
      teamColor: team?.primaryColor ?? '#00D9FF',
      photoUrl: p.photoUrl,
      role: p.role,
      jerseyNumber: p.jerseyNumber,
      matches: p.matches,
      runs: p.runs,
      ballsFaced,
      fours: p.fours ?? 0,
      sixes: p.sixes ?? 0,
      highestScore: p.highestScore ?? Math.min(p.runs, Math.max(0, Math.round(p.runs * 0.35))),
      battingAverage: p.matches > 0 ? Number((p.runs / p.matches).toFixed(1)) : 0,
      strikeRate: Number(sr.toFixed(1)),
      wickets: p.wickets,
      oversBalls: estBowl.oversBalls,
      oversDisplay: formatBallsAsOvers(estBowl.oversBalls),
      runsConceded: estBowl.runsConceded,
      maidens: p.maidens ?? 0,
      economy: Number(econ.toFixed(2)),
      bowlingAverage:
        p.wickets > 0 ? Number((estBowl.runsConceded / p.wickets).toFixed(1)) : 0,
      potmAwards: p.potmAwards ?? 0,
      mvpPoints: 0,
      qualifiedStrikeRate: ballsFaced >= minBallsForStrikeRate,
      qualifiedEconomy: estBowl.oversBalls >= minBallsForEconomy,
    });
  }

  // Apply any un-persisted match performances cleanly without double counting persisted stats
  for (const m of completedMatches) {
    if (!m.statsApplied && m.playerPerformances) {
      for (const perf of m.playerPerformances) {
        const existing = playerAcc.get(perf.playerId);
        const team = teamMap.get(perf.teamId);
        if (existing) {
          existing.matches += 1;
          existing.runs += perf.runs;
          existing.ballsFaced += perf.balls;
          existing.fours += perf.fours;
          existing.sixes += perf.sixes;
          existing.highestScore = Math.max(existing.highestScore, perf.runs);
          existing.oversBalls += perf.oversBalls;
          existing.maidens += perf.maidens;
          existing.runsConceded += perf.runsConceded;
          existing.wickets += perf.wickets;
          existing.oversDisplay = formatBallsAsOvers(existing.oversBalls);
          existing.strikeRate =
            existing.ballsFaced > 0
              ? Number(((existing.runs * 100) / existing.ballsFaced).toFixed(1))
              : 0;
          existing.economy =
            existing.oversBalls > 0
              ? Number(((existing.runsConceded * 6) / existing.oversBalls).toFixed(2))
              : 0;
          existing.battingAverage =
            existing.matches > 0
              ? Number((existing.runs / existing.matches).toFixed(1))
              : 0;
          existing.bowlingAverage =
            existing.wickets > 0
              ? Number((existing.runsConceded / existing.wickets).toFixed(1))
              : 0;
          existing.qualifiedStrikeRate = existing.ballsFaced >= minBallsForStrikeRate;
          existing.qualifiedEconomy = existing.oversBalls >= minBallsForEconomy;
        } else {
          const sr =
            perf.balls > 0 ? Number(((perf.runs * 100) / perf.balls).toFixed(1)) : 0;
          const econ =
            perf.oversBalls > 0
              ? Number(((perf.runsConceded * 6) / perf.oversBalls).toFixed(2))
              : 0;
          playerAcc.set(perf.playerId, {
            playerId: perf.playerId,
            name: perf.name,
            teamId: perf.teamId,
            teamShortCode: team?.shortCode ?? 'VCL',
            teamName: team?.name ?? 'Club Squad',
            teamColor: team?.primaryColor ?? '#00D9FF',
            role: perf.wickets > 0 && perf.runs > 0 ? 'All-Rounder' : perf.oversBalls > 0 ? 'Bowler' : 'Batter',
            jerseyNumber: 0,
            matches: 1,
            runs: perf.runs,
            ballsFaced: perf.balls,
            fours: perf.fours,
            sixes: perf.sixes,
            highestScore: perf.runs,
            battingAverage: perf.runs,
            strikeRate: sr,
            wickets: perf.wickets,
            oversBalls: perf.oversBalls,
            oversDisplay: formatBallsAsOvers(perf.oversBalls),
            runsConceded: perf.runsConceded,
            maidens: perf.maidens,
            economy: econ,
            bowlingAverage:
              perf.wickets > 0 ? Number((perf.runsConceded / perf.wickets).toFixed(1)) : 0,
            potmAwards: 0,
            mvpPoints: 0,
            qualifiedStrikeRate: perf.balls >= minBallsForStrikeRate,
            qualifiedEconomy: perf.oversBalls >= minBallsForEconomy,
          });
        }
      }
    }
  }

  // Collect Player of the Match awards from completed tournament fixtures
  const potmMatches: PotmMatchAward[] = [];
  const countedMatchPotmPlayers = new Set<string>();
  for (const m of completedMatches) {
    if (!m.playerOfMatch) continue;
    const potmPlayer = m.potmPlayerId
      ? playerAcc.get(m.potmPlayerId)
      : Array.from(playerAcc.values()).find((row) =>
          m.playerOfMatch!.toLowerCase().includes(row.name.toLowerCase())
        );

    potmMatches.push({
      matchId: m.id,
      matchNumber: m.matchNumber,
      winnerText: m.resultSummary ?? 'Completed',
      playerOfMatch: m.playerOfMatch,
      potmPlayerId: potmPlayer?.playerId ?? m.potmPlayerId,
      teamShortCode: potmPlayer?.teamShortCode,
    });

    // Only increment potmAwards if player doc doesn't already carry potmAwards from statsApplied
    if (potmPlayer && !m.statsApplied && !countedMatchPotmPlayers.has(`${m.id}:${potmPlayer.playerId}`)) {
      const playerObj = trnPlayers.find((p) => p.id === potmPlayer.playerId);
      if (playerObj?.potmAwards === undefined) {
        potmPlayer.potmAwards += 1;
      }
      countedMatchPotmPlayers.add(`${m.id}:${potmPlayer.playerId}`);
    }
  }

  const allPlayers = Array.from(playerAcc.values()).map((row) => ({
    ...row,
    mvpPoints:
      row.runs +
      row.fours * 1 +
      row.sixes * 2 +
      row.wickets * 20 +
      row.maidens * 5 +
      row.potmAwards * 25,
  }));

  const topRunScorers = allPlayers
    .filter((p) => p.runs > 0)
    .slice()
    .sort((a, b) => {
      if (b.runs !== a.runs) return b.runs - a.runs;
      if (b.strikeRate !== a.strikeRate) return b.strikeRate - a.strikeRate;
      return b.sixes + b.fours - (a.sixes + a.fours);
    });

  const topWicketTakers = allPlayers
    .filter((p) => p.wickets > 0)
    .slice()
    .sort((a, b) => {
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      if (a.economy !== b.economy) return a.economy - b.economy;
      return a.runsConceded - b.runsConceded;
    });

  const srQualified = allPlayers.filter((p) => p.runs > 0 && p.qualifiedStrikeRate);
  const srPool =
    srQualified.length > 0 ? srQualified : allPlayers.filter((p) => p.runs > 0 && p.ballsFaced > 0);
  const bestStrikeRate = srPool.slice().sort((a, b) => {
    if (b.strikeRate !== a.strikeRate) return b.strikeRate - a.strikeRate;
    return b.runs - a.runs;
  });

  const econQualified = allPlayers.filter((p) => p.qualifiedEconomy && p.oversBalls > 0);
  const econPool =
    econQualified.length > 0 ? econQualified : allPlayers.filter((p) => p.oversBalls > 0);
  const bestEconomy = econPool.slice().sort((a, b) => {
    if (a.economy !== b.economy) return a.economy - b.economy;
    return b.wickets - a.wickets;
  });

  const potmLeaderboard = allPlayers
    .filter((p) => p.potmAwards > 0)
    .slice()
    .sort((a, b) => {
      if (b.potmAwards !== a.potmAwards) return b.potmAwards - a.potmAwards;
      return b.mvpPoints - a.mvpPoints;
    });

  const mvpLeaderboard = allPlayers
    .slice()
    .sort((a, b) => {
      if (b.mvpPoints !== a.mvpPoints) return b.mvpPoints - a.mvpPoints;
      if (b.runs !== a.runs) return b.runs - a.runs;
      return b.wickets - a.wickets;
    });

  const standings = computeTournamentAnalyticsStandings({
    tournament: params.tournament,
    tournamentId,
    teams,
    matches,
  });

  let highestTeamScore = 0;
  for (const s of standings) {
    highestTeamScore = Math.max(highestTeamScore, s.highestScore);
  }
  for (const m of completedMatches) {
    if (m.innings1Summary) highestTeamScore = Math.max(highestTeamScore, m.innings1Summary.runs);
    if (m.innings2Summary) highestTeamScore = Math.max(highestTeamScore, m.innings2Summary.runs);
  }

  return {
    allPlayers,
    topRunScorers,
    topWicketTakers,
    bestStrikeRate,
    bestEconomy,
    potmLeaderboard,
    potmMatches,
    mvpLeaderboard,
    summary: {
      totalTeams: trnTeams.length,
      totalMatches: trnMatches.length,
      completedMatches: completedMatches.length,
      noResultMatches: noResultMatches.length,
      totalRunsScored: allPlayers.reduce((sum, p) => sum + p.runs, 0),
      totalWicketsTaken: allPlayers.reduce((sum, p) => sum + p.wickets, 0),
      highestTeamScore,
      minBallsForStrikeRate,
      minBallsForEconomy,
    },
  };
}

/**
 * Computes deterministic updated Team aggregate stats when a match concludes
 * or is marked No Result, applying full ICC NRR rules.
 */
export function buildUpdatedTeamsAfterMatch(params: {
  tournament?: Tournament;
  teams: Team[];
  match: Match;
}): Team[] {
  const { tournament, teams, match } = params;
  const pointsConfig = getTournamentPointsConfig(tournament);
  const relevantTeams = teams.filter(
    (t) => t.id === match.teamAId || t.id === match.teamBId
  );

  const accMap = new Map<string, MutableTeamAccumulator>();
  for (const team of relevantTeams) {
    const ties = team.ties ?? 0;
    const noResults = team.noResults ?? 0;
    accMap.set(team.id, {
      team,
      played: team.matchesPlayed,
      wins: team.wins,
      losses: team.losses,
      ties,
      noResults,
      points:
        team.points ??
        team.wins * pointsConfig.win +
          ties * pointsConfig.tie +
          noResults * pointsConfig.noResult,
      runsFor: team.runsFor ?? 0,
      ballsFacedAdjusted: team.ballsFacedAdjusted ?? 0,
      runsAgainst: team.runsAgainst ?? 0,
      ballsBowledAdjusted: team.ballsBowledAdjusted ?? 0,
      highestScore: team.highestScore ?? 0,
      formStreak: team.formStreak ?? [],
      matchIdsCounted: team.matchesPlayed,
    });
  }

  applyMatchToAccumulators(accMap, { ...match, status: 'COMPLETED' }, pointsConfig);

  return Array.from(accMap.values()).map((acc) => {
    const nextNrr =
      acc.ballsFacedAdjusted > 0 || acc.ballsBowledAdjusted > 0
        ? calculateCricketNRR({
            runsFor: acc.runsFor,
            ballsFacedAdjusted: acc.ballsFacedAdjusted,
            runsAgainst: acc.runsAgainst,
            ballsBowledAdjusted: acc.ballsBowledAdjusted,
          })
        : acc.team.nrr;

    return {
      ...acc.team,
      matchesPlayed: acc.played,
      wins: acc.wins,
      losses: acc.losses,
      ties: acc.ties,
      noResults: acc.noResults,
      points: acc.points,
      nrr: nextNrr,
      runsFor: acc.runsFor,
      ballsFacedAdjusted: acc.ballsFacedAdjusted,
      runsAgainst: acc.runsAgainst,
      ballsBowledAdjusted: acc.ballsBowledAdjusted,
      highestScore: acc.highestScore,
      formStreak: acc.formStreak,
    };
  });
}

/**
 * Computes deterministic updated Player aggregate stats after match completion.
 */
export function buildUpdatedPlayersAfterMatch(params: {
  players: Player[];
  performances: MatchPlayerPerformance[];
  potmPlayerId?: string;
}): Player[] {
  const { players, performances, potmPlayerId } = params;
  const perfById = new Map<string, MatchPlayerPerformance>();
  for (const perf of performances) {
    const prev = perfById.get(perf.playerId);
    if (!prev) {
      perfById.set(perf.playerId, { ...perf });
    } else {
      perfById.set(perf.playerId, {
        ...prev,
        runs: prev.runs + perf.runs,
        balls: prev.balls + perf.balls,
        fours: prev.fours + perf.fours,
        sixes: prev.sixes + perf.sixes,
        isOut: prev.isOut || perf.isOut,
        oversBalls: prev.oversBalls + perf.oversBalls,
        maidens: prev.maidens + perf.maidens,
        runsConceded: prev.runsConceded + perf.runsConceded,
        wickets: prev.wickets + perf.wickets,
      });
    }
  }

  const updated: Player[] = [];
  for (const player of players) {
    const perf = perfById.get(player.id);
    const wonPotm = potmPlayerId === player.id;
    if (!perf && !wonPotm) continue;

    const prevBalls =
      player.ballsFaced ?? estimateBallsFromStrikeRate(player.runs, player.strikeRate);
    const prevBowl =
      player.oversBalls !== undefined && player.runsConceded !== undefined
        ? { oversBalls: player.oversBalls, runsConceded: player.runsConceded }
        : estimateOversBallsFromWicketsAndEcon(
            player.wickets,
            player.economy,
            player.matches
          );

    const nextRuns = player.runs + (perf?.runs ?? 0);
    const nextBalls = prevBalls + (perf?.balls ?? 0);
    const nextFours = (player.fours ?? 0) + (perf?.fours ?? 0);
    const nextSixes = (player.sixes ?? 0) + (perf?.sixes ?? 0);
    const nextWickets = player.wickets + (perf?.wickets ?? 0);
    const nextOversBalls = prevBowl.oversBalls + (perf?.oversBalls ?? 0);
    const nextRunsConceded = prevBowl.runsConceded + (perf?.runsConceded ?? 0);
    const nextMaidens = (player.maidens ?? 0) + (perf?.maidens ?? 0);

    const nextStrikeRate =
      nextBalls > 0 ? Number(((nextRuns * 100) / nextBalls).toFixed(1)) : player.strikeRate;
    const nextEconomy =
      nextOversBalls > 0
        ? Number(((nextRunsConceded * 6) / nextOversBalls).toFixed(2))
        : player.economy;

    updated.push({
      ...player,
      matches: player.matches + (perf ? 1 : 0),
      runs: nextRuns,
      ballsFaced: nextBalls,
      fours: nextFours,
      sixes: nextSixes,
      highestScore: Math.max(player.highestScore ?? 0, perf?.runs ?? 0),
      wickets: nextWickets,
      oversBalls: nextOversBalls,
      runsConceded: nextRunsConceded,
      maidens: nextMaidens,
      potmAwards: (player.potmAwards ?? 0) + (wonPotm ? 1 : 0),
      strikeRate: nextStrikeRate,
      economy: nextEconomy,
    });
  }

  return updated;
}

export function groupFixturesByStage(matches: Match[]): Array<{
  stage: string;
  fixtures: Match[];
}> {
  const groups = new Map<string, Match[]>();
  for (const m of matches) {
    const label = m.stageLabel?.trim() || inferStageLabelFromMatchNumber(m.matchNumber);
    const list = groups.get(label) ?? [];
    list.push(m);
    groups.set(label, list);
  }
  return Array.from(groups.entries()).map(([stage, fixtures]) => ({ stage, fixtures }));
}

export function inferStageLabelFromMatchNumber(matchNumber: string): string {
  const lower = matchNumber.toLowerCase();
  if (lower.includes('final') && !lower.includes('semi') && !lower.includes('quarter')) {
    return 'Final';
  }
  if (lower.includes('semi')) return 'Semi Finals';
  if (lower.includes('qualifier')) return 'Playoffs · Qualifiers';
  if (lower.includes('eliminator')) return 'Playoffs · Eliminator';
  if (lower.includes('quarter')) return 'Quarter Finals';
  return 'League & Group Stage';
}
