import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BlankExperienceContentType } from '@/cms/BlankExperience';
import { stdContentTypes, stdDisplayTemplates } from '@/cms/stdRegistry';
import { deterministicKey } from '../scripts/lib/cms-api.mjs';
import { assetKey } from '../scripts/lib/assets-core.mjs';
import {
  buildPage,
  decidePage,
  hashPage,
  makeContext,
  missingDefinitions,
  nodesToSections,
  normRoute,
  orderPages,
  pageKey,
  parentOf,
  parsePageSpec,
  parseRef,
  parseState,
  serialiseState,
  specFromVersion,
  stableStringify,
  stateKey,
  unwrapProps,
} from '../scripts/lib/pages-core.mjs';
import stored from './fixtures/stdBlocksStoredVersion.json';

/**
 * cms:pages (scripts/cms-pages.mjs): the spec, its validation, the request body, the safeguards and --pull. The
 * checks run against the content types and display templates defined in cms/ (the same definitions the CMS
 * holds), and the round trip uses a page as the CMS stored it (tests/fixtures/stdBlocksStoredVersion.json).
 */

const START = '6791bf6933aa4708ae9245f1c23f17fa';
const typeMap = new Map<string, unknown>([...(stdContentTypes as unknown as { key: string }[]), BlankExperienceContentType as unknown as { key: string }].map((t) => [t.key, t]));
const tplMap = new Map<string, unknown>((stdDisplayTemplates as unknown as { key: string }[]).map((t) => [t.key, t]));
const ASSETS = { hero: assetKey('b16ae945da1e4462ad626a3f435d79c3', null, 'hero'), 'card-1': assetKey('b16ae945da1e4462ad626a3f435d79c3', 'Cards', 'card-1') };

const ctx = (extra: object = {}) =>
  makeContext({ typeDef: (k: string) => typeMap.get(k), templateDef: (k: string) => tplMap.get(k), assets: ASSETS, startKey: START, ...extra });
const spec = (raw: object) => {
  const r = parsePageSpec(raw, 'en');
  assert.deepEqual(r.problems, []);
  return r.spec!;
};
const build = (raw: object, extra: object = {}) => buildPage(spec(raw), ctx(extra));
const hero = (props: object = {}, settings: object = {}) => ({ type: 'StdHero', properties: { Headline: 'Hi', ...props }, settings });

// ---- routes and keys ----------------------------------------------------------------------------------------

test('routes: slashes are trimmed, "/" is the start page, anything odd is refused', () => {
  assert.equal(normRoute('/pricing/'), 'pricing');
  assert.equal(normRoute('solutions/retail'), 'solutions/retail');
  assert.equal(normRoute('/'), '');
  assert.equal(normRoute(''), '');
  for (const bad of ['Pricing', 'a b', 'a//b', '../x', 'a/.b', 7, null]) assert.equal(normRoute(bad as string), null, String(bad));
});

test('keys: the start page for "/", otherwise derived from the start page and the route (as the earlier hand-made script did)', () => {
  assert.equal(pageKey(START, ''), START);
  assert.equal(pageKey(START, 'std-blocks'), deterministicKey('page', START, 'std-blocks'));
  assert.notEqual(pageKey(START, 'a'), pageKey('0'.repeat(32), 'a'), 'another site gets other keys');
  assert.equal(pageKey(START.toUpperCase(), 'a'), pageKey(START, 'a'));
});

// ---- the spec -----------------------------------------------------------------------------------------------

test('spec: the smallest page, defaults filled in', () => {
  const s = spec({ route: '/pricing/', name: 'Pricing', sections: [{ type: 'StdHero' }, { type: 'StdCtaBand', name: 'Band' }] });
  assert.equal(s.route, 'pricing');
  assert.equal(s.locale, 'en');
  assert.deepEqual(s.sections.map((x: { name: string }) => x.name), ['Hero', 'Band'], 'the name defaults to the type without Std');
  assert.equal(spec({ route: '/', sections: [{ type: 'StdHero' }] }).home, true, 'the start page needs no name');
});

