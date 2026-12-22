import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkMessages, entries } from '@/lib/i18n/checkMessages';
import { BASE_MESSAGES, SITE_MESSAGES } from '@/lib/i18n/messages';
import { messageLocales } from '@/lib/i18n/languages';
import { fill, lookup, t, translate, type Catalogs } from '@/lib/i18n/t';

// -- messageLocales ------------------------------------------------------------------------------

test('fallback order: the language, its base language, the default language, then English', () => {
  assert.deepEqual(messageLocales('es', 'en'), ['es', 'en']);
  assert.deepEqual(messageLocales('sv-SE', 'en'), ['sv-SE', 'sv', 'en']);
  assert.deepEqual(messageLocales('es', 'sv'), ['es', 'sv', 'en']);
  assert.deepEqual(messageLocales('en', 'en'), ['en']);
  assert.deepEqual(messageLocales('fr-CA', 'fr'), ['fr-CA', 'fr', 'en']);
});

// -- lookup / fill -------------------------------------------------------------------------------

test('lookup: a dot path to a string; anything else is undefined', () => {
  const tree = { a: { b: 'x', c: { d: 'y' } }, top: 'z' };
  assert.equal(lookup(tree, 'a.b'), 'x');
  assert.equal(lookup(tree, 'a.c.d'), 'y');
  assert.equal(lookup(tree, 'top'), 'z');
  assert.equal(lookup(tree, 'a'), undefined, 'an object is not text');
  assert.equal(lookup(tree, 'a.missing'), undefined);
  assert.equal(lookup(tree, 'top.deeper'), undefined);
  assert.equal(lookup(undefined, 'a.b'), undefined);
  assert.equal(lookup(tree, 'toString'), undefined, 'inherited properties do not count');
});

test('fill: every {name} gets its value; unknown placeholders stay', () => {
  assert.equal(fill('Language: {language}', { language: 'Español' }), 'Language: Español');
  assert.equal(fill('{n} of {n}', { n: 3 }), '3 of 3');
  assert.equal(fill('Hi {name}', {}), 'Hi {name}');
  assert.equal(fill('Hi {name}', undefined), 'Hi {name}');
  assert.equal(fill('Price {p}', { p: 0 }), 'Price 0', 'zero is a value');
});

// -- translate (own catalogs) --------------------------------------------------------------------

const catalogs: Catalogs = {
  base: {
    en: { notFound: { title: 'Page not found', button: 'Back to home' }, nav: { home: 'Home' } },
    es: { notFound: { title: 'Página no encontrada', button: 'Volver al inicio' }, nav: { home: 'Inicio' } },
    sv: { nav: { home: 'Hem' } },
  },
  site: {
    en: { notFound: { title: 'Not a winning page' }, offer: { cta: 'Save {percent}%' } },
    es: { offer: { cta: 'Ahorra {percent}%' } },
    'fr-CA': { nav: { home: 'Accueil (CA)' } },
  },
};

test('translate: the site overrides the base in the same language', () => {
  assert.equal(translate(catalogs, 'en', 'notFound.title', undefined, 'en'), 'Not a winning page');
  assert.equal(translate(catalogs, 'en', 'notFound.button', undefined, 'en'), 'Back to home', 'the rest stays the base text');
});

test('translate: a page stays in its language: the base Spanish beats the site English', () => {
  assert.equal(translate(catalogs, 'es', 'notFound.title', undefined, 'en'), 'Página no encontrada');
});

test('translate: the site\'s own keys, with placeholders', () => {
  assert.equal(translate(catalogs, 'es', 'offer.cta', { percent: 20 }, 'en'), 'Ahorra 20%');
  assert.equal(translate(catalogs, 'sv', 'offer.cta', { percent: 20 }, 'en'), 'Save 20%', 'no Swedish: English');
});

test('translate: a region code uses its own file, then the language\'s, then the fallbacks', () => {
  assert.equal(translate(catalogs, 'fr-CA', 'nav.home', undefined, 'en'), 'Accueil (CA)');
  assert.equal(translate(catalogs, 'es-MX', 'nav.home', undefined, 'en'), 'Inicio');
  assert.equal(translate(catalogs, 'sv-FI', 'notFound.button', undefined, 'en'), 'Back to home');
});

test('translate: a language with no file falls back to the default language, then English', () => {
  assert.equal(translate(catalogs, 'ko', 'nav.home', undefined, 'en'), 'Home');
  assert.equal(translate(catalogs, 'ko', 'nav.home', undefined, 'sv'), 'Hem', 'the site default language first');
  assert.equal(translate(catalogs, 'ko', 'notFound.button', undefined, 'sv'), 'Back to home', 'then English');
});

