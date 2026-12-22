import type { SiteConfigInput } from '@/lib/siteConfig';

/**
 * This site's name, logo, links and copy. The values below are the Optimizely sample: replace them
 * for a new demo. Anything you leave out falls back to a neutral default (see lib/siteConfig.ts for
 * every setting and what it does), so you only list what differs.
 *
 * Plain data only (no components, no imports except types): client components read this too.
 * Next to this file: theme.css (colours), fonts.ts (typefaces), messages/ (UI text per language),
 * overrides.ts (replace the header, footer or 404 page), blocks/ (this demo's own content types).
 * Images go in /public.
 */
const config = {
  name: 'Optimizely',
  title: 'Optimizely | Digital Experience Platform',
  description:
    'Optimizely \u2014 the digital experience platform that helps teams create, test, and optimize digital experiences at scale.',

  ogImage: { url: '/og-default.jpg', width: 1200, height: 630, alt: 'Optimizely' },
  twitterSite: '@optimizely',
  brandColor: '#197050',

  logoSrc: '/Optimizely_Primary-Logo_Medium_Green_RGB.png',
  logoAlt: 'Optimizely',

  topNavLinks: [
    { label: 'Partners', href: '#' },
    { label: 'Support', href: '#' },
  ],
  mainNavExtraLinks: [],
  primaryCta: { label: 'Get started free', href: '#' },
  accountLabel: 'Log in',

  footerTagline: 'Create, test, and optimize digital experiences that turn visitors into loyal customers.',
  footerColumns: [
    {
      heading: 'Products',
      links: [
        { label: 'Content Management', href: '#' },
        { label: 'Experimentation', href: '#' },
        { label: 'Commerce', href: '#' },
        { label: 'Personalization', href: '#' },
      ],
    },
    {
      heading: 'Solutions',
      links: [
        { label: 'B2B Commerce', href: '#' },
        { label: 'B2C Commerce', href: '#' },
        { label: 'Digital Marketing', href: '#' },
        { label: 'Customer Journeys', href: '#' },
      ],
    },
    {
      heading: 'Resources',
      links: [
        { label: 'Blog', href: '#' },
        { label: 'Documentation', href: '#' },
        { label: 'Community', href: '#' },
        { label: 'Webinars', href: '#' },
      ],
    },
  ],
  footerLegal: `\u00A9 ${new Date().getFullYear()} Optimizely. All rights reserved.`,
  footerLegalLinks: [
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms of Service', href: '#' },
    { label: 'Cookie Settings', href: '#' },
  ],

  // The words on the 404, error and "coming soon" pages, and the menu labels, follow the page's
  // language, so they are not set here: change them in messages/ (see messages/index.ts).
} satisfies SiteConfigInput;

export default config;
