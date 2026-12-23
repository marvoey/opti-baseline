import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCss,
  cleanFamily,
  colorTokens,
  contrastOnWhite,
  cssImports,
  extractMeta,
  extractNavigation,
  extractOutline,
  findLogoCandidates,
  findStylesheetLinks,
  firstTypeface,
  formatReport,
  looksBlocked,
  parseColor,
  parseDecls,
  parseRules,
  rankColors,
  siteHeader,
  standaloneSvg,
  suggestPalette,
  summarizeFonts,
  toHex,
} from '../scripts/lib/brand-scan-core.mjs';

/**
 * brand:scan (scripts/brand-scan.mjs): the parsing core is pure, so these tests feed it small pages and
 * stylesheets shaped like the real ones the tool was tuned on (a navy-and-neon database company, a
 * Tailwind shop, a next/font site). Nothing here touches the network.
 */

const BASE = 'https://www.example.com/';

// ---- colours ----------------------------------------------------------------------------------------------

test('colour parsing: hex, rgb (comma and space syntax), hsl and oklch', () => {
  assert.deepEqual(parseColor('#0f8'), { r: 0, g: 255, b: 136, a: 1 });
  assert.deepEqual(parseColor('#001E2B'), { r: 0, g: 30, b: 43, a: 1 });
  assert.equal(parseColor('#00000080')!.a.toFixed(2), '0.50');
  assert.deepEqual(parseColor('rgb(0, 237, 100)'), { r: 0, g: 237, b: 100, a: 1 });
  assert.deepEqual(parseColor('rgb(0 237 100 / 50%)'), { r: 0, g: 237, b: 100, a: 0.5 });
  assert.equal(toHex(parseColor('hsl(120 100% 50%)')!), '#00ff00');
  assert.equal(toHex(parseColor('hsl(0, 100%, 50%)')!), '#ff0000');
  const blue = parseColor('oklch(62.3% 0.214 259.815)')!; // Tailwind 4's blue-500
  assert.ok(blue.b > 200 && blue.r < 90, 'a clear blue');
  assert.equal(parseColor('var(--x)'), null);
  assert.equal(parseColor('transparent'), null);
  assert.equal(parseColor('#12'), null);
});

test('colour tokens are found inside any value', () => {
  assert.deepEqual(colorTokens('1px solid #00ed64'), ['#00ed64']);
  assert.deepEqual(colorTokens('linear-gradient(90deg, rgb(0 0 0 / .5), hsl(10 50% 50%))'), ['rgb(0 0 0 / .5)', 'hsl(10 50% 50%)']);
  assert.deepEqual(colorTokens('none'), []);
});

test('contrast on white: a neon fails, a forest green passes', () => {
  assert.ok(contrastOnWhite(parseColor('#00ed64')!) < 2);
  assert.ok(contrastOnWhite(parseColor('#00684a')!) > 6);
  assert.ok(contrastOnWhite(parseColor('#ffffff')!) < 1.1);
});

// ---- CSS parsing --------------------------------------------------------------------------------------------

test('rules: nested at-rules are flattened, braces in strings and urls do not confuse it', () => {
  const css = `
    @charset "utf-8";
    @import url("theme.css");
    :root{--a:#fff}
    @media (min-width:600px){ .a{color:red} @supports (display:grid){ .b{color:blue} } }
    .c{background:url("data:image/svg+xml;utf8,<svg>{x}</svg>") no-repeat;color:green}
    @font-face{font-family:"X";src:url(x.woff2) format("woff2")}`;
  const rules = parseRules(css);
  assert.deepEqual(rules.map((r) => r.selector), [':root', '.a', '.b', '.c', '@font-face']);
  assert.deepEqual(parseDecls(rules[3].body).map((d) => d.prop), ['background', 'color'], 'the ; inside url() is not a separator');
});

test('declarations: !important is dropped, property names are lowercased', () => {
  assert.deepEqual(parseDecls('COLOR: Red !important; margin:0'), [
    { prop: 'color', value: 'Red' },
    { prop: 'margin', value: '0' },
  ]);
});

test('@import targets are listed', () => {
  assert.deepEqual(cssImports('@import url("a.css"); @import "b.css" screen; /* @import "c.css"; */ .x{}'), ['a.css', 'b.css']);
});

// ---- colour analysis ----------------------------------------------------------------------------------------

/** Shaped like a navy-and-neon marketing site: a dark header, green links, a neon accent, pale sections. */
const NAVY_SITE_CSS = `
  :root{ --brand-slate:#001e2b; --brand-forest:#00684a; --brand-spring:#00ed64; --tw-ring-color: rgb(59 130 246 / .5);
         --color-unused-red-500: oklch(63.7% .237 25.331); --text:var(--brand-forest) }
  body{ background:#fff; color:#3d4f58; font-family:"Sohne",-apple-system,sans-serif }
  h1,h2,h3{ font-family:"Sohne Condensed",sans-serif; color:#001e2b }
  code{ font-family:"Sohne Mono",monospace }
  header{ background:var(--brand-slate) } footer{ background-color:#001e2b }
  .hero{ background:#001e2b } .band{ background:#001e2b }
  a{ color:var(--text) } .link2{ color:#00684a } .link3{ color:#00684a } .link4{ color:#00684a }
  .btn{ background:var(--brand-spring); border:1px solid #00ed64; color:#001e2b } .btn2{ background:#00ed64 } .btn3{ background:#00ed64 } .btn4{ background:#00ed64 }
  .btn5{ background:#00ed64 } .btn6{ color:#00ed64 }
  .muted{ background:#f5f7fa } .muted2{ background:#f5f7fa }
  .shadow{ box-shadow:0 1px 2px rgba(0,0,0,.1) } .veil{ background:rgba(0,30,43,.4) }
  @font-face{font-family:"Sohne";font-weight:400;src:url(/fonts/sohne.woff2) format("woff2")}
  @font-face{font-family:"Sohne Condensed";font-weight:700;src:url(/fonts/sohne-c.woff2) format("woff2")}`;

test('analysis: variables are resolved and counted by use, and unused framework variables do not count', () => {
  const a = analyzeCss([NAVY_SITE_CSS]);
  const by = (hex: string) => a.colors.find((c) => c.hex === hex);
  assert.equal(by('#001e2b')!.bg, 4, 'header (through var(--brand-slate)), footer, hero and band');
  assert.ok(by('#00684a')!.total >= 4, 'through var(--text) and direct');
  assert.equal(by('#ef4444'), undefined, 'an unused Tailwind red variable is not a used colour');
  assert.equal(by('#3b82f6'), undefined, 'neither is --tw-ring-color');
  assert.equal(by('#000000'), undefined, 'translucent colours (shadows, veils) are ignored');
  assert.equal(a.tokens.find((t) => t.name === '--brand-spring')?.hex, '#00ed64');
  assert.ok(!a.tokens.some((t) => t.name.startsWith('--tw-')));
});

test('palette: the darkest, the readable primary and the neon accent come out right', () => {
  const s = suggestPalette(analyzeCss([NAVY_SITE_CSS]));
  assert.equal(s.darkest?.hex, '#001e2b');
  assert.equal(s.primary?.hex, '#00684a', 'a neon is not readable on white, so it is the accent');
  assert.equal(s.accent?.hex, '#00ed64', 'the same hue but much lighter still counts as the accent');
  assert.equal(s.surface?.hex, '#f5f7fa');
});

test('palette: a named variable is no shortcut to the primary when its colour is white or unreadable', () => {
  const css = `:root{--color-primary-1:#fff;--color-primary-lime:#abff44}
    .a{background:#197050}.b{background:#197050}.c{color:#197050}.d{color:#197050}.e{color:#197050}
    .f{background:#abff44}.g{background:#abff44}.h{background:#abff44}.i{background:#abff44}.j{background:#abff44}
    .k{background:#08251a}.l{background:#08251a}.m{background:#08251a}.n{background:#08251a}.o{background:#08251a}`;
  const s = suggestPalette(analyzeCss([css]));
  assert.equal(s.primary?.hex, '#197050');
  assert.equal(s.accent?.hex, '#abff44');
});

test('palette: a monochrome site gets no invented brand colour (rarely used colours are noise)', () => {
  const css = `.a{color:#212121}.b{background:#212121}.c{color:#212121}.d{color:#212121}.e{color:#212121}.f{color:#212121}
    .sale{color:#9c0f0f}.sale2{color:#9c0f0f}.link{color:#2b7fff}`;
  const s = suggestPalette(analyzeCss([css]));
  assert.equal(s.darkest?.hex, '#212121');
  assert.equal(s.primary, undefined);
  assert.equal(s.accent, undefined);
});

test('ranking: brand colours and neutrals are kept apart', () => {
  const r = rankColors(analyzeCss([NAVY_SITE_CSS]));
  assert.ok(r.brand.every((c) => c.s >= 0.18), 'no grey among the brand colours');
  assert.ok(r.neutrals.some((c) => c.hex === '#ffffff'));
  assert.ok(r.brand.every((c, i) => i === 0 || r.brand[i - 1].total >= c.total), 'most used first');
});

// ---- fonts --------------------------------------------------------------------------------------------------

test('fonts: system stacks are skipped and build-tool names are cleaned', () => {
  assert.equal(firstTypeface('-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'), 'Roboto');
  assert.equal(firstTypeface('system-ui, sans-serif'), null);
  assert.equal(firstTypeface('"Sohne", sans-serif'), 'Sohne');
  assert.equal(cleanFamily('__Inter_5d3b04'), 'Inter');
  assert.equal(cleanFamily('__Open_Sans_Fallback_1a2b3c'), 'Open Sans');
  assert.equal(cleanFamily('"Inter Fallback"'), 'Inter');
});

test('fonts: body, heading and mono roles come from where the family is used', () => {
  const f = summarizeFonts(analyzeCss([NAVY_SITE_CSS]));
  assert.equal(f.body, 'Sohne');
  assert.equal(f.heading, 'Sohne Condensed');
  assert.equal(f.mono, 'Sohne Mono');
  assert.deepEqual(f.faces.map((x) => x.family), ['Sohne', 'Sohne Condensed']);
  assert.equal(f.faces[0].source, 'self-hosted');
});

test('fonts: Google-hosted and font variables are recognised', () => {
  const css = `@font-face{font-family:'Inter';src:url(https://fonts.gstatic.com/s/inter/x.woff2) format('woff2')}
    :root{--font-heading:"Playfair Display",serif;--font-size-base:16px}`;
  const f = summarizeFonts(analyzeCss([css]));
  assert.equal(f.faces[0].source, 'google');
  assert.equal(f.heading, 'Playfair Display');
});

// ---- HTML ---------------------------------------------------------------------------------------------------

const PAGE = (head: string, body: string) => `<!doctype html><html lang="en"><head>${head}</head><body>${body}</body></html>`;

test('meta: title, description, theme colour, icons and the og image', () => {
  const m = extractMeta(
    PAGE(
      `<title>Acme &amp; Co | Home</title><meta name="description" content="We make things"><meta name="theme-color" content="#123456">
       <meta property="og:image" content="/img/og.png"><meta property="og:site_name" content="Acme">
       <link rel="icon" href="/favicon.ico"><link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/touch.png">`,
      '',
    ),
    BASE,
  );
  assert.equal(m.title, 'Acme & Co | Home');
  assert.equal(m.description, 'We make things');
  assert.equal(m.themeColor, '#123456');
  assert.equal(m.siteName, 'Acme');
  assert.equal(m.ogImage, 'https://www.example.com/img/og.png');
  assert.equal(m.lang, 'en');
  assert.deepEqual(m.icons.map((i: { href: string }) => i.href), ['https://www.example.com/favicon.ico', 'https://www.example.com/icon.svg', 'https://www.example.com/touch.png']);
});

