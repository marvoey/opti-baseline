import { headers } from 'next/headers';
import LogStoryHeader, { type LogStoryHeaderContent } from '@/cms/LogStoryHeaderBlock';
import LogBreadcrumb, { getTrail } from './LogBreadcrumb';

/**
 * What cms/registry.ts renders for LogStoryHeaderBlock. Adds the breadcrumb, the address for the share
 * links and the listing address for the topic tags (all need next/*, which cms/*.tsx must not import).
 */
export default async function LogStoryHeaderWithCrumbs({ content }: { content: LogStoryHeaderContent }) {
  const trail = await getTrail(content.Title);
  const parent = trail.length >= 2 ? trail[trail.length - 2] : null;
  const current = trail.length ? trail[trail.length - 1] : null;
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') ? 'http' : 'https');
  const shareUrl = host && current ? `${proto}://${host}${current.href}` : undefined;
  return (
    <LogStoryHeader
      content={content}
      breadcrumb={<LogBreadcrumb trail={trail} dark />}
      shareUrl={shareUrl}
      listingHref={parent?.href}
    />
  );
}
