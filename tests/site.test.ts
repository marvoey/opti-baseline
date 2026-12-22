import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteFromRequest } from '@/lib/site';
import { DEFAULT_LOCALE } from '@/lib/locales';

test('localhost uses DEPLOYED_URL, without a trailing slash', () => {
  const site = siteFromRequest('localhost:3045', null, 'https://main.optimoey.com/');
  assert.equal(site.origin, 'https://main.optimoey.com');
  assert.equal(site.requestHost, 'localhost:3045');
  assert.equal(site.defaultLocale, DEFAULT_LOCALE);
});

test('127.0.0.1 counts as localhost', () => {
  assert.equal(siteFromRequest('127.0.0.1:3045', null, 'https://main.optimoey.com').origin, 'https://main.optimoey.com');
});

test('localhost without DEPLOYED_URL: its own http origin', () => {
  assert.equal(siteFromRequest('localhost:3045', null, undefined).origin, 'http://localhost:3045');
  assert.equal(siteFromRequest('localhost:3045', null, '  ').origin, 'http://localhost:3045');
});

test('a real host: https by default, DEPLOYED_URL ignored', () => {
  assert.equal(siteFromRequest('acme.optimoey.com', null, 'https://main.optimoey.com').origin, 'https://acme.optimoey.com');
});

test('x-forwarded-proto wins, first value of a list', () => {
  assert.equal(siteFromRequest('acme.optimoey.com', 'http', undefined).origin, 'http://acme.optimoey.com');
  assert.equal(siteFromRequest('acme.optimoey.com', 'https, http', undefined).origin, 'https://acme.optimoey.com');
});

test('no Host header: no origin', () => {
  const site = siteFromRequest(null, null, 'https://main.optimoey.com');
  assert.equal(site.origin, undefined);
  assert.equal(site.requestHost, undefined);
});
