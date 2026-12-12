import test from 'node:test';
import assert from 'node:assert/strict';
import { AppLang, MESSAGES, resolveInitialLang, translate } from './i18n';

test('Every English message key has a non-empty Bangla translation', () => {
  const enKeys = Object.keys(MESSAGES.en) as Array<keyof typeof MESSAGES.en>;
  for (const key of enKeys) {
    const bnVal = MESSAGES.bn[key];
    assert.equal(typeof bnVal, 'string');
    assert.ok(bnVal.trim().length > 0, `Missing Bangla translation for ${key}`);
  }
});

test('resolveInitialLang prioritizes query param over stored value and falls back to en', () => {
  assert.equal(resolveInitialLang('?lang=bn', 'en'), 'bn');
  assert.equal(resolveInitialLang('?lang=en', 'bn'), 'en');
  assert.equal(resolveInitialLang('', 'bn'), 'bn');
  assert.equal(resolveInitialLang('', null), 'en');
  assert.equal(translate('bn' as AppLang, 'heroHeadline'), 'আপনার খেলা। আপনার ব্রডকাস্ট।');
});
