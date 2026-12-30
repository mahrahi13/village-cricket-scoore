import { Match, Player, Team, Tournament } from '../../types/vcl';
import {
  BroadcastSettingsDoc,
  InningsDoc,
  LiveScoreStateDoc,
  OverlayManualAnimationType,
} from '../../utils/firestoreService';
import {
  sortBowlingSquadCaptainFirst,
  sortSquadCaptainFirst,
} from '../../utils/managementHelpers';

export interface DisplayEntityContext {
  players?: Player[];
  battingTeam?: Team;
  bowlingTeam?: Team;
}

export interface OverlayRenderData {
  match: Match;
  tournament?: Tournament;
  teamA?: Team;
  teamB?: Team;
  battingTeam?: Team;
  bowlingTeam?: Team;
  teams: Team[];
  players: Player[];
  scoreState: LiveScoreStateDoc;
  inningsDocs: InningsDoc[];
  settings: BroadcastSettingsDoc;
}

export interface DisplayBatterStats {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: string;
  onStrike: boolean;
}

export interface DisplayBowlerStats {
  name: string;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: string;
}

export interface ChaseSummary {
  totalOvers: number;
  target?: number;
  runsNeeded?: number;
  ballsRemaining: number;
}

export function computeRemainingRunsAndBalls(
  scoreState: Pick<LiveScoreStateDoc, 'oversPerInnings' | 'legalBalls' | 'targetRuns' | 'runs'>,
  match: Pick<Match, 'overs'>
): ChaseSummary {
  const totalOvers = scoreState.oversPerInnings ?? match.overs;
  const maxBalls = Math.max(0, totalOvers * 6);
  const ballsRemaining = Math.max(0, maxBalls - Math.max(0, scoreState.legalBalls));
  const target = scoreState.targetRuns;
  const runsNeeded = target !== undefined ? Math.max(0, target - scoreState.runs) : undefined;
  return {
    totalOvers,
    target,
    runsNeeded,
    ballsRemaining,
  };
}

function orderSquadForDisplay(
  squad: Player[],
  playingXI?: string[],
  battingOrder?: string[]
): Player[] {
  const priority =
    battingOrder && battingOrder.length > 0
      ? battingOrder
      : playingXI && playingXI.length > 0
        ? playingXI
        : [];
  if (priority.length === 0) return squad;
  const byId = new Map(squad.map((p) => [p.id, p]));
  const ordered: Player[] = [];
  for (const id of priority) {
    const found = byId.get(id);
    if (found) {
      ordered.push(found);
      byId.delete(id);
    }
  }
  for (const rest of byId.values()) {
    ordered.push(rest);
  }
  return ordered;
}

function lookupPlayerNameById(players: Player[] | undefined, id?: string): string {
  if (!players?.length || !id?.trim()) return '';
  const found = players.find((p) => p.id === id.trim());
  return found?.name?.trim() ?? '';
}

export function extractDisplayBatters(
  scoreState: LiveScoreStateDoc,
  match: Match,
  context?: DisplayEntityContext
): { striker: DisplayBatterStats; nonStriker?: DisplayBatterStats } {
  const players = context?.players;
  const liveStrikerName =
    scoreState.strikerName?.trim() || lookupPlayerNameById(players, scoreState.strikerId);
  const liveNonStrikerName =
    scoreState.nonStrikerName?.trim() || lookupPlayerNameById(players, scoreState.nonStrikerId);

  if (liveStrikerName || liveNonStrikerName) {
    const sRuns = scoreState.strikerRuns ?? 0;
    const sBalls = scoreState.strikerBalls ?? 0;
    const striker: DisplayBatterStats = {
      name: liveStrikerName,
      runs: sRuns,
      balls: sBalls,
      fours: scoreState.strikerFours ?? 0,
      sixes: scoreState.strikerSixes ?? 0,
      strikeRate: sBalls > 0 ? ((sRuns / sBalls) * 100).toFixed(1) : '0.0',
      onStrike: true,
    };
    const nsRuns = scoreState.nonStrikerRuns ?? 0;
    const nsBalls = scoreState.nonStrikerBalls ?? 0;
    const nonStriker: DisplayBatterStats | undefined = liveNonStrikerName
      ? {
          name: liveNonStrikerName,
          runs: nsRuns,
          balls: nsBalls,
          fours: scoreState.nonStrikerFours ?? 0,
          sixes: scoreState.nonStrikerSixes ?? 0,
          strikeRate: nsBalls > 0 ? ((nsRuns / nsBalls) * 100).toFixed(1) : '0.0',
          onStrike: false,
        }
      : undefined;
    return { striker, nonStriker };
  }

  const sampleBatters = (match.batters ?? []).filter((b) => b.name?.trim());
  if (sampleBatters.length > 0) {
    const sampleStriker = sampleBatters.find((b) => b.onStrike) ?? sampleBatters[0];
    const sampleNonStriker = sampleBatters.find((b) => b !== sampleStriker);

    const striker: DisplayBatterStats = sampleStriker
      ? {
          name: sampleStriker.name.trim(),
          runs: sampleStriker.runs,
          balls: sampleStriker.balls,
          fours: sampleStriker.fours,
          sixes: sampleStriker.sixes,
          strikeRate:
            sampleStriker.balls > 0
              ? ((sampleStriker.runs / sampleStriker.balls) * 100).toFixed(1)
              : '0.0',
          onStrike: true,
        }
      : {
          name: '',
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          strikeRate: '0.0',
          onStrike: true,
        };

    const nonStriker: DisplayBatterStats | undefined = sampleNonStriker
      ? {
          name: sampleNonStriker.name.trim(),
          runs: sampleNonStriker.runs,
          balls: sampleNonStriker.balls,
          fours: sampleNonStriker.fours,
          sixes: sampleNonStriker.sixes,
          strikeRate:
            sampleNonStriker.balls > 0
              ? ((sampleNonStriker.runs / sampleNonStriker.balls) * 100).toFixed(1)
              : '0.0',
          onStrike: false,
        }
      : undefined;

    return { striker, nonStriker };
  }

  // Fallback to actual entered squad players for the batting team when score_state has no names yet
  if (players?.length) {
    const battingTeamId =
      scoreState.battingTeamId ??
      context?.battingTeam?.id ??
      match.battingTeamId ??
      match.battingFirstTeamId ??
      match.teamAId;
    const rawSquad = players.filter((p) => p.teamId === battingTeamId && p.name?.trim());
    if (rawSquad.length > 0) {
      const isTeamA = battingTeamId === match.teamAId;
      const ordered = orderSquadForDisplay(
        rawSquad,
        isTeamA ? match.teamAPlayingXI : match.teamBPlayingXI,
        isTeamA ? match.battingOrderTeamA : match.battingOrderTeamB
      );
      const hasExplicitOrder = isTeamA
        ? Boolean(match.battingOrderTeamA?.length)
        : Boolean(match.battingOrderTeamB?.length);
      const sorted = hasExplicitOrder
        ? ordered
        : sortSquadCaptainFirst(ordered, context?.battingTeam?.captainName);
      const s1 = sorted[0];
      const s2 = sorted[1];
      return {
        striker: {
          name: s1.name.trim(),
          runs: scoreState.strikerRuns ?? 0,
          balls: scoreState.strikerBalls ?? 0,
          fours: scoreState.strikerFours ?? 0,
          sixes: scoreState.strikerSixes ?? 0,
          strikeRate:
            (scoreState.strikerBalls ?? 0) > 0
              ? (((scoreState.strikerRuns ?? 0) / (scoreState.strikerBalls ?? 1)) * 100).toFixed(1)
              : '0.0',
          onStrike: true,
        },
        nonStriker: s2
          ? {
              name: s2.name.trim(),
              runs: scoreState.nonStrikerRuns ?? 0,
              balls: scoreState.nonStrikerBalls ?? 0,
              fours: scoreState.nonStrikerFours ?? 0,
              sixes: scoreState.nonStrikerSixes ?? 0,
              strikeRate:
                (scoreState.nonStrikerBalls ?? 0) > 0
                  ? (
                      ((scoreState.nonStrikerRuns ?? 0) / (scoreState.nonStrikerBalls ?? 1)) *
                      100
                    ).toFixed(1)
                  : '0.0',
              onStrike: false,
            }
          : undefined,
      };
    }
  }

  return {
    striker: {
      name: '',
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      strikeRate: '0.0',
      onStrike: true,
    },
    nonStriker: undefined,
  };
}

function parseOversToBalls(oversDisplay: string): number {
  const [wholeRaw, ballsRaw] = oversDisplay.split('.');
  const whole = Number(wholeRaw) || 0;
  const part = Number(ballsRaw) || 0;
  return whole * 6 + part;
}

