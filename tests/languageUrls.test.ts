import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPageVersions, type GraphReader } from '@/lib/cms/content';
import {
  canonicalPath,
  isLanguageFallback,
  languageAlternates,
  pageAlternates,
  publicPath,
  type PageVersion,
} from '@/lib/languageUrls';

const EN = { key: 'en', displayName: 'English', routeSegment: '' };
const ES = { key: 'es', displayName: 'Espanol', routeSegment: 'es' };
const SV = { key: 'sv', displayName: 'Svenska', routeSegment: 'sv' };
const LOCALES = [EN, ES, SV];

const version = (locale: string | null, path: string | null, robots?: string | null): PageVersion => ({
  _metadata: { locale, url: path === null ? null : { hierarchical: path } },
  ...(robots === undefined ? {} : { RobotsDirectives: robots }),
});

// -- publicPath ----------------------------------------------------------------------------------

test('public path: the default locale is served without a prefix, whichever form Graph filed it under', () => {
  assert.equal(publicPath('/', EN, 'en'), '/');
  assert.equal(publicPath('/contact/', EN, 'en'), '/contact/');
  assert.equal(publicPath('/en/elsewhere/', EN, 'en'), '/elsewhere/', 'pages outside the start page carry /en/ in Graph');
});

test('public path: other locales carry their route segment', () => {
  assert.equal(publicPath('/es/', ES, 'en'), '/es/');
  assert.equal(publicPath('/es/contact/', ES, 'en'), '/es/contact/');
  assert.equal(publicPath('/contact/', ES, 'en'), '/es/contact/', 'a path Graph filed without the prefix still gets it');
});

// -- languageAlternates --------------------------------------------------------------------------

test('alternates: every language plus x-default, which is the default language version', () => {
  assert.deepEqual(languageAlternates({ en: '/about/', es: '/es/about/', sv: '/sv/om-oss/' }, 'en'), {
    en: '/about/',
    es: '/es/about/',
    sv: '/sv/om-oss/',
    'x-default': '/about/',
  });
});

test('alternates: no x-default when the default language has no version of the page', () => {
  assert.deepEqual(languageAlternates({ es: '/es/about/', sv: '/sv/om-oss/' }, 'en'), {
    es: '/es/about/',
    sv: '/sv/om-oss/',
  });
});

test('alternates: one language only means no alternates', () => {
  assert.equal(languageAlternates({ en: '/only-english/' }, 'en'), undefined);
  assert.equal(languageAlternates({}, 'en'), undefined);
});

test('alternates: the input is not changed', () => {
  const input = { en: '/a/', es: '/es/a/' };
  languageAlternates(input, 'en');
  assert.deepEqual(input, { en: '/a/', es: '/es/a/' });
});

// -- pageAlternates ------------------------------------------------------------------------------

test('page: all versions, as public paths, the same from every language', () => {
  const versions = [version('en', '/about/'), version('es', '/es/about/'), version('sv', '/sv/om-oss/')];
  const expected = { en: '/about/', es: '/es/about/', sv: '/sv/om-oss/', 'x-default': '/about/' };
  for (const current of ['en', 'es', 'sv']) {
    assert.deepEqual(pageAlternates(versions, LOCALES, current, 'en'), expected, `seen from ${current}`);
  }
});

test('page: the start page, filed as "/" and "/es/"', () => {
  assert.deepEqual(pageAlternates([version('en', '/'), version('es', '/es/')], LOCALES, 'es', 'en'), {
    en: '/',
    es: '/es/',
    'x-default': '/',
  });
});

test('page: a page outside the start page is filed with /en/ in Graph but served without it', () => {
  const alternates = pageAlternates([version('en', '/en/elsewhere/'), version('es', '/es/elsewhere/')], LOCALES, 'en', 'en');
  assert.equal(alternates?.en, '/elsewhere/');
});

test('page: a translation with its own slug links to that slug', () => {
  const alternates = pageAlternates([version('en', '/about-us/'), version('es', '/es/sobre-nosotros/')], LOCALES, 'en', 'en');
  assert.equal(alternates?.es, '/es/sobre-nosotros/');
});

test('page: a page that exists in one language has no alternates', () => {
  assert.equal(pageAlternates([version('en', '/only-english/')], LOCALES, 'en', 'en'), undefined);
  assert.equal(pageAlternates([], LOCALES, 'en', 'en'), undefined);
});

test('page: a language that is not served here yet (fallback to the default page) says nothing', () => {
  // /sv/about/ shows the English page because there is no Swedish version: it must not claim to be Swedish.
  const versions = [version('en', '/about/'), version('es', '/es/about/')];
  assert.equal(pageAlternates(versions, LOCALES, 'sv', 'en'), undefined);
});

