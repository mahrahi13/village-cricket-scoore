import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EngineMatchConfig,
  ScoringCommand,
  computeMatchOutcome,
  createSuperOverConfig,
  replayScoringHistory,
} from './cricketEngine';

const baseConfig: EngineMatchConfig = {
  matchId: 'm-test-1',
  oversPerInnings: 2,
  maxWickets: 10,
  inningsNumber: 1,
  battingTeamId: 'team-a',
  bowlingTeamId: 'team-b',
  initialStriker: { id: 'p1', name: 'Tanvir Ahmed' },
  initialNonStriker: { id: 'p2', name: 'Rashedul Karim' },
  initialBowler: { id: 'b1', name: 'Shakil Mia' },
};

const ball = (
  eventId: string,
  overrides: Partial<Extract<ScoringCommand, { type: 'BALL' }>> = {}
): ScoringCommand => ({
  eventId,
  type: 'BALL',
  runsBat: 0,
  extraType: 'NONE',
  extraRuns: 0,
  isWicket: false,
  clientTimestamp: '2026-12-10T10:00:00Z',
  ...overrides,
});

test('Normal deliveries support runs 0, 1, 2, 3, 4, 5, 6 with accurate batter, bowler, and strike updates', () => {
  const cmds: ScoringCommand[] = [
    ball('n0', { runsBat: 0 }),
    ball('n1', { runsBat: 1 }), // strike -> p2
    ball('n2', { runsBat: 2 }), // p2 stays
    ball('n3', { runsBat: 3 }), // strike -> p1
    ball('n4', { runsBat: 4 }), // p1 stays
    ball('n5', { runsBat: 5 }), // p1 hits 5 -> rotates to p2, THEN end of over rotates back to p1!
    {
      eventId: 'chg-b2',
      type: 'CHANGE_BOWLER',
      bowlerId: 'b2',
      bowlerName: 'Taskin Hasan',
      clientTimestamp: '2026-12-10T10:01:00Z',
    },
    ball('n6', { runsBat: 6 }), // p1 hits 6
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.runs, 21); // 0+1+2+3+4+5+6
  assert.equal(state.legalBalls, 7);
  assert.equal(state.oversDisplay, '1.1');
  assert.equal(state.batters['p1'].runs, 16); // 0 + 1 + 4 + 5 + 6
  assert.equal(state.batters['p1'].balls, 5);
  assert.equal(state.batters['p1'].fours, 1);
  assert.equal(state.batters['p1'].sixes, 1);
  assert.equal(state.batters['p2'].runs, 5); // 2 + 3
  assert.equal(state.batters['p2'].balls, 2);
  assert.equal(state.strikerId, 'p1');
  assert.equal(state.bowlers['b1'].runsConceded, 15);
  assert.equal(state.bowlers['b2'].runsConceded, 6);
});

test('Wide deliveries (0 or extra running runs) are non-legal, rotate strike on odd runs, and do not add balls faced', () => {
  const cmds: ScoringCommand[] = [
    ball('w1', { extraType: 'WIDE', extraRuns: 0 }), // 1 wide, strike stays p1
    ball('w2', { extraType: 'WIDE', extraRuns: 1 }), // 1+1 = 2 wides, 1 run completed -> strike rotates to p2
    ball('w3', { extraType: 'WIDE', extraRuns: 4 }), // 1+4 = 5 wides, even running runs -> strike stays p2
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.legalBalls, 0);
  assert.equal(state.oversDisplay, '0.0');
  assert.equal(state.runs, 8);
  assert.equal(state.extras.wides, 8);
  assert.equal(state.batters['p1'].balls, 0);
  assert.equal(state.batters['p2'].balls, 0);
  assert.equal(state.bowlers['b1'].runsConceded, 8);
  assert.equal(state.bowlers['b1'].wides, 3);
  assert.equal(state.strikerId, 'p2');
});

