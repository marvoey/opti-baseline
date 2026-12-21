/**
 * Site config - the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `@theme` token block); everything
 * else - site name, logo, nav links, footer, legal copy - lives here.
 *
 * Current brand: GTA / Rockstar-style dark theme (black, white, signature
 * yellow), mirroring the "Rockstar GTA Pages Recreation" canvas prototype.
 *
 * NOTE: the header logos (public/rockstar-star.svg, public/gta-v-logo.svg) are
 * Rockstar Games trademarks used for this demo only. Swap in licensed brand
 * assets before any external use.
 */

export type NavLink = { label: string; href: string; hasMenu?: boolean; external?: boolean };

export const siteConfig = {
  /** Used for the document <title> fallback and the logo alt text. */
  name: 'GTA Online',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'GTA Online | Rockstar Games',
  /** Default meta description. */
  description:
    'An ever-evolving online world for up to 30 players. Heists, businesses, races and weekly events, solo or with friends.',

  /** Header logos (place assets in /public): Rockstar star icon + title logo. */
  starSrc: '/rockstar-star.svg',
  starAlt: 'Rockstar Games',
  starHref: 'https://www.rockstargames.com',
  logoSrc: '/gta-v-logo.svg',
  logoAlt: 'Grand Theft Auto V',

  /**
   * Default social-share image (1200x630 JPEG) for og:image / twitter:image, used when a page has
   * no "OG / Social Image URL" of its own. Built from the brand logo and colours by
   * `node scripts/make-og-image.mjs` (see its header for --logo / --bg / --bar / --photo options).
   * Still the default Optimizely image: re-run the script with the GTA logo and colours, then update `alt`.
   */
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'Optimizely' },
  /** Twitter/X handle of the organisation (e.g. '@optimizely'), for twitter:site. Empty = omitted. */
  twitterSite: '',

  /** Yellow announcement strip above the header. */
  announcement: {
    label: 'Grand Theft Auto VI',
    highlight: 'Out Now',
    href: '#',
  },

  /**
   * Primary header navigation is built from the CMS content tree (lib/navTree.ts):
   * the start page, then its child pages, with grandchildren in a dropdown. These
   * two settings are the only static parts.
   */
  /** Label for the start page, which the CMS names after the site, not "Overview". */
  homeNavLabel: 'Overview',
  /** Links that aren't CMS pages (external sites, etc.), appended after the tree. */
  mainNavExtraLinks: [
    { label: 'Support', href: '#', external: true },
  ] satisfies NavLink[],

  /** Secondary in-page navigation bar under the header. */
  subNavLinks: [
    { label: 'Overview', href: '/' },
    { label: 'GTA Online', href: '/gta-online' },
    { label: 'Career Progress', href: '/gta-online/career-progress' },
    { label: 'GTA+', href: '#' },
    { label: 'Guides', href: '#' },
    { label: 'Support', href: '#', external: true },
  ] satisfies NavLink[],

  /** Header call-to-action button. */
  primaryCta: { label: 'Buy Now', href: 'https://www.rockstargames.com/gta-v?info=order' } satisfies NavLink,
  /** Accessible labels for the icon buttons in the header. */
  searchLabel: 'Open Search',
  accountLabel: 'Open Player Menu',

  /** Newsletter band rendered above the footer. */
  newsletter: {
    heading: 'Subscribe to the email list',
    body: 'Get game announcements, update details, special events and offers delivered to your inbox.',
    cta: { label: 'Subscribe Now', href: '#' } satisfies NavLink,
  },

  /** Footer. */
  footerTopLinks: [
    { label: 'Contact', href: '#' },
    { label: 'Careers', href: '#' },
    { label: 'Community Resources', href: '#' },
    { label: 'Subscribe', href: '#' },
  ] satisfies NavLink[],
  socialLinks: [
    { label: 'Instagram', href: '#', external: true },
    { label: 'X', href: '#', external: true },
    { label: 'YouTube', href: '#', external: true },
    { label: 'Facebook', href: '#', external: true },
    { label: 'TikTok', href: '#', external: true },
    { label: 'Discord', href: '#', external: true },
    { label: 'Twitch', href: '#', external: true },
  ] satisfies NavLink[],
  footerLegalLinks: [
    { label: 'Corporate', href: '#' },
    { label: 'Privacy', href: '#' },
    { label: 'Cookie Settings', href: '#' },
    { label: 'Cookie Policy', href: '#' },
    { label: 'Legal', href: '#' },
    { label: 'Do Not Sell or Share My Personal Information', href: '#' },
  ] satisfies NavLink[],
  /** Studio sign-off block in the footer. */
  footerStudio: {
    wordmark: 'Rockstar Games',
    cities: ['New York', 'London', 'Paris', 'Bogot\u00e1'],
    established: 'MCMXCVIII',
  },
  footerLegal: `\u00a9 ${new Date().getFullYear()} Demo build for internal presentation purposes.`,
} as const;

export type SiteConfig = typeof siteConfig;
