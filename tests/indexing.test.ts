import { test } from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../next.config';
import {
  AI_CRAWLERS,
  aiCrawlerPattern,
  aiCrawlersAllowed,
  contentSignal,
  indexingAllowed,
  indexingHeaders,
  NOINDEX_VALUE,
  robotsFor,
} from '@/lib/indexing';
import { isNoindex } from '@/lib/seo';

test('indexing is off unless ALLOW_INDEXING is exactly "true"', () => {
  assert.equal(indexingAllowed({}), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: '' }), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: 'false' }), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: '1' }), false, '"1" and "yes" do not count');
  assert.equal(indexingAllowed({ ALLOW_INDEXING: 'yes' }), false);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: 'true' }), true);
  assert.equal(indexingAllowed({ ALLOW_INDEXING: ' TRUE ' }), true, 'case and surrounding spaces are forgiven');
});

test('indexing off: every path is noindex, and so is /preview', () => {
  const rules = indexingHeaders(false);
  assert.deepEqual(rules.map((r) => r.source), ['/:path*', '/preview/:path*', '/docs/:path*']);
  for (const rule of rules) assert.deepEqual(rule.headers, [{ key: 'X-Robots-Tag', value: NOINDEX_VALUE }]);
  assert.match(NOINDEX_VALUE, /^noindex, nofollow/);
});

test('indexing on: only /preview and /docs stay noindex', () => {
  const rules = indexingHeaders(true);
  assert.deepEqual(rules.map((r) => r.source), ['/preview/:path*', '/docs/:path*']);
  assert.equal(rules[0].headers[0].key, 'X-Robots-Tag');
});

test('robots.txt keeps crawling open so a crawler can read the noindex header', () => {
  for (const allowed of [false, true]) {
    const robots = robotsFor('https://demo.example.com', allowed);
    assert.deepEqual(robots.rules, { userAgent: '*', allow: '/', disallow: ['/admin/', '/preview/'] });
  }
});

test('robots.txt: the sitemap is offered only when indexing is allowed and the origin is known', () => {
  assert.equal(robotsFor('https://demo.example.com', false).sitemap, undefined);
  assert.equal(robotsFor(undefined, true).sitemap, undefined);
  assert.equal(robotsFor('https://demo.example.com', true).sitemap, 'https://demo.example.com/sitemap.xml');
});

test('Robots Directives: noindex is found among other tokens, in any case; nothing else counts', () => {
  assert.equal(isNoindex('noindex'), true);
  assert.equal(isNoindex('NoIndex, nofollow'), true);
  assert.equal(isNoindex('nofollow, noindex'), true);
  assert.equal(isNoindex('nofollow'), false);
  assert.equal(isNoindex('index, follow'), false);
  assert.equal(isNoindex(''), false);
  assert.equal(isNoindex(undefined), false);
  assert.equal(isNoindex(null), false);
});

// ── AI crawlers (ALLOW_AI_CRAWLERS, opt-in) ───────────────────────────────────

/** A user agent as a real crawler sends it. */
const UA: Record<string, string> = {
  GPTBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot',
  'ChatGPT-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
  'OAI-SearchBot': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot',
  ClaudeBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
  'Claude-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
  'Claude-SearchBot': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +Claude-SearchBot@anthropic.com)',
  PerplexityBot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
  'Perplexity-User': 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
  GoogleOther: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 (compatible; GoogleOther)',
};
const NOT_AI = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
  'Mozilla/5.0 (compatible; DuckDuckBot/1.1; +http://duckduckgo.com/duckduckbot.html)',
  'Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)',
  'gptbot lowercase is not the published token',
  'curl/8.5.0',
  '',
];

/** How Next matches a `missing` header rule: the value is a regular expression anchored at both ends. */
function nextMatches(value: string, header: string): boolean {
  return new RegExp(`^${value}$`).test(header);
}

test('AI crawlers are off unless ALLOW_AI_CRAWLERS is exactly "true"', () => {
  assert.equal(aiCrawlersAllowed({}), false);
  assert.equal(aiCrawlersAllowed({ ALLOW_AI_CRAWLERS: '' }), false);
  assert.equal(aiCrawlersAllowed({ ALLOW_AI_CRAWLERS: 'false' }), false);
  assert.equal(aiCrawlersAllowed({ ALLOW_AI_CRAWLERS: '1' }), false);
  assert.equal(aiCrawlersAllowed({ ALLOW_AI_CRAWLERS: 'yes' }), false);
  assert.equal(aiCrawlersAllowed({ ALLOW_AI_CRAWLERS: 'true' }), true);
  assert.equal(aiCrawlersAllowed({ ALLOW_AI_CRAWLERS: ' TRUE ' }), true);
  assert.equal(aiCrawlersAllowed({ ALLOW_INDEXING: 'true' }), false, 'indexing does not imply AI crawlers');
});

