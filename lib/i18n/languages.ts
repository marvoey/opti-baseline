import type { LocalizedText } from './types';

/**
 * Which language's text to use, and in what order to look. Pure and free of the message files, so
 * lib/siteConfig.ts (which client components import) can use it without bundling them.
 */

/** The language every message is written in first, and the last fallback. */
export const SOURCE_LANGUAGE = 'en';

/**
 * The languages to try for a CMS language, best first: the language itself, its base language
 * (sv-SE -> sv), then the site's default language, then English, the language every message is
 * written in.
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

/** The text a language has in a per-language map, or undefined when it has none of its own. */
function ownText(text: Readonly<Record<string, string>>, language: string): string | undefined {
  return Object.hasOwn(text, language) && typeof text[language] === 'string' ? text[language] : undefined;
}

/**
 * One piece of text in a language. A plain string is the same in every language. A map is looked up
 * in messageLocales order; an empty string is a real value (it blanks the text in that language). A
 * map with none of those languages gives its first text, since some text beats a blank label. No text
 * at all (undefined, or an empty map) gives ''.
 */
export function localizeText(text: LocalizedText | undefined, locale: string, defaultLocale: string): string {
  if (text === undefined) return '';
  if (typeof text === 'string') return text;
  for (const candidate of messageLocales(locale, defaultLocale)) {
    const own = ownText(text, candidate);
    if (own !== undefined) return own;
  }
  return Object.values(text).find((value) => typeof value === 'string') ?? '';
}

/** True when a per-language map has text for the language itself or its base language (es-MX -> es). */
export function hasOwnText(text: Readonly<Record<string, string>>, locale: string): boolean {
  return [locale, locale.split('-')[0]].some((candidate) => ownText(text, candidate) !== undefined);
}
