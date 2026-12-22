import { overrides } from '@/site/overrides';
import NotFoundMessage from './NotFoundMessage';

/**
 * The 404 message, shared so a missing page looks the same everywhere:
 *  - app/[locale]/[[...slug]]/page.tsx (NotFoundPage): the server HTML for a missing page.
 *  - app/[locale]/not-found.tsx: after hydration, and when navigating inside the site.
 * No site chrome here; app/[locale]/layout provides it.
 *
 * The words are the notFound.* messages in the page's language (lib/i18n/messages, site/messages),
 * the colours come from site/theme.css. A demo that needs different markup replaces this whole
 * component with `NotFound` in site/overrides.ts (use useT() in a client component for its text).
 */
export default function NotFoundContent() {
  const Custom = overrides.NotFound;
  if (Custom) return <Custom />;

  return <NotFoundMessage />;
}
