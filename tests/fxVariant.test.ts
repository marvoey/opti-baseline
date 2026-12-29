import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFxConfig } from '@/lib/fx/config';
import {
  CMS_VARIATION_VARIABLE,
  isDefaultVariantKey,
  pageFlagsFor,
  pickPageVariation,
  pickVariant,
  variantKeyOf,
  type FxConfigLike,
} from '@/lib/fx/variant';
import { isVisitorId, newVisitorId, visitorFromCookie } from '@/lib/fx/visitor';

/** The pure rules of lib/fx: settings, the visitor ID, and from an FX decision to the content to show. */

const decision = (enabled: boolean, variationKey: string | null, variable?: string) => ({
  enabled,
  variationKey,
  variables: variable === undefined ? {} : { [CMS_VARIATION_VARIABLE]: variable },
});

// ---- settings ------------------------------------------------------------------------------------

test('config: no SDK key means FX is off, whatever else is set', () => {
  assert.equal(readFxConfig({}), null);
  assert.equal(readFxConfig({ OPTIMIZELY_FX_SDK_KEY: '   ', OPTIMIZELY_FX_DATAFILE_ACCESS_TOKEN: 'token' }), null);
});

test('config: values are trimmed and blanks are left out', () => {
  assert.deepEqual(readFxConfig({ OPTIMIZELY_FX_SDK_KEY: ' abc ', OPTIMIZELY_FX_DATAFILE_ACCESS_TOKEN: '' }), {
    sdkKey: 'abc',
    datafileAccessToken: undefined,
  });
  assert.deepEqual(readFxConfig({ OPTIMIZELY_FX_SDK_KEY: 'abc', OPTIMIZELY_FX_DATAFILE_ACCESS_TOKEN: ' t ' })?.datafileAccessToken, 't');
});

// ---- visitor ID ----------------------------------------------------------------------------------

test('visitor: a new ID is 32 hex characters, and different every time', () => {
  const a = newVisitorId();
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.notEqual(a, newVisitorId());
  assert.equal(isVisitorId(a), true);
});

test('visitor: a valid cookie is kept; a missing, short, long or odd one is replaced', () => {
  assert.deepEqual(visitorFromCookie('abcdef1234567890'), { id: 'abcdef1234567890', isNew: false });
  for (const bad of [undefined, '', 'short', 'x'.repeat(65), 'has space 1234', '<script>12345</script>']) {
    const v = visitorFromCookie(bad);
    assert.equal(v.isNew, true, String(bad));
    assert.equal(isVisitorId(v.id), true);
  }
});

// ---- decision -> key ---------------------------------------------------------------------------------

test('decision: the cms-saas-content-variation variable names the variation', () => {
  assert.equal(variantKeyOf(decision(true, 'variation_1', 'WinterCampaign')), 'WinterCampaign');
});

test('decision: without the variable (or with it blank), the FX variation key is used', () => {
  assert.equal(variantKeyOf(decision(true, 'WinterCampaign')), 'WinterCampaign');
  assert.equal(variantKeyOf(decision(true, 'WinterCampaign', '  ')), 'WinterCampaign');
});

test('decision: a flag that is off, no decision, or a default-like key all mean "the default"', () => {
  assert.equal(variantKeyOf(decision(false, 'off', 'WinterCampaign')), null);
  assert.equal(variantKeyOf(null), null);
  assert.equal(variantKeyOf(undefined), null);
  for (const key of ['Original', 'original', 'default', 'off', '']) {
    assert.equal(variantKeyOf(decision(true, 'v', key || undefined)), key === '' ? 'v' : null, key);
  }
  assert.equal(variantKeyOf(decision(true, null)), null);
});

test('decision: keys stay case-sensitive, as CMS variation names are', () => {
  assert.equal(variantKeyOf(decision(true, 'x', 'wintercampaign')), 'wintercampaign');
  assert.equal(isDefaultVariantKey(' Default '), true);
  assert.equal(isDefaultVariantKey('WinterCampaign'), false);
});

// ---- key -> slot variant ---------------------------------------------------------------------------------

const v = (VariationKey: string | null, id: string) => ({ VariationKey, id });

test('slot: the variant whose key matches exactly', () => {
  const variants = [v('', 'default'), v('A', 'a'), v('B', 'b')];
  assert.equal(pickVariant(variants, 'B')?.id, 'b');
  assert.equal(pickVariant(variants, 'b')?.id, 'default', 'case-sensitive');
});

test('slot: no key, or an unknown key, shows the default variant wherever it is in the list', () => {
  const variants = [v('A', 'a'), v('default', 'default'), v('B', 'b')];
  assert.equal(pickVariant(variants, null)?.id, 'default');
  assert.equal(pickVariant(variants, 'Z')?.id, 'default');
  assert.equal(pickVariant([v('A', 'a'), v(null, 'empty')], undefined)?.id, 'empty');
});

test('slot: no default variant at all falls back to the first; no variants is undefined', () => {
  assert.equal(pickVariant([v('A', 'a'), v('B', 'b')], 'Z')?.id, 'a');
  assert.equal(pickVariant([], 'A'), undefined);
});

test('slot: keys are trimmed on the CMS side', () => {
  assert.equal(pickVariant([v('', 'default'), v(' A ', 'a')], 'A')?.id, 'a');
});

// ---- key -> page variation -------------------------------------------------------------------------------

const p = (variation: string | null, id: string) => ({ _metadata: { variation }, id });

test('page: the variation whose name matches, else the original', () => {
  const original = p(null, 'original');
  const variations = [p('WinterCampaign', 'winter'), p('Summer', 'summer')];
  assert.equal(pickPageVariation(original, variations, 'Summer').id, 'summer');
  assert.equal(pickPageVariation(original, variations, 'Unknown').id, 'original');
  assert.equal(pickPageVariation(original, variations, null).id, 'original');
  assert.equal(pickPageVariation(original, [], 'Summer').id, 'original');
});

// ---- page -> the flags that can pick one of its variations ----------------------------------------------------

/** A datafile as the SDK's getOptimizelyConfig() shows it, cut down to what pageFlagsFor reads. */
const variation = (value?: string) => ({ variablesMap: value === undefined ? {} : { [CMS_VARIATION_VARIABLE]: { value } } });
const flag = (key: string, opts: { variable?: boolean; experiment?: (string | undefined)[]; delivery?: (string | undefined)[] }) => ({
  key,
  variablesMap: opts.variable === false ? {} : { [CMS_VARIATION_VARIABLE]: { value: '' } },
  experimentRules: opts.experiment ? [{ variationsMap: Object.fromEntries(opts.experiment.map((v, i) => [`v${i}`, variation(v)])) }] : [],
  deliveryRules: opts.delivery ? [{ variationsMap: Object.fromEntries(opts.delivery.map((v, i) => [`d${i}`, variation(v)])) }] : [],
});
const datafile = (...flags: ReturnType<typeof flag>[]): FxConfigLike => ({ featuresMap: Object.fromEntries(flags.map((f) => [f.key, f])) });

test('page flags: each page finds its own flag through its own variation names (no setting in the app)', () => {
  const config = datafile(
    flag('offer_page_test', { experiment: ['', 'OfferWinter', 'OfferSummer'] }),
    flag('pricing_page_test', { experiment: ['', 'PricingAnnual'] }),
  );
  assert.deepEqual(pageFlagsFor(config, ['OfferWinter', 'OfferSummer']), ['offer_page_test']);
  assert.deepEqual(pageFlagsFor(config, ['PricingAnnual']), ['pricing_page_test']);
  assert.deepEqual(pageFlagsFor(config, ['SomethingElse']), []);
});

test('page flags: one matching name is enough, and a targeted delivery counts as well as an A/B test', () => {
  const config = datafile(flag('offer_rollout', { delivery: ['OfferWinter'] }));
  assert.deepEqual(pageFlagsFor(config, ['OfferWinter', 'NotInFxYet']), ['offer_rollout']);
});

test('page flags: a flag without the cms-saas-content-variation variable is never a page flag', () => {
  const config = datafile(flag('checkout_redesign', { variable: false, experiment: ['OfferWinter'] }));
  assert.deepEqual(pageFlagsFor(config, ['OfferWinter']), []);
});

test('page flags: names are exact (case-sensitive, trimmed on the FX side); empty values match nothing', () => {
  const config = datafile(flag('offer_page_test', { experiment: [' OfferWinter ', '', undefined] }));
  assert.deepEqual(pageFlagsFor(config, ['OfferWinter']), ['offer_page_test']);
  assert.deepEqual(pageFlagsFor(config, ['offerwinter']), []);
  assert.deepEqual(pageFlagsFor(config, ['']), []);
});

test('page flags: two flags sharing a name are both returned, sorted, so the choice is stable', () => {
  const config = datafile(flag('z_test', { experiment: ['Variation1'] }), flag('a_test', { experiment: ['Variation1'] }));
  assert.deepEqual(pageFlagsFor(config, ['Variation1']), ['a_test', 'z_test']);
});

test('page flags: no datafile or no variation names means no flags', () => {
  assert.deepEqual(pageFlagsFor(null, ['OfferWinter']), []);
  assert.deepEqual(pageFlagsFor(datafile(flag('offer_page_test', { experiment: ['OfferWinter'] })), []), []);
});
