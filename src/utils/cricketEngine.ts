export type ExtraType =
  | 'NONE'
  | 'WIDE'
  | 'NO_BALL'
  | 'BYE'
  | 'LEG_BYE'
  | 'PENALTY'
  | 'DEAD_BALL';

export type DismissalType =
  | 'Bowled'
  | 'Caught'
  | 'LBW'
  | 'Run Out'
  | 'Stumped'
  | 'Hit Wicket'
  | 'Retired Out'
  | 'Retired Hurt'
  | 'Obstructing the Field'
  | 'Hit the Ball Twice'
  | 'Timed Out';

export const ALL_DISMISSAL_TYPES: DismissalType[] = [
  'Bowled',
  'Caught',
  'LBW',
  'Run Out',
  'Stumped',
  'Hit Wicket',
  'Retired Out',
  'Retired Hurt',
  'Obstructing the Field',
  'Hit the Ball Twice',
  'Timed Out',
];

export interface BallEventInput {
  eventId: string;
  type: 'BALL';
  runsBat: number; // 0..6
  extraType: ExtraType;
  extraRuns: number; // additional running runs on wide/nb/bye/legbye or penalty runs (default 5)
  isWicket: boolean;
  dismissalType?: DismissalType;
  dismissedBatterId?: string; // defaults to striker
  nextBatterId?: string;
  nextBatterName?: string;
  auditNote?: string;
  clientTimestamp: string;
}

export type ScoringCommand =
  | BallEventInput
  | {
      eventId: string;
      type: 'UNDO';
      auditNote?: string;
      clientTimestamp: string;
    }
  | {
      eventId: string;
      type: 'EDIT_LAST_BALL';
      patch: Partial<Omit<BallEventInput, 'eventId' | 'type' | 'clientTimestamp'>>;
      auditNote?: string;
      clientTimestamp: string;
    }
  | {
      eventId: string;
      type: 'CHANGE_STRIKER';
      batterId: string;
      batterName: string;
      auditNote?: string;
      clientTimestamp: string;
    }
  | {
      eventId: string;
      type: 'CHANGE_NON_STRIKER';
      batterId: string;
      batterName: string;
      auditNote?: string;
      clientTimestamp: string;
    }
  | {
      eventId: string;
      type: 'SWAP_STRIKE';
      clientTimestamp: string;
    }
  | {
      eventId: string;
      type: 'CHANGE_BOWLER';
      bowlerId: string;
      bowlerName: string;
      auditNote?: string;
      clientTimestamp: string;
    }
  | {
      eventId: string;
      type: 'END_OVER';
      clientTimestamp: string;
    }
  | {
      eventId: string;
      type: 'END_INNINGS';
      clientTimestamp: string;
    };

export interface BatterStats {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText?: string;
}

export interface BowlerStats {
  playerId: string;
  name: string;
  legalBalls: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
  currentOverRuns: number;
  currentOverLegalBalls: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overs: string;
  batterName: string;
  dismissalType: DismissalType;
}

export interface OverSummaryItem {
  overNumber: number;
  bowlerName: string;
  runs: number;
  wickets: number;
  balls: string[];
}

export interface DeliveryRecord {
  deliveryId: string;
  eventId: string;
  revision: number;
  inningsNumber: 1 | 2;
  overNumber: number;
  ballInOver: number;
  strikerId: string;
  strikerName: string;
  nonStrikerId: string;
  nonStrikerName: string;
  bowlerId: string;
  bowlerName: string;
  runsBat: number;
  extraType: ExtraType;
  extraRuns: number;
  totalRuns: number;
  isLegalDelivery: boolean;
  isWicket: boolean;
  dismissalType?: DismissalType;
  label: string;
}

export interface AuditEntry {
  auditId: string;
  eventId: string;
  action: ScoringCommand['type'];
  summary: string;
  timestamp: string;
  affectedEventId?: string;
  supersededDeliveryId?: string;
  note?: string;
}

export interface EngineMatchConfig {
  matchId: string;
  oversPerInnings: number;
  maxWickets?: number; // default 10 (or 2 in Super Over)
  inningsNumber: 1 | 2;
  isSuperOver?: boolean;
  superOverRound?: number;
  battingTeamId: string;
  bowlingTeamId: string;
  targetRuns?: number;
  initialStriker: { id: string; name: string };
  initialNonStriker: { id: string; name: string };
  initialBowler: { id: string; name: string };
}

