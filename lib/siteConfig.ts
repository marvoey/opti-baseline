/**
 * Site config — the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `@theme` token block); everything
 * else — site name, logo, header links, footer locations, legal copy — lives here.
 * The primary nav itself comes from the CMS content tree (lib/navTree.ts).
 *
 * Seneca Gaming & Entertainment (https://www.senecagames.com/).
 * The logos, location badges and favicon are copied from the live site as
 * placeholders for a private demo: check licensing before external use.
 */

export type NavLink = { label: string; href: string; external?: boolean };

/** One of the three Seneca casinos, shown as a column in the footer and a phone number in the top bar. */
export type Location = {
  name: string;
  /** The location's landing page (the parent of its pages in the CMS tree); the footer heading links here. */
  href: string;
  /** Small badge image in /public. */
  badge: string;
  links: NavLink[];
  /** Display format, e.g. "716-549-4389". */
  phone: string;
  addressLines: string[];
  facebook: string;
  instagram: string;
};

/** tel: link for a US display number such as "716-549-4389". */
export const telHref = (phone: string) => `tel:+1${phone.replace(/\D/g, '')}`;

const INSTAGRAM = 'https://www.instagram.com/senecagaming/';

const locations = [
  {
    name: 'Irving',
    href: '/irving',
    badge: '/locations/irving.jpg',
    links: [
      { label: 'Irving Slots', href: '/irving/gaming-floor' },
      { label: 'Irving Bingo Hall', href: '/irving/bingo-hall' },
      { label: 'Irving Bus Groups', href: '/irving/irving-bus-groups' },
      { label: 'Concessions', href: '/irving/concessions' },
    ],
    phone: '716-549-4389',
    addressLines: ['11099 Route 5', 'Irving, NY 14081'],
    facebook: 'https://www.facebook.com/SenecagamingirvingLLC/',
    instagram: INSTAGRAM,
  },
  {
    name: 'Salamanca',
    href: '/salamanca',
    badge: '/locations/salamanca.jpg',
    links: [
      { label: 'Salamanca Slots', href: '/salamanca/game-room-salamanca' },
      { label: 'Salamanca Bingo Hall', href: '/salamanca/salamanca-bingo-hall' },
      { label: 'Salamanca Poker', href: '/salamanca/salamanca-poker' },
      { label: 'Bus Groups', href: '/salamanca/bus-groups' },
      { label: "Jazzy's Place", href: '/salamanca/jazzys-place' },
    ],
    phone: '716-945-4080',
    addressLines: ['768 Broad St', 'Salamanca, NY 14779'],
    facebook: 'https://www.facebook.com/SenecaGamingEntertainmentSalamanca/',
    instagram: INSTAGRAM,
  },
  {
    name: 'Oil Spring',
    href: '/oil-spring',
    badge: '/locations/oil-spring.jpg',
    links: [{ label: 'Oil Spring Slots', href: '/oil-spring/game-room-oil-spring' }],
    phone: '716-780-8787',
    addressLines: ['5374 W Shore Rd', 'Cuba, NY 14727'],
    facebook: 'https://www.facebook.com/senecagamingoilspring/',
    instagram: INSTAGRAM,
  },
] satisfies Location[];

export const siteConfig = {
  /** Used for the document <title> fallback and the logo alt text. */
  name: 'Seneca Gaming & Entertainment',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'Seneca Gaming & Entertainment | Slots, Bingo & Poker in Western New York',
  /** Default meta description. */
  description:
    'More Winning. More Comfort. More Entertainment. Play slots, bingo and poker at Seneca Gaming & Entertainment in Irving, Salamanca and Oil Spring, New York.',

  /**
   * Default social-share image (1200x630 JPEG) for og:image / twitter:image, used when a page has
   * no "OG / Social Image URL" of its own. Built from the brand logo and colours by
   * `node scripts/make-og-image.mjs` (see its header for --logo / --bg / --bar / --photo options).
   * On rebrand, re-run the script and update `alt`.
   */
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'Seneca Gaming & Entertainment' },
  /** Twitter/X handle of the organisation (e.g. '@optimizely'), for twitter:site. Empty = omitted. */
  twitterSite: '',

  /** Header logo: dark artwork on a transparent background (place the asset in /public). */
  logoSrc: '/seneca-logo.png',
  /** Footer logo: the same artwork in white, for the dark footer. */
  logoLightSrc: '/seneca-logo-white.png',
  logoAlt: 'Seneca Gaming & Entertainment',

  /**
   * The three casinos: footer columns, plus the phone numbers in the top bar.
   * Link addresses follow the CMS page tree: a location page (/irving, /salamanca, /oil-spring)
   * with its pages below it, which is also what builds the header dropdowns.
   */
  locations,

  /** Extra links on the right of the top utility bar (the phone numbers are added automatically). */
  topNavLinks: [] as NavLink[],

  /**
   * Primary header navigation is built from the CMS content tree (lib/navTree.ts):
   * the start page, then its child pages, with deeper pages in a dropdown.
   * These two settings are the only static parts.
   */
  /** Label for the start page (the CMS names it after the site). */
  homeNavLabel: 'Home',
  /** Links that are not CMS pages (external sites, etc.), appended after the tree. */
  mainNavExtraLinks: [] as NavLink[],
  /**
   * Header button on the right. It was the "Log in" button; Seneca has no player login on its
   * site, so it now leads to the Elite Players Club page (membership info and sign-up).
   */
  accountLabel: 'Elite Players Club',
  accountHref: '/rule-info-and-more/elite-players-club',

  /** Footer. */
  footerTagline: 'More Winning. More Comfort. More Entertainment.',
  /**
   * Row of links under the location columns, for the pages that are not under a location.
   * Addresses follow the CMS page tree (the main menu shows the same pages).
   */
  footerLinksLabel: 'More from Seneca',
  footerLinks: [
    { label: 'Winter Heat', href: '/winter-heat' },
    { label: 'Winners', href: '/winners' },
    { label: 'Rules, Info & More', href: '/rule-info-and-more' },
    { label: 'News', href: '/rule-info-and-more/news' },
    { label: 'House Rules', href: '/rule-info-and-more/house-rules' },
    { label: 'Elite Players Club', href: '/rule-info-and-more/elite-players-club' },
    { label: 'Comment Card', href: '/rule-info-and-more/comment-card' },
    { label: 'Employment Opportunities', href: '/rule-info-and-more/employment-opportunities' },
    { label: 'Win/Loss Statement', href: '/rule-info-and-more/win-loss-statement' },
    { label: 'Contact Us', href: '/contact-us' },
  ] satisfies NavLink[],
  footerLegal: 'Copyright © Seneca Gaming & Entertainment | All Rights Reserved',
  footerLegalLinks: [] as NavLink[],
} as const;

export type SiteConfig = typeof siteConfig;
