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
    assert.equal(normalizeAnimationType('NO_BALL'), 'NO_BALL');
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
      'NoBallAnimationGraphic',
      'WicketAnimationGraphic',
      'OverCompleteGraphic',
      'InningsBreakGraphic',
      'MatchResultGraphic',
      'PlayerOfMatchGraphic',
    ]) {
      assert.ok(overlayPageSrc.includes(comp), `ObsOverlayPage must render ${comp}`);
    }

    assert.match(overlayPageSrc, /activeAlert=\{activeAlert\}/);
    for (const sbFile of [
      'src/components/overlay/MainScoreboardGraphic.tsx',
      'src/components/overlay/CompactLowerThirdGraphic.tsx',
      'src/components/overlay/VerticalScoreboardGraphic.tsx',
    ]) {
      const sbSrc = fs.readFileSync(path.resolve(process.cwd(), sbFile), 'utf8');
      assert.ok(sbSrc.includes('ScoreboardEventWave'), `${sbFile} must render ScoreboardEventWave`);
      assert.ok(sbSrc.includes('ScoreboardEventRibbon'), `${sbFile} must render ScoreboardEventRibbon`);
    }

    // Broadcast control restricted from public viewers
    assert.match(broadcastCtrlSrc, /const canControlBroadcast = session\?\.role === 'ADMIN' \|\| session\?\.role === 'SCORER'/);
    assert.match(broadcastCtrlSrc, /if \(!canControlBroadcast\) \{\s*return null;/);

    // HD OBS scaling fix & theme query param support
    assert.match(overlayPageSrc, /isExact1to1/);
    assert.match(overlayPageSrc, /geometricPrecision/);
    assert.match(overlayPageSrc, /get\('theme'\)/);
    assert.match(broadcastCtrlSrc, /obs-hd-guide/);
    assert.match(broadcastCtrlSrc, /theme-btn-/);
  });

  it('provides 11 distinct HD broadcast overlay themes with normalization and ball badge tones', async () => {
    const {
      DEFAULT_OVERLAY_THEME,
      OVERLAY_THEME_LIST,
      getThemedBallBadgeTone,
      normalizeOverlayThemeId,
      resolveOverlayTheme,
    } = await import('./overlayThemes');

    assert.equal(DEFAULT_OVERLAY_THEME, 'vcl-pro');
    assert.equal(OVERLAY_THEME_LIST.length, 11);
    assert.deepEqual(
      OVERLAY_THEME_LIST.map((t) => t.id),
      [
        'vcl-pro',
        'ipl-gold',
        'glass-broadcast',
        'esports-slate',
        'bengal-tiger',
        'obsidian-rose',
        'royal-emerald',
        'arctic-glass',
        'copper-stadium',
        'midnight-sapphire',
        'monochrome-hc',
      ]
    );

    assert.equal(normalizeOverlayThemeId('ipl-gold'), 'ipl-gold');
    assert.equal(normalizeOverlayThemeId('glass-broadcast'), 'glass-broadcast');
    assert.equal(normalizeOverlayThemeId('obsidian-rose'), 'obsidian-rose');
    assert.equal(normalizeOverlayThemeId('midnight-sapphire'), 'midnight-sapphire');
    assert.equal(normalizeOverlayThemeId('monochrome-hc'), 'monochrome-hc');
    assert.equal(normalizeOverlayThemeId('unknown-theme'), null);
    assert.equal(resolveOverlayTheme('unknown-theme').id, 'vcl-pro');

    const lightTheme = resolveOverlayTheme('glass-broadcast');
    assert.equal(lightTheme.isLight, true);
    const arcticTheme = resolveOverlayTheme('arctic-glass');
    assert.equal(arcticTheme.isLight, true);
    const goldTheme = resolveOverlayTheme('ipl-gold');
    assert.equal(getThemedBallBadgeTone('4', goldTheme), goldTheme.ballFourClass);
    assert.equal(getThemedBallBadgeTone('6', goldTheme), goldTheme.ballSixClass);
    assert.equal(getThemedBallBadgeTone('W', goldTheme), goldTheme.ballWicketClass);
    assert.equal(getThemedBallBadgeTone('1Wd', goldTheme), goldTheme.ballExtraClass);
    assert.equal(getThemedBallBadgeTone('1', goldTheme), goldTheme.ballDefaultClass);
  });

  it('resets current-over ball strip at completed over boundary and resolves completed over summary', async () => {
    const {
      extractCurrentOverBalls,
      extractCompletedOverSummary,
      normalizeAnimationType,
    } = await import('./overlayUtils');

    // Explicit currentOverBalls array wins
    assert.deepEqual(
      extractCurrentOverBalls({ ...SAMPLE_SCORE, currentOverBalls: ['0', '4'] }),
      ['0', '4']
    );
    assert.deepEqual(
      extractCurrentOverBalls({ ...SAMPLE_SCORE, currentOverBalls: [] }),
      []
    );

    // Backward-compatible fallback: legalBalls=48 (8.0) returns empty fresh strip
    assert.deepEqual(
      extractCurrentOverBalls({ ...SAMPLE_SCORE, legalBalls: 48, currentOverBalls: undefined }),
      []
    );

    // Backward-compatible fallback mid-over includes non-legal extras belonging to current over
    assert.deepEqual(
      extractCurrentOverBalls({
        ...SAMPLE_SCORE,
        legalBalls: 2,
        recentBalls: ['4', '6', '1', '1Wd', '2'],
        currentOverBalls: undefined,
      }),
      ['1', '1Wd', '2']
    );

    // Completed over summary uses snapshot when provided
    const summary = extractCompletedOverSummary(
      {
        ...SAMPLE_SCORE,
        lastCompletedOverBalls: ['0', '1', '4', 'W', '0', '2'],
        lastCompletedOverBowler: 'Taskin Hasan',
        lastCompletedOverRuns: 7,
        lastCompletedOverWickets: 1,
      },
      SAMPLE_MATCH
    );
    assert.deepEqual(summary.balls, ['0', '1', '4', 'W', '0', '2']);
    assert.equal(summary.bowlerName, 'Taskin Hasan');
    assert.equal(summary.runs, 7);
    assert.equal(summary.wickets, 1);

    // Auto-summary animation types normalize cleanly
    assert.equal(normalizeAnimationType('NEW_BATTER'), 'NEW_BATTER');
    assert.equal(normalizeAnimationType('NEW_BOWLER'), 'NEW_BOWLER');
    assert.equal(normalizeAnimationType('INNINGS_BREAK'), 'INNINGS_BREAK');
  });

  it('renders all 4 new spotlight & squad overlay graphics and supports pre-match readiness gate', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const overlayPageSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/ObsOverlayPage.tsx'),
      'utf8'
    );
    for (const comp of [
      'PlayerCardGraphic',
      'BowlerCardGraphic',
      'PartnershipCardGraphic',
      'SquadListGraphic',
    ]) {
      assert.ok(overlayPageSrc.includes(comp), `ObsOverlayPage must render ${comp}`);
    }

    const { evaluatePreMatchReadiness } = await import('../../utils/managementHelpers');
    assert.equal(evaluatePreMatchReadiness(1, 2, 'team-a', 'BAT').readyToGoLive, false);
    assert.equal(evaluatePreMatchReadiness(2, 2, undefined, undefined).squadsReady, true);
    assert.equal(evaluatePreMatchReadiness(2, 2, undefined, undefined).readyToGoLive, false);
    assert.equal(evaluatePreMatchReadiness(2, 2, 'team-a', 'BAT').readyToGoLive, true);
  });

  it('normalizes MATCH_RESULT celebration stinger and resolves winner details with top performers', async () => {
    const { normalizeAnimationType, resolveMatchResultDetails } = await import('./overlayUtils');
    const { getEventFxPalette } = await import('./HdOverlayPrimitives');
    assert.equal(normalizeAnimationType('MATCH_RESULT'), 'MATCH_RESULT');
    assert.match(getEventFxPalette('MATCH_RESULT')?.label ?? '', /WINNER/i);

    const teamA = {
      id: 'team-a',
      name: 'Padma Strikers',
      shortCode: 'PDS',
      tournamentId: 'trn-1',
      district: 'Rajshahi',
      captainName: 'Rafi',
      primaryColor: '#00D9FF',
      secondaryColor: '#071426',
      matchesPlayed: 3,
      wins: 2,
      losses: 1,
      nrr: 1.2,
    };
    const teamB = {
      id: 'team-b',
      name: 'Surma Sixers',
      shortCode: 'SMS',
      tournamentId: 'trn-1',
      district: 'Sylhet',
      captainName: 'Sakib',
      primaryColor: '#FF8A24',
      secondaryColor: '#10233D',
      matchesPlayed: 3,
      wins: 1,
      losses: 2,
      nrr: -0.4,
    };

    const details = resolveMatchResultDetails({
      match: {
        ...SAMPLE_MATCH,
        status: 'COMPLETED',
        resultType: 'WIN',
        winnerTeamId: 'team-b',
        resultSummary: 'Surma Sixers won by 6 wickets',
        playerOfMatch: 'Sakib Mia',
        playerPerformances: [
          {
            playerId: 'p-1',
            name: 'Sakib Mia',
            teamId: 'team-b',
            runs: 64,
            balls: 29,
            fours: 6,
            sixes: 5,
            isOut: false,
            oversBalls: 12,
            maidens: 0,
            runsConceded: 14,
            wickets: 2,
          },
        ],
      },
      teamA,
      teamB,
      battingTeam: teamB,
      bowlingTeam: teamA,
      teams: [teamA, teamB],
      players: [],
      scoreState: { ...SAMPLE_SCORE, status: 'COMPLETED', runs: 138, wickets: 4, oversDisplay: '11.2' },
      inningsDocs: [
        {
          inningsNumber: 1,
          battingTeamId: 'team-a',
          bowlingTeamId: 'team-b',
          runs: 137,
          wickets: 7,
          legalBalls: 72,
          oversDisplay: '12.0',
          status: 'COMPLETED',
        },
        {
          inningsNumber: 2,
          battingTeamId: 'team-b',
          bowlingTeamId: 'team-a',
          runs: 138,
          wickets: 4,
          legalBalls: 68,
          oversDisplay: '11.2',
          status: 'COMPLETED',
        },
      ],
      settings: {
        layoutMode: '16:9',
        activeOverlayGraphic: 'RESULT',
        showSponsorBanner: true,
        overlayTheme: 'ipl-gold',
      },
    });

    assert.equal(details.outcomeKind, 'WIN');
    assert.equal(details.winnerTeam?.id, 'team-b');
    assert.equal(details.headline, 'Surma Sixers');
    assert.equal(details.marginBadge, 'Won by 6 wickets');
    assert.equal(details.teamAScoreText, '137/7 (12.0)');
    assert.equal(details.teamBScoreText, '138/4 (11.2)');
    assert.equal(details.potmName, 'Sakib Mia');
    assert.equal(details.topBatter?.statLabel, '64* (29)');
    assert.equal(details.topBowler?.statLabel, '2/14');
  });

  it('never fabricates Opening Batter or Opening Bowler placeholders when player names are unset', async () => {
    const { engineStateToScoreStateDoc } = await import('../../utils/liveSyncBridge');
    const { createInitialEngineState, replayScoringHistory } = await import('../../utils/cricketEngine');

    const bareMatch: Match = {
      ...SAMPLE_MATCH,
      batters: undefined,
      bowler: undefined,
    };
    const bareScore: LiveScoreStateDoc = {
      matchId: 'm-bare',
      status: 'LIVE',
      inningsNumber: 1,
      battingTeamId: 'team-a',
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      oversDisplay: '0.0',
      currentRunRate: 0,
      recentBalls: [],
      version: 1,
    };

    assert.equal(extractDisplayBatters(bareScore, bareMatch).striker.name, '');
    assert.equal(extractDisplayBatters(bareScore, bareMatch).nonStriker, undefined);
    assert.equal(extractDisplayBowler(bareScore, bareMatch).name, '');

    // nonStrikerName alone must not fall back to sample or placeholder striker names
    const nonStrikerOnly = extractDisplayBatters(
      { ...bareScore, strikerName: '', nonStrikerName: ' Karim ' },
      SAMPLE_MATCH
    );
    assert.equal(nonStrikerOnly.striker.name, '');
    assert.equal(nonStrikerOnly.nonStriker?.name, 'Karim');

    // Engine sync omits empty player names and updates existing player IDs with new trimmed names
    const config = {
      matchId: 'm-bare',
      inningsNumber: 1 as const,
      oversPerInnings: 6,
      battingTeamId: 'team-a',
      bowlingTeamId: 'team-b',
      initialStriker: { id: 'team-a-unset-1', name: '' },
      initialNonStriker: { id: 'team-a-unset-2', name: '' },
      initialBowler: { id: 'team-b-unset-1', name: '' },
    };
    const initial = createInitialEngineState(config);
    const emptyDoc = engineStateToScoreStateDoc(initial, 1);
    assert.equal(emptyDoc.strikerName, undefined);
    assert.equal(emptyDoc.nonStrikerName, undefined);
    assert.equal(emptyDoc.bowlerName, undefined);
    assert.equal(emptyDoc.strikerId, undefined);
    assert.equal(emptyDoc.bowlerId, undefined);

    const updated = replayScoringHistory(config, [
      {
        eventId: 'evt-s1',
        type: 'CHANGE_STRIKER',
        batterId: 'team-a-unset-1',
        batterName: '  Rafi Ahmed  ',
        clientTimestamp: '2026-01-01T00:00:00Z',
      },
      {
        eventId: 'evt-b1',
        type: 'CHANGE_BOWLER',
        bowlerId: 'team-b-unset-1',
        bowlerName: '  Hasan Mia  ',
        clientTimestamp: '2026-01-01T00:00:01Z',
      },
    ]);
    const filledDoc = engineStateToScoreStateDoc(updated, 2);
    assert.equal(filledDoc.strikerName, 'Rafi Ahmed');
    assert.equal(filledDoc.bowlerName, 'Hasan Mia');
    assert.equal(extractDisplayBatters(filledDoc, bareMatch).striker.name, 'Rafi Ahmed');
    assert.equal(extractDisplayBowler(filledDoc, bareMatch).name, 'Hasan Mia');
  });
});