export interface EngineState {
  matchId: string;
  oversPerInnings: number;
  maxWickets: number;
  inningsNumber: 1 | 2;
  isSuperOver: boolean;
  superOverRound: number;
  inningsCompleted: boolean;
  battingTeamId: string;
  bowlingTeamId: string;
  targetRuns?: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversDisplay: string;
  extras: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalty: number;
  };
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  batters: Record<string, BatterStats>;
  bowlers: Record<string, BowlerStats>;
  partnershipRuns: number;
  partnershipBalls: number;
  fallOfWickets: FallOfWicket[];
  overSummaries: OverSummaryItem[];
  deliveries: DeliveryRecord[];
  recentBalls: string[];
  currentOverBalls: string[];
  lastCompletedOverBalls?: string[];
  lastCompletedOverBowler?: string;
  lastCompletedOverRuns?: number;
  lastCompletedOverWickets?: number;
  auditHistory: AuditEntry[];
  currentRunRate: number;
  requiredRunRate?: number;
  needsNewBowler: boolean;
  lastAnimation?: {
    eventId: string;
    type:
      | 'FOUR'
      | 'SIX'
      | 'WICKET'
      | 'NO_BALL'
      | 'OVER_COMPLETE'
      | 'NEW_BOWLER'
      | 'NEW_BATTER'
      | 'INNINGS_BREAK'
      | 'MATCH_WON';
    label: string;
  };
  appliedEventIds: string[];
}

export interface InningsSummarySnapshot {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversDisplay: string;
  isSuperOver?: boolean;
  superOverRound?: number;
}

export interface MatchOutcome {
  status: 'IN_PROGRESS' | 'INNINGS_BREAK' | 'TIED_SUPER_OVER_REQUIRED' | 'COMPLETED';
  winnerTeamId?: string;
  tie: boolean;
  resultSummary: string;
  marginText?: string;
}

