import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OVERLAY_VISIBILITY,
  OVERLAY_TEMPLATES,
  OVERLAY_TEMPLATE_GROUPS,
  VISIBILITY_CONTROL_GROUPS,
  getEventDurationByMode,
  getTemplatesByGroup,
  isEventAnimationAllowed,
  resolveEffectiveVisibility,
  resolveOverlayTemplate,
} from './overlayDesignSystem';

describe('overlayDesignSystem', () => {
  it('provides 5 distinct design groups with 5 templates each (25 real templates total)', () => {
    assert.equal(OVERLAY_TEMPLATE_GROUPS.length, 5);
    assert.equal(OVERLAY_TEMPLATES.length, 25);

    const uniqueIds = new Set(OVERLAY_TEMPLATES.map((t) => t.id));
    assert.equal(uniqueIds.size, 25, 'All 25 template IDs must be unique');

    for (const group of OVERLAY_TEMPLATE_GROUPS) {
      const members = getTemplatesByGroup(group.id);
      assert.equal(members.length, 5, `Group ${group.id} must have 5 templates`);
      for (const tpl of members) {
        assert.ok(tpl.name.length > 0);
        assert.ok(tpl.bengaliName.length > 0);
        assert.ok(tpl.description.length > 10);
      }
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

  it('falls back safely to default template and visibility flags', () => {
    assert.equal(resolveOverlayTemplate('unknown-id').id, 'classic-tv-lt');
    assert.equal(resolveOverlayTemplate('v-social-short').aspect, '9:16');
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
