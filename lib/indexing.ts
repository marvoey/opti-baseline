import type { MetadataRoute } from 'next';

/**
 * Whether search engines may list this deployment. Demo sites are built with a prospect's content,
 * so the answer is NO unless a deployment sets ALLOW_INDEXING=true (exactly that, any case).
 *
 * How "no" works:
 *   - every response carries `X-Robots-Tag: noindex, ...` (indexingHeaders, applied by next.config.ts);
 *   - robots.txt stays OPEN to crawlers on purpose (robotsFor). A crawler that is blocked from a
 *     page never sees its noindex, so a blocked URL can still be listed bare. Letting it fetch the
 *     page and read the header is what reliably keeps it out;
 *   - robots.txt offers no sitemap, and /sitemap.xml is empty (app/sitemap.ts).
 *
 * The header is set from next.config.ts, which Next reads when the app is built, so set
 * ALLOW_INDEXING before `yarn build` (on Vercel: as a project environment variable) and redeploy
 * after changing it.
 *
 * AI crawlers (opt-in, ALLOW_AI_CRAWLERS=true, also read at build time). A demo that wants to be
 * readable by AI assistants and AI search (ChatGPT, Claude, Perplexity, ...) while staying out of
 * search engines sets it. Then, by user agent (AI_CRAWLERS):
 *   - they do not get the site-wide noindex, so they can read the pages;
 *   - robots.txt names each of them with an explicit Allow (and the same Disallows as everyone);
 *   - robots.txt and every response carry a Content-Signal (contentsignals.org): answering from the
 *     site is fine (`ai-input=yes`), training a model on it is not (`ai-train=no`), and `search` is
 *     `yes` only when ALLOW_INDEXING is on.
 * /preview and /docs stay noindex for everyone, and say `ai-input=no`. This is a courtesy signal and
 * a user-agent match, not access control: any client can send an AI crawler's name.
 * Without the flag none of this exists: no exemption, no Content-Signal, robots.txt as before.
 *
 * Plain on purpose (no `@/` imports): next.config.ts imports this file, and it cannot resolve the alias.
 */

type Env = Record<string, string | undefined>;

/** True only when ALLOW_INDEXING is `true`. */
export function indexingAllowed(env: Env = process.env): boolean {
  return env.ALLOW_INDEXING?.trim().toLowerCase() === 'true';
}

/** True only when ALLOW_AI_CRAWLERS is `true`. See above. */
export function aiCrawlersAllowed(env: Env = process.env): boolean {
  return env.ALLOW_AI_CRAWLERS?.trim().toLowerCase() === 'true';
}

/**
 * User-agent tokens of the AI crawlers and assistants that ALLOW_AI_CRAWLERS lets in: the
 * assistants that read a page when a user asks, the AI search crawlers, and the training-opt-out
 * tokens (GoogleOther, Google-Extended). Letters, digits and hyphens only: they go into a regular
 * expression (aiCrawlerPattern) without escaping.
 */
export const AI_CRAWLERS: readonly string[] = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-Web',
  'Claude-User',
  'Claude-SearchBot',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'GoogleOther',
  'Google-Extended',
  'cohere-ai',
];

/**
 * The pattern next.config's `missing: user-agent` rule uses. Next anchors it (`^...$`) and matches
 * the whole header, so it needs the `.*` on both sides. Case matters: the tokens are written the
 * way their vendors publish them.
 */
export function aiCrawlerPattern(): string {
  return `.*(${AI_CRAWLERS.join('|')}).*`;
}

/** noarchive and nosnippet too: prospect content should not sit in a search cache or snippet. */
export const NOINDEX_VALUE = 'noindex, nofollow, noarchive, nosnippet';

/**
 * The Content-Signal value (contentsignals.org). Training is never allowed. `search` follows
 * ALLOW_INDEXING; `aiInput` is whether an AI may read the page to answer a question.
 */
export function contentSignal(searchAllowed: boolean, aiInput: boolean): string {
  return `search=${searchAllowed ? 'yes' : 'no'}, ai-input=${aiInput ? 'yes' : 'no'}, ai-train=no`;
}

/** One entry of next.config.ts `headers()`. `missing` makes the rule apply only when nothing matches. */
export type HeaderRule = {
  source: string;
  missing?: { type: 'header'; key: string; value: string }[];
  headers: { key: string; value: string }[];
};

/**
 * The header rules for next.config.ts.
 *   - Indexing off: every path is noindex (except, with `aiCrawlers`, for the AI crawlers).
 *   - Always: /preview and /docs are noindex, for everyone. /preview is only ever opened by the CMS
 *     editor, /docs is internal developer documentation; neither must ever be listed, even on a site
 *     that allows indexing, nor read by an AI crawler.
 *   - With `aiCrawlers`: a Content-Signal on every path, `ai-input=no` on /preview and /docs.
 *     Rules for the same header are listed from general to specific: the last match wins.
 */
export function indexingHeaders(allowed: boolean, aiCrawlers = false): HeaderRule[] {
  const noindex = [{ key: 'X-Robots-Tag', value: NOINDEX_VALUE }];
  const rules: HeaderRule[] = [
    { source: '/preview/:path*', headers: noindex },
    { source: '/docs/:path*', headers: noindex },
  ];
  if (!allowed) {
    rules.unshift({
      source: '/:path*',
      ...(aiCrawlers ? { missing: [{ type: 'header' as const, key: 'user-agent', value: aiCrawlerPattern() }] } : {}),
      headers: noindex,
    });
  }
  if (aiCrawlers) {
    const signal = (value: string) => [{ key: 'Content-Signal', value }];
    rules.push(
      { source: '/:path*', headers: signal(contentSignal(allowed, true)) },
      { source: '/preview/:path*', headers: signal(contentSignal(false, false)) },
      { source: '/docs/:path*', headers: signal(contentSignal(false, false)) },
    );
  }
  return rules;
}

/** What robots.txt says about the editor surfaces: closed to every crawler, named or not. */
const ROBOTS_DISALLOW = ['/admin/', '/preview/'];

/**
 * robots.txt for a site. Crawling is open (see above), except the editor surfaces. The sitemap is
 * listed only when indexing is allowed and the site's origin is known. The paths end with a slash
 * because the site's URLs do (trailingSlash), and so that a CMS page such as /preview-2 stays open.
 *
 * With `aiCrawlers` each AI crawler gets its own group with an explicit Allow, and the Content-Signal
 * sits in every group. A crawler follows only the most specific group that names it and ignores `*`,
 * so the Disallow lines are repeated in each one: otherwise naming a crawler would open /admin/ and
 * /preview/ to it.
 */
export function robotsFor(origin: string | undefined, allowed: boolean, aiCrawlers = false): MetadataRoute.Robots {
  const everyone = { userAgent: '*', allow: '/', disallow: ROBOTS_DISALLOW };
  const sitemap = allowed && origin ? { sitemap: `${origin}/sitemap.xml` } : {};
  if (!aiCrawlers) return { rules: everyone, ...sitemap };

  const other = { 'Content-Signal': contentSignal(allowed, true) };
  return {
    rules: [{ ...everyone, other }, ...AI_CRAWLERS.map((userAgent) => ({ ...everyone, userAgent, other }))],
    ...sitemap,
  };
}
