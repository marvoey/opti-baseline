import fs from 'node:fs';
import path from 'node:path';
import type { QuickLink } from '@/app/_components/DevQuickLinksMenu';

// Quick links to the app's routes (app/) and to static HTML pages in public/.

// Top-level folders under app/ that are never listed (api, preview) ("[locale]" and other
// dynamic / private / parallel folders are skipped by the walker itself).
const EXCLUDED_ROOTS = new Set(['api', 'preview']);
const HOME_LINK: QuickLink = { label: 'Home', href: '/' };
const PAGE_FILE = /^page\.(tsx|ts|jsx|js|mdx)$/;
// Static HTML pages served straight from public/ (e.g. public/content-model.html -> /content-model.html).
const HTML_FILE = /\.html?$/i;

const toLabel = (segment: string) =>
  segment
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

// Walks a route folder under app/ and returns a link for every folder that contains a page file.
// Route groups "(x)" don't affect the URL; private "_x" and dynamic "[x]" /
// parallel "@x" folders are skipped since they can't be linked to directly.
function collectLinks(dir: string, segments: string[]): QuickLink[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const links: QuickLink[] = [];

  if (segments.length > 0 && entries.some((e) => e.isFile() && PAGE_FILE.test(e.name))) {
    links.push({
      label: toLabel(segments[segments.length - 1]),
      href: '/' + segments.join('/'),
    });
  }

  for (const entry of entries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const { name } = entry;
    if (/^[_@[]/.test(name) || (segments.length === 0 && EXCLUDED_ROOTS.has(name))) continue;
    const isGroup = name.startsWith('(') && name.endsWith(')');
    links.push(...collectLinks(path.join(dir, name), isGroup ? segments : [...segments, name]));
  }

  return links;
}

// Walks public/ and returns a link for every .html file, at any depth. They aren't Next routes, so
// they are marked `static` (the menu opens them with a plain <a>, a full page load). Dotfiles and
// dot-folders are skipped; non-HTML assets (images, fonts, Windows ":Zone.Identifier" leftovers) never match.
function collectStaticPages(dir: string, segments: string[]): QuickLink[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const links: QuickLink[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const { name } = entry;
    if (name.startsWith('.')) continue;
    if (entry.isDirectory()) {
      links.push(...collectStaticPages(path.join(dir, name), [...segments, name]));
    } else if (entry.isFile() && HTML_FILE.test(name)) {
      links.push({
        // "content-model.html.html" -> "Content Model"
        label: toLabel(name.replace(/(\.html?)+$/i, '')),
        href: '/' + [...segments, name].map(encodeURIComponent).join('/'),
        static: true,
      });
    }
  }
  return links;
}

/** Every link the dev quick links menu offers: Home, the app's routes, then the static pages in public/. */
export function getQuickLinks(): QuickLink[] {
  return [
    HOME_LINK,
    ...collectLinks(path.join(process.cwd(), 'app'), []),
    ...collectStaticPages(path.join(process.cwd(), 'public'), []),
  ];
}
