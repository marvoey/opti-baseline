import Link from 'next/link';
import { User, Menu, ChevronDown, ArrowUpRight, Search } from 'lucide-react';
import { siteConfig } from '@/lib/siteConfig';
import { getNavTree, type NavNode } from '@/lib/navTree';

/**
 * Sticky white header in the khov.com style: navy wordmark, primary nav,
 * search, sign-in and a square sky-blue call to action.
 *
 * The primary nav comes from the CMS content tree (lib/navTree.ts): the start
 * page, its child pages, and a dropdown (CSS hover / keyboard focus) for any
 * page that has children. Links that are not CMS pages go in
 * siteConfig.mainNavExtraLinks. The mobile menu is a native <details>
 * disclosure, so this stays a Server Component with no client JS.
 */
const linkClass =
  'inline-flex items-center gap-1 py-2 border-b-2 border-transparent hover:border-blue-400 hover:text-blue-800 transition-colors';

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
        <ul className="min-w-60 bg-white py-2 shadow-xl ring-1 ring-black/10">
          {node.children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                className="block px-5 py-2.5 text-sm text-khov-ink hover:bg-blue-50 hover:text-blue-800"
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
        style={depth ? { paddingLeft: `${1.25 + depth}rem` } : undefined}
        className={`block px-5 py-3 text-sm hover:bg-blue-50 hover:text-blue-800 ${
          depth ? 'text-khov-graphite' : 'font-semibold text-khov-ink'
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
    <header className="sticky top-0 z-50 bg-white border-b border-black/10 shadow-[0_1px_8px_rgba(7,37,49,0.06)]">
      <div className="container mx-auto px-4 flex justify-between items-center h-20 gap-6">
        <div className="flex items-center gap-4">
          <details className="relative lg:hidden">
            <summary className="list-none cursor-pointer p-1 text-blue-950 [&::-webkit-details-marker]:hidden">
              <Menu size={26} />
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="absolute left-0 mt-6 w-72 bg-white py-2 shadow-xl ring-1 ring-black/10">
              {topLevel.map((node) => (
                <MobileItem key={node.href} node={node} />
              ))}
              {extras.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="flex items-center gap-1 px-5 py-3 text-sm font-semibold text-khov-ink hover:bg-blue-50 hover:text-blue-800"
                >
                  {link.label}
                  {link.external ? <ArrowUpRight size={14} className="opacity-70" /> : null}
                </Link>
              ))}
              <Link
                href={siteConfig.primaryCta.href}
                className="mx-5 mt-3 mb-2 flex justify-center bg-blue-400 px-5 py-3 text-sm font-semibold text-blue-950 hover:bg-blue-500 sm:hidden"
              >
                {siteConfig.primaryCta.label}
              </Link>
            </div>
          </details>
          <div className="navbar-brand flex items-center" data-cms-field="brand_logo">
            <Link href="/" title="Go to home page" className="flex items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={siteConfig.logoSrc} alt={siteConfig.logoAlt} className="h-10 md:h-12 w-auto" />
            </Link>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-8 font-medium text-khov-ink text-[15px]">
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

        <div className="flex items-center gap-2 md:gap-4">
          <button
            type="button"
            className="flex items-center gap-2 px-2 py-2 text-blue-950 font-medium text-sm hover:text-blue-700 transition-colors"
          >
            <Search size={18} />
            <span className="hidden md:inline">{siteConfig.searchLabel}</span>
          </button>
          <button
            type="button"
            className="hidden sm:flex items-center gap-2 px-2 py-2 text-blue-950 font-medium text-sm hover:text-blue-700 transition-colors"
          >
            <User size={18} />
            <span>{siteConfig.accountLabel}</span>
          </button>
          <Link
            href={siteConfig.primaryCta.href}
            className="hidden sm:inline-flex items-center px-5 py-3 bg-blue-400 text-blue-950 font-semibold text-sm hover:bg-blue-500 transition-colors"
          >
            {siteConfig.primaryCta.label}
          </Link>
        </div>
      </div>
    </header>
  );
};

export default MainNav;