test('translate: a key with no text anywhere is shown as the key, never an error', () => {
  assert.equal(translate(catalogs, 'es', 'no.such.key', undefined, 'en'), 'no.such.key');
});

// -- t (the shipped files) -----------------------------------------------------------------------

test('t: the shipped languages', () => {
  assert.equal(t('en', 'notFound.title'), 'Page not found');
  assert.equal(t('es', 'notFound.title'), 'Página no encontrada');
  assert.equal(t('sv', 'nav.home'), 'Hem');
  assert.equal(t('fr', 'nav.openMenu'), 'Ouvrir le menu');
  assert.equal(t('de', 'comingSoon.title'), 'Demnächst verfügbar');
  assert.equal(t('es', 'language.current', { language: 'Español' }), 'Idioma: Español');
});

test('t: a CMS language the base has no file for shows English', () => {
  assert.equal(t('ko', 'notFound.title'), 'Page not found');
  assert.equal(t('es-MX', 'notFound.title'), 'Página no encontrada');
});

// -- checkMessages (own catalogs) ----------------------------------------------------------------

test('check: clean files have no errors, and missing text is listed per enabled language', () => {
  const report = checkMessages(catalogs, ['en', 'es', 'sv', 'ko'], 'en');
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.missing.en, []);
  assert.deepEqual(report.missing.es, []);
  assert.deepEqual(report.missing.sv, ['notFound.button', 'notFound.title', 'offer.cta']);
  assert.deepEqual(report.missing.ko, ['nav.home', 'notFound.button', 'notFound.title', 'offer.cta']);
});

test('check: a region code counts its language\'s file as its own', () => {
  const report = checkMessages(catalogs, ['es-MX'], 'en');
  assert.deepEqual(report.missing['es-MX'], []);
});

test('check: errors are reported with the file and key', () => {
  const bad: Catalogs = {
    base: { en: { notFound: { title: 'Page not found' }, items: { count: '{count} items' } } },
    site: {
      en: { notFound: { titel: 'Typo' }, offer: { cta: 'Go' } },
      es: {
        items: { count: '{n} artículos' },
        unknown: { key: 'x' },
        offer: { cta: ['not', 'text'] },
      } as never,
    },
  };
  const problems = checkMessages(bad, ['es'], 'en').errors.map((e) => `${e.file} ${e.key}`).sort();
  assert.deepEqual(problems, [
    'site/messages/en.json notFound.titel',
    'site/messages/es.json items.count',
    'site/messages/es.json offer.cta',
    'site/messages/es.json unknown.key',
  ]);
});

test('check: a misspelled key is one error, not also "missing" in every other language', () => {
  const typo: Catalogs = { base: catalogs.base, site: { en: { notFound: { titel: 'Typo' } } } };
  const report = checkMessages(typo, ['es', 'sv'], 'en');
  assert.equal(report.errors.length, 1);
  assert.match(report.errors[0].problem, /"notFound" is a base namespace/, 'says why, not just "unknown"');
  assert.equal(report.missing.es.includes('notFound.titel'), false);
  assert.equal(report.missing.sv.includes('notFound.titel'), false);
});

test('check: the placeholder error says what differs', () => {
  const bad: Catalogs = { base: { en: { a: { b: 'Hello {name}' } }, es: { a: { b: 'Hola' } } }, site: {} };
  const [error] = checkMessages(bad, [], 'en').errors;
  assert.equal(error.file, 'lib/i18n/messages/es.json');
  assert.match(error.problem, /\{name\}/);
});

// -- the shipped files ---------------------------------------------------------------------------

test('shipped: no errors in the base or the site files', () => {
  const report = checkMessages({ base: BASE_MESSAGES, site: SITE_MESSAGES }, [], 'en');
  assert.deepEqual(report.errors, []);
});

test('shipped: every base language has every base key', () => {
  const languages = Object.keys(BASE_MESSAGES);
  assert.deepEqual(languages.sort(), ['de', 'en', 'es', 'fr', 'sv']);
  const report = checkMessages({ base: BASE_MESSAGES, site: {} }, languages, 'en');
  for (const language of languages) assert.deepEqual(report.missing[language], [], language);
});

test('shipped: the base English has no brand in it', () => {
  const text = entries(BASE_MESSAGES.en).map((e) => e.value).join(' ');
  assert.doesNotMatch(text, /optimizely/i);
});

test('shipped: the message files are valid UTF-8 JSON without a byte order mark', () => {
  for (const language of Object.keys(BASE_MESSAGES)) {
    const raw = readFileSync(join(process.cwd(), 'lib/i18n/messages', `${language}.json`));
    assert.notDeepEqual([...raw.subarray(0, 3)], [0xef, 0xbb, 0xbf], `${language}.json starts with a BOM`);
    assert.doesNotThrow(() => JSON.parse(raw.toString('utf8')), language);
  }
});
