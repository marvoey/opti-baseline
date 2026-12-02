import { Phone } from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import { siteConfig, telHref } from '@/lib/siteConfig';

/**
 * Slim charcoal utility bar above the header: the phone number of each casino
 * (tap to call) on the left, language switcher on the right. Seneca's own site
 * has no bar here; this keeps the demo's language switcher and puts the three
 * numbers within reach.
 */
const TopNav = () => (
  <div className="bg-charcoal py-2 hidden md:block" data-cms-group="Navigation">
    <div className="container mx-auto px-4 flex justify-between items-center text-sm text-white/80 font-medium">
      <div className="flex items-center gap-6">
        <Phone size={14} className="opacity-70" aria-hidden="true" />
        {siteConfig.locations.map((loc) => (
          <a
            key={loc.name}
            href={telHref(loc.phone)}
            className="flex gap-2 hover:text-white transition-colors"
          >
            <span className="text-white/60">{loc.name}</span>
            <span>{loc.phone}</span>
          </a>
        ))}
        {siteConfig.topNavLinks.map((link) => (
          <a key={link.label} href={link.href} className="hover:text-white transition-colors">
            {link.label}
          </a>
        ))}
      </div>
      <div className="flex gap-4 items-center">
        <LanguageSwitcher />
      </div>
    </div>
  </div>
);

export default TopNav;
