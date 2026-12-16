/**
 * Site config — the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `@theme` token block); everything
 * else — site name, logo, header buttons, footer columns, legal copy — lives here.
 *
 * The header menus themselves come from the CMS (lib/megaMenu.ts): the [NER] Mega Menu
 * blocks on the page "Site navigation". The content-tree nav (lib/navTree.ts) is only
 * the fallback when those menus cannot be loaded.
 *
 * Links to pages of this site are site-relative ("/pricing/"); links to pages that are
 * not part of the replica go to newrelic.com.
 */

export type NavLink = { label: string; href: string; external?: boolean };
export type FooterColumn = { heading: string; links: NavLink[] };

const NR = 'https://newrelic.com';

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
    { label: 'Docs', href: 'https://docs.newrelic.com/', external: true },
    { label: 'Support', href: 'https://support.newrelic.com/', external: true },
    { label: 'Community', href: 'https://support.newrelic.com/s/', external: true },
  ] satisfies NavLink[],

  /** Label for the start page in the fallback (content-tree) nav. */
  homeNavLabel: 'Home',
  /** Links that are not CMS pages, appended after the fallback (content-tree) nav. */
  mainNavExtraLinks: [] as NavLink[],
  /** Header call-to-action buttons. */
  primaryCta: { label: 'Get Started Free', href: '/signup/' } satisfies NavLink,
  secondaryCta: { label: 'Get Demo', href: '/request-demo/' } satisfies NavLink,
  /** Log-in link in the header. */
  accountLink: { label: 'Log in', href: 'https://one.newrelic.com/', external: true } satisfies NavLink,

  /** Footer (columns as on newrelic.com). */
  footerTagline:
    'Intelligent Observability resolves issues at scale\u2014before they impact your bottom line.',
  footerColumns: [
    {
      heading: 'Product',
      links: [
        { label: 'Platform', href: '/platform/' },
        { label: 'Integrations', href: '/instant-observability/' },
        { label: 'Security', href: `${NR}/security`, external: true },
      ],
    },
    {
      heading: 'Value',
      links: [
        { label: 'Pricing', href: '/pricing/' },
        { label: 'New Relic Free Tier', href: `${NR}/pricing/free-tier`, external: true },
        { label: 'Value Calculator', href: '/platform/value-calculator/' },
        { label: 'New Relic vs. Datadog', href: `${NR}/competitive-comparison/datadog`, external: true },
        { label: 'New Relic vs. Splunk', href: `${NR}/competitive-comparison/splunk`, external: true },
      ],
    },
    {
      heading: 'Resources',
      links: [
        { label: 'Blog', href: '/blog/' },
        { label: 'Customers', href: '/customers/' },
        { label: 'Docs', href: 'https://docs.newrelic.com/', external: true },
        { label: 'Community', href: 'https://support.newrelic.com/s/', external: true },
        { label: 'New Relic University', href: 'https://learn.newrelic.com/', external: true },
        { label: 'Partners', href: '/solutions/partners/' },
        { label: '2026 Observability Forecast', href: `${NR}/resources/report/observability-forecast/2026`, external: true },
      ],
    },
    {
      heading: 'Company',
      links: [
        { label: 'About Us', href: `${NR}/about`, external: true },
        { label: 'Careers', href: `${NR}/about/culture`, external: true },
        { label: 'Leadership', href: `${NR}/about/leadership`, external: true },
        { label: 'Social Impact', href: '/social-impact/' },
        { label: 'Newsroom', href: `${NR}/about/newsroom`, external: true },
        { label: 'Professional Services', href: `${NR}/professional-services`, external: true },
        { label: 'Technical Support', href: 'https://support.newrelic.com/', external: true },
      ],
    },
  ] satisfies FooterColumn[],
  footerLegal: `\u00a92008-26 New Relic, Inc. All rights reserved.`,
  footerLegalLinks: [
    { label: 'Terms of Service', href: `${NR}/termsandconditions/terms`, external: true },
    { label: 'Privacy', href: `${NR}/termsandconditions/privacy`, external: true },
    { label: 'Website Terms', href: `${NR}/termsandconditions/website-terms`, external: true },
  ] satisfies NavLink[],
} as const;

export type SiteConfig = typeof siteConfig;
