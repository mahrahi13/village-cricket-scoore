import { Match } from '../types/vcl';
import { EngineState, getTotalExtras } from './cricketEngine';
import { DeliveryDoc, InningsDoc, LiveScoreStateDoc } from './firestoreService';

export interface PublicBatterRow {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: string;
  isOut: boolean;
  dismissalText?: string;
  onStrike?: boolean;
}

export interface PublicBowlerRow {
  name: string;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: string;
  wides: number;
  noBalls: number;
}

export interface PublicExtrasBreakdown {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalty: number;
  total: number;
}

export interface PublicFallOfWicket {
  wicketNumber: number;
  score: number;
  overs: string;
  batterName: string;
  dismissalType: string;
}

export interface PublicPartnershipRow {
  wicketNumber: number;
  runs: number;
  balls: number;
  batter1Name: string;
  batter2Name: string;
  isUnbeaten: boolean;
}

export interface PublicInningsScorecard {
  inningsNumber: 1 | 2;
  battingTeamId?: string;
  bowlingTeamId?: string;
  runs: number;
  wickets: number;
  oversDisplay: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  batters: PublicBatterRow[];
  bowlers: PublicBowlerRow[];
  extras: PublicExtrasBreakdown;
  fallOfWickets: PublicFallOfWicket[];
  partnerships: PublicPartnershipRow[];
  partnership: {
    runs: number;
    balls: number;
    batter1Name?: string;
    batter2Name?: string;
  };
}

function formatOvers(legalBalls: number): string {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
}

function computeDeliveryRuns(d: DeliveryDoc): number {
  if (d.extraType === 'DEAD_BALL') return 0;
  if (d.extraType === 'WIDE') return 1 + d.extraRuns;
  if (d.extraType === 'NO_BALL') return 1 + d.runsBat + d.extraRuns;
  if (d.extraType === 'BYE' || d.extraType === 'LEG_BYE' || d.extraType === 'PENALTY') {
    return d.extraRuns;
  }
  return d.runsBat;
}

function isBowlerWicket(dismissalType?: string): boolean {
  if (!dismissalType) return true;
  return (
    dismissalType !== 'Run Out' &&
    dismissalType !== 'Retired Out' &&
    dismissalType !== 'Retired Hurt' &&
    dismissalType !== 'Timed Out' &&
    dismissalType !== 'Obstructing the Field'
  );
}

function buildFromLocalEngine(engine: EngineState, scoreState: LiveScoreStateDoc): PublicInningsScorecard {
  const batters: PublicBatterRow[] = Object.values(engine.batters).map((b) => ({
    name: b.name,
    runs: b.runs,
    balls: b.balls,
    fours: b.fours,
    sixes: b.sixes,
    strikeRate: b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0',
    isOut: b.isOut,
    dismissalText: b.dismissalText,
    onStrike: b.playerId === engine.strikerId && !b.isOut,
  }));

  const bowlers: PublicBowlerRow[] = Object.values(engine.bowlers).map((bw) => ({
    name: bw.name,
    overs: formatOvers(bw.legalBalls),
    maidens: bw.maidens,
    runsConceded: bw.runsConceded,
    wickets: bw.wickets,
    economy: bw.legalBalls > 0 ? ((bw.runsConceded * 6) / bw.legalBalls).toFixed(2) : '0.00',
    wides: bw.wides,
    noBalls: bw.noBalls,
  }));

  return {
    inningsNumber: engine.inningsNumber,
    battingTeamId: engine.battingTeamId,
    bowlingTeamId: engine.bowlingTeamId,
    runs: engine.runs,
    wickets: engine.wickets,
    oversDisplay: engine.oversDisplay,
    status: engine.inningsCompleted ? 'COMPLETED' : 'IN_PROGRESS',
    batters,
    bowlers,
    extras: {
      wides: engine.extras.wides,
      noBalls: engine.extras.noBalls,
      byes: engine.extras.byes,
      legByes: engine.extras.legByes,
      penalty: engine.extras.penalty,
      total: getTotalExtras(engine.extras),
    },
    fallOfWickets: engine.fallOfWickets.map((f) => ({
      wicketNumber: f.wicketNumber,
      score: f.score,
      overs: f.overs,
      batterName: f.batterName,
      dismissalType: f.dismissalType,
    })),
    partnerships: buildPartnershipsFromEngine(engine, scoreState),
    partnership: {
      runs: engine.partnershipRuns,
      balls: engine.partnershipBalls,
      batter1Name: scoreState.strikerName ?? engine.batters[engine.strikerId]?.name,
      batter2Name: scoreState.nonStrikerName ?? engine.batters[engine.nonStrikerId]?.name,
    },
  };
}

