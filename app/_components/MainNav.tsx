import Link from 'next/link';
import { Menu, ChevronDown, ArrowUpRight, Search } from 'lucide-react';
import { siteConfig, type NavLink } from '@/lib/siteConfig';
import { getNavTree, type NavNode } from '@/lib/navTree';

/**
 * ULI main menu bar: white bar with the square + tagline logo, primary nav,
 * search, and the signature 8px green rule along the bottom (uli.org
 * "gn-menu-bar -tall -green"). Sticky.
 *
 * The primary nav comes from the CMS content tree (lib/navTree.ts): the start
 * page (hidden when siteConfig.showHomeInNav is false, as on uli.org where the
 * logo links home), its child pages, and a charcoal dropdown (CSS hover /
 * keyboard focus) for any page that has children. Links that are not CMS pages
 * go in siteConfig.mainNavExtraLinks. Search and the mobile menu are native
 * <details> disclosures, so this stays a Server Component with no client JS.
 */
const linkClass =
  'inline-flex items-center gap-1 py-2 text-uli-charcoal transition-colors hover:text-blue-800';

function extProps(link: NavLink) {
  return link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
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
      <div className="invisible absolute left-0 top-full z-50 pt-4 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <ul className="min-w-60 bg-blue-950 py-2 text-sm text-uli-grey-light shadow-xl">
          {node.children.map((child) => (
            <li key={child.href}>
              <Link
                href={child.href}
                className="relative block px-5 py-2.5 transition-colors hover:bg-blue-900 hover:text-blue-500 hover:before:absolute hover:before:inset-y-0 hover:before:left-0 hover:before:w-[3px] hover:before:bg-blue-500"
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
        className={`block border-b border-blue-900 px-4 py-3 text-sm hover:bg-blue-900 hover:text-blue-500 ${
          depth ? 'text-uli-grey' : 'font-normal text-white'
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
    ...(tree.home && siteConfig.showHomeInNav
      ? [{ label: siteConfig.homeNavLabel, href: tree.home.href, children: [] }]
      : []),
    ...tree.items,
  ];
  const extras = siteConfig.mainNavExtraLinks;

  return (
    <header className="sticky top-0 z-50 border-b-4 border-blue-700 bg-white lg:border-b-8">
      <div className="mx-auto flex h-20 max-w-[1920px] items-center justify-between gap-6 px-4 lg:h-24 lg:px-6">
        <div className="navbar-brand flex shrink-0 items-center" data-cms-field="brand_logo">
          <Link href="/" title="Go to home page" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={siteConfig.logoSrc} alt={siteConfig.logoAlt} className="h-12 w-auto lg:h-16" />
          </Link>
        </div>

        <nav aria-label="Main Menu" className="ml-auto hidden items-center gap-9 text-base font-normal lg:flex">
          {topLevel.map((node) => (
            <DesktopItem key={node.href} node={node} />
          ))}
          {extras.map((link) => (
            <a key={link.label} href={link.href} className={linkClass} {...extProps(link)}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          {/* Search */}
          <details className="group/search relative">
            <summary
              className="flex cursor-pointer list-none items-center justify-center p-2 text-blue-800 hover:text-blue-700 [&::-webkit-details-marker]:hidden"
              aria-label="Show search"
            >
              <Search size={22} strokeWidth={1.75} />
            </summary>
            <div className="absolute right-0 top-full z-50 mt-5 w-[min(90vw,28rem)] bg-blue-950 p-5 shadow-xl lg:mt-7">
              <form action={siteConfig.searchAction} method="get" className="flex">
                <label htmlFor="uli-search" className="sr-only">
                  {siteConfig.searchLabel}
                </label>
                <input
                  id="uli-search"
                  name={siteConfig.searchParam}
                  type="search"
                  placeholder={siteConfig.searchLabel}
                  className="min-w-0 flex-1 border-0 bg-white px-4 py-3 text-sm text-uli-charcoal placeholder:text-uli-slate-2 focus:outline-2 focus:outline-blue-500"
                />
                <button
                  type="submit"
                  className="flex items-center bg-blue-800 px-4 text-white transition-colors hover:bg-blue-700"
                >
                  <Search size={18} />
                  <span className="sr-only">Submit</span>
                </button>
              </form>
            </div>
          </details>

          {/* Mobile menu */}
          <details className="relative lg:hidden">
            <summary className="flex cursor-pointer list-none items-center p-2 text-uli-charcoal [&::-webkit-details-marker]:hidden">
              <Menu size={26} strokeWidth={1.75} />
              <span className="sr-only">Show full menu</span>
            </summary>
            <div className="absolute right-0 top-full z-50 mt-5 w-72 bg-blue-950 shadow-xl">
              <p className="border-b border-blue-900 px-4 py-3 text-xs font-medium uppercase tracking-wider text-uli-grey">
                Main Menu
              </p>
              {topLevel.map((node) => (
                <MobileItem key={node.href} node={node} />
              ))}
              {extras.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  {...extProps(link)}
                  className="flex items-center gap-1 border-b border-blue-900 px-4 py-3 text-sm text-white hover:bg-blue-900 hover:text-blue-500"
                >
                  {link.label}
                  {link.external ? <ArrowUpRight size={14} className="opacity-60" /> : null}
                </a>
              ))}
              <div className="grid grid-cols-2 gap-px bg-blue-900 text-sm">
                {siteConfig.topNavLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    {...extProps(link)}
                    className="bg-blue-950 px-4 py-3 text-uli-grey-light hover:text-white"
                  >
                    {link.label}
                  </a>
                ))}
                <button type="button" className="bg-blue-950 px-4 py-3 text-left text-uli-grey-light hover:text-white">
                  {siteConfig.accountLabel}
                </button>
                <a
                  href={siteConfig.primaryCta.href}
                  {...extProps(siteConfig.primaryCta)}
                  className="bg-blue-800 px-4 py-3 font-medium text-white hover:bg-blue-700"
                >
                  {siteConfig.primaryCta.label}
                </a>
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
};

export default MainNav;
