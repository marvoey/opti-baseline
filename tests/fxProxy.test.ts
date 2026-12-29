import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { LOCALE_SEGMENTS } from '@/lib/locales';
import { FX_PATH_HEADER, FX_VISITOR_COOKIE, FX_VISITOR_HEADER } from '@/lib/fx/visitor';

/**
 * proxy.ts with Feature Experimentation switched on. proxy.ts reads the setting once, when it loads, so it is
 * imported after the variable is set; this file runs in its own process (node --test), so tests/proxy.test.ts
 * still sees FX off. There, nothing below happens: no cookie, no extra headers.
 */
let proxy: typeof import('@/proxy').proxy;

before(async () => {
  process.env.OPTIMIZELY_DEFAULT_LOCALE = 'en';
  process.env.OPTIMIZELY_FX_SDK_KEY = 'test-sdk-key';
  ({ proxy } = await import('@/proxy'));
});

const ORIGIN = 'http://localhost:3045';
const RETURNING = `${FX_VISITOR_COOKIE}=abcdef1234567890`;
const run = (path: string, headers?: Record<string, string>) => proxy(new NextRequest(`${ORIGIN}${path}`, { headers }));

/** A request header the proxy hands to the page (Next carries them as x-middleware-request-*). */
const forwarded = (response: Response, name: string) => response.headers.get(`x-middleware-request-${name}`);
const setCookie = (response: Response) => response.headers.get('set-cookie') ?? '';

test('fx: a first visit gets a visitor cookie, and the page gets the same ID and the public path as headers', () => {
  const response = run('/pricing/');
  assert.equal(response.headers.get('x-middleware-rewrite'), `${ORIGIN}/en/pricing/`, 'still the locale rewrite');
  const id = forwarded(response, FX_VISITOR_HEADER);
  assert.match(id ?? '', /^[0-9a-f]{32}$/);
  assert.equal(forwarded(response, FX_PATH_HEADER), '/pricing/', 'the public path, not the rewritten one');
  const cookie = setCookie(response);
  assert.match(cookie, new RegExp(`^${FX_VISITOR_COOKIE}=${id};`));
  assert.match(cookie, /Max-Age=31536000/);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=lax/i);
  assert.doesNotMatch(cookie, /Secure/i, 'plain http in dev');
});

test('fx: a returning visitor keeps their ID and gets no new cookie', () => {
  const response = run('/pricing/', { cookie: RETURNING });
  assert.equal(forwarded(response, FX_VISITOR_HEADER), 'abcdef1234567890');
  assert.equal(setCookie(response), '');
});

test('fx: a browser cannot choose its own ID or path through the headers', () => {
  const response = run('/pricing/', { cookie: RETURNING, [FX_VISITOR_HEADER]: 'someone-else-123', [FX_PATH_HEADER]: '/other/' });
  assert.equal(forwarded(response, FX_VISITOR_HEADER), 'abcdef1234567890');
  assert.equal(forwarded(response, FX_PATH_HEADER), '/pricing/');
});

test(
  'fx: a non-default locale passes through with the same headers',
  { skip: LOCALE_SEGMENTS.length ? false : 'this checkout has no second language' },
  () => {
    const path = `/${LOCALE_SEGMENTS[0]}/pricing/`;
    const response = run(path, { cookie: RETURNING });
    assert.equal(response.headers.get('x-middleware-next'), '1');
    assert.equal(forwarded(response, FX_VISITOR_HEADER), 'abcdef1234567890');
    assert.equal(forwarded(response, FX_PATH_HEADER), path);
  },
);

test('fx: https sets the cookie Secure', () => {
  const response = proxy(new NextRequest('https://demo.example.com/pricing/'));
  assert.match(setCookie(response), /Secure/i);
});

test('fx: the default-locale redirect and /admin are left alone', () => {
  assert.equal(setCookie(run('/en/pricing/')), '');
  assert.equal(forwarded(run('/en/pricing/'), FX_VISITOR_HEADER), null);
  assert.equal(setCookie(run('/admin')), '');
});
