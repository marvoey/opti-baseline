import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_CONFIG, mergeConfig, resolveSiteConfig, siteConfig } from '@/lib/siteConfig';

// -- mergeConfig ---------------------------------------------------------------------------------

test('merge: a nested object merges key by key', () => {
  const base = { pages: { notFound: { title: 'Not found', button: 'Home' }, error: { title: 'Oops' } } };
  const merged = mergeConfig(base, { pages: { notFound: { title: 'Not a winning page' } } });
  assert.deepEqual(merged, {
    pages: { notFound: { title: 'Not a winning page', button: 'Home' }, error: { title: 'Oops' } },
  });
});

test('merge: arrays and plain values replace; an empty array or string is a real value', () => {
  const base = { links: [{ label: 'A' }, { label: 'B' }], tagline: 'Hello', cta: { label: 'Go' } as { label: string } | null };
  const merged = mergeConfig(base, { links: [], tagline: '', cta: null });
  assert.deepEqual(merged, { links: [], tagline: '', cta: null });
});

test('merge: undefined leaves the default; the inputs are not changed', () => {
  const base = { a: 'x', nested: { b: 1 } };
  const snapshot = structuredClone(base);
  const merged = mergeConfig(base, { a: undefined, nested: { b: undefined } });
  assert.deepEqual(merged, snapshot);
  mergeConfig(base, { a: 'changed', nested: { b: 2 } });
  assert.deepEqual(base, snapshot);
});

test('merge: nothing to merge returns the base as is', () => {
  const base = { a: 1 };
  assert.equal(mergeConfig(base, undefined), base);
});

// -- resolveSiteConfig ---------------------------------------------------------------------------

test('resolve: with nothing set, the defaults are neutral and the derived values follow the name', () => {
  const config = resolveSiteConfig({});
  assert.equal(config.name, 'Demo site');
  assert.equal(config.title, 'Demo site');
  assert.equal(config.logoAlt, 'Demo site');
  assert.equal(config.ogImage.alt, 'Demo site');
  assert.equal(config.footerLegal, `\u00A9 ${new Date().getFullYear()} Demo site`);
  assert.equal(config.logoSrc, '', 'no logo: the header shows the name as text');
  assert.equal(config.primaryCta, null);
  assert.equal(config.accountLabel, '');
  assert.deepEqual(config.footerColumns, []);
});

test('resolve: setting just the name rebrands every derived value', () => {
  const config = resolveSiteConfig({ name: 'Acme Bank' });
  assert.equal(config.title, 'Acme Bank');
  assert.equal(config.logoAlt, 'Acme Bank');
  assert.equal(config.ogImage.alt, 'Acme Bank');
  assert.match(config.footerLegal, /Acme Bank$/);
});

test('resolve: values the site sets win over the derived ones', () => {
  const config = resolveSiteConfig({
    name: 'Acme',
    title: 'Acme | Banking',
    logoAlt: 'The Acme mark',
    footerLegal: 'All rights reserved.',
    ogImage: { alt: 'Acme card' },
  });
  assert.equal(config.title, 'Acme | Banking');
  assert.equal(config.logoAlt, 'The Acme mark');
  assert.equal(config.footerLegal, 'All rights reserved.');
  assert.equal(config.ogImage.alt, 'Acme card');
  assert.equal(config.ogImage.width, 1200, 'the rest of ogImage keeps its default');
});

test('resolve: one 404 string can change without restating the page copy', () => {
  const config = resolveSiteConfig({ pages: { notFound: { title: 'Lost?' } } });
  assert.equal(config.pages.notFound.title, 'Lost?');
  assert.equal(config.pages.notFound.button, DEFAULT_SITE_CONFIG.pages.notFound.button);
  assert.equal(config.pages.error.title, DEFAULT_SITE_CONFIG.pages.error.title);
});

test('defaults carry no brand: nothing of the Optimizely sample leaks into a demo that omits a setting', () => {
  const everything = JSON.stringify(resolveSiteConfig({}));
  assert.ok(!/optimizely/i.test(everything), 'no "Optimizely" in the defaults');
});

// -- the config this repo ships ------------------------------------------------------------------

test('the shipped site config is the Optimizely sample and resolves to a complete config', () => {
  assert.equal(siteConfig.name, 'Optimizely');
  assert.ok(siteConfig.footerColumns.length > 0);
  assert.ok(siteConfig.primaryCta);
  assert.match(siteConfig.footerLegal, /Optimizely/);
  for (const page of Object.values(siteConfig.pages)) {
    for (const text of Object.values(page)) assert.equal(typeof text, 'string');
  }
});
