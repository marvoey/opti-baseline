import siteConfigInput from '@/site/site.config';
import { localizeText } from '@/lib/i18n/languages';
import type { LocalizedText } from '@/lib/i18n/types';
import { DEFAULT_LOCALE } from '@/lib/locales';

/**
 * Site config: the brand's name, logo, links and footer text, and the SEO defaults. A demo sets these
 * in site/site.config.ts and never edits this file.
 *
 * Text can be written per language: wherever a field is a string, a map from CMS language code to text
 * works too: { en: 'Log in', es: 'Iniciar sesión' }. A plain string is the same in every language.
 * Components read the text through siteConfigFor(locale), which picks the page's language (falling back
 * as lib/i18n/languages.ts says). UI text that every demo needs (menu labels, the 404, error and
 * "coming soon" pages) is not here: it is in lib/i18n/messages and site/messages (see lib/i18n/t.ts).
 *
 * This file holds the shape and NEUTRAL defaults. site/site.config.ts holds only what differs, and is
 * merged over the defaults (resolveSiteConfig). Two reasons:
 *   - a setting added here later has a default, so it never conflicts with a demo's own config;
 *   - a demo that forgets a setting gets a blank, not another brand's footer links.
 *
 * Colours are in site/theme.css, fonts in site/fonts.ts. The primary nav comes from the CMS content
 * tree (lib/navTree.ts). Plain data only: this module is also imported by client components.
 */

/** A link. `T` is LocalizedText in the config a demo writes, and string once a language is picked. */
export type NavLinkOf<T> = { label: T; href: T; external?: boolean };
export type FooterColumnOf<T> = { heading: T; links: NavLinkOf<T>[] };

/** The config's shape. `T` is the type of every piece of text that can be written per language. */
type ConfigOf<T> = {
  /** Site name: the title fallback, the og:site_name and the logo text when there is no logo image. The same in every language. */
  name: string;
  /** Default browser-tab title (a page's own MetaTitle overrides it). Defaults to `name`. */
  title: T;
  /** Default meta description. */
  description: T;
  /**
   * Default social-share image (1200x630) for og:image / twitter:image, used when a page has no
   * "OG / Social Image URL" of its own. Put the file in /public; `node scripts/make-og-image.mjs`
   * builds one from the logo and colours. `alt` defaults to `name`.
   */
  ogImage: { url: string; width: number; height: number; alt: string };
  /** Twitter/X handle of the organisation (e.g. '@optimizely'), for twitter:site. Empty = omitted. */
  twitterSite: string;
  /**
   * The primary brand colour as a hex value. Used where CSS variables are not available: the
   * last-resort error page (app/global-error.tsx) replaces the whole document. Keep it in sync with
   * `--color-blue-800` in site/theme.css.
   */
  brandColor: string;

  /** Header and footer logo (the file goes in /public). Empty = show `name` as text instead. */
  logoSrc: string;
  /** Alt text of the logo. Defaults to `name`. */
  logoAlt: string;

  /** Links in the thin bar above the header (next to the language switcher). */
  topNavLinks: NavLinkOf<T>[];
  /**
   * Label for the start page, the first item of the main nav (the CMS names it after the site).
   * Empty = the "nav.home" message in the page's language ("Home", "Inicio", ...). Set it only for a
   * label that is not that word.
   */
  homeNavLabel: T;
  /** Links that are not CMS pages (external sites and so on), added after the CMS page tree. */
  mainNavExtraLinks: NavLinkOf<T>[];
  /** Header call-to-action button. null = no button. */
  primaryCta: NavLinkOf<T> | null;
  /** Account / login button label. Empty = no button. */
  accountLabel: T;

  footerTagline: T;
  footerColumns: FooterColumnOf<T>[];
  /** Copyright line. Defaults to "(c) <current year> <name>". */
  footerLegal: T;
  footerLegalLinks: NavLinkOf<T>[];
};

export type NavLink = NavLinkOf<LocalizedText>;
export type FooterColumn = FooterColumnOf<LocalizedText>;

/** The config as a demo writes it: every piece of text is a string or a per-language map. */
export type SiteConfig = ConfigOf<LocalizedText>;

/** The config for one language: every piece of text is a string. What components read (siteConfigFor). */
export type LocalizedSiteConfig = ConfigOf<string>;

/** What site/site.config.ts may contain: any part of the config, nested objects included. Arrays replace. */
export type SiteConfigInput = DeepPartial<SiteConfig>;

