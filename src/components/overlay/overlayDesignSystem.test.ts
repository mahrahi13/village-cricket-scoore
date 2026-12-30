import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OVERLAY_VISIBILITY,
  DEFAULT_TEMPLATE_ID,
  OVERLAY_TEMPLATES,
  VISIBILITY_CONTROL_GROUPS,
  getEventDurationByMode,
  isEventAnimationAllowed,
  resolveEffectiveVisibility,
  resolveOverlayTemplate,
} from './overlayDesignSystem';

describe('overlayDesignSystem', () => {
  it('provides 10 distinct PRIME BROADCAST 2.0 themes with prime-broadcast default', () => {
    assert.equal(DEFAULT_TEMPLATE_ID, 'prime-broadcast');
    assert.equal(OVERLAY_TEMPLATES.length, 10);

    const ids = OVERLAY_TEMPLATES.map((t) => t.id);
    assert.deepEqual(ids, [
      'prime-broadcast',
      'midnight-pro',
      'emerald-league',
      'neon-pulse',
      'glass-studio',
      'royal-championship',
      'scoreline-ultra',
      'data-grid-pro',
      'boundary-burst',
      'retro-modern',
    ]);

    for (const tpl of OVERLAY_TEMPLATES) {
      assert.ok(tpl.name.length > 0);
      assert.ok(tpl.bengaliName.length > 0);
      assert.ok(tpl.description.length > 10);
      assert.ok(tpl.layoutTag.length > 0);
      assert.equal(tpl.swatches.length, 3);
    }
  });

  it('provides all 7 grouped hide/show control categories A–G', () => {
    assert.deepEqual(
      VISIBILITY_CONTROL_GROUPS.map((g) => g.code),
      ['A', 'B', 'C', 'D', 'E', 'F', 'G']
    );
    const totalFields = VISIBILITY_CONTROL_GROUPS.reduce((sum, g) => sum + g.fields.length, 0);
    assert.ok(totalFields >= 25);
  });

  it('falls back safely to prime-broadcast for unknown or deleted old template IDs', () => {
    assert.equal(resolveOverlayTemplate('unknown-id').id, 'prime-broadcast');
    assert.equal(resolveOverlayTemplate('midnight-navy').id, 'prime-broadcast');
    assert.equal(resolveOverlayTemplate('classic-tv-lt').id, 'prime-broadcast');
    const merged = resolveEffectiveVisibility({ showVenue: true, showLastSixBalls: false });
    assert.equal(merged.showVenue, true);
    assert.equal(merged.showLastSixBalls, false);
    assert.equal(merged.showRunsWickets, DEFAULT_OVERLAY_VISIBILITY.showRunsWickets);
  });

  it('respects Event Cards toggles and Off/Subtle/Standard animation intensity', () => {
    const mutedSix = resolveEffectiveVisibility({ showSixAnim: false });
    assert.equal(isEventAnimationAllowed('SIX', mutedSix, 'standard'), false);
    assert.equal(isEventAnimationAllowed('FOUR', mutedSix, 'standard'), true);
    assert.equal(isEventAnimationAllowed('FOUR', mutedSix, 'off'), false);
    assert.equal(getEventDurationByMode('FOUR', 'off'), 0);
    assert.ok(getEventDurationByMode('SIX', 'subtle') < getEventDurationByMode('SIX', 'standard'));
  });
});
