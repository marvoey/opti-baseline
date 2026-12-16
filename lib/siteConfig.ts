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
  name: 'Logisnext Americas',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'Logisnext Americas | Logisnext',
  /** Default meta description. */
  description:
    'Offering scalable forklift products, solutions and services supporting material handling, warehouse automation and extensive fleet support.',

  /**
   * Default social-share image (1200x630 JPEG) for og:image / twitter:image, used when a page has
   * no "OG / Social Image URL" of its own. Built from the brand logo and colours by
   * `node scripts/make-og-image.mjs` (see its header for --logo / --bg / --bar / --photo options).
   * On rebrand, re-run the script and update `alt`.
   */
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'Logisnext Americas' },
  /**
   * Twitter/X handle of the organisation (e.g. '@acme'), for twitter:site. Empty = omitted.
   * Logisnext Americas has no X account (its site links to YouTube and LinkedIn only).
   */
  twitterSite: '',

  /** Header logo (place the asset in /public). */
  logoSrc: '/logisnext-logo.svg',
  logoAlt: 'Logisnext',

  /** Top utility bar. */
  topNavLinks: [
    { label: 'Our Brands', href: '#' },
    { label: 'US/CAN/MEX', href: '#' },
  ] satisfies NavLink[],

  /**
   * Primary header navigation is built from the CMS content tree (lib/navTree.ts):
   * the start page, then its child pages, with deeper pages in a dropdown.
   * These two settings are the only static parts.
   */
  /** Label for the start page (the CMS names it after the site). */
  homeNavLabel: 'Home',
  /**
   * Pages whose child pages stay out of the main menu, by path (for example a listing with dozens of
   * story pages). The children still appear in the breadcrumb.
   */
  navHideChildrenOf: ['/customer-stories/'] as string[],
  /** Links that are not CMS pages (external sites, etc.), appended after the tree. */
  mainNavExtraLinks: [] as NavLink[],
  /** Header call-to-action button. */
  primaryCta: { label: 'Find a Dealer', href: '#' } satisfies NavLink,
  /** Account / login button label. Empty = no account button (Logisnext has no login). */
  accountLabel: '',

  /** Footer. */
  footerTagline:
    'Logisnext Americas is a leading provider of material handling solutions, offering scalable products and services from forklifts and automation to extensive fleet support.',
  footerColumns: [
    {
      heading: 'Our Brands',
      links: [
        { label: 'Cat Lift Trucks', href: '#' },
        { label: 'Mitsubishi Forklift Trucks', href: '#' },
        { label: 'Jungheinrich', href: '#' },
        { label: 'UniCarriers', href: '#' },
      ],
    },
    {
      heading: 'Quick Links',
      links: [
        { label: 'Careers', href: '#' },
        { label: 'Parts', href: '#' },
        { label: 'National Accounts', href: '#' },
        { label: 'Customer Testimonials', href: '#' },
      ],
    },
    {
      heading: 'Get In Touch',
      links: [
        { label: '2121 West Sam Houston Parkway North, Houston, Texas 77043', href: '#' },
        { label: '(713)-365-1000', href: 'tel:+17133651000' },
        { label: 'Contact Us', href: '#' },
        { label: 'Find a Dealer', href: '#' },
      ],
    },
  ] satisfies FooterColumn[],
  footerLegal: `© ${2026} Logisnext Americas Inc.`,
  footerLegalLinks: [
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms & Conditions', href: '#' },
    { label: 'Forced Labor Statement', href: '#' },
  ] satisfies NavLink[],
} as const;

export type SiteConfig = typeof siteConfig;
