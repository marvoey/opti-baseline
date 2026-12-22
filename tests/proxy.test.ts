import { test, before, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { LOCALE_SEGMENTS } from '@/lib/locales';

/**
 * proxy.ts reads OPTIMIZELY_DEFAULT_LOCALE once, when it loads, so the module is imported after the
 * variable is set (a static import would run first).
 */
let proxy: typeof import('@/proxy').proxy;
let config: typeof import('@/proxy').config;

before(async () => {
  process.env.OPTIMIZELY_DEFAULT_LOCALE = 'en';
  ({ proxy, config } = await import('@/proxy'));
});

afterEach(() => {
  delete process.env.ADMIN_PASSWORD;
});

const ORIGIN = 'http://localhost:3045';
const run = (path: string, headers?: Record<string, string>) => proxy(new NextRequest(`${ORIGIN}${path}`, { headers }));

/** What the proxy decided: pass through, rewrite to a path, or redirect to a path. */
function decision(response: Response): { kind: 'next' } | { kind: 'rewrite'; to: string } | { kind: 'redirect'; to: string } {
  const rewrite = response.headers.get('x-middleware-rewrite');
  if (rewrite) return { kind: 'rewrite', to: rewrite.replace(ORIGIN, '') };
  const location = response.headers.get('location');
  if (location && response.status >= 300 && response.status < 400) return { kind: 'redirect', to: location.replace(ORIGIN, '') };
  assert.equal(response.headers.get('x-middleware-next'), '1', 'neither rewrite, redirect nor pass-through');
  return { kind: 'next' };
}

// -- locale routing ------------------------------------------------------------------------------

test('a clean path is rewritten into the default locale, nothing visible changes', () => {
  assert.deepEqual(decision(run('/')), { kind: 'rewrite', to: '/en/' });
  assert.deepEqual(decision(run('/vb-demo')), { kind: 'rewrite', to: '/en/vb-demo' });
  assert.deepEqual(decision(run('/vb-demo/')), { kind: 'rewrite', to: '/en/vb-demo/' });
  assert.deepEqual(decision(run('/a/b/c/')), { kind: 'rewrite', to: '/en/a/b/c/' });
});

test('the query string survives a rewrite', () => {
  assert.deepEqual(decision(run('/vb-demo?utm_source=x&a=1')), { kind: 'rewrite', to: '/en/vb-demo?utm_source=x&a=1' });
});

test('the default locale prefix is not a public URL: it redirects to the clean path', () => {
  assert.deepEqual(decision(run('/en')), { kind: 'redirect', to: '/' });
  assert.deepEqual(decision(run('/en/')), { kind: 'redirect', to: '/' });
  assert.deepEqual(decision(run('/en/vb-demo')), { kind: 'redirect', to: '/vb-demo' });
  assert.deepEqual(decision(run('/en/vb-demo/?a=1')), { kind: 'redirect', to: '/vb-demo/?a=1' });
});

test('that redirect is permanent (308), so search engines move the old URL to the clean one', () => {
  for (const path of ['/en', '/en/', '/en/vb-demo/', '/en/vb-demo/?a=1']) {
    assert.equal(run(path).status, 308, path);
  }
});

test('only a whole "en" segment is the locale: "/english" and "/en-gb" are ordinary pages', () => {
  assert.deepEqual(decision(run('/english')), { kind: 'rewrite', to: '/en/english' });
  assert.deepEqual(decision(run('/en-gb/x')), { kind: 'rewrite', to: '/en/en-gb/x' });
});

test('a path with the locale only in the middle is an ordinary page', () => {
  assert.deepEqual(decision(run('/products/en/')), { kind: 'rewrite', to: '/en/products/en/' });
});

const segment = LOCALE_SEGMENTS[0];

test('a non-default locale already in the URL is left alone', { skip: !segment && 'no non-default locale enabled' }, () => {
  assert.deepEqual(decision(run(`/${segment}/`)), { kind: 'next' });
  assert.deepEqual(decision(run(`/${segment}/contact/?a=1`)), { kind: 'next' });
});

test('a locale segment must be a whole segment too', { skip: !segment && 'no non-default locale enabled' }, () => {
  assert.deepEqual(decision(run(`/${segment}x/`)), { kind: 'rewrite', to: `/en/${segment}x/` });
});

test('a segment that is not an enabled locale is not treated as one', () => {
  assert.deepEqual(decision(run('/zz/contact/')), { kind: 'rewrite', to: '/en/zz/contact/' });
});

// -- /admin --------------------------------------------------------------------------------------

const basic = (user: string, password: string) => ({ authorization: `Basic ${btoa(`${user}:${password}`)}` });

test('admin is closed when no password is configured', async () => {
  const response = run('/admin');
  assert.equal(response.status, 503);
  assert.match(await response.text(), /ADMIN_PASSWORD/);
});

test('admin asks for a password, and says how', () => {
  process.env.ADMIN_PASSWORD = 'secret';
  for (const path of ['/admin', '/admin/', '/admin/some-key']) {
    const response = run(path);
    assert.equal(response.status, 401, path);
    assert.match(response.headers.get('www-authenticate') ?? '', /^Basic realm="Admin"/);
  }
});

test('admin: a wrong password is refused, the right one passes (any username)', () => {
  process.env.ADMIN_PASSWORD = 'secret';
  assert.equal(run('/admin', basic('admin', 'wrong')).status, 401);
  assert.equal(run('/admin', { authorization: 'Bearer secret' }).status, 401);
  assert.deepEqual(decision(run('/admin', basic('whoever', 'secret'))), { kind: 'next' });
  assert.deepEqual(decision(run('/admin/some-key', basic('', 'secret'))), { kind: 'next' });
});

test('admin: a password containing a colon works', () => {
  process.env.ADMIN_PASSWORD = 'se:cret:x';
  assert.deepEqual(decision(run('/admin', basic('admin', 'se:cret:x'))), { kind: 'next' });
});

test('the gate is for "/admin" and "/admin/..." only: "/administration" is an ordinary path to the proxy', () => {
  // (The matcher, below, keeps /administration away from the proxy altogether: decision 7, accepted.)
  assert.deepEqual(decision(run('/administration')), { kind: 'rewrite', to: '/en/administration' });
});

// -- which requests reach the proxy --------------------------------------------------------------

/**
 * The second matcher entry is a plain regular expression group, so it can be tried directly. Next
 * anchors it to the whole path, which is what ^...$ does here. (The first entry, '/admin/:path*',
 * brings /admin in for the password gate.)
 */
const reaches = (path: string) => new RegExp(`^${config.matcher[1]}$`).test(path);

test('matcher: /admin is covered by its own entry', () => {
  assert.equal(config.matcher[0], '/admin/:path*');
});

test('matcher: pages reach the proxy, in any locale', () => {
  for (const path of ['/', '/vb-demo', '/vb-demo/', '/a/b/c/', `/${segment ?? 'es'}/contact/`, '/en/vb-demo/', '/docs-and-guides']) {
    assert.equal(reaches(path), true, path);
  }
});

test('matcher: API routes, Next internals, files with a dot, /preview and /docs are skipped', () => {
  for (const path of [
    '/api/health',
    '/_next/static/chunks/app.js',
    '/_next/image',
    '/favicon.ico',
    '/robots.txt',
    '/sitemap.xml',
    '/logo.svg',
    '/images/hero.webp',
    '/preview/',
    '/preview',
    '/docs',
    '/docs/',
    '/docs/request-lifecycle/',
  ]) {
    assert.equal(reaches(path), false, path);
  }
});

test('matcher: the exclusions are prefix matches (accepted, see PROXY.md), except /docs', () => {
  assert.equal(reaches('/preview-2'), false, 'a CMS page called /preview-2 is skipped');
  assert.equal(reaches('/administration'), false, 'the wildcard entry skips /admin*; the first entry only covers /admin/...');
  assert.equal(reaches('/docs-and-guides'), true, '/docs only matches as a whole segment');
});
