/**
 * Site config — the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `@theme` token block); everything
 * else — site name, logo, header links, footer columns, legal copy — lives here.
 * The primary nav itself comes from the CMS content tree (lib/navTree.ts).
 *
 * Urban Land Institute rebrand (Dec 2026), modelled on https://uli.org/,
 * https://uli.org/about-uli/ and https://uli.org/events/. External links point
 * at the live uli.org properties. Logos in /public/uli are ULI's own assets and
 * are demo placeholders only: confirm licensing before any external use.
 */

export type NavLink = { label: string; href: string; external?: boolean };
export type ToolLink = NavLink & { lead: string; blurb: string };
export type FooterColumn = { heading: string; href?: string; links: NavLink[] };

const year = 2026;
const DONATE_URL =
  'https://netforum.uli.org/eWeb/dynamicPage.aspx?webcode=ULIAnnualFundDonation&action=add&gft_src_key=0048c849-2c5e-4585-883a-ae4b855db1f5&donotsave=yes';

export const siteConfig = {
  /**
   * Languages shown in the language switcher (CMS locale keys). Empty = every locale enabled in
   * the CMS (lib/locales.generated.ts, refreshed when `yarn dev` starts). Set a list only to hide
   * locales this site has no content in; pages not translated yet fall back to English.
   */
  languages: [] as string[],

  /** Used for the document <title> fallback and the logo alt text. */
  name: 'Urban Land Institute',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'Urban Land Institute',
  /** Default meta description. */
  description:
    "ULI is the world's oldest and largest network of cross-disciplinary real estate and land use experts. Shape the future of the built environment for transformative impact in communities worldwide.",

  /**
   * Default social-share image (1200x630 JPEG) for og:image / twitter:image, used when a page has
   * no "OG / Social Image URL" of its own. Built from the brand logo and colours by
   * `node scripts/make-og-image.mjs` (see its header for --logo / --bg / --bar / --photo options).
   * On rebrand, re-run the script and update `alt`.
   */
  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'Urban Land Institute' },
  /** Twitter/X handle of the organisation (ULI: '@urbanlandinst'), for twitter:site. Empty = omitted. */
  twitterSite: '@urbanlandinst',

  /** Header logo (place the asset in /public). Square mark + tagline, for the white menu bar. */
  logoSrc: '/uli/uli-square-tagline.png',
  logoAlt: 'Urban Land Institute',
  /** Small square mark (utility bar and footer, dark backgrounds). */
  markSrc: '/uli/uli-square-logo.png',
  /** Word mark for the footer base bar (dark backgrounds). */
  wordmarkSrc: '/uli/uli-logo-text.png',

  /* ───────────────────────── Global utility bar (TopNav) ───────────────────────── */

  /** "Global" site switcher: ULI's regional sites. */
  globalSitesLabel: 'Global',
  globalSites: [
    { label: 'ULI Global', href: '/' },
    { label: 'Americas', href: 'https://americas.uli.org/', external: true },
    { label: 'Asia Pacific', href: 'https://asia.uli.org/', external: true },
    { label: 'Europe', href: 'https://europe.uli.org/', external: true },
  ] satisfies NavLink[],
  /** Local demo only: chapter sites served by this dev server, listed in the Global menu under `yarn dev`. */
  devChapterSites: [{ label: 'ULI Atlanta (chapter demo)', href: 'http://atlanta.localhost:3037/' }] satisfies NavLink[],
  /** Member tools, each with a hover card. */
  globalTools: [
    {
      label: 'Knowledge Finder',
      href: 'https://knowledge.uli.org/',
      external: true,
      lead: 'Explore',
      blurb: 'our latest research and best practices',
    },
    {
      label: 'Member Directory',
      href: 'https://members.uli.org/',
      external: true,
      lead: 'Connect',
      blurb: 'with members around the world',
    },
    {
      label: 'Navigator',
      href: 'https://navigator.uli.org/',
      external: true,
      lead: 'Find ULI opportunities',
      blurb: 'to lead and volunteer',
    },
  ] satisfies ToolLink[],
  /** "More" dropdown. */
  globalMore: [
    { label: 'Urban Land Magazine', href: 'https://urbanland.uli.org/', external: true },
    { label: 'ULI Foundation', href: 'https://foundation.uli.org/', external: true },
    { label: 'ULI Learning', href: 'https://learning.uli.org/', external: true },
  ] satisfies NavLink[],
  /** Right-hand utility links. */
  topNavLinks: [
    { label: 'Donate', href: DONATE_URL, external: true },
    { label: 'Contact', href: 'https://uli.org/about-uli/uli-contact-us/', external: true },
  ] satisfies NavLink[],

  /* ───────────────────────────── Main menu bar (MainNav) ───────────────────────────── */

  /**
   * Primary header navigation is built from the CMS content tree (lib/navTree.ts):
   * the start page, then its child pages, with deeper pages in a dropdown.
   * These settings are the only static parts.
   */
  /** Label for the start page (the CMS names it after the site). */
  homeNavLabel: 'Home',
  /** ULI's menu has no Home item (the logo links home), so it is hidden. */
  showHomeInNav: false,
  /** Links that are not CMS pages (external sites, etc.), appended after the tree. */
  mainNavExtraLinks: [
    { label: 'ULI Careers', href: 'https://uli.org/uli-careers/', external: true },
    { label: 'Donate', href: DONATE_URL, external: true },
  ] as NavLink[],
  /** Header call-to-action button ("Join ULI", green, in the utility bar). */
  primaryCta: { label: 'Join ULI', href: 'https://uli.org/join-uli/', external: true } satisfies NavLink,
  /** Account / login button label. */
  accountLabel: 'Sign In',
  /** Header search submits here (GET, query parameter `searchParam`). */
  searchAction: 'https://uli.org/',
  searchParam: 's',
  searchLabel: 'Search Urban Land Institute',

  /* ──────────────────────────────────── Footer ──────────────────────────────────── */

  footerMissionLabel: 'The mission of the Urban Land Institute:',
  footerTagline:
    'Create a better future for all by shaping a better built environment',
  footerColumns: [
    {
      heading: 'About ULI',
      href: 'https://uli.org/about-uli/',
      links: [
        { label: 'ULI Mission Priorities', href: 'https://uli.org/mission-priorities/' },
        { label: 'Asia Pacific Leadership', href: 'https://uli.org/about-uli/uli-asia-pacific-leadership/' },
        { label: 'Europe Leadership', href: 'https://uli.org/about-uli/uli-europe-leadership/' },
        { label: 'Global Board of Directors', href: 'https://uli.org/about-uli/uli-global-board-directors/' },
        { label: 'Global CEO', href: 'https://uli.org/about-uli/uli-global-ceo/' },
        { label: 'Global Chair', href: 'https://uli.org/about-uli/global-chair/' },
        { label: 'Global Trustees', href: 'https://uli.org/about-uli/global-trustees/' },
        { label: 'ULI Governance', href: 'https://uli.org/about-uli/uli-governance/' },
        { label: 'ULI Nominations', href: 'https://uli.org/about-uli/uli-nominations/' },
      ],
    },
    {
      heading: 'Join ULI',
      href: 'https://uli.org/join-uli/',
      links: [
        { label: 'Member Benefits', href: 'https://uli.org/member-benefits/' },
        { label: 'Get Involved', href: 'https://uli.org/get-involved/' },
        { label: 'Stay Informed', href: 'https://uli.org/stay-informed/' },
        { label: 'Member Directory', href: 'https://uli.org/member-directory/' },
        { label: 'Group Packages', href: 'https://uli.org/group-packages/' },
      ],
    },
    {
      heading: 'Discover ULI',
      href: 'https://uli.org/discover-uli/',
      links: [
        { label: 'Urban Land Magazine', href: 'https://urbanland.uli.org/' },
        { label: 'ULI Foundation', href: 'https://foundation.uli.org/' },
        { label: 'ULI Podcast Ambassador Program', href: 'https://uli.org/podcast/' },
        { label: 'ULI Careers', href: 'https://uli.org/uli-careers/' },
        { label: 'ULI Annual Report and Financials', href: 'https://uli.org/uli-annual-report-and-financials/' },
      ],
    },
    {
      heading: 'ULI Events',
      href: 'https://uli.org/events/',
      links: [
        { label: 'Upcoming Events', href: 'https://uli.org/events/' },
        { label: 'ULI Fall Meeting', href: 'https://fall.uli.org/' },
        { label: 'ULI Spring Meeting', href: 'https://spring.uli.org/' },
        { label: 'ULI Europe Conference', href: 'https://europeconference.uli.org/' },
        { label: 'ULI APAC Summit', href: 'https://apacsummit.uli.org/' },
      ],
    },
    {
      heading: 'ULI Legal Notices',
      href: 'https://uli.org/uli-legal-notices/',
      links: [
        { label: 'Terms of Use', href: 'https://uli.org/uli-legal-notices/terms-of-use/' },
        { label: 'ULI Privacy Policy', href: 'https://uli.org/uli-legal-notices/uli-privacy-policy/' },
        { label: 'Cookie Policy', href: 'https://uli.org/uli-legal-notices/cookie-policy/' },
        { label: 'GDPR Policy', href: 'https://uli.org/uli-legal-notices/gdpr-policy/' },
        { label: 'Code of Ethics', href: 'https://uli.org/code-of-ethics/' },
        { label: 'Anti-Sexual Harassment Policy', href: 'https://uli.org/uli-legal-notices/anti-sexual-harassment-policy/' },
      ],
    },
  ] satisfies FooterColumn[],
  footerLegal: `©${year} Urban Land Institute. All Rights Reserved.`,
  footerLegalLinks: [
    { label: 'Legal Notices', href: 'https://uli.org/uli-legal-notices/' },
  ] satisfies NavLink[],
  footerAddress: ['URBAN LAND INSTITUTE', '2101 L Street, NW', 'Suite 400', 'Washington, DC 20037'],
  customerService: {
    phoneLabel: '1-800-321-5011',
    phoneHref: 'tel:18003215011',
    email: 'customerservice@uli.org',
  },
  social: [
    { network: 'youtube', label: 'Visit ULI on YouTube', href: 'https://www.youtube.com/user/ULITV/' },
    { network: 'instagram', label: 'Visit ULI on Instagram', href: 'https://www.instagram.com/urbanlandinstitute/' },
    { network: 'facebook', label: 'Visit ULI on Facebook', href: 'https://www.facebook.com/uliglobal/' },
    { network: 'linkedin', label: 'Visit ULI on LinkedIn', href: 'https://www.linkedin.com/company/uliglobal/' },
    { network: 'x', label: 'Visit ULI on X', href: 'https://twitter.com/urbanlandinst/' },
  ] as const,
} as const;

export type SiteConfig = typeof siteConfig;
