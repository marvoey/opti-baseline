import type { Metadata } from 'next';
import Link from 'next/link';
import CodeFile from '../_components/CodeFile';
import Callout from '../_components/Callout';
import Walkthrough, { type WalkthroughStep } from '../_components/Walkthrough';
import ZoomFigure from '../_components/ZoomFigure';
import type { Anchor } from '../_components/CodeFile';

export const metadata: Metadata = { title: 'How a request becomes a page | Docs' };

const PAGE = 'app/[locale]/[[...slug]]/page.tsx';

/** One step: prose on the left, a slice of a real file on the right with the `focus` parts lit up. */
function step(
  title: string,
  body: React.ReactNode,
  file: string,
  show: Anchor,
  focus: Anchor[],
): WalkthroughStep {
  return { title, body, code: <CodeFile file={file} show={show} focus={focus} /> };
}

const steps: WalkthroughStep[] = [
  step(
    'The browser asks for /vb-demo',
    <>
      Every visit starts as a URL. This site is set to <code>trailingSlash: true</code>, so a request for
      <code> /vb-demo</code> is first redirected to <code>/vb-demo/</code>. Only then does the rest of the
      app run. The trailing slash matches how Optimizely stores page URLs.
    </>,
    'next.config.ts',
    { start: 'const nextConfig', end: 'async headers()' },
    [{ start: 'trailingSlash: true' }],
  ),
  step(
    'The proxy decides who it applies to',
    <>
      <code>proxy.ts</code> runs before any page. Its <code>matcher</code> says which URLs it looks at: everything
      except the API, Next.js internals, <code>/preview</code>, <code>/admin</code>, <code>/docs</code> and files with
      a dot in the name (like <code>logo.svg</code>). This docs page is one of the skipped ones.
    </>,
    'proxy.ts',
    { start: 'export const config', end: '};' },
    [{ start: 'matcher: [', end: '],' }],
  ),
  step(
    'The proxy picks one of three outcomes',
    <>
      It looks at the first part of the path. <strong>/en/…</strong> is redirected to the clean URL.
      <strong> /fr/…</strong> (another known language) is let through. Anything else, like
      <code> /vb-demo</code>, is <strong>rewritten</strong> to <code>/en/vb-demo</code>: the page is chosen
      as if that was the URL, but the browser still shows <code>/vb-demo</code>. The last two outcomes both end in
      <code> toPage</code>, defined just above: it passes the request on and, only when Feature Experimentation is
      switched on, first gives the visitor an ID (a cookie) that the page uses to pick what to show them.
    </>,
    'proxy.ts',
    { start: 'export function proxy', end: 'return toPage(request, new URL' },
    [
      { start: 'if (seg === DEFAULT_LOCALE)', end: 'NextResponse.redirect' },
      { start: 'KNOWN_LOCALE_SEGMENTS.includes(seg)', end: 'return toPage(request);' },
      { start: 'const rewritten', end: 'return toPage(request, new URL' },
    ],
  ),
  step(
    'Next.js matches the URL to a folder',
    <>
      Folders under <code>app/</code> are routes. In <code>[locale]/[[...slug]]</code>, <code>[locale]</code>
      captures the first segment (<code>en</code>) and <code>[[...slug]]</code> captures everything after it
      (<code>[&quot;vb-demo&quot;]</code>, or nothing for the home page). They arrive as <code>params</code>, which
      is a Promise in Next.js 16, hence the <code>await</code>.
    </>,
    PAGE,
    { start: 'async function loadRoute', end: 'return { locale, slug, content }' },
    [{ start: 'await params', end: 'localeFromSegment(segment)' }],
  ),
  step(
    'Is it a language we know?',
    <>
      <code>localeFromSegment</code> turns <code>en</code> into a full locale record. An unknown first segment,
      such as a path the proxy skipped, gives <code>undefined</code> and the page will show a 404.
    </>,
    'lib/locales.ts',
    { start: 'export function localeFromSegment', end: '^}' },
    [{ start: 'export function localeFromSegment', end: '^}' }],
  ),
  step(
    'Layouts wrap the page, outside in',
    <>
      A layout is a component that wraps the page and every page under it. <code>app/[locale]/layout.tsx</code> works
      out the site and locale, then puts the page (<code>children</code>) inside the HTML shell and the site
      chrome (header, nav, footer).
    </>,
    'app/[locale]/layout.tsx',
    { start: 'export default async function LocaleLayout', end: '^  );' },
    [{ start: 'const { locale: segment } = await params', end: '</RootDocument>' }],
  ),
  step(
    'The HTML shell',
    <>
      <code>RootDocument</code> draws the <code>&lt;html&gt;</code> and <code>&lt;body&gt;</code> tags, with the
      language from the URL. Importing it also loads global CSS and <code>cms/registry.ts</code>, which sets
      up the CMS connection (step 12).
    </>,
    'app/_components/RootDocument.tsx',
    { start: 'export default function RootDocument', end: '{children}' },
    [{ start: '<html lang', end: '{children}' }],
  ),
  step(
    'Which website is this?',
    <>
      The same code serves several sites. <code>resolveSite</code> reads the <code>Host</code> header to find the
      address this request came to, because the CMS files pages per website. It is wrapped in <code>cache</code>,
      so layouts and pages that call it share one answer per request.
    </>,
    'lib/site.ts',
    { start: 'export const resolveSite', end: '});' },
    [{ start: 'export const resolveSite', end: '});' }],
  ),
  step(
    'The page asks for its content',
    <>
      Back in <code>page.tsx</code>, the default export <code>Page</code> loads the content. Three things can
      happen: no known language (404), no content (home fallback or 404), or content, which is handed to
      <code> OptimizelyComponent</code>. Pages are Server Components: this all runs on the server.
    </>,
    PAGE,
    { start: 'async function Page(', end: 'export default withAppContext' },
    [{ start: 'async function Page(', end: '^}' }],
  ),
  step(
    'Asking Optimizely Graph',
    <>
      <code>findPage</code> asks Optimizely Graph (the CMS content API) for a page at this path, for this site. For the
      default language it tries <code>/vb-demo/</code>, then <code>/en/vb-demo/</code>. Other languages try their own
      path, then fall back to the default language page.
    </>,
    'lib/cms/content.ts',
    { start: 'export async function findPage', end: 'if (isDefault) return' },
    [{ start: 'const atPath', end: 'if (isDefault) return' }],
  ),
  step(
    'One lookup per request',
    <>
      Both the page and <code>generateMetadata</code> (the page title and tags) need the content. React&apos;s
      <code> cache</code> makes them share one Graph call during a request, instead of two.
    </>,
    'lib/cms/content.ts',
    { start: 'const loadPage = cache', end: 'export function getPage' },
    [{ start: 'const loadPage = cache', end: '^);' }],
  ),
  step(
    'Which component draws this content?',
    <>
      Graph says what kind of content it is (<code>Page</code>, <code>RichTextBlock</code>, ...).
      <code> OptimizelyComponent</code> looks that name up in the registry built here and renders the matching React
      component.
    </>,
    'cms/registry.ts',
    { start: 'initReactComponentRegistry({', end: '^});' },
    [{ start: 'initReactComponentRegistry({', end: '^});' }],
  ),
  step(
    'Components render the blocks',
    <>
      The <code>Page</code> component loops over the blocks the editor added and renders each with
      <code> OptimizelyComponent</code> again, so every block finds its own component (like <code>RichText</code>). The
      result is HTML, streamed to the browser and made interactive there.
    </>,
    'cms/Page.tsx',
    { start: 'export default function Page', end: '^}' },
    [{ start: 'const items', end: '</main>' }],
  ),
];