test('No Ball credits batter runs and ball faced, adds NB penalty + extra runs, and does not advance over', () => {
  const cmds: ScoringCommand[] = [
    ball('nb1', { extraType: 'NO_BALL', runsBat: 4, extraRuns: 0 }),
    ball('nb2', { extraType: 'NO_BALL', runsBat: 1, extraRuns: 0 }), // 1 bat run rotates strike to p2
    ball('nb3', { extraType: 'NO_BALL', runsBat: 0, extraRuns: 2 }), // 2 byes off NB -> 3 runs, even so stays p2
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.legalBalls, 0);
  assert.equal(state.runs, 10); // 5 + 2 + 3
  assert.equal(state.extras.noBalls, 5); // 1 + 1 + (1+2)
  assert.equal(state.batters['p1'].runs, 5);
  assert.equal(state.batters['p1'].balls, 2);
  assert.equal(state.batters['p1'].fours, 1);
  assert.equal(state.batters['p2'].runs, 0);
  assert.equal(state.batters['p2'].balls, 1);
  assert.equal(state.bowlers['b1'].runsConceded, 10);
  assert.equal(state.bowlers['b1'].noBalls, 3);
  assert.equal(state.strikerId, 'p2');
});

test('Byes and Leg Byes are legal deliveries not credited to batter or bowler and can form a maiden over', () => {
  const cmds: ScoringCommand[] = [
    ball('b1', { extraType: 'BYE', extraRuns: 1 }), // rotates p1 -> p2
    ball('b2', { extraType: 'LEG_BYE', extraRuns: 2 }), // keeps p2
    ball('b3', { extraType: 'NONE', runsBat: 0 }),
    ball('b4', { extraType: 'BYE', extraRuns: 4 }),
    ball('b5', { extraType: 'LEG_BYE', extraRuns: 1 }), // rotates p2 -> p1
    ball('b6', { extraType: 'NONE', runsBat: 0 }), // end of over -> rotates p1 -> p2
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.legalBalls, 6);
  assert.equal(state.oversDisplay, '1.0');
  assert.equal(state.runs, 8);
  assert.equal(state.extras.byes, 5);
  assert.equal(state.extras.legByes, 3);
  assert.equal(state.batters['p1'].runs, 0);
  assert.equal(state.batters['p2'].runs, 0);
  assert.equal(state.bowlers['b1'].runsConceded, 0);
  assert.equal(state.bowlers['b1'].maidens, 1); // 0 bowler runs conceded across 6 legal balls
  assert.equal(state.strikerId, 'p2');
});

test('Penalty Runs add to team total and extras.penalty without ball/batter/bowler credit and can chase target', () => {
  const chaseConfig: EngineMatchConfig = {
    ...baseConfig,
    inningsNumber: 2,
    targetRuns: 8,
  };
  const cmds: ScoringCommand[] = [
    ball('c1', { runsBat: 3 }), // score 3/0 (0.1), p2 on strike
    ball('pen1', { extraType: 'PENALTY', extraRuns: 5 }), // score 8/0 (0.1) -> target chased!
  ];

  const state = replayScoringHistory(chaseConfig, cmds);
  assert.equal(state.runs, 8);
  assert.equal(state.extras.penalty, 5);
  assert.equal(state.legalBalls, 1);
  assert.equal(state.batters['p1'].runs, 3);
  assert.equal(state.batters['p1'].balls, 1);
  assert.equal(state.batters['p2'].balls, 0);
  assert.equal(state.bowlers['b1'].runsConceded, 3);
  assert.equal(state.bowlers['b1'].legalBalls, 1);
  assert.equal(state.inningsCompleted, true);
  assert.equal(state.lastAnimation?.type, 'MATCH_WON');
});

test('Run Outs work for striker and non-striker, on normal balls and extras, without crediting bowler', () => {
  const cmds: ScoringCommand[] = [
    // Striker Run Out while attempting 2nd run (1 completed)
    ball('ro1', {
      runsBat: 1,
      isWicket: true,
      dismissalType: 'Run Out',
      dismissedBatterId: 'p1',
      nextBatterId: 'p3',
      nextBatterName: 'Sabbir Hossain',
    }),
    // Non-striker Run Out on a Wide (+1 additional run)
    ball('ro2', {
      extraType: 'WIDE',
      extraRuns: 1,
      isWicket: true,
      dismissalType: 'Run Out',
      dismissedBatterId: 'p3',
      nextBatterId: 'p4',
      nextBatterName: 'Farhad Reza',
    }),
    // Normal Run Out on Leg Bye
    ball('ro3', {
      extraType: 'LEG_BYE',
      extraRuns: 1,
      isWicket: true,
      dismissalType: 'Run Out',
      dismissedBatterId: 'p4',
      nextBatterId: 'p5',
      nextBatterName: 'Nasir Uddin',
    }),
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.wickets, 3);
  assert.equal(state.bowlers['b1'].wickets, 0);
  assert.equal(state.legalBalls, 2);
  assert.equal(state.runs, 4); // 1 + 2 (Wd+1) + 1 (Lb)
  assert.equal(state.fallOfWickets.length, 3);
  assert.equal(state.batters['p1'].isOut, true);
  assert.equal(state.batters['p3'].isOut, true);
  assert.equal(state.batters['p4'].isOut, true);
  assert.equal(state.partnershipRuns, 0);
});

