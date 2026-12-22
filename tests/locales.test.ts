import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOCALE, DEFAULT_LOCALE_ENTRY, LOCALES, localeFromSegment } from '@/lib/locales';

// lib/locales.generated.ts comes from the CMS (only the default locale without CMS access), so
// these tests use whatever locales it holds rather than hard-coding "fr".

test('the default locale key (what proxy.ts rewrites clean URLs to) is the default locale', () => {
  assert.equal(localeFromSegment(DEFAULT_LOCALE), DEFAULT_LOCALE_ENTRY);
  assert.equal(DEFAULT_LOCALE_ENTRY.key, DEFAULT_LOCALE);
});

test('every other locale is found by its route segment', () => {
  for (const locale of LOCALES.filter((l) => l.routeSegment)) {
    assert.equal(localeFromSegment(locale.routeSegment), locale, locale.key);
  }
});

test('anything else is unknown', () => {
  assert.equal(localeFromSegment('preview-2'), undefined);
  assert.equal(localeFromSegment('api'), undefined);
  assert.equal(localeFromSegment(''), undefined);
});
