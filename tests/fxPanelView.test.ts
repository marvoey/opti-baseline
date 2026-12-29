import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PanelResult } from '@/lib/fx/previewFlag';
import FxPanelView, { FxPanelHint, headline, type FxPanelViewProps } from '@/app/preview/FxPanelView';

/** What the panel in the CMS preview shows in each state (the markup only: the buttons' actions are the client's). */

const noop = () => {};
const view = (result: PanelResult | null, over: Partial<FxPanelViewProps> = {}) =>
  renderToStaticMarkup(
    createElement(FxPanelView, { result, pending: false, open: true, environment: 'development', onToggle: noop, onSync: noop, onStart: noop, onRefresh: noop, ...over }),
  );

const base = { ok: true, sdkKeySet: true, flagKey: 'page_880777d5a2824399b07e93e3ca70668e', variations: ['WinterCampaign'], draftOnly: [], missing: [], notices: [] } satisfies PanelResult;
const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

test('before the first answer: "Checking FX" and no buttons', () => {
  const html = view(null);
  assert.match(html, /Checking FX/);
  assert.equal(html.includes('Create FX test'), false);
});

test('no variations yet: tells the editor where to add one', () => {
  const html = view({ ...base, status: 'noVariations', variations: [] });
  assert.match(text(html), /FX: no variations yet/);
  assert.match(text(html), /Variations > Add variation/);
  assert.equal(html.includes('<button type="button" class="rounded-md bg-blue-700'), false, 'no action to offer');
});

test('no flag yet: lists what a click will do and offers "Create FX test"', () => {
  const html = view({ ...base, status: 'needsCreate', missing: ['WinterCampaign'], planned: ['Create flag page_x', 'Add variation \u201CWinterCampaign\u201D'] });
  const t = text(html);
  assert.match(t, /FX: 1 variation, no flag yet/);
  assert.match(t, /A click will:/);
  assert.match(t, /Create flag page_x/);
  assert.match(t, /Create FX test/);
  assert.match(t, /page_880777d5a2824399b07e93e3ca70668e in development/);
});

test('the flag is missing something: names it and offers "Sync to FX"', () => {
  const html = view({ ...base, status: 'needsSync', missing: ['SummerSale'], planned: ['Add variation \u201CSummerSale\u201D'] });
  assert.match(text(html), /FX: missing \u201CSummerSale\u201D/);
  assert.match(text(html), /Sync to FX/);
});

test('ready: "Start in development" and the hint about the metric and the split; nothing else to click but Refresh', () => {
  const html = view({ ...base, status: 'ready' });
  const t = text(html);
  assert.match(t, /FX test ready in development \(not running\)/);
  assert.match(t, /Start in development/);
  assert.match(t, /add a metric in FX/);
  assert.equal(t.includes('Create FX test'), false);
});

test('running: no start button, and how to see another group', () => {
  const html = view({ ...base, status: 'running' });
  const t = text(html);
  assert.match(t, /FX test running in development/);
  assert.equal(t.includes('Start in'), false);
  assert.match(t, /clear the opti_fx_uid cookie/);
});

test('a click\'s steps are listed with a tick or a cross, FX\'s own error under the failed one', () => {
  const html = view({
    ...base,
    ok: false,
    status: 'needsSync',
    message: 'FX said no',
    steps: [{ label: 'Create flag page_x', ok: true }, { label: 'Add variation \u201CWinterCampaign\u201D', ok: false, message: 'FX said no' }],
  });
  const t = text(html);
  assert.match(t, /\u2713 Create flag page_x/);
  assert.match(t, /\u2717 Add variation \u201CWinterCampaign\u201D FX said no/);
  assert.equal(t.includes('A click will:'), false, 'the plan is replaced by what happened');
});

test('an error with no state shows the message and "Try again"', () => {
  const html = view({ ok: false, message: 'The CMS did not accept this preview session.', sdkKeySet: true });
  const t = text(html);
  assert.match(t, /FX: problem/);
  assert.match(t, /The CMS did not accept this preview session/);
  assert.match(t, /Try again/);
});

test('draft-only variations, notices and a missing SDK key are all said', () => {
  const html = view({ ...base, status: 'needsCreate', variations: ['WinterCampaign', 'NewDraft'], draftOnly: ['NewDraft'], notices: ['The CMS variation \u201Coff\u201D is not synced.'], sdkKeySet: false, planned: ['x'] });
  const t = text(html);
  assert.match(t, /\u201CNewDraft\u201D is not published yet/);
  assert.match(t, /\u201Coff\u201D is not synced/);
  assert.match(t, /OPTIMIZELY_FX_SDK_KEY/);
});

test('closed: only the one-line pill; pending says "Working"', () => {
  const closed = view({ ...base, status: 'ready' }, { open: false });
  assert.match(text(closed), /FX test ready in development \(not running\)/);
  assert.equal(closed.includes('Start in'), false);
  assert.match(text(view({ ...base, status: 'ready' }, { pending: true, open: false })), /Working/);
});

test('buttons are disabled while a call is running', () => {
  const html = view({ ...base, status: 'ready' }, { pending: true });
  assert.match(html, /disabled=""[^>]*>Start in development/);
});

test('the panel carries no CMS editing attributes, so on-page editing never sees it', () => {
  for (const html of [view({ ...base, status: 'needsCreate', planned: ['x'] }), renderToStaticMarkup(createElement(FxPanelHint, { problems: ['a'] }))]) {
    assert.equal(/data-epi|data-opti/.test(html), false);
    assert.match(html, /data-fx-panel/);
  }
});

test('the hint names the missing settings and where they go', () => {
  const t = text(renderToStaticMarkup(createElement(FxPanelHint, { problems: ['OPTIMIZELY_FX_API_TOKEN is empty', 'OPTIMIZELY_FX_PROJECT_ID is empty'] })));
  assert.match(t, /OPTIMIZELY_FX_API_TOKEN is empty; OPTIMIZELY_FX_PROJECT_ID is empty/);
  assert.match(t, /\.env.*restart/);
});

test('the headline pluralizes', () => {
  assert.equal(headline({ ...base, status: 'needsCreate', variations: ['A', 'B'] }, 'development'), 'FX: 2 variations, no flag yet');
  assert.equal(headline({ ...base, status: 'needsCreate' }, 'development'), 'FX: 1 variation, no flag yet');
});
