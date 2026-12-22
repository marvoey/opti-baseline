import siteConfigInput from '@/site/site.config';

/**
 * Site config: the text, links and logo of the chrome (header, footer, 404 / error pages) and the
 * SEO defaults. A demo sets these in site/site.config.ts and never edits this file.
 *
 * This file holds the shape and NEUTRAL defaults. site/site.config.ts holds only what differs, and is
 * merged over the defaults (resolveSiteConfig). Two reasons:
 *   - a setting added here later has a default, so it never conflicts with a demo's own config;
 *   - a demo that forgets a setting gets a blank, not another brand's footer links.
 *
 * Colours are in site/theme.css, fonts in site/fonts.ts. The primary nav comes from the CMS content
 * tree (lib/navTree.ts). Plain data only: this module is also imported by client components.
 */

export type NavLink = { label: string; href: string; external?: boolean };
export type FooterColumn = { heading: string; links: NavLink[] };

export type SiteConfig = {
  /** Site name: the title fallback, the og:site_name and the logo text when there is no logo image. */
  name: string;
  /** Default browser-tab title (a page's own MetaTitle overrides it). Defaults to `name`. */
  title: string;
  /** Default meta description. */
  description: string;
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
  topNavLinks: NavLink[];
  /** Label for the start page, the first item of the main nav (the CMS names it after the site). */
  homeNavLabel: string;
  /** Links that are not CMS pages (external sites and so on), added after the CMS page tree. */
  mainNavExtraLinks: NavLink[];
  /** Header call-to-action button. null = no button. */
  primaryCta: NavLink | null;
  /** Account / login button label. Empty = no button. */
  accountLabel: string;

  footerTagline: string;
  footerColumns: FooterColumn[];
  /** Copyright line. Defaults to "(c) <current year> <name>". */
  footerLegal: string;
  footerLegalLinks: NavLink[];

  /** Copy for the pages the base provides. Use site/overrides.ts to replace a page's markup. */
  pages: {
    notFound: { code: string; title: string; message: string; button: string };
    error: { title: string; message: string; button: string };
    /** Last resort: shown when the root layout itself fails (app/global-error.tsx). */
    criticalError: { title: string; message: string; button: string };
    /** Shown on the start page while the CMS has no page for it. */
    comingSoon: { title: string; message: string };
  };
};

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
  homeNavLabel: 'Home',
  mainNavExtraLinks: [],
  primaryCta: null,
  accountLabel: '',

  footerTagline: '',
  footerColumns: [],
  footerLegal: '',
  footerLegalLinks: [],

  pages: {
    notFound: {
      code: '404',
      title: 'Page not found',
      message: 'The page you\u2019re looking for doesn\u2019t exist or may have moved.',
      button: 'Back to home',
    },
    error: {
      title: 'Something went wrong',
      message: 'We hit an unexpected error loading this page. Please try again.',
      button: 'Try again',
    },
    criticalError: {
      title: 'Something went wrong',
      message: 'A critical error occurred. Please try again.',
      button: 'Try again',
    },
    comingSoon: {
      title: 'Coming soon',
      message: 'This page is being prepared. Check back soon.',
    },
  },
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * `override` laid over `base`. Nested objects merge key by key (so a demo can change just
 * pages.notFound.title); arrays and every other value replace. `undefined` in the override is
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
    title: merged.title || merged.name,
    logoAlt: merged.logoAlt || merged.name,
    ogImage: { ...merged.ogImage, alt: merged.ogImage.alt || merged.name },
    footerLegal: merged.footerLegal || `\u00A9 ${new Date().getFullYear()} ${merged.name}`,
  };
}

export const siteConfig: SiteConfig = resolveSiteConfig(siteConfigInput);