type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  name: 'Demo site',
  title: '',
  description: '',
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: '' },
  twitterSite: '',
  brandColor: '#1d5b9c',

  logoSrc: '',
  logoAlt: '',

  topNavLinks: [],
  homeNavLabel: '',
  mainNavExtraLinks: [],
  primaryCta: null,
  accountLabel: '',

  footerTagline: '',
  footerColumns: [],
  footerLegal: '',
  footerLegalLinks: [],
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * `override` laid over `base`. Nested objects merge key by key (so a demo can change just
 * ogImage.alt); arrays and every other value replace. `undefined` in the override is
 * ignored; an empty string is a real value (it blanks a setting).
 */
export function mergeConfig<T extends object>(base: T, override: DeepPartial<T> | undefined): T {
  if (!override) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    const current = out[key];
    out[key] = isPlainObject(current) && isPlainObject(value) ? mergeConfig(current, value) : value;
  }
  return out as T;
}

/** The effective config: the defaults, then the site's own settings, then the values derived from `name`. */
export function resolveSiteConfig(input: SiteConfigInput | undefined): SiteConfig {
  const merged = mergeConfig<SiteConfig>(DEFAULT_SITE_CONFIG, input);
  return {
    ...merged,
    logoAlt: merged.logoAlt || merged.name,
    ogImage: { ...merged.ogImage, alt: merged.ogImage.alt || merged.name },
  };
}

export const siteConfig: SiteConfig = resolveSiteConfig(siteConfigInput);

/**
 * The config with `fn` applied to every piece of text that can be written per language, and the result
 * in the localized shape. `fn` gets the text and its path ("footerColumns[0].links[2].label"). This is
 * the one list of translatable fields: localizeConfig and the check in lib/i18n/checkMessages.ts both
 * use it, so they cannot disagree about which fields are text.
 */
export function mapTexts(config: SiteConfig, fn: (text: LocalizedText, path: string) => string): LocalizedSiteConfig {
  const link = (l: NavLink, path: string): NavLinkOf<string> => ({
    ...l,
    label: fn(l.label, `${path}.label`),
    href: fn(l.href, `${path}.href`),
  });
  const links = (list: NavLink[], path: string) => list.map((l, i) => link(l, `${path}[${i}]`));
  return {
    ...config,
    title: fn(config.title, 'title'),
    description: fn(config.description, 'description'),
    topNavLinks: links(config.topNavLinks, 'topNavLinks'),
    homeNavLabel: fn(config.homeNavLabel, 'homeNavLabel'),
    mainNavExtraLinks: links(config.mainNavExtraLinks, 'mainNavExtraLinks'),
    primaryCta: config.primaryCta && link(config.primaryCta, 'primaryCta'),
    accountLabel: fn(config.accountLabel, 'accountLabel'),
    footerTagline: fn(config.footerTagline, 'footerTagline'),
    footerColumns: config.footerColumns.map((column, i) => ({
      heading: fn(column.heading, `footerColumns[${i}].heading`),
      links: links(column.links, `footerColumns[${i}].links`),
    })),
    footerLegal: fn(config.footerLegal, 'footerLegal'),
    footerLegalLinks: links(config.footerLegalLinks, 'footerLegalLinks'),
  };
}

/**
 * The config in one language: each piece of text picked for `locale` (see localizeText), then the
 * values derived from `name`: an empty title is the name, an empty copyright line is "(c) <year> <name>".
 */
export function localizeConfig(config: SiteConfig, locale: string, defaultLocale: string = DEFAULT_LOCALE): LocalizedSiteConfig {
  const localized = mapTexts(config, (text) => localizeText(text, locale, defaultLocale));
  return {
    ...localized,
    title: localized.title || config.name,
    footerLegal: localized.footerLegal || `\u00A9 ${new Date().getFullYear()} ${config.name}`,
  };
}

const localizedConfigs = new Map<string, LocalizedSiteConfig>();

/**
 * This site's config in a language: what components read for text and links. `locale` is the CMS
 * language key of the page (locale.key), never the route segment.
 */
export function siteConfigFor(locale: string, defaultLocale: string = DEFAULT_LOCALE): LocalizedSiteConfig {
  const id = `${locale}\u0000${defaultLocale}`;
  let config = localizedConfigs.get(id);
  if (!config) {
    config = localizeConfig(siteConfig, locale, defaultLocale);
    localizedConfigs.set(id, config);
  }
  return config;
}
