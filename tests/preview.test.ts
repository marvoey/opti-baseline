import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  describePreviewError,
  firstParam,
  isPreviewNotFound,
  missingPreviewParams,
  toPreviewParams,
  withStandaloneComposition,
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

test('standalone block: gets a composition key so on-page editing can select it', () => {
  const block = { __typename: 'RichTextBlock', Body: 'x' };
  assert.deepEqual(withStandaloneComposition(block, 'k1'), { ...block, __composition: { key: 'k1' } });
  assert.equal('__composition' in block, false, 'the input is not changed');
});

test('standalone block: experiences, existing compositions and a missing key are left alone', () => {
  const experience = { __typename: 'BlankExperience', composition: { nodes: [] } };
  assert.equal(withStandaloneComposition(experience, 'k1'), experience);
  const node = { __typename: 'RichTextBlock', __composition: { key: 'node-key' } };
  assert.equal(withStandaloneComposition(node, 'k1'), node);
  const block = { __typename: 'RichTextBlock' };
  assert.equal(withStandaloneComposition(block, ''), block);
});