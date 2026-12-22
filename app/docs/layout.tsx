import type { Metadata } from 'next';
import RootDocument from '../_components/RootDocument';

/**
 * Root layout for /docs (developer documentation). Like /admin it has no site chrome, so these pages
 * make no CMS calls. Every response is also noindex (lib/indexing.ts).
 */
export const metadata: Metadata = {
  title: 'Docs | How this site works',
  robots: { index: false, follow: false },
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
