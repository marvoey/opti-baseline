import LanguageSwitcher from './LanguageSwitcher';
import type { Locale } from '@/lib/locales';
import { siteConfigFor } from '@/lib/siteConfig';

/** The thin bar above the header. Its link labels are in the page's language (site.config.ts). */
const TopNav = ({ locale }: { locale: Locale }) => {
  const config = siteConfigFor(locale.key);
  return (
    <div className="bg-blue-950 py-2 hidden md:block" data-cms-group="Navigation">
      <div className="container mx-auto px-4 flex justify-between items-center text-sm text-white/60 font-medium">
        <div className="flex gap-6">
          {config.topNavLinks.map((link) => (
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
};

export default TopNav;