test('spec: structural mistakes are all named', () => {
  const p = parsePageSpec({
    route: 'Bad Route', name: '', locale: 'english', key: 'xyz', parent: 'nonsense', bogus: 1, properties: [],
    sections: [{ type: 'StdHero', settings: { a: 1 }, extra: true }, 'text', { type: 'no spaces allowed' }],
  }).problems.join('\n');
  for (const re of [/unknown key "bogus"/, /"route" must be/, /"name" must be text/, /"locale"/, /"key" must be 32 hex/, /"parent" must be/, /"properties" must be an object/, /unknown key "extra"/, /"settings" must be an object of choices/, /sections\[1\]: must be an object/, /"type" must be a content type key/]) {
    assert.match(p, re);
  }
  assert.match(parsePageSpec({ route: 'a', name: 'A' }).problems.join(), /"sections" must be a non-empty list/);
  assert.match(parsePageSpec({ route: '/', parent: 'page:x', sections: [{ type: 'StdHero' }] }).problems.join(), /start page has no parent/);
  assert.match(parsePageSpec([]).problems[0], /JSON object/);
});

test('order: the start page first, parents before children', () => {
  const pages = ['solutions/retail', 'pricing', '', 'solutions'].map((route) => ({ route, locale: 'en' }));
  assert.deepEqual(orderPages(pages).map((p: { route: string }) => p.route), ['', 'pricing', 'solutions', 'solutions/retail']);
});

test('parents: derived from the route, or named, or the start page', () => {
  assert.equal(parentOf(spec({ route: 'pricing', name: 'P', sections: [{ type: 'StdHero' }] }), START)!.key, START);
  const nested = parentOf(spec({ route: 'solutions/retail', name: 'R', sections: [{ type: 'StdHero' }] }), START)!;
  assert.equal(nested.route, 'solutions');
  assert.equal(nested.key, pageKey(START, 'solutions'));
  assert.equal(parentOf(spec({ route: 'x', name: 'X', parent: 'page:solutions', sections: [{ type: 'StdHero' }] }), START)!.key, pageKey(START, 'solutions'));
  assert.equal(parentOf(spec({ route: 'x', name: 'X', parent: 'A'.repeat(32), sections: [{ type: 'StdHero' }] }), START)!.key, 'a'.repeat(32));
  assert.equal(parentOf(spec({ route: '/', sections: [{ type: 'StdHero' }] }), START), null);
});

test('references: assets, pages and raw keys', () => {
  assert.deepEqual(parseRef('asset:hero-1'), { kind: 'asset', id: 'hero-1' });
  assert.deepEqual(parseRef('page:/pricing/'), { kind: 'page', route: 'pricing' });
  assert.deepEqual(parseRef('page:/'), { kind: 'page', route: '' });
  assert.deepEqual(parseRef('page:Bad Route'), { kind: 'page', route: null });
  assert.deepEqual(parseRef(`cms://content/${'A'.repeat(32)}`), { kind: 'cms', key: 'a'.repeat(32) });
  for (const no of ['asset:Hero', 'https://x.com', 'cms://content/short', 7, null]) assert.equal(parseRef(no as string), null, String(no));
});

// ---- building a page ----------------------------------------------------------------------------------------

test('build: a hero with a link and an image becomes the CMS shape', () => {
  const r = build({ route: 'pricing', name: 'Pricing', properties: { MetaTitle: 'Pricing | Demo' }, sections: [hero({ PrimaryCta: { url: 'https://example.com', text: 'Go', target: '_blank' }, Image: 'asset:hero', ImageAlt: 'A view' }, { background: 'dark', layout: 'centered' })] });
  assert.deepEqual(r.problems, []);
  assert.equal(r.page.key, pageKey(START, 'pricing'));
  assert.equal(r.page.routeSegment, 'pricing');
  assert.deepEqual(r.page.properties, { MetaTitle: { value: 'Pricing | Demo' } });
  const [node] = r.page.composition.nodes;
  assert.equal(node.nodeType, 'component');
  assert.deepEqual(node.displaySettings, { displayTemplate: 'StdHeroStyles', settings: { background: 'dark', layout: 'centered' } });
  assert.deepEqual(node.component.properties.PrimaryCta, { value: { url: 'https://example.com', text: 'Go', target: '_blank' } });
  assert.deepEqual(node.component.properties.Image, { value: `cms://content/${ASSETS.hero}` }, 'an image is its key as a cms:// reference');
  assert.deepEqual(r.page.composition.nodeType, 'experience');
  assert.deepEqual(r.page.composition.layoutType, 'outline');
});

