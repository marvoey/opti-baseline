import { siteConfig, type SocialLink } from '@/lib/siteConfig';

/** Stroke icons for the social row (lucide-react no longer ships brand icons). */
function SocialIcon({ icon }: { icon: SocialLink['icon'] }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (icon) {
    case 'facebook':
      return (
        <svg {...common}>
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg {...common}>
          <rect x="2" y="2" width="20" height="20" rx="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <path d="M17.5 6.5h.01" />
        </svg>
      );
    case 'youtube':
      return (
        <svg {...common}>
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
          <path d="M9.75 15.02l5.75-3.27-5.75-3.27v6.54z" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M10.2 20.5l1.6-7" />
          <path d="M10.4 15.2c-1.6-.6-2.2-2-2-3.6.3-2.4 2.3-4 4.6-3.8 2.4.2 3.9 2 3.6 4.4-.3 2.2-1.7 3.8-3.3 3.6-1-.1-1.5-.9-1.3-1.8l.6-2.6" />
        </svg>
      );
  }
}

/**
 * Footer in the khov.com style: a "Legal Disclaimers" band, then a light brand
 * (Mist) footer with the navy wordmark, link columns, social icons and the
 * copyright / legal row. Content comes from lib/siteConfig.
 */
const Footer = () => (
  <>
    <section className="bg-white border-t border-black/10" data-cms-group="Footer">
      <div className="container mx-auto px-4 py-10">
        <h2 className="text-xl text-khov-ink mb-3">{siteConfig.footerDisclaimerHeading}</h2>
        <p className="text-xs leading-relaxed text-khov-graphite max-w-5xl">{siteConfig.footerDisclaimer}</p>
      </div>
    </section>
    <footer className="bg-blue-100 text-blue-950 pt-16 pb-8" data-cms-group="Footer">
      <div className="container mx-auto px-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={siteConfig.logoSrc} alt={siteConfig.logoAlt} className="h-12 w-auto mb-6" />
          <p className="text-khov-graphite text-sm leading-relaxed">{siteConfig.footerTagline}</p>
        </div>
        {siteConfig.footerColumns.map((col) => (
          <div key={col.heading}>
            <h4 className="text-blue-950 uppercase tracking-[0.14em] text-xs font-bold mb-5">
              {col.heading}
            </h4>
            <ul className="space-y-3 text-sm">
              {col.links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-blue-950/80 hover:text-blue-950 hover:underline underline-offset-4 transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container mx-auto px-4 mb-8">
        <ul className="flex gap-3">
          {siteConfig.socialLinks.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                title={s.label}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/60 text-blue-950 hover:bg-white transition-colors"
              >
                <SocialIcon icon={s.icon} />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="container mx-auto px-4 pt-8 border-t border-blue-950/15 text-khov-graphite text-xs flex flex-wrap justify-between gap-4">
        <p>{siteConfig.footerLegal}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {siteConfig.footerLegalLinks.map((link) => (
            <a key={link.label} href={link.href} className="hover:text-blue-950 transition-colors">
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  </>
);

export default Footer;
