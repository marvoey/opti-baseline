import Link from 'next/link';
import { siteConfig } from '@/lib/siteConfig';
import SocialIcon from './SocialIcon';

/**
 * ULI global footer: a charcoal band with the mission panel (square mark,
 * mission statement, Join ULI) beside five link columns, then a base bar with
 * the word mark, copyright, social icons, postal address and customer service.
 */
const Footer = () => (
  <footer className="mt-12 bg-blue-950 text-uli-grey" data-cms-group="Footer">
    <section className="mx-auto flex max-w-[1920px] flex-col gap-10 px-6 pt-0 lg:flex-row lg:gap-12">
      {/* Mission panel */}
      <div className="flex flex-col items-start bg-blue-900 px-8 pb-10 pt-12 lg:-ml-6 lg:w-1/3 lg:max-w-md lg:shrink-0">
        <Link href="/" aria-label="Urban Land Institute home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={siteConfig.markSrc} alt="ULI Logo" className="h-16 w-auto" />
        </Link>
        <p className="mt-8 text-sm font-medium uppercase tracking-wider text-blue-500">
          {siteConfig.footerMissionLabel}
        </p>
        <p className="mt-3 text-2xl font-extralight leading-snug text-white">{siteConfig.footerTagline}</p>
        <a
          href={siteConfig.primaryCta.href}
          target="_blank"
          rel="noopener noreferrer"
          className="uli-btn mt-8 bg-blue-800 text-white hover:bg-blue-700"
        >
          {siteConfig.primaryCta.label}
        </a>
      </div>

      {/* Link columns */}
      <nav
        aria-label="Footer"
        className="grid flex-1 grid-cols-1 gap-x-8 gap-y-10 pb-4 pt-0 sm:grid-cols-2 lg:grid-cols-3 lg:pt-12 xl:grid-cols-5"
      >
        {siteConfig.footerColumns.map((col) => (
          <div key={col.heading}>
            <h3 className="mb-4 font-sans text-base font-medium text-white">
              {col.href ? (
                <a href={col.href} className="hover:text-blue-500">
                  {col.heading}
                </a>
              ) : (
                col.heading
              )}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {col.links.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="text-uli-grey transition-colors hover:text-blue-500">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </section>

    {/* Base bar */}
    <div className="mt-10 border-t border-blue-900">
      <div className="mx-auto grid max-w-[1920px] gap-8 px-6 py-8 text-sm md:grid-cols-2 xl:grid-cols-[1.4fr_auto_1fr_1fr] xl:items-center">
        <div className="flex flex-wrap items-center gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={siteConfig.wordmarkSrc} alt="ULI Logo" className="h-10 w-auto" />
          <p className="text-xs text-uli-grey">
            {siteConfig.footerLegal}{' '}
            {siteConfig.footerLegalLinks.map((link) => (
              <a key={link.label} href={link.href} className="underline underline-offset-2 hover:text-blue-500">
                {link.label}
              </a>
            ))}
          </p>
        </div>

        <div className="flex items-center gap-4 text-white">
          {siteConfig.social.map((s) => (
            <a
              key={s.network}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-blue-500"
            >
              <span className="sr-only">{s.label}</span>
              <SocialIcon network={s.network} />
            </a>
          ))}
        </div>

        <div>
          <h2 className="mb-1 font-sans text-sm font-medium text-white">{siteConfig.name}</h2>
          <address className="not-italic leading-relaxed">
            {siteConfig.footerAddress.map((line, i) => (
              <span key={line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </address>
        </div>

        <div>
          <h2 className="mb-1 font-sans text-sm font-medium text-white">Customer Service</h2>
          <p>
            Phone:{' '}
            <a href={siteConfig.customerService.phoneHref} className="hover:text-blue-500">
              {siteConfig.customerService.phoneLabel}
            </a>
          </p>
          <p>
            Email:{' '}
            <a href={`mailto:${siteConfig.customerService.email}`} className="hover:text-blue-500">
              {siteConfig.customerService.email}
            </a>
          </p>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
