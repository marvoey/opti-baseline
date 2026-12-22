import { mapTexts, type SiteConfig } from '@/lib/siteConfig';
import { SOURCE_LANGUAGE, hasOwnText, messageLocales } from './languages';
import { lookup, type Catalogs } from './t';
import type { MessageTree } from './types';

/**
 * Checks the message files, base and site. Pure: `yarn messages:check` prints the result for the
 * enabled CMS languages, and tests/i18n.test.ts fails on any error in the shipped files.
 *
 * Errors (text that is wrong, not just absent):
 *   - unknown key: a key that has no English text, so it is a typo or was never added to en.json;
 *   - a site key inside a base namespace that the base does not have (notFound.titel);
 *   - placeholders that differ from the English text ({count} dropped or renamed);
 *   - a value that is not a string or an object.
 * Missing (fine, shown in the fallback language): keys an enabled language has no text for.
 */

export type MessageError = { file: string; key: string; problem: string };
export type MessageReport = {
  errors: MessageError[];
  /** Enabled CMS language -> the keys it has no text for (sorted). */
  missing: Record<string, string[]>;
};

type Entry = { key: string; value: unknown };

/** Every leaf of a message file, with its dot path. Non-string leaves are returned too, for the check. */
export function entries(tree: unknown, prefix = ''): Entry[] {
  if (typeof tree !== 'object' || tree === null || Array.isArray(tree)) return [{ key: prefix, value: tree }];
  return Object.entries(tree).flatMap(([name, value]) => {
    const key = prefix ? `${prefix}.${name}` : name;
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? entries(value, key) : [{ key, value }];
  });
}

const placeholders = (text: string) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(',');

export function checkMessages(catalogs: Catalogs, enabledLocales: readonly string[], defaultLocale: string): MessageReport {
  const errors: MessageError[] = [];

  const baseKeys = new Set(entries(catalogs.base[SOURCE_LANGUAGE] ?? {}).map((e) => e.key));
  const baseNamespaces = new Set([...baseKeys].map((k) => k.split('.')[0]));
  /** A site key inside a base namespace that the base does not have: a typo, reported once as an error. */
  const strayInBaseNamespace = (key: string) => baseNamespaces.has(key.split('.')[0]) && !baseKeys.has(key);

  // The English text of every valid key: the site's English wins over the base's.
  const english = new Map<string, string>();
  for (const [source, catalog] of [['base', catalogs.base], ['site', catalogs.site]] as const) {
    for (const { key, value } of entries(catalog[SOURCE_LANGUAGE] ?? {})) {
      if (typeof value === 'string' && !(source === 'site' && strayInBaseNamespace(key))) english.set(key, value);
    }
  }

  for (const [source, catalog] of [['base', catalogs.base], ['site', catalogs.site]] as const) {
    for (const [language, tree] of Object.entries(catalog)) {
      const file = source === 'base' ? `lib/i18n/messages/${language}.json` : `site/messages/${language}.json`;
      for (const { key, value } of entries(tree)) {
        if (typeof value !== 'string') {
          errors.push({ file, key, problem: `is ${Array.isArray(value) ? 'a list' : value === null ? 'null' : `a ${typeof value}`}, not text` });
          continue;
        }
        if (source === 'site' && strayInBaseNamespace(key)) {
          errors.push({ file, key, problem: `is not a base key, and "${key.split('.')[0]}" is a base namespace: fix the spelling, or put the demo's own keys under a namespace of their own` });
          continue;
        }
        const reference = english.get(key);
        if (reference === undefined) {
          errors.push({ file, key, problem: 'has no English text: add it to site/messages/en.json first, or fix the spelling' });
          continue;
        }
        if (placeholders(value) !== placeholders(reference)) {
          errors.push({ file, key, problem: `uses {${placeholders(value)}} but the English text uses {${placeholders(reference)}}` });
        }
      }
    }
  }

  const missing: Record<string, string[]> = {};
  for (const locale of enabledLocales) {
    // Only the language's own files count here; the default language and English are the fallback.
    const own = messageLocales(locale, defaultLocale).filter((c) => c === locale || c === locale.split('-')[0]);
    const trees: (MessageTree | undefined)[] = own.flatMap((c) => [catalogs.site[c], catalogs.base[c]]);
    missing[locale] = [...english.keys()].filter((key) => !trees.some((tree) => lookup(tree, key) !== undefined)).sort();
  }

  return { errors, missing };
}

// -- site/site.config.ts -------------------------------------------------------------------------

export type ConfigTextReport = {
  /** Enabled CMS language -> the text fields written per language that have nothing for it (sorted by path). */
  missing: Record<string, string[]>;
  /** Language codes in a per-language map that match no enabled language: usually a typo ("sp" for "es"). */
  unused: { path: string; language: string }[];
};

/**
 * Checks the text in site/site.config.ts that is written per language (a map instead of a string). A
 * plain string is the same in every language on purpose, so it is never reported. Never an error:
 * a language with no text shows the default language's, so this is a to-do list, not a failure.
 * Pure: `yarn messages:check` prints it.
 */
export function checkConfigText(config: SiteConfig, enabledLocales: readonly string[]): ConfigTextReport {
  const missing: Record<string, string[]> = Object.fromEntries(enabledLocales.map((locale) => [locale, [] as string[]]));
  const unused: ConfigTextReport['unused'] = [];
  const known = new Set(enabledLocales.flatMap((locale) => [locale, locale.split('-')[0]]));

  mapTexts(config, (text, path) => {
    if (typeof text === 'string') return text;
    for (const locale of enabledLocales) if (!hasOwnText(text, locale)) missing[locale].push(path);
    for (const language of Object.keys(text)) if (!known.has(language)) unused.push({ path, language });
    return '';
  });
  return { missing, unused };
}
