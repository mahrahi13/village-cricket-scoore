import { Match, Team } from '../types/vcl';
import { EngineState } from './cricketEngine';
import { BroadcastSettingsDoc, LiveScoreStateDoc } from './firestoreService';

export interface LocalLiveSnapshot {
  scoreState: LiveScoreStateDoc;
  engineState?: EngineState;
  updatedAtIso: string;
}

export function engineStateToScoreStateDoc(
  state: EngineState,
  version: number,
  options?: { matchCompleted?: boolean }
): LiveScoreStateDoc {
  const isCompleted =
    options?.matchCompleted !== undefined
      ? options.matchCompleted
      : state.inningsCompleted && state.inningsNumber === 2;

  const striker = state.batters[state.strikerId];
  const nonStriker = state.batters[state.nonStrikerId];
  const bowler = state.bowlers[state.bowlerId];
  const bowlerOvers = bowler
    ? `${Math.floor(bowler.legalBalls / 6)}.${bowler.legalBalls % 6}`
    : undefined;

  return {
    matchId: state.matchId,
    status: isCompleted
      ? 'COMPLETED'
      : state.inningsCompleted
        ? 'INNINGS_BREAK'
        : 'LIVE',
    inningsNumber: state.inningsNumber,
    oversPerInnings: state.oversPerInnings,
    battingTeamId: state.battingTeamId,
    runs: state.runs,
    wickets: state.wickets,
    legalBalls: state.legalBalls,
    oversDisplay: state.oversDisplay,
    targetRuns: state.targetRuns,
    currentRunRate: state.currentRunRate,
    requiredRunRate: state.requiredRunRate,
    partnershipRuns: state.partnershipRuns,
    partnershipBalls: state.partnershipBalls,
    ...(striker
      ? {
          strikerName: striker.name,
          strikerRuns: striker.runs,
          strikerBalls: striker.balls,
          strikerFours: striker.fours,
          strikerSixes: striker.sixes,
        }
      : {}),
    ...(nonStriker
      ? {
          nonStrikerName: nonStriker.name,
          nonStrikerRuns: nonStriker.runs,
          nonStrikerBalls: nonStriker.balls,
          nonStrikerFours: nonStriker.fours,
          nonStrikerSixes: nonStriker.sixes,
        }
      : {}),
    ...(bowler
      ? {
          bowlerName: bowler.name,
          bowlerOvers,
          bowlerMaidens: bowler.maidens,
          bowlerRuns: bowler.runsConceded,
          bowlerWickets: bowler.wickets,
        }
      : {}),
    recentBalls: state.recentBalls.slice(-12),
    currentOverBalls: (state.currentOverBalls ?? []).slice(-16),
    ...(state.lastCompletedOverBalls?.length
      ? { lastCompletedOverBalls: state.lastCompletedOverBalls.slice(-16) }
      : {}),
    ...(state.lastCompletedOverBowler
      ? { lastCompletedOverBowler: state.lastCompletedOverBowler }
      : {}),
    ...(state.lastCompletedOverRuns !== undefined
      ? { lastCompletedOverRuns: state.lastCompletedOverRuns }
      : {}),
    ...(state.lastCompletedOverWickets !== undefined
      ? { lastCompletedOverWickets: state.lastCompletedOverWickets }
      : {}),
    ...(state.strikerId ? { strikerId: state.strikerId } : {}),
    ...(state.nonStrikerId ? { nonStrikerId: state.nonStrikerId } : {}),
    ...(state.bowlerId ? { bowlerId: state.bowlerId } : {}),
    lastAnimationEventId: state.lastAnimation?.eventId,
    lastAnimationType: state.lastAnimation?.type,
    version,
  };
}

