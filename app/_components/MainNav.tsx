import Link from 'next/link';
import { Menu, ChevronDown, ArrowUpRight, ArrowRight } from 'lucide-react';
import { siteConfig } from '@/lib/siteConfig';
import { getNavTree, type NavNode } from '@/lib/navTree';
import { getMegaMenus, type MegaLink, type MegaMenu } from '@/lib/megaMenu';

/**
 * Sticky header: logo, mega menu, log-in link and the two calls to action.
 *
 * The menus come from the CMS (lib/megaMenu.ts): the [NER] Mega Menu blocks on the page
 * "Site navigation". On a laptop each menu opens a compact panel on hover or keyboard focus
 * (CSS only, so this stays a Server Component): the menu's main link on the left, then one
 * column per group. A group heading that has a Heading link points to that group's overview
 * page, which lists everything in the group; the panel itself shows link labels only.
 * On a phone the menus are nested <details>. If the menus cannot be loaded, the header falls
 * back to the content-tree nav (lib/navTree.ts).
 */
const topLinkClass =
  'inline-flex items-center gap-1 rounded-full px-3 py-2 hover:bg-white/10 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

function NavHref({ link, className, children }: { link: MegaLink; className: string; children: React.ReactNode }) {
  return link.external ? (
    <a href={link.href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={link.href} className={className}>
      {children}
    </Link>
  );
}

/** Grid columns for the groups, so a panel never needs more than a few rows. */
function groupColumns(n: number): string {
  if (n <= 1) return 'grid-cols-1';
  if (n >= 5) return 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5';
  if (n === 4) return 'sm:grid-cols-2 xl:grid-cols-4';
  if (n === 3) return 'sm:grid-cols-3';
  return 'sm:grid-cols-2';
}

function DesktopMenu({ menu }: { menu: MegaMenu }) {
  if (!menu.groups.length) {
    return menu.top ? (
      <NavHref link={{ ...menu.top, label: menu.label }} className={topLinkClass}>
        {menu.label}
      </NavHref>
    ) : null;
  }
  return (
    <div className="group/menu">
      <button type="button" aria-haspopup="true" className={topLinkClass}>
        {menu.label}
        <ChevronDown size={14} className="opacity-70 transition-transform group-hover/menu:rotate-180 group-focus-within/menu:rotate-180" />
      </button>
      {/* Panel spans the header width (positioned against the header, not this item). */}
      <div className="invisible absolute inset-x-0 top-full z-50 opacity-0 transition-opacity group-hover/menu:visible group-hover/menu:opacity-100 group-focus-within/menu:visible group-focus-within/menu:opacity-100">
        <div className="max-h-[calc(100vh-5rem)] overflow-y-auto border-t border-white/10 bg-blue-950 shadow-2xl">
          <div className="container mx-auto grid gap-8 px-4 py-8 lg:grid-cols-[12rem_1fr]">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-blue-200">{menu.label}</p>
              {menu.top ? (
                <NavHref link={menu.top} className="mt-3 inline-flex items-center gap-2 text-lg font-medium text-white underline-offset-4 hover:underline">
                  {menu.top.label}
                  {menu.top.external ? <ArrowUpRight size={16} /> : <ArrowRight size={16} />}
                </NavHref>
              ) : null}
            </div>
            <div className={`grid gap-x-8 gap-y-6 ${groupColumns(menu.groups.length)}`}>
              {menu.groups.map((g, gi) => (
                <div key={gi}>
                  {g.heading ? (
                    g.link ? (
                      <NavHref link={g.link} className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-white underline-offset-4 hover:underline">
                        {g.heading}
                        <ArrowRight size={14} className="opacity-70" />
                      </NavHref>
                    ) : (
                      <p className="mb-3 text-sm font-semibold text-white">{g.heading}</p>
                    )
                  ) : null}
                  <ul className={menu.groups.length === 1 && g.links.length > 3 ? 'grid gap-x-8 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-0.5'}>
                    {g.links.map((l, li) => (
                      <li key={li}>
                        <NavHref link={l} className="-mx-2 flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-white/75 hover:bg-white/10 hover:text-white">
                          {l.label}
                          {l.external ? <ArrowUpRight size={12} className="opacity-60" /> : null}
                        </NavHref>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileMenu({ menu }: { menu: MegaMenu }) {
  // A menu with one untitled group lists its links directly (no extra "Links" fold-out).
  const flat = menu.groups.length === 1 && !menu.groups[0].heading;
  if (!menu.groups.length) {
    return menu.top ? (
      <NavHref link={{ ...menu.top, label: menu.label }} className="block rounded-full px-4 py-3 text-sm font-medium text-white/85 hover:bg-white/10">
        {menu.label}
      </NavHref>
    ) : null;
  }
  return (
    <details className="group/m">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-full px-4 py-3 text-sm font-medium text-white/85 hover:bg-white/10 [&::-webkit-details-marker]:hidden">
        {menu.label}
        <ChevronDown size={16} className="transition-transform group-open/m:rotate-180" />
      </summary>
      <div className="pb-2 pl-4">
        {menu.top ? (
          <NavHref link={menu.top} className="block px-4 py-2 text-sm font-medium text-blue-200">
            {menu.top.label}
          </NavHref>
        ) : null}
        {flat ? (
          <ul className="pb-2 pl-4">
            {menu.groups[0].links.map((l, li) => (
              <li key={li}>
                <NavHref link={l} className="block px-4 py-1.5 text-sm text-white/65 hover:text-white">
                  {l.label}
                </NavHref>
              </li>
            ))}
          </ul>
        ) : menu.groups.map((g, gi) => (
          <details key={gi} className="group/g">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2 text-sm text-white/80 [&::-webkit-details-marker]:hidden">
              {g.heading || 'Links'}
              <ChevronDown size={14} className="opacity-70 transition-transform group-open/g:rotate-180" />
            </summary>
            <ul className="pb-2 pl-4">
              {g.link ? (
                <li>
                  <NavHref link={g.link} className="block px-4 py-1.5 text-sm font-medium text-blue-200">
                    All {g.heading}
                  </NavHref>
                </li>
              ) : null}
              {g.links.map((l, li) => (
                <li key={li}>
                  <NavHref link={l} className="block px-4 py-1.5 text-sm text-white/65 hover:text-white">
                    {l.label}
                  </NavHref>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </details>
  );
}

// Fallback: the content-tree nav (used only when the menus cannot be loaded).
function TreeItem({ node }: { node: NavNode }) {
  return (
    <Link href={node.href} className={topLinkClass}>
      {node.label}
    </Link>
  );
}

const MainNav = async ({ locale }: { locale?: string }) => {
  const menus = await getMegaMenus(locale);
  const tree = menus.length ? null : await getNavTree(locale);
  const login = siteConfig.accountLink;

  return (
    <header className="sticky top-0 z-50 bg-blue-900 shadow-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="navbar-brand flex items-center" data-cms-field="brand_logo">
          <Link href="/" title="Go to home page" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={siteConfig.logoSrc} alt={siteConfig.logoAlt} className="h-7 w-auto sm:h-8" />
          </Link>
        </div>

        <nav aria-label="Main" className="hidden items-center gap-1 text-sm font-medium text-white/85 lg:flex">
          {menus.length
            ? menus.map((m) => <DesktopMenu key={m.label} menu={m} />)
            : tree?.items.map((n) => <TreeItem key={n.href} node={n} />)}
        </nav>

        <div className="flex items-center gap-2">
          <a href={login.href} className="hidden px-3 py-2 text-sm font-medium text-white/80 hover:text-white xl:inline-flex">
            {login.label}
          </a>
          <Link
            href={siteConfig.secondaryCta.href}
            className="hidden items-center rounded-full border border-white/40 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 md:inline-flex"
          >
            {siteConfig.secondaryCta.label}
          </Link>
          <Link
            href={siteConfig.primaryCta.href}
            className="hidden items-center rounded-full border border-blue-950 bg-blue-200 px-4 py-2 text-sm font-medium text-blue-950 transition-colors hover:bg-blue-100 sm:inline-flex"
          >
            {siteConfig.primaryCta.label}
          </Link>
          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none p-2 text-white [&::-webkit-details-marker]:hidden">
              <Menu size={22} />
              <span className="sr-only">Open menu</span>
            </summary>
            <div className="absolute right-0 mt-3 max-h-[80vh] w-80 overflow-y-auto rounded-2xl bg-blue-950 p-2 shadow-xl ring-1 ring-white/10">
              {menus.length
                ? menus.map((m) => <MobileMenu key={m.label} menu={m} />)
                : tree?.items.map((n) => (
                    <Link key={n.href} href={n.href} className="block rounded-full px-4 py-3 text-sm font-medium text-white/85 hover:bg-white/10">
                      {n.label}
                    </Link>
                  ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-white/10 p-2 pt-4">
                <Link href={siteConfig.primaryCta.href} className="rounded-full bg-blue-200 px-4 py-2.5 text-center text-sm font-medium text-blue-950">
                  {siteConfig.primaryCta.label}
                </Link>
                <Link href={siteConfig.secondaryCta.href} className="rounded-full border border-white/40 px-4 py-2.5 text-center text-sm font-medium text-white">
                  {siteConfig.secondaryCta.label}
                </Link>
                <a href={login.href} className="px-4 py-2 text-center text-sm text-white/75">
                  {login.label}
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
