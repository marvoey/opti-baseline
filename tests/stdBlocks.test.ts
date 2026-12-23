import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import StdCardGrid from '@/cms/StdCardGrid';
import StdCtaBand from '@/cms/StdCtaBand';
import StdFaq from '@/cms/StdFaq';
import StdFeatureList from '@/cms/StdFeatureList';
import StdHero from '@/cms/StdHero';
import StdLogoStrip from '@/cms/StdLogoStrip';
import { stdContentTypes, stdDisplayTemplates, stdResolver } from '@/cms/stdRegistry';
import {
  STD_BACKGROUNDS,
  STD_COLUMNS,
  alignOf,
  alignSetting,
  backgroundOf,
  backgroundSetting,
  choice,
  columnsClass,
  columnsOf,
  columnsSetting,
  hasLink,
  isDark,
  linkHref,
} from '@/cms/stdShared';
import pinnedFields from './fixtures/stdFields.json';

// ---- helpers -----------------------------------------------------------------------------------------

type Def = {
  key: string;
  compositionBehaviors?: string[];
  mayContainTypes?: string[];
  properties?: Record<string, { type: string; isLocalized?: boolean; enum?: unknown }>;
};
type Template = { key: string; contentType?: string; isDefault?: boolean; settings: Record<string, { choices: Record<string, unknown> }> };

const defs = stdContentTypes as unknown as Def[];
const templates = stdDisplayTemplates as unknown as Template[];

const render = (component: unknown, content: object, displaySettings?: Record<string, string | boolean>) =>
  renderToStaticMarkup(createElement(component as never, { content, displaySettings }));

/** Visible text only: tags dropped, whitespace collapsed. */
const text = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const count = (html: string, re: RegExp) => (html.match(re) ?? []).length;

const link = (label: string | null, url: string | null, target?: string) => ({
  text: label,
  target: target ?? null,
  url: url === null ? null : { default: url },
});
const image = (url = 'https://cms.example.com/media/a.jpg') => ({ url: { default: url } });
const rich = (body: string) => ({ json: { type: 'richText', children: [{ type: 'paragraph', children: [{ text: body }] }] } });
const edit = { __context: { edit: true } };

const SOURCE_FILES = readdirSync(join(process.cwd(), 'cms'))
  .filter((f) => /^(Std.*\.tsx|stdParts\.tsx|stdShared\.ts|stdRegistry\.ts)$/.test(f))
  .map((f) => ({ name: f, source: readFileSync(join(process.cwd(), 'cms', f), 'utf8') }));

// ---- the rules every Std block follows ----------------------------------------------------------------------------

test('library: every key starts with Std', () => {
  for (const d of defs) assert.match(d.key, /^Std[A-Z]/, d.key);
});

test('library: a block with any array property is sectionEnabled only (the CMS rejects element + array)', () => {
  const withArray = defs.filter((d) => Object.values(d.properties ?? {}).some((p) => p.type === 'array'));
  assert.ok(withArray.length >= 3, 'the card grid, feature list and FAQ at least');
  for (const d of withArray) assert.deepEqual(d.compositionBehaviors, ['sectionEnabled'], d.key);
});

test('library: mayContainTypes is stated and empty (CLI v3 would otherwise default a component to "*")', () => {
  for (const d of defs) assert.deepEqual(d.mayContainTypes, [], d.key);
});

test('library: item types have no composition behaviour, blocks have one', () => {
  const items = defs.filter((d) => /Item$/.test(d.key));
  assert.deepEqual(items.map((d) => d.key).sort(), ['StdCardItem', 'StdFaqItem', 'StdFeatureItem', 'StdLogoItem']);
  for (const d of items) assert.equal(d.compositionBehaviors, undefined, `${d.key} is only ever inside its parent`);
  for (const d of defs.filter((d) => !/Item$/.test(d.key))) assert.ok(d.compositionBehaviors?.length, d.key);
});

test('library: text, link and rich text fields are localized (enums such as width excepted)', () => {
  for (const d of defs) {
    for (const [name, p] of Object.entries(d.properties ?? {})) {
      if (!['string', 'richText', 'link'].includes(p.type)) continue;
      assert.equal(p.isLocalized, true, `${d.key}.${name}`);
    }
  }
});

