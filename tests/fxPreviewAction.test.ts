import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import type { PreviewParams } from '@optimizely/cms-sdk';
import type { CmsContent } from '@/lib/cms/content';
import { FxApiError } from '@/lib/fx/management';
import { isPageTypename, runPreviewAction, type PreviewActionParams, type PreviewFlagDeps } from '@/lib/fx/previewFlag';
import { FakeFx } from './helpers/fakeFx';

/**
 * What the buttons in the CMS preview may do. /preview is a public URL and these actions write to the FX
 * project, so most of these tests are refusals: nothing reaches FX unless the CMS accepts the preview token for
 * exactly the page it names.
 */

const MANAGE = { apiToken: 'secret-token-123', projectId: '4242', environment: 'development' };
const PAGE_KEY = '880777d5a2824399b07e93e3ca70668e';
const FLAG = `page_${PAGE_KEY}`;
const PARAMS: PreviewActionParams = { key: PAGE_KEY, ver: '12', loc: 'en', ctx: 'edit', preview_token: 'preview-token-xyz' };

const page = (over: { typename?: string; key?: string; variation?: string } = {}): CmsContent => ({
  __typename: over.typename ?? 'BlankExperience',
  _metadata: {
    key: over.key ?? PAGE_KEY,
    displayName: 'Offer',
    locale: 'en',
    url: { default: '/offer/' },
    variation: over.variation ?? '',
  },
});

let fx: FakeFx;
let previewCalls: PreviewParams[];
beforeEach(() => {
  fx = new FakeFx();
  previewCalls = [];
});

function deps(over: Partial<PreviewFlagDeps> = {}): PreviewFlagDeps {
  return {
    manage: MANAGE,
    sdkKeySet: true,
    getPreview: async (params) => {
      previewCalls.push(params);
      return page();
    },
    getVariationNames: async () => ['WinterCampaign'],
    makeApi: () => fx,
    ...over,
  };
}

const noFxCalls = () => assert.deepEqual(fx.calls, [], 'FX was not contacted');

// ---- refusals ------------------------------------------------------------------------------------------------------

test('without the management settings nothing happens, and the CMS is not even asked', async () => {
  const result = await runPreviewAction('sync', PARAMS, deps({ manage: null }));
  assert.equal(result.ok, false);
  assert.match(result.message ?? '', /FX management is not set up.*\.env\.example/);
  assert.deepEqual(previewCalls, []);
  noFxCalls();
});

test('without a preview token (or key, or version) it refuses before asking the CMS: a published page is not enough', async () => {
  for (const missing of ['preview_token', 'key', 'ver'] as const) {
    const result = await runPreviewAction('sync', { ...PARAMS, [missing]: '  ' }, deps());
    assert.equal(result.ok, false, missing);
    assert.match(result.message ?? '', /Open this page from the CMS preview/, missing);
  }
  assert.deepEqual(previewCalls, []);
  noFxCalls();
});

test('the CMS refusing the token (Graph throws) means no FX call, and the message does not repeat the token', async () => {
  const result = await runPreviewAction('sync', PARAMS, deps({ getPreview: async () => { throw new Error('401 for preview-token-xyz'); } }));
  assert.equal(result.ok, false);
  assert.match(result.message ?? '', /did not accept this preview session/);
  assert.equal(JSON.stringify(result).includes('preview-token-xyz'), false);
  noFxCalls();
});

test('the page the preview returns must be the page the browser named', async () => {
  const result = await runPreviewAction('sync', PARAMS, deps({ getPreview: async () => page({ key: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }) }));
  assert.equal(result.ok, false);
  assert.match(result.message ?? '', /does not match the page/);
  noFxCalls();
});

test('the key is compared without dashes and case, as the CMS sends it either way', async () => {
  const dashedUpper = '880777D5-A282-4399-B07E-93E3CA70668E'; // the same key as PAGE_KEY
  assert.equal(dashedUpper.replace(/-/g, '').toLowerCase(), PAGE_KEY);
  const result = await runPreviewAction('inspect', { ...PARAMS, key: dashedUpper }, deps());
  assert.equal(result.ok, true, result.message);
});

test('blocks and media have no FX test', async () => {
  for (const typename of ['StdHero', 'RichTextBlock', 'ImageMedia']) {
    const result = await runPreviewAction('sync', PARAMS, deps({ getPreview: async () => page({ typename }) }));
    assert.equal(result.ok, false, typename);
    assert.match(result.message ?? '', /Only pages/, typename);
  }
  assert.equal(isPageTypename('BlankExperience'), true);
  assert.equal(isPageTypename('Page'), true);
  assert.equal(isPageTypename(undefined), false);
  noFxCalls();
});

