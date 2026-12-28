import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkBowlerOverLimit,
  getFormatRules,
  getPermittedDismissals,
} from './formatRules';

describe('formatRules', () => {
  it('returns sensible local defaults for Tape Tennis, Hard Tennis, and Leather Ball', () => {
    const tape = getFormatRules('Tape Tennis', 10);
    assert.equal(tape.format, 'Tape Tennis');
    assert.equal(tape.allowLbw, false);
    assert.equal(tape.allowLegByes, false);
    assert.equal(tape.allowByes, true);
    assert.equal(tape.maxOversPerBowler, 2);

    const hard = getFormatRules('Hard Tennis', 15);
    assert.equal(hard.format, 'Hard Tennis');
    assert.equal(hard.allowLbw, false);
    assert.equal(hard.allowLegByes, true);
    assert.equal(hard.maxOversPerBowler, 3);

    const leather = getFormatRules('Leather Ball', 20);
    assert.equal(leather.format, 'Leather Ball');
    assert.equal(leather.allowLbw, true);
    assert.equal(leather.allowByes, true);
    assert.equal(leather.allowLegByes, true);
    assert.equal(leather.maxOversPerBowler, 4);
  });

  it('supports custom per-match rule overrides cleanly', () => {
    const custom = getFormatRules('Tape Tennis', 6, {
      allowLbw: true,
      allowLegByes: true,
      maxOversPerBowler: 3,
      maxWicketsDefault: 7,
    });
    assert.equal(custom.allowLbw, true);
    assert.equal(custom.allowLegByes, true);
    assert.equal(custom.maxOversPerBowler, 3);
    assert.equal(custom.maxWicketsDefault, 7);
    assert.ok(getPermittedDismissals(custom).includes('LBW'));
  });

  it('filters LBW dismissal when disallowed by format rules', () => {
    const tape = getFormatRules('Tape Tennis', 8);
    const dismissals = getPermittedDismissals(tape);
    assert.equal(dismissals.includes('LBW'), false);
    assert.equal(dismissals.includes('Caught'), true);
    assert.equal(dismissals.includes('Bowled'), true);
    assert.equal(dismissals.includes('Run Out'), true);
  });

  it('reports bowler over quota accurately', () => {
    const rules = getFormatRules('Leather Ball', 10); // max 2 overs per bowler
    assert.deepEqual(checkBowlerOverLimit(6, rules), {
      oversBowled: 1,
      maxOvers: 2,
      atLimit: false,
      exceeded: false,
    });
    assert.deepEqual(checkBowlerOverLimit(12, rules), {
      oversBowled: 2,
      maxOvers: 2,
      atLimit: true,
      exceeded: false,
    });
    assert.deepEqual(checkBowlerOverLimit(13, rules), {
      oversBowled: 2,
      maxOvers: 2,
      atLimit: true,
      exceeded: true,
    });
  });
});
