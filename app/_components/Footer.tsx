import Link from 'next/link';
import { siteConfig, telHref } from '@/lib/siteConfig';

/**
 * Seneca footer: charcoal background, white logo and tagline on top, then one
 * column per casino (badge, page links, phone, address, Facebook and Instagram),
 * a row of links to the other pages, and a copyright line. The locations and
 * links come from siteConfig (locations, footerLinks).
 *
 * Facebook and Instagram are drawn inline (outline style): lucide-react 1.x no
 * longer ships brand icons.
 */
const socialClass =
  'grid h-9 w-9 place-items-center rounded-full border border-white/40 text-white transition-colors hover:border-blue-800 hover:bg-blue-800';

function FacebookIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

const Footer = () => (
  <footer className="bg-charcoal text-white" data-cms-group="Footer">
    <div className="container mx-auto px-4 pt-14 pb-12">
      <div className="mb-12 flex flex-col items-center gap-4 text-center">
        <Link href="/" title="Go to home page">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={siteConfig.logoLightSrc} alt={siteConfig.logoAlt} className="h-24 w-auto" />
        </Link>
        <p className="font-display text-xl tracking-wide text-white/80">{siteConfig.footerTagline}</p>
      </div>

      <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
        {siteConfig.locations.map((loc) => (
          <div
            key={loc.name}
            className="flex flex-col items-center text-center md:items-start md:text-left"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={loc.badge}
              alt={`${loc.name} location`}
              width={160}
              height={84}
              className="mb-4 h-auto w-40 rounded-lg"
            />
            <h4 className="font-display text-2xl tracking-wide text-white">
              <Link href={loc.href} className="transition-colors hover:text-blue-300">
                {loc.name} Location
              </Link>
            </h4>
            <ul className="mt-4 space-y-2 text-sm">
              {loc.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-white/80 transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <a
              href={telHref(loc.phone)}
              className="mt-5 text-lg font-medium text-white transition-colors hover:text-blue-300"
            >
              {loc.phone}
            </a>
            <address className="mt-2 text-sm not-italic text-white/70">
              {loc.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <div className="mt-4 flex gap-3">
              <a
                href={loc.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${loc.name} on Facebook`}
                className={socialClass}
              >
                <FacebookIcon />
              </a>
              <a
                href={loc.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Seneca Gaming on Instagram"
                className={socialClass}
              >
                <InstagramIcon />
              </a>
            </div>
          </div>
        ))}
      </div>

      {siteConfig.footerLinks.length > 0 ? (
        <nav aria-label={siteConfig.footerLinksLabel} className="mt-12 border-t border-white/15 pt-8">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-center text-sm">
            {siteConfig.footerLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-white/80 transition-colors hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>

    <div className="border-t border-white/15">
      <div className="container mx-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 py-5 text-center text-xs text-white/60">
        <p>{siteConfig.footerLegal}</p>
        {siteConfig.footerLegalLinks.map((link) => (
          <Link key={link.label} href={link.href} className="transition-colors hover:text-white">
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  </footer>
);

export default Footer;
