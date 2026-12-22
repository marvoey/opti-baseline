'use client';

import { useEffect } from 'react';
import { siteConfig } from '@/lib/siteConfig';

/**
 * Branded error boundary for the CMS routes (e.g. a Graph fetch failure).
 * Client component per the Next.js error-boundary contract. The site chrome
 * (header + footer) comes from app/[locale]/layout, which still renders around
 * this boundary — do NOT add SiteChrome here or it renders twice.
 *
 * The words come from site.config.ts (pages.error), the colours from site/theme.css.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const { title, message, button } = siteConfig.pages.error;
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-3 text-slate-600">{message}</p>
      <button
        onClick={reset}
        className="mt-8 rounded-button bg-blue-800 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-900"
      >
        {button}
      </button>
    </main>
  );
}
