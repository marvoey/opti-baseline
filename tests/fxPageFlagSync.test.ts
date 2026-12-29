import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAGE_RULE_KEY } from '@/lib/fx/pageFlagPlan';
import { applyPlan, inspectPageFlag, startRule } from '@/lib/fx/pageFlagSync';
import { CMS_VARIATION_VARIABLE } from '@/lib/fx/variant';
import { FakeFx } from './helpers/fakeFx';

/**
 * The planner and the code that runs it, against an in-memory Feature Experimentation (tests/helpers/fakeFx.ts).
 * What matters here: a click can be repeated, a failed click is picked up where it stopped, and nothing a person
 * set up in FX (a running test, a hand-tuned split) is changed.
 */

const PAGE_KEY = '880777d5a2824399b07e93e3ca70668e';
const FLAG = `page_${PAGE_KEY}`;
const facts = (...cmsVariations: string[]) => ({ pageKey: PAGE_KEY, pageName: 'Offer', pageUrl: '/offer/', cmsVariations });

/** Inspect then apply, as the panel's Create / Sync button does. */
async function sync(fx: FakeFx, ...names: string[]) {
  const plan = await inspectPageFlag(fx, facts(...names), 'development');
  return { plan, results: await applyPlan(fx, plan) };
}

test('the first sync builds the flag, its variations and a rule that is NOT running', async () => {
  const fx = new FakeFx();
  const { plan, results } = await sync(fx, 'WinterCampaign', 'SummerSale');
  assert.equal(plan.status, 'needsCreate');
  assert.equal(results.length, 4);
  assert.ok(results.every((r) => r.ok), JSON.stringify(results));

  const flag = fx.flags.get(FLAG)!;
  assert.deepEqual(flag.variableKeys, [CMS_VARIATION_VARIABLE]);
  assert.deepEqual(
    [...flag.variations].map(([key, v]) => [key, v.value]),
    [['off', null], ['WinterCampaign', 'WinterCampaign'], ['SummerSale', 'SummerSale']],
  );
  const rule = flag.rules[PAGE_RULE_KEY];
  assert.equal(rule.type, 'a/b');
  assert.equal(rule.enabled, false);
  assert.deepEqual(rule.variations, { off: 3333, WinterCampaign: 3333, SummerSale: 3334 });
  assert.deepEqual(flag.priorities, [PAGE_RULE_KEY]);
  assert.equal(flag.rulesetEnabled, false, 'nothing is live yet');
});

test('syncing again changes nothing: the second plan is empty and no write is made', async () => {
  const fx = new FakeFx();
  await sync(fx, 'WinterCampaign');
  fx.calls = [];
  const { plan, results } = await sync(fx, 'WinterCampaign');
  assert.equal(plan.status, 'ready');
  assert.deepEqual(results, []);
  assert.deepEqual(fx.writes(), []);
});

test('a variation added in the CMS later is added to FX and the split becomes equal again', async () => {
  const fx = new FakeFx();
  await sync(fx, 'WinterCampaign');
  assert.deepEqual(fx.flags.get(FLAG)!.rules[PAGE_RULE_KEY].variations, { off: 5000, WinterCampaign: 5000 });

  const { plan, results } = await sync(fx, 'WinterCampaign', 'SummerSale');
  assert.equal(plan.status, 'needsSync');
  assert.deepEqual(plan.missing, ['SummerSale']);
  assert.ok(results.every((r) => r.ok), JSON.stringify(results));
  assert.deepEqual(fx.flags.get(FLAG)!.rules[PAGE_RULE_KEY].variations, { off: 3333, WinterCampaign: 3333, SummerSale: 3334 });
  assert.equal((await inspectPageFlag(fx, facts('WinterCampaign', 'SummerSale'), 'development')).status, 'ready');
});

test('a failed step stops the click; the next click carries on where it stopped (the flag is not created twice)', async () => {
  const fx = new FakeFx();
  fx.failOn = (call) => call === 'createVariation:SummerSale';
  const first = await sync(fx, 'WinterCampaign', 'SummerSale');
  assert.deepEqual(
    first.results.map((r) => r.ok),
    [true, true, false],
    'flag ok, WinterCampaign ok, SummerSale failed: nothing after it ran',
  );
  assert.match(first.results[2].message ?? '', /FX refused createVariation:SummerSale/);
  assert.deepEqual(fx.flags.get(FLAG)!.rules, {}, 'the rule was not created on a half-built flag');

  fx.failOn = null;
  fx.calls = [];
  const second = await sync(fx, 'WinterCampaign', 'SummerSale');
  assert.ok(second.results.every((r) => r.ok), JSON.stringify(second.results));
  assert.equal(fx.calls.filter((c) => c.startsWith('createFlag')).length, 0, 'the flag was kept');
  assert.equal(fx.calls.filter((c) => c.startsWith('createVariation')).length, 1, 'only the missing variation');
  assert.deepEqual(fx.flags.get(FLAG)!.rules[PAGE_RULE_KEY].variations, { off: 3333, WinterCampaign: 3333, SummerSale: 3334 });
});