test('All valid cricket dismissal types handle bowler credit, ball counting, and FoW properly', () => {
  const cmds: ScoringCommand[] = [
    ball('w1', {
      isWicket: true,
      dismissalType: 'Bowled',
      nextBatterId: 'p3',
      nextBatterName: 'Batter 3',
    }),
    ball('w2', {
      isWicket: true,
      dismissalType: 'Caught',
      nextBatterId: 'p4',
      nextBatterName: 'Batter 4',
    }),
    ball('w3', {
      isWicket: true,
      dismissalType: 'LBW',
      nextBatterId: 'p5',
      nextBatterName: 'Batter 5',
    }),
    ball('w4', {
      extraType: 'WIDE',
      isWicket: true,
      dismissalType: 'Stumped', // Stumped off Wide IS credited to bowler!
      nextBatterId: 'p6',
      nextBatterName: 'Batter 6',
    }),
    ball('w5', {
      isWicket: true,
      dismissalType: 'Hit Wicket',
      nextBatterId: 'p7',
      nextBatterName: 'Batter 7',
    }),
    ball('w6', {
      isWicket: true,
      dismissalType: 'Retired Hurt', // Does NOT count as team wicket or legal ball
      nextBatterId: 'p8',
      nextBatterName: 'Batter 8',
    }),
    ball('w7', {
      isWicket: true,
      dismissalType: 'Retired Out', // Counts as team wicket, NOT bowler wicket, NOT legal ball
      nextBatterId: 'p9',
      nextBatterName: 'Batter 9',
    }),
    ball('w8', {
      isWicket: true,
      dismissalType: 'Obstructing the Field',
      nextBatterId: 'p10',
      nextBatterName: 'Batter 10',
    }),
    ball('w9', {
      isWicket: true,
      dismissalType: 'Hit the Ball Twice',
      nextBatterId: 'p11',
      nextBatterName: 'Batter 11',
    }),
    ball('w10', {
      isWicket: true,
      dismissalType: 'Timed Out', // Counts as team wicket, NOT bowler wicket, NOT legal ball
    }),
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.wickets, 9); // 10 events minus 1 Retired Hurt
  assert.equal(state.bowlers['b1'].wickets, 5); // Bowled, Caught, LBW, Stumped, Hit Wicket
  assert.equal(state.legalBalls, 6); // 10 - (Wide + Retired Hurt + Retired Out + Timed Out) = 6
  assert.equal(state.batters['p7'].isOut, false); // Retired Hurt is not marked out
  assert.equal(state.batters['p7'].dismissalText, 'Retired Hurt');
  assert.equal(state.fallOfWickets.length, 9);
});

test('Manual strike changes, player swaps, bowler changes, and mid-over bowler swap maiden safety work accurately', () => {
  const cmds: ScoringCommand[] = [
    ball('b1', { runsBat: 0 }),
    ball('b2', { runsBat: 0 }),
    ball('b3', { runsBat: 0 }),
    {
      eventId: 'swap-1',
      type: 'SWAP_STRIKE',
      clientTimestamp: '2026-12-10T10:00:10Z',
    },
    {
      eventId: 'inj-bowl',
      type: 'CHANGE_BOWLER',
      bowlerId: 'b2',
      bowlerName: 'Mehedi Hasan',
      clientTimestamp: '2026-12-10T10:00:15Z',
    },
    ball('b4', { runsBat: 0 }),
    ball('b5', { runsBat: 0 }),
    ball('b6', { runsBat: 0 }), // Over 1 finishes -> neither b1 nor b2 gets maiden!
    {
      eventId: 'ret-b1',
      type: 'CHANGE_BOWLER',
      bowlerId: 'b1',
      bowlerName: 'Shakil Mia',
      clientTimestamp: '2026-12-10T10:01:00Z',
    },
    // Over 2 by b1: 3 dots -> must NOT trigger fake maiden at 3+3=6 balls!
    ball('b7', { runsBat: 0 }),
    ball('b8', { runsBat: 0 }),
    ball('b9', { runsBat: 0 }),
    {
      eventId: 'chg-str',
      type: 'CHANGE_STRIKER',
      batterId: 'p12',
      batterName: 'Sub Striker',
      clientTimestamp: '2026-12-10T10:01:30Z',
    },
    {
      eventId: 'chg-nstr',
      type: 'CHANGE_NON_STRIKER',
      batterId: 'p13',
      batterName: 'Sub NonStriker',
      clientTimestamp: '2026-12-10T10:01:35Z',
    },
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.legalBalls, 9);
  assert.equal(state.bowlers['b1'].maidens, 0);
  assert.equal(state.bowlers['b2'].maidens, 0);
  assert.equal(state.strikerId, 'p12');
  assert.equal(state.nonStrikerId, 'p13');
  assert.equal(state.bowlerId, 'b1');
});

test('Over completion requires 6 legal deliveries even with Wides/No Balls and tracks maidens', () => {
  const cmds: ScoringCommand[] = [
    ball('d1', { runsBat: 0 }),
    ball('wd1', { extraType: 'WIDE', extraRuns: 0 }),
    ball('d2', { runsBat: 0 }),
    ball('nb1', { extraType: 'NO_BALL', runsBat: 0 }),
    ball('d3', { runsBat: 0 }),
    ball('d4', { runsBat: 0 }),
    ball('d5', { runsBat: 0 }),
    ball('d6', { runsBat: 0 }),
  ];

  const state = replayScoringHistory(baseConfig, cmds);
  assert.equal(state.legalBalls, 6);
  assert.equal(state.oversDisplay, '1.0');
  assert.equal(state.needsNewBowler, true);
  assert.equal(state.bowlers['b1'].maidens, 0); // 2 extras conceded
  assert.equal(state.strikerId, 'p2');
});

test('Innings transitions trigger on overs completion, all out, and manual END_INNINGS', () => {
  const oneOverConfig: EngineMatchConfig = {
    ...baseConfig,
    oversPerInnings: 1,
    maxWickets: 2,
  };

  // All out
  const allOutState = replayScoringHistory(oneOverConfig, [
    ball('o1', { isWicket: true, dismissalType: 'Bowled', nextBatterId: 'p3', nextBatterName: 'B3' }),
    ball('o2', { isWicket: true, dismissalType: 'LBW' }),
  ]);
  assert.equal(allOutState.inningsCompleted, true);
  assert.equal(allOutState.wickets, 2);

  // Manual END_INNINGS
  const manualState = replayScoringHistory(oneOverConfig, [
    ball('m1', { runsBat: 6 }),
    { eventId: 'end-inn', type: 'END_INNINGS', clientTimestamp: '2026-12-10T10:02:00Z' },
  ]);
  assert.equal(manualState.inningsCompleted, true);
  assert.equal(manualState.runs, 6);
});

