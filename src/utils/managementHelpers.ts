import { Match, Player, PlayerRole, Team, TossDecision } from '../types/vcl';

export const MIN_BOWLERS_PER_TEAM = 3;

export function isBowlerRole(role?: PlayerRole): boolean {
  return role === 'Bowler' || role === 'All-Rounder';
}

export function formatPlayerRoleLabel(role: PlayerRole): string {
  return role === 'Wicketkeeper' ? 'Wicket-Keeper' : role;
}

export function isPlayerCaptain(player: Pick<Player, 'name'>, captainName?: string): boolean {
  const cap = captainName?.trim().toLowerCase() ?? '';
  if (!cap) return false;
  return player.name.trim().toLowerCase() === cap;
}

export function countTeamBowlers(players: Player[], teamId: string): number {
  return players.filter((p) => p.teamId === teamId && isBowlerRole(p.role)).length;
}

export function sortSquadCaptainFirst(squad: Player[], captainName?: string): Player[] {
  const cap = captainName?.trim().toLowerCase() ?? '';
  if (!cap) return squad.slice();
  return squad.slice().sort((a, b) => {
    const aCap = a.name.trim().toLowerCase() === cap ? 0 : 1;
    const bCap = b.name.trim().toLowerCase() === cap ? 0 : 1;
    return aCap - bCap;
  });
}

function getBowlingSortWeight(role: PlayerRole): number {
  if (role === 'Bowler') return 0;
  if (role === 'All-Rounder') return 1;
  if (role === 'Batter') return 2;
  return 3;
}

export function sortBowlingSquadCaptainFirst(squad: Player[], captainName?: string): Player[] {
  const cap = captainName?.trim().toLowerCase() ?? '';
  return squad.slice().sort((a, b) => {
    const aCap = cap && a.name.trim().toLowerCase() === cap ? 0 : 1;
    const bCap = cap && b.name.trim().toLowerCase() === cap ? 0 : 1;
    if (aCap !== bCap) return aCap - bCap;
    const roleDiff = getBowlingSortWeight(a.role) - getBowlingSortWeight(b.role);
    if (roleDiff !== 0) return roleDiff;
    return a.name.localeCompare(b.name);
  });
}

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
  teamABowlers?: number;
  teamBBowlers?: number;
  bowlersReady?: boolean;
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
  minPlayersPerTeam = 2,
  teamABowlers?: number,
  teamBBowlers?: number,
  minBowlersPerTeam = MIN_BOWLERS_PER_TEAM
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
  let bowlersReady = true;
  if (teamABowlers !== undefined && teamABowlers < minBowlersPerTeam) {
    bowlersReady = false;
    missingReasons.push(
      `Team A needs at least ${minBowlersPerTeam} bowlers (${teamABowlers}/${minBowlersPerTeam})`
    );
  }
  if (teamBBowlers !== undefined && teamBBowlers < minBowlersPerTeam) {
    bowlersReady = false;
    missingReasons.push(
      `Team B needs at least ${minBowlersPerTeam} bowlers (${teamBBowlers}/${minBowlersPerTeam})`
    );
  }
  if (!tossReady) {
    missingReasons.push('Toss winner & decision required');
  }
  return {
    teamACount,
    teamBCount,
    teamABowlers,
    teamBBowlers,
    bowlersReady,
    squadsReady,
    tossReady,
    readyToGoLive: squadsReady && tossReady,
    missingReasons,
  };
}