test('Start turns the flag and the rule on; starting again does nothing', async () => {
  const fx = new FakeFx();
  await sync(fx, 'WinterCampaign');
  const started = await startRule(fx, FLAG, PAGE_RULE_KEY, 'development');
  assert.deepEqual(started.map((r) => r.ok), [true, true]);
  assert.deepEqual(fx.calls.filter((c) => c.startsWith('enableRuleset')), [`enableRuleset:${FLAG}`]);
  assert.equal(fx.flags.get(FLAG)!.rules[PAGE_RULE_KEY].enabled, true);
  assert.equal((await inspectPageFlag(fx, facts('WinterCampaign'), 'development')).status, 'running');

  fx.calls = [];
  assert.deepEqual(await startRule(fx, FLAG, PAGE_RULE_KEY, 'development'), []);
  assert.deepEqual(fx.writes(), []);
});

test('Start with no rule in FX says to sync first, and writes nothing', async () => {
  const fx = new FakeFx();
  const results = await startRule(fx, FLAG, PAGE_RULE_KEY, 'development');
  assert.equal(results[0].ok, false);
  assert.match(results[0].message ?? '', /Sync to FX first/);
  assert.deepEqual(fx.writes(), []);
});

test('a running test is not changed by a later sync, even when the CMS has a new variation', async () => {
  const fx = new FakeFx();
  await sync(fx, 'WinterCampaign');
  await startRule(fx, FLAG, PAGE_RULE_KEY, 'development');
  const before = structuredClone(fx.flags.get(FLAG)!.rules);
  fx.calls = [];

  const { plan, results } = await sync(fx, 'WinterCampaign', 'SummerSale');
  assert.equal(plan.status, 'running');
  assert.deepEqual(results, []);
  assert.deepEqual(fx.writes(), [], 'nothing is written to a flag whose test is running');
  assert.deepEqual(fx.flags.get(FLAG)!.rules, before, 'the rule keeps its variations and shares');
  assert.match(plan.notices.join(' '), /is running/);
  assert.deepEqual(plan.missing, ['SummerSale']);
});

test('a hand-tuned split survives a sync that adds a variation', async () => {
  const fx = new FakeFx();
  await sync(fx, 'WinterCampaign');
  fx.flags.get(FLAG)!.rules[PAGE_RULE_KEY].variations = { off: 7000, WinterCampaign: 3000 };
  await sync(fx, 'WinterCampaign', 'SummerSale');
  assert.deepEqual(fx.flags.get(FLAG)!.rules[PAGE_RULE_KEY].variations, { off: 7000, WinterCampaign: 3000, SummerSale: 0 });
});

test('a flag someone made by hand with its own A/B rule is used as it is', async () => {
  const fx = new FakeFx();
  await fx.createFlag({ key: FLAG, variable_definitions: { [CMS_VARIATION_VARIABLE]: { key: CMS_VARIATION_VARIABLE } } });
  await fx.createVariation(FLAG, { key: 'WinterCampaign', name: 'WinterCampaign', variables: { [CMS_VARIATION_VARIABLE]: { value: 'WinterCampaign' } } });
  fx.flags.get(FLAG)!.rules.my_test = { key: 'my_test', type: 'a/b', enabled: false, variations: { off: 5000, WinterCampaign: 5000 } };
  fx.calls = [];

  const { plan, results } = await sync(fx, 'WinterCampaign');
  assert.deepEqual(results, []);
  assert.equal(plan.ruleKey, 'my_test');
  assert.deepEqual(fx.writes(), []);
  assert.deepEqual(Object.keys(fx.flags.get(FLAG)!.rules), ['my_test']);
});

test('an FX error is reported with FX\'s own words on the step that failed', async () => {
  const fx = new FakeFx();
  fx.failOn = (call) => call.startsWith('patchRuleset');
  const { results } = await sync(fx, 'WinterCampaign');
  const failed = results.at(-1)!;
  assert.equal(failed.ok, false);
  assert.match(failed.label, /Add A\/B rule/);
  assert.match(failed.message ?? '', /FX refused patchRuleset/);
});
