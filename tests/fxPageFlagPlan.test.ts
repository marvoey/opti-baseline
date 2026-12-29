import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { FxRuleInfo } from '@/lib/fx/management';
import {
  PAGE_RULE_KEY,
  equalSplit,
  isEvenSplit,
  planPageFlag,
  type FxState,
  type PlanInput,
  type PlanStep,
} from '@/lib/fx/pageFlagPlan';
import { CMS_VARIATION_VARIABLE } from '@/lib/fx/variant';

/** The planner: from what the CMS and FX look like now to the steps that make FX match. Pure, no network. */

const PAGE_KEY = '880777d5a2824399b07e93e3ca70668e';
const FLAG_KEY = `page_${PAGE_KEY}`;

const NOTHING: FxState = { flag: null, variations: [], ruleset: null };
const rule = (over: Partial<FxRuleInfo> = {}): FxRuleInfo => ({
  key: PAGE_RULE_KEY,
  type: 'a/b',
  enabled: false,
  variations: { off: 3333, WinterCampaign: 3333, SummerSale: 3334 },
  ...over,
});
/** A flag that already holds the given variations and one rule. */
const existing = (opts: { variations?: string[]; rules?: Record<string, FxRuleInfo>; rulesetEnabled?: boolean; variable?: boolean } = {}): FxState => ({
  flag: { key: FLAG_KEY, variableKeys: opts.variable === false ? [] : [CMS_VARIATION_VARIABLE] },
  variations: opts.variations ?? ['off', 'WinterCampaign', 'SummerSale'],
  ruleset: { enabled: opts.rulesetEnabled ?? false, rules: opts.rules ?? { [PAGE_RULE_KEY]: rule() } },
});

const input = (over: Partial<PlanInput> = {}): PlanInput => ({
  pageKey: PAGE_KEY,
  pageName: 'Offer',
  pageUrl: '/offer/',
  cmsVariations: ['WinterCampaign', 'SummerSale'],
  environment: 'development',
  fx: NOTHING,
  ...over,
});

const kinds = (steps: PlanStep[]) => steps.map((s) => s.kind);

// ---- the first click --------------------------------------------------------------------------------------

test('a page with variations and no flag: create the flag, a variation each, and a rule that is not started', () => {
  const plan = planPageFlag(input());
  assert.equal(plan.status, 'needsCreate');
  assert.equal(plan.flagKey, FLAG_KEY);
  assert.deepEqual(kinds(plan.steps), ['createFlag', 'addVariation', 'addVariation', 'patchRuleset']);
  assert.deepEqual(plan.missing, ['WinterCampaign', 'SummerSale']);
});

test('the flag is created with the CMS variable, named after the page, and its key is the page key', () => {
  const step = planPageFlag(input()).steps[0];
  assert.equal(step.kind, 'createFlag');
  if (step.kind !== 'createFlag') return;
  assert.equal(step.body.key, FLAG_KEY);
  assert.equal(step.body.name, 'Page: Offer (/offer/)');
  assert.deepEqual(step.body.variable_definitions, {
    [CMS_VARIATION_VARIABLE]: {
      key: CMS_VARIATION_VARIABLE,
      type: 'string',
      default_value: '',
      description: 'The name of the CMS variation to show. Empty: the original page.',
    },
  });
});

test('each FX variation carries the CMS name EXACTLY as its variable value (the site matches it case-sensitively)', () => {
  const steps = planPageFlag(input({ cmsVariations: ['WinterCampaign', 'Summer Sale'] })).steps.filter((s) => s.kind === 'addVariation');
  const bodies = steps.map((s) => (s as Extract<PlanStep, { kind: 'addVariation' }>).body);
  assert.deepEqual(
    bodies.map((b) => [b.key, b.name, b.variables]),
    [
      ['WinterCampaign', 'WinterCampaign', { [CMS_VARIATION_VARIABLE]: { value: 'WinterCampaign' } }],
      ['Summer_Sale', 'Summer Sale', { [CMS_VARIATION_VARIABLE]: { value: 'Summer Sale' } }],
    ],
  );
});

test('the rule: an A/B test on the first priority, off plus every variation split equally, no "enabled" field', () => {
  const step = planPageFlag(input()).steps.at(-1);
  assert.equal(step?.kind, 'patchRuleset');
  if (step?.kind !== 'patchRuleset') return;
  const [addRule, priority] = step.ops;
  assert.equal(addRule.op, 'add');
  assert.equal(addRule.path, `/rules/${PAGE_RULE_KEY}`);
  const value = addRule.value as Record<string, unknown>;
  assert.equal(value.type, 'a/b');
  assert.equal(value.percentage_included, 10000);
  assert.equal('enabled' in value, false, 'created not running: starting is a separate step');
  assert.deepEqual(value.audience_conditions, []);
  const variations = value.variations as Record<string, { key: string; name: string; percentage_included: number }>;
  assert.deepEqual(Object.keys(variations), ['off', 'WinterCampaign', 'SummerSale']);
  assert.deepEqual(Object.values(variations).map((v) => v.percentage_included), [3333, 3333, 3334]);
  assert.equal(variations.off.name, 'Off');
  assert.deepEqual(priority, { op: 'add', path: '/rule_priorities/0', value: PAGE_RULE_KEY });
});

test('step labels say what will happen, environment included', () => {
  const labels = planPageFlag(input({ environment: 'development' })).steps.map((s) => s.label);
  assert.match(labels[0], /Create flag page_880777d5a2824399b07e93e3ca70668e/);
  assert.equal(labels[1], 'Add variation \u201CWinterCampaign\u201D');
  assert.match(labels[3], /in development, not started: off 33.33%, WinterCampaign 33.33%, SummerSale 33.34%/);
});

// ---- nothing to do / a flag that is already there ----------------------------------------------------------

test('everything already in FX and not running: no steps, ready', () => {
  const plan = planPageFlag(input({ fx: existing() }));
  assert.deepEqual(plan.steps, []);
  assert.equal(plan.status, 'ready');
  assert.deepEqual(plan.missing, []);
});

test('the flag on and the rule on: running', () => {
  const plan = planPageFlag(input({ fx: existing({ rulesetEnabled: true, rules: { [PAGE_RULE_KEY]: rule({ enabled: true }) } }) }));
  assert.equal(plan.status, 'running');
  assert.deepEqual(plan.steps, []);
});

test('the flag on but the rule off is not running', () => {
  const plan = planPageFlag(input({ fx: existing({ rulesetEnabled: true }) }));
  assert.equal(plan.status, 'ready');
});

test('a flag with no variable gets the variable first', () => {
  const plan = planPageFlag(input({ fx: existing({ variable: false }) }));
  assert.deepEqual(kinds(plan.steps), ['addVariable']);
  assert.equal(plan.status, 'needsSync');
});

test('a CMS variation added later: its FX variation, then the rule, with the split equal again', () => {
  const fx = existing({
    variations: ['off', 'WinterCampaign'],
    rules: { [PAGE_RULE_KEY]: rule({ variations: { off: 5000, WinterCampaign: 5000 } }) },
  });
  const plan = planPageFlag(input({ fx }));
  assert.equal(plan.status, 'needsSync');
  assert.deepEqual(kinds(plan.steps), ['addVariation', 'patchRuleset']);
  assert.deepEqual(plan.missing, ['SummerSale']);
  const ops = (plan.steps[1] as Extract<PlanStep, { kind: 'patchRuleset' }>).ops;
  assert.deepEqual(
    ops.map((op) => [op.op, op.path, op.op === 'add' ? (op.value as { percentage_included: number }).percentage_included : op.value]),
    [
      ['replace', `/rules/${PAGE_RULE_KEY}/variations/off/percentage_included`, 3333],
      ['replace', `/rules/${PAGE_RULE_KEY}/variations/WinterCampaign/percentage_included`, 3333],
      ['add', `/rules/${PAGE_RULE_KEY}/variations/SummerSale`, 3334],
    ],
  );
});

test('a split someone tuned by hand is kept: the new variation gets 0% and the notice says so', () => {
  const fx = existing({
    variations: ['off', 'WinterCampaign'],
    rules: { [PAGE_RULE_KEY]: rule({ variations: { off: 7000, WinterCampaign: 3000 } }) },
  });
  const plan = planPageFlag(input({ fx }));
  const ops = (plan.steps.at(-1) as Extract<PlanStep, { kind: 'patchRuleset' }>).ops;
  assert.deepEqual(ops.map((op) => op.op), ['add'], 'no replace: the existing shares stay');
  assert.equal((ops[0].value as { percentage_included: number }).percentage_included, 0);
  assert.match(plan.notices.join(' '), /0% of the traffic.*changed by hand/);
});

test('a RUNNING test is not touched at all: the missing variation is reported, no steps, status running', () => {
  const fx = existing({
    variations: ['off', 'WinterCampaign'],
    rulesetEnabled: true,
    rules: { [PAGE_RULE_KEY]: rule({ enabled: true, variations: { off: 5000, WinterCampaign: 5000 } }) },
  });
  const plan = planPageFlag(input({ fx }));
  assert.equal(plan.status, 'running');
  assert.deepEqual(plan.steps, [], 'not even the FX variation is added: the flag stays as it is');
  assert.match(plan.notices.join(' '), /is running.*stop the test in FX first/i);
  assert.deepEqual(plan.missing, ['SummerSale']);
});

test('a flag that already has its own A/B rule: its rules are left alone', () => {
  const own = rule({ key: 'hero_copy_test', variations: { off: 5000, variation_1: 5000 } });
  const plan = planPageFlag(input({ fx: existing({ rules: { hero_copy_test: own } }) }));
  assert.deepEqual(plan.steps, []);
  assert.equal(plan.ruleKey, 'hero_copy_test', 'Start would turn on the rule that is there');
  assert.match(plan.notices.join(' '), /already has its own A\/B rule \u201Chero_copy_test\u201D/);
  assert.equal(plan.status, 'ready');
});

// ---- names that cannot be mirrored ------------------------------------------------------------------------------

test('a CMS variation named "off" (any case) is not synced: FX keeps that name for the original page', () => {
  for (const name of ['off', 'Off', 'OFF']) {
    const plan = planPageFlag(input({ cmsVariations: [name, 'WinterCampaign'] }));
    assert.equal(plan.steps.filter((s) => s.kind === 'addVariation').length, 1, name);
    assert.match(plan.notices.join(' '), /reserves the name "off"/, name);
  }
});

test('only unusable names: nothing to sync', () => {
  const plan = planPageFlag(input({ cmsVariations: ['off', '!!!'] }));
  assert.equal(plan.status, 'noVariations');
  assert.deepEqual(plan.steps, []);
  assert.equal(plan.notices.length, 2);
});

test('two CMS names that become the same FX key: the second is reported, not synced', () => {
  const plan = planPageFlag(input({ cmsVariations: ['Winter Sale', 'Winter_Sale'] }));
  assert.equal(plan.steps.filter((s) => s.kind === 'addVariation').length, 1);
  assert.match(plan.notices.join(' '), /\u201CWinter_Sale\u201D is not synced|\u201CWinter_Sale\u201D .*same as \u201CWinter Sale\u201D/);
});

test('names are trimmed and listed once; blanks are ignored', () => {
  const plan = planPageFlag(input({ cmsVariations: [' WinterCampaign ', 'WinterCampaign', '  ', 'SummerSale'] }));
  assert.equal(plan.steps.filter((s) => s.kind === 'addVariation').length, 2);
});

test('no variations at all, or a page without a usable key', () => {
  assert.equal(planPageFlag(input({ cmsVariations: [] })).status, 'noVariations');
  const bad = planPageFlag(input({ pageKey: 'x' }));
  assert.equal(bad.status, 'invalid');
  assert.deepEqual(bad.steps, []);
});

// ---- the split --------------------------------------------------------------------------------------------------

test('equal shares always total 10000, the last one taking the rounding', () => {
  assert.deepEqual(equalSplit(2), [5000, 5000]);
  assert.deepEqual(equalSplit(3), [3333, 3333, 3334]);
  for (let n = 1; n <= 12; n++) assert.equal(equalSplit(n).reduce((a, b) => a + b, 0), 10000, `n=${n}`);
  assert.deepEqual(equalSplit(0), []);
});

test('"even" means equal up to rounding, so a hand-tuned split is told apart from one we made', () => {
  assert.equal(isEvenSplit([3333, 3333, 3334]), true);
  assert.equal(isEvenSplit(equalSplit(7)), true);
  assert.equal(isEvenSplit([5000, 5000]), true);
  assert.equal(isEvenSplit([7000, 3000]), false);
  assert.equal(isEvenSplit([]), false);
});
