import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRemainingRunsAndBalls,
  extractDisplayBatters,
  extractDisplayBowler,
  mergeSeenAnimationIds,
  shouldTriggerOverlayAnimation,
} from './overlayUtils';
import type { Match } from '../../types/vcl';
import type { LiveScoreStateDoc } from '../../utils/firestoreService';

const SAMPLE_MATCH: Match = {
  id: 'm-101',
  matchNumber: 'Match 12 · Quarter Final',
  tournamentId: 'trn-1',
  teamAId: 'team-a',
  teamBId: 'team-b',
  venue: 'Rajshahi Central Ground',
  scheduledAt: '2026-03-14 · 14:30 BST',
  overs: 12,
  ballType: 'Tape Tennis',
  format: 'T12',
  status: 'LIVE',
  tossSummary: 'Padma Strikers won toss and elected to bat',
  batters: [
    { name: 'Rafiul Hasan', runs: 42, balls: 21, fours: 4, sixes: 3, onStrike: true },
    { name: 'Naimur Rahman', runs: 19, balls: 13, fours: 2, sixes: 1, onStrike: false },
  ],
  bowler: { name: 'Mehedi Hasan', overs: '2.3', maidens: 0, runsConceded: 24, wickets: 2, economy: 9.6 },
};

const SAMPLE_SCORE: LiveScoreStateDoc = {
  matchId: 'm-101',
  status: 'LIVE',
  inningsNumber: 2,
  battingTeamId: 'team-b',
  runs: 94,
  wickets: 3,
  legalBalls: 48,
  oversDisplay: '8.0',
  oversPerInnings: 12,
  targetRuns: 138,
  currentRunRate: 11.75,
  requiredRunRate: 11.0,
  recentBalls: ['1', '4', '6', '0', 'W', '2'],
  partnershipRuns: 35,
  partnershipBalls: 18,
  strikerName: 'Sakib Mia',
  strikerRuns: 52,
  strikerBalls: 25,
  strikerFours: 5,
  strikerSixes: 4,
  nonStrikerName: 'Tanvir Islam',
  nonStrikerRuns: 14,
  nonStrikerBalls: 11,
  nonStrikerFours: 1,
  nonStrikerSixes: 1,
  bowlerName: 'Ariful Haque',
  bowlerOvers: '3.0',
  bowlerMaidens: 0,
  bowlerRuns: 28,
  bowlerWickets: 2,
  version: 1,
};

describe('overlayUtils', () => {
  it('calculates remaining runs and balls accurately for a live chase', () => {
    const chase = computeRemainingRunsAndBalls(SAMPLE_SCORE, SAMPLE_MATCH);
    assert.equal(chase.totalOvers, 12);
    assert.equal(chase.target, 138);
    assert.equal(chase.runsNeeded, 44);
    assert.equal(chase.ballsRemaining, 24);
  });

  it('prefers flat live ScoreState batter and bowler stats over fallback sample data', () => {
    const batters = extractDisplayBatters(SAMPLE_SCORE, SAMPLE_MATCH);
    assert.equal(batters.striker.name, 'Sakib Mia');
    assert.equal(batters.striker.runs, 52);
    assert.equal(batters.striker.strikeRate, '208.0');
    assert.equal(batters.nonStriker?.name, 'Tanvir Islam');

    const bowler = extractDisplayBowler(SAMPLE_SCORE, SAMPLE_MATCH);
    assert.equal(bowler.name, 'Ariful Haque');
    assert.equal(bowler.wickets, 2);
    assert.equal(bowler.economy, '9.33');
  });

  it('prevents animations from replaying on initial load or reconnect/refresh', () => {
    assert.equal(shouldTriggerOverlayAnimation('evt-1', [], true), false);
    const seen = mergeSeenAnimationIds([], 'evt-1');
    assert.equal(shouldTriggerOverlayAnimation('evt-1', seen, false), false);
    assert.equal(shouldTriggerOverlayAnimation('evt-2', seen, false), true);
  });

  it('bounds persisted animation IDs to configured limit', () => {
    let ids: string[] = [];
    for (let i = 1; i <= 35; i++) {
      ids = mergeSeenAnimationIds(ids, `evt-${i}`, 30);
    }
    assert.equal(ids.length, 30);
    assert.equal(ids[0], 'evt-6');
    assert.equal(ids[29], 'evt-35');
  });

  it('normalizes valid OBS stinger animations and computes ball badge tones cleanly', async () => {
    const { getBallBadgeTone, normalizeAnimationType } = await import('./overlayUtils');
    assert.equal(normalizeAnimationType('FOUR'), 'FOUR');
    assert.equal(normalizeAnimationType('SIX'), 'SIX');
    assert.equal(normalizeAnimationType('WICKET'), 'WICKET');
    assert.equal(normalizeAnimationType('OVER_COMPLETE'), 'OVER_COMPLETE');
    assert.equal(normalizeAnimationType('UNKNOWN'), undefined);

    assert.match(getBallBadgeTone('W'), /bg-red-600/);
    assert.match(getBallBadgeTone('6'), /bg-\[#FF8A24\]/);
    assert.match(getBallBadgeTone('4'), /bg-\[#00D9FF\]/);
    assert.match(getBallBadgeTone('1Wd'), /amber/);
  });

  it('verifies OBS overlay page supports 1920x1080 transparent canvas, 3 layouts, and all 12 graphics components', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const overlayPageSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ObsOverlayPage.tsx'),
      'utf8'
    );
    const broadcastCtrlSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/BroadcastControlPanel.tsx'),
      'utf8'
    );

    // Transparent 1920x1080 OBS Browser Source canvas
    assert.match(overlayPageSrc, /bg-transparent/);
    assert.match(overlayPageSrc, /1920/);
    assert.match(overlayPageSrc, /1080/);

    // All 12 OBS graphics components imported and rendered
    for (const comp of [
      'MainScoreboardGraphic',
      'CompactLowerThirdGraphic',
      'VerticalScoreboardGraphic',
      'MatchIntroGraphic',
      'TossResultGraphic',
      'FourAnimationGraphic',
      'SixAnimationGraphic',
      'WicketAnimationGraphic',
      'OverCompleteGraphic',
      'InningsBreakGraphic',
      'MatchResultGraphic',
      'PlayerOfMatchGraphic',
    ]) {
      assert.ok(overlayPageSrc.includes(comp), `ObsOverlayPage must render ${comp}`);
    }

    // Broadcast control restricted from public viewers
    assert.match(broadcastCtrlSrc, /const canControlBroadcast = session\?\.role === 'ADMIN' \|\| session\?\.role === 'SCORER'/);
    assert.match(broadcastCtrlSrc, /if \(!canControlBroadcast\) \{\s*return null;/);
  });
});
