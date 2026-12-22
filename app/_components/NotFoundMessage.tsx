'use client';

import Link from 'next/link';
import { useLocaleKey, useT } from '@/lib/i18n/LocaleProvider';
import { localizePath } from '@/lib/locales';

/**
 * The base 404 message, in the page's language (notFound.* in lib/i18n/messages, or the site's own
 * text in site/messages). A client component because not-found.tsx gets no route params: the
 * language comes from the LocaleProvider that SiteChrome puts around the page. Rendered on the server
 * too, so the 404 HTML holds the text before any JavaScript runs.
 */
export default function NotFoundMessage() {
  const t = useT();
  const code = t('notFound.code');
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      {code ? <p className="text-6xl font-bold text-blue-800">{code}</p> : null}
      <h1 className="mt-4 text-2xl font-bold text-slate-900">{t('notFound.title')}</h1>
      <p className="mt-3 text-slate-600">{t('notFound.message')}</p>
      <Link
        href={localizePath('/', useLocaleKey())}
        className="mt-8 rounded-button bg-blue-800 px-6 py-3 font-bold text-white transition-colors hover:bg-blue-900"
      >
        {t('notFound.button')}
      </Link>
    </main>
  );
}
