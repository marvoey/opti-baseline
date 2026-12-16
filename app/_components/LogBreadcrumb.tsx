import Link from 'next/link';
import { getNavTree, type NavNode } from '@/lib/navTree';
import { localizePath } from '@/lib/locales';
import { getRequestPath } from '@/lib/requestPath';

export type Crumb = { label: string; href: string };

function humanize(segment: string): string {
  return segment.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * The trail for the page being rendered: the start page, every ancestor, then the page itself.
 * Labels come from the CMS content tree (the same source as the main navigation). Empty on the
 * start page, outside the catch-all route (for example /preview), or when the tree can not load.
 */
export async function getTrail(currentLabel?: string | null): Promise<Crumb[]> {
  const { locale, slug } = getRequestPath();
  if (!locale || slug.length === 0) return [];
  try {
    const tree = await getNavTree(locale);
    const labels = new Map<string, string>();
    const walk = (nodes: NavNode[]) => {
      for (const node of nodes) {
        labels.set(node.href, node.label);
        walk(node.children);
      }
    };
    walk(tree.items);

    const trail: Crumb[] = [];
    if (tree.home) trail.push({ label: tree.home.label, href: tree.home.href });
    slug.forEach((segment, i) => {
      const href = localizePath(`/${slug.slice(0, i + 1).join('/')}/`, locale);
      const isCurrent = i === slug.length - 1;
      const label = labels.get(href) ?? (isCurrent ? currentLabel?.trim() || humanize(segment) : null);
      if (label) trail.push({ label, href });
    });
    return trail;
  } catch {
    return [];
  }
}

/**
 * Breadcrumb for the page banner. Wide screens show the full trail; phones show one
 * "Back to <parent>" link, like the Logisnext site.
 */
export default function LogBreadcrumb({ trail, dark }: { trail: Crumb[]; dark: boolean }) {
  if (trail.length < 2) return null;
  const parent = trail[trail.length - 2];
  const link = dark
    ? 'text-white underline underline-offset-4 hover:no-underline'
    : 'text-blue-950 underline underline-offset-4 hover:no-underline';
  const current = dark ? 'font-bold text-white' : 'font-bold text-blue-950';

  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm">
      <ol className="hidden flex-wrap items-center gap-2 md:flex">
        {trail.map((crumb, i) => {
          const last = i === trail.length - 1;
          return (
            <li key={crumb.href} className="flex items-center gap-2">
              {last ? (
                <span aria-current="page" className={current}>
                  {crumb.label}
                </span>
              ) : (
                <>
                  <Link href={crumb.href} className={link}>
                    {crumb.label}
                  </Link>
                  <span aria-hidden="true">&rsaquo;</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
      <Link href={parent.href} className={`inline-flex items-center gap-2 font-bold md:hidden ${link}`}>
        <span aria-hidden="true">&lsaquo;</span>
        Back to {parent.label}
      </Link>
    </nav>
  );
}