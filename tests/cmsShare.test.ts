import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BlankExperienceContentType } from '@/cms/BlankExperience';
import { stdContentTypes, stdDisplayTemplates, stdResolver } from '@/cms/stdRegistry';
import { folderKey, hashKey } from '../scripts/lib/assets-core.mjs';
import {
  blockStateKey,
  buildPage,
  decideBlock,
  hashBlock,
  hashPage,
  makeContext,
  nodesToSections,
  pageKey,
  parsePageSpec,
  parseState,
  serialiseState,
  specFromVersion,
} from '../scripts/lib/pages-core.mjs';
import {
  SHARED_FOLDER,
  markShared,
  planShare,
  publishedProblem,
  shareComposition,
  sharedBlockKey,
  sharedBlockName,
  sharedFolderKeys,
  specMatchesNodes,
  specSyncProblem,
} from '../scripts/lib/share-core.mjs';
import stored from './fixtures/stdBlocksStoredVersion.json';

/**
 * cms:share (scripts/cms-share.ts, scripts/lib/share-core.mjs) and the "shared" sections of cms:pages: which blocks of a
 * page become shared blocks, their keys, folders and names, the page afterwards, and how cms:pages builds, decides and
 * records shared blocks. Runs against the definitions in cms/ and a page as the CMS stored it.
 */

const START = '6791bf6933aa4708ae9245f1c23f17fa';
const ASSETS_ROOT = 'b16ae945da1e4462ad626a3f435d79c3';
const PAGE = '36967aa6a971eea6bba9113facedbb52';
const CORE = new Set(Object.keys(stdResolver));
const K = 'a'.repeat(32);

type Node = { id?: string; nodeType: string; displayName?: string; displaySettings?: object; component?: { contentType?: string; reference?: string; properties?: object } };
const storedNodes = stored.composition.nodes as Node[];

const typeMap = new Map<string, unknown>([...(stdContentTypes as unknown as { key: string }[]), BlankExperienceContentType as unknown as { key: string }].map((t) => [t.key, t]));
const tplMap = new Map<string, unknown>((stdDisplayTemplates as unknown as { key: string }[]).map((t) => [t.key, t]));
const ctx = () => makeContext({ typeDef: (k: string) => typeMap.get(k), templateDef: (k: string) => tplMap.get(k), assets: {}, startKey: START });
const spec = (raw: object) => {
  const r = parsePageSpec(raw, 'en');
  assert.deepEqual(r.problems, []);
  return r.spec!;
};
const hero = () => ({ type: 'StdHero', properties: { Headline: 'Hi' } });
const sharedBand = (over: object = {}) => ({ type: 'StdCtaBand', name: 'Start', shared: { key: K, name: 'P - Start' }, settings: { background: 'dark' }, properties: { Heading: 'Go' }, ...over });
const planStored = () => planShare({ nodes: storedNodes, coreBlocks: CORE, pageKey: PAGE, pageName: 'Std blocks test' });
/** The CMS stores unset list-item fields as {}: they mean "not set". */
const clean = (v: unknown): unknown => JSON.parse(JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) && !Object.keys(x).length ? undefined : x)));

// ---- which blocks are shared ------------------------------------------------------------------------------------

test('core blocks: the Std blocks of the base, and nothing else (no list items, no RichTextBlock)', () => {
  assert.deepEqual([...CORE].sort(), ['StdCardGrid', 'StdCtaBand', 'StdFaq', 'StdFeatureList', 'StdHero', 'StdLogoStrip']);
});

