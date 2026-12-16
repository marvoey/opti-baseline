import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, TONES, assetUrl, readLink, toneField, toneOf } from './nerShared';

/**
 * [NER] Logo Strip — "Trusted by the world's best": a short heading with an optional link
 * ("Customers") over a row of customer logos.
 *
 * Each logo is its own small content item ([NER] Logo, below) holding the picture, the
 * company name (used as the alt text) and an optional link to the customer story.
 *
 * Logos are shown in one colour so a mixed set looks tidy: white on the Dark background,
 * black on the light ones (a CSS filter, so any logo file works on any background).
 *
 * Section only: the CMS rejects a list property (`Logos`) on a type that is also
 * `elementEnabled`, so in Visual Builder this is a full-width band of its own.
 */

// ── The logo (one item of the list) ──────────────────────────────────────────

export const NerLogoContentType = contentType({
  key: 'NerLogo',
  baseType: '_component',
  displayName: '[NER] Logo',
  description: 'One logo in a [NER] Logo Strip: picture, company name and an optional link.',
  properties: {
    Image: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Logo',
      description: 'The logo file. SVG or PNG with a transparent background works best.',
      sortOrder: 10,
    },
    CompanyName: {
      type: 'string',
      displayName: 'Company name',
      description: 'Read aloud by screen readers and shown when the logo is missing.',
      isLocalized: true,
      sortOrder: 20,
    },
    Link: {
      type: 'link',
      displayName: 'Link',
      description: 'Optional, e.g. the customer story. Only the address is used.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

type LogoProps = { content: ContentProps<typeof NerLogoContentType> };

export function NerLogo({ content }: LogoProps) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const image = assetUrl(content.Image);
  const name = content.CompanyName ?? '';
  // The logo is the link's visible content, so the link text is optional: fall back to the name.
  const link = content.Link ? readLink({ ...content.Link, text: content.Link.text || name || 'Logo' }) : null;

  const logo = image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...pa('Image')}
      src={image}
      alt={name}
      loading="lazy"
      className={
        'h-8 w-auto max-w-[9rem] object-contain opacity-80 transition-opacity sm:h-10 ' +
        'brightness-0 group-data-[tone=dark]/logos:invert group-hover/logo:opacity-100'
      }
    />
  ) : (
    <span {...pa('CompanyName')} className="text-lg font-semibold opacity-80">
      {name}
    </span>
  );

  return (
    <div {...pa(block)} className="group/logo flex h-16 items-center justify-center">
      {link ? (
        <a
          href={link.href}
          target={link.target}
          rel={link.rel}
          title={link.title ?? name}
          className="inline-flex items-center rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          {logo}
        </a>
      ) : (
        logo
      )}
    </div>
  );
}

// ── The strip (the block an editor places on a page) ─────────────────────────

export const NerLogoStripContentType = contentType({
  key: 'NerLogoStrip',
  baseType: '_component',
  displayName: '[NER] Logo Strip',
  description: 'A short heading and optional link over a row of customer logos.',
  // Section only: the CMS rejects the `Logos` list on an elementEnabled type.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Short line above the logos, e.g. "Trusted by the world\'s best".',
      isLocalized: true,
      sortOrder: 10,
    },
    HeaderButton: {
      type: 'link',
      displayName: 'Heading link',
      description: 'Optional link next to the heading, e.g. "Customers". The link text is the label.',
      isLocalized: true,
      sortOrder: 20,
    },
    Logos: {
      type: 'array',
      displayName: 'Logos',
      description: 'The logos, in order. Six fit on one row on a laptop.',
      isLocalized: true,
      sortOrder: 30,
      items: {
        type: 'content',
        allowedTypes: [NerLogoContentType],
        restrictedTypes: [],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NerLogoStripContentType> };

export default function NerLogoStrip({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'dark');
  const t = TONES[tone];
  const link = readLink(content.HeaderButton);
  const logos = content.Logos ?? [];

  return (
    <section {...pa(block)} className={`w-full ${t.section} px-4 py-12 sm:px-6 lg:py-16`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        {content.Heading || link ? (
          <div className="mb-8 flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
            {content.Heading ? (
              <h2 {...pa('Heading')} className={`${EYEBROW} ${t.eyebrow}`}>
                {content.Heading}
              </h2>
            ) : (
              <span />
            )}
            {link ? (
              <a
                {...pa('HeaderButton')}
                href={link.href}
                target={link.target}
                rel={link.rel}
                title={link.title}
                className="text-sm font-medium underline underline-offset-4 hover:no-underline"
              >
                {link.text} <span aria-hidden="true">→</span>
              </a>
            ) : null}
          </div>
        ) : null}

        <ul
          {...pa('Logos')}
          data-tone={tone}
          className="group/logos grid grid-cols-2 items-center gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-6"
        >
          {logos.map((item, i) => (
            <li key={i}>
              <OptimizelyComponent content={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
