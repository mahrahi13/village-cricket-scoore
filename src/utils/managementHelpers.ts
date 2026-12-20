import { Match, Team, TossDecision } from '../types/vcl';

export function upsertEntityById<T extends { id: string }>(items: T[], item: T): T[] {
  const index = items.findIndex((existing) => existing.id === item.id);
  if (index === -1) {
    return [item, ...items];
  }
  const next = items.slice();
  next[index] = item;
  return next;
}

export function removeEntityById<T extends { id: string }>(items: T[], id: string): T[] {
  return items.filter((item) => item.id !== id);
}

export function togglePlayerInPlayingXI(
  currentIds: string[],
  playerId: string,
  maxPlayers = 11
): string[] {
  if (currentIds.includes(playerId)) {
    return currentIds.filter((id) => id !== playerId);
  }
  if (currentIds.length >= maxPlayers) {
    return currentIds;
  }
  return [...currentIds, playerId];
}

export function movePlayerInBattingOrder(
  orderIds: string[],
  playerId: string,
  direction: 'up' | 'down'
): string[] {
  const idx = orderIds.indexOf(playerId);
  if (idx === -1) return orderIds;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= orderIds.length) return orderIds;
  const copy = orderIds.slice();
  const [moved] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

export function buildTossSummary(
  tossWinnerTeamId: string | undefined,
  tossDecision: TossDecision | undefined,
  teams: Team[],
  teamAId: string,
  teamBId: string
): {
  tossSummary: string;
  battingFirstTeamId?: string;
} {
  if (!tossWinnerTeamId || !tossDecision) {
    return { tossSummary: 'Toss pending before first ball' };
  }
  const winner = teams.find((t) => t.id === tossWinnerTeamId);
  const winnerName = winner?.name ?? 'Toss Winner';
  const decisionLabel = tossDecision === 'BAT' ? 'bat' : 'bowl';
  const otherTeamId = tossWinnerTeamId === teamAId ? teamBId : teamAId;
  const battingFirstTeamId = tossDecision === 'BAT' ? tossWinnerTeamId : otherTeamId;

  return {
    tossSummary: `${winnerName} won the toss and elected to ${decisionLabel}`,
    battingFirstTeamId,
  };
}

export function formatMatchOversFormat(overs: number): Match['format'] {
  if (overs === 10) return 'T10';
  if (overs === 12) return 'T12';
  if (overs === 15) return 'T15';
  if (overs === 20) return 'T20';
  return 'Custom';
}

export function getFormatDefaultOvers(format: Match['format']): number | null {
  if (format === 'T10') return 10;
  if (format === 'T12') return 12;
  if (format === 'T15') return 15;
  if (format === 'T20') return 20;
  return null;
}

export interface PreMatchReadiness {
  teamACount: number;
  teamBCount: number;
  squadsReady: boolean;
  tossReady: boolean;
  readyToGoLive: boolean;
  missingReasons: string[];
}

export function evaluatePreMatchReadiness(
  teamACount: number,
  teamBCount: number,
  tossWinnerTeamId?: string,
  tossDecision?: TossDecision,
  minPlayersPerTeam = 2
): PreMatchReadiness {
  const squadsReady = teamACount >= minPlayersPerTeam && teamBCount >= minPlayersPerTeam;
  const tossReady = Boolean(tossWinnerTeamId && tossDecision);
  const missingReasons: string[] = [];
  if (teamACount < minPlayersPerTeam) {
    missingReasons.push(`Team A needs at least ${minPlayersPerTeam} players (${teamACount} added)`);
  }
  if (teamBCount < minPlayersPerTeam) {
    missingReasons.push(`Team B needs at least ${minPlayersPerTeam} players (${teamBCount} added)`);
  }
  if (!tossReady) {
    missingReasons.push('Toss winner & decision required');
  }
  return {
    teamACount,
    teamBCount,
    squadsReady,
    tossReady,
    readyToGoLive: squadsReady && tossReady,
    missingReasons,
  };
}
