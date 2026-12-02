import Link from 'next/link';
import { User, Menu, ChevronDown, ArrowUpRight } from 'lucide-react';
import { siteConfig } from '@/lib/siteConfig';
import { getNavTree, type NavNode } from '@/lib/navTree';

/**
 * Sticky header in the Seneca style: white bar with a soft shadow, the dark
 * logo, near-black menu text, white dropdowns and one blue pill button on the
 * right (Elite Players Club).
 *
 * The primary nav comes from the CMS content tree (lib/navTree.ts): the start
 * page, its child pages, and a dropdown (CSS hover / keyboard focus) for any
 * page that has children. Links that are not CMS pages go in
 * siteConfig.mainNavExtraLinks. The mobile menu is a native <details>
 * disclosure, so this stays a Server Component with no client JS.
 *
 * Seneca's menu has eight top-level items, so the full menu only shows from
 * the `xl` breakpoint; below that the hamburger takes over.
 */
const linkClass = 'inline-flex items-center gap-1 text-ink hover:text-blue-800 transition-colors';

function DesktopItem({ node }: { node: NavNode }) {
  if (node.children.length === 0) {
    return (
      <Link href={node.href} className={linkClass}>
        {node.label}
      </Link>
    );
  }
  return (
    <div className="group relative">
      <Link href={node.href} className={linkClass} aria-haspopup="true">
        {node.label}
        <ChevronDown
          size={14}
          className="opacity-70 transition-transform group-hover:rotate-180 group-focus-within:rotate-180"
        />
      </Link>
      <div className="invisible absolute left-0 top-full z-50 pt-3 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <ul className="min-w-56 rounded-xl bg-white p-2 shadow-xl ring-1 ring-black/10">
          {node.children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                className="block rounded-lg px-4 py-2 text-sm text-charcoal hover:bg-blue-800 hover:text-white"
              >
                {child.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function MobileItem({ node, depth = 0 }: { node: NavNode; depth?: number }) {
  return (
    <>
      <Link
        href={node.href}
        style={depth ? { paddingLeft: `${1 + depth}rem` } : undefined}
        className={`block rounded-lg px-4 py-3 text-sm hover:bg-blue-50 hover:text-blue-800 ${
          depth ? 'text-charcoal/60' : 'font-medium text-ink'
        }`}
      >
        {node.label}
      </Link>
      {node.children.map((child) => (
        <MobileItem key={child.href} node={child} depth={depth + 1} />
      ))}
    </>
  );
}

const MainNav = async ({ locale }: { locale?: string }) => {
  const tree = await getNavTree(locale);
  const topLevel: NavNode[] = [
    ...(tree.home ? [{ label: siteConfig.homeNavLabel, href: tree.home.href, children: [] }] : []),
    ...tree.items,
  ];
  const extras = siteConfig.mainNavExtraLinks;

  return (
    <header className="sticky top-0 z-50 bg-white shadow-[0_2px_11px_rgba(0,0,0,0.25)]">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center gap-6">
        <div className="navbar-brand flex items-center" data-cms-field="brand_logo">
          <Link href="/" title="Go to home page" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={siteConfig.logoSrc} alt={siteConfig.logoAlt} className="h-16 w-auto" />
          </Link>
        </div>

        <nav className="hidden xl:flex items-center gap-6 font-medium text-sm">
          {topLevel.map((node) => (
            <DesktopItem key={node.href} node={node} />
          ))}
          {extras.map((link) => (
            <Link key={link.label} href={link.href} className={linkClass}>
              {link.label}
              {link.external ? <ArrowUpRight size={14} className="opacity-70" /> : null}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href={siteConfig.accountHref}
            className="hidden sm:inline-flex items-center gap-2 rounded-full border-2 border-transparent bg-blue-800 px-5 py-2 text-sm font-medium text-white transition-colors hover:border-blue-950"
          >
            <User size={16} aria-hidden="true" />
            <span>{siteConfig.accountLabel}</span>
          </Link>
          <details className="relative xl:hidden">
            <summary className="list-none cursor-pointer p-2 text-ink [&::-webkit-details-marker]:hidden">
              <Menu size={24} />
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="absolute right-0 mt-3 max-h-[80vh] w-64 overflow-y-auto rounded-xl bg-white p-2 shadow-xl ring-1 ring-black/10">
              {topLevel.map((node) => (
                <MobileItem key={node.href} node={node} />
              ))}
              {extras.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="flex items-center gap-1 rounded-lg px-4 py-3 text-sm font-medium text-ink hover:bg-blue-50 hover:text-blue-800"
                >
                  {link.label}
                  {link.external ? <ArrowUpRight size={14} className="opacity-70" /> : null}
                </Link>
              ))}
              <Link
                href={siteConfig.accountHref}
                className="mt-1 flex items-center gap-2 rounded-lg bg-blue-800 px-4 py-3 text-sm font-medium text-white sm:hidden"
              >
                <User size={16} aria-hidden="true" />
                {siteConfig.accountLabel}
              </Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
};

export default MainNav;
