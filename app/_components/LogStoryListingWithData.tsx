import LogStoryListing, { type LogStoryListingContent } from '@/cms/LogStoryListingBlock';
import { getStories } from '@/lib/logStories';
import { siteOrigin } from '@/lib/siteHost';
import { getRequestPath } from '@/lib/requestPath';
import { DEFAULT_LOCALE, localizePath } from '@/lib/locales';

/**
 * What cms/registry.ts renders for LogStoryListingBlock: loads the published stories below the page
 * being rendered (server side, cached) and hands them to the listing.
 */
export default async function LogStoryListingWithData({ content }: { content: LogStoryListingContent }) {
  const { locale, slug } = getRequestPath();
  const loc = locale || DEFAULT_LOCALE;
  const prefix = localizePath(slug.length ? `/${slug.join('/')}/` : '/', loc);
  const stories = await getStories(await siteOrigin(), prefix, loc);
  return <LogStoryListing content={content} stories={stories} />;
}