export function extractDisplayBowler(
  scoreState: LiveScoreStateDoc,
  match: Match,
  context?: DisplayEntityContext
): DisplayBowlerStats {
  const players = context?.players;
  const liveBowlerName =
    scoreState.bowlerName?.trim() || lookupPlayerNameById(players, scoreState.bowlerId);
  if (liveBowlerName) {
    const overs = scoreState.bowlerOvers ?? '0.0';
    const runsConceded = scoreState.bowlerRuns ?? 0;
    const balls = parseOversToBalls(overs);
    const economy = balls > 0 ? ((runsConceded * 6) / balls).toFixed(2) : '0.00';
    return {
      name: liveBowlerName,
      overs,
      maidens: scoreState.bowlerMaidens ?? 0,
      runsConceded,
      wickets: scoreState.bowlerWickets ?? 0,
      economy,
    };
  }

  const sampleBowlerName = match.bowler?.name?.trim() ?? '';
  if (match.bowler && sampleBowlerName) {
    return {
      name: sampleBowlerName,
      overs: match.bowler.overs,
      maidens: match.bowler.maidens,
      runsConceded: match.bowler.runsConceded,
      wickets: match.bowler.wickets,
      economy: match.bowler.economy.toFixed(2),
    };
  }

  // Fallback to actual entered bowling squad players (captain/bowler first) when score_state has no bowler yet
  if (players?.length) {
    const battingTeamId =
      scoreState.battingTeamId ??
      context?.battingTeam?.id ??
      match.battingTeamId ??
      match.battingFirstTeamId ??
      match.teamAId;
    const bowlingTeamId =
      context?.bowlingTeam?.id ??
      (battingTeamId === match.teamAId ? match.teamBId : match.teamAId);
    const rawSquad = players.filter((p) => p.teamId === bowlingTeamId && p.name?.trim());
    if (rawSquad.length > 0) {
      const isTeamA = bowlingTeamId === match.teamAId;
      const ordered = orderSquadForDisplay(
        rawSquad,
        isTeamA ? match.teamAPlayingXI : match.teamBPlayingXI
      );
      const sorted = sortBowlingSquadCaptainFirst(ordered, context?.bowlingTeam?.captainName);
      const firstBowler = sorted[0];
      const overs = scoreState.bowlerOvers ?? '0.0';
      const runsConceded = scoreState.bowlerRuns ?? 0;
      const balls = parseOversToBalls(overs);
      const economy = balls > 0 ? ((runsConceded * 6) / balls).toFixed(2) : '0.00';
      return {
        name: firstBowler.name.trim(),
        overs,
        maidens: scoreState.bowlerMaidens ?? 0,
        runsConceded,
        wickets: scoreState.bowlerWickets ?? 0,
        economy,
      };
    }
  }

  return {
    name: '',
    overs: '0.0',
    maidens: 0,
    runsConceded: 0,
    wickets: 0,
    economy: '0.00',
  };
}

export function extractCurrentOverBalls(scoreState: LiveScoreStateDoc): string[] {
  if (Array.isArray(scoreState.currentOverBalls)) {
    return scoreState.currentOverBalls;
  }
  const legalInOver = scoreState.legalBalls % 6;
  // When an over just finished (e.g. 1.0, 2.0, 8.0), show fresh empty over instead of previous bowler's balls
  if (scoreState.legalBalls > 0 && legalInOver === 0) {
    return [];
  }
  if (scoreState.legalBalls === 0 && scoreState.recentBalls.length === 0) {
    return [];
  }
  if (legalInOver === 0) {
    // Only non-legal extras (Wd/Nb) bowled in over 0 so far
    return scoreState.recentBalls.slice(-12);
  }
  // Safe backward-compatible fallback: slice backwards until legalInOver legal deliveries are collected
  const collected: string[] = [];
  let legalCount = 0;
  for (let i = scoreState.recentBalls.length - 1; i >= 0; i -= 1) {
    const ball = scoreState.recentBalls[i];
    const isNonLegal = ball.includes('Wd') || ball.includes('Nb') || ball.includes('Pen') || ball === 'DB';
    collected.unshift(ball);
    if (!isNonLegal) {
      legalCount += 1;
      if (legalCount >= legalInOver) {
        break;
      }
    }
  }
  return collected;
}

export interface OverBallDisplay {
  label: 'THIS OVER' | 'LAST OVER';
  balls: string[];
  isCompletedOver: boolean;
}

