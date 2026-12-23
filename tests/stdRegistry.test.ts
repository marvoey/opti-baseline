import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isContentTypeRegistered } from '@optimizely/cms-sdk';
import { OptimizelyComponent } from '@optimizely/cms-sdk/react/server';
import StdCardGrid from '@/cms/StdCardGrid';
import StdCtaBand from '@/cms/StdCtaBand';
import StdFaq from '@/cms/StdFaq';
import StdFeatureList from '@/cms/StdFeatureList';
import StdHero from '@/cms/StdHero';
import StdLogoStrip from '@/cms/StdLogoStrip';
import { stdContentTypes } from '@/cms/stdRegistry';

/**
 * How the Std library is wired into the app's real cms/registry.ts.
 *
 * It is wired in only after its types exist in the shared CMS (see the header of cms/registry.ts): a type the
 * SDK registers but the CMS lacks makes Graph reject every page query ("Unknown type"). Until then the wiring
 * tests below are skipped with that reason, and they switch on by themselves the moment the spreads appear in
 * registry.ts. Runs in its own process (node --test starts one per file), so registry state does not leak.
 */

const registrySource = readFileSync(join(process.cwd(), 'cms', 'registry.ts'), 'utf8');
// Comments out: the header explains the spreads in words, and must not count as wiring.
const registryCode = registrySource.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const SPREADS = [/\.\.\.stdContentTypes\b/, /\.\.\.stdDisplayTemplates\b/, /\.\.\.stdResolver\b/];
const wired = SPREADS.filter((re) => re.test(registryCode)).length;
const ACTIVE = wired === SPREADS.length;
const skip = ACTIVE ? false : 'the Std blocks are not registered in cms/registry.ts yet: push their types to the CMS first (see its header)';

before(async () => {
  if (!ACTIVE) return;
  process.env.OPTIMIZELY_GRAPH_SINGLE_KEY = 'test-key-not-used';
  await import('@/cms/registry');
});

const STD_KEYS = (stdContentTypes as unknown as { key: string }[]).map((t) => t.key);

test('registry: the three Std spreads go in together or not at all (a half-wired library registers types without renderers)', () => {
  assert.ok(wired === 0 || wired === SPREADS.length, `${wired} of ${SPREADS.length} spreads are in cms/registry.ts`);
});

test('registry: the base types are registered (and stay so once the Std blocks are added)', async () => {
  process.env.OPTIMIZELY_GRAPH_SINGLE_KEY = 'test-key-not-used';
  await import('@/cms/registry');
  for (const key of ['BlankExperience', 'BlankSection', 'Page', 'RichTextBlock']) {
    assert.equal(isContentTypeRegistered(key), true, key);
  }
});

test('registry: every Std type, items included, is registered with the SDK', { skip }, () => {
  assert.equal(STD_KEYS.length, 10);
  for (const key of STD_KEYS) assert.equal(isContentTypeRegistered(key), true, key);
});

test('registry: each block resolves to its own default renderer, and the editor\'s style choices reach it', { skip }, async () => {
  const blocks: [string, unknown][] = [
    ['StdHero', StdHero],
    ['StdCtaBand', StdCtaBand],
    ['StdCardGrid', StdCardGrid],
    ['StdFeatureList', StdFeatureList],
    ['StdFaq', StdFaq],
    ['StdLogoStrip', StdLogoStrip],
  ];
  for (const [key, component] of blocks) {
    const element = (await OptimizelyComponent({
      content: { __typename: key } as never,
      displaySettings: { background: 'dark' },
    })) as { type: unknown; props: { displaySettings?: Record<string, string> } };
    assert.equal(element.type, component, key);
    assert.deepEqual(element.props.displaySettings, { background: 'dark' }, key);
  }
});

test('registry: a demo\'s own renderer for a core key wins, because the site resolver is spread after the core one', { skip }, () => {
  const core = registryCode.indexOf('...stdResolver');
  const site = registryCode.indexOf('...siteBlocks.resolver');
  assert.ok(core > 0 && site > 0, 'both spreads exist');
  assert.ok(core < site, 'site/blocks resolves last');
});
