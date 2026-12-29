import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import FxPanelView, { FxPanelHint } from '@/app/preview/FxPanelView';
import PreviewNotice from '@/app/preview/PreviewNotice';
import PreviewToolbar from '@/app/preview/PreviewToolbar';

/**
 * The preview-only tools live in one bar above the site, in the page flow. Floating over the page (CSS fixed), they
 * were covered by the CMS editor's overlays or ended up at the end of a long page, so nothing in the bar may float.
 */

const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(element);
const noop = () => {};
const FLOATING = /\b(fixed|absolute|sticky)\b/;

test('an empty bar renders nothing, so a preview with no tools has no empty strip', () => {
  assert.equal(html(createElement(PreviewToolbar, {})), '');
  assert.equal(html(createElement(PreviewToolbar, { start: null, end: null, notice: null })), '');
});

test('the bar holds the tools in order: panel on the left, the link on the right, the notice under both', () => {
  const out = html(
    createElement(PreviewToolbar, {
      start: createElement('span', null, 'PANEL'),
      end: createElement('span', null, 'LINK'),
      notice: createElement('span', null, 'NOTICE'),
    }),
  );
  assert.match(out, /data-preview-toolbar/);
  assert.ok(out.indexOf('PANEL') < out.indexOf('LINK') && out.indexOf('LINK') < out.indexOf('NOTICE'));
});

test('only a notice: just the notice strip, no empty row of tools', () => {
  const out = html(createElement(PreviewToolbar, { notice: createElement('span', null, 'NOTICE') }));
  assert.match(out, /NOTICE/);
  assert.equal(out.includes('justify-between'), false);
});

test('nothing in the bar floats over the page: the bar, the FX panel, its hint and the setup notice', () => {
  const parts = [
    html(createElement(PreviewToolbar, { start: 'x' })),
    html(
      createElement(FxPanelView, {
        result: { ok: true, sdkKeySet: true, status: 'ready', flagKey: 'page_x', variations: ['A'] },
        pending: false,
        open: true,
        environment: 'development',
        onToggle: noop,
        onSync: noop,
        onStart: noop,
        onRefresh: noop,
      }),
    ),
    html(createElement(FxPanelHint, { problems: ['OPTIMIZELY_FX_API_TOKEN is empty'] })),
    html(createElement(PreviewNotice, { title: 'T', detail: 'D' })),
  ];
  for (const part of parts) {
    const classes = [...part.matchAll(/class="([^"]*)"/g)].map((m) => m[1]).join(' ');
    assert.doesNotMatch(classes, FLOATING, part.slice(0, 80));
  }
});

test('the preview page puts the bar above the site chrome and keeps the tools out of the page content', () => {
  const page = readFileSync(join(process.cwd(), 'app', 'preview', 'page.tsx'), 'utf8');
  const bar = page.indexOf('<PreviewToolbar');
  const chrome = page.indexOf('<SiteChrome');
  assert.ok(bar > 0 && chrome > 0 && bar < chrome, 'PreviewToolbar comes before SiteChrome');
  const insideChrome = page.slice(chrome, page.indexOf('</SiteChrome>'));
  for (const tool of ['<FxPanel', '<PreviewNotice', 'Open on localhost']) {
    assert.equal(insideChrome.includes(tool), false, `${tool} is no longer rendered inside the site`);
  }
  assert.doesNotMatch(page, /className="[^"]*\bfixed\b/, 'nothing on the preview page is fixed');
});
