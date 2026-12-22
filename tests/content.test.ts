import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findNavPages, findPage, type CmsContent, type GraphReader } from '@/lib/cms/content';

const SITE = { origin: 'https://acme.example.com', defaultLocale: 'en' };
const EN = { key: 'en', routeSegment: '' };
const FR = { key: 'fr', routeSegment: 'fr' };

const page = (key: string, locale: string, name: string): CmsContent => ({
  __typename: 'BlankExperience',
  _metadata: { key, locale, displayName: name },
});

/** A fake Graph client: pages by path, translations by key + locale, and a log of every call. */
function fakeClient(opts: {
  paths?: Record<string, CmsContent>;
  byKey?: Record<string, CmsContent>;
  getContentError?: Error;
}) {
  const calls: string[] = [];
  const client = {
    async getContentByPath(path: string, options?: { host?: string }) {
      calls.push(`path ${path} @${options?.host}`);
      const hit = opts.paths?.[path];
      return hit ? [hit] : [];
    },
    async getContent(ref: { key: string; locale?: string }) {
      calls.push(`key ${ref.key} ${ref.locale}`);
      if (opts.getContentError) throw opts.getContentError;
      return opts.byKey?.[`${ref.key}:${ref.locale}`] ?? null;
    },
    async request() {
      throw new Error('not used');
    },
  };
  return { client: client as unknown as GraphReader, calls };
}

test('default locale: the clean path, scoped to the site origin', async () => {
  const home = page('k1', 'en', 'About');
  const { client, calls } = fakeClient({ paths: { '/about-us/': home } });
  assert.equal(await findPage(client, SITE, EN, ['about-us']), home);
  assert.deepEqual(calls, ['path /about-us/ @https://acme.example.com']);
});

test('default locale: falls back to the /en/ prefixed path (pages outside the start page)', async () => {
  const p = page('k1', 'en', 'Elsewhere');
  const { client, calls } = fakeClient({ paths: { '/en/elsewhere/': p } });
  assert.equal(await findPage(client, SITE, EN, ['elsewhere']), p);
  assert.deepEqual(calls, ['path /elsewhere/ @https://acme.example.com', 'path /en/elsewhere/ @https://acme.example.com']);
});

test('home page: slug [] is "/"', async () => {
  const home = page('k0', 'en', 'Home');
  const { client } = fakeClient({ paths: { '/': home } });
  assert.equal(await findPage(client, SITE, EN, []), home);
});

test('other locale, same slug: the prefixed path, without a key lookup', async () => {
  const fr = page('k1', 'fr', 'A propos');
  const { client, calls } = fakeClient({ paths: { '/fr/about-us/': fr } });
  assert.equal(await findPage(client, SITE, FR, ['about-us']), fr);
  assert.deepEqual(calls, ['path /fr/about-us/ @https://acme.example.com']);
});

test('other locale, own slug: finds the default-locale page, then its translation by key', async () => {
  const en = page('k1', 'en', 'About us');
  const fr = page('k1', 'fr', 'A propos');
  const { client, calls } = fakeClient({ paths: { '/about-us/': en, '/fr/a-propos/': fr }, byKey: { 'k1:fr': fr } });
  assert.equal(await findPage(client, SITE, FR, ['about-us']), fr);
  assert.deepEqual(calls, [
    'path /fr/about-us/ @https://acme.example.com',
    'path /about-us/ @https://acme.example.com',
    'key k1 fr',
  ]);
});

test('other locale, not translated: the default-locale page (renders instead of a 404)', async () => {
  const en = page('k1', 'en', 'About us');
  const { client } = fakeClient({ paths: { '/about-us/': en } });
  assert.equal(await findPage(client, SITE, FR, ['about-us']), en);
});

test('a language Graph has no content in: no translation, and no warning', async (t) => {
  const en = page('k1', 'en', 'About us');
  const warn = t.mock.method(console, 'warn', () => {});
  const { client } = fakeClient({
    paths: { '/about-us/': en },
    getContentError: new Error('HTTP 400: Value "fr" does not exist in "Locales" enum.'),
  });
  assert.equal(await findPage(client, SITE, FR, ['about-us']), en);
  assert.equal(warn.mock.callCount(), 0);
});

test('any other translation error: the default-locale page, with a warning', async (t) => {
  const en = page('k1', 'en', 'About us');
  const warn = t.mock.method(console, 'warn', () => {});
  const { client } = fakeClient({ paths: { '/about-us/': en }, getContentError: new Error('HTTP 500') });
  assert.equal(await findPage(client, SITE, FR, ['about-us']), en);
  assert.equal(warn.mock.callCount(), 1);
});

test('nothing at either path: null, and no key lookup', async () => {
  const { client, calls } = fakeClient({});
  assert.equal(await findPage(client, SITE, FR, ['missing']), null);
  assert.ok(!calls.some((c) => c.startsWith('key ')));
});

test('nav pages: fetched 100 at a time until the total is reached', async () => {
  const requests: Array<Record<string, unknown>> = [];
  const item = { _metadata: { displayName: 'P', sortOrder: 0, url: { hierarchical: '/p/' } } };
  const client = {
    async request(_query: string, variables: Record<string, unknown>) {
      requests.push(variables);
      const skip = variables.skip as number;
      return { _Page: { total: 150, items: Array.from({ length: skip === 0 ? 100 : 50 }, () => item) } };
    },
  } as unknown as GraphReader;
  const pages = await findNavPages(client, 'https://acme.example.com', 'fr');
  assert.equal(pages.length, 150);
  assert.deepEqual(
    requests.map((v) => [v.host, v.locale, v.limit, v.skip]),
    [
      ['https://acme.example.com', ['fr'], 100, 0],
      ['https://acme.example.com', ['fr'], 100, 100],
    ],
  );
});
