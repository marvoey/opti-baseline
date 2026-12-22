import { Space_Grotesk, Inter } from 'next/font/google';

/**
 * The site's typefaces. app/globals.css maps the two CSS variables set here to Tailwind's
 * `font-display` (headings) and `font-sans` (body). To change fonts, swap the imports and keep the
 * `variable` names; a third font works too: add its `.variable` to `fontClassNames`.
 *
 * next/font downloads the fonts at build time and serves them from your own domain.
 */

// VC Nudge (Optimizely's display face) is a licensed face; Space Grotesk is the
// closest free substitute: chunky, geometric grotesque with strong personality.
const displayFont = Space_Grotesk({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

// Die Grotesk B (the brand body face) -> Inter as the closest neutral grotesque.
const bodyFont = Inter({
  variable: '--font-body',
  subsets: ['latin'],
});

/** Class names for <html>: they define the font CSS variables. Used by app/_components/RootDocument.tsx. */
export const fontClassNames = `${displayFont.variable} ${bodyFont.variable}`;
