import fs from 'node:fs';
import path from 'node:path';
import DevQuickLinksMenu, { type QuickLink } from './DevQuickLinksMenu';

// Top-level folders under app/ that are never listed (api, preview) ("[locale]" and other
// dynamic / private / parallel folders are skipped by the walker itself).
const EXCLUDED_ROOTS = new Set(['api', 'preview']);
const HOME_LINK: QuickLink = { label: 'Home', href: '/' };
const PAGE_FILE = /^page\.(tsx|ts|jsx|js|mdx)$/;
// Route handlers (for example /demo/fx-guide, a self-contained HTML document) are listed too.
const ROUTE_FILE = /^route\.(ts|js)$/;

// Always listed first.
const HOME_LINK: QuickLink = { label: 'Home', href: '/' };

const toLabel =(segment: string) =>
  segment
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

// Walks a route folder under app/ and returns a link for every folder that contains a page or route file.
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

  const files = entries.filter((e) => e.isFile());
  const isPage = files.some((e) => PAGE_FILE.test(e.name));
  const isRoute = files.some((e) => ROUTE_FILE.test(e.name));
  if (isPage || isRoute) {
    links.push({
      label: toLabel(segments.length ? segments[segments.length - 1] : root),
      href: '/' + [root, ...segments].join('/'),
      // A route handler is not a React page, so it needs a full browser navigation.
      ...(isPage ? {} : { document: true }),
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

export default function DevQuickLinks() {
  const links = ROUTE_ROOTS.flatMap((root) =>
    collectLinks(path.join(process.cwd(), 'app', root), root, []),
  );
  if (links.length === 0) return null;
  return <DevQuickLinksMenu links={[HOME_LINK, ...links]} />;
}
