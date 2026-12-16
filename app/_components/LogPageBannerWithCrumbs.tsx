import type { ContentProps } from '@optimizely/cms-sdk';
import LogPageBanner, { LogPageBannerBlockContentType, isDarkBanner } from '@/cms/LogPageBannerBlock';
import LogBreadcrumb, { getTrail } from './LogBreadcrumb';

type Props = { content: ContentProps<typeof LogPageBannerBlockContentType> };

/**
 * What cms/registry.ts renders for LogPageBannerBlock. The banner itself (cms/LogPageBannerBlock.tsx)
 * must stay free of next/* imports, so the breadcrumb, which needs Next.js and the CMS content
 * tree, is built here and handed to the banner as a ready-made element.
 */
export default async function LogPageBannerWithCrumbs({ content }: Props) {
  const trail = await getTrail(content.Heading);
  return <LogPageBanner content={content} breadcrumb={<LogBreadcrumb trail={trail} dark={isDarkBanner(content)} />} />;
}