import type { SiteOverrides } from '@/lib/siteTypes';

/**
 * Replace a part of the base page chrome with your own component. Empty = the base versions, which
 * take their text and links from site.config.ts. Most demos only need that, so reach for this when a
 * part needs a different structure, not just different words or colours.
 *
 *   import AcmeFooter from './components/AcmeFooter';
 *   export const overrides: SiteOverrides = { Footer: AcmeFooter };
 *
 * Slots (see SiteOverrides in lib/siteTypes.ts): TopNav, MainNav (the header), Footer, NotFound.
 * They are server components. TopNav, MainNav and Footer receive the page's `locale`: read
 * site.config.ts in that language with siteConfigFor(locale.key) (lib/siteConfig.ts). To hide a part, use `() => null`. Put your components in
 * site/components/ and keep Tailwind classes working: Tailwind scans everything under site/.
 */
export const overrides: SiteOverrides = {};
