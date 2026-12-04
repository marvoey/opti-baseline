import Link from 'next/link';
import { siteConfig, telHref } from '@/lib/siteConfig';

/**
 * Seneca Niagara footer, after senecaniagaracasino.com: a band of the iron texture, then a
 * black footer with the social icons and the property address (directions, phone) on the left,
 * the logo row of the Seneca branded house on the right (the current site in colour), a row of
 * utility links in Roboto Slab, and the copyright with the responsible-gaming line.
 * Everything comes from siteConfig (property, sisterSites, footerLinks).
 *
 * Social icons are drawn inline: lucide-react 1.x no longer ships brand icons.
 */
const socialClass = 'text-white transition-colors hover:text-[#757577]';

function FacebookIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
    </svg>
  );
}

const linkProps = (external?: boolean) =>
  external ? { target: '_blank', rel: 'noopener noreferrer' } : {};

const Footer = () => {
  const { property } = siteConfig;
  return (
    <>
      <div
        aria-hidden="true"
        className="h-40 bg-cover bg-top md:h-[250px]"
        style={{ backgroundImage: `url('${siteConfig.footerBand}')` }}
      />
      <footer className="bg-ink text-white" data-cms-group="Footer">
        <div className="container mx-auto px-4 pt-10 pb-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-4">
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <Link href="/" title="Go to home page">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={siteConfig.logoLightSrc} alt={siteConfig.logoAlt} className="h-20 w-auto" />
              </Link>
              <ul className="mt-6 flex items-center gap-6">
                <li>
                  <a href={property.facebook} {...linkProps(true)} aria-label="Seneca Niagara on Facebook" className={socialClass}>
                    <FacebookIcon />
                  </a>
                </li>
                <li>
                  <a href={property.instagram} {...linkProps(true)} aria-label="Seneca Casinos on Instagram" className={socialClass}>
                    <InstagramIcon />
                  </a>
                </li>
                <li>
                  <a href={property.x} {...linkProps(true)} aria-label="Seneca Casinos on X" className={socialClass}>
                    <XIcon />
                  </a>
                </li>
              </ul>
              <address className="mt-6 font-serif text-sm not-italic leading-relaxed text-white/85">
                <span className="block font-bold text-white">{property.name}</span>
                {property.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
              <a
                href={property.directionsHref}
                {...linkProps(true)}
                className="mt-3 font-serif text-sm text-white underline-offset-4 hover:underline"
              >
                Get Directions
              </a>
              <a
                href={telHref(property.phone)}
                className="mt-2 font-display text-lg font-bold tracking-wide text-white hover:text-blue-400"
              >
                {property.phone}
              </a>
            </div>

            <div className="lg:col-span-3">
              <ul className="grid grid-cols-2 items-center gap-6 border-b border-[#333] pb-8 sm:grid-cols-3 lg:grid-cols-6">
                {siteConfig.sisterSites.map((site) => {
                  const external = /^https?:/.test(site.href);
                  const logo = 'current' in site && site.current && 'logoColor' in site ? site.logoColor : site.logo;
                  return (
                    <li key={site.name} className="flex justify-center">
                      <a
                        href={site.href}
                        {...linkProps(external)}
                        title={site.name}
                        className={`block rounded-lg p-2 transition-opacity ${
                          'current' in site && site.current ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={logo} alt={site.name} className="h-14 w-auto max-w-[130px] object-contain" />
                      </a>
                    </li>
                  );
                })}
              </ul>

              {siteConfig.footerLinks.length > 0 ? (
                <nav aria-label={siteConfig.footerLinksLabel} className="pt-7 pb-6">
                  <ul className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-center font-serif text-sm">
                    {siteConfig.footerLinks.map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          {...linkProps('external' in link && link.external)}
                          className="text-white transition-colors hover:text-blue-400"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center gap-2 border-t border-[#333] py-6 text-center font-serif text-xs text-white/70">
            <p>{siteConfig.footerLegal}</p>
            <p>{siteConfig.footerResponsible}</p>
            {siteConfig.footerLegalLinks.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-x-6">
                {siteConfig.footerLegalLinks.map((link) => (
                  <Link key={link.label} href={link.href} className="transition-colors hover:text-white">
                    {link.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </footer>
    </>
  );
};

export default Footer;
