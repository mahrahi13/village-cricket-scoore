import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOverlayQueryParams,
  getOverlayAlertDurationMs,
  parseOverlayClientOptions,
} from './overlayPreferences';

describe('overlayPreferences', () => {
  it('defaults to medium intensity, sound off, and all optional fields visible', () => {
    const opts = parseOverlayClientOptions('?layout=16:9&theme=midnight-navy');
    assert.deepEqual(opts, {
      intensity: 'medium',
      soundEnabled: false,
      showRunRate: true,
      showRecentBalls: true,
      showSponsorBug: true,
    });
  });

  it('parses low intensity, opt-in sound, and hidden optional fields safely', () => {
    const opts = parseOverlayClientOptions(
      '?layout=lower-third&theme=championship-gold&intensity=low&sound=1&hideRate=1&hideRecent=1&hideSponsor=1'
    );
    assert.deepEqual(opts, {
      intensity: 'low',
      soundEnabled: true,
      showRunRate: false,
      showRecentBalls: false,
      showSponsorBug: false,
    });
  });

  it('builds deterministic query strings without including secrets or default noise', () => {
    const defaultQs = buildOverlayQueryParams('16:9', 'midnight-navy', {
      intensity: 'medium',
      soundEnabled: false,
      showRunRate: true,
      showRecentBalls: true,
      showSponsorBug: true,
    });
    assert.equal(defaultQs, 'layout=16%3A9&theme=midnight-navy');

    const customQs = buildOverlayQueryParams('9:16', 'emerald-pitch', {
      intensity: 'low',
      soundEnabled: true,
      showRunRate: false,
      showRecentBalls: false,
      showSponsorBug: false,
    });
    assert.equal(
      customQs,
      'layout=9%3A16&theme=emerald-pitch&intensity=low&sound=1&hideRate=1&hideRecent=1&hideSponsor=1'
    );
  });

  it('calibrates stinger durations within concise broadcast windows', () => {
    assert.equal(getOverlayAlertDurationMs('FOUR', 'low'), 1100);
    assert.equal(getOverlayAlertDurationMs('FOUR', 'medium'), 1500);
    assert.equal(getOverlayAlertDurationMs('SIX', 'low'), 1500);
    assert.equal(getOverlayAlertDurationMs('SIX', 'medium'), 2000);
    assert.equal(getOverlayAlertDurationMs('WICKET', 'low'), 1500);
    assert.equal(getOverlayAlertDurationMs('WICKET', 'medium'), 2000);
  });
});
