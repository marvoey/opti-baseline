import { DEFAULT_LOCALE } from '@/lib/locales';
import { BASE_MESSAGES, SITE_MESSAGES, SOURCE_LANGUAGE, type MessageKey } from './messages';
import type { MessageCatalog, MessageTree, MessageVars } from './types';

/**
 * UI text in the page's language: the words the code shows (menu labels, the 404 and error pages),
 * not content, which comes from the CMS.
 *
 *   Server components: t(locale.key, 'notFound.title')
 *   Client components: const t = useT(); t('notFound.title')   (lib/i18n/LocaleProvider.tsx)
 *
 * Never throws: a language or key with no text falls back (see messageLocales), and a key with no
 * text anywhere is returned as is, so a gap is visible on the page instead of breaking it.
 */

export type Catalogs = { base: MessageCatalog; site: MessageCatalog };

const CATALOGS: Catalogs = { base: BASE_MESSAGES, site: SITE_MESSAGES };

/**
 * The message files to try for a CMS language, best first: the language itself, its base language
 * (sv-SE -> sv), then the site's default language, then English, the language every message is
 * written in. Within each, the site's file is tried before the base's.
 *   messageLocales('es', 'en')    -> ['es', 'en']
 *   messageLocales('sv-SE', 'en') -> ['sv-SE', 'sv', 'en']
 *   messageLocales('es', 'sv')    -> ['es', 'sv', 'en']
 */
export function messageLocales(locale: string, defaultLocale: string): string[] {
  const out: string[] = [];
  for (const tag of [locale, defaultLocale, SOURCE_LANGUAGE]) {
    for (const candidate of [tag, tag.split('-')[0]]) {
      if (candidate && !out.includes(candidate)) out.push(candidate);
    }
  }
  return out;
}

/** The string at a dot path ('notFound.title'), or undefined. */
export function lookup(tree: MessageTree | undefined, key: string): string | undefined {
  let node: string | MessageTree | undefined = tree;
  for (const part of key.split('.')) {
    if (!node || typeof node !== 'object' || !Object.hasOwn(node, part)) return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

/** Replace {name} with vars.name. A placeholder without a value is left as is. */
export function fill(message: string, vars: MessageVars | undefined): string {
  if (!vars) return message;
  return message.replace(/\{(\w+)\}/g, (match, name: string) => (Object.hasOwn(vars, name) ? String(vars[name]) : match));
}

/**
 * The text for a key in a language, from the given catalogs. Pure (tests pass their own catalogs).
 * For each language in messageLocales order: the site's text, then the base's. So a site's English
 * override does not hide the base's Spanish on a Spanish page: the page stays in one language.
 */
export function translate(
  catalogs: Catalogs,
  locale: string,
  key: string,
  vars?: MessageVars,
  defaultLocale: string = DEFAULT_LOCALE,
): string {
  for (const candidate of messageLocales(locale, defaultLocale)) {
    const text = lookup(catalogs.site[candidate], key) ?? lookup(catalogs.base[candidate], key);
    if (text !== undefined) return fill(text, vars);
  }
  return key;
}

/** UI text in a CMS language. See the top of this file. */
export function t(locale: string, key: MessageKey, vars?: MessageVars): string {
  return translate(CATALOGS, locale, key, vars);
}
