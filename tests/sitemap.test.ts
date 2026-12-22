import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSitemapPages, type GraphReader, type SitemapPage } from '@/lib/cms/content';
import { buildSitemap, publicPath, type LocalePages } from '@/lib/sitemap';

const EN = { key: 'en', displayName: 'English', routeSegment: '' };
const ES = { key: 'es', displayName: 'Español', routeSegment: 'es' };
const SV = { key: 'sv', displayName: 'Svenska', routeSegment: 'sv' };
const ORIGIN = 'https://demo.example.com';

const page = (key: string | null, path: string | null, extra: Partial<SitemapPage> = {}, lastModified: string | null = null): SitemapPage => ({
  _metadata: { key, url: path === null ? null : { hierarchical: path }, lastModified },
  ...extra,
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

// -- buildSitemap --------------------------------------------------------------------------------

test('entries are absolute URLs on the site origin, with the last-modified date', () => {
  const groups: LocalePages[] = [
    { locale: EN, pages: [page('k0', '/'), page('k1', '/contact/', {}, '2026-12-01T10:30:00Z')] },
  ];
  const sitemap = buildSitemap(groups, ORIGIN, 'en');
  assert.deepEqual(sitemap.map((e) => e.url), [`${ORIGIN}/`, `${ORIGIN}/contact/`]);
  assert.equal(sitemap[0].lastModified, undefined);
  assert.equal((sitemap[1].lastModified as Date).toISOString(), '2026-12-01T10:30:00.000Z');
});

test('noindex pages, pages without a URL and duplicates are left out', () => {
  const groups: LocalePages[] = [
    {
      locale: EN,
      pages: [
        page('a', '/kept/'),
        page('b', '/hidden/', { RobotsDirectives: 'noindex, nofollow' }),
        page('c', '/nofollow-only/', { RobotsDirectives: 'nofollow' }),
        page('d', null),
        page('e', '/kept/'),
      ],
    },
  ];
  assert.deepEqual(buildSitemap(groups, ORIGIN, 'en').map((e) => e.url), [`${ORIGIN}/kept/`, `${ORIGIN}/nofollow-only/`]);
});

test('a bad date is dropped rather than written into the sitemap', () => {
  const groups: LocalePages[] = [{ locale: EN, pages: [page('a', '/x/', {}, 'not a date')] }];
  assert.equal('lastModified' in buildSitemap(groups, ORIGIN, 'en')[0], false);
});

test('a page in several locales lists every version as an alternate, plus x-default', () => {
  const groups: LocalePages[] = [
    { locale: EN, pages: [page('k1', '/about/'), page('k2', '/only-english/')] },
    { locale: ES, pages: [page('k1', '/es/about/')] },
    { locale: SV, pages: [page('k1', '/sv/om-oss/')] },
  ];
  const sitemap = buildSitemap(groups, ORIGIN, 'en');
  const languages = {
    en: `${ORIGIN}/about/`,
    es: `${ORIGIN}/es/about/`,
    sv: `${ORIGIN}/sv/om-oss/`,
    'x-default': `${ORIGIN}/about/`,
  };
  const byUrl = new Map(sitemap.map((e) => [e.url, e]));
  for (const url of [`${ORIGIN}/about/`, `${ORIGIN}/es/about/`, `${ORIGIN}/sv/om-oss/`]) {
    assert.deepEqual(byUrl.get(url)?.alternates?.languages, languages, `${url} lists all three, itself included`);
  }
  assert.equal(byUrl.get(`${ORIGIN}/only-english/`)?.alternates, undefined, 'one locale only: no alternates');
});

test('a translation is not an alternate of a noindex original', () => {
  const groups: LocalePages[] = [
    { locale: EN, pages: [page('k1', '/about/', { RobotsDirectives: 'noindex' })] },
    { locale: ES, pages: [page('k1', '/es/about/')] },
  ];
  const sitemap = buildSitemap(groups, ORIGIN, 'en');
  assert.deepEqual(sitemap.map((e) => e.url), [`${ORIGIN}/es/about/`]);
  assert.equal(sitemap[0].alternates, undefined);
});

test('no pages: an empty sitemap', () => {
  assert.deepEqual(buildSitemap([{ locale: EN, pages: [] }], ORIGIN, 'en'), []);
});

// -- findSitemapPages ----------------------------------------------------------------------------

/** A fake Graph client that serves `all` in pages as the query asks, and records the variables. */
function fakeGraph(all: SitemapPage[]) {
  const calls: Array<{ host?: string; locale: string[]; limit: number; skip: number }> = [];
  const client = {
    async request(_query: string, variables: { host?: string; locale: string[]; limit: number; skip: number }) {
      calls.push(variables);
      return { _Page: { total: all.length, items: all.slice(variables.skip, variables.skip + variables.limit) } };
    },
  };
  return { client: client as unknown as GraphReader, calls };
}

test('read: one request when everything fits, scoped to the origin and the locale', async () => {
  const { client, calls } = fakeGraph([page('a', '/a/'), page('b', '/b/')]);
  const pages = await findSitemapPages(client, ORIGIN, 'es');
  assert.equal(pages.length, 2);
  assert.deepEqual(calls, [{ host: ORIGIN, locale: ['es'], limit: 100, skip: 0 }]);
});

test('read: pages of 100, until the total is reached', async () => {
  const all = Array.from({ length: 250 }, (_, i) => page(`k${i}`, `/p${i}/`));
  const { client, calls } = fakeGraph(all);
  const pages = await findSitemapPages(client, ORIGIN, 'en');
  assert.equal(pages.length, 250);
  assert.deepEqual(calls.map((c) => c.skip), [0, 100, 200]);
});

test('read: a locale with no pages is one request and an empty list', async () => {
  const { client, calls } = fakeGraph([]);
  assert.deepEqual(await findSitemapPages(client, ORIGIN, 'sv'), []);
  assert.equal(calls.length, 1);
});