test('without the flag nothing changes: no exemption, no Content-Signal', () => {
  for (const allowed of [false, true]) {
    for (const rule of indexingHeaders(allowed)) {
      assert.equal(rule.missing, undefined);
      assert.ok(rule.headers.every((h) => h.key !== 'Content-Signal'));
    }
    assert.deepEqual(indexingHeaders(allowed), indexingHeaders(allowed, false));
  }
  const robots = robotsFor('https://demo.example.com', false);
  assert.ok(!Array.isArray(robots.rules), 'one group, as before');
});

test('the crawler list is safe to put in a regular expression, and has no duplicates', () => {
  for (const name of AI_CRAWLERS) assert.match(name, /^[A-Za-z0-9-]+$/, name);
  assert.equal(new Set(AI_CRAWLERS).size, AI_CRAWLERS.length);
  assert.ok(AI_CRAWLERS.length >= 13);
});

test('the user-agent pattern matches real AI crawlers and nothing else, the way Next applies it', () => {
  const pattern = aiCrawlerPattern();
  for (const [name, ua] of Object.entries(UA)) assert.ok(nextMatches(pattern, ua), name);
  for (const ua of NOT_AI) assert.ok(!nextMatches(pattern, ua), JSON.stringify(ua));
  // Every listed token matches on its own, so none is lost in the pattern.
  for (const name of AI_CRAWLERS) assert.ok(nextMatches(pattern, `Mozilla/5.0 (compatible; ${name}/1.0)`), name);
  // Search engines are not AI crawlers just because their name looks similar.
  assert.ok(!nextMatches(pattern, 'Googlebot'));
  assert.ok(!nextMatches(pattern, 'Google-InspectionTool'));
});

test('indexing off, AI crawlers on: noindex for everyone except them; /preview and /docs for everyone', () => {
  const rules = indexingHeaders(false, true);
  const noindex = rules.filter((r) => r.headers.some((h) => h.key === 'X-Robots-Tag'));
  assert.deepEqual(noindex.map((r) => r.source), ['/:path*', '/preview/:path*', '/docs/:path*']);

  const [site, preview, docs] = noindex;
  assert.deepEqual(site.missing, [{ type: 'header', key: 'user-agent', value: aiCrawlerPattern() }]);
  assert.equal(preview.missing, undefined, 'an AI crawler may not index the editor surface');
  assert.equal(docs.missing, undefined);
  for (const rule of noindex) assert.deepEqual(rule.headers, [{ key: 'X-Robots-Tag', value: NOINDEX_VALUE }]);
});

test('indexing on, AI crawlers on: no site-wide noindex to exempt anyone from; /preview and /docs still noindex', () => {
  const rules = indexingHeaders(true, true);
  const noindex = rules.filter((r) => r.headers.some((h) => h.key === 'X-Robots-Tag'));
  assert.deepEqual(noindex.map((r) => r.source), ['/preview/:path*', '/docs/:path*']);
  assert.ok(noindex.every((r) => r.missing === undefined));
});

test('Content-Signal: training never; search follows ALLOW_INDEXING; the editor and docs say no to AI input', () => {
  assert.equal(contentSignal(false, true), 'search=no, ai-input=yes, ai-train=no');
  assert.equal(contentSignal(true, true), 'search=yes, ai-input=yes, ai-train=no');
  assert.equal(contentSignal(false, false), 'search=no, ai-input=no, ai-train=no');

  const signals = (allowed: boolean) =>
    Object.fromEntries(
      indexingHeaders(allowed, true)
        .filter((r) => r.headers.some((h) => h.key === 'Content-Signal'))
        .map((r) => [r.source, r.headers[0].value]),
    );
  assert.deepEqual(signals(false), {
    '/:path*': 'search=no, ai-input=yes, ai-train=no',
    '/preview/:path*': 'search=no, ai-input=no, ai-train=no',
    '/docs/:path*': 'search=no, ai-input=no, ai-train=no',
  });
  assert.equal(signals(true)['/:path*'], 'search=yes, ai-input=yes, ai-train=no');
  assert.equal(signals(true)['/preview/:path*'], 'search=no, ai-input=no, ai-train=no');
});