export default function RequestLifecyclePage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <p className="text-sm">
        <Link href="/docs/" className="text-blue-800 hover:underline">
          Docs
        </Link>{' '}
        / How a request becomes a page
      </p>
      <h1 className="mt-2 font-display text-4xl font-bold text-slate-900">How a request becomes a page</h1>
      <p className="mt-3 max-w-3xl text-lg text-slate-600">
        Follow a visit to <code>/vb-demo</code> through the code, one step at a time. The code on this page is read
        straight from the project&apos;s files, so it is always what the site really runs.
      </p>

      <div className="mt-8 max-w-3xl">
        <ZoomFigure
          src="/docs/request-journey.svg"
          alt="Nine boxes in order: browser, proxy, route match, layouts, page, Optimizely Graph, registry, components, HTML."
          caption="The journey of one request."
        />
        <Callout title="Words you will meet">
          <strong>Server Component</strong>: a React component that runs on the server and sends HTML.
          <strong> Rewrite</strong>: serve a different page than the URL says, without changing the address bar.
          <strong> Redirect</strong>: tell the browser to go to a different URL.
          <strong> Layout</strong>: a component that wraps pages. <strong>Params</strong>: the parts of the URL that
          matched the folder names in square brackets.
        </Callout>
      </div>

      <h2 className="mb-4 mt-12 text-2xl font-bold text-slate-900">The steps</h2>
      <p className="mb-6 text-slate-600">
        Pick a step (or use the up and down arrow keys). Bright lines are the point of the step, dimmed lines are
        context. Use <em>Zoom in</em> for a larger view.
      </p>
      <Walkthrough steps={steps} />

      <h2 className="mb-3 mt-16 text-2xl font-bold text-slate-900">Other paths a request can take</h2>
      <ul className="max-w-3xl list-disc space-y-2 pl-5 text-slate-700">
        <li>
          <strong>/preview</strong>: the CMS editor opens this URL inside an iframe. It skips the proxy and has its own
          root layout (<code>app/preview/layout.tsx</code>), and it loads a draft with <code>getPreview</code> instead
          of a published page. The page draws the site chrome itself, in the language of the draft, because a layout
          cannot read the <code>loc</code> parameter.
        </li>
        <li>
          <strong>/admin</strong>: the proxy asks for a password (HTTP Basic) before the page runs.
        </li>
        <li>
          <strong>Errors and missing pages</strong>: <code>error.tsx</code> catches a failure while loading,
          <code> not-found.tsx</code> and <code>NotFoundPage</code> draw the 404.
        </li>
        <li>
          <strong>/docs</strong> (this page): excluded in the proxy matcher, with its own root layout.
        </li>
      </ul>
    </main>
  );
}