test('build: the start page keeps its route, other pages nest by route', () => {
  const home = build({ route: '/', sections: [hero()] });
  assert.equal(home.page.key, START);
  assert.equal(home.page.routeSegment, undefined);
  assert.equal(build({ route: 'solutions/retail', name: 'Retail', sections: [hero()] }).page.routeSegment, 'retail');
  assert.equal(build({ route: 'x', name: 'X', key: 'B'.repeat(32), sections: [hero()] }).page.key, 'b'.repeat(32), 'an editor-made page keeps its own key');
});

test('build: lists of items, rich text and unset values', () => {
  const r = build({
    route: 'faq', name: 'FAQ',
    sections: [
      hero(),
      { type: 'StdFaq', properties: { Heading: 'Q&A', Items: [{ Question: 'Why?', Answer: '<p>Because <strong>so</strong>.</p>' }, { Question: 'How?' }] } },
      { type: 'StdCardGrid', properties: { Cards: [{ Title: 'A', Image: 'asset:card-1', Link: { url: 'page:/', text: 'Home' } }], Intro: null } },
    ],
  });
  assert.deepEqual(r.problems, []);
  const faq = r.page.composition.nodes[1].component.properties.Items.value;
  assert.deepEqual(faq[0], { properties: { Question: { value: 'Why?' }, Answer: { value: { html: '<p>Because <strong>so</strong>.</p>' } } } });
  assert.deepEqual(faq[1], { properties: { Question: { value: 'How?' } } }, 'a field left out stays unset');
  const card = r.page.composition.nodes[2].component.properties;
  assert.equal(card.Intro, undefined, 'null means unset');
  assert.equal(card.Cards.value[0].properties.Link.value.url, `cms://content/${START}`, 'page:/ is the start page');
  assert.equal(card.Cards.value[0].properties.Image.value, `cms://content/${ASSETS['card-1']}`);
});

test('build: links to pages use the explicit key of a page an editor made', () => {
  const key = 'c'.repeat(32);
  const r = build({ route: 'a', name: 'A', sections: [hero({ PrimaryCta: { url: 'page:std-blocks', text: 'Go' } })] }, { routeKeys: { 'std-blocks': key }, knownRoutes: new Set(['std-blocks']) });
  assert.equal(r.page.composition.nodes[0].component.properties.PrimaryCta.value.url, `cms://content/${key}`);
  assert.deepEqual(r.warnings, []);
  const unknown = build({ route: 'a', name: 'A', sections: [hero({ PrimaryCta: { url: 'page:elsewhere', text: 'Go' } })] });
  assert.match(unknown.warnings.join(), /page:elsewhere is not in site\/pages/);
  assert.deepEqual([...unknown.page.pageRefs], ['elsewhere']);
});

const problems = (raw: object) => build(raw).problems.join('\n');
const page = (section: object, extra: object = {}) => ({ route: 'p', name: 'P', sections: [section], ...extra });

