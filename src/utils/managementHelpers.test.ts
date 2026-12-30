import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Player } from '../types/vcl';
import {
  MIN_BOWLERS_PER_TEAM,
  countTeamBowlers,
  evaluatePreMatchReadiness,
  formatPlayerRoleLabel,
  isBowlerRole,
  sortBowlingSquadCaptainFirst,
  sortSquadCaptainFirst,
} from './managementHelpers';

const baseStats = {
  battingStyle: 'Right-hand bat' as const,
  bowlingStyle: 'Right-arm medium',
  matches: 0,
  runs: 0,
  wickets: 0,
  strikeRate: 0,
  economy: 0,
};

const samplePlayers: Player[] = [
  { id: 'p1', name: 'Rafi Batter', teamId: 't1', jerseyNumber: 10, role: 'Batter', ...baseStats },
  { id: 'p2', name: 'Karim Captain', teamId: 't1', jerseyNumber: 7, role: 'All-Rounder', ...baseStats },
  { id: 'p3', name: 'Sajid Keeper', teamId: 't1', jerseyNumber: 1, role: 'Wicketkeeper', ...baseStats },
  { id: 'p4', name: 'Tariq Bowler', teamId: 't1', jerseyNumber: 99, role: 'Bowler', ...baseStats },
  { id: 'p5', name: 'Nabil Pacer', teamId: 't1', jerseyNumber: 14, role: 'Bowler', ...baseStats },
];

describe('managementHelpers squad rules', () => {
  it('enforces minimum 3 bowlers per team and recognizes Bowler and All-Rounder roles', () => {
    assert.equal(MIN_BOWLERS_PER_TEAM, 3);
    assert.equal(isBowlerRole('Bowler'), true);
    assert.equal(isBowlerRole('All-Rounder'), true);
    assert.equal(isBowlerRole('Batter'), false);
    assert.equal(isBowlerRole('Wicketkeeper'), false);
    assert.equal(countTeamBowlers(samplePlayers, 't1'), 3);
    assert.equal(countTeamBowlers(samplePlayers.slice(0, 3), 't1'), 1);
  });

  it('formats Wicketkeeper role label as Wicket-Keeper', () => {
    assert.equal(formatPlayerRoleLabel('Wicketkeeper'), 'Wicket-Keeper');
    assert.equal(formatPlayerRoleLabel('All-Rounder'), 'All-Rounder');
    assert.equal(formatPlayerRoleLabel('Bowler'), 'Bowler');
    assert.equal(formatPlayerRoleLabel('Batter'), 'Batter');
  });

  it('always lists the team captain first in general and bowling squad order', () => {
    const sorted = sortSquadCaptainFirst(samplePlayers, 'Karim Captain');
    assert.equal(sorted[0].name, 'Karim Captain');

    const bowlingSorted = sortBowlingSquadCaptainFirst(samplePlayers, 'Karim Captain');
    assert.equal(bowlingSorted[0].name, 'Karim Captain');
    assert.equal(isBowlerRole(bowlingSorted[1].role), true);
    assert.equal(isBowlerRole(bowlingSorted[2].role), true);
    assert.equal(isBowlerRole(bowlingSorted[3].role), false);
  });

  it('warns in evaluatePreMatchReadiness when either team has fewer than 3 bowlers', () => {
    const notReady = evaluatePreMatchReadiness(5, 5, 't1', 'BAT', 2, 2, 3, 3);
    assert.equal(notReady.readyToGoLive, false);
    assert.ok(notReady.missingReasons.some((r) => r.includes('Team A') && r.includes('3')));

    const ready = evaluatePreMatchReadiness(5, 5, 't1', 'BAT', 2, 3, 4, 3);
    assert.equal(ready.readyToGoLive, true);
    assert.equal(ready.missingReasons.length, 0);
  });
});
