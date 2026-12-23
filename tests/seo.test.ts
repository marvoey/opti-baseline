import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteConfigFor } from '@/lib/siteConfig';
import { defaultMetadata, isNoindex, ogLocale, parseOrigin, parseRobots, safeUrl, urlOf } from '@/lib/seo';

// -- urlOf ---------------------------------------------------------------------------------------

test('urlOf: a string is trimmed, a Graph url object gives its default (else internal), nothing gives ""', () => {
  assert.equal(urlOf('  https://example.com/a  '), 'https://example.com/a');
  assert.equal(urlOf({ default: 'https://example.com/b', internal: '/b' }), 'https://example.com/b');
  assert.equal(urlOf({ default: null, internal: ' /c ' }), '/c');
  assert.equal(urlOf({ default: null, internal: null, base: 'https://example.com' }), '');
  assert.equal(urlOf(null), '');
  assert.equal(urlOf(undefined), '');
  assert.equal(urlOf(''), '');
});

// -- safeUrl -------------------------------------------------------------------------------------

test('safeUrl: absolute http(s) URLs and site-relative paths pass', () => {
  assert.equal(safeUrl('https://example.com/page'), 'https://example.com/page');
  assert.equal(safeUrl('http://example.com'), 'http://example.com/', 'normalised, like a browser would');
  assert.equal(safeUrl('/relative/path/'), '/relative/path/');
  assert.equal(safeUrl('/'), '/');
  assert.equal(safeUrl({ default: 'https://example.com/obj' }), 'https://example.com/obj');
  assert.equal(safeUrl({ default: null, internal: '/internal/' }), '/internal/');
});

test('safeUrl: nothing, or garbage, gives "" so the caller uses its default', () => {
  for (const value of [undefined, null, '', '   ', 'not a url', 'example.com/no-scheme', 'relative/no-slash', {}]) {
    assert.equal(safeUrl(value as never), '', `${JSON.stringify(value)}`);
  }
});

test('safeUrl: schemes other than http(s) are refused', () => {
  for (const value of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html,<script>1</script>', 'ftp://example.com/x', 'file:///etc/passwd', 'mailto:a@b.co']) {
    assert.equal(safeUrl(value), '', value);
  }
  assert.equal(safeUrl({ default: null, internal: 'javascript:alert(1)' }), '');
});

test('safeUrl: a path that a browser reads as another site is refused', () => {
  // Each of these starts with "/" but is protocol-relative once the URL parser has dealt with it.
  for (const value of ['//evil.example/x', '/\\evil.example/x', '/\t/evil.example/x', '/\n/evil.example/x', '\\\\evil.example/x']) {
    assert.equal(safeUrl(value), '', JSON.stringify(value));
  }
});

// -- isNoindex / parseRobots ---------------------------------------------------------------------

test('isNoindex: only the exact token counts, in any case', () => {
  assert.equal(isNoindex('noindex'), true);
  assert.equal(isNoindex('NoIndex, nofollow'), true);
  assert.equal(isNoindex('nofollow,  noindex '), true);
  for (const value of ['index', 'nofollow', 'noindexx', 'no index', '', null, undefined]) {
    assert.equal(isNoindex(value), false, String(value));
  }
});

test('parseRobots: the editor\'s text becomes Next\'s robots object', () => {
  assert.deepEqual(parseRobots('noindex'), { index: false });
  assert.deepEqual(parseRobots('noindex, nofollow'), { index: false, follow: false });
  assert.deepEqual(parseRobots('index, follow'), { index: true, follow: true });
  assert.deepEqual(parseRobots('NOFOLLOW'), { follow: false });
  assert.deepEqual(parseRobots(' index ,nofollow '), { index: true, follow: false });
});

test('parseRobots: noindex beats index, nofollow beats follow', () => {
  assert.deepEqual(parseRobots('index, noindex'), { index: false });
  assert.deepEqual(parseRobots('follow, nofollow'), { follow: false });
});

test('parseRobots: nothing, or only tokens it does not know, gives undefined (keep the site default)', () => {
  for (const value of [undefined, '', '  ', 'noarchive', 'nosnippet, max-image-preview:large']) {
    assert.equal(parseRobots(value), undefined, String(value));
  }
});

// -- ogLocale ------------------------------------------------------------------------------------

test('ogLocale: a bare language gets its likeliest territory, an explicit one is kept', () => {
  assert.equal(ogLocale('en'), 'en_US');
  assert.equal(ogLocale('es'), 'es_ES');
  assert.equal(ogLocale('sv'), 'sv_SE');
  assert.equal(ogLocale('sv-FI'), 'sv_FI');
  assert.equal(ogLocale('en-GB'), 'en_GB');
});

test('ogLocale: a tag it cannot use is omitted, never thrown', () => {
  for (const value of [undefined, '', 'not a locale!!', 'xx']) {
    assert.equal(ogLocale(value), undefined, String(value));
  }
});

// -- parseOrigin / defaultMetadata ---------------------------------------------------------------

test('parseOrigin: a malformed Host header gives undefined instead of an exception', () => {
  assert.equal(parseOrigin('https://demo.example.com')?.hostname, 'demo.example.com');
  assert.equal(parseOrigin('http://localhost:3045')?.port, '3045');
  for (const value of [undefined, '', 'not a url', 'http://']) {
    assert.equal(parseOrigin(value), undefined, String(value));
  }
});

test('defaultMetadata: brand title, description and social image, on the request origin', () => {
  const siteConfig = siteConfigFor('en');
  const metadata = defaultMetadata('https://demo.example.com');
  assert.equal(new URL(String(metadata.metadataBase)).origin, 'https://demo.example.com');
  assert.equal(metadata.title, siteConfig.title);
  assert.equal(metadata.description, siteConfig.description);
  assert.equal((metadata.openGraph as { siteName?: string }).siteName, siteConfig.name);
  assert.deepEqual((metadata.openGraph as { images?: unknown[] }).images, [siteConfig.ogImage]);
  assert.deepEqual((metadata.twitter as { images?: unknown[] }).images, [siteConfig.ogImage.url]);
});

test('defaultMetadata: the title and description are in the page language', () => {
  const es = defaultMetadata('https://demo.example.com', 'es');
  assert.equal(es.title, siteConfigFor('es').title);
  assert.equal(es.description, siteConfigFor('es').description);
  // A different Spanish title only when the config has one (the base sample does; a demo with a plain string does not).
  if (siteConfigFor('es').title !== siteConfigFor('en').title) {
    assert.notEqual(es.title, defaultMetadata('https://demo.example.com', 'en').title);
  }
  assert.equal((es.openGraph as { title?: string }).title, siteConfigFor('es').title);
  assert.equal((es.twitter as { description?: string }).description, siteConfigFor('es').description);
});

test('defaultMetadata: no usable origin means no metadataBase, not a crash', () => {
  assert.equal(defaultMetadata(undefined).metadataBase, undefined);
  assert.equal(defaultMetadata('garbage').metadataBase, undefined);
});
