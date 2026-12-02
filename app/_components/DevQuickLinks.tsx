import fs from 'node:fs';
import path from 'node:path';
import DevQuickLinksMenu, { type QuickLink } from './DevQuickLinksMenu';

// Route folders (relative to app/) whose pages are listed in the menu.
const ROUTE_ROOTS = ['demo', 'admin'];
const PAGE_FILE = /^page\.(tsx|ts|jsx|js|mdx)$/;

// Static files served from public/ that should also appear in the menu. Hard-coded
// on purpose (never derived from user input); a file only shows up if it exists.
const STATIC_FILES: { label: string; file: string }[] = [
  {
    label: 'Sandler Demo Agenda',
    file: 'Jackson Hewitt – Mark on CMS 13 Sandler Demo Agenda.html',
  },
];

const toLabel = (segment: string) =>
  segment
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

// Walks a route folder under app/ and returns a link for every folder that contains a page file.
// Route groups "(x)" don't affect the URL; private "_x" and dynamic "[x]" /
// parallel "@x" folders are skipped since they can't be linked to directly.
function collectLinks(dir: string, root: string, segments: string[]): QuickLink[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }

  const links: QuickLink[] = [];

  if (entries.some((e) => e.isFile() && PAGE_FILE.test(e.name))) {
    links.push({
      label: toLabel(segments.length ? segments[segments.length - 1] : root),
      href: '/' + [root, ...segments].join('/'),
    });
  }

  for (const entry of entries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const { name } = entry;
    if (/^[_@[]/.test(name)) continue;
    const isGroup = name.startsWith('(') && name.endsWith(')');
    links.push(...collectLinks(path.join(dir, name), root, isGroup ? segments : [...segments, name]));
  }

  return links;
}

export default function DevQuickLinks() {
  const links = ROUTE_ROOTS.flatMap((root) =>
    collectLinks(path.join(process.cwd(), 'app', root), root, []),
  );
  for (const { label, file } of STATIC_FILES) {
    if (fs.existsSync(path.join(process.cwd(), 'public', file))) {
      // encodeURIComponent: the file name contains spaces and an en dash.
      links.push({ label, href: '/' + encodeURIComponent(file), isStatic: true });
    }
  }
  if (links.length === 0) return null;
  return <DevQuickLinksMenu links={links} />;
}