test('validation: an unknown field says which fields exist', () => {
  assert.match(problems(page(hero({ Subttext: 'x' }))), /StdHero has no property "Subttext" \(it has: BlockWidth, Eyebrow, Headline/);
  assert.match(problems(page({ type: 'StdFaq', properties: { Items: [{ Nope: 1 }] } })), /StdFaqItem has no property "Nope"/);
});

test('validation: wrong shapes are named with where they are', () => {
  assert.match(problems(page(hero({ Headline: 5 }))), /sections\[0\] StdHero\.Headline: expected text, got a number/);
  assert.match(problems(page(hero({ PrimaryCta: 'https://x.com' }))), /PrimaryCta: a link is \{ "url"/);
  assert.match(problems(page(hero({ PrimaryCta: { text: 'x' } }))), /a link needs a "url"/);
  assert.match(problems(page(hero({ PrimaryCta: { url: 'https://x.com', target: 'popup' } }))), /target: must be one of _blank/);
  assert.match(problems(page(hero({ PrimaryCta: { url: 'ftp://x', text: 'x' } }))), /is not a web address, mailto:, tel:/);
  assert.match(problems(page(hero({ PrimaryCta: { url: 'https://x.com', colour: 'red' } }))), /a link has url, text, target and title, not "colour"/);
  assert.match(problems(page(hero({ Image: 'hero.jpg' }))), /expected asset:<id>, page:<route> or cms:\/\/content\/<key>, got "hero\.jpg"/);
  assert.match(problems(page(hero({ Image: 'asset:missing' }))), /asset:missing is not in site\/assets\.json/);
  assert.match(problems(page(hero({ BlockWidth: 'huge' }))), /"huge" is not one of full, medium, narrow/);
  assert.match(problems(page(hero({ VideoUrl: 'video.mp4' }))), /not a complete web address/);
  assert.match(problems(page({ type: 'StdFaq', properties: { Items: 'text' } })), /expected a list, got a string/);
  assert.match(problems(page({ type: 'StdFaq', properties: { Items: [{ Question: 'Q', Answer: '<p>a</p>\n<p>b</p>' }] } })), /one continuous HTML string/);
  assert.match(problems(page({ type: 'StdFaq', properties: { Items: [{ Question: 'Q', Answer: { html: '<p>a</p>' } }] } })), /rich text is one HTML string, got an object/);
  assert.match(problems(page(hero(), { properties: { HideFromMenu: 'yes' } })), /properties\.HideFromMenu: expected true or false/);
});

test('validation: a link to a path warns (it resolves on the CMS default site), a mailto or an anchor is fine', () => {
  const r = build(page(hero({ PrimaryCta: { url: '/pricing/', text: 'P' }, SecondaryCta: { url: 'mailto:a@b.co', text: 'M' } })));
  assert.deepEqual(r.problems, []);
  assert.match(r.warnings.join(), /"\/pricing\/" is a path: the CMS resolves it on its default site/);
  assert.deepEqual(build(page(hero({ PrimaryCta: { url: '#form', text: 'F' } }))).problems, []);
});

test('validation: style choices come from the display template', () => {
  assert.match(problems(page(hero({}, { background: 'darkk' }))), /"darkk" is not a choice of StdHeroStyles\.background \(choices: light, muted, brand, dark\)/);
  assert.match(problems(page(hero({}, { columns: 'col3' }))), /StdHeroStyles has no setting "columns" \(it has: background, layout, height\)/);
  assert.match(problems(page({ type: 'StdHero', template: 'NoSuchStyles' })), /display template "NoSuchStyles" does not exist/);
});

test('validation: only sections can be on a page, and the type has to exist', () => {
  assert.match(problems(page({ type: 'StdFaqItem' })), /StdFaqItem cannot be a section of a page/);
  assert.match(problems(page({ type: 'Nonesuch' })), /content type "Nonesuch" does not exist in the CMS/);
});

test('validation: one hero is the one h1 (warned, not forbidden)', () => {
  assert.match(build(page({ type: 'StdCtaBand', properties: {} })).warnings.join(), /no StdHero section/);
  assert.match(build({ route: 'p', name: 'P', sections: [hero(), hero()] }).warnings.join(), /2 StdHero sections/);
  assert.deepEqual(build(page(hero())).warnings, []);
});

test('the whole Std library builds from a spec, and the result is what the CMS stored (round trip)', () => {
  const nodes = stored.composition.nodes as { nodeType: string; displayName: string; displaySettings: object; component: { contentType: string; properties: object } }[];
  const maps = { assetIds: {}, routes: {} };
  const { spec: pulled, unsupported } = specFromVersion({
    version: { ...stored, locale: 'en' }, route: 'std-blocks', key: '36967aa6a971eea6bba9113facedbb52', derivedKey: pageKey(START, 'std-blocks'), resolved: new Map(), maps,
  });
  assert.deepEqual(unsupported, []);
  assert.equal(pulled.key, '36967aa6a971eea6bba9113facedbb52', 'a key that is not the derived one is written out');
  assert.deepEqual(pulled.sections.map((s: { type: string }) => s.type), ['StdHero', 'StdFeatureList', 'StdCardGrid', 'StdFaq', 'StdCtaBand']);
  assert.ok(!('template' in pulled.sections[0]), 'the default template is left out of the file');

  const rebuilt = buildPage(spec(pulled), ctx());
  assert.deepEqual(rebuilt.problems, [], 'what the CMS holds passes every check');
  const rebuiltNodes = rebuilt.page.composition.nodes;
  assert.equal(rebuiltNodes.length, nodes.length);
  rebuiltNodes.forEach((n: { displayName: string; displaySettings: object; component: object }, i: number) => {
    assert.equal(n.displayName, nodes[i].displayName);
    assert.deepEqual(n.displaySettings, nodes[i].displaySettings);
    // The CMS stores unset list-item fields as {}; those are the only difference, and they mean "not set".
    const clean = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) && !Object.keys(x).length ? undefined : x)));
    assert.deepEqual(clean(n.component), clean(nodes[i].component), `section ${i + 1} (${nodes[i].component.contentType})`);
  });
});

// ---- --pull helpers -----------------------------------------------------------------------------------------

test('unwrap: links, rich text, lists and references go back to plain values, unset values are dropped', () => {
  const maps = { assetIds: { [ASSETS.hero]: 'hero' }, routes: { [START]: '', [pageKey(START, 'pricing')]: 'pricing' } };
  const props = unwrapProps(
    {
      Headline: { value: 'Hi' },
      Image: { value: `cms://content/${ASSETS.hero}` },
      Other: { value: `cms://content/${'d'.repeat(32)}` },
      PrimaryCta: { value: { url: `cms://content/${pageKey(START, 'pricing')}`, text: 'Pricing', target: '_blank' } },
      Back: { value: { url: `cms://content/${START}`, text: 'Home' } },
      Body: { value: { html: '<p>x</p>' } },
      Items: { value: [{ properties: { Title: { value: 'A' }, Image: {}, Link: {} } }] },
      Empty: {},
      NoItems: { value: [] },
    },
    maps,
  );
  assert.deepEqual(props, {
    Headline: 'Hi',
    Image: 'asset:hero',
    Other: `cms://content/${'d'.repeat(32)}`,
    PrimaryCta: { url: 'page:pricing', text: 'Pricing', target: '_blank' },
    Back: { url: 'page:/', text: 'Home' },
    Body: '<p>x</p>',
    Items: [{ Title: 'A' }],
  });
});

test('pull: blocks an editor saved are followed through their references; rows and columns are refused, not lost', () => {
  const key = 'e'.repeat(32);
  const resolved = new Map([[key, { contentType: 'StdCtaBand', properties: { Heading: { value: 'Talk' } } }]]);
  const nodes = [
    { nodeType: 'component', displayName: 'Band', displaySettings: { displayTemplate: 'StdCtaBandStyles', settings: { background: 'brand' } }, component: { reference: `cms://content/${key}` } },
    { nodeType: 'section', displayName: 'Grid', nodes: [] },
    { nodeType: 'component', displayName: 'Gone', component: { reference: `cms://content/${'f'.repeat(32)}` } },
  ];
  const { sections, unsupported } = nodesToSections(nodes, resolved, { assetIds: {}, routes: {} });
  assert.deepEqual(sections, [{ type: 'StdCtaBand', name: 'Band', settings: { background: 'brand' }, properties: { Heading: 'Talk' } }]);
  assert.equal(unsupported.length, 2);
  assert.match(unsupported[0], /node 2 "Grid" is a section/);
  assert.match(unsupported[1], /could not be read/);
});

// ---- what to do with a page ---------------------------------------------------------------------------------

const v = (over: object = {}) => ({ version: '5', status: 'published', lastModified: '2026-12-22T10:00:00Z', lastModifiedBy: 'ed@example.com', composition: { nodes: [{}] }, ...over });
const rec = (over: object = {}) => ({ version: '5', lastModified: '2026-12-22T10:00:00Z', hash: 'h1', ...over });

test('decide: a page that is not there is created, one without this language gets it added', () => {
  assert.equal(decidePage({ existing: null, recorded: null, hash: 'h1' }).action, 'create');
  assert.equal(decidePage({ existing: { latest: null }, recorded: null, hash: 'h1' }).action, 'add-locale');
});

test('decide: unchanged spec and untouched page means nothing to do; a changed spec means an update', () => {
  assert.equal(decidePage({ existing: { latest: v() }, recorded: rec(), hash: 'h1' }).action, 'unchanged');
  assert.equal(decidePage({ existing: { latest: v() }, recorded: rec(), hash: 'h2' }).action, 'update');
  assert.equal(decidePage({ existing: { latest: v({ status: 'draft' }) }, recorded: rec(), hash: 'h2' }).action, 'update-draft', 'an open draft is edited in place');
  assert.equal(decidePage({ existing: { latest: v({ status: 'draft' }) }, recorded: rec(), hash: 'h1' }).action, 'publish', 'a matching draft only needs publishing');
  assert.equal(decidePage({ existing: { latest: v({ status: 'draft' }) }, recorded: rec(), hash: 'h1', shouldPublish: false }).action, 'unchanged');
});

test('decide: a page edited in the CMS since the last run is refused, with who and when; --force overrides', () => {
  const edited = v({ version: '7', lastModified: '2026-12-22T12:00:00Z' });
  const r = decidePage({ existing: { latest: edited }, recorded: rec(), hash: 'h2' });
  assert.equal(r.action, 'refuse');
  assert.match(r.reason, /v5 -> v7 by ed@example\.com, 2026-12-22T12:00:00Z/);
  assert.match(r.reason, /--pull/);
  assert.match(r.reason, /--force/);
  assert.equal(decidePage({ existing: { latest: edited }, recorded: rec(), hash: 'h2', force: true }).action, 'update');
  // The same version edited in place (a new modification time) counts as an edit too.
  assert.equal(decidePage({ existing: { latest: v({ lastModified: '2026-12-22T11:00:00Z' }) }, recorded: rec(), hash: 'h1' }).action, 'refuse');
  // An unchanged hash does not excuse an edit: the editor's change would not be reflected in the file.
  assert.equal(decidePage({ existing: { latest: edited }, recorded: rec(), hash: 'h1' }).action, 'refuse');
});

test('decide: a page cms:pages never wrote is taken over when empty (the start page) and refused when it has content', () => {
  assert.equal(decidePage({ existing: { latest: v({ composition: { nodes: [] } }) }, recorded: null, hash: 'h1' }).action, 'update');
  const r = decidePage({ existing: { latest: v() }, recorded: null, hash: 'h1' });
  assert.equal(r.action, 'refuse');
  assert.match(r.reason, /did not write/);
  assert.equal(decidePage({ existing: { latest: v() }, recorded: null, hash: 'h1', force: true }).action, 'update');
});

// ---- hashing, state, definitions ----------------------------------------------------------------------------

test('hash: the same content gives the same hash whatever the key order, other content gives another', () => {
  const a = build(page(hero({ Eyebrow: 'E', Subtext: 'S' }))).page;
  const b = build(page(hero({ Subtext: 'S', Eyebrow: 'E' }))).page;
  assert.equal(hashPage(a), hashPage(b));
  assert.notEqual(hashPage(a), hashPage(build(page(hero({ Eyebrow: 'E', Subtext: 'T' }))).page));
  assert.equal(stableStringify({ b: 1, a: [2, { d: undefined, c: 3 }] }), '{"a":[2,{"c":3}],"b":1}');
});

test('state: written with sorted keys, read back, and a missing or broken file is an empty state', () => {
  const text = serialiseState({ version: 1, pages: { 'b|en': { key: 'b' }, '/|en': { key: 'a' } } });
  assert.deepEqual(Object.keys(JSON.parse(text).pages), ['/|en', 'b|en']);
  assert.ok(text.endsWith('\n'));
  assert.deepEqual(parseState(text).pages['b|en'], { key: 'b' });
  assert.deepEqual(parseState('not json'), { version: 1, pages: {}, blocks: {} });
  assert.deepEqual(parseState(''), { version: 1, pages: {}, blocks: {} });
  assert.ok(!('blocks' in JSON.parse(text)), 'no shared blocks: the file looks as it always did');
  assert.equal(stateKey('', 'en'), '/|en');
  assert.equal(stateKey('pricing', 'sv'), 'pricing|sv');
});

test('definitions: the types and templates still to fetch include the list item types', () => {
  const specs = [spec({ route: 'p', name: 'P', sections: [{ type: 'StdCardGrid' }, { type: 'StdFaq', template: 'MyStyles' }] })];
  const first = missingDefinitions(specs, new Map(), new Map());
  assert.deepEqual(first.types.sort(), ['BlankExperience', 'StdCardGrid', 'StdFaq']);
  assert.deepEqual(first.templates.sort(), ['MyStyles', 'StdCardGridStyles']);
  const known = new Map<string, unknown>([['StdCardGrid', typeMap.get('StdCardGrid')], ['StdFaq', typeMap.get('StdFaq')], ['BlankExperience', null]]);
  assert.deepEqual(missingDefinitions(specs, known, new Map()).types.sort(), ['StdCardItem', 'StdFaqItem'], 'the item types come next');
});
