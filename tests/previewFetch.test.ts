import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PreviewParams } from '@optimizely/cms-sdk';
import { fetchPreview, type CmsContent, type PreviewReader } from '@/lib/cms/content';
import { isPreviewNotFound } from '@/lib/preview';

const NOT_FOUND = () => new Error("Content with key 'abc' could not be found. Verify it exists in the CMS.");
const PAGE: CmsContent = { __typename: 'Page', _metadata: { key: 'abc', locale: 'en' } };
const IMAGE: CmsContent = { __typename: 'ImageMedia', _metadata: { key: 'abc', locale: '' } };

type Call = { loc: string; key: string; stored: boolean | undefined };

/**
 * A fake preview reader. `answer` decides each call from what was asked, so a test can describe
 * "Graph finds it only with loc '' and stored: false" or "only from the third call on".
 */
function fakeReader(answer: (call: Call, n: number) => CmsContent | Error) {
  const calls: Call[] = [];
  const client = {
    async getPreviewContent(params: PreviewParams, options?: { stored?: boolean }) {
      const call = { loc: params.loc, key: params.key, stored: options?.stored };
      calls.push(call);
      const result = answer(call, calls.length);
      if (result instanceof Error) throw result;
      return result;
    },
  };
  return { client: client as unknown as PreviewReader, calls };
}

const PARAMS: PreviewParams = { key: 'abc', ver: '7', loc: 'en', ctx: 'edit', preview_token: 't' };

/** Records the waits instead of making them. */
function sleeper() {
  const waits: number[] = [];
  return { waits, sleep: async (ms: number) => void waits.push(ms) };
}

test('a page that is already indexed: one read, as the CMS sent it', async () => {
  const { client, calls } = fakeReader(() => PAGE);
  const { sleep, waits } = sleeper();
  assert.equal(await fetchPreview(client, PARAMS, { sleep }), PAGE);
  assert.deepEqual(calls, [{ loc: 'en', key: 'abc', stored: undefined }]);
  assert.deepEqual(waits, []);
});

test('a hyphenated key is normalised: Graph stores keys without hyphens', async () => {
  const { client, calls } = fakeReader(() => PAGE);
  await fetchPreview(client, { ...PARAMS, key: 'a1b2-c3d4' }, { sleep: sleeper().sleep });
  assert.equal(calls[0].key, 'a1b2c3d4');
});

test('just saved: not indexed yet, so it waits and asks again until Graph has it', async () => {
  const { client, calls } = fakeReader((call, n) => (call.stored === undefined && n >= 5 ? PAGE : NOT_FOUND()));
  const { sleep, waits } = sleeper();
  assert.equal(await fetchPreview(client, PARAMS, { sleep, delays: [10, 20, 30] }), PAGE);
  assert.deepEqual(waits, [10, 20]);
  assert.equal(calls.length, 5); // two reads per round (as sent, then locale-neutral), found on the third round
});

test('never indexed: gives up after the last delay and throws the not-found error', async () => {
  const { client, calls } = fakeReader(() => NOT_FOUND());
  const { sleep, waits } = sleeper();
  await assert.rejects(fetchPreview(client, PARAMS, { sleep, delays: [10, 20] }), (err) => isPreviewNotFound(err));
  assert.deepEqual(waits, [10, 20]);
  assert.equal(calls.length, 6); // 3 rounds x 2 reads
});

test('any other error is thrown at once, without waiting', async () => {
  const boom = new Error('Content type "Foo" is not available in the component registry.');
  const { client, calls } = fakeReader(() => boom);
  const { sleep, waits } = sleeper();
  await assert.rejects(fetchPreview(client, PARAMS, { sleep }), (err) => err === boom);
  assert.equal(calls.length, 1);
  assert.deepEqual(waits, []);
});

test('media with an empty loc: read locale-neutral and unstored from the first call', async () => {
  const { client, calls } = fakeReader((call) => (call.loc === '' && call.stored === false ? IMAGE : NOT_FOUND()));
  const found = await fetchPreview(client, { ...PARAMS, loc: '' }, { sleep: sleeper().sleep });
  assert.equal(found, IMAGE);
  assert.deepEqual(calls, [{ loc: '', key: 'abc', stored: false }]);
});

test('media sent with the editor\'s locale: the as-sent read fails, the locale-neutral one finds it', async () => {
  const { client, calls } = fakeReader((call) => (call.loc === '' && call.stored === false ? IMAGE : NOT_FOUND()));
  const found = await fetchPreview(client, PARAMS, { sleep: sleeper().sleep });
  assert.equal(found, IMAGE);
  assert.deepEqual(calls, [
    { loc: 'en', key: 'abc', stored: undefined },
    { loc: '', key: 'abc', stored: false },
  ]);
});

test('an error other than not-found on the as-sent read does not fall back to media', async () => {
  const denied = new Error('Graph returned 401');
  const { client, calls } = fakeReader(() => denied);
  await assert.rejects(fetchPreview(client, PARAMS, { sleep: sleeper().sleep }), (err) => err === denied);
  assert.equal(calls.length, 1);
});