function buildPartnershipsFromEngine(
  engine: EngineState,
  scoreState: LiveScoreStateDoc
): PublicPartnershipRow[] {
  const result: PublicPartnershipRow[] = [];
  let standRuns = 0;
  let standBalls = 0;
  let b1 = '';
  let b2 = '';
  let wicketIndex = 1;

  for (const d of engine.deliveries) {
    if (!b1) b1 = d.strikerName;
    if (!b2 && d.nonStrikerName !== b1) b2 = d.nonStrikerName;
    const runs = computeDeliveryRuns({
      deliveryId: d.deliveryId,
      eventId: d.eventId,
      inningsNumber: d.inningsNumber,
      overNumber: d.overNumber,
      ballInOver: d.ballInOver,
      strikerName: d.strikerName,
      nonStrikerName: d.nonStrikerName,
      bowlerName: d.bowlerName,
      runsBat: d.runsBat,
      extraType: d.extraType,
      extraRuns: d.extraRuns,
      isLegalDelivery: d.isLegalDelivery,
      isWicket: d.isWicket,
      dismissalType: d.dismissalType,
      label: d.label,
    });
    standRuns += runs;
    if (d.isLegalDelivery) standBalls += 1;

    if (d.isWicket) {
      result.push({
        wicketNumber: wicketIndex,
        runs: standRuns,
        balls: standBalls,
        batter1Name: b1 || d.strikerName,
        batter2Name: b2 || d.nonStrikerName,
        isUnbeaten: false,
      });
      wicketIndex += 1;
      standRuns = 0;
      standBalls = 0;
      b1 = d.nonStrikerName;
      b2 = '';
    }
  }

  const currentB1 = scoreState.strikerName ?? engine.batters[engine.strikerId]?.name ?? b1;
  const currentB2 = scoreState.nonStrikerName ?? engine.batters[engine.nonStrikerId]?.name ?? b2;
  if (engine.partnershipRuns > 0 || engine.partnershipBalls > 0 || (currentB1 && currentB2)) {
    result.push({
      wicketNumber: wicketIndex,
      runs: engine.partnershipRuns,
      balls: engine.partnershipBalls,
      batter1Name: currentB1 || 'Batter 1',
      batter2Name: currentB2 || 'Batter 2',
      isUnbeaten: !engine.inningsCompleted,
    });
  }
  return result;
}