test('Match completion resolves wins by runs, wins by wickets, ties, and Super Over (1 over, 2 wickets)', () => {
  const inn1State = replayScoringHistory(
    { ...baseConfig, oversPerInnings: 1 },
    [
      ball('f1', { runsBat: 6 }),
      ball('f2', { runsBat: 4 }),
      ball('f3', { runsBat: 0 }),
      ball('f4', { runsBat: 0 }),
      ball('f5', { runsBat: 0 }),
      ball('f6', { runsBat: 0 }),
    ]
  );
  assert.equal(inn1State.inningsCompleted, true);
  assert.equal(inn1State.runs, 10);

  const inn1Summary = {
    inningsNumber: 1 as const,
    battingTeamId: 'team-a',
    bowlingTeamId: 'team-b',
    runs: inn1State.runs,
    wickets: inn1State.wickets,
    legalBalls: inn1State.legalBalls,
    oversDisplay: inn1State.oversDisplay,
  };

  // Case A: Chasing team wins by 9 wickets
  const chaseWinState = replayScoringHistory(
    {
      ...baseConfig,
      oversPerInnings: 1,
      inningsNumber: 2,
      battingTeamId: 'team-b',
      bowlingTeamId: 'team-a',
      targetRuns: 11,
    },
    [
      ball('s1', { runsBat: 6 }),
      ball('s2', { isWicket: true, dismissalType: 'Bowled', nextBatterId: 'p3', nextBatterName: 'B3' }),
      ball('s3', { runsBat: 6 }),
    ]
  );
  const winOutcome = computeMatchOutcome({
    firstInnings: inn1Summary,
    secondInnings: chaseWinState,
    teamNames: { 'team-a': 'Mirpur Tigers', 'team-b': 'Dhanmondi Strikers' },
  });
  assert.equal(winOutcome.status, 'COMPLETED');
  assert.equal(winOutcome.winnerTeamId, 'team-b');
  assert.equal(winOutcome.resultSummary, 'Dhanmondi Strikers won by 9 wickets');

  // Case B: Defending team wins by 2 runs
  const defendWinState = replayScoringHistory(
    {
      ...baseConfig,
      oversPerInnings: 1,
      inningsNumber: 2,
      battingTeamId: 'team-b',
      bowlingTeamId: 'team-a',
      targetRuns: 11,
    },
    [
      ball('d1', { runsBat: 4 }),
      ball('d2', { runsBat: 4 }),
      ball('d3', { runsBat: 0 }),
      ball('d4', { runsBat: 0 }),
      ball('d5', { runsBat: 0 }),
      ball('d6', { runsBat: 0 }),
    ]
  );
  const defendOutcome = computeMatchOutcome({
    firstInnings: inn1Summary,
    secondInnings: defendWinState,
    teamNames: { 'team-a': 'Mirpur Tigers', 'team-b': 'Dhanmondi Strikers' },
  });
  assert.equal(defendOutcome.status, 'COMPLETED');
  assert.equal(defendOutcome.winnerTeamId, 'team-a');
  assert.equal(defendOutcome.resultSummary, 'Mirpur Tigers won by 2 runs');

  // Case C: Tied match triggers Super Over (1 over, 2 wickets max)
  const tiedState = replayScoringHistory(
    {
      ...baseConfig,
      oversPerInnings: 1,
      inningsNumber: 2,
      battingTeamId: 'team-b',
      bowlingTeamId: 'team-a',
      targetRuns: 11,
    },
    [
      ball('t1', { runsBat: 6 }),
      ball('t2', { runsBat: 4 }),
      ball('t3', { runsBat: 0 }),
      ball('t4', { runsBat: 0 }),
      ball('t5', { runsBat: 0 }),
      ball('t6', { runsBat: 0 }),
    ]
  );
  const tieOutcome = computeMatchOutcome({
    firstInnings: inn1Summary,
    secondInnings: tiedState,
    teamNames: { 'team-a': 'Mirpur Tigers', 'team-b': 'Dhanmondi Strikers' },
  });
  assert.equal(tieOutcome.status, 'TIED_SUPER_OVER_REQUIRED');
  assert.equal(tieOutcome.tie, true);

  // Play Super Over: max 2 wickets ends innings early
  const so1Config = createSuperOverConfig({
    matchId: 'm-test-1',
    inningsNumber: 1,
    battingTeamId: 'team-b',
    bowlingTeamId: 'team-a',
    initialStriker: { id: 'p1', name: 'Striker 1' },
    initialNonStriker: { id: 'p2', name: 'Striker 2' },
    initialBowler: { id: 'b1', name: 'Bowler 1' },
  });
  const so1State = replayScoringHistory(so1Config, [
    ball('so1', { runsBat: 6 }),
    ball('so2', { isWicket: true, dismissalType: 'Bowled', nextBatterId: 'p3', nextBatterName: 'B3' }),
    ball('so3', { isWicket: true, dismissalType: 'Caught' }),
  ]);
  assert.equal(so1State.isSuperOver, true);
  assert.equal(so1State.maxWickets, 2);
  assert.equal(so1State.inningsCompleted, true);
  assert.equal(so1State.runs, 6);

  const so2Config = createSuperOverConfig({
    matchId: 'm-test-1',
    inningsNumber: 2,
    battingTeamId: 'team-a',
    bowlingTeamId: 'team-b',
    targetRuns: 7,
    initialStriker: { id: 'a1', name: 'A1' },
    initialNonStriker: { id: 'a2', name: 'A2' },
    initialBowler: { id: 'b2', name: 'B2' },
  });
  const so2State = replayScoringHistory(so2Config, [
    ball('so2_1', { runsBat: 4 }),
    ball('so2_2', { runsBat: 4 }),
  ]);
  const soOutcome = computeMatchOutcome({
    firstInnings: {
      inningsNumber: 1,
      battingTeamId: 'team-b',
      bowlingTeamId: 'team-a',
      runs: so1State.runs,
      wickets: so1State.wickets,
      legalBalls: so1State.legalBalls,
      oversDisplay: so1State.oversDisplay,
      isSuperOver: true,
    },
    secondInnings: so2State,
    teamNames: { 'team-a': 'Mirpur Tigers', 'team-b': 'Dhanmondi Strikers' },
  });
  assert.equal(soOutcome.status, 'COMPLETED');
  assert.equal(soOutcome.winnerTeamId, 'team-a');
  assert.equal(soOutcome.resultSummary, 'Mirpur Tigers won by 2 wickets (Super Over)');
});

test('UNDO, EDIT_LAST_BALL, and duplicate eventId idempotency produce collision-free immutable deliveryIds and preserve auditHistory', () => {
  const cmds: ScoringCommand[] = [
    ball('evt-a', { runsBat: 6 }),
    ball('evt-a', { runsBat: 6 }), // duplicate ignored
    ball('evt-b', { runsBat: 1 }),
    {
      eventId: 'evt-edit',
      type: 'EDIT_LAST_BALL',
      patch: { runsBat: 4 },
      auditNote: 'Umpire signaled boundary four',
      clientTimestamp: '2026-12-10T10:00:15Z',
    },
  ];

  const edited = replayScoringHistory(baseConfig, cmds);
  assert.equal(edited.runs, 10); // 6 + 4
  assert.equal(edited.legalBalls, 2);
  assert.equal(edited.deliveries[0].deliveryId, 'del-evt-a');
  assert.equal(edited.deliveries[1].deliveryId, 'del-evt-b-r2'); // unique revision ID never collides!
  assert.equal(edited.auditHistory.length, 3); // evt-a, evt-b, evt-edit
  assert.equal(edited.auditHistory[2].action, 'EDIT_LAST_BALL');
  assert.equal(edited.auditHistory[2].supersededDeliveryId, 'del-evt-b');

  const afterUndoAndReplacement = replayScoringHistory(baseConfig, [
    ...cmds,
    {
      eventId: 'evt-undo',
      type: 'UNDO',
      auditNote: 'Scorer misclick',
      clientTimestamp: '2026-12-10T10:00:20Z',
    },
    ball('evt-c', { runsBat: 2 }),
  ]);

  assert.equal(afterUndoAndReplacement.runs, 8); // 6 + 2
  assert.equal(afterUndoAndReplacement.legalBalls, 2);
  assert.equal(afterUndoAndReplacement.deliveries[1].deliveryId, 'del-evt-c'); // distinct from del-evt-b
  assert.equal(afterUndoAndReplacement.auditHistory.length, 5);
  assert.equal(afterUndoAndReplacement.auditHistory[3].action, 'UNDO');
  assert.equal(afterUndoAndReplacement.auditHistory[3].affectedEventId, 'evt-b');
});

test('currentOverBalls resets cleanly on over completion and new bowler, preserves lastCompletedOver snapshot, and emits NEW_BOWLER/NEW_BATTER', () => {
  const duringOver = replayScoringHistory(baseConfig, [
    ball('o1-1', { runsBat: 4 }),
    ball('o1-2', { extraType: 'WIDE', extraRuns: 0 }),
    ball('o1-3', { runsBat: 1 }),
  ]);
  assert.deepEqual(duringOver.currentOverBalls, ['4', 'Wd', '1']);
  assert.equal(duringOver.lastCompletedOverBalls, undefined);

  const overComplete = replayScoringHistory(baseConfig, [
    ball('o1-1', { runsBat: 4 }),
    ball('o1-2', { extraType: 'WIDE', extraRuns: 0 }),
    ball('o1-3', { runsBat: 1 }),
    ball('o1-4', { runsBat: 0 }),
    ball('o1-5', { runsBat: 6 }),
    ball('o1-6', { runsBat: 2 }),
    ball('o1-7', { isWicket: true, dismissalType: 'Bowled', nextBatterId: 'p3', nextBatterName: 'Mahmudul' }),
  ]);
  assert.deepEqual(overComplete.currentOverBalls, []);
  assert.deepEqual(overComplete.lastCompletedOverBalls, ['4', 'Wd', '1', '0', '6', '2', 'W']);
  assert.equal(overComplete.lastCompletedOverBowler, 'Shakil Mia');
  assert.equal(overComplete.lastCompletedOverRuns, 14);
  assert.equal(overComplete.lastCompletedOverWickets, 1);
  assert.equal(overComplete.needsNewBowler, true);

  const afterNewBowler = replayScoringHistory(baseConfig, [
    ball('o1-1', { runsBat: 4 }),
    ball('o1-2', { extraType: 'WIDE', extraRuns: 0 }),
    ball('o1-3', { runsBat: 1 }),
    ball('o1-4', { runsBat: 0 }),
    ball('o1-5', { runsBat: 6 }),
    ball('o1-6', { runsBat: 2 }),
    ball('o1-7', { isWicket: true, dismissalType: 'Bowled', nextBatterId: 'p3', nextBatterName: 'Mahmudul' }),
    {
      eventId: 'chg-b2-fresh',
      type: 'CHANGE_BOWLER',
      bowlerId: 'b2',
      bowlerName: 'Taskin Hasan',
      clientTimestamp: '2026-12-10T10:02:00Z',
    },
  ]);
  assert.deepEqual(afterNewBowler.currentOverBalls, []);
  assert.equal(afterNewBowler.lastAnimation?.type, 'NEW_BOWLER');

  const afterNewBatter = replayScoringHistory(baseConfig, [
    ball('o1-1', { runsBat: 0 }),
    {
      eventId: 'chg-bat-fresh',
      type: 'CHANGE_STRIKER',
      batterId: 'p9',
      batterName: 'Litton Das',
      clientTimestamp: '2026-12-10T10:02:10Z',
    },
  ]);
  assert.equal(afterNewBatter.lastAnimation?.type, 'NEW_BATTER');

  const afterManualEndOver = replayScoringHistory(baseConfig, [
    ball('m-1', { runsBat: 2 }),
    ball('m-2', { isWicket: true, dismissalType: 'Caught', nextBatterId: 'p4', nextBatterName: 'Mushfiq' }),
    { eventId: 'end-ov-1', type: 'END_OVER', clientTimestamp: '2026-12-10T10:02:20Z' },
  ]);
  assert.deepEqual(afterManualEndOver.currentOverBalls, []);
  assert.deepEqual(afterManualEndOver.lastCompletedOverBalls, ['2', 'W']);
  assert.equal(afterManualEndOver.lastCompletedOverBowler, 'Shakil Mia');
  assert.equal(afterManualEndOver.lastCompletedOverRuns, 2);
  assert.equal(afterManualEndOver.lastCompletedOverWickets, 1);
  assert.equal(afterManualEndOver.lastAnimation?.type, 'OVER_COMPLETE');
});

test('emits NO_BALL animation for no-ball deliveries while prioritizing FOUR/SIX celebrations off the bat', () => {
  const nbDot = replayScoringHistory(baseConfig, [
    ball('nb-dot', { extraType: 'NO_BALL', extraRuns: 0, runsBat: 0 }),
  ]);
  assert.equal(nbDot.lastAnimation?.type, 'NO_BALL');

  const nbSix = replayScoringHistory(baseConfig, [
    ball('nb-six', { extraType: 'NO_BALL', extraRuns: 0, runsBat: 6 }),
  ]);
  assert.equal(nbSix.lastAnimation?.type, 'SIX');
});

