import { contentType, displayTemplate, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { blockWidth } from './blockWidth';
import { SectionHeader, SectionShell, linkTarget } from './stdParts';
import {
  alignOf,
  alignSetting,
  backgroundOf,
  backgroundSetting,
  isDark,
  linkHref,
  type StdSettings,
} from './stdShared';

/**
 * StdLogoStrip: a row of logos (customers, partners, press, certifications) with an optional heading.
 *
 * Almost every demo has one, and each made its own. Same fields in every demo; the look comes from the
 * StdLogoStripStyles display template (background, alignment). Pick a light background for dark logos and a dark
 * one for white logos: the block does not recolour images. Fields are only ever added, never renamed or removed.
 * See cms/stdShared.ts for the rules every Std block follows.
 */

/** One logo. Only exists inside a StdLogoStrip, so it has no composition behaviour of its own. */
export const StdLogoItemContentType = contentType({
  key: 'StdLogoItem',
  baseType: '_component',
  displayName: '[STD] Logo',
  description: 'One logo of a logo strip: an image, its name and an optional link.',
  mayContainTypes: [],
  properties: {
    Image: {
      type: 'contentReference',
      displayName: 'Logo image',
      description: 'The logo. A wide image with a transparent background works best (SVG or PNG).',
      allowedTypes: ['_image'],
      sortOrder: 10,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image alt text',
      description: 'The name of the company, for screen readers.',
      isLocalized: true,
      sortOrder: 20,
    },
    Link: {
      type: 'link',
      displayName: 'Link',
      description: 'Optional. Makes the logo a link, for example to a case study. The link text is not shown.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

export const StdLogoStripContentType = contentType({
  key: 'StdLogoStrip',
  baseType: '_component',
  displayName: '[STD] Logo strip',
  description: 'A row of logos with an optional heading and a link next to it.',
  // Has an array property: the CMS only accepts this as a section.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    ...blockWidth(),
    Eyebrow: {
      type: 'string',
      displayName: 'Eyebrow',
      description: 'Short label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Optional, such as "Trusted by". Leave empty for a bare row of logos.',
      isLocalized: true,
      sortOrder: 20,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'One or two sentences under the heading.',
      isLocalized: true,
      sortOrder: 30,
    },
    HeaderLink: {
      type: 'link',
      displayName: 'Header link',
      description: 'A link next to the heading, such as "View all customers". Needs link text and an address.',
      isLocalized: true,
      sortOrder: 35,
    },
    Logos: {
      type: 'array',
      displayName: 'Logos',
      items: { type: 'component', contentType: StdLogoItemContentType },
      sortOrder: 40,
    },
  },
});

/** Style choices editors see in Visual Builder. Setting names are shared across the Std library: keep them. */
export const StdLogoStripStyles = displayTemplate({
  key: 'StdLogoStripStyles',
  displayName: '[STD] Logo strip style',
  contentType: 'StdLogoStrip',
  isDefault: true,
  settings: {
    ...backgroundSetting(10),
    // A row of logos reads best centred.
    ...alignSetting(20, 'center'),
  },
});

type Props = {
  content: ContentProps<typeof StdLogoStripContentType>;
  displaySettings?: StdSettings;
};

type Logo = NonNullable<Props['content']['Logos']>[number];

function LogoView({ logo }: { logo: Logo }) {
  const { pa, src } = getPreviewUtils(logo);
  const image = src(logo.Image) ?? null;
  // A logo without an image has nothing to show: the name alone is not a logo.
  if (!image) return null;
  const href = linkHref(logo.Link);
  const { target, rel } = linkTarget(logo.Link);
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img {...pa('Image')} src={image} alt={logo.ImageAlt ?? ''} className="std-logo h-8 w-auto max-w-[10rem] object-contain" />;
  return (
    <li className="flex items-center">
      {href ? (
        <a {...pa('Link')} href={href} target={target} rel={rel} className="inline-flex items-center opacity-90 transition-opacity hover:opacity-100">
          {img}
        </a>
      ) : (
        img
      )}
    </li>
  );
}

export default function StdLogoStrip({ content, displaySettings }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const background = backgroundOf(displaySettings);
  const onDark = isDark(background);
  const centered = alignOf(displaySettings, 'center') === 'center';
  const logos = content.Logos ?? [];

  return (
    <SectionShell edit={pa(block)} background={background} width={content.BlockWidth}>
      <SectionHeader
        pa={pa}
        eyebrow={content.Eyebrow}
        heading={content.Heading}
        intro={content.Intro}
        link={content.HeaderLink}
        onDark={onDark}
        centered={centered}
      />
      {logos.length ? (
        <ul {...pa('Logos')} className={`std-logos flex flex-wrap items-center gap-x-12 gap-y-8 ${centered ? 'justify-center' : ''}`}>
          {logos.map((logo, i) => (
            <LogoView key={i} logo={logo} />
          ))}
        </ul>
      ) : null}
    </SectionShell>
  );
}
