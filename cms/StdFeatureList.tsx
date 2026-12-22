import { contentType, displayTemplate, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { blockWidth } from './blockWidth';
import { SectionHeader, SectionShell, linkTarget } from './stdParts';
import {
  accentText,
  alignOf,
  alignSetting,
  backgroundOf,
  backgroundSetting,
  columnsClass,
  columnsOf,
  columnsSetting,
  isDark,
  linkHref,
  mutedText,
  type StdSettings,
} from './stdShared';

/**
 * StdFeatureList: a heading and a grid of short highlights, each with a small image or icon, a title, a text and
 * an optional link.
 *
 * Built from what 8 of the 12 demos on this base each made for themselves ("feature grid", "icon feature row",
 * "benefit columns"). Unlike a card grid there is no card: the items sit directly on the section. Fields are only
 * ever added, never renamed or removed. See cms/stdShared.ts for the rules every Std block follows.
 */

/** One highlight. Only exists inside a StdFeatureList, so it has no composition behaviour of its own. */
export const StdFeatureItemContentType = contentType({
  key: 'StdFeatureItem',
  baseType: '_component',
  displayName: '[STD] Feature',
  description: 'One highlight of a feature list: small image or icon, title, short text and an optional link.',
  mayContainTypes: [],
  properties: {
    Image: {
      type: 'contentReference',
      displayName: 'Icon or image',
      description: 'A small icon or illustration. It is shown at icon size.',
      allowedTypes: ['_image'],
      sortOrder: 10,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image alt text',
      description: 'Alternative text for the image. Leave empty if the image is decorative.',
      isLocalized: true,
      sortOrder: 20,
    },
    Title: {
      type: 'string',
      displayName: 'Title',
      isLocalized: true,
      sortOrder: 30,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'One or two sentences.',
      isLocalized: true,
      sortOrder: 40,
    },
    Link: {
      type: 'link',
      displayName: 'Link',
      description: 'Optional "learn more" link, shown under the text. It needs link text to show.',
      isLocalized: true,
      sortOrder: 50,
    },
  },
});

export const StdFeatureListContentType = contentType({
  key: 'StdFeatureList',
  baseType: '_component',
  displayName: '[STD] Feature list',
  description: 'A section heading and a grid of short highlights with icon, title and text.',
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
    Items: {
      type: 'array',
      displayName: 'Features',
      items: { type: 'component', contentType: StdFeatureItemContentType },
      sortOrder: 40,
    },
  },
});

/** Style choices editors see in Visual Builder. Setting names are shared across the Std library: keep them. */
export const StdFeatureListStyles = displayTemplate({
  key: 'StdFeatureListStyles',
  displayName: '[STD] Feature list style',
  contentType: 'StdFeatureList',
  isDefault: true,
  settings: {
    ...backgroundSetting(10),
    ...columnsSetting(20),
    ...alignSetting(30),
  },
});

type Props = {
  content: ContentProps<typeof StdFeatureListContentType>;
  displaySettings?: StdSettings;
};

type Feature = NonNullable<Props['content']['Items']>[number];

function FeatureView({ feature, onDark, centered }: { feature: Feature; onDark: boolean; centered: boolean }) {
  const { pa, src } = getPreviewUtils(feature);
  const image = src(feature.Image) ?? null;
  const href = linkHref(feature.Link);
  const linkText = feature.Link?.text || '';
  const { target, rel } = linkTarget(feature.Link);

  return (
    <li className={`flex flex-col ${centered ? 'items-center text-center' : 'items-start'}`}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img {...pa('Image')} src={image} alt={feature.ImageAlt ?? ''} className="h-12 w-12 object-contain" />
      ) : null}
      {feature.Title ? (
        <h3 {...pa('Title')} className={`text-lg font-semibold leading-snug ${image ? 'mt-4' : ''}`}>
          {feature.Title}
        </h3>
      ) : null}
      {feature.Text ? (
        <p {...pa('Text')} className={`mt-2 text-sm leading-relaxed ${mutedText(onDark)}`}>
          {feature.Text}
        </p>
      ) : null}
      {href && linkText ? (
        <a
          {...pa('Link')}
          href={href}
          target={target}
          rel={rel}
          className={`mt-3 text-sm font-semibold ${accentText(onDark)} underline-offset-4 hover:underline`}
        >
          {linkText}
        </a>
      ) : null}
    </li>
  );
}

export default function StdFeatureList({ content, displaySettings }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const background = backgroundOf(displaySettings);
  const onDark = isDark(background);
  const centered = alignOf(displaySettings) === 'center';
  const columns = columnsOf(displaySettings);
  const items = content.Items ?? [];

  return (
    <SectionShell edit={pa(block)} background={background} width={content.BlockWidth}>
      <SectionHeader
        pa={pa}
        eyebrow={content.Eyebrow}
        heading={content.Heading}
        intro={content.Intro}
        onDark={onDark}
        centered={centered}
      />
      {items.length ? (
        <ul {...pa('Items')} className={`grid gap-x-8 gap-y-10 ${columnsClass(columns)}`}>
          {items.map((feature, i) => (
            <FeatureView key={i} feature={feature} onDark={onDark} centered={centered} />
          ))}
        </ul>
      ) : null}
    </SectionShell>
  );
}
