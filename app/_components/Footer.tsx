import { Phone } from 'lucide-react';
import { siteConfig } from '@/lib/siteConfig';

const Footer = () => (
  <footer className="bg-blue-900 text-white" data-cms-group="Footer">
    {/* Call-to-action bar */}
    <div className="border-b border-white/10 py-6">
      <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-white/80 text-sm">
          Call Cinch Home Services for your warranty quote:{' '}
          <a href={`tel:${siteConfig.phone.replace(/\D/g, '')}`} className="text-white font-semibold hover:text-blue-300 transition-colors">
            <Phone size={14} className="inline mr-1 -mt-0.5" />
            {siteConfig.phone}
          </a>
        </p>
        <a
          href={siteConfig.primaryCta.href}
          className="inline-flex items-center px-6 py-2.5 bg-blue-800 hover:bg-blue-700 text-white font-semibold rounded-full transition-colors text-sm"
        >
          {siteConfig.primaryCta.label}
        </a>
      </div>
    </div>

    {/* Link columns */}
    <div className="container mx-auto px-4 pt-12 pb-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
      {siteConfig.footerColumns.map((col) => (
        <div key={col.heading}>
          <h4 className="text-white font-semibold text-sm uppercase tracking-widest mb-5">
            {col.heading}
          </h4>
          <ul className="space-y-3 text-white/60 text-sm">
            {col.links.map((link) => (
              <li key={link.label}>
                <a href={link.href} className="hover:text-white transition-colors">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>

    {/* Legal bar */}
    <div className="container mx-auto px-4 py-6 border-t border-white/10 flex flex-wrap justify-between items-center gap-4 text-white/40 text-xs">
      <p>{siteConfig.footerLegal}</p>
      <div className="flex gap-6">
        {siteConfig.footerLegalLinks.map((link) => (
          <a key={link.label} href={link.href} className="hover:text-white transition-colors">
            {link.label}
          </a>
        ))}
      </div>
    </div>
  </footer>
);

export default Footer;