test('Content-Signal: the specific rules come after the general one (the last match wins)', () => {
  const sources = indexingHeaders(false, true)
    .filter((r) => r.headers.some((h) => h.key === 'Content-Signal'))
    .map((r) => r.source);
  assert.deepEqual(sources, ['/:path*', '/preview/:path*', '/docs/:path*']);
});

test('robots.txt with AI crawlers: one group for everyone, then one named group per crawler', () => {
  const robots = robotsFor('https://demo.example.com', false, true);
  assert.ok(Array.isArray(robots.rules));
  const groups = robots.rules as Array<{ userAgent: string; allow: string; disallow: string[]; other: Record<string, string> }>;
  assert.deepEqual(groups.map((g) => g.userAgent), ['*', ...AI_CRAWLERS]);
  for (const g of groups) {
    assert.equal(g.allow, '/');
    assert.deepEqual(g.other, { 'Content-Signal': 'search=no, ai-input=yes, ai-train=no' });
  }
});

test('robots.txt with AI crawlers: a named crawler is not let into /admin/ or /preview/ (it ignores the * group)', () => {
  const groups = robotsFor('https://demo.example.com', false, true).rules as Array<{ userAgent: string; disallow: string[] }>;
  const everyone = groups.find((g) => g.userAgent === '*')!;
  assert.deepEqual(everyone.disallow, ['/admin/', '/preview/']);
  for (const g of groups) assert.deepEqual(g.disallow, everyone.disallow, g.userAgent);
});

test('robots.txt with AI crawlers: the sitemap rule is unchanged, and search follows ALLOW_INDEXING', () => {
  assert.equal(robotsFor('https://demo.example.com', false, true).sitemap, undefined);
  assert.equal(robotsFor('https://demo.example.com', true, true).sitemap, 'https://demo.example.com/sitemap.xml');
  const groups = robotsFor('https://demo.example.com', true, true).rules as Array<{ other: Record<string, string> }>;
  assert.ok(groups.every((g) => g.other['Content-Signal'] === 'search=yes, ai-input=yes, ai-train=no'));
});

// ── next.config.ts reads both flags ───────────────────────────────────────────

async function configHeaders(env: Record<string, string | undefined>) {
  const saved = { i: process.env.ALLOW_INDEXING, a: process.env.ALLOW_AI_CRAWLERS };
  const restore = (name: string, value: string | undefined) =>
    value === undefined ? delete process.env[name] : (process.env[name] = value);
  restore('ALLOW_INDEXING', env.ALLOW_INDEXING);
  restore('ALLOW_AI_CRAWLERS', env.ALLOW_AI_CRAWLERS);
  try {
    return await nextConfig.headers!();
  } finally {
    restore('ALLOW_INDEXING', saved.i);
    restore('ALLOW_AI_CRAWLERS', saved.a);
  }
}

test('next.config: no flags is the old behaviour', async () => {
  const rules = await configHeaders({});
  assert.equal(rules.filter((r) => r.headers.some((h) => h.key === 'Content-Signal')).length, 0);
  assert.equal(rules.filter((r) => 'missing' in r && r.missing).length, 0);
  assert.equal(rules.filter((r) => r.headers.some((h) => h.key === 'X-Robots-Tag')).length, 3);
});

test('next.config: ALLOW_AI_CRAWLERS=true reaches the header rules; the CSP rule for /preview is kept', async () => {
  const rules = await configHeaders({ ALLOW_AI_CRAWLERS: 'true' });
  assert.equal(rules.filter((r) => r.headers.some((h) => h.key === 'Content-Signal')).length, 3);
  assert.equal(rules.filter((r) => 'missing' in r && r.missing).length, 1);
  assert.ok(rules.some((r) => r.headers.some((h) => h.key === 'Content-Security-Policy')));
});

test('next.config: ALLOW_INDEXING=true with the AI flag changes the signal, not the /preview noindex', async () => {
  const rules = await configHeaders({ ALLOW_INDEXING: 'true', ALLOW_AI_CRAWLERS: 'true' });
  const site = rules.find((r) => r.source === '/:path*' && r.headers.some((h) => h.key === 'Content-Signal'));
  assert.equal(site?.headers[0].value, 'search=yes, ai-input=yes, ai-train=no');
  assert.equal(rules.filter((r) => r.headers.some((h) => h.key === 'X-Robots-Tag')).length, 2);
});