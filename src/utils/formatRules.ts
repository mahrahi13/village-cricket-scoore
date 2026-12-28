import { ALL_DISMISSAL_TYPES, DismissalType } from './cricketEngine';

export type CricketBallFormat = 'Tape Tennis' | 'Hard Tennis' | 'Leather Ball';

export interface FormatRules {
  format: CricketBallFormat;
  label: string;
  allowLbw: boolean;
  allowByes: boolean;
  allowLegByes: boolean;
  wideExtraRun: number;
  noBallExtraRun: number;
  maxOversPerBowler: number;
  maxWicketsDefault: number;
}

export interface FormatRuleOverrides {
  allowLbw?: boolean;
  allowByes?: boolean;
  allowLegByes?: boolean;
  wideExtraRun?: number;
  noBallExtraRun?: number;
  maxOversPerBowler?: number;
  maxWicketsDefault?: number;
}

export interface BowlerLimitStatus {
  oversBowled: number;
  maxOvers: number;
  atLimit: boolean;
  exceeded: boolean;
}

/**
 * Returns default playing rules for Bangladesh local cricket formats
 * (Tape Tennis, Hard Tennis, Leather Ball), with optional per-match overrides.
 */
export function getFormatRules(
  ballType: CricketBallFormat | string | undefined,
  oversPerInnings: number,
  overrides?: FormatRuleOverrides
): FormatRules {
  const safeOvers = Number.isFinite(oversPerInnings) && oversPerInnings >= 1 ? Math.floor(oversPerInnings) : 10;
  const standardBowlerCap = Math.max(1, Math.ceil(safeOvers / 5));

  const base: FormatRules = (() => {
    switch (ballType) {
      case 'Tape Tennis':
        return {
          format: 'Tape Tennis',
          label: 'Tape Tennis Rules',
          allowLbw: false,
          allowByes: true,
          allowLegByes: false,
          wideExtraRun: 1,
          noBallExtraRun: 1,
          maxOversPerBowler: Math.max(2, standardBowlerCap),
          maxWicketsDefault: 10,
        };
      case 'Hard Tennis':
        return {
          format: 'Hard Tennis',
          label: 'Hard Tennis Rules',
          allowLbw: false,
          allowByes: true,
          allowLegByes: true,
          wideExtraRun: 1,
          noBallExtraRun: 1,
          maxOversPerBowler: Math.max(2, standardBowlerCap),
          maxWicketsDefault: 10,
        };
      case 'Leather Ball':
      default:
        return {
          format: 'Leather Ball',
          label: 'Leather Ball Rules',
          allowLbw: true,
          allowByes: true,
          allowLegByes: true,
          wideExtraRun: 1,
          noBallExtraRun: 1,
          maxOversPerBowler: standardBowlerCap,
          maxWicketsDefault: 10,
        };
    }
  })();

  if (!overrides) return base;

  return {
    ...base,
    ...overrides,
    wideExtraRun:
      typeof overrides.wideExtraRun === 'number' && overrides.wideExtraRun >= 0
        ? Math.floor(overrides.wideExtraRun)
        : base.wideExtraRun,
    noBallExtraRun:
      typeof overrides.noBallExtraRun === 'number' && overrides.noBallExtraRun >= 0
        ? Math.floor(overrides.noBallExtraRun)
        : base.noBallExtraRun,
    maxOversPerBowler:
      typeof overrides.maxOversPerBowler === 'number' && overrides.maxOversPerBowler >= 1
        ? Math.floor(overrides.maxOversPerBowler)
        : base.maxOversPerBowler,
    maxWicketsDefault:
      typeof overrides.maxWicketsDefault === 'number' && overrides.maxWicketsDefault >= 1
        ? Math.min(10, Math.floor(overrides.maxWicketsDefault))
        : base.maxWicketsDefault,
  };
}

/**
 * Returns permitted dismissal types for the active format rules.
 * Tape/Hard Tennis omit LBW by default unless overridden; Leather Ball allows all.
 */
export function getPermittedDismissals(rules: FormatRules): DismissalType[] {
  if (rules.allowLbw) return [...ALL_DISMISSAL_TYPES];
  return ALL_DISMISSAL_TYPES.filter((d) => d !== 'LBW');
}

/**
 * Evaluates a bowler's quota against format rules without blocking emergency bowling changes.
 */
export function checkBowlerOverLimit(
  legalBallsBowled: number,
  rules: FormatRules
): BowlerLimitStatus {
  const safeBalls = Math.max(0, Math.floor(legalBallsBowled));
  const oversBowled = Math.floor(safeBalls / 6);
  const maxOvers = Math.max(1, rules.maxOversPerBowler);
  return {
    oversBowled,
    maxOvers,
    atLimit: safeBalls >= maxOvers * 6,
    exceeded: safeBalls > maxOvers * 6,
  };
}
