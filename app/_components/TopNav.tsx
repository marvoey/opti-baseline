import LanguageSwitcher from './LanguageSwitcher';
import { siteConfig } from '@/lib/siteConfig';

/** Slim navy utility bar above the main header (desktop only). */
const TopNav = () => (
  <div className="bg-blue-950 py-2 hidden md:block" data-cms-group="Navigation">
    <div className="container mx-auto px-4 flex justify-between items-center text-xs text-white/70 font-medium tracking-wide">
      <p className="text-white/60">{siteConfig.topNavMessage}</p>
      <div className="flex gap-6 items-center">
        {siteConfig.topNavLinks.map((link) => (
          <a key={link.label} href={link.href} className="hover:text-white transition-colors">
            {link.label}
          </a>
        ))}
        <LanguageSwitcher />
      </div>
    </div>
  </div>
);

export default TopNav;