test('library: fields are only ever added (tests/fixtures/stdFields.json pins today\'s fields and their types)', () => {
  for (const [key, fields] of Object.entries(pinnedFields as Record<string, Record<string, string>>)) {
    const def = defs.find((d) => d.key === key);
    assert.ok(def, `${key} was removed: keys are permanent in the shared CMS`);
    for (const [name, type] of Object.entries(fields)) {
      assert.equal(def.properties?.[name]?.type, type, `${key}.${name} was removed or changed type`);
    }
  }
});

test('library: every definition is covered by the fixture, so a new type has to be pinned on purpose', () => {
  for (const d of defs) assert.ok(d.key in pinnedFields, `${d.key} is not in tests/fixtures/stdFields.json`);
});

test('library: every block has a resolver entry and a default display template with the shared background choices', () => {
  const blocks = defs.filter((d) => d.compositionBehaviors?.length).map((d) => d.key).sort();
  assert.deepEqual(Object.keys(stdResolver).sort(), blocks);
  for (const key of blocks) {
    const t = templates.find((x) => x.contentType === key);
    assert.ok(t, `${key} has no display template`);
    assert.equal(t.isDefault, true, key);
    assert.deepEqual(Object.keys(t.settings.background.choices), [...STD_BACKGROUNDS], `${key}: background choices are permanent`);
  }
  assert.equal(templates.length, blocks.length, 'one template per block');
});

