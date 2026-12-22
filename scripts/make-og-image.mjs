// Builds the default social-share image (public/og-default.jpg, 1200x630) from the brand logo
// and colours, so a rebrand is "edit site/site.config.ts + re-run this". JPEG, not WebP, because some
// social crawlers still reject WebP.
//
// Usage: node scripts/make-og-image.mjs [--logo public/logo.png] [--bg "#ffffff"]
//          [--accent "#abff44"] [--bar "#08251a"] [--photo public/hero.jpg] [--out public/og-default.jpg]
//
//   --logo    brand logo (PNG/SVG, ideally with a transparent background)
//   --bg      card background (default white)
//   --bar     colour of the bottom band (default Dark Fir, the footer colour in site/theme.css)
//   --accent  thin stripe above the bottom band (default LFGreen)
//   --photo   optional hero photo; when given, it fills the card and the logo moves onto the band
//   --out     output path, relative to the project root. Keep ogImage.url in site/site.config.ts in sync.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 1200;
const H = 630;
const BAND = 130;
const STRIPE = 8;
const HEX = /^#[0-9a-fA-F]{6}$/;

const { values: o } = parseArgs({
  options: {
    logo: { type: 'string', default: 'public/Optimizely_Primary-Logo_Medium_Green_RGB.png' },
    bg: { type: 'string', default: '#ffffff' },
    bar: { type: 'string', default: '#08251a' },
    accent: { type: 'string', default: '#abff44' },
    photo: { type: 'string' },
    out: { type: 'string', default: 'public/og-default.jpg' },
  },
});

for (const k of ['bg', 'bar', 'accent']) {
  if (!HEX.test(o[k])) throw new Error(`--${k} must be a #rrggbb colour, got "${o[k]}"`);
}

// Inputs and output must stay inside the project (these values come from the command line).
const inRoot = (p) => {
  const abs = resolve(ROOT, p);
  const rel = relative(ROOT, abs);
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`Path escapes the project: ${p}`);
  return abs;
};
const logoPath = inRoot(o.logo);
const outPath = inRoot(o.out);

const solid = (width, height, color) =>
  sharp({ create: { width, height, channels: 3, background: color } }).png().toBuffer();

const layers = [];
const bandTop = H - BAND;

if (o.photo) {
  // Photo mode: photo on top, logo on the brand band (so it needs a logo that reads on --bar).
  layers.push({
    input: await sharp(inRoot(o.photo)).resize({ width: W, height: bandTop, position: 'attention' }).toBuffer(),
    top: 0,
    left: 0,
  });
  layers.push({ input: await solid(W, BAND, o.bar), top: bandTop, left: 0 });
  layers.push({ input: await solid(W, STRIPE, o.accent), top: bandTop, left: 0 });
  const logo = await sharp(logoPath, { density: 300 }).resize({ height: 78, fit: 'inside' }).png().toBuffer();
  layers.push({ input: logo, top: bandTop + STRIPE + Math.round((BAND - STRIPE - 78) / 2), left: 56 });
} else {
  // Logo mode: logo centred on the background, brand band along the bottom.
  const areaH = bandTop - STRIPE;
  const logo = await sharp(logoPath, { density: 300 })
    .resize({ width: Math.round(W * 0.62), height: Math.round(areaH * 0.5), fit: 'inside' })
    .png()
    .toBuffer();
  const m = await sharp(logo).metadata();
  layers.push({
    input: logo,
    left: Math.round((W - m.width) / 2),
    top: Math.round((areaH - m.height) / 2),
  });
  layers.push({ input: await solid(W, STRIPE, o.accent), top: areaH, left: 0 });
  layers.push({ input: await solid(W, BAND, o.bar), top: bandTop, left: 0 });
}

mkdirSync(dirname(outPath), { recursive: true });
await sharp({ create: { width: W, height: H, channels: 3, background: o.bg } })
  .composite(layers)
  .jpeg({ quality: 85, mozjpeg: true })
  .toFile(outPath);

console.log(`wrote ${relative(ROOT, outPath)} (${W}x${H})`);
