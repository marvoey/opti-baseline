/**
 * The site/site.config.ts that `yarn site:new` writes into a new demo's worktree.
 *
 * The base branch's site/site.config.ts is the Optimizely sample (logo, links, footer, three
 * languages). A new demo should not start out wearing that brand, so site:new replaces it with a
 * config that sets only the name. Everything else falls back to the neutral defaults in
 * lib/siteConfig.ts: the name becomes the browser title, the logo text (no logo image yet), the
 * social image alt text and the copyright line.
 *
 * Kept in its own file, free of side effects, so tests can check it without running site:new.
 */

/** Where the file lives, relative to the worktree root. */
export const SITE_CONFIG_PATH = 'site/site.config.ts';

/**
 * The source of a site.config.ts that sets only `name`. The name is written with JSON.stringify,
 * which is a valid TypeScript string literal for any input (quotes, backslashes, non-ASCII); the
 * Unicode line and paragraph separators are escaped as well, so the value stays on one line.
 */
export function siteConfigSource(name) {
  const clean = String(name ?? '').trim();
  if (!clean) throw new Error('siteConfigSource: a site name is required');
  const literal = JSON.stringify(clean).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return `import type { SiteConfigInput } from '@/lib/siteConfig';

/**
 * This site's name, logo, links and copy. Written by \`yarn site:new\`: only the name is set, so the
 * header shows it as text and the footer is empty until you add your own. Anything you leave out
 * falls back to a neutral default (see lib/siteConfig.ts for every setting and what it does).
 *
 * Text and link labels can be written per language: a map from CMS language code to text instead of
 * a string, e.g. accountLabel: { en: 'Log in', es: 'Iniciar sesión' }. \`yarn messages:check\` lists
 * what is missing. The name is always a plain string.
 *
 * Plain data only (no components, no imports except types): client components read this too.
 * Next to this file: theme.css (colours), fonts.ts (typefaces), messages/ (UI text per language),
 * overrides.ts (replace the header, footer or 404 page), blocks/ (this demo's own content types).
 * Images go in /public. For a filled-in example, see this file on the base branch.
 */
const config = {
  name: ${literal},
} satisfies SiteConfigInput;

export default config;
`;
}