export function extractOverBallDisplay(scoreState: LiveScoreStateDoc): OverBallDisplay {
  const current = extractCurrentOverBalls(scoreState);
  if (current.length > 0) {
    return { label: 'THIS OVER', balls: current, isCompletedOver: false };
  }
  if (scoreState.legalBalls > 0 && scoreState.legalBalls % 6 === 0) {
    const prev =
      scoreState.lastCompletedOverBalls && scoreState.lastCompletedOverBalls.length > 0
        ? scoreState.lastCompletedOverBalls
        : scoreState.recentBalls.slice(-6);
    if (prev.length > 0) {
      return { label: 'LAST OVER', balls: prev.slice(-8), isCompletedOver: true };
    }
  }
  return { label: 'THIS OVER', balls: [], isCompletedOver: false };
}

export interface CompletedOverSummary {
  balls: string[];
  bowlerName: string;
  runs?: number;
  wickets?: number;
}

export function extractCompletedOverSummary(
  scoreState: LiveScoreStateDoc,
  match: Match
): CompletedOverSummary {
  const fallbackBowler = extractDisplayBowler(scoreState, match);
  if (Array.isArray(scoreState.lastCompletedOverBalls) && scoreState.lastCompletedOverBalls.length > 0) {
    return {
      balls: scoreState.lastCompletedOverBalls,
      bowlerName: scoreState.lastCompletedOverBowler?.trim() || fallbackBowler.name || '',
      runs: scoreState.lastCompletedOverRuns,
      wickets: scoreState.lastCompletedOverWickets,
    };
  }
  return {
    balls: scoreState.recentBalls.slice(-6),
    bowlerName: fallbackBowler.name || '',
    runs: undefined,
    wickets: undefined,
  };
}

export function getBallBadgeTone(ball: string): string {
  if (ball.includes('W') && !ball.includes('Wd')) {
    return 'bg-red-600/90 border-red-300 text-white';
  }
  if (ball === '6') {
    return 'bg-[#FF8A24] border-[#FFB26B] text-[#071426]';
  }
  if (ball === '4') {
    return 'bg-[#00D9FF] border-[#7CEBFF] text-[#071426]';
  }
  if (ball.includes('Wd') || ball.includes('Nb')) {
    return 'bg-amber-400/20 border-amber-300/60 text-amber-200';
  }
  return 'bg-[#0A1A30] border-white/20 text-slate-100';
}

const SEEN_ANIM_PREFIX = 'vcl_seen_obs_anims_';

export function mergeSeenAnimationIds(
  existing: ReadonlyArray<string>,
  nextId: string,
  limit = 30
): string[] {
  if (!nextId) return [...existing];
  const filtered = existing.filter((id) => id !== nextId);
  const updated = [...filtered, nextId];
  return updated.length > limit ? updated.slice(updated.length - limit) : updated;
}

export function shouldTriggerOverlayAnimation(
  eventId: string | undefined,
  seenIds: ReadonlyArray<string>,
  isInitialHydration: boolean
): boolean {
  if (!eventId || isInitialHydration) return false;
  return !seenIds.includes(eventId);
}

