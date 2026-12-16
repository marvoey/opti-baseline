/**
 * Site config — the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `.site-theme` token block); everything
 * else — site name, logo, header links, footer columns, legal copy — lives here.
 * The primary nav itself comes from the CMS content tree (lib/navTree.ts).
 *
 * To stand up a new demo: edit this file, drop a new logo in /public, and tweak
 * the hex values in app/globals.css. No component edits required.
 *
 * Current brand: K. Hovnanian® Homes (https://www.khov.com/). Logo and copy are
 * used for demo purposes only — confirm licensing before any external use.
 */

export type NavLink = { label: string; href: string; external?: boolean };
export type FooterColumn = { heading: string; links: NavLink[] };
export type SocialLink = { label: string; href: string; icon: 'facebook' | 'pinterest' | 'youtube' | 'instagram' };

export const siteConfig = {
  /** Used for the document <title> fallback and the logo alt text. */
  name: 'K. Hovnanian® Homes',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'K. Hovnanian® Homes – New Home Builders',
  /** Default meta description. */
  description:
    'K. Hovnanian® Homes is a national new home builder that has been committed to excellence since 1959. Find your new home today!',

  /**
   * Default social-share image (1200x630 JPEG) for og:image / twitter:image, used when a page has
   * no "OG / Social Image URL" of its own. Built from the brand logo and colours by
   * `node scripts/make-og-image.mjs` (see its header for --logo / --bg / --bar / --photo options).
   * On rebrand, re-run the script and update `alt`.
   */
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'K. Hovnanian® Homes' },
  /** Twitter/X handle of the organisation, for twitter:site. Empty = omitted. */
  twitterSite: '',

  /** Header logo (place the asset in /public). Navy wordmark for light surfaces. */
  logoSrc: '/khov-logo.svg',
  /** White wordmark for dark surfaces. */
  logoSrcOnDark: '/khov-logo-white.svg',
  logoAlt: 'K. Hovnanian® Homes',

  /** Top utility bar. */
  topNavLinks: [
    { label: 'Homeowner Services', href: '#' },
    { label: 'Finance Your Home', href: '#' },
    { label: 'Contact Us', href: '#' },
  ] satisfies NavLink[],
  /** Short message shown on the left of the utility bar. */
  topNavMessage: 'Building beautiful homes since 1959',

  /**
   * Primary header navigation is built from the CMS content tree (lib/navTree.ts):
   * the start page, then its child pages, with deeper pages in a dropdown.
   * These two settings are the only static parts.
   */
  /** Label for the start page (the CMS names it after the site). */
  homeNavLabel: 'Home',
  /** Links that are not CMS pages (external sites, etc.), appended after the tree. */
  mainNavExtraLinks: [] as NavLink[],
  /** Header search button label (khov.com: "Search by market, city, state, community"). */
  searchLabel: 'Search',
  /** Header call-to-action button. */
  primaryCta: { label: 'Find Your Home', href: '#' } satisfies NavLink,
  /** Account / login button label. */
  accountLabel: 'Sign In',

  /** Footer. */
  footerTagline:
    'K. Hovnanian® Homes is heir to a history of solid success, financial strength, award-winning standards of homebuilding quality and an authentic commitment to customer satisfaction.',
  footerColumns: [
    {
      heading: 'Buy a Home',
      links: [
        { label: 'Find Your Home', href: '#' },
        { label: 'Home Buying Process', href: '#' },
        { label: 'Finance Your Home', href: '#' },
        { label: 'Why K. Hovnanian', href: '#' },
      ],
    },
    {
      heading: 'Homeowners',
      links: [
        { label: 'Contact Us', href: '#' },
        { label: 'Homeowner Services', href: '#' },
        { label: 'Blog', href: '#' },
      ],
    },
    {
      heading: 'Company',
      links: [
        { label: 'Investor Relations', href: '#' },
        { label: 'Careers', href: '#' },
        { label: 'Sitemap', href: '#' },
      ],
    },
  ] satisfies FooterColumn[],
  socialLinks: [
    { label: 'Facebook', href: 'https://www.facebook.com/khovnanianhomes/', icon: 'facebook' },
    { label: 'Pinterest', href: 'https://www.pinterest.com/khovnanianhomes/', icon: 'pinterest' },
    { label: 'YouTube', href: 'https://www.youtube.com/KHovnanianHomes', icon: 'youtube' },
    { label: 'Instagram', href: 'https://www.instagram.com/khovhomes', icon: 'instagram' },
  ] satisfies SocialLink[],
  /** Legal disclaimer shown above the footer on every page (as on khov.com). */
  footerDisclaimerHeading: 'Legal Disclaimers',
  footerDisclaimer:
    'Prices, availability, and specifications may change without notice. Lot and view premiums may apply, and availability is not guaranteed. This site makes use of licensed stock photography, artist renderings and may use artificial intelligence. Some photography and artist renderings may be used for illustrative purposes and contain structural options, furnishings or designer features that are not included as standard. Certain materials may be discontinued or substituted. Room dimensions may vary. Please see a community Sales Consultant to learn how you can personalize your new home with optional features and upgrades. Amenity offerings may vary by community.',
  footerLegal: `©${2026} K. Hovnanian® Companies, LLC. All Rights Reserved.`,
  footerLegalLinks: [
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms & Conditions', href: '#' },
    { label: 'Accessibility', href: '#' },
    { label: 'Equal Housing Opportunity', href: '#' },
  ] satisfies NavLink[],
} as const;

export type SiteConfig = typeof siteConfig;
