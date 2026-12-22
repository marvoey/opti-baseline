'use client';

import { createContext, useCallback, useContext } from 'react';
import { DEFAULT_LOCALE } from '@/lib/locales';
import type { MessageKey } from './messages';
import { t } from './t';
import type { MessageVars } from './types';

/**
 * The page's language for client components, which cannot take it from the route themselves.
 * SiteChrome (app/_components/SiteChrome.tsx) puts the provider around the whole page, chrome
 * included, so every client component inside a CMS page or the preview can call useT(). Outside it
 * (app/global-error.tsx) the default language applies.
 */
const LocaleContext = createContext<string>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: string; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** The CMS language key of the page (e.g. "es"). */
export function useLocaleKey(): string {
  return useContext(LocaleContext);
}

/** t() for client components, bound to the page's language: const t = useT(); t('nav.openMenu'). */
export function useT(): (key: MessageKey, vars?: MessageVars) => string {
  const locale = useLocaleKey();
  return useCallback((key: MessageKey, vars?: MessageVars) => t(locale, key, vars), [locale]);
}
