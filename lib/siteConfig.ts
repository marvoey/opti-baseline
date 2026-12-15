/**
 * Site config — the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `@theme` token block); everything
 * else — site name, logo, header links, footer columns, legal copy — lives here.
 * The primary nav itself comes from the CMS content tree (lib/navTree.ts).
 *
 * To stand up a new demo: edit this file, drop a new public/logo.svg, and tweak
 * the hex values in app/globals.css. No component edits required.
 */

export type NavLink = { label: string; href: string; external?: boolean };
export type FooterColumn = { heading: string; links: NavLink[] };

export const siteConfig = {
  /** Used for the document <title> fallback and the logo alt text. */
  name: 'New Relic',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'New Relic | AI-powered Observability',
  /** Default meta description. */
  description:
    'New Relic is an AI-powered observability platform that correlates your telemetry across your entire stack, so you can isolate the root cause and reduce MTTR.',

  /**
   * Default social-share image (1200x630 JPEG) for og:image / twitter:image, used when a page has
   * no "OG / Social Image URL" of its own. Built from the brand logo and colours by
   * `node scripts/make-og-image.mjs` (see its header for --logo / --bg / --bar / --photo options).
   * On rebrand, re-run the script and update `alt`.
   */
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'New Relic' },
  /** Twitter/X handle of the organisation (e.g. '@optimizely'), for twitter:site. Empty = omitted. */
  twitterSite: '@newrelic',

  /** Header logo (place the asset in /public). */
  logoSrc: '/newrelic-logo.svg',
  logoAlt: 'New Relic',

  /** Top utility bar. */
  topNavLinks: [
    { label: 'Partners', href: '#' },
    { label: 'Support', href: '#' },
  ] satisfies NavLink[],

  /**
   * Primary header navigation is built from the CMS content tree (lib/navTree.ts):
   * the start page, then its child pages, with deeper pages in a dropdown.
   * These two settings are the only static parts.
   */
  /** Label for the start page (the CMS names it after the site). */
  homeNavLabel: 'Home',
  /** Links that are not CMS pages (external sites, etc.), appended after the tree. */
  mainNavExtraLinks: [] as NavLink[],
  /** Header call-to-action button. */
  primaryCta: { label: 'Get Started Free', href: '#' } satisfies NavLink,
  /** Account / login button label. */
  accountLabel: 'Log in',

  /** Footer. */
  footerTagline:
    'Intelligent Observability resolves issues at scale—before they impact your bottom line.',
  footerColumns: [
    {
      heading: 'Product',
      links: [
        { label: 'Platform', href: '#' },
        { label: 'Integrations', href: '#' },
        { label: 'Pricing', href: '#' },
        { label: 'New Relic Free Tier', href: '#' },
      ],
    },
    {
      heading: 'Resources',
      links: [
        { label: 'Blog', href: '#' },
        { label: 'Docs', href: '#' },
        { label: 'Community', href: '#' },
        { label: 'New Relic University', href: '#' },
      ],
    },
    {
      heading: 'Company',
      links: [
        { label: 'About Us', href: '#' },
        { label: 'Careers', href: '#' },
        { label: 'Newsroom', href: '#' },
        { label: 'Contact Us', href: '#' },
      ],
    },
  ] satisfies FooterColumn[],
  footerLegal: `© ${2026} New Relic, Inc. All rights reserved.`,
  footerLegalLinks: [
    { label: 'Terms of Service', href: '#' },
    { label: 'Privacy', href: '#' },
    { label: 'Website Terms', href: '#' },
  ] satisfies NavLink[],
} as const;

export type SiteConfig = typeof siteConfig;