export function loadSeenAnimationIds(matchId: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${SEEN_ANIM_PREFIX}${matchId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSeenAnimationIds(matchId: string, ids: ReadonlyArray<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${SEEN_ANIM_PREFIX}${matchId}`, JSON.stringify(ids.slice(-30)));
  } catch {
    // Ignore storage quota errors
  }
}

export interface OverlayAnimationEvent {
  eventId: string;
  type: OverlayManualAnimationType;
}

export function normalizeAnimationType(
  rawType?: string
): OverlayManualAnimationType | undefined {
  if (
    rawType === 'FOUR' ||
    rawType === 'SIX' ||
    rawType === 'WICKET' ||
    rawType === 'NO_BALL' ||
    rawType === 'OVER_COMPLETE' ||
    rawType === 'NEW_BATTER' ||
    rawType === 'NEW_BOWLER' ||
    rawType === 'INNINGS_BREAK' ||
    rawType === 'MATCH_RESULT'
  ) {
    return rawType;
  }
  return undefined;
}

export interface MatchResultHighlight {
  name: string;
  statLabel: string;
  subLabel?: string;
}

export interface MatchResultViewModel {
  outcomeKind: 'WIN' | 'TIE' | 'NO_RESULT' | 'COMPLETE';
  headline: string;
  summaryText: string;
  marginBadge?: string;
  winnerTeam?: Team;
  loserTeam?: Team;
  teamAScoreText: string;
  teamBScoreText: string;
  potmName?: string;
  potmPlayer?: Player;
  potmStatText?: string;
  topBatter?: MatchResultHighlight;
  topBowler?: MatchResultHighlight;
}

function formatTeamScoreLine(
  teamId: string | undefined,
  data: OverlayRenderData
): string {
  if (!teamId) return `${data.match.overs} OV`;
  const { inningsDocs, match, scoreState } = data;
  const innDoc =
    inningsDocs.find((inn) => inn.inningsNumber === 2 && inn.battingTeamId === teamId) ??
    inningsDocs.find((inn) => inn.inningsNumber === 1 && inn.battingTeamId === teamId);
  if (innDoc) {
    return `${innDoc.runs}/${innDoc.wickets} (${innDoc.oversDisplay})`;
  }
  if (match.innings2Summary?.battingTeamId === teamId) {
    const s = match.innings2Summary;
    return `${s.runs}/${s.wickets} (${s.oversDisplay})`;
  }
  if (match.innings1Summary?.battingTeamId === teamId) {
    const s = match.innings1Summary;
    return `${s.runs}/${s.wickets} (${s.oversDisplay})`;
  }
  if (scoreState.battingTeamId === teamId) {
    return `${scoreState.runs}/${scoreState.wickets} (${scoreState.oversDisplay})`;
  }
  return `${match.overs} OV`;
}

function getTeamInningsRuns(
  teamId: string | undefined,
  data: OverlayRenderData
): number | undefined {
  if (!teamId) return undefined;
  const { inningsDocs, match, scoreState } = data;
  const innDoc =
    inningsDocs.find((inn) => inn.inningsNumber === 2 && inn.battingTeamId === teamId) ??
    inningsDocs.find((inn) => inn.inningsNumber === 1 && inn.battingTeamId === teamId);
  if (innDoc) return innDoc.runs;
  if (match.innings2Summary?.battingTeamId === teamId) return match.innings2Summary.runs;
  if (match.innings1Summary?.battingTeamId === teamId) return match.innings1Summary.runs;
  if (scoreState.battingTeamId === teamId) return scoreState.runs;
  return undefined;
}

export function resolveMatchResultDetails(data: OverlayRenderData): MatchResultViewModel {
  const { match, teamA, teamB, battingTeam, players, scoreState } = data;
  const rawSummary = match.resultSummary?.trim() || '';
  const lowerSummary = rawSummary.toLowerCase();

  let outcomeKind: MatchResultViewModel['outcomeKind'] = 'COMPLETE';
  let winnerTeam: Team | undefined;

  if (match.resultType === 'NO_RESULT' || lowerSummary.includes('no result') || lowerSummary.includes('abandoned')) {
    outcomeKind = 'NO_RESULT';
  } else if (match.resultType === 'TIE' || (lowerSummary.includes('tied') && !lowerSummary.includes('won by'))) {
    outcomeKind = 'TIE';
  } else {
    if (match.winnerTeamId) {
      winnerTeam =
        (teamA?.id === match.winnerTeamId ? teamA : undefined) ??
        (teamB?.id === match.winnerTeamId ? teamB : undefined);
    }
    if (!winnerTeam && rawSummary) {
      winnerTeam =
        (teamA && lowerSummary.includes(teamA.name.toLowerCase()) ? teamA : undefined) ??
        (teamB && lowerSummary.includes(teamB.name.toLowerCase()) ? teamB : undefined);
    }
    // Derive live winner automatically from innings totals when match result text hasn't been saved yet
    if (!winnerTeam && teamA && teamB) {
      const aRuns = getTeamInningsRuns(teamA.id, data);
      const bRuns = getTeamInningsRuns(teamB.id, data);
      if (typeof aRuns === 'number' && typeof bRuns === 'number' && aRuns !== bRuns) {
        winnerTeam = aRuns > bRuns ? teamA : teamB;
      } else if (scoreState.targetRuns !== undefined && scoreState.runs >= scoreState.targetRuns) {
        winnerTeam = battingTeam;
      } else if (
        scoreState.inningsNumber === 2 &&
        scoreState.targetRuns !== undefined &&
        scoreState.runs === scoreState.targetRuns - 1
      ) {
        outcomeKind = 'TIE';
      }
    }
    if (winnerTeam) {
      outcomeKind = 'WIN';
    }
  }

  const loserTeam =
    winnerTeam && teamA && teamB
      ? winnerTeam.id === teamA.id
        ? teamB
        : teamA
      : undefined;

  let summaryText = rawSummary;
  let marginBadge: string | undefined;

  if (!summaryText) {
    if (outcomeKind === 'WIN' && winnerTeam) {
      const wRuns = getTeamInningsRuns(winnerTeam.id, data);
      const lRuns = getTeamInningsRuns(loserTeam?.id, data);
      if (
        scoreState.inningsNumber === 2 &&
        scoreState.battingTeamId === winnerTeam.id &&
        scoreState.targetRuns !== undefined &&
        scoreState.runs >= scoreState.targetRuns
      ) {
        const wktsLeft = Math.max(1, 10 - scoreState.wickets);
        marginBadge = `Won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`;
        summaryText = `${winnerTeam.name} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`;
      } else if (typeof wRuns === 'number' && typeof lRuns === 'number' && wRuns > lRuns) {
        const diff = wRuns - lRuns;
        marginBadge = `Won by ${diff} run${diff === 1 ? '' : 's'}`;
        summaryText = `${winnerTeam.name} won by ${diff} run${diff === 1 ? '' : 's'}`;
      } else {
        marginBadge = 'Match Winners';
        summaryText = `${winnerTeam.name} win the match!`;
      }
    } else if (outcomeKind === 'TIE') {
      marginBadge = 'Scores Level';
      summaryText = 'Match Tied — Scores Level';
    } else if (outcomeKind === 'NO_RESULT') {
      marginBadge = 'Abandoned';
      summaryText = 'Match Abandoned · No Result';
    } else {
      summaryText = `${battingTeam?.name ?? 'Match Complete'} ${scoreState.runs}/${scoreState.wickets} (${scoreState.oversDisplay} ov)`;
    }
  } else {
    const matchMargin = summaryText.match(/won by\s+([^()]+)/i);
    if (matchMargin) {
      marginBadge = `Won by ${matchMargin[1].trim()}`;
    } else if (outcomeKind === 'TIE') {
      marginBadge = 'Scores Level';
    } else if (outcomeKind === 'NO_RESULT') {
      marginBadge = 'No Result';
    }
  }

  const headline =
    outcomeKind === 'WIN' && winnerTeam
      ? winnerTeam.name
      : outcomeKind === 'TIE'
        ? 'MATCH TIED'
        : outcomeKind === 'NO_RESULT'
          ? 'NO RESULT'
          : 'MATCH COMPLETE';

  const perfs = match.playerPerformances ?? [];
  const topBatPerf = [...perfs]
    .filter((p) => p.runs > 0)
    .sort((a, b) => b.runs - a.runs || a.balls - b.balls)[0];
  const topBowlPerf = [...perfs]
    .filter((p) => p.wickets > 0)
    .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];

  const topBatter: MatchResultHighlight | undefined = topBatPerf
    ? {
        name: topBatPerf.name,
        statLabel: `${topBatPerf.runs}${topBatPerf.isOut ? '' : '*'} (${topBatPerf.balls})`,
        subLabel: `${topBatPerf.fours}×4 · ${topBatPerf.sixes}×6`,
      }
    : undefined;

  const topBowler: MatchResultHighlight | undefined = topBowlPerf
    ? {
        name: topBowlPerf.name,
        statLabel: `${topBowlPerf.wickets}/${topBowlPerf.runsConceded}`,
        subLabel: `${Math.floor(topBowlPerf.oversBalls / 6)}.${topBowlPerf.oversBalls % 6} ov`,
      }
    : undefined;

  const potmPlayer =
    (match.potmPlayerId ? players.find((p) => p.id === match.potmPlayerId) : undefined) ??
    (match.playerOfMatch
      ? players.find((p) => match.playerOfMatch!.toLowerCase().includes(p.name.toLowerCase()))
      : undefined);

  const potmName = potmPlayer?.name ?? match.playerOfMatch?.trim();
  const potmPerf = potmPlayer
    ? perfs.find((p) => p.playerId === potmPlayer.id)
    : undefined;
  const potmStatText = potmPerf
    ? [
        potmPerf.runs > 0 ? `${potmPerf.runs}${potmPerf.isOut ? '' : '*'} (${potmPerf.balls})` : null,
        potmPerf.wickets > 0 ? `${potmPerf.wickets}/${potmPerf.runsConceded}` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined;

  return {
    outcomeKind,
    headline,
    summaryText,
    marginBadge,
    winnerTeam,
    loserTeam,
    teamAScoreText: formatTeamScoreLine(teamA?.id, data),
    teamBScoreText: formatTeamScoreLine(teamB?.id, data),
    potmName: potmName || undefined,
    potmPlayer,
    potmStatText: potmStatText || undefined,
    topBatter,
    topBowler,
  };
}

