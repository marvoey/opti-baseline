import RootDocument from '../_components/RootDocument';

/**
 * Root layout for /admin, the content type inspector (behind HTTP Basic auth in proxy.ts). No site
 * chrome; each admin page sets its own title.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