export function fallbackScoreStateFromMatch(match: Match): LiveScoreStateDoc {
  const s1 = match.batters?.find((b) => b.onStrike) ?? match.batters?.[0];
  const s2 = match.batters?.find((b) => b !== s1) ?? match.batters?.[1];
  const bw = match.bowler;

  return {
    matchId: match.id,
    status: match.status,
    inningsNumber: match.inningsNumber ?? 1,
    oversPerInnings: match.overs,
    battingTeamId: match.battingTeamId ?? match.teamAId,
    runs: match.scoreRuns ?? 0,
    wickets: match.scoreWickets ?? 0,
    legalBalls: 0,
    oversDisplay: match.oversBowled ?? '0.0',
    targetRuns: match.targetRuns,
    currentRunRate: match.currentRunRate ?? 0,
    requiredRunRate: match.requiredRunRate,
    ...(s1
      ? {
          strikerName: s1.name,
          strikerRuns: s1.runs,
          strikerBalls: s1.balls,
          strikerFours: s1.fours,
          strikerSixes: s1.sixes,
        }
      : {}),
    ...(s2
      ? {
          nonStrikerName: s2.name,
          nonStrikerRuns: s2.runs,
          nonStrikerBalls: s2.balls,
          nonStrikerFours: s2.fours,
          nonStrikerSixes: s2.sixes,
        }
      : {}),
    ...(bw
      ? {
          bowlerName: bw.name,
          bowlerOvers: bw.overs,
          bowlerMaidens: bw.maidens,
          bowlerRuns: bw.runsConceded,
          bowlerWickets: bw.wickets,
        }
      : {}),
    recentBalls: (match.recentBalls ?? []).slice(-12),
    version: 1,
  };
}

export function saveLocalLiveSnapshot(matchId: string, snapshot: LocalLiveSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`vcl_live_snapshot_${matchId}`, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(`vcl_live_channel_${matchId}`);
      ch.postMessage({ kind: 'SCORE_SNAPSHOT', snapshot });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function readLocalLiveSnapshot(matchId: string): LocalLiveSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`vcl_live_snapshot_${matchId}`);
    if (!raw) return null;
    return JSON.parse(raw) as LocalLiveSnapshot;
  } catch {
    return null;
  }
}

export function saveLocalBroadcastSettings(
  matchId: string,
  settings: BroadcastSettingsDoc
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`vcl_broadcast_settings_${matchId}`, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(`vcl_live_channel_${matchId}`);
      ch.postMessage({ kind: 'BROADCAST_SETTINGS', settings });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

export function readLocalBroadcastSettings(matchId: string): BroadcastSettingsDoc | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`vcl_broadcast_settings_${matchId}`);
    if (!raw) return null;
    return JSON.parse(raw) as BroadcastSettingsDoc;
  } catch {
    return null;
  }
}

export interface ComputedStandingRow {
  team: Team;
  played: number;
  wins: number;
  losses: number;
  ties: number;
  points: number;
  nrr: number;
}

export function computeTournamentStandings(
  teams: Team[],
  tournamentId: string
): ComputedStandingRow[] {
  return teams
    .filter((t) => t.tournamentId === tournamentId)
    .map((team) => ({
      team,
      played: team.matchesPlayed,
      wins: team.wins,
      losses: team.losses,
      ties: team.ties ?? 0,
      points: team.points ?? team.wins * 2 + (team.ties ?? 0),
      nrr: team.nrr,
    }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return b.nrr - a.nrr;
    });
}

export interface CachedPublicMatchData {
  scoreState?: LiveScoreStateDoc;
  deliveries?: import('./firestoreService').DeliveryDoc[];
  inningsDocs?: import('./firestoreService').InningsDoc[];
  cachedAtIso: string;
}

export function savePublicMatchCache(matchId: string, data: CachedPublicMatchData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`vcl_public_cache_${matchId}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function readPublicMatchCache(matchId: string): CachedPublicMatchData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`vcl_public_cache_${matchId}`);
    if (!raw) return null;
    return JSON.parse(raw) as CachedPublicMatchData;
  } catch {
    return null;
  }
}