test('library: every contentType() exported by a Std file is registered (cms:align L4 checks this too)', () => {
  const registry = SOURCE_FILES.find((f) => f.name === 'stdRegistry.ts')!.source;
  const exported = SOURCE_FILES.flatMap((f) => [...f.source.matchAll(/export\s+const\s+(\w+)\s*=\s*contentType\s*\(/g)].map((m) => m[1]));
  assert.equal(exported.length, defs.length);
  for (const name of exported) assert.match(registry, new RegExp(`\\b${name}\\b`), name);
});

test('library: Std files stay bundle-safe (no next/*, no lucide-react, no "@/" alias: the CMS CLI bundles them)', () => {
  for (const { name, source } of SOURCE_FILES) {
    assert.doesNotMatch(source, /from\s+['"](next(\/[^'"]*)?|lucide-react)['"]/, `${name} imports next/* or lucide-react`);
    assert.doesNotMatch(source, /from\s+['"]@\//, `${name} uses the "@/" alias, which the CLI bundler does not resolve`);
  }
});

// ---- shared helpers -----------------------------------------------------------------------------------------------

test('link: an address and a label make a button; either one missing does not', () => {
  assert.equal(linkHref(link('Go', '/a/')), '/a/');
  assert.equal(linkHref(link('Go', null)), null);
  assert.equal(linkHref(null), null);
  assert.equal(linkHref(undefined), null);
  assert.equal(hasLink(link('Go', '/a/')), true);
  assert.equal(hasLink(link('', '/a/')), false);
  assert.equal(hasLink(link(null, '/a/')), false);
  assert.equal(hasLink(link('Go', '')), false);
});

test('choices: a missing or unknown value falls back, a valid one is kept', () => {
  assert.equal(choice({ layout: 'wide' }, 'layout', ['wide', 'narrow'] as const, 'narrow'), 'wide');
  assert.equal(choice({ layout: 'huge' }, 'layout', ['wide', 'narrow'] as const, 'narrow'), 'narrow');
  assert.equal(choice({ layout: true }, 'layout', ['wide', 'narrow'] as const, 'narrow'), 'narrow', 'a boolean is not a choice');
  assert.equal(choice(undefined, 'layout', ['wide', 'narrow'] as const, 'narrow'), 'narrow');
});

test('background: defaults to light, a block can pick its own default, only brand and dark are dark', () => {
  assert.equal(backgroundOf(undefined), 'light');
  assert.equal(backgroundOf({ background: 'muted' }), 'muted');
  assert.equal(backgroundOf({ background: 'nonsense' }), 'light');
  assert.equal(backgroundOf({}, 'brand'), 'brand');
  assert.equal(backgroundOf({ background: 'light' }, 'brand'), 'light', 'an explicit choice beats the block default');
  assert.deepEqual(STD_BACKGROUNDS.filter(isDark), ['brand', 'dark']);
});

test('background setting: the four choice keys never change, only the "(Default)" label moves', () => {
  const light = backgroundSetting(10).background;
  assert.deepEqual(Object.keys(light.choices), ['light', 'muted', 'brand', 'dark']);
  assert.equal(light.choices.light.displayName, 'Light (Default)');
  const brand = backgroundSetting(10, 'brand').background;
  assert.deepEqual(Object.keys(brand.choices), ['light', 'muted', 'brand', 'dark']);
  assert.equal(brand.choices.brand.displayName, 'Brand (Default)');
  assert.equal(brand.choices.light.displayName, 'Light');
});

test('columns: three is the default; two and four are choices; anything else falls back', () => {
  assert.equal(columnsOf(undefined), 'col3');
  assert.equal(columnsOf({ columns: 'col2' }), 'col2');
  assert.equal(columnsOf({ columns: 'col9' }), 'col3');
  assert.deepEqual(Object.keys(columnsSetting().columns.choices), [...STD_COLUMNS]);
  assert.match(columnsClass('col4'), /lg:grid-cols-4/);
  for (const c of STD_COLUMNS) assert.doesNotMatch(columnsClass(c), /(^| )grid-cols-/, 'one column on mobile: no bare grid-cols');
});

test('alignment: left by default, a block can default to centered', () => {
  assert.equal(alignOf(undefined), 'left');
  assert.equal(alignOf({ align: 'center' }), 'center');
  assert.equal(alignOf({}, 'center'), 'center');
  assert.equal(alignOf({ align: 'right' }), 'left');
  assert.equal(alignSetting(30, 'center').align.choices.center.displayName, 'Centered (Default)');
  assert.equal(alignSetting().align.choices.left.displayName, 'Left (Default)');
});

// ---- every block with nothing filled in ---------------------------------------------------------------------------

const ALL: [string, unknown][] = [
  ['StdHero', StdHero],
  ['StdCtaBand', StdCtaBand],
  ['StdCardGrid', StdCardGrid],
  ['StdFeatureList', StdFeatureList],
  ['StdFaq', StdFaq],
  ['StdLogoStrip', StdLogoStrip],
];

test('empty content: no block throws, shows text, or invents UI text of its own', () => {
  for (const [name, component] of ALL) {
    const html = render(component, {});
    assert.match(html, /^<section /, name);
    assert.equal(text(html), '', `${name} shows text with nothing filled in`);
    assert.doesNotMatch(html, /<a |<img|<button|<video/, name);
  }
});

test('editing attributes appear only inside the CMS editor', () => {
  for (const [name, component] of ALL) {
    const content = { Heading: 'H', Headline: 'H', __composition: { key: 'node-1' } };
    assert.doesNotMatch(render(component, content), /data-epi-/, `${name} outside the editor`);
    const inEditor = render(component, { ...content, ...edit });
    assert.match(inEditor, /data-epi-block-id="node-1"/, `${name}: the section can be selected`);
    assert.match(inEditor, /data-epi-edit="(Heading|Headline)"/, `${name}: the heading can be edited`);
  }
});

test('markup from the editor is escaped, never run', () => {
  const html = render(StdCtaBand, { Heading: '<img src=x onerror=alert(1)>', Body: '<script>alert(1)</script>' });
  assert.doesNotMatch(html, /<script|<img/);
  assert.match(html, /&lt;script&gt;/);
});

test('exactly one h1 on a page: the hero has it, no other block does', () => {
  assert.equal(count(render(StdHero, { Headline: 'Welcome' }), /<h1[ >]/g), 1);
  for (const [name, component] of ALL.filter(([n]) => n !== 'StdHero')) {
    const html = render(component, { Heading: 'Section', Eyebrow: 'E', Intro: 'I', Body: 'B', Cards: [{ Title: 'T' }], Items: [{ Title: 'T', Question: 'Q' }] });
    assert.equal(count(html, /<h1[ >]/g), 0, name);
    assert.equal(count(html, /<h2[ >]/g), 1, `${name}: the section heading is an h2`);
  }
});

// ---- StdHero ------------------------------------------------------------------------------------------------------

test('hero: headline, highlight, subtext and both buttons', () => {
  const html = render(StdHero, {
    Eyebrow: 'New',
    Headline: 'Plan ahead',
    HeadlineHighlight: 'today',
    Subtext: 'It takes minutes.',
    PrimaryCta: link('Start', '/start/'),
    SecondaryCta: link('Learn more', 'https://example.com/more', '_blank'),
  });
  assert.match(html, /<h1[^>]*>Plan ahead <span[^>]*>today<\/span><\/h1>/);
  assert.match(html, /<a href="\/start\/"[^>]*bg-blue-800/);
  assert.match(html, /<a href="https:\/\/example\.com\/more" target="_blank" rel="noopener noreferrer"[^>]*border-2/);
  assert.equal(count(html, /rounded-button/g), 2, 'buttons follow the site\'s button shape');
});

test('hero: a button needs both an address and a label', () => {
  const html = render(StdHero, { Headline: 'H', PrimaryCta: link('', '/a/'), SecondaryCta: link('Go', null) });
  assert.doesNotMatch(html, /<a /);
});

test('hero: full-bleed without an image falls back to the centred layout, with an image it fills the background', () => {
  const without = render(StdHero, { Headline: 'H' }, { layout: 'fullBleed' });
  assert.doesNotMatch(without, /<img/);
  assert.match(without, /text-center/);
  const withImage = render(StdHero, { Headline: 'H', Image: image(), ImageAlt: 'A view' }, { layout: 'fullBleed' });
  assert.match(withImage, /<img[^>]*alt="A view"[^>]*absolute inset-0/);
  assert.match(withImage, /min-h-\[520px\]/);
});

test('hero: a video replaces the image and keeps the image as its poster', () => {
  const html = render(StdHero, { Headline: 'H', Image: image(), VideoUrl: { default: 'https://cms.example.com/v.mp4' } });
  assert.match(html, /<video[^>]*src="https:\/\/cms\.example\.com\/v\.mp4"[^>]*poster="https:\/\/cms\.example\.com\/media\/a\.jpg"/);
  assert.doesNotMatch(html, /<img/);
});

// ---- StdCtaBand ---------------------------------------------------------------------------------------------------

test('cta band: brand background and centred by default', () => {
  const html = render(StdCtaBand, { Heading: 'Ready?', PrimaryCta: link('Get started', '/go/') });
  assert.match(html, /bg-blue-800 text-white/);
  assert.match(html, /text-center/);
  assert.match(html, /<a href="\/go\/"[^>]*bg-white text-blue-950/, 'a primary button on a dark band is light');
});

test('cta band: the editor can choose another background and the split layout', () => {
  const html = render(StdCtaBand, { Heading: 'Ready?', PrimaryCta: link('Go', '/go/') }, { background: 'light', align: 'left' });
  assert.match(html, /bg-white text-blue-950/);
  assert.match(html, /md:grid-cols-\[1fr_auto\]/);
  assert.doesNotMatch(html, /text-center/);
  assert.match(html, /<a href="\/go\/"[^>]*bg-blue-800 text-white/);
});

test('cta band: with one good button, a second one that lacks a label or an address is not drawn', () => {
  const noLabel = render(StdCtaBand, { Heading: 'H', PrimaryCta: link('Go', '/go/'), SecondaryCta: link('', '/other/') });
  assert.equal(count(noLabel, /<a /g), 1);
  assert.doesNotMatch(noLabel, /\/other\//);
  const noAddress = render(StdCtaBand, { Heading: 'H', PrimaryCta: link('Go', '/go/'), SecondaryCta: link('Other', null) });
  assert.equal(count(noAddress, /<a /g), 1);
  assert.doesNotMatch(noAddress, />Other</);
});

test('cta band: no buttons means no button row and no grid column for it', () => {
  const html = render(StdCtaBand, { Heading: 'Ready?' }, { align: 'left' });
  assert.doesNotMatch(html, /md:grid-cols-\[1fr_auto\]/);
  assert.doesNotMatch(html, /<a /);
});

// ---- StdCardGrid --------------------------------------------------------------------------------------------------

const cardGrid = (cards: object[], settings?: Record<string, string>) =>
  render(StdCardGrid, { Heading: 'Stories', Eyebrow: 'Read', Intro: 'Latest', Cards: cards }, settings);

test('card grid: heading is an h2, each card title an h3, with the chosen number of columns', () => {
  const html = cardGrid([{ Title: 'One' }, { Title: 'Two' }], { columns: 'col2' });
  assert.equal(count(html, /<h3[ >]/g), 2);
  assert.equal(count(html, /<article /g), 2);
  assert.match(html, /grid gap-6 md:grid-cols-2/);
});

test('card grid: link text is shown as the link, and the link covers the whole card', () => {
  const html = cardGrid([{ Title: 'One', Link: link('Read the story', '/s/1/') }]);
  assert.match(html, /<a href="\/s\/1\/"[^>]*after:absolute after:inset-0[^>]*>Read the story<\/a>/);
  assert.doesNotMatch(html, /<h3[^>]*><a/, 'the title is plain text when link text exists');
  assert.match(html, /<article class="relative /, 'the stretched link needs a positioned card');
});

test('card grid: a link without text makes the title the link; without text or title there is no link', () => {
  const titled = cardGrid([{ Title: 'One', Link: link(null, '/s/1/') }]);
  assert.match(titled, /<h3[^>]*><a href="\/s\/1\/"[^>]*>One<\/a><\/h3>/);
  assert.equal(count(titled, /<a /g), 1);
  const nameless = cardGrid([{ Text: 'Only text', Link: link(null, '/s/1/') }]);
  assert.doesNotMatch(nameless, /<a /);
});

test('card grid: external links open safely, and a card without a link has no anchor', () => {
  const html = cardGrid([{ Title: 'A', Link: link('Go', 'https://example.com', '_blank') }, { Title: 'B' }]);
  assert.match(html, /target="_blank" rel="noopener noreferrer"/);
  assert.equal(count(html, /<a /g), 1);
});

test('card grid: image alt text, no image tag without an image, tag and text', () => {
  const html = cardGrid([{ Title: 'A', Image: image(), ImageAlt: 'A harbour', Tag: 'News', Text: 'Short.' }, { Title: 'B' }]);
  assert.equal(count(html, /<img /g), 1);
  assert.match(html, /<img[^>]*alt="A harbour"/);
  assert.match(html, /News/);
  assert.match(html, />Short\.</);
  assert.match(cardGrid([{ Title: 'A', Image: image() }]), /alt=""/, 'a decorative image has an empty alt, never a missing one');
});

test('card grid: no cards means no grid, and the cards follow the section background', () => {
  assert.doesNotMatch(cardGrid([]), /<article|grid gap-6/);
  assert.match(cardGrid([{ Title: 'A' }], { background: 'dark' }), /bg-white\/5/);
  assert.match(cardGrid([{ Title: 'A' }], { background: 'muted' }), /rounded-lg bg-white border/);
});

test('card grid: the cards list and each card property can be edited on the page', () => {
  const html = render(StdCardGrid, { ...edit, Cards: [{ ...edit, Title: 'A', Text: 'B', Tag: 'C', Image: image() }] });
  for (const prop of ['Cards', 'Title', 'Text', 'Tag', 'Image']) assert.match(html, new RegExp(`data-epi-edit="${prop}"`), prop);
});

// ---- StdFeatureList -----------------------------------------------------------------------------------------------

const features = (items: object[], settings?: Record<string, string>) =>
  render(StdFeatureList, { Heading: 'Why us', Items: items }, settings);

test('feature list: a list of highlights, each title an h3', () => {
  const html = features([{ Title: 'Fast', Text: 'Very.' }, { Title: 'Safe' }]);
  assert.match(html, /<ul[^>]*grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-3/);
  assert.equal(count(html, /<li /g), 2);
  assert.equal(count(html, /<h3[ >]/g), 2);
});

test('feature list: the image is an icon-sized picture with alt text; no image, no tag', () => {
  const html = features([{ Title: 'A', Image: image(), ImageAlt: 'Speed' }, { Title: 'B' }]);
  assert.equal(count(html, /<img /g), 1);
  assert.match(html, /<img[^>]*alt="Speed"[^>]*h-12 w-12/);
});

test('feature list: the link shows only with link text, and centred alignment centres each item', () => {
  const html = features([{ Title: 'A', Link: link('Learn more', '/a/') }, { Title: 'B', Link: link(null, '/b/') }], { align: 'center', columns: 'col4' });
  assert.equal(count(html, /<a /g), 1);
  assert.match(html, />Learn more<\/a>/);
  assert.match(html, /items-center text-center/);
  assert.match(html, /sm:grid-cols-2 lg:grid-cols-4/);
});

test('feature list: no items means no list', () => {
  assert.doesNotMatch(features([]), /<ul/);
});

// ---- StdFaq -------------------------------------------------------------------------------------------------------

const faq = (items: object[], settings?: Record<string, string>) => render(StdFaq, { Heading: 'FAQ', Items: items }, settings);

test('faq: native details elements, one per question, with the answer in the page', () => {
  const html = faq([
    { Question: 'Why?', Answer: rich('Because.') },
    { Question: 'How?', Answer: rich('Like this.') },
  ]);
  assert.equal(count(html, /<details /g), 2);
  assert.equal(count(html, /<summary /g), 2);
  assert.match(html, /<span>Why\?<\/span>/);
  assert.match(html, /<p>Because\.<\/p>/);
  assert.doesNotMatch(html, /<script|onclick/i, 'no script is needed');
  assert.doesNotMatch(html, /<details[^>]* open/, 'closed to start with');
});

test('faq: a question without text is left out; an answer may be empty', () => {
  const html = faq([{ Question: '', Answer: rich('Orphan.') }, { Question: 'Still here?' }]);
  assert.equal(count(html, /<details /g), 1);
  assert.doesNotMatch(html, /Orphan/);
});

test('faq: the answer uses the inverted prose colours on dark backgrounds only', () => {
  const items = [{ Question: 'Q', Answer: rich('A') }];
  assert.match(faq(items, { background: 'dark' }), /prose max-w-none pb-6 prose-invert/);
  assert.doesNotMatch(faq(items), /prose-invert/);
});

test('faq: the chevron is hidden from screen readers and no UI text is added', () => {
  const html = faq([{ Question: 'Q', Answer: rich('A') }]);
  assert.match(html, /<svg aria-hidden="true"/);
  assert.equal(text(html), 'FAQ Q A');
});

// ---- Section header link (HeaderLink on StdCardGrid and StdLogoStrip) ---------------------------------------------

test('header link: at the right of the heading with link text and an address; either one missing hides it', () => {
  const html = render(StdCardGrid, { Heading: 'Stories', HeaderLink: link('View all', '/all/'), Cards: [{ Title: 'A' }] });
  assert.match(html, /<header class="std-header [^"]*justify-between[^"]*"><div class="max-w-3xl">.*<\/div><a href="\/all\/"[^>]*std-header-link[^>]*>View all<\/a><\/header>/);
  for (const bad of [link('', '/all/'), link('View all', null), null]) {
    assert.doesNotMatch(render(StdCardGrid, { Heading: 'Stories', HeaderLink: bad }), /std-header-link/);
  }
});

test('header link: under the intro when the header is centred, opens safely, and shows on its own', () => {
  const centred = render(StdCardGrid, { Heading: 'H', Intro: 'I', HeaderLink: link('All', 'https://example.com', '_blank') }, { align: 'center' });
  assert.match(centred, /<header class="std-header mx-auto mb-10 max-w-3xl text-center">.*<p class="mt-4"><a href="https:\/\/example\.com" target="_blank" rel="noopener noreferrer"/);
  assert.match(render(StdCardGrid, { HeaderLink: link('All', '/a/') }), /<header [^>]*>.*>All<\/a>/, 'a header with only a link');
  assert.equal(text(render(StdCardGrid, { HeaderLink: link('All', '/a/') })), 'All', 'no UI text of its own');
});

test('header link: can be edited on the page', () => {
  const html = render(StdCardGrid, { ...edit, Heading: 'H', HeaderLink: link('All', '/a/') });
  assert.match(html, /data-epi-edit="HeaderLink"/);
});

// ---- StdLogoStrip -------------------------------------------------------------------------------------------------

const logoStrip = (logos: object[], settings?: Record<string, string>) =>
  render(StdLogoStrip, { Heading: 'Trusted by', Logos: logos }, settings);

test('logo strip: one list item per logo that has an image, with its alt text, centred by default', () => {
  const html = logoStrip([
    { Image: image(), ImageAlt: 'Acme' },
    { Image: image('https://cms.example.com/media/b.svg'), ImageAlt: 'Globex' },
    { ImageAlt: 'No image' },
  ]);
  assert.equal(count(html, /<li /g), 2);
  assert.match(html, /<img[^>]*alt="Acme"/);
  assert.doesNotMatch(html, /No image/, 'a logo without an image is left out');
  assert.match(html, /<ul class="std-logos flex flex-wrap items-center gap-x-12 gap-y-8 justify-center"/);
  assert.match(html, /<header class="std-header mx-auto mb-10 max-w-3xl text-center">/);
  assert.equal(count(html, /<h2[ >]/g), 1);
});

test('logo strip: a logo link wraps the image, opens safely, and never shows its link text', () => {
  const html = logoStrip([
    { Image: image(), ImageAlt: 'Acme', Link: link('Read the story', 'https://example.com/acme', '_blank') },
    { Image: image(), ImageAlt: 'Plain' },
  ]);
  assert.equal(count(html, /<a /g), 1);
  assert.match(html, /<a href="https:\/\/example\.com\/acme" target="_blank" rel="noopener noreferrer"[^>]*><img[^>]*alt="Acme"/);
  assert.doesNotMatch(html, /Read the story/);
});

test('logo strip: left alignment, a bare row without a heading, and no logos means no list', () => {
  const left = logoStrip([{ Image: image(), ImageAlt: 'A' }], { align: 'left' });
  assert.doesNotMatch(left, /justify-center|text-center/);
  const bare = render(StdLogoStrip, { Logos: [{ Image: image(), ImageAlt: 'A' }] });
  assert.doesNotMatch(bare, /<header|<h2/);
  assert.match(bare, /<ul /);
  assert.doesNotMatch(logoStrip([]), /<ul/);
});

test('logo strip: the header link, the logos list and each logo can be edited on the page', () => {
  const html = render(StdLogoStrip, {
    ...edit,
    Heading: 'H',
    HeaderLink: link('All customers', '/c/'),
    Logos: [{ ...edit, Image: image(), ImageAlt: 'A', Link: link(null, '/x/') }],
  });
  for (const prop of ['Heading', 'HeaderLink', 'Logos', 'Image', 'Link']) assert.match(html, new RegExp(`data-epi-edit="${prop}"`), prop);
});

// ---- Class hooks: stable std-* names a demo's CSS (site/theme.css) styles --------------------------------------

const classes = (html: string) => new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)));

test('class hooks: every block carries the std-* names a demo\'s CSS relies on', () => {
  const expect = (name: string, html: string, hooks: string[]) => {
    const found = classes(html);
    for (const hook of hooks) assert.ok(found.has(hook), `${name}: ${hook}`);
  };
  expect('hero', render(StdHero, { Eyebrow: 'E', Headline: 'H', Subtext: 'S', PrimaryCta: link('Go', '/go/'), SecondaryCta: link('More', '/m/') }), [
    'std-hero', 'std-on-light', 'std-eyebrow', 'std-hero-headline', 'std-intro', 'std-btn', 'std-btn-primary', 'std-btn-secondary',
  ]);
  expect('cta band', render(StdCtaBand, { Eyebrow: 'E', Heading: 'H', Body: 'B', PrimaryCta: link('Go', '/go/') }), [
    'std-section', 'std-on-dark', 'std-eyebrow', 'std-heading', 'std-intro', 'std-btn', 'std-btn-primary',
  ]);
  expect('card grid', render(StdCardGrid, { Eyebrow: 'E', Heading: 'H', Intro: 'I', HeaderLink: link('All', '/a/'), Cards: [{ Tag: 'T', Title: 'A', Text: 'X', Link: link('Read', '/r/') }] }), [
    'std-section', 'std-on-light', 'std-header', 'std-eyebrow', 'std-heading', 'std-intro', 'std-header-link',
    'std-card', 'std-card-tag', 'std-card-title', 'std-card-text', 'std-card-link',
  ]);
  expect('logo strip', logoStrip([{ Image: image(), ImageAlt: 'A' }]), ['std-section', 'std-header', 'std-heading', 'std-logos', 'std-logo']);
  expect('feature list', features([{ Title: 'A' }]), ['std-section', 'std-header', 'std-heading']);
  expect('faq', faq([{ Question: 'Q', Answer: rich('A') }]), ['std-section', 'std-header', 'std-heading']);
});

test('class hooks: the base itself gives them no styling (they are for a demo\'s own CSS)', () => {
  const globals = readFileSync(join(process.cwd(), 'app', 'globals.css'), 'utf8');
  assert.doesNotMatch(globals, /\.std-/);
});
