import LanguageSwitcher from './LanguageSwitcher';
import { siteConfig } from '@/lib/siteConfig';

const TopNav = () => (
  <div className="bg-blue-900 py-2 hidden md:block" data-cms-group="Navigation">
    <div className="container mx-auto px-4 flex justify-end items-center text-sm text-white/80 font-medium gap-6">
      {siteConfig.topNavLinks.map((link) => (
        <a key={link.label} href={link.href} className="hover:text-white transition-colors">
          {link.label}
        </a>
      ))}
      <LanguageSwitcher />
    </div>
  </div>
);

export default TopNav;
