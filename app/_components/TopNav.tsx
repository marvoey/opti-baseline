import Link from 'next/link';
import { ChevronDown, ArrowRight } from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import { siteConfig, type NavLink } from '@/lib/siteConfig';

/**
 * ULI global utility bar (desktop only): charcoal strip above the white menu
 * bar with the regional site switcher, member tools (hover cards), a "More"
 * menu, and Donate / Contact / Sign In / Join ULI on the right. Dropdowns are
 * CSS hover + keyboard focus, so this stays a Server Component.
 */
function ExtLink({ link, className, children }: { link: NavLink; className?: string; children?: React.ReactNode }) {
  const rel = link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  return (
    <a href={link.href} className={className} {...rel}>
      {children ?? link.label}
    </a>
  );
}

const menuPanel =
  'invisible absolute left-0 top-full z-[60] pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100';

const TopNav = () => (
  <nav
    aria-label="ULI Global"
    className="hidden bg-blue-950 text-[13px] font-normal text-uli-grey-light lg:block"
    data-cms-group="Navigation"
  >
    <div className="mx-auto flex h-11 max-w-[1920px] items-stretch justify-between px-6">
      <ul className="flex items-stretch">
        {/* Regional site switcher */}
        <li className="group relative flex items-center border-r border-white/10 pr-5">
          <Link href="/" className="flex items-center gap-2 hover:text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={siteConfig.markSrc} alt="" className="h-6 w-auto" />
            <span>{siteConfig.globalSitesLabel}</span>
            <ChevronDown size={14} className="opacity-70 transition-transform group-hover:rotate-180" />
            <span className="sr-only">ULI Sites</span>
          </Link>
          <div className={menuPanel}>
            <ul className="min-w-48 bg-blue-950 py-2 shadow-xl">
              {[...siteConfig.globalSites, ...(process.env.NODE_ENV === 'development' ? siteConfig.devChapterSites : [])].map((site) => (
                <li key={site.label}>
                  <ExtLink
                    link={site}
                    className="block px-5 py-2 text-uli-grey-light hover:bg-blue-900 hover:text-blue-500"
                  />
                </li>
              ))}
            </ul>
          </div>
        </li>

        {/* Member tools with hover cards */}
        {siteConfig.globalTools.map((tool) => (
          <li key={tool.label} className="group relative flex items-center px-5">
            <ExtLink link={tool} className="hover:text-white" />
            <div className={menuPanel}>
              <ExtLink
                link={tool}
                className="block w-72 bg-blue-950 p-5 text-uli-grey-light shadow-xl hover:text-white"
              >
                <p className="text-sm leading-snug">
                  <b className="font-medium text-white">{tool.lead}</b> {tool.blurb}
                </p>
                <p className="mt-3 flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-blue-500">
                  For Members <ArrowRight size={12} />
                </p>
              </ExtLink>
            </div>
          </li>
        ))}

        {/* More */}
        <li className="group relative flex items-center px-5">
          <span tabIndex={0} className="flex cursor-default items-center gap-1 hover:text-white">
            More <ChevronDown size={14} className="opacity-70 transition-transform group-hover:rotate-180" />
          </span>
          <div className={menuPanel}>
            <ul className="min-w-56 bg-blue-950 py-2 shadow-xl">
              {siteConfig.globalMore.map((link) => (
                <li key={link.label}>
                  <ExtLink
                    link={link}
                    className="block px-5 py-2 text-uli-grey-light hover:bg-blue-900 hover:text-blue-500"
                  />
                </li>
              ))}
            </ul>
          </div>
        </li>
      </ul>

      <div className="flex items-stretch">
        <ul className="flex items-center gap-6 pr-6">
          {siteConfig.topNavLinks.map((link) => (
            <li key={link.label}>
              <ExtLink link={link} className="hover:text-white" />
            </li>
          ))}
          <li>
            <button type="button" className="hover:text-white">
              {siteConfig.accountLabel}
            </button>
          </li>
          <li className="flex items-center">
            <LanguageSwitcher />
          </li>
        </ul>
        <ExtLink
          link={siteConfig.primaryCta}
          className="flex items-center bg-blue-800 px-6 font-medium text-white transition-colors hover:bg-blue-700"
        />
      </div>
    </div>
  </nav>
);

export default TopNav;
