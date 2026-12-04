import Link from 'next/link';
import { Menu, ChevronDown, ArrowUpRight } from 'lucide-react';
import { siteConfig } from '@/lib/siteConfig';
import { getNavTree, type NavNode } from '@/lib/navTree';

/**
 * Sticky header in the Seneca Niagara style: white bar, the full-colour Niagara logo,
 * uppercase Poppins menu (#333, semibold) with a brand-blue underline on hover, white
 * dropdowns whose items turn Niagara blue, and the blue "Book a Room" button on the right.
 *
 * The primary nav comes from the CMS content tree (lib/navTree.ts): the start page (only
 * when siteConfig.homeNavLabel is set; the live site has no "Home" item), its child pages,
 * and a dropdown (CSS hover / keyboard focus) for any page with children. Links that are
 * not CMS pages go in siteConfig.mainNavExtraLinks. The mobile menu is a native <details>
 * disclosure, so this stays a Server Component with no client JS.
 */
const linkClass =
  'inline-flex items-center gap-1 border-b-[3px] border-transparent py-1 text-charcoal uppercase tracking-[0.02em] transition-colors hover:border-blue-800 hover:text-blue-800';

function isExternal(href: string) {
  return /^https?:\/\//.test(href);
}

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
        <ul className="min-w-60 rounded-[15px] bg-white p-2 shadow-[0_0_15px_rgba(0,0,0,0.1)] ring-1 ring-rule">
          {node.children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                className="block rounded-[10px] px-4 py-2 text-sm font-medium text-charcoal hover:bg-blue-800 hover:text-white"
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
        className={`block rounded-[10px] px-4 py-3 text-sm hover:bg-blue-50 hover:text-blue-800 ${
          depth ? 'text-charcoal/70' : 'font-semibold uppercase text-charcoal'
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
    ...(tree.home && siteConfig.homeNavLabel
      ? [{ label: siteConfig.homeNavLabel, href: tree.home.href, children: [] }]
      : []),
    ...tree.items,
  ];
  const extras = siteConfig.mainNavExtraLinks;
  const bookExternal = isExternal(siteConfig.accountHref);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-[0_2px_11px_rgba(0,0,0,0.15)]">
      <div className="container mx-auto flex items-center justify-between gap-6 px-4 py-3">
        <div className="navbar-brand flex items-center" data-cms-field="brand_logo">
          <Link href="/" title="Go to home page" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={siteConfig.logoSrc} alt={siteConfig.logoAlt} className="h-16 w-auto xl:h-[76px]" />
          </Link>
        </div>

        <nav className="hidden items-center gap-6 text-[15px] font-semibold xl:flex">
          {topLevel.map((node) => (
            <DesktopItem key={node.href} node={node} />
          ))}
          {extras.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              className={linkClass}
            >
              {link.label}
              {link.external ? <ArrowUpRight size={14} className="opacity-70" /> : null}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={siteConfig.accountHref}
            target={bookExternal ? '_blank' : undefined}
            rel={bookExternal ? 'noopener noreferrer' : undefined}
            className="hidden items-center rounded-[15px] bg-blue-800 px-5 py-2.5 text-sm font-bold uppercase tracking-[0.04em] text-white transition-colors hover:bg-blue-900 sm:inline-flex"
          >
            {siteConfig.accountLabel}
          </a>
          <details className="relative xl:hidden">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[10px] bg-ink px-3 py-2 text-sm font-bold uppercase text-white [&::-webkit-details-marker]:hidden">
              <Menu size={20} aria-hidden="true" />
              <span>Menu</span>
            </summary>
            <div className="absolute right-0 mt-3 max-h-[80vh] w-72 overflow-y-auto rounded-[15px] bg-white p-2 shadow-xl ring-1 ring-rule">
              {topLevel.map((node) => (
                <MobileItem key={node.href} node={node} />
              ))}
              {extras.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  target={link.external ? '_blank' : undefined}
                  rel={link.external ? 'noopener noreferrer' : undefined}
                  className="flex items-center gap-1 rounded-[10px] px-4 py-3 text-sm font-semibold uppercase text-charcoal hover:bg-blue-50 hover:text-blue-800"
                >
                  {link.label}
                  {link.external ? <ArrowUpRight size={14} className="opacity-70" /> : null}
                </Link>
              ))}
              <a
                href={siteConfig.accountHref}
                target={bookExternal ? '_blank' : undefined}
                rel={bookExternal ? 'noopener noreferrer' : undefined}
                className="mt-1 flex items-center justify-center rounded-[15px] bg-blue-800 px-4 py-3 text-sm font-bold uppercase text-white sm:hidden"
              >
                {siteConfig.accountLabel}
              </a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
};

export default MainNav;
