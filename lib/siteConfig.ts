/**
 * Site config — the single place to rebrand the non-colour chrome for a new
 * demo. Colours live in app/globals.css (the `@theme` token block); everything
 * else — site name, logo, nav links, footer columns, legal copy — lives here.
 *
 * To stand up a new demo: edit this file, drop a new public/logo.svg, and tweak
 * the hex values in app/globals.css. No component edits required.
 */

export type NavLink = { label: string; href: string };
export type FooterColumn = { heading: string; links: NavLink[] };

export const siteConfig = {
  /** Used for the document <title> fallback and the logo alt text. */
  name: 'Cinch Home Services',
  /** Default browser-tab title (per-page titles override via CMS MetaTitle). */
  title: 'Cinch Home Services | Home Warranty Plans',
  /** Default meta description. */
  description:
    "Cinch Home Services offers home warranty plans that cover your home's essential systems and appliances. Get a quote today.",

  /** Header logo (place the asset in /public). */
  logoSrc: '/logo.svg',
  logoAlt: 'Cinch Home Services',

  /** Top utility bar. */
  topNavLinks: [
    { label: 'Contact Us', href: 'https://www.cinchhomeservices.com/contact-us/' },
    { label: 'Customers', href: 'https://repair.cinchhomeservices.com/account' },
    { label: 'Agents & Partners', href: 'https://www.cinchhomeservices.com/partners/overview' },
  ] satisfies NavLink[],
  phone: '(866) 408-0024',

  /** Primary header navigation. */
  mainNavLinks: [
    { label: 'Plans & Coverage', href: 'https://www.cinchhomeservices.com/plans-and-coverage' },
    { label: 'Why Cinch Home Services', href: 'https://www.cinchhomeservices.com/about-cinch/overview' },
    { label: 'Resources', href: 'https://www.cinchhomeservices.com/homeowners/blog' },
  ] satisfies NavLink[],
  /** Header call-to-action button. */
  primaryCta: { label: 'Get a Quote', href: 'https://buy.cinchhomeservices.com/enrollment/' } satisfies NavLink,
  /** Account / login button label. */
  accountLabel: 'Sign In',

  /** Footer. */
  footerTagline:
    "America's trusted home warranty — protecting your home's systems and appliances with reliable coverage and fast service.",
  footerColumns: [
    {
      heading: 'Home Warranty Plans',
      links: [
        { label: 'Repair Only', href: 'https://www.cinchhomeservices.com/homeowners/services/repair-only' },
        { label: 'Repair + Replace', href: 'https://www.cinchhomeservices.com/homeowners/services/repair-replace' },
        { label: 'Repair + Replace Premier', href: 'https://www.cinchhomeservices.com/homeowners/services/repair-replace-premier' },
        { label: 'All Home Warranty Plans', href: 'https://www.cinchhomeservices.com/home-warranty' },
        { label: 'Get a Quote', href: 'https://buy.cinchhomeservices.com/enrollment/' },
        { label: 'FAQs', href: 'https://www.cinchhomeservices.com/homeowners/faq' },
      ],
    },
    {
      heading: 'Manage Your Plan',
      links: [
        { label: 'Request Service', href: 'https://repair.cinchhomeservices.com/account' },
        { label: 'My Account', href: 'https://repair.cinchhomeservices.com/account' },
      ],
    },
    {
      heading: 'About Us',
      links: [
        { label: 'Why Cinch Home Services', href: 'https://www.cinchhomeservices.com/about-cinch/overview' },
        { label: 'Contact Us', href: 'https://www.cinchhomeservices.com/contact-us/' },
        { label: 'Newsroom', href: 'https://www.cinchhomeservices.com/about-cinch/newsroom' },
        { label: 'Leadership', href: 'https://www.cinchhomeservices.com/about-cinch/leadership' },
        { label: 'Careers', href: 'https://www.cinchhomeservices.com/about-cinch/careers' },
        { label: '180-Day Workmanship Guarantee', href: 'https://www.cinchhomeservices.com/about-cinch/180dayguarantee' },
      ],
    },
    {
      heading: 'Partnerships',
      links: [
        { label: 'Channel Partners', href: 'https://www.cinchhomeservices.com/partners/overview' },
        { label: 'Real Estate', href: 'https://www.cinchhomeservices.com/partners/real-estate/overview' },
        { label: 'Insurance', href: 'https://shop.cinchhomeservices.com/insurance' },
      ],
    },
  ] satisfies FooterColumn[],
  footerLegal: `© ${'2026'} Cinch Home Services. All rights reserved.`,
  footerLegalLinks: [
    { label: 'Terms of Use', href: 'https://www.cinchhomeservices.com/terms-of-use' },
    { label: 'Privacy Policy', href: 'https://www.cinchhomeservices.com/privacy-policy' },
  ] satisfies NavLink[],
} as const;

export type SiteConfig = typeof siteConfig;
