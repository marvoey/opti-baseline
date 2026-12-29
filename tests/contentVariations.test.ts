import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, type ReactElement } from 'react';
import { findPage, pageVariations, type CmsContent, type GraphReader } from '@/lib/cms/content';
import StdPersonalized, { STD_PERSONALIZED_BLOCK_TYPES, StdPersonalizedContentType, StdVariantItemContentType } from '@/cms/StdPersonalized';

/**
 * Option B: a page found by path with its CMS variations (lib/cms/content.ts).
 * Option A: what the StdPersonalized block draws for a decision (the decision itself needs a request and the
 * FX SDK, so it is not made here: lib/fx/PersonalizedSlot.tsx passes it in as variantKey).
 */

const SITE = { origin: 'https://acme.example.com', defaultLocale: 'en' };
const EN = { key: 'en', routeSegment: '' };

const item = (variation: string | null, name: string): CmsContent => ({
  __typename: 'BlankExperience',
  _metadata: { key: 'k1', locale: 'en', displayName: name, variation },
});

function fakeClient(byPath: Record<string, CmsContent[]>) {
  const calls: { path: string; options: unknown }[] = [];
  const client = {
    async getContentByPath(path: string, options?: unknown) {
      calls.push({ path, options });
      return byPath[path] ?? [];
    },
    async getContent() {
      return null;
    },
    async request() {
      throw new Error('not used');
    },
  };
  return { client: client as unknown as GraphReader, calls };
}

// ---- option B: page variations ---------------------------------------------------------------------------------

test('page variations: asked for, the path query includes every variation and the original is returned', async () => {
  const original = item(null, 'Original');
  const winter = item('WinterCampaign', 'Winter');
  const { client, calls } = fakeClient({ '/offer/': [winter, original] });
  const page = await findPage(client, SITE, EN, ['offer'], { variations: true });
  assert.equal(page, original, 'the original, even when Graph lists a variation first');
  assert.deepEqual(pageVariations(page!), [winter]);
  assert.deepEqual(calls, [{ path: '/offer/', options: { host: SITE.origin, variation: { include: 'ALL' } } }]);
});

test('page variations: not asked for, the query is exactly what it was before FX (no variation option)', async () => {
  const original = item(null, 'Original');
  const { client, calls } = fakeClient({ '/offer/': [original] });
  const page = await findPage(client, SITE, EN, ['offer']);
  assert.equal(page, original);
  assert.deepEqual(pageVariations(page!), []);
  assert.deepEqual(calls, [{ path: '/offer/', options: { host: SITE.origin } }]);
});

test('page variations: a page without variations has none, and an empty variation name counts as the original', async () => {
  const original = item('', 'Original');
  const { client } = fakeClient({ '/offer/': [original] });
  const page = await findPage(client, SITE, EN, ['offer'], { variations: true });
  assert.equal(page, original);
  assert.deepEqual(pageVariations(page!), []);
});

test('page variations: only variations at a path and no original is not a page (never show a variation by accident)', async () => {
  const { client, calls } = fakeClient({ '/offer/': [item('WinterCampaign', 'Winter')] });
  assert.equal(await findPage(client, SITE, EN, ['offer'], { variations: true }), null);
  assert.deepEqual(calls.map((c) => c.path), ['/offer/', '/en/offer/'], 'then the prefixed path, as for any miss');
});

// ---- option A: the slot ----------------------------------------------------------------------------------------

type Def = { key: string; compositionBehaviors?: string[]; mayContainTypes?: string[]; properties: Record<string, { type: string; allowedTypes?: string[]; items?: { contentType?: { key: string } } }> };
const slotDef = StdPersonalizedContentType as unknown as Def;
const variantDef = StdVariantItemContentType as unknown as Def;

test('slot type: follows the Std rules (array means section only, mayContainTypes empty, item has no behaviour)', () => {
  assert.deepEqual(slotDef.compositionBehaviors, ['sectionEnabled']);
  assert.deepEqual(slotDef.mayContainTypes, []);
  assert.deepEqual(variantDef.mayContainTypes, []);
  assert.equal(variantDef.compositionBehaviors, undefined);
  assert.equal(slotDef.properties.Variants.items?.contentType?.key, 'StdVariantItem');
});

test('slot type: a variant holds one of the core blocks, never another slot', () => {
  assert.deepEqual(variantDef.properties.Block.allowedTypes, STD_PERSONALIZED_BLOCK_TYPES);
  assert.equal(STD_PERSONALIZED_BLOCK_TYPES.includes('StdPersonalized'), false);
});

const hero = { __typename: 'StdHero', Headline: 'Default hero' };
const heroA = { __typename: 'StdHero', Headline: 'Hero for A' };
const cta = { __typename: 'StdCtaBand', Heading: 'CTA for B' };
const slot = (extra: object = {}) => ({
  FlagKey: 'hero_test',
  Variants: [
    { VariationKey: '', Block: hero },
    { VariationKey: 'A', Block: heroA },
    { VariationKey: 'B', Block: cta },
  ],
  ...extra,
});

/** StdPersonalized returns React elements; the nested blocks are <OptimizelyComponent content=...> (async), so they are inspected, not rendered. */
const draw = (content: object, variantKey?: string | null) =>
  StdPersonalized({ content: content as never, variantKey }) as ReactElement<{ children?: unknown; 'data-variant'?: string }> | null;
const blocksIn = (node: unknown): unknown[] => {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(blocksIn);
  const el = node as ReactElement<{ content?: unknown; children?: unknown }>;
  if (el.props && 'content' in el.props && (el.props.content as { __typename?: string })?.__typename) return [el.props.content];
  return blocksIn(el.props?.children);
};

test('slot: the visitor sees the variant FX picked, and only that one', () => {
  const el = draw(slot(), 'B');
  assert.deepEqual(blocksIn(el), [cta]);
  assert.equal(el?.props['data-variant'], 'B');
});

test('slot: no decision (FX off, flag off, error) or an unknown key shows the default', () => {
  assert.deepEqual(blocksIn(draw(slot(), null)), [hero]);
  assert.deepEqual(blocksIn(draw(slot())), [hero]);
  assert.deepEqual(blocksIn(draw(slot(), 'Z')), [hero]);
  assert.equal(draw(slot(), null)?.props['data-variant'], 'default');
});

test('slot: in the editor every variant is shown, whatever was decided', () => {
  const el = draw(slot({ __context: { edit: true } }), 'B');
  assert.deepEqual(blocksIn(el), [hero, heroA, cta]);
});

test('slot: no variants, or a chosen variant with no block, draws nothing', () => {
  assert.equal(draw({ FlagKey: 'x', Variants: [] }, null), null);
  assert.equal(draw({ FlagKey: 'x', Variants: [{ VariationKey: 'A', Block: null }] }, 'A'), null);
});

test('slot: rendering it does not need React to resolve the nested blocks', () => {
  assert.ok(createElement(StdPersonalized as never, { content: slot() }));
});
