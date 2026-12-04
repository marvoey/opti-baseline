import { Phone, ArrowUpRight } from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import { siteConfig, telHref } from '@/lib/siteConfig';

/**
 * Utility bar above the header, after the Niagara site's utility navigation: a light
 * warm-grey strip with the property phone number on the left and Social Club Login and
 * iPlaySeneca.com (both external, kept by SGC) plus the language switcher on the right.
 */
const TopNav = () => (
  <div className="hidden bg-mist py-2 md:block" data-cms-group="Navigation">
    <div className="container mx-auto flex items-center justify-between px-4 text-sm font-semibold text-navy">
      <a
        href={telHref(siteConfig.property.phone)}
        className="flex items-center gap-2 transition-colors hover:text-blue-800"
      >
        <Phone size={14} className="text-blue-800" aria-hidden="true" />
        <span>{siteConfig.property.phone}</span>
      </a>
      <div className="flex items-center gap-6">
        {siteConfig.topNavLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target={link.external ? '_blank' : undefined}
            rel={link.external ? 'noopener noreferrer' : undefined}
            className="flex items-center gap-1 text-[#2175b0] transition-colors hover:text-navy"
          >
            {link.label}
            {link.external ? <ArrowUpRight size={14} aria-hidden="true" /> : null}
          </a>
        ))}
        <LanguageSwitcher />
      </div>
    </div>
  </div>
);

export default TopNav;