test('page: a noindex version is not offered as an alternate, and says nothing itself', () => {
  const versions = [version('en', '/about/'), version('es', '/es/about/', 'noindex, nofollow'), version('sv', '/sv/om-oss/', 'nofollow')];
  assert.deepEqual(pageAlternates(versions, LOCALES, 'en', 'en'), { en: '/about/', sv: '/sv/om-oss/', 'x-default': '/about/' });
  assert.equal(pageAlternates(versions, LOCALES, 'es', 'en'), undefined, 'the noindex page itself emits none');
});

test('page: versions in a language the site has not enabled, or without a URL, are ignored', () => {
  const versions = [version('en', '/about/'), version('fr', '/fr/about/'), version('es', null), version(null, '/x/')];
  assert.equal(pageAlternates(versions, LOCALES, 'en', 'en'), undefined);
});

test('page: the default locale key is whatever the site says, not always "en"', () => {
  const sv = { key: 'sv', displayName: 'Svenska', routeSegment: '' };
  const en = { key: 'en', displayName: 'English', routeSegment: 'en' };
  const alternates = pageAlternates([version('sv', '/om-oss/'), version('en', '/en/about-us/')], [sv, en], 'sv', 'sv');
  assert.deepEqual(alternates, { sv: '/om-oss/', en: '/en/about-us/', 'x-default': '/om-oss/' });
});

// -- isLanguageFallback --------------------------------------------------------------------------

test('fallback: the page is in another language than the URL asks for', () => {
  assert.equal(isLanguageFallback('en', 'sv'), true);
  assert.equal(isLanguageFallback('sv', 'en'), true);
});

test('fallback: the same language, in any letter case, is not one', () => {
  assert.equal(isLanguageFallback('sv', 'sv'), false);
  assert.equal(isLanguageFallback('SV-se', 'sv-SE'), false);
});

test('fallback: an unknown content language is never treated as one', () => {
  assert.equal(isLanguageFallback(undefined, 'sv'), false);
  assert.equal(isLanguageFallback(null, 'sv'), false);
  assert.equal(isLanguageFallback('', 'sv'), false);
});

// -- canonicalPath -------------------------------------------------------------------------------

test('canonical: a page in the language of its URL is its own canonical', () => {
  assert.equal(canonicalPath(EN, 'en', []), '/');
  assert.equal(canonicalPath(EN, 'en', ['about']), '/about/');
  assert.equal(canonicalPath(ES, 'es', []), '/es/');
  assert.equal(canonicalPath(ES, 'es', ['about', 'team']), '/es/about/team/');
});

test('canonical: a language with no translation yet names the default-language page', () => {
  // /sv/about/ shows the English page, which is the same page as /about/.
  assert.equal(canonicalPath(SV, 'en', ['about']), '/about/');
  assert.equal(canonicalPath(SV, 'en', []), '/', 'the start page too');
  assert.equal(canonicalPath(SV, 'en', ['about', 'team']), '/about/team/');
});

test('canonical: when the content language is not known, the URL asked for stays', () => {
  assert.equal(canonicalPath(SV, undefined, ['about']), '/sv/about/');
  assert.equal(canonicalPath(SV, null, []), '/sv/');
});

test('canonical: the default language never gets a prefix', () => {
  assert.equal(canonicalPath(EN, 'en', ['a']), '/a/');
});

test('canonical and hreflang agree: a page that says "the original is /about/" lists no alternates', () => {
  const versions = [version('en', '/about/'), version('es', '/es/about/')];
  assert.equal(canonicalPath(SV, 'en', ['about']), '/about/');
  assert.equal(pageAlternates(versions, LOCALES, 'sv', 'en'), undefined);
});

// -- findPageVersions ----------------------------------------------------------------------------

test('read: one request by key, no site and no locale list', async () => {
  const calls: Array<{ query: string; variables: unknown }> = [];
  const items = [version('en', '/about/'), version('es', '/es/about/')];
  const client = {
    async request(query: string, variables: unknown) {
      calls.push({ query, variables });
      return { _Page: { items } };
    },
  } as unknown as GraphReader;

  assert.deepEqual(await findPageVersions(client, 'abc123'), items);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].variables, { key: 'abc123' });
  assert.match(calls[0].query, /status: \{ eq: "Published" \}/, 'drafts are not alternates');
  assert.doesNotMatch(calls[0].query, /locale: \{/, 'no locale filter: Graph answers with the languages that exist');
});

test('read: an unknown key, or an empty answer, is an empty list', async () => {
  const empty = { async request() { return { _Page: { items: [] } }; } } as unknown as GraphReader;
  const nothing = { async request() { return undefined; } } as unknown as GraphReader;
  assert.deepEqual(await findPageVersions(empty, 'nope'), []);
  assert.deepEqual(await findPageVersions(nothing, 'nope'), []);
});

test('read: a Graph error is thrown (getPageVersions is where it is swallowed)', async () => {
  const failing = { async request() { throw new Error('Graph is down'); } } as unknown as GraphReader;
  await assert.rejects(findPageVersions(failing, 'abc'), /Graph is down/);
});