test('plan: every core block placed inline on a stored page converts, with a derived key and a "<page> - <section>" name', () => {
  const { convert, skipped } = planStored();
  assert.deepEqual(skipped, []);
  assert.deepEqual(convert.map((c: { type: string }) => c.type), ['StdHero', 'StdFeatureList', 'StdCardGrid', 'StdFaq', 'StdCtaBand']);
  const [first] = convert;
  assert.equal(first.key, hashKey('shared-block', PAGE, storedNodes[0].id!), 'derived from the page and the composition node');
  assert.equal(first.name, 'Std blocks test - Hero');
  assert.deepEqual(first.properties, storedNodes[0].component!.properties, 'the block starts with what the page holds');
  assert.equal(new Set(convert.map((c: { key: string }) => c.key)).size, 5, 'one block per section');
  assert.deepEqual(planStored().convert.map((c: { key: string }) => c.key), convert.map((c: { key: string }) => c.key), 'running again gives the same keys');
  const other = planShare({ nodes: storedNodes, coreBlocks: CORE, pageKey: 'b'.repeat(32), pageName: 'X' });
  assert.notEqual(other.convert[0].key, first.key, 'another page gets other blocks');
});

test('plan: a demo\'s own types, rows and columns, shared blocks and empty nodes stay, each with the reason', () => {
  const nodes = [
    { nodeType: 'component', displayName: 'Promo', component: { contentType: 'MdbPromo', properties: {} } },
    { nodeType: 'section', displayName: 'Grid', nodes: [] },
    { nodeType: 'component', displayName: 'Band', component: { reference: `cms://content/${K}` } },
    { nodeType: 'component', displayName: 'Empty' },
    { nodeType: 'component', component: { contentType: 'RichTextBlock', properties: {} } },
    { nodeType: 'component', component: { contentType: 'StdHero', properties: {} } },
  ];
  const { convert, skipped } = planShare({ nodes, coreBlocks: CORE, pageKey: PAGE, pageName: 'P' });
  assert.equal(convert.length, 1);
  assert.equal(convert[0].index, 5);
  assert.equal(convert[0].nodeId, 'node-5', 'a node without an id is keyed by its place');
  assert.equal(convert[0].name, 'P - Hero', 'a section without a name is named after its type');
  const reasons = skipped.map((s: { reason: string }) => s.reason).join('\n');
  for (const re of [/MdbPromo is not a core Std block/, /section with rows and columns/, new RegExp(`already a shared block \\(${K}\\)`), /holds no block/, /RichTextBlock is not a core Std block/]) assert.match(reasons, re);
});

// ---- the page afterwards ----------------------------------------------------------------------------------------

test('compose: shared sections point at their block and keep their id, name and style choices; the rest is untouched', () => {
  const { convert } = planStored();
  const composition = shareComposition(stored.composition, [convert[0], convert[2]]);
  assert.deepEqual(composition.nodes[0], { ...storedNodes[0], component: { reference: `cms://content/${convert[0].key}` } });
  assert.deepEqual(composition.nodes[1], storedNodes[1], 'a section that is not converted is sent back as it is');
  assert.deepEqual(composition.nodes[2].component, { reference: `cms://content/${convert[2].key}` });
  assert.equal(composition.nodeType, stored.composition.nodeType);
  assert.equal(composition.layoutType, stored.composition.layoutType);
  assert.equal(storedNodes[0].component!.contentType, 'StdHero', 'the stored version is not changed in place');
});

test('folders and names: "Shared blocks" in the asset folder, one folder per page, "<page> - <section>"', () => {
  const f = sharedFolderKeys(ASSETS_ROOT, PAGE);
  assert.equal(f.root, folderKey(ASSETS_ROOT, SHARED_FOLDER), 'the same rule as cms:assets subfolders');
  assert.equal(f.page, hashKey('folder', f.root, PAGE));
  assert.deepEqual(sharedFolderKeys(ASSETS_ROOT.toUpperCase(), '36967aa6-a971-eea6-bba9-113facedbb52'), f, 'case and dashes do not matter');
  assert.notEqual(sharedFolderKeys(ASSETS_ROOT, 'b'.repeat(32)).page, f.page);
  assert.equal(sharedBlockName('Home', 'Hero'), 'Home - Hero');
  assert.equal(sharedBlockName('  ', null), 'Page - Block');
  assert.ok(sharedBlockName('x'.repeat(300), 'Hero').length <= 255, 'the CMS takes 255 characters');
  assert.equal(sharedBlockKey(PAGE.toUpperCase(), 'n1'), sharedBlockKey(PAGE, 'n1'));
});

