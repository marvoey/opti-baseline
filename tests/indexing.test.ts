import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexingAllowed, indexingHeaders, NOINDEX_VALUE, robotsFor } from '@/lib/indexing';
import { isNoindex } from '@/lib/seo';

test('indexing is off unless ALLOW_INDEXING is exactly "true"', () => {
  assert.equal(indexingAllowed({}), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: '' }), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: 'false' }), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: '1' }), false, '"1" and "yes" do not count');
  assert.equal(indexingAllowed({ ALLOW_INDEXING: 'yes' }), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: 'true' }), true);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: ' TRUE ' }), true, 'case and surrounding spaces are forgiven');
});

test('indexing off: every path is noindex, and so is /preview', () => {
  const rules = indexingHeaders(false);
  assert.deepEqual(rules.map((r) => r.source), ['/:path*', '/preview/:path*', '/docs/:path*']);
  for (const rule of rules) assert.deepEqual(rule.headers, [{ key: 'X-Robots-Tag', value: NOINDEX_VALUE }]);
  assert.match(NOINDEX_VALUE, /^noindex, nofollow/);
});

test('indexing on: only /preview and /docs stay noindex', () => {
  const rules = indexingHeaders(true);
  assert.deepEqual(rules.map((r) => r.source), ['/preview/:path*', '/docs/:path*']);
  assert.equal(rules[0].headers[0].key, 'X-Robots-Tag');
});

test('robots.txt keeps crawling open so a crawler can read the noindex header', () => {
  for (const allowed of [false, true]) {
    const robots = robotsFor('https://demo.example.com', allowed);
    assert.deepEqual(robots.rules, { userAgent: '*', allow: '/', disallow: ['/admin/', '/preview/'] });
  }
});

test('robots.txt: the sitemap is offered only when indexing is allowed and the origin is known', () => {
  assert.equal(robotsFor('https://demo.example.com', false).sitemap, undefined);
  assert.equal(robotsFor(undefined, true).sitemap, undefined);
  assert.equal(robotsFor('https://demo.example.com', true).sitemap, 'https://demo.example.com/sitemap.xml');
});

test('Robots Directives: noindex is found among other tokens, in any case; nothing else counts', () => {
  assert.equal(isNoindex('noindex'), true);
  assert.equal(isNoindex('NoIndex, nofollow'), true);
  assert.equal(isNoindex('nofollow, noindex'), true);
  assert.equal(isNoindex('nofollow'), false);
  assert.equal(isNoindex('index, follow'), false);
  assert.equal(isNoindex(''), false);
  assert.equal(isNoindex(undefined), false);
  assert.equal(isNoindex(null), false);
});
