import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasOwnText, localizeText } from '@/lib/i18n/languages';
import { checkConfigText } from '@/lib/i18n/checkMessages';
import {
  localizeConfig,
  mapTexts,
  mergeConfig,
  resolveSiteConfig,
  siteConfig,
  siteConfigFor,
  type SiteConfig,
} from '@/lib/siteConfig';

const YEAR = new Date().getFullYear();

// -- mergeConfig ---------------------------------------------------------------------------------

test('merge: a nested object merges key by key', () => {
  const base = { og: { alt: 'Base', width: 1200 }, other: { a: 'x' } };
  const merged = mergeConfig(base, { og: { alt: 'Changed' } });
  assert.deepEqual(merged, { og: { alt: 'Changed', width: 1200 }, other: { a: 'x' } });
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

test('merge: a per-language map replaces a string, it is not merged into it', () => {
  const config = resolveSiteConfig({ accountLabel: { en: 'Log in', es: 'Entrar' } });
  assert.deepEqual(config.accountLabel, { en: 'Log in', es: 'Entrar' });
});

// -- resolveSiteConfig ---------------------------------------------------------------------------

test('resolve: with nothing set, the defaults are neutral and the derived values follow the name', () => {
  const config = resolveSiteConfig({});
  assert.equal(config.name, 'Demo site');
  assert.equal(config.logoAlt, 'Demo site');
  assert.equal(config.ogImage.alt, 'Demo site');
  assert.equal(config.logoSrc, '', 'no logo: the header shows the name as text');
  assert.equal(config.primaryCta, null);
  assert.equal(config.accountLabel, '');
  assert.deepEqual(config.footerColumns, []);
});

test('resolve: setting just the name rebrands every derived value', () => {
  const config = resolveSiteConfig({ name: 'Acme Bank' });
  assert.equal(config.logoAlt, 'Acme Bank');
  assert.equal(config.ogImage.alt, 'Acme Bank');
  const localized = localizeConfig(config, 'en', 'en');
  assert.equal(localized.title, 'Acme Bank');
  assert.match(localized.footerLegal, /Acme Bank$/);
});

test('resolve: values the site sets win over the derived ones', () => {
  const config = resolveSiteConfig({
    name: 'Acme',
    title: 'Acme | Banking',
    logoAlt: 'The Acme mark',
    footerLegal: 'All rights reserved.',
    ogImage: { alt: 'Acme card' },
  });
  const localized = localizeConfig(config, 'en', 'en');
  assert.equal(localized.title, 'Acme | Banking');
  assert.equal(config.logoAlt, 'The Acme mark');
  assert.equal(localized.footerLegal, 'All rights reserved.');
  assert.equal(config.ogImage.alt, 'Acme card');
  assert.equal(config.ogImage.width, 1200, 'the rest of ogImage keeps its default');
});

test('resolve: the home label is empty unless set, so the nav uses the translated "nav.home"', () => {
  assert.equal(resolveSiteConfig({}).homeNavLabel, '');
  assert.equal(resolveSiteConfig({ homeNavLabel: 'Start' }).homeNavLabel, 'Start');
});

test('resolve: the page copy is not part of the config any more (it follows the language: lib/i18n)', () => {
  assert.equal('pages' in resolveSiteConfig({}), false);
});

test('defaults carry no brand: nothing of the Optimizely sample leaks into a demo that omits a setting', () => {
  const everything = JSON.stringify(localizeConfig(resolveSiteConfig({}), 'es', 'en'));
  assert.ok(!/optimizely/i.test(everything), 'no "Optimizely" in the defaults');
});

// -- localizeText --------------------------------------------------------------------------------

test('text: a plain string is the same in every language', () => {
  assert.equal(localizeText('Log in', 'es', 'en'), 'Log in');
  assert.equal(localizeText('', 'es', 'en'), '');
  assert.equal(localizeText(undefined, 'es', 'en'), '');
});

test('text: a map gives the page language, then its base language, the default language and English', () => {
  const text = { en: 'Log in', es: 'Iniciar sesión', sv: 'Logga in' };
  assert.equal(localizeText(text, 'es', 'en'), 'Iniciar sesión');
  assert.equal(localizeText(text, 'sv-SE', 'en'), 'Logga in', 'sv-SE has no text of its own: sv');
  assert.equal(localizeText(text, 'fr', 'en'), 'Log in', 'no French: the default language');
  assert.equal(localizeText(text, 'fr', 'sv'), 'Logga in', 'the site default language comes before English');
  assert.equal(localizeText({ en: 'Log in', es: 'Entrar', 'es-MX': 'Ingresar' }, 'es-MX', 'en'), 'Ingresar', 'a region of its own first');
});

test('text: an empty string in a map is a real value (it hides the text in that language)', () => {
  assert.equal(localizeText({ en: 'Log in', es: '' }, 'es', 'en'), '');
});

test('text: a map with none of the fallback languages gives its first text rather than a blank', () => {
  assert.equal(localizeText({ de: 'Anmelden', fr: 'Connexion' }, 'es', 'en'), 'Anmelden');
  assert.equal(localizeText({}, 'es', 'en'), '');
});

test('text: inherited property names are not languages', () => {
  assert.equal(localizeText({ en: 'Hi' }, 'constructor', 'en'), 'Hi');
  // A map that inherits a string must not count it as text of its own.
  const inherited: Record<string, string> = Object.create({ es: 'inherited' });
  inherited.en = 'Hi';
  assert.equal(localizeText(inherited, 'es', 'en'), 'Hi');
  assert.equal(hasOwnText(inherited, 'es'), false);
});

test('text: hasOwnText counts the language and its base language, not the fallbacks', () => {
  const text = { en: 'Hi', es: 'Hola' };
  assert.equal(hasOwnText(text, 'es'), true);
  assert.equal(hasOwnText(text, 'es-MX'), true);
  assert.equal(hasOwnText(text, 'sv'), false, 'English would be shown, but sv has no text of its own');
});

// -- localizeConfig / mapTexts -------------------------------------------------------------------

const multi: SiteConfig = resolveSiteConfig({
  name: 'Acme',
  title: { en: 'Acme | Banking', es: 'Acme | Banca' },
  description: { en: 'Banking, simply.', es: 'Banca, sin complicaciones.' },
  topNavLinks: [{ label: { en: 'Support', es: 'Soporte' }, href: { en: '/support/', es: '/es/soporte/' } }],
  homeNavLabel: { en: 'Start', es: 'Empezar' },
  mainNavExtraLinks: [{ label: 'Blog', href: 'https://blog.example.com', external: true }],
  primaryCta: { label: { en: 'Open an account', es: 'Abre una cuenta' }, href: '/open/' },
  accountLabel: { en: 'Log in', es: 'Entrar' },
  footerTagline: { en: 'Money, made simple.', es: 'El dinero, fácil.' },
  footerColumns: [{ heading: { en: 'Company', es: 'Empresa' }, links: [{ label: { en: 'About', es: 'Nosotros' }, href: '/about/' }] }],
  footerLegal: { en: 'All rights reserved.', es: 'Todos los derechos reservados.' },
  footerLegalLinks: [{ label: { en: 'Privacy', es: 'Privacidad' }, href: '/privacy/' }],
});

test('localize: every piece of text is picked for the language, links and columns included', () => {
  const es = localizeConfig(multi, 'es', 'en');
  assert.equal(es.title, 'Acme | Banca');
  assert.equal(es.description, 'Banca, sin complicaciones.');
  assert.deepEqual(es.topNavLinks, [{ label: 'Soporte', href: '/es/soporte/' }]);
  assert.equal(es.homeNavLabel, 'Empezar');
  assert.equal(es.primaryCta?.label, 'Abre una cuenta');
  assert.equal(es.accountLabel, 'Entrar');
  assert.equal(es.footerTagline, 'El dinero, fácil.');
  assert.equal(es.footerColumns[0].heading, 'Empresa');
  assert.equal(es.footerColumns[0].links[0].label, 'Nosotros');
  assert.equal(es.footerLegal, 'Todos los derechos reservados.');
  assert.equal(es.footerLegalLinks[0].label, 'Privacidad');
});

test('localize: plain strings and the flags on a link are left as they are', () => {
  const es = localizeConfig(multi, 'es', 'en');
  assert.deepEqual(es.mainNavExtraLinks, [{ label: 'Blog', href: 'https://blog.example.com', external: true }]);
  assert.equal(es.primaryCta?.href, '/open/');
  assert.equal(es.name, 'Acme');
});

test('localize: a language the site has no text for shows the default language', () => {
  const sv = localizeConfig(multi, 'sv', 'en');
  assert.equal(sv.accountLabel, 'Log in');
  assert.equal(sv.footerColumns[0].heading, 'Company');
});

test('localize: no primary button stays none; an empty title is the name; an empty copyright line is derived', () => {
  const bare = localizeConfig(resolveSiteConfig({ name: 'Bare' }), 'es', 'en');
  assert.equal(bare.primaryCta, null);
  assert.equal(bare.title, 'Bare');
  assert.equal(bare.footerLegal, `\u00A9 ${YEAR} Bare`);
  const mapped = localizeConfig(resolveSiteConfig({ name: 'Bare', title: { en: '', es: '' } }), 'es', 'en');
  assert.equal(mapped.title, 'Bare', 'a title that is blank in this language is still the name');
});

test('localize: the config it is given is not changed', () => {
  const snapshot = structuredClone(multi);
  localizeConfig(multi, 'es', 'en');
  assert.deepEqual(multi, snapshot);
});

test('mapTexts: visits every text field once, with its path', () => {
  const seen: string[] = [];
  mapTexts(multi, (text, path) => {
    seen.push(path);
    return typeof text === 'string' ? text : '';
  });
  assert.deepEqual(seen.sort(), [
    'accountLabel',
    'description',
    'footerColumns[0].heading',
    'footerColumns[0].links[0].href',
    'footerColumns[0].links[0].label',
    'footerLegal',
    'footerLegalLinks[0].href',
    'footerLegalLinks[0].label',
    'footerTagline',
    'homeNavLabel',
    'mainNavExtraLinks[0].href',
    'mainNavExtraLinks[0].label',
    'primaryCta.href',
    'primaryCta.label',
    'title',
    'topNavLinks[0].href',
    'topNavLinks[0].label',
  ]);
});

test('siteConfigFor: the same object each time for a language, a different one for another', () => {
  assert.equal(siteConfigFor('es'), siteConfigFor('es'));
  assert.notEqual(siteConfigFor('es'), siteConfigFor('en'));
});

// -- checkConfigText -----------------------------------------------------------------------------

test('config check: lists, per enabled language, the per-language text it has nothing for', () => {
  const report = checkConfigText(multi, ['en', 'es', 'sv']);
  assert.deepEqual(report.missing.en, []);
  assert.deepEqual(report.missing.es, []);
  assert.equal(report.missing.sv.length, 12, 'every map field lacks Swedish; plain strings are not reported');
  assert.ok(report.missing.sv.includes('footerColumns[0].links[0].label'));
  assert.ok(!report.missing.sv.includes('primaryCta.href'), 'a plain string is the same in every language on purpose');
  assert.deepEqual(report.unused, []);
});

test('config check: a language code that matches no enabled language is reported (a typo)', () => {
  const typo = resolveSiteConfig({ accountLabel: { en: 'Log in', sp: 'Entrar' } });
  assert.deepEqual(checkConfigText(typo, ['en', 'es']).unused, [{ path: 'accountLabel', language: 'sp' }]);
});

test('config check: a language\'s base code counts for its regions, and the reverse', () => {
  const config = resolveSiteConfig({ accountLabel: { en: 'Log in', es: 'Entrar' } });
  const report = checkConfigText(config, ['en', 'es-MX']);
  assert.deepEqual(report.missing['es-MX'], []);
  assert.deepEqual(report.unused, []);
});

test('config check: a config with only plain strings has nothing to report', () => {
  const report = checkConfigText(resolveSiteConfig({ accountLabel: 'Log in' }), ['en', 'es']);
  assert.deepEqual(report, { missing: { en: [], es: [] }, unused: [] });
});

// -- the config this repo ships ------------------------------------------------------------------

// The base ships the Optimizely sample in site/site.config.ts, and the three tests below check that sample. A demo
// replaces the file with its own brand, so in a demo they are skipped: they would only say "this is not the sample".
const SHIPS_SAMPLE = siteConfig.name === 'Optimizely';
const sampleOnly = SHIPS_SAMPLE ? false : `site/site.config.ts is this demo's own config ("${siteConfig.name}"), not the base's sample`;

test('the shipped site config resolves: a name, and a title and copyright line in the default language', () => {
  assert.ok(siteConfig.name.trim());
  assert.ok(siteConfigFor('en').title.trim(), 'the title falls back to the name');
  assert.ok(siteConfigFor('en').footerLegal.trim(), 'the copyright line falls back to (c) year name');
});

test('the shipped site config is the Optimizely sample and resolves to a complete config', { skip: sampleOnly }, () => {
  assert.equal(siteConfig.name, 'Optimizely');
  assert.ok(siteConfig.footerColumns.length > 0);
  assert.ok(siteConfig.primaryCta);
  assert.equal(siteConfig.homeNavLabel, '', 'the sample leaves the home label to the translations');
  assert.match(siteConfigFor('en').footerLegal, /Optimizely/);
});

test('the shipped sample is fully written in every language the base ships', { skip: sampleOnly }, () => {
  const report = checkConfigText(siteConfig, ['en', 'es', 'sv']);
  assert.deepEqual(report.missing, { en: [], es: [], sv: [] });
  assert.deepEqual(report.unused, []);
});

test('the shipped sample shows different text per language, and never a blank where English has text', { skip: sampleOnly }, () => {
  const en = siteConfigFor('en');
  for (const language of ['es', 'sv']) {
    const other = siteConfigFor(language);
    assert.notEqual(other.footerTagline, en.footerTagline, language);
    assert.notEqual(other.primaryCta?.label, en.primaryCta?.label, language);
    assert.notEqual(other.footerLegal, en.footerLegal, language);
    assert.equal(other.footerColumns.length, en.footerColumns.length);
    for (const [i, column] of en.footerColumns.entries()) {
      assert.ok(other.footerColumns[i].heading, `${language} column ${i} heading`);
      assert.equal(other.footerColumns[i].links.length, column.links.length);
      for (const link of other.footerColumns[i].links) assert.ok(link.label, `${language} footer link label`);
    }
  }
});