function reconstructInningsFromDeliveries(
  inningsNumber: 1 | 2,
  chronologicalDeliveries: DeliveryDoc[],
  inningsMeta: InningsDoc | undefined,
  scoreState: LiveScoreStateDoc,
  match: Match
): PublicInningsScorecard {
  const battersMap = new Map<
    string,
    {
      name: string;
      runs: number;
      balls: number;
      fours: number;
      sixes: number;
      isOut: boolean;
      dismissalText?: string;
    }
  >();

  const bowlersMap = new Map<
    string,
    {
      name: string;
      legalBalls: number;
      maidens: number;
      runsConceded: number;
      wickets: number;
      wides: number;
      noBalls: number;
      overTrack: Map<number, { runs: number; legalBalls: number }>;
    }
  >();

  const ensureBatter = (name: string) => {
    const existing = battersMap.get(name);
    if (existing) return existing;
    const created = {
      name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissalText: undefined as string | undefined,
    };
    battersMap.set(name, created);
    return created;
  };

  const ensureBowler = (name: string) => {
    const existing = bowlersMap.get(name);
    if (existing) return existing;
    const created = {
      name,
      legalBalls: 0,
      maidens: 0,
      runsConceded: 0,
      wickets: 0,
      wides: 0,
      noBalls: 0,
      overTrack: new Map<number, { runs: number; legalBalls: number }>(),
    };
    bowlersMap.set(name, created);
    return created;
  };

  let totalRuns = 0;
  let totalWickets = 0;
  let totalLegalBalls = 0;
  let partnershipRuns = 0;
  let partnershipBalls = 0;
  let standBatter1 = '';
  let standBatter2 = '';
  const extras: PublicExtrasBreakdown = {
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    penalty: 0,
    total: 0,
  };
  const fallOfWickets: PublicFallOfWicket[] = [];
  const partnerships: PublicPartnershipRow[] = [];

  for (const d of chronologicalDeliveries) {
    if (!standBatter1) standBatter1 = d.strikerName;
    if (!standBatter2 && d.nonStrikerName !== standBatter1) standBatter2 = d.nonStrikerName;
    const striker = ensureBatter(d.strikerName);
    ensureBatter(d.nonStrikerName);
    const bowler = ensureBowler(d.bowlerName);

    const ballRuns = computeDeliveryRuns(d);
    totalRuns += ballRuns;
    if (d.isLegalDelivery) totalLegalBalls += 1;

    if (d.extraType === 'NONE' || d.extraType === 'NO_BALL') {
      striker.runs += d.runsBat;
      if (d.runsBat === 4) striker.fours += 1;
      if (d.runsBat === 6) striker.sixes += 1;
    }
    if (
      d.extraType !== 'WIDE' &&
      d.extraType !== 'PENALTY' &&
      d.extraType !== 'DEAD_BALL'
    ) {
      striker.balls += 1;
    }

    if (d.extraType === 'WIDE') {
      extras.wides += 1 + d.extraRuns;
      bowler.wides += 1;
      bowler.runsConceded += 1 + d.extraRuns;
    } else if (d.extraType === 'NO_BALL') {
      extras.noBalls += 1 + d.extraRuns;
      bowler.noBalls += 1;
      bowler.runsConceded += 1 + d.runsBat + d.extraRuns;
    } else if (d.extraType === 'BYE') {
      extras.byes += d.extraRuns;
    } else if (d.extraType === 'LEG_BYE') {
      extras.legByes += d.extraRuns;
    } else if (d.extraType === 'PENALTY') {
      extras.penalty += d.extraRuns;
    } else if (d.extraType === 'NONE') {
      bowler.runsConceded += d.runsBat;
    }

    if (d.isLegalDelivery) {
      bowler.legalBalls += 1;
    }

    if (d.extraType !== 'PENALTY' && d.extraType !== 'DEAD_BALL') {
      const ov = bowler.overTrack.get(d.overNumber) ?? { runs: 0, legalBalls: 0 };
      if (d.extraType === 'WIDE') ov.runs += 1 + d.extraRuns;
      else if (d.extraType === 'NO_BALL') ov.runs += 1 + d.runsBat + d.extraRuns;
      else if (d.extraType === 'NONE') ov.runs += d.runsBat;
      if (d.isLegalDelivery) ov.legalBalls += 1;
      bowler.overTrack.set(d.overNumber, ov);
    }

    partnershipRuns += ballRuns;
    if (d.isLegalDelivery) partnershipBalls += 1;

    if (d.isWicket) {
      totalWickets += 1;
      const dismissalType = d.dismissalType ?? 'Caught';
      if (isBowlerWicket(dismissalType)) {
        bowler.wickets += 1;
      }
      striker.isOut = true;
      striker.dismissalText =
        dismissalType === 'Bowled'
          ? `b ${d.bowlerName}`
          : dismissalType === 'LBW'
            ? `lbw b ${d.bowlerName}`
            : dismissalType === 'Caught'
              ? `c field b ${d.bowlerName}`
              : dismissalType === 'Stumped'
                ? `st wk b ${d.bowlerName}`
                : `${dismissalType} (${d.bowlerName})`;

      fallOfWickets.push({
        wicketNumber: totalWickets,
        score: totalRuns,
        overs: formatOvers(totalLegalBalls),
        batterName: d.strikerName,
        dismissalType,
      });

      partnerships.push({
        wicketNumber: totalWickets,
        runs: partnershipRuns,
        balls: partnershipBalls,
        batter1Name: standBatter1 || d.strikerName,
        batter2Name: standBatter2 || d.nonStrikerName,
        isUnbeaten: false,
      });

      partnershipRuns = 0;
      partnershipBalls = 0;
      standBatter1 = d.nonStrikerName;
      standBatter2 = '';
    }
  }

  extras.total = extras.wides + extras.noBalls + extras.byes + extras.legByes + extras.penalty;

  for (const bw of bowlersMap.values()) {
    let maidens = 0;
    for (const ov of bw.overTrack.values()) {
      if (ov.legalBalls === 6 && ov.runs === 0) maidens += 1;
    }
    bw.maidens = maidens;
  }

  const isCurrentInnings = scoreState.inningsNumber === inningsNumber;

  const batters: PublicBatterRow[] = Array.from(battersMap.values()).map((b) => ({
    name: b.name,
    runs: b.runs,
    balls: b.balls,
    fours: b.fours,
    sixes: b.sixes,
    strikeRate: b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '0.0',
    isOut: b.isOut,
    dismissalText: b.dismissalText,
    onStrike: isCurrentInnings && !b.isOut && scoreState.strikerName === b.name,
  }));

  const bowlers: PublicBowlerRow[] = Array.from(bowlersMap.values()).map((bw) => ({
    name: bw.name,
    overs: formatOvers(bw.legalBalls),
    maidens: bw.maidens,
    runsConceded: bw.runsConceded,
    wickets: bw.wickets,
    economy: bw.legalBalls > 0 ? ((bw.runsConceded * 6) / bw.legalBalls).toFixed(2) : '0.00',
    wides: bw.wides,
    noBalls: bw.noBalls,
  }));

  const firstTeam = match.battingFirstTeamId ?? match.teamAId;
  const secondTeam = firstTeam === match.teamAId ? match.teamBId : match.teamAId;

  const finalStandRuns =
    isCurrentInnings && scoreState.partnershipRuns !== undefined
      ? scoreState.partnershipRuns
      : partnershipRuns;
  const finalStandBalls =
    isCurrentInnings && scoreState.partnershipBalls !== undefined
      ? scoreState.partnershipBalls
      : partnershipBalls;
  const currentB1 = (isCurrentInnings ? scoreState.strikerName : undefined) ?? standBatter1;
  const currentB2 = (isCurrentInnings ? scoreState.nonStrikerName : undefined) ?? standBatter2;

  if (finalStandRuns > 0 || finalStandBalls > 0 || (currentB1 && currentB2)) {
    partnerships.push({
      wicketNumber: totalWickets + 1,
      runs: finalStandRuns,
      balls: finalStandBalls,
      batter1Name: currentB1 || 'Batter 1',
      batter2Name: currentB2 || 'Batter 2',
      isUnbeaten: isCurrentInnings && scoreState.status !== 'COMPLETED',
    });
  }

  return {
    inningsNumber,
    battingTeamId:
      inningsMeta?.battingTeamId ??
      (isCurrentInnings ? scoreState.battingTeamId : inningsNumber === 1 ? firstTeam : secondTeam),
    bowlingTeamId:
      inningsMeta?.bowlingTeamId ?? (inningsNumber === 1 ? secondTeam : firstTeam),
    runs: inningsMeta?.runs ?? (isCurrentInnings ? scoreState.runs : totalRuns),
    wickets: inningsMeta?.wickets ?? (isCurrentInnings ? scoreState.wickets : totalWickets),
    oversDisplay:
      inningsMeta?.oversDisplay ??
      (isCurrentInnings ? scoreState.oversDisplay : formatOvers(totalLegalBalls)),
    status:
      inningsMeta?.status ??
      (isCurrentInnings && scoreState.status !== 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED'),
    batters,
    bowlers,
    extras,
    fallOfWickets,
    partnerships,
    partnership: {
      runs: finalStandRuns,
      balls: finalStandBalls,
      batter1Name: currentB1,
      batter2Name: currentB2,
    },
  };
}

export function buildPublicScorecards(params: {
  match: Match;
  scoreState: LiveScoreStateDoc;
  deliveries: DeliveryDoc[];
  inningsDocs: InningsDoc[];
  localEngine?: EngineState;
}): PublicInningsScorecard[] {
  const { match, scoreState, deliveries, inningsDocs, localEngine } = params;

  // Order deliveries chronologically (subscribeMatchDeliveries comes desc)
  const chronological = [...deliveries].reverse();
  const inn1Deliveries = chronological.filter((d) => d.inningsNumber === 1);
  const inn2Deliveries = chronological.filter((d) => d.inningsNumber === 2);

  const inn1Meta = inningsDocs.find((i) => i.inningsNumber === 1);
  const inn2Meta = inningsDocs.find((i) => i.inningsNumber === 2);

  const cards: PublicInningsScorecard[] = [];

  if (localEngine && localEngine.inningsNumber === 1) {
    cards.push(buildFromLocalEngine(localEngine, scoreState));
  } else if (inn1Deliveries.length > 0 || inn1Meta || scoreState.inningsNumber === 1) {
    if (inn1Deliveries.length > 0) {
      cards.push(reconstructInningsFromDeliveries(1, inn1Deliveries, inn1Meta, scoreState, match));
    } else if (inn1Meta || scoreState.inningsNumber === 1) {
      cards.push(buildFallbackScorecard(1, inn1Meta, scoreState, match));
    }
  }

  if (localEngine && localEngine.inningsNumber === 2) {
    cards.push(buildFromLocalEngine(localEngine, scoreState));
  } else if (inn2Deliveries.length > 0 || inn2Meta || scoreState.inningsNumber === 2) {
    if (inn2Deliveries.length > 0) {
      cards.push(reconstructInningsFromDeliveries(2, inn2Deliveries, inn2Meta, scoreState, match));
    } else if (inn2Meta || scoreState.inningsNumber === 2) {
      cards.push(buildFallbackScorecard(2, inn2Meta, scoreState, match));
    }
  }

  return cards;
}

function buildFallbackScorecard(
  inningsNumber: 1 | 2,
  inningsMeta: InningsDoc | undefined,
  scoreState: LiveScoreStateDoc,
  match: Match
): PublicInningsScorecard {
  const isCurrent = scoreState.inningsNumber === inningsNumber;
  const batters: PublicBatterRow[] = [];

  if (isCurrent && scoreState.strikerName) {
    const r = scoreState.strikerRuns ?? 0;
    const b = scoreState.strikerBalls ?? 0;
    batters.push({
      name: scoreState.strikerName,
      runs: r,
      balls: b,
      fours: scoreState.strikerFours ?? 0,
      sixes: scoreState.strikerSixes ?? 0,
      strikeRate: b > 0 ? ((r / b) * 100).toFixed(1) : '0.0',
      isOut: false,
      onStrike: true,
    });
  }
  if (isCurrent && scoreState.nonStrikerName) {
    const r = scoreState.nonStrikerRuns ?? 0;
    const b = scoreState.nonStrikerBalls ?? 0;
    batters.push({
      name: scoreState.nonStrikerName,
      runs: r,
      balls: b,
      fours: scoreState.nonStrikerFours ?? 0,
      sixes: scoreState.nonStrikerSixes ?? 0,
      strikeRate: b > 0 ? ((r / b) * 100).toFixed(1) : '0.0',
      isOut: false,
      onStrike: false,
    });
  }
  if (batters.length === 0 && isCurrent && match.batters) {
    for (const mb of match.batters) {
      batters.push({
        name: mb.name,
        runs: mb.runs,
        balls: mb.balls,
        fours: mb.fours,
        sixes: mb.sixes,
        strikeRate: mb.balls > 0 ? ((mb.runs / mb.balls) * 100).toFixed(1) : '0.0',
        isOut: false,
        onStrike: mb.onStrike,
      });
    }
  }

  const bowlers: PublicBowlerRow[] = [];
  if (isCurrent && scoreState.bowlerName) {
    const ov = scoreState.bowlerOvers ?? '0.0';
    const [w, p] = ov.split('.').map(Number);
    const legal = (w || 0) * 6 + (p || 0);
    const rc = scoreState.bowlerRuns ?? 0;
    bowlers.push({
      name: scoreState.bowlerName,
      overs: ov,
      maidens: scoreState.bowlerMaidens ?? 0,
      runsConceded: rc,
      wickets: scoreState.bowlerWickets ?? 0,
      economy: legal > 0 ? ((rc * 6) / legal).toFixed(2) : '0.00',
      wides: 0,
      noBalls: 0,
    });
  } else if (isCurrent && match.bowler) {
    bowlers.push({
      name: match.bowler.name,
      overs: match.bowler.overs,
      maidens: match.bowler.maidens,
      runsConceded: match.bowler.runsConceded,
      wickets: match.bowler.wickets,
      economy: match.bowler.economy.toFixed(2),
      wides: 0,
      noBalls: 0,
    });
  }

  const firstTeam = match.battingFirstTeamId ?? match.teamAId;
  const secondTeam = firstTeam === match.teamAId ? match.teamBId : match.teamAId;

  return {
    inningsNumber,
    battingTeamId:
      inningsMeta?.battingTeamId ??
      (isCurrent ? scoreState.battingTeamId : inningsNumber === 1 ? firstTeam : secondTeam),
    bowlingTeamId: inningsMeta?.bowlingTeamId ?? (inningsNumber === 1 ? secondTeam : firstTeam),
    runs: inningsMeta?.runs ?? (isCurrent ? scoreState.runs : 0),
    wickets: inningsMeta?.wickets ?? (isCurrent ? scoreState.wickets : 0),
    oversDisplay: inningsMeta?.oversDisplay ?? (isCurrent ? scoreState.oversDisplay : '0.0'),
    status:
      inningsMeta?.status ??
      (isCurrent && scoreState.status !== 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED'),
    batters,
    bowlers,
    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0, total: 0 },
    fallOfWickets: [],
    partnerships:
      isCurrent && batters.length >= 2
        ? [
            {
              wicketNumber: 1,
              runs: scoreState.partnershipRuns ?? 0,
              balls: scoreState.partnershipBalls ?? 0,
              batter1Name: batters[0].name,
              batter2Name: batters[1].name,
              isUnbeaten: scoreState.status !== 'COMPLETED',
            },
          ]
        : [],
    partnership: {
      runs: isCurrent ? (scoreState.partnershipRuns ?? 0) : 0,
      balls: isCurrent ? (scoreState.partnershipBalls ?? 0) : 0,
      batter1Name: isCurrent ? (scoreState.strikerName ?? batters[0]?.name) : undefined,
      batter2Name: isCurrent ? (scoreState.nonStrikerName ?? batters[1]?.name) : undefined,
    },
  };
}
