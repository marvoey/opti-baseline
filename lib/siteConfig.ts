/**
 * Site config — the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `@theme` token block); everything
 * else — site name, logo, header links, footer, legal copy — lives here.
 * The primary nav itself comes from the CMS content tree (lib/navTree.ts).
 *
 * Seneca Niagara Resort & Casino (https://senecaniagaracasino.com/), one of the
 * Seneca Gaming Corporation properties. The logos, footer texture and favicon in
 * /public/niagara are copied from the live site as placeholders for a private
 * demo: check licensing before external use.
 */

export type NavLink = { label: string; href: string; external?: boolean };

/** A sister property in the Seneca "branded house", shown as a logo in the footer. */
export type SisterSite = {
  name: string;
  href: string;
  /** White logo for the black footer (in /public/niagara). */
  logo: string;
  /** Full-colour logo, used for the current site. */
  logoColor?: string;
  /** True for the site you are on (highlighted in the footer). */
  current?: boolean;
};

/** tel: link for a display number; letters are kept, as in 1-877-8-SENECA. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^0-9A-Za-z+]/g, '')}`;

const LIVE = 'https://senecaniagaracasino.com';

/** Room booking (rGuest), as linked from the live site's "Book a Room" buttons. */
const BOOK_A_ROOM = 'https://book.rguest.com/onecart/wbe/room/1107/Seneca-Niagara';

export const siteConfig = {
  /** Used for the document <title> fallback and the logo alt text. */
  name: 'Seneca Niagara Resort & Casino',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'Nothing Else Comes Close - Seneca Niagara Resort & Casino - Niagara Falls, NY',
  /** Default meta description. */
  description:
    'Seneca Niagara Resort & Casino in Niagara Falls, NY USA boasts a AAA Four-Diamond hotel with 604 rooms, exciting full-service casino & top-tier amenities.',

  /**
   * Default social-share image (1200x630 JPEG) for og:image / twitter:image, used when a page has
   * no "OG / Social Image URL" of its own. Built from the brand logo and colours by
   * `node scripts/make-og-image.mjs` (see its header for --logo / --bg / --bar / --photo options).
   * On rebrand, re-run the script and update `alt`.
   */
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'Seneca Niagara Resort & Casino' },
  /** Twitter/X handle of the organisation (e.g. '@optimizely'), for twitter:site. Empty = omitted. */
  twitterSite: '@SenecaCasinos',

  /** Header logo: the full-colour Niagara mark, for the white header. */
  logoSrc: '/niagara/logo-niagara.svg',
  /** Footer logo: the light version, for the black footer. */
  logoLightSrc: '/niagara/logo-niagara-light.svg',
  logoAlt: 'Seneca Niagara Resort & Casino',

  /** The property: footer address block, the phone number in the utility bar. */
  property: {
    name: 'Seneca Niagara',
    addressLines: ['310 4th St', 'Niagara Falls, NY 14303'],
    directionsHref:
      'https://www.google.com/maps/search/?api=1&query=310%204th%20St%20Niagara%20Falls%2C%20NY%2014303',
    phone: '1-877-8-SENECA',
    facebook: 'https://www.facebook.com/SenecaNiagara',
    instagram: 'https://www.instagram.com/senecacasinos/',
    x: 'https://x.com/SenecaCasinos',
  },

  /**
   * Utility links at the top of the header (Social Club login and online play are JoinGo and
   * iPlaySeneca, which SGC keeps; the phone number is added automatically).
   */
  topNavLinks: [
    { label: 'Social Club Login', href: 'https://seneca.joingo.com/?sceneId=204660', external: true },
    { label: 'iPlaySeneca.com', href: 'https://iplayseneca.com/', external: true },
  ] satisfies NavLink[],

  /**
   * Primary header navigation is built from the CMS content tree (lib/navTree.ts):
   * the start page, then its child pages, with deeper pages in a dropdown.
   * These settings are the only static parts.
   */
  /** Label for the start page (the CMS names it after the site). Empty = no "Home" item (as on the live site). */
  homeNavLabel: '',
  /** Links that are not CMS pages (external sites, etc.), appended after the tree. */
  mainNavExtraLinks: [
    { label: 'Golf', href: 'https://senecahickorystick.com/', external: true },
  ] satisfies NavLink[],
  /** Header button on the right: room booking, as on the live site. */
  accountLabel: 'Book a Room',
  accountHref: BOOK_A_ROOM,

  /** Decorative band above the footer (the live site's iron texture). */
  footerBand: '/niagara/bg-snc-iron-texture.jpg',
  footerTagline: 'Nothing Else Comes Close.',

  /** The Seneca branded house, as the logo row in the footer. */
  sisterSites: [
    {
      name: 'Seneca Niagara Resort & Casino',
      href: '/',
      logo: '/niagara/logo-niagara-white.svg',
      logoColor: '/niagara/logo-niagara-color.svg',
      current: true,
    },
    { name: 'Seneca Buffalo Creek Casino', href: 'https://senecabuffalocreekcasino.com/', logo: '/niagara/logo-buffalo-white.svg' },
    { name: 'Seneca Allegany Resort & Casino', href: 'https://senecaalleganycasino.com/', logo: '/niagara/logo-allegany-white.svg' },
    { name: 'Seneca Hickory Stick Golf Course', href: 'https://senecahickorystick.com/', logo: '/niagara/logo-hickory-white.svg' },
    { name: 'Seneca Resorts & Casinos', href: 'https://senecacasinos.com/', logo: '/niagara/logo-corp-white.svg' },
    { name: 'Seneca Nation', href: 'https://sni.org/', logo: '/niagara/logo-seneca-nation.svg' },
  ] satisfies SisterSite[],

  /**
   * Footer link row. Pages that exist in this demo use site paths (they follow the CMS page tree);
   * the rest point at the live site for now.
   */
  footerLinksLabel: 'Seneca Niagara',
  footerLinks: [
    { label: 'Win/Loss Statement', href: '/rule-info-and-more/win-loss-statement' },
    { label: 'Meetings & Weddings', href: `${LIVE}/meetings-weddings/`, external: true },
    { label: 'About Us', href: `${LIVE}/about-us/`, external: true },
    { label: 'FAQs', href: `${LIVE}/frequently-asked-questions/`, external: true },
    { label: 'Contact Us', href: '/contact-us' },
    { label: 'Gift Cards', href: `${LIVE}/gift-cards/`, external: true },
    { label: 'Careers', href: 'https://thebest8hours.com/', external: true },
    { label: 'Credit Application', href: 'https://www.nccreports.com/application/?senecaniagara', external: true },
    { label: 'Exclusions & Responsible Gaming', href: `${LIVE}/exclusions-responsible-gaming/`, external: true },
    { label: 'Privacy Policy', href: `${LIVE}/privacy-policy/`, external: true },
  ] satisfies NavLink[],
  footerLegal: '© 2026 Seneca Niagara Resort & Casino. All Rights Reserved.',
  /** Responsible gaming line under the copyright (21+ and the NY problem gambling helpline). */
  footerResponsible:
    'Must be 21 or older to gamble. Gambling problem? Call 1-877-8-HOPENY or text HOPENY (467369).',
  footerLegalLinks: [] as NavLink[],
} as const;

export type SiteConfig = typeof siteConfig;
