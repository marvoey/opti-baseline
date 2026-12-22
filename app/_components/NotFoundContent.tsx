import Link from 'next/link';
import { siteConfig } from '@/lib/siteConfig';
import { overrides } from '@/site/overrides';

/**
 * The 404 message, shared so a missing page looks the same everywhere:
 *  - app/[locale]/[[...slug]]/page.tsx (NotFoundPage): the server HTML for a missing page.
 *  - app/[locale]/not-found.tsx: after hydration, and when navigating inside the site.
 * No site chrome here; app/[locale]/layout provides it.
 *
 * The words come from site.config.ts (pages.notFound), the colours from site/theme.css. A demo that
 * needs different markup replaces this whole component with `NotFound` in site/overrides.ts.
 */
export default function NotFoundContent() {
  const Custom = overrides.NotFound;
  if (Custom) return <Custom />;

  const { code, title, message, button } = siteConfig.pages.notFound;
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      {code ? <p className="text-6xl font-bold text-blue-800">{code}</p> : null}
      <h1 className="mt-4 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-3 text-slate-600">{message}</p>
      <Link
        href="/"
        className="mt-8 rounded-button bg-blue-800 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-900"
      >
        {button}
      </Link>
    </main>
  );
}