test('stylesheets: preload-as-style counts, print-only does not, order is kept and duplicates dropped', () => {
  const html = PAGE(
    `<link rel="stylesheet" href="/a.css"><link rel="preload" as="style" href="/b.css"><link rel="stylesheet" media="print" href="/print.css">
     <link rel="preload" as="font" href="/f.woff2"><link rel="stylesheet" href="https://cdn.example.net/c.css"><link rel="stylesheet" href="/a.css">`,
    '',
  );
  assert.deepEqual(findStylesheetLinks(html, BASE), ['https://www.example.com/a.css', 'https://www.example.com/b.css', 'https://cdn.example.net/c.css']);
});

test('logo: the home link in a <header> that holds an image', () => {
  const html = PAGE('', `<header><a href="/" class="brand"><img src="/img/logo.svg" alt="Acme"></a><nav><a href="/x">X</a></nav></header><main><img src="/hero.jpg" alt="logo wall"></main>`);
  const [best] = findLogoCandidates(html, BASE);
  assert.equal(best.kind, 'img');
  assert.equal(best.url, 'https://www.example.com/img/logo.svg');
  assert.match(best.source, /header link/);
});

test('logo: a site without a <header> element still gives its logo (first <nav>, inline svg)', () => {
  const html = PAGE('', `<div class="top"><a href="https://www.example.com" aria-label="Acme home"><svg viewBox="0 0 10 10"><path d="M0 0h10v10z"/></svg></a><nav><a href="/p">Products</a></nav></div>`);
  const [best] = findLogoCandidates(html, BASE);
  assert.equal(best.kind, 'svg');
  assert.match(best.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox/, 'saved as a standalone file: xmlns added');
  assert.match(best.svg, /<\/svg>$/);
});

test('logo: a mark and a wordmark in one home link are both listed, the larger one first', () => {
  const mark = '<svg viewBox="0 0 10 10"><path d="M0 0h10v10z"/></svg>';
  const word = `<svg viewBox="0 0 100 20"><path d="${'M0 0h100v20z'.repeat(20)}"/></svg>`;
  const html = PAGE('', `<header><a href="/">${mark}${word}</a></header>`);
  const logos = findLogoCandidates(html, BASE);
  assert.equal(logos.length, 2);
  assert.ok(logos[0].svg.length > logos[1].svg.length, 'the wordmark comes first');
  assert.match(logos[0].source, /part 1 of 2/);
  assert.match(logos[1].source, /part 2 of 2/);
});

test('logo: an svg that only points at a sprite symbol is resolved, or flagged when the sprite is missing', () => {
  const sprite = `<svg style="display:none"><symbol id="logo" viewBox="0 0 20 8"><path d="M0 0h20v8z"/></symbol></svg>`;
  const header = `<header><a href="/"><svg><use href="#logo"></use></svg></a></header>`;
  const [ok] = findLogoCandidates(PAGE('', sprite + header), BASE);
  assert.match(ok.svg, /<symbol|viewBox="0 0 20 8"/);
  assert.match(ok.svg, /<path d="M0 0h20v8z"\/>/);
  const [missing] = findLogoCandidates(PAGE('', header), BASE);
  assert.equal(missing.needsSprite, true);
  assert.equal(missing.svg, null);
  assert.equal(standaloneSvg('<svg><use href="#x"/></svg>', '').needsSprite, true);
});

test('logo: structured data is the fallback, and nothing found means an empty list', () => {
  const ld = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Acme","logo":"/brand/mark.png"}</script>`;
  const [best] = findLogoCandidates(PAGE(ld, '<main>No header here</main>'), BASE);
  assert.equal(best.url, 'https://www.example.com/brand/mark.png');
  assert.match(best.source, /JSON-LD/);
  assert.deepEqual(findLogoCandidates(PAGE('', '<main>Nothing</main>'), BASE), []);
});

test('site header: <header> first, then role=banner, then the first <nav>', () => {
  assert.match(siteHeader(PAGE('', '<header id="h">A</header><nav>B</nav>')), /id="h"/);
  assert.match(siteHeader(PAGE('', '<div role="banner">A</div><nav>B</nav>')), /role="banner"/);
  assert.match(siteHeader(PAGE('', '<p>x</p><nav id="n"><a href="/">B</a></nav>')), /id="n"/);
});

test('navigation: header links and buttons, footer groups with their headings (styles and scripts ignored)', () => {
  const html = PAGE(
    '',
    `<header><nav><a href="/products">Products</a><a href="/pricing">Pricing</a><a class="btn btn-primary" href="/signup">Sign up</a></nav></header>
     <footer><style>.x{color:red}</style>
       <div><p class="css-1a">Company</p><ul><li><a href="/about">About</a></li><li><a href="/careers">Careers</a></li></ul></div>
       <div><h3>Support</h3><ul><li><a href="/help">Help centre</a></li></ul></div>
       <div><ul><li><a href="/privacy">Privacy Policy</a></li></ul></div></footer>`,
  );
  const nav = extractNavigation(html, BASE);
  assert.deepEqual(nav.header.map((l) => l.text), ['Products', 'Pricing', 'Sign up']);
  assert.deepEqual(nav.buttons.map((l) => l.text), ['Sign up']);
  assert.deepEqual(nav.footer.map((g) => g.heading), ['Company', 'Support', ''], 'the last list has no heading of its own');
  assert.deepEqual(nav.footer[0].links.map((l) => l.text), ['About', 'Careers']);
  assert.deepEqual(nav.legal.map((l) => l.text), ['Privacy Policy']);
});

test('outline: headings, entities decoded', () => {
  const o = extractOutline(PAGE('', '<h1>Hello &amp; welcome</h1><h2>One</h2><h2><span>Two</span></h2><h3>Three</h3>'));
  assert.deepEqual(o, { h1: ['Hello & welcome'], h2: ['One', 'Two'], h3: ['Three'] });
});

test('blocked: status codes and challenge pages are told apart from real pages', () => {
  assert.equal(looksBlocked(403, ''), true);
  assert.equal(looksBlocked(429, ''), true);
  assert.equal(looksBlocked(200, '<title>Just a moment...</title>'), true);
  assert.equal(looksBlocked(200, PAGE('<title>Acme</title>', '<p>Welcome</p>')), false);
  assert.equal(looksBlocked(200, `${'x'.repeat(50000)} captcha`), false, 'a long page that merely mentions a captcha is a page');
});

// ---- the report ---------------------------------------------------------------------------------------------

test('report: every section is there and it stays short enough to read', () => {
  const analysis = analyzeCss([NAVY_SITE_CSS]);
  const ranked = rankColors(analysis);
  const html = PAGE('<title>Acme</title><link rel="icon" href="/favicon.ico">', `<header><a href="/"><img src="/l.svg" alt="Acme"></a></header><h1>Hi</h1>`);
  const text = formatReport({
    url: BASE,
    finalUrl: BASE,
    status: 200,
    ms: 12,
    htmlKB: 1,
    sheets: { found: 1, read: 1, failed: 0 },
    warnings: [],
    meta: extractMeta(html, BASE),
    palette: { suggestion: suggestPalette(analysis), tokens: analysis.tokens, brand: ranked.brand, neutrals: ranked.neutrals, distinct: ranked.distinct },
    fonts: summarizeFonts(analysis),
    logos: findLogoCandidates(html, BASE),
    nav: extractNavigation(html, BASE),
    outline: extractOutline(html),
  });
  for (const heading of ['Site', 'Colours', 'Fonts', 'Logo and icons', 'Navigation', 'Headlines']) assert.match(text, new RegExp(`^${heading}`, 'm'), heading);
  assert.match(text, /darkest\s+#001e2b/);
  assert.ok(text.split('\n').length < 90, 'a report Mark can read without wading');
});
