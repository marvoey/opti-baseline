import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StdCtaBand from '@/cms/StdCtaBand';
import {
  describePreviewError,
  firstParam,
  isPreviewNotFound,
  missingPreviewParams,
  previewBridge,
  previewLocale,
  toPreviewParams,
} from '@/lib/preview';

test('the params the CMS sends: nothing missing', () => {
  assert.deepEqual(
    missingPreviewParams({ key: 'abc', ver: '12', loc: 'en', ctx: 'edit', preview_token: 't' }),
    [],
  );
});

test('media: an empty loc is fine', () => {
  assert.deepEqual(missingPreviewParams({ key: 'abc', ver: '12', loc: '' }), []);
});

test('no params at all: key and ver are missing', () => {
  assert.deepEqual(missingPreviewParams({}), ['key', 'ver']);
});

test('empty or blank values count as missing; a repeated param uses its first value', () => {
  assert.deepEqual(missingPreviewParams({ key: ' ', ver: ['7', '8'] }), ['key']);
  assert.deepEqual(missingPreviewParams({ key: 'abc', ver: [''] }), ['ver']);
});

test('errors: preview tokens are redacted', () => {
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl';
  const msg = describePreviewError(
    new Error(`GET /content?preview_token=${jwt}&key=1 failed; Authorization: Bearer abc.def-123; token ${jwt}`),
  );
  assert.ok(!msg.includes(jwt), msg);
  assert.ok(!msg.includes('abc.def-123'), msg);
  assert.match(msg, /preview_token=\[redacted\]/);
  assert.match(msg, /Bearer \[redacted\]/);
  assert.match(msg, /^Error: /);
});

test('errors: long messages are cut to 300 characters, newlines collapsed', () => {
  const msg = describePreviewError(new Error(`line one\n${'x'.repeat(500)}`));
  assert.ok(msg.length <= 303, String(msg.length));
  assert.ok(!msg.includes('\n'));
  assert.ok(msg.endsWith('...'));
});

test('errors: non-Error values are described too', () => {
  assert.equal(describePreviewError('plain string'), 'plain string');
});

test('params: the first value wins and every one is a trimmed string', () => {
  assert.equal(firstParam(['a', 'b']), 'a');
  assert.equal(firstParam(undefined), '');
  assert.deepEqual(toPreviewParams({ key: ' abc ', ver: ['7', '8'], loc: undefined, ctx: 'edit', preview_token: 't' }), {
    key: 'abc',
    ver: '7',
    loc: '',
    ctx: 'edit',
    preview_token: 't',
  });
});

test('not indexed yet: both of the SDK\'s wordings, and nothing else', () => {
  assert.ok(isPreviewNotFound(new Error("Content with key 'abc' could not be found. Verify it exists in the CMS.")));
  assert.ok(isPreviewNotFound(new Error('No content found for key abc')));
  assert.ok(!isPreviewNotFound(new Error('Content type "ImageMedia" is not available in the component registry.')));
  assert.ok(!isPreviewNotFound(new Error('Graph returned 401')));
  assert.ok(!isPreviewNotFound('could not be found'));
});

test('a block opened on its own in the editor: property overlays, and no block id', () => {
  // What getPreview hands the page for a shared block in edit mode: the block itself, __context on it.
  const block = {
    __typename: 'StdCtaBand',
    __context: { edit: true },
    _metadata: { key: 'f5c5091fcc52ffe27e756bd0d1c5dc1b' },
    Heading: 'Ready?',
    Body: 'Start now.',
    PrimaryCta: { text: 'Go', url: { default: 'https://example.com' } },
  };
  const html = renderToStaticMarkup(createElement(StdCtaBand as never, { content: block, displaySettings: {} }));
  for (const prop of ['Heading', 'Body', 'PrimaryCta']) assert.match(html, new RegExp(`data-epi-edit="${prop}"`), prop);
  // data-epi-block-id names a node of an experience: on a block's own preview, Visual Builder then draws no overlays.
  assert.doesNotMatch(html, /data-epi-block-id/);
});
// -- previewLocale -------------------------------------------------------------------------------

const EN = { key: 'en', displayName: 'English', routeSegment: '' };
const ES = { key: 'es', displayName: 'Espanol', routeSegment: 'es' };
const SV = { key: 'sv', displayName: 'Svenska', routeSegment: 'sv' };
const ENABLED = [EN, ES, SV];