test('safeguards: only a published page without a newer draft, and only a spec that agrees with the CMS', () => {
  const v = (version: string, status: string) => ({ version, status, lastModified: 't1' });
  assert.equal(publishedProblem({ latest: v('5', 'published'), published: v('5', 'published') }, 'en'), null);
  assert.match(publishedProblem({ latest: v('6', 'draft'), published: v('5', 'published') }, 'en')!, /v6 \(draft\) is newer than the published v5/);
  assert.match(publishedProblem({ latest: v('1', 'draft'), published: null }, 'en')!, /not published in "en"/);
  assert.match(publishedProblem(null, 'sv')!, /no version in "sv"/);

  const published = { version: '5', lastModified: 't1' };
  const args = { published, hash: 'h1', file: 'site/pages/home.json', route: '' };
  assert.equal(specSyncProblem({ ...args, recorded: { version: '5', lastModified: 't1', hash: 'h1' } }), null);
  assert.match(specSyncProblem({ ...args, recorded: null })!, /no record of writing it: run yarn cms:pages --pull \/ first/);
  assert.match(specSyncProblem({ ...args, recorded: { version: '4', lastModified: 't0', hash: 'h1' } })!, /changed in the CMS since the last cms:pages run \(v4 -> v5\)/);
  assert.match(specSyncProblem({ ...args, recorded: { version: '5', lastModified: 't1', hash: 'h0' } })!, /edited since the last cms:pages run: run yarn cms:pages first/);
});

test('spec and page must match section for section', () => {
  const s = spec({ route: 'p', name: 'P', sections: [hero(), { type: 'StdCtaBand' }] });
  const nodes = [{ nodeType: 'component', component: { contentType: 'StdHero' } }, { nodeType: 'component', component: { contentType: 'StdCtaBand' } }];
  assert.equal(specMatchesNodes(s, nodes), null);
  assert.match(specMatchesNodes(s, nodes.slice(0, 1))!, /2 section\(s\), the page 1/);
  assert.match(specMatchesNodes(s, [nodes[1], nodes[0]])!, /section 1 is StdHero .* but StdCtaBand on the page/);
  const shared = spec({ route: 'p', name: 'P', sections: [hero(), sharedBand()] });
  assert.equal(specMatchesNodes(shared, [nodes[0], { nodeType: 'component', component: { reference: `cms://content/${K}` } }]), null);
  assert.match(specMatchesNodes(shared, nodes)!, /section 2 is shared StdCtaBand/);
});

test('the spec afterwards: converted sections get "shared" and keep their fields; the file read in is not changed', () => {
  const raw = { route: '/', sections: [{ type: 'StdHero', name: 'Hero', properties: { Headline: 'Hi' } }, { type: 'StdCtaBand', properties: { Heading: 'Go' } }] };
  const out = markShared(raw, [{ index: 1, key: K, name: 'Home - CtaBand' }]);
  assert.deepEqual(out.sections[0], raw.sections[0]);
  assert.deepEqual(out.sections[1], { type: 'StdCtaBand', properties: { Heading: 'Go' }, shared: { key: K, name: 'Home - CtaBand' } });
  assert.ok(!('shared' in raw.sections[1]));
});

// ---- cms:pages and shared sections ------------------------------------------------------------------------------

