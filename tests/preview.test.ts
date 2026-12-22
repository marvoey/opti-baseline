import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describePreviewError, missingPreviewParams } from '@/lib/preview';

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