test('preview locale: the content\'s own language comes first', () => {
  assert.equal(previewLocale(['es', 'sv'], ENABLED, EN), ES);
});

test('preview locale: the CMS loc param is used when the content has no language', () => {
  assert.equal(previewLocale([undefined, 'sv'], ENABLED, EN), SV);
  assert.equal(previewLocale([null, 'es'], ENABLED, EN), ES);
  assert.equal(previewLocale(['', 'es'], ENABLED, EN), ES);
});

test('preview locale: media, blocks and a failed load carry no language: the default', () => {
  assert.equal(previewLocale(['', ''], ENABLED, EN), EN);
  assert.equal(previewLocale([undefined, undefined], ENABLED, SV), SV, 'the default is whatever the caller says');
  assert.equal(previewLocale([], ENABLED, EN), EN);
});

test('preview locale: a language the site has not enabled is skipped, not used', () => {
  assert.equal(previewLocale(['fr', 'es'], ENABLED, EN), ES, 'fr is not enabled: next candidate');
  assert.equal(previewLocale(['fr'], ENABLED, EN), EN);
});

test('preview locale: letter case does not matter, and a region matches its base language', () => {
  assert.equal(previewLocale(['ES'], ENABLED, EN), ES);
  assert.equal(previewLocale(['sv-SE'], ENABLED, EN), SV);
  assert.equal(previewLocale(['  es  '], ENABLED, EN), ES);
});

test('preview locale: an exact region beats its base language', () => {
  const MX = { key: 'es-MX', displayName: 'Espanol (Mexico)', routeSegment: 'es-mx' };
  assert.equal(previewLocale(['es-MX'], [EN, ES, MX], EN), MX);
  assert.equal(previewLocale(['es-AR'], [EN, ES, MX], EN), ES, 'no es-AR: the base language');
});

// ── previewBridge: the CMS connection of /preview (OPTIMIZELY_CMS_URL) ────────

test('previewBridge: a CMS address gives its origin and the injector script, no notice', () => {
  assert.deepEqual(previewBridge('https://acme.cms.optimizely.com/'), {
    cmsUrl: 'https://acme.cms.optimizely.com',
    injectorSrc: 'https://acme.cms.optimizely.com/util/javascript/communicationinjector.js',
  });
});

test('previewBridge: spaces and a path after the host are dropped', () => {
  const bridge = previewBridge('  https://cms.acme.example/ui/edit  ');
  assert.equal(bridge.cmsUrl, 'https://cms.acme.example');
  assert.equal(bridge.injectorSrc, 'https://cms.acme.example/util/javascript/communicationinjector.js');
  assert.equal(bridge.notice, undefined);
});

test('previewBridge: not set (or blank) gives a notice and no script', () => {
  for (const value of [undefined, '', '   ']) {
    const bridge = previewBridge(value);
    assert.equal(bridge.cmsUrl, undefined);
    assert.equal(bridge.injectorSrc, undefined);
    assert.equal(bridge.notice?.title, 'OPTIMIZELY_CMS_URL is not set');
    assert.match(bridge.notice?.hint ?? '', /restart the server/);
  }
});

test('previewBridge: a value that is not a web address gives a notice instead of throwing', () => {
  for (const value of ['acme.cms.optimizely.com', 'localhost:3000', 'ftp://acme.example', 'not a url']) {
    const bridge = previewBridge(value);
    assert.equal(bridge.injectorSrc, undefined, value);
    assert.equal(bridge.notice?.title, 'OPTIMIZELY_CMS_URL is not a valid web address', value);
    assert.ok(bridge.notice?.detail.includes(value.slice(0, 20)), value);
  }
});

test('previewBridge: the example value from .env.example is reported, not used', () => {
  const bridge = previewBridge('https://your-instance.cms.optimizely.com/');
  assert.equal(bridge.injectorSrc, undefined);
  assert.equal(bridge.notice?.title, 'OPTIMIZELY_CMS_URL is still the example value');
});

test('previewBridge: http is allowed (a local CMS), and a token in the value is not echoed', () => {
  assert.equal(previewBridge('http://localhost:8000').cmsUrl, 'http://localhost:8000');
  const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl';
  assert.ok(!JSON.stringify(previewBridge(`Bearer ${jwt}`)).includes(jwt));
});