import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewContentSecurityPolicy } from '@/lib/previewHeaders';

const BASE = "frame-ancestors 'self' https://*.cms.optimizely.com";

test('no CMS URL configured: this site and every Optimizely-hosted CMS may frame the preview', () => {
  assert.equal(previewContentSecurityPolicy(undefined), BASE);
  assert.equal(previewContentSecurityPolicy(''), BASE);
});

test('an Optimizely-hosted CMS is covered by the wildcard, so it is not listed twice', () => {
  assert.equal(previewContentSecurityPolicy('https://app-acme001.cms.optimizely.com/'), BASE);
});

test('a CMS on its own domain is added, as an origin (no path, no trailing slash)', () => {
  assert.equal(
    previewContentSecurityPolicy('https://cms.acme.example/ui/edit?x=1'),
    `${BASE} https://cms.acme.example`,
  );
  assert.equal(previewContentSecurityPolicy('http://localhost:5096/'), `${BASE} http://localhost:5096`);
});

test('a value that is not an http(s) URL is ignored rather than put in a header', () => {
  assert.equal(previewContentSecurityPolicy('not a url'), BASE);
  assert.equal(previewContentSecurityPolicy('javascript:alert(1)'), BASE);
  // a value cannot smuggle in a second directive
  assert.equal(previewContentSecurityPolicy("https://x.example; script-src *"), BASE);
});