test('Graph failing to list the variations is reported, with no FX call', async () => {
  const result = await runPreviewAction('sync', PARAMS, deps({ getVariationNames: async () => { throw new Error('Graph is down'); } }));
  assert.equal(result.ok, false);
  assert.match(result.message ?? '', /Could not read the page's variations.*Graph is down/);
  noFxCalls();
});

// ---- what it does -----------------------------------------------------------------------------------------------------------

test('inspect only reads: it says what a click would do and writes nothing', async () => {
  const result = await runPreviewAction('inspect', PARAMS, deps());
  assert.equal(result.ok, true);
  assert.equal(result.status, 'needsCreate');
  assert.equal(result.flagKey, FLAG);
  assert.equal(result.environment, 'development');
  assert.deepEqual(result.variations, ['WinterCampaign']);
  assert.equal(result.planned?.length, 3);
  assert.deepEqual(fx.writes(), []);
  assert.deepEqual(previewCalls, [{ ...PARAMS }]);
});

test('the flag is named after the page the CMS returned, never after a key the browser sent', async () => {
  // The browser names one key; the CMS returns that same page. FX is only ever asked about page_<that key>.
  await runPreviewAction('inspect', PARAMS, deps());
  assert.ok(fx.calls.every((call) => call.endsWith(FLAG)), fx.calls.join(' | '));
});

test('Create FX test: builds everything, reports each step, and ends "ready" (not running)', async () => {
  const result = await runPreviewAction('sync', PARAMS, deps());
  assert.equal(result.ok, true, result.message);
  assert.deepEqual(result.steps?.map((s) => s.ok), [true, true, true]);
  assert.equal(result.status, 'ready');
  assert.equal(fx.flags.get(FLAG)!.rules.cms_page_test.enabled, false);
  assert.equal(fx.flags.get(FLAG)!.rulesetEnabled, false);
});

test('the variation being previewed counts even as a draft, and is reported as not published', async () => {
  const result = await runPreviewAction(
    'inspect',
    PARAMS,
    deps({ getPreview: async () => page({ variation: 'NewDraft' }), getVariationNames: async () => ['WinterCampaign'] }),
  );
  assert.deepEqual(result.variations, ['WinterCampaign', 'NewDraft']);
  assert.deepEqual(result.draftOnly, ['NewDraft']);
});

test('a previewed variation that is already published is not called a draft', async () => {
  const result = await runPreviewAction(
    'inspect',
    PARAMS,
    deps({ getPreview: async () => page({ variation: 'WinterCampaign' }) }),
  );
  assert.deepEqual(result.variations, ['WinterCampaign']);
  assert.deepEqual(result.draftOnly, []);
});

test('Start before the flag is complete is refused with no write', async () => {
  const result = await runPreviewAction('start', PARAMS, deps());
  assert.equal(result.ok, false);
  assert.match(result.message ?? '', /Sync the page to FX before starting/);
  assert.deepEqual(fx.writes(), []);
});

test('Start on a ready flag turns it on, and the answer says "running"', async () => {
  await runPreviewAction('sync', PARAMS, deps());
  const result = await runPreviewAction('start', PARAMS, deps());
  assert.equal(result.ok, true, result.message);
  assert.equal(result.status, 'running');
  assert.equal(fx.flags.get(FLAG)!.rules.cms_page_test.enabled, true);
  assert.equal(fx.flags.get(FLAG)!.rulesetEnabled, true);
});

test('Start on a test that is already running changes nothing', async () => {
  await runPreviewAction('sync', PARAMS, deps());
  await runPreviewAction('start', PARAMS, deps());
  fx.calls = [];
  const result = await runPreviewAction('start', PARAMS, deps());
  assert.equal(result.ok, true);
  assert.match(result.message ?? '', /already running/);
  assert.deepEqual(fx.writes(), []);
});

test('an FX error on a step is shown on that step, the click is "not ok", and the state after it is reported', async () => {
  fx.failOn = (call) => call === 'createVariation:WinterCampaign';
  const result = await runPreviewAction('sync', PARAMS, deps());
  assert.equal(result.ok, false);
  assert.match(result.message ?? '', /FX refused createVariation:WinterCampaign/);
  assert.deepEqual(result.steps?.map((s) => s.ok), [true, false]);
  assert.equal(result.status, 'needsSync', 'the flag exists now; what is left is still offered');
});

test('an FX failure while reading is reported and does not throw', async () => {
  const broken = new FakeFx();
  broken.getFlag = async () => {
    throw new FxApiError('Feature Experimentation rejected the API token (401).', 401);
  };
  const result = await runPreviewAction('inspect', PARAMS, deps({ makeApi: () => broken }));
  assert.equal(result.ok, false);
  assert.match(result.message ?? '', /rejected the API token/);
});

test('no result ever carries the FX token or the preview token', async () => {
  for (const action of ['inspect', 'sync', 'start'] as const) {
    const text = JSON.stringify(await runPreviewAction(action, PARAMS, deps()));
    assert.equal(text.includes(MANAGE.apiToken), false, action);
    assert.equal(text.includes(PARAMS.preview_token), false, action);
  }
});

test('the result says when the site is not asking FX yet', async () => {
  const result = await runPreviewAction('inspect', PARAMS, deps({ sdkKeySet: false }));
  assert.equal(result.sdkKeySet, false);
});
