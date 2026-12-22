import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTree } from '@/lib/navTree';
import { DEFAULT_LOCALE, DEFAULT_LOCALE_ENTRY, LOCALES } from '@/lib/locales';
import type { NavPage } from '@/lib/cms/content';

const p = (path: string, name: string, sortOrder = 0): NavPage => ({
  _metadata: { displayName: name, sortOrder, url: { hierarchical: path } },
});

test('rebuilds the hierarchy from URLs, in CMS sort order', () => {
  const tree = buildTree(
    [p('/', 'Home'), p('/products/', 'Products', 2), p('/products/widgets/', 'Widgets'), p('/about/', 'About', 1)],
    DEFAULT_LOCALE_ENTRY,
    DEFAULT_LOCALE,
  );
  assert.deepEqual(tree.home, { label: 'Home', href: '/' });
  assert.deepEqual(
    tree.items.map((n) => [n.label, n.href, n.children.map((c) => c.href)]),
    [
      ['About', '/about/', []],
      ['Products', '/products/', ['/products/widgets/']],
    ],
  );
});

test('drops a default-locale prefix from pages outside the start page', () => {
  const tree = buildTree([p(`/${DEFAULT_LOCALE}/elsewhere/`, 'Elsewhere')], DEFAULT_LOCALE_ENTRY, DEFAULT_LOCALE);
  assert.deepEqual(tree.items.map((n) => n.href), ['/elsewhere/']);
});

test('an orphan (no page for its parent folder) goes to the top level', () => {
  const tree = buildTree([p('/a/b/', 'B')], DEFAULT_LOCALE_ENTRY, DEFAULT_LOCALE);
  assert.deepEqual(tree.items.map((n) => n.label), ['B']);
});

const other = LOCALES.find((l) => l.routeSegment);
test('another locale: its prefix is dropped from the path and added to the links', { skip: !other && 'only the default locale is enabled' }, () => {
  const seg = other!.routeSegment;
  const tree = buildTree([p(`/${seg}/`, 'Home'), p(`/${seg}/about/`, 'About')], other!, DEFAULT_LOCALE);
  assert.deepEqual(tree.home, { label: 'Home', href: `/${seg}/` });
  assert.deepEqual(tree.items.map((n) => n.href), [`/${seg}/about/`]);
});