test('spec: a shared section parses; a wrong "shared" is named', () => {
  const s = spec({ route: 'p', name: 'P', sections: [hero(), sharedBand({ shared: { key: K.toUpperCase() } })] });
  assert.deepEqual(s.sections[1].shared, { key: K, name: null }, 'the name is optional, the key normalised');
  assert.equal(s.sections[0].shared, null);
  for (const bad of [true, 'abc', { key: 'short' }, { key: K, name: '' }, { key: K, colour: 'red' }]) {
    assert.match(parsePageSpec({ route: 'p', name: 'P', sections: [{ type: 'StdCtaBand', shared: bad }] }).problems.join(), /"shared" must be \{ "key": "<32 hex>"/, JSON.stringify(bad));
  }
});

test('build: a shared section is a reference on the page; its checked fields go to the shared block', () => {
  const r = buildPage(spec({ route: 'p', name: 'P', sections: [hero(), sharedBand()] }), ctx());
  assert.deepEqual(r.problems, []);
  const node = r.page.composition.nodes[1];
  assert.deepEqual(node.component, { reference: `cms://content/${K}` });
  assert.deepEqual(node.displaySettings, { displayTemplate: 'StdCtaBandStyles', settings: { background: 'dark' } }, 'style choices stay on the page');
  assert.equal(node.displayName, 'Start');
  assert.deepEqual(r.page.blocks, [{ key: K, contentType: 'StdCtaBand', displayName: 'P - Start', properties: { Heading: { value: 'Go' } }, locale: 'en', route: 'p', section: 'Start' }]);
  assert.deepEqual(buildPage(spec({ route: 'p', name: 'P', sections: [hero()] }), ctx()).page.blocks, [], 'no shared sections, no blocks');
  assert.match(buildPage(spec({ route: 'p', name: 'P', sections: [hero(), sharedBand({ properties: { Heading: 5 } })] }), ctx()).problems.join(), /StdCtaBand\.Heading: expected text/, 'the fields are still checked');
  assert.match(buildPage(spec({ route: 'p', name: 'P', sections: [hero(), sharedBand(), sharedBand({ name: 'Again' })] }), ctx()).problems.join(), /used by another section of this page too/);
});

test('hash: a shared block\'s fields change its own hash, not the page\'s', () => {
  const a = buildPage(spec({ route: 'p', name: 'P', sections: [hero(), sharedBand()] }), ctx()).page;
  const b = buildPage(spec({ route: 'p', name: 'P', sections: [hero(), sharedBand({ properties: { Heading: 'Changed' } })] }), ctx()).page;
  assert.equal(hashPage(a), hashPage(b), 'the page only holds the reference');
  assert.notEqual(hashBlock(a.blocks[0]), hashBlock(b.blocks[0]));
  assert.notEqual(hashBlock(a.blocks[0]), hashBlock({ ...a.blocks[0], displayName: 'Renamed' }), 'the name counts');
  assert.equal(blockStateKey(K.toUpperCase(), 'en'), `${K}|en`);
});

const ver = (over: object = {}) => ({ version: '3', status: 'published', lastModified: 't1', lastModifiedBy: 'ed@example.com', ...over });
const rec = (over: object = {}) => ({ key: K, version: '3', lastModified: 't1', hash: 'h1', ...over });

test('decide: a shared block is never created by cms:pages, and one it has no record of is refused', () => {
  assert.equal(decideBlock({ existing: null, recorded: null, hash: 'h1' }).action, 'missing');
  assert.match(decideBlock({ existing: null, recorded: null, hash: 'h1' }).reason, /yarn cms:share/);
  assert.equal(decideBlock({ existing: { latest: null }, recorded: null, hash: 'h1' }).action, 'add-locale');
  const unknown = decideBlock({ existing: { latest: ver() }, recorded: null, hash: 'h1' });
  assert.equal(unknown.action, 'refuse');
  assert.match(unknown.reason, /no record of this shared block/);
  assert.equal(decideBlock({ existing: { latest: ver() }, recorded: null, hash: 'h1', force: true }).action, 'update');
});

test('decide: a recorded shared block is unchanged, updated, published or refused like a page', () => {
  assert.equal(decideBlock({ existing: { latest: ver() }, recorded: rec(), hash: 'h1' }).action, 'unchanged');
  assert.equal(decideBlock({ existing: { latest: ver() }, recorded: rec(), hash: 'h2' }).action, 'update');
  assert.equal(decideBlock({ existing: { latest: ver({ status: 'draft' }) }, recorded: rec(), hash: 'h1' }).action, 'publish');
  const edited = decideBlock({ existing: { latest: ver({ version: '4', lastModified: 't2' }) }, recorded: rec(), hash: 'h1' });
  assert.equal(edited.action, 'refuse', 'an editor changed the shared block in the CMS');
  assert.match(edited.reason, /v3 -> v4 by ed@example\.com/);
});

test('state: shared blocks are written, sorted, and read back; a file without them parses as before', () => {
  const text = serialiseState({ version: 1, pages: { '/|en': { key: 'p' } }, blocks: { [`${'b'.repeat(32)}|en`]: { key: 'b' }, [`${K}|en`]: { key: 'a' } } });
  assert.deepEqual(Object.keys(JSON.parse(text).blocks), [`${K}|en`, `${'b'.repeat(32)}|en`]);
  assert.deepEqual(parseState(text).blocks[`${K}|en`], { key: 'a' });
  assert.deepEqual(parseState(JSON.stringify({ version: 1, pages: { '/|en': { key: 'p' } } })).blocks, {});
});

test('pull: a shared block of this site stays a shared section; another referenced block is written inline', () => {
  const other = 'c'.repeat(32);
  const resolved = new Map([
    [K, { contentType: 'StdCtaBand', properties: { Heading: { value: 'Go' } }, shared: true, displayName: 'Home - Start' }],
    [other, { contentType: 'StdCtaBand', properties: { Heading: { value: 'Owned' } }, shared: false }],
  ]);
  const nodes = [
    { nodeType: 'component', displayName: 'Start', component: { reference: `cms://content/${K}` } },
    { nodeType: 'component', displayName: 'Owned', component: { reference: `cms://content/${other}` } },
  ];
  const { sections, unsupported } = nodesToSections(nodes, resolved, { assetIds: {}, routes: {} });
  assert.deepEqual(unsupported, []);
  assert.deepEqual(sections[0], { type: 'StdCtaBand', name: 'Start', shared: { key: K, name: 'Home - Start' }, properties: { Heading: 'Go' } });
  assert.deepEqual(sections[1], { type: 'StdCtaBand', name: 'Owned', properties: { Heading: 'Owned' } });
});

test('round trip: the page cms:share writes is the page cms:pages builds from the updated spec, and the blocks hold the old content', () => {
  const { convert } = planStored();
  const written = shareComposition(stored.composition, convert);
  const { spec: pulled } = specFromVersion({ version: { ...stored, locale: 'en' }, route: 'std-blocks', key: PAGE, derivedKey: pageKey(START, 'std-blocks'), resolved: new Map(), maps: { assetIds: {}, routes: {} } });
  const updated = markShared(pulled, convert);
  const built = buildPage(spec(updated), ctx());
  assert.deepEqual(built.problems, []);
  built.page.composition.nodes.forEach((n: { displayName: string; displaySettings: object; component: object }, i: number) => {
    assert.equal(n.displayName, written.nodes[i].displayName);
    assert.deepEqual(n.displaySettings, written.nodes[i].displaySettings);
    assert.deepEqual(n.component, written.nodes[i].component, `section ${i + 1}`);
  });
  assert.deepEqual(built.page.blocks.map((b: { key: string; displayName: string }) => [b.key, b.displayName]), convert.map((c: { key: string; name: string }) => [c.key, c.name]));
  built.page.blocks.forEach((b: { properties: object }, i: number) => {
    assert.deepEqual(clean(b.properties), clean(storedNodes[i].component!.properties), `block ${i + 1} holds what the section held`);
  });
});
