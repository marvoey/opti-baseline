import type { MetadataRoute } from 'next';
import { aiCrawlersAllowed, indexingAllowed, robotsFor } from '@/lib/indexing';
import { resolveSite } from '@/lib/site';

// The sitemap line names the host the request came in on, so this is per request.
export const dynamic = 'force-dynamic';

/**
 * /robots.txt. Crawling is open and the noindex comes from a response header; see lib/indexing.ts
 * for why. With ALLOW_AI_CRAWLERS=true it also names the AI crawlers and carries a Content-Signal.
 * proxy.ts skips paths with a dot, so this is served as is.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const site = await resolveSite();
  return robotsFor(site.origin, indexingAllowed(), aiCrawlersAllowed());
}
