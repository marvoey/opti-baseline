import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findVariationNames, type GraphReader } from '@/lib/cms/content';
import { CMS_VARIATION_VARIABLE, fxVariationKey, pageFlagKey, pageFlagsFor, type FxConfigLike } from '@/lib/fx/variant';

/** The names of the objects the preview panel creates in FX, how the site finds them again, and the Graph read of a page's variations. */

const PAGE_KEY = '880777d5a2824399b07e93e3ca70668e';

// ---- keys -------------------------------------------------------------------------------------------------------

test('the flag key is page_ plus the page key: 37 characters, FX-legal, the same in every spelling of the key', () => {
  assert.equal(pageFlagKey(PAGE_KEY), `page_${PAGE_KEY}`);
  assert.equal(pageFlagKey(PAGE_KEY).length, 37);
  assert.match(pageFlagKey(PAGE_KEY), /^[A-Za-z0-9_-]{1,64}$/);
  assert.equal(pageFlagKey('880777D5-A242-4399-B07E-93E3CA70668E'), 'page_880777d5a2424399b07e93e3ca70668e');
  assert.equal(pageFlagKey(` ${PAGE_KEY} `), `page_${PAGE_KEY}`);
});

test('a key that is not a page key makes no flag key', () => {
  for (const bad of ['', '   ', null, undefined, 'x', 'has space in it 123456', 'ünïcode-key-1234567', '../../etc', 'a'.repeat(60)]) {
    assert.equal(pageFlagKey(bad as string | null | undefined), '', String(bad));
  }
});

test('an FX variation key keeps the CMS name where FX allows it and uses "_" elsewhere', () => {
  assert.equal(fxVariationKey('WinterCampaign'), 'WinterCampaign');
  assert.equal(fxVariationKey('Winter-2026_a'), 'Winter-2026_a');
  assert.equal(fxVariationKey('Summer Sale!'), 'Summer_Sale_');
  assert.equal(fxVariationKey('  padded  '), 'padded');
  assert.equal(fxVariationKey('x'.repeat(80))?.length, 64);
});

test('"off" is reserved, and a name with no letter or digit has no key', () => {
  for (const name of ['off', 'OFF', ' Off ', '', '   ', '!!!', '--', '_']) assert.equal(fxVariationKey(name), null, JSON.stringify(name));
  assert.equal(fxVariationKey('a!'), 'a_', 'one letter is enough');
});

// ---- the site finds the page's own flag first ------------------------------------------------------------------------------

const datafile = (...flags: { key: string; variation?: string }[]): FxConfigLike => ({
  featuresMap: Object.fromEntries(
    flags.map((f) => [
      f.key,
      {
        key: f.key,
        variablesMap: { [CMS_VARIATION_VARIABLE]: {} },
        experimentRules: f.variation ? [{ variationsMap: { v: { variablesMap: { [CMS_VARIATION_VARIABLE]: { value: f.variation } } } } }] : [],
        deliveryRules: [],
      },
    ]),
  ),
});

test('the page\'s own flag wins and is the only one asked, even when another flag has the same variation name', () => {
  const config = datafile({ key: 'a_hand_made_test', variation: 'Variation1' }, { key: pageFlagKey(PAGE_KEY), variation: 'Variation1' });
  assert.deepEqual(pageFlagsFor(config, ['Variation1'], PAGE_KEY), [pageFlagKey(PAGE_KEY)]);
});

test('the page\'s own flag counts as soon as it is in the datafile, before its variations carry any name', () => {
  assert.deepEqual(pageFlagsFor(datafile({ key: pageFlagKey(PAGE_KEY) }), ['Variation1'], PAGE_KEY), [pageFlagKey(PAGE_KEY)]);
});

test('without the page\'s own flag, matching by variation name still works exactly as before', () => {
  const config = datafile({ key: 'hand_made_test', variation: 'Variation1' });
  assert.deepEqual(pageFlagsFor(config, ['Variation1'], PAGE_KEY), ['hand_made_test']);
  assert.deepEqual(pageFlagsFor(config, ['Variation1']), ['hand_made_test']);
});

test('another page\'s flag is not this page\'s', () => {
  const other = pageFlagKey('11111111111111111111111111111111');
  assert.deepEqual(pageFlagsFor(datafile({ key: other }), ['Variation1'], PAGE_KEY), []);
});

// ---- the page's published variations, from Graph --------------------------------------------------------------------------------

function fakeGraph(items: unknown) {
  const calls: { query: string; variables: unknown }[] = [];
  const client = {
    async request(query: string, variables: unknown) {
      calls.push({ query, variables });
      return items === undefined ? undefined : { _Content: { items } };
    },
  };
  return { client: client as unknown as GraphReader, calls };
}

test('variation names: each once, sorted, with the original (no name) and blanks left out', async () => {
  const { client } = fakeGraph([
    { _metadata: { variation: 'WinterCampaign' } },
    { _metadata: { variation: null } },
    { _metadata: { variation: '' } },
    { _metadata: { variation: 'SummerSale' } },
    { _metadata: { variation: 'WinterCampaign' } },
    { _metadata: null },
    { _metadata: { variation: ' Autumn ' } },
  ]);
  assert.deepEqual(await findVariationNames(client, PAGE_KEY), ['Autumn', 'SummerSale', 'WinterCampaign']);
});

test('variation names: asks Graph for the page by key, published only, with every variation included', async () => {
  const { client, calls } = fakeGraph([]);
  await findVariationNames(client, PAGE_KEY);
  assert.deepEqual(calls[0].variables, { key: PAGE_KEY });
  assert.match(calls[0].query, /key: \{ eq: \$key \}/);
  assert.match(calls[0].query, /status: \{ eq: "Published" \}/);
  assert.match(calls[0].query, /variation: \{ include: ALL \}/);
});

test('variation names: an empty or missing answer is an empty list', async () => {
  assert.deepEqual(await findVariationNames(fakeGraph([]).client, PAGE_KEY), []);
  assert.deepEqual(await findVariationNames(fakeGraph(undefined).client, PAGE_KEY), []);
});