type InternalBallCommand = BallEventInput & { _revision?: number };
type InternalCommand = Exclude<ScoringCommand, BallEventInput> | InternalBallCommand;

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calculateRunRate(runs: number, legalBalls: number): number {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

export function calculateRequiredRunRate(
  targetRuns: number,
  currentRuns: number,
  legalBallsBowled: number,
  totalOvers: number
): number {
  const remainingBalls = totalOvers * 6 - legalBallsBowled;
  const runsNeeded = Math.max(0, targetRuns - currentRuns);
  if (runsNeeded === 0) return 0;
  if (remainingBalls <= 0) return Number((runsNeeded * 6).toFixed(2));
  return Number(((runsNeeded * 6) / remainingBalls).toFixed(2));
}

export function getTotalExtras(extras: EngineState['extras']): number {
  return extras.wides + extras.noBalls + extras.byes + extras.legByes + extras.penalty;
}

export function formatDeliveryLabel(ball: BallEventInput): string {
  if (ball.extraType === 'DEAD_BALL') return 'DB';
  if (ball.extraType === 'PENALTY') {
    const penRuns = Math.max(1, ball.extraRuns || 5);
    return `${penRuns}Pen`;
  }
  if (ball.isWicket) {
    if (ball.dismissalType === 'Retired Hurt') return 'RH';
    if (ball.dismissalType === 'Retired Out') return 'RO';
    if (ball.dismissalType === 'Timed Out') return 'TO';
    if (ball.extraType === 'WIDE') {
      const totalWd = 1 + Math.max(0, ball.extraRuns);
      return totalWd > 1 ? `${totalWd}Wd+W` : 'Wd+W';
    }
    if (ball.extraType === 'NO_BALL') {
      const bonus = Math.max(0, ball.runsBat) + Math.max(0, ball.extraRuns);
      return bonus > 0 ? `${bonus}+Nb+W` : 'Nb+W';
    }
    if (ball.extraType === 'BYE') {
      return ball.extraRuns > 0 ? `${ball.extraRuns}B+W` : 'B+W';
    }
    if (ball.extraType === 'LEG_BYE') {
      return ball.extraRuns > 0 ? `${ball.extraRuns}Lb+W` : 'Lb+W';
    }
    return ball.runsBat > 0 ? `${ball.runsBat}+W` : 'W';
  }
  switch (ball.extraType) {
    case 'WIDE': {
      const total = 1 + Math.max(0, ball.extraRuns);
      return total > 1 ? `${total}Wd` : 'Wd';
    }
    case 'NO_BALL': {
      const bonus = Math.max(0, ball.runsBat) + Math.max(0, ball.extraRuns);
      return bonus > 0 ? `${bonus}+Nb` : 'Nb';
    }
    case 'BYE':
      return `${Math.max(1, ball.extraRuns)}B`;
    case 'LEG_BYE':
      return `${Math.max(1, ball.extraRuns)}Lb`;
    default:
      return String(ball.runsBat);
  }
}

export function isBowlerCreditedWicket(
  dismissalType?: DismissalType,
  extraType: ExtraType = 'NONE'
): boolean {
  if (extraType === 'NO_BALL' || extraType === 'PENALTY' || extraType === 'DEAD_BALL') {
    return false;
  }
  if (!dismissalType) return true;
  return (
    dismissalType === 'Bowled' ||
    dismissalType === 'Caught' ||
    dismissalType === 'LBW' ||
    dismissalType === 'Stumped' ||
    dismissalType === 'Hit Wicket'
  );
}

function isNonBallDismissalType(dismissalType?: DismissalType): boolean {
  return (
    dismissalType === 'Retired Hurt' ||
    dismissalType === 'Retired Out' ||
    dismissalType === 'Timed Out'
  );
}

function buildDeliveryId(eventId: string, revision: number): string {
  const safeEvent = eventId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return revision > 1 ? `del-${safeEvent}-r${revision}` : `del-${safeEvent}`;
}

export function createInitialEngineState(config: EngineMatchConfig): EngineState {
  const maxWickets = config.maxWickets ?? (config.isSuperOver ? 2 : 10);
  const oversPerInnings = config.isSuperOver ? 1 : config.oversPerInnings;
  return {
    matchId: config.matchId,
    oversPerInnings,
    maxWickets,
    inningsNumber: config.inningsNumber,
    isSuperOver: Boolean(config.isSuperOver),
    superOverRound: config.superOverRound ?? (config.isSuperOver ? 1 : 0),
    inningsCompleted: false,
    battingTeamId: config.battingTeamId,
    bowlingTeamId: config.bowlingTeamId,
    targetRuns: config.targetRuns,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    oversDisplay: '0.0',
    extras: {
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      penalty: 0,
    },
    strikerId: config.initialStriker.id,
    nonStrikerId: config.initialNonStriker.id,
    bowlerId: config.initialBowler.id,
    batters: {
      [config.initialStriker.id]: {
        playerId: config.initialStriker.id,
        name: config.initialStriker.name,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
      },
      [config.initialNonStriker.id]: {
        playerId: config.initialNonStriker.id,
        name: config.initialNonStriker.name,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
      },
    },
    bowlers: {
      [config.initialBowler.id]: {
        playerId: config.initialBowler.id,
        name: config.initialBowler.name,
        legalBalls: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
        currentOverRuns: 0,
        currentOverLegalBalls: 0,
      },
    },
    partnershipRuns: 0,
    partnershipBalls: 0,
    fallOfWickets: [],
    overSummaries: [],
    deliveries: [],
    recentBalls: [],
    currentOverBalls: [],
    auditHistory: [],
    currentRunRate: 0,
    requiredRunRate:
      config.targetRuns !== undefined
        ? calculateRequiredRunRate(config.targetRuns, 0, 0, oversPerInnings)
        : undefined,
    needsNewBowler: false,
    appliedEventIds: [],
  };
}

function resetAllBowlersCurrentOver(bowlers: Record<string, BowlerStats>): void {
  for (const bowler of Object.values(bowlers)) {
    bowler.currentOverLegalBalls = 0;
    bowler.currentOverRuns = 0;
  }
}

function applySingleCommand(state: EngineState, cmd: InternalCommand): EngineState {
  // Idempotency guard: never re-apply the same eventId twice
  if (state.appliedEventIds.includes(cmd.eventId)) {
    return state;
  }

  const next: EngineState = structuredClone(state);
  next.appliedEventIds.push(cmd.eventId);
  next.lastAnimation = undefined;

  if (cmd.type === 'SWAP_STRIKE') {
    const temp = next.strikerId;
    next.strikerId = next.nonStrikerId;
    next.nonStrikerId = temp;
    return next;
  }

  if (cmd.type === 'CHANGE_STRIKER') {
    const cleanName = cmd.batterName.trim();
    const isNew = next.strikerId !== cmd.batterId;
    if (!next.batters[cmd.batterId]) {
      next.batters[cmd.batterId] = {
        playerId: cmd.batterId,
        name: cleanName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
      };
    } else if (cleanName) {
      next.batters[cmd.batterId].name = cleanName;
    }
    next.strikerId = cmd.batterId;
    if (isNew && cleanName) {
      next.lastAnimation = {
        eventId: cmd.eventId,
        type: 'NEW_BATTER',
        label: `New Batter: ${cleanName}`,
      };
    }
    return next;
  }

  if (cmd.type === 'CHANGE_NON_STRIKER') {
    const cleanName = cmd.batterName.trim();
    const isNew = next.nonStrikerId !== cmd.batterId;
    if (!next.batters[cmd.batterId]) {
      next.batters[cmd.batterId] = {
        playerId: cmd.batterId,
        name: cleanName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
      };
    } else if (cleanName) {
      next.batters[cmd.batterId].name = cleanName;
    }
    next.nonStrikerId = cmd.batterId;
    if (isNew && cleanName) {
      next.lastAnimation = {
        eventId: cmd.eventId,
        type: 'NEW_BATTER',
        label: `New Batter: ${cleanName}`,
      };
    }
    return next;
  }

  if (cmd.type === 'CHANGE_BOWLER') {
    const cleanName = cmd.bowlerName.trim();
    const isNew = next.bowlerId !== cmd.bowlerId;
    if (!next.bowlers[cmd.bowlerId]) {
      next.bowlers[cmd.bowlerId] = {
        playerId: cmd.bowlerId,
        name: cleanName,
        legalBalls: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
        currentOverRuns: 0,
        currentOverLegalBalls: 0,
      };
    } else if (cleanName) {
      next.bowlers[cmd.bowlerId].name = cleanName;
    }
    next.bowlerId = cmd.bowlerId;
    next.needsNewBowler = false;
    if (next.legalBalls % 6 === 0) {
      next.currentOverBalls = [];
    }
    if (isNew && cleanName) {
      next.lastAnimation = {
        eventId: cmd.eventId,
        type: 'NEW_BOWLER',
        label: `New Bowler: ${cleanName}`,
      };
    }
    return next;
  }

  if (cmd.type === 'END_OVER') {
    const curBowler = next.bowlers[next.bowlerId];
    const currentOverNumber = Math.floor(next.legalBalls / 6) + 1;
    const summary =
      next.overSummaries.find((o) => o.overNumber === currentOverNumber) ??
      next.overSummaries[next.overSummaries.length - 1];
    if (next.currentOverBalls.length > 0) {
      next.lastCompletedOverBalls = [...next.currentOverBalls];
      next.lastCompletedOverBowler = curBowler?.name ?? summary?.bowlerName;
      next.lastCompletedOverRuns = summary?.runs ?? curBowler?.currentOverRuns ?? 0;
      next.lastCompletedOverWickets = summary?.wickets ?? 0;
    }
    next.currentOverBalls = [];
    resetAllBowlersCurrentOver(next.bowlers);
    const temp = next.strikerId;
    next.strikerId = next.nonStrikerId;
    next.nonStrikerId = temp;
    next.needsNewBowler = true;
    next.lastAnimation = {
      eventId: cmd.eventId,
      type: 'OVER_COMPLETE',
      label: `End of Over ${Math.floor(next.legalBalls / 6)}`,
    };
    return next;
  }

  if (cmd.type === 'END_INNINGS') {
    next.inningsCompleted = true;
    next.lastAnimation = {
      eventId: cmd.eventId,
      type: 'INNINGS_BREAK',
      label: `Innings ${next.inningsNumber} Complete: ${next.runs}/${next.wickets}`,
    };
    return next;
  }

  if (cmd.type !== 'BALL' || next.inningsCompleted) {
    return next;
  }

  const striker = next.batters[next.strikerId];
  const nonStriker = next.batters[next.nonStrikerId];
  const bowler = next.bowlers[next.bowlerId];
  if (!striker || !nonStriker || !bowler) {
    return next;
  }

  const revision = cmd._revision ?? 1;
  const deliveryId = buildDeliveryId(cmd.eventId, revision);
  const label = formatDeliveryLabel(cmd);

  // DEAD_BALL: recorded in deliveries ledger with zero score/ball/strike impact
  if (cmd.extraType === 'DEAD_BALL') {
    next.deliveries.push({
      deliveryId,
      eventId: cmd.eventId,
      revision,
      inningsNumber: next.inningsNumber,
      overNumber: Math.floor(next.legalBalls / 6),
      ballInOver: next.legalBalls % 6,
      strikerId: striker.playerId,
      strikerName: striker.name,
      nonStrikerId: nonStriker.playerId,
      nonStrikerName: nonStriker.name,
      bowlerId: bowler.playerId,
      bowlerName: bowler.name,
      runsBat: 0,
      extraType: 'DEAD_BALL',
      extraRuns: 0,
      totalRuns: 0,
      isLegalDelivery: false,
      isWicket: false,
      label,
    });
    return next;
  }

  // PENALTY RUNS: team + extras.penalty only, non-legal, zero batter/bowler credit
  if (cmd.extraType === 'PENALTY') {
    const penaltyRuns = Math.max(1, Math.min(10, cmd.extraRuns || 5));
    const currentOverNumber = Math.floor(next.legalBalls / 6);
    next.runs += penaltyRuns;
    next.extras.penalty += penaltyRuns;
    next.partnershipRuns += penaltyRuns;

    let overSummary = next.overSummaries.find((o) => o.overNumber === currentOverNumber + 1);
    if (!overSummary) {
      overSummary = {
        overNumber: currentOverNumber + 1,
        bowlerName: bowler.name,
        runs: 0,
        wickets: 0,
        balls: [],
      };
      next.overSummaries.push(overSummary);
    }
    overSummary.runs += penaltyRuns;
    overSummary.balls.push(label);

    next.deliveries.push({
      deliveryId,
      eventId: cmd.eventId,
      revision,
      inningsNumber: next.inningsNumber,
      overNumber: currentOverNumber,
      ballInOver: next.legalBalls % 6,
      strikerId: striker.playerId,
      strikerName: striker.name,
      nonStrikerId: nonStriker.playerId,
      nonStrikerName: nonStriker.name,
      bowlerId: bowler.playerId,
      bowlerName: bowler.name,
      runsBat: 0,
      extraType: 'PENALTY',
      extraRuns: penaltyRuns,
      totalRuns: penaltyRuns,
      isLegalDelivery: false,
      isWicket: false,
      label,
    });
    next.recentBalls = [...next.recentBalls, label].slice(-12);
    next.currentOverBalls = [...next.currentOverBalls, label].slice(-16);

    next.currentRunRate = calculateRunRate(next.runs, next.legalBalls);
    if (next.targetRuns !== undefined) {
      next.requiredRunRate = calculateRequiredRunRate(
        next.targetRuns,
        next.runs,
        next.legalBalls,
        next.oversPerInnings
      );
    }

    if (next.targetRuns !== undefined && next.runs >= next.targetRuns) {
      next.inningsCompleted = true;
      next.lastAnimation = {
        eventId: cmd.eventId,
        type: 'MATCH_WON',
        label: `Target ${next.targetRuns} Chased!`,
      };
    }
    return next;
  }

  const isWide = cmd.extraType === 'WIDE';
  const isNoBall = cmd.extraType === 'NO_BALL';
  const isBye = cmd.extraType === 'BYE';
  const isLegBye = cmd.extraType === 'LEG_BYE';
  const dismissal = cmd.isWicket ? (cmd.dismissalType ?? 'Bowled') : undefined;
  const nonBallDismissal = cmd.isWicket && isNonBallDismissalType(dismissal);
  const isLegalDelivery = !isWide && !isNoBall && !nonBallDismissal;

  // Compute run credits accurately per Laws of Cricket
  const safeRunsBat =
    isWide || isBye || isLegBye || nonBallDismissal
      ? 0
      : Math.max(0, Math.min(6, cmd.runsBat));
  const penaltyRun = isWide || isNoBall ? 1 : 0;
  const safeExtraRuns = nonBallDismissal
    ? 0
    : isBye || isLegBye
      ? cmd.isWicket
        ? Math.max(0, cmd.extraRuns)
        : Math.max(1, cmd.extraRuns)
      : Math.max(0, cmd.extraRuns);
  const totalRuns = safeRunsBat + penaltyRun + safeExtraRuns;

  // Update team totals and extras breakdown
  next.runs += totalRuns;
  if (isWide) next.extras.wides += penaltyRun + safeExtraRuns;
  if (isNoBall) next.extras.noBalls += penaltyRun + safeExtraRuns;
  if (isBye) next.extras.byes += safeExtraRuns;
  if (isLegBye) next.extras.legByes += safeExtraRuns;

  // Batter stats: Byes, Leg Byes, Wides, and Non-Ball dismissals do NOT credit runs to batter.
  // Wides and Non-Ball dismissals do NOT count as a ball faced; No Balls DO count as a ball faced.
  if (!isWide && !nonBallDismissal) {
    striker.balls += 1;
  }
  if (safeRunsBat > 0) {
    striker.runs += safeRunsBat;
    if (safeRunsBat === 4) striker.fours += 1;
    if (safeRunsBat === 6) striker.sixes += 1;
  }

  // Bowler stats: Byes & Leg Byes are NOT charged to bowler
  const bowlerRuns = isBye || isLegBye ? 0 : totalRuns;
  bowler.runsConceded += bowlerRuns;
  bowler.currentOverRuns += bowlerRuns;
  if (isWide) bowler.wides += 1;
  if (isNoBall) bowler.noBalls += 1;

  // Over & legal balls tracking
  const currentOverNumber = Math.floor(next.legalBalls / 6);
  if (isLegalDelivery) {
    next.legalBalls += 1;
    bowler.legalBalls += 1;
    bowler.currentOverLegalBalls += 1;
    next.partnershipBalls += 1;
  }
  next.partnershipRuns += totalRuns;
  next.oversDisplay = formatOvers(next.legalBalls);

  // Ensure over summary entry exists
  let overSummary = next.overSummaries.find((o) => o.overNumber === currentOverNumber + 1);
  if (!overSummary) {
    overSummary = {
      overNumber: currentOverNumber + 1,
      bowlerName: bowler.name,
      runs: 0,
      wickets: 0,
      balls: [],
    };
    next.overSummaries.push(overSummary);
  }
  overSummary.runs += totalRuns;
  overSummary.balls.push(label);

  // Record immutable delivery ledger
  next.deliveries.push({
    deliveryId,
    eventId: cmd.eventId,
    revision,
    inningsNumber: next.inningsNumber,
    overNumber: currentOverNumber,
    ballInOver: isLegalDelivery ? ((next.legalBalls - 1) % 6) + 1 : next.legalBalls % 6,
    strikerId: striker.playerId,
    strikerName: striker.name,
    nonStrikerId: nonStriker.playerId,
    nonStrikerName: nonStriker.name,
    bowlerId: bowler.playerId,
    bowlerName: bowler.name,
    runsBat: safeRunsBat,
    extraType: cmd.extraType,
    extraRuns: penaltyRun + safeExtraRuns,
    totalRuns,
    isLegalDelivery,
    isWicket: cmd.isWicket,
    dismissalType: dismissal,
    label,
  });

  next.recentBalls = [...next.recentBalls, label].slice(-12);
  next.currentOverBalls = [...next.currentOverBalls, label].slice(-16);

  // Wicket handling
  if (cmd.isWicket && dismissal) {
    const outId = cmd.dismissedBatterId ?? next.strikerId;
    const outBatter = next.batters[outId];
    if (outBatter) {
      outBatter.isOut = dismissal !== 'Retired Hurt';
      outBatter.dismissalText = dismissal;
    }

    if (dismissal !== 'Retired Hurt') {
      next.wickets += 1;
      overSummary.wickets += 1;
      if (isBowlerCreditedWicket(dismissal, cmd.extraType)) {
        bowler.wickets += 1;
      }
      next.fallOfWickets.push({
        wicketNumber: next.wickets,
        score: next.runs,
        overs: next.oversDisplay,
        batterName: outBatter?.name ?? striker.name,
        dismissalType: dismissal,
      });
    }

    next.partnershipRuns = 0;
    next.partnershipBalls = 0;

    if (cmd.nextBatterId && cmd.nextBatterName && next.wickets < next.maxWickets) {
      if (!next.batters[cmd.nextBatterId]) {
        next.batters[cmd.nextBatterId] = {
          playerId: cmd.nextBatterId,
          name: cmd.nextBatterName,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          isOut: false,
        };
      } else {
        // Returning Retired Hurt batter resumes innings cleanly
        next.batters[cmd.nextBatterId].isOut = false;
        next.batters[cmd.nextBatterId].dismissalText = undefined;
      }
      if (outId === next.nonStrikerId) {
        next.nonStrikerId = cmd.nextBatterId;
      } else {
        next.strikerId = cmd.nextBatterId;
      }
    }

    next.lastAnimation = {
      eventId: cmd.eventId,
      type: 'WICKET',
      label: `${dismissal}! ${outBatter?.name ?? striker.name}`,
    };
  } else if (safeRunsBat === 6) {
    next.lastAnimation = {
      eventId: cmd.eventId,
      type: 'SIX',
      label: `SIX! ${striker.name}`,
    };
  } else if (safeRunsBat === 4) {
    next.lastAnimation = {
      eventId: cmd.eventId,
      type: 'FOUR',
      label: `FOUR! ${striker.name}`,
    };
  } else if (isNoBall) {
    next.lastAnimation = {
      eventId: cmd.eventId,
      type: 'NO_BALL',
      label: `NO BALL! FREE HIT · ${bowler.name}`,
    };
  }

  // Strike rotation for completed running runs (excluding 1-run penalty of wide/no-ball)
  const completedRunsBetweenWickets =
    isWide || isNoBall
      ? safeRunsBat + safeExtraRuns
      : isBye || isLegBye
        ? safeExtraRuns
        : safeRunsBat;
  if (completedRunsBetweenWickets % 2 === 1) {
    const temp = next.strikerId;
    next.strikerId = next.nonStrikerId;
    next.nonStrikerId = temp;
  }

  // Over completion check
  if (isLegalDelivery && next.legalBalls % 6 === 0) {
    if (bowler.currentOverLegalBalls === 6 && bowler.currentOverRuns === 0) {
      bowler.maidens += 1;
    }
    next.lastCompletedOverBalls = [...overSummary.balls].slice(-16);
    next.lastCompletedOverBowler = bowler.name;
    next.lastCompletedOverRuns = overSummary.runs;
    next.lastCompletedOverWickets = overSummary.wickets;
    next.currentOverBalls = [];
    resetAllBowlersCurrentOver(next.bowlers);

    // Rotate strike at end of over
    const temp = next.strikerId;
    next.strikerId = next.nonStrikerId;
    next.nonStrikerId = temp;
    next.needsNewBowler = true;

    if (!next.lastAnimation) {
      next.lastAnimation = {
        eventId: cmd.eventId,
        type: 'OVER_COMPLETE',
        label: `Over ${next.legalBalls / 6} Complete`,
      };
    }
  }

  // Update CRR & RRR
  next.currentRunRate = calculateRunRate(next.runs, next.legalBalls);
  if (next.targetRuns !== undefined) {
    next.requiredRunRate = calculateRequiredRunRate(
      next.targetRuns,
      next.runs,
      next.legalBalls,
      next.oversPerInnings
    );
  }

  // Innings completion checks
  const targetChased = next.targetRuns !== undefined && next.runs >= next.targetRuns;
  const allOut = next.wickets >= next.maxWickets;
  const oversFinished = next.legalBalls >= next.oversPerInnings * 6;

  if (targetChased || allOut || oversFinished) {
    next.inningsCompleted = true;
    next.lastAnimation = targetChased
      ? {
          eventId: cmd.eventId,
          type: 'MATCH_WON',
          label: `Target ${next.targetRuns} Chased!`,
        }
      : {
          eventId: cmd.eventId,
          type: 'INNINGS_BREAK',
          label: `Innings Complete: ${next.runs}/${next.wickets}`,
        };
  }

  return next;
}

function summarizeCommandForAudit(cmd: ScoringCommand): string {
  switch (cmd.type) {
    case 'BALL':
      return `Ball: ${formatDeliveryLabel(cmd)}${cmd.isWicket ? ` (${cmd.dismissalType ?? 'Wicket'})` : ''}`;
    case 'UNDO':
      return 'Undo applied to last scoring action';
    case 'EDIT_LAST_BALL':
      return `Edited previous delivery (bat: ${cmd.patch.runsBat ?? '-'}, extra: ${cmd.patch.extraType ?? '-'}, runs: ${cmd.patch.extraRuns ?? '-'}, wicket: ${cmd.patch.isWicket ?? '-'})`;
    case 'CHANGE_STRIKER':
      return `Striker changed to ${cmd.batterName}`;
    case 'CHANGE_NON_STRIKER':
      return `Non-striker changed to ${cmd.batterName}`;
    case 'SWAP_STRIKE':
      return 'Manual strike swap';
    case 'CHANGE_BOWLER':
      return `Bowler changed to ${cmd.bowlerName}`;
    case 'END_OVER':
      return 'Manual end of over';
    case 'END_INNINGS':
      return 'Innings closed';
  }
}

/**
 * Replays an ordered command log deterministically from initial config,
 * supporting UNDO (removes last BALL/END_INNINGS command) and EDIT_LAST_BALL
 * while preserving full immutable audit history across all corrections.
 */
export function replayScoringHistory(
  config: EngineMatchConfig,
  commands: ScoringCommand[]
): EngineState {
  const effectiveCommands: InternalCommand[] = [];
  const auditHistory: AuditEntry[] = [];
  const seenCommandIds = new Set<string>();

  for (const cmd of commands) {
    if (seenCommandIds.has(cmd.eventId)) {
      continue;
    }
    seenCommandIds.add(cmd.eventId);

    if (cmd.type === 'UNDO') {
      let undoneEventId: string | undefined;
      let undoneSummary = '';
      for (let i = effectiveCommands.length - 1; i >= 0; i -= 1) {
        const candidate = effectiveCommands[i];
        if (candidate.type === 'BALL' || candidate.type === 'END_INNINGS') {
          undoneEventId = candidate.eventId;
          undoneSummary =
            candidate.type === 'BALL' ? formatDeliveryLabel(candidate) : 'END_INNINGS';
          effectiveCommands.splice(i, 1);
          break;
        }
      }
      auditHistory.push({
        auditId: `aud-${cmd.eventId}`,
        eventId: cmd.eventId,
        action: 'UNDO',
        summary: undoneEventId
          ? `Undid ${undoneSummary} (${undoneEventId})`
          : 'Undo requested (no reversible delivery)',
        timestamp: cmd.clientTimestamp,
        affectedEventId: undoneEventId,
        supersededDeliveryId: undoneEventId ? buildDeliveryId(undoneEventId, 1) : undefined,
        note: cmd.auditNote,
      });
      continue;
    }

    if (cmd.type === 'EDIT_LAST_BALL') {
      let editedTargetId: string | undefined;
      let oldLabel = '';
      let newLabel = '';
      let prevDeliveryId: string | undefined;
      for (let i = effectiveCommands.length - 1; i >= 0; i -= 1) {
        const candidate = effectiveCommands[i];
        if (candidate.type === 'BALL') {
          const prevRevision = candidate._revision ?? 1;
          prevDeliveryId = buildDeliveryId(candidate.eventId, prevRevision);
          oldLabel = formatDeliveryLabel(candidate);
          const updated: InternalBallCommand = {
            ...candidate,
            ...cmd.patch,
            _revision: prevRevision + 1,
          };
          newLabel = formatDeliveryLabel(updated);
          editedTargetId = candidate.eventId;
          effectiveCommands[i] = updated;
          break;
        }
      }
      auditHistory.push({
        auditId: `aud-${cmd.eventId}`,
        eventId: cmd.eventId,
        action: 'EDIT_LAST_BALL',
        summary: editedTargetId
          ? `Edited previous ball ${oldLabel} -> ${newLabel}`
          : 'Edit requested (no prior ball)',
        timestamp: cmd.clientTimestamp,
        affectedEventId: editedTargetId,
        supersededDeliveryId: prevDeliveryId,
        note: cmd.auditNote,
      });
      continue;
    }

    auditHistory.push({
      auditId: `aud-${cmd.eventId}`,
      eventId: cmd.eventId,
      action: cmd.type,
      summary: summarizeCommandForAudit(cmd),
      timestamp: cmd.clientTimestamp,
      note: 'auditNote' in cmd ? cmd.auditNote : undefined,
    });
    effectiveCommands.push(cmd);
  }

  let state = createInitialEngineState(config);
  for (const cmd of effectiveCommands) {
    state = applySingleCommand(state, cmd);
  }
  state.auditHistory = auditHistory;
  return state;
}

export function computeMatchOutcome(params: {
  firstInnings: InningsSummarySnapshot;
  secondInnings: EngineState | InningsSummarySnapshot;
  teamNames: Record<string, string>;
  maxWickets?: number;
  isSuperOver?: boolean;
}): MatchOutcome {
  const { firstInnings, secondInnings, teamNames } = params;
  const inningsDone =
    'inningsCompleted' in secondInnings ? secondInnings.inningsCompleted : true;
  const maxWickets =
    params.maxWickets ??
    ('maxWickets' in secondInnings
      ? secondInnings.maxWickets
      : params.isSuperOver
        ? 2
        : 10);
  const isSuperOver = Boolean(
    params.isSuperOver ??
      ('isSuperOver' in secondInnings ? secondInnings.isSuperOver : firstInnings.isSuperOver)
  );
  const soTag = isSuperOver ? ' (Super Over)' : '';

  const firstTeamName = teamNames[firstInnings.battingTeamId] ?? firstInnings.battingTeamId;
  const secondTeamName = teamNames[secondInnings.battingTeamId] ?? secondInnings.battingTeamId;

  if (!inningsDone) {
    return {
      status: 'IN_PROGRESS',
      tie: false,
      resultSummary: `${secondTeamName} need ${Math.max(
        1,
        firstInnings.runs + 1 - secondInnings.runs
      )} runs to win`,
    };
  }

  if (secondInnings.runs >= firstInnings.runs + 1) {
    const wicketsRemaining = Math.max(1, maxWickets - secondInnings.wickets);
    const marginText = `${wicketsRemaining} wicket${wicketsRemaining === 1 ? '' : 's'}`;
    return {
      status: 'COMPLETED',
      winnerTeamId: secondInnings.battingTeamId,
      tie: false,
      marginText,
      resultSummary: `${secondTeamName} won by ${marginText}${soTag}`,
    };
  }

  if (secondInnings.runs === firstInnings.runs) {
    return {
      status: 'TIED_SUPER_OVER_REQUIRED',
      tie: true,
      resultSummary: isSuperOver
        ? 'Super Over Tied — Next Super Over Required'
        : 'Match Tied — Super Over Available',
    };
  }

  const runMargin = firstInnings.runs - secondInnings.runs;
  const marginText = `${runMargin} run${runMargin === 1 ? '' : 's'}`;
  return {
    status: 'COMPLETED',
    winnerTeamId: firstInnings.battingTeamId,
    tie: false,
    marginText,
    resultSummary: `${firstTeamName} won by ${marginText}${soTag}`,
  };
}

export function createSuperOverConfig(params: {
  matchId: string;
  superOverRound?: number;
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  targetRuns?: number;
  initialStriker: { id: string; name: string };
  initialNonStriker: { id: string; name: string };
  initialBowler: { id: string; name: string };
}): EngineMatchConfig {
  return {
    matchId: params.matchId,
    oversPerInnings: 1,
    maxWickets: 2,
    inningsNumber: params.inningsNumber,
    isSuperOver: true,
    superOverRound: params.superOverRound ?? 1,
    battingTeamId: params.battingTeamId,
    bowlingTeamId: params.bowlingTeamId,
    targetRuns: params.targetRuns,
    initialStriker: params.initialStriker,
    initialNonStriker: params.initialNonStriker,
    initialBowler: params.initialBowler,
  };
}
