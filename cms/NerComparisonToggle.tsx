import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import NerToggle from '../app/_components/NerToggle';
import { blockWidth, widthClass } from './blockWidth';
import { NerFeatureCardContentType } from './NerFeatureCardGrid';
import { EYEBROW, HEADING, SECTION_SPACING, TONES, assetUrl, buttonClass, readLink, toneField, toneOf } from './nerShared';

/**
 * [NER] Comparison Toggle — "Observability built to understand AI": a heading, a two-way
 * switch ("With New Relic" / "Other Tools") that swaps a large picture, and a row of
 * feature cards underneath.
 *
 * The cards reuse [NER] Feature Card, so they look and edit exactly like the cards of a
 * Feature Card Grid. Both pictures are rendered on the server; the small client component
 * app/_components/NerToggle.tsx only switches which one is visible.
 *
 * Section only: the CMS rejects a list property (`Cards`) on an elementEnabled type.
 */
export const NerComparisonToggleContentType = contentType({
  key: 'NerComparisonToggle',
  baseType: '_component',
  displayName: '[NER] Comparison Toggle',
  description: 'Heading, a two-way switch that swaps a large picture, and a row of feature cards.',
  // Section only: the CMS rejects the `Cards` list on an elementEnabled type.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Eyebrow: {
      type: 'string',
      displayName: 'Label',
      description: 'Optional small all-caps label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Heading of the section.',
      isLocalized: true,
      sortOrder: 20,
    },
    HeaderButton: {
      type: 'link',
      displayName: 'Heading button',
      description: 'Optional button next to the heading, e.g. "View Platform".',
      isLocalized: true,
      sortOrder: 30,
    },
    Caption: {
      type: 'string',
      displayName: 'Caption',
      description: 'Short line beside the switch, e.g. "Visibility across AI and traditional apps".',
      isLocalized: true,
      sortOrder: 40,
    },
    FirstLabel: {
      type: 'string',
      displayName: 'First option',
      description: 'Name of the first option (shown first), e.g. "With New Relic".',
      isLocalized: true,
      sortOrder: 50,
    },
    FirstImage: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'First option picture',
      description: 'Picture shown for the first option.',
      sortOrder: 60,
    },
    FirstImageAlt: {
      type: 'string',
      displayName: 'First option picture description',
      description: 'What the first picture shows, read aloud by screen readers.',
      isLocalized: true,
      sortOrder: 70,
    },
    SecondLabel: {
      type: 'string',
      displayName: 'Second option',
      description: 'Name of the second option, e.g. "Other Tools". Leave empty to hide the switch.',
      isLocalized: true,
      sortOrder: 80,
    },
    SecondImage: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Second option picture',
      description: 'Picture shown for the second option.',
      sortOrder: 90,
    },
    SecondImageAlt: {
      type: 'string',
      displayName: 'Second option picture description',
      description: 'What the second picture shows, read aloud by screen readers.',
      isLocalized: true,
      sortOrder: 100,
    },
    Cards: {
      type: 'array',
      displayName: 'Cards',
      description: 'Feature cards under the picture (three fit on one row). Uses [NER] Feature Card.',
      isLocalized: true,
      sortOrder: 110,
      items: {
        type: 'content',
        allowedTypes: [NerFeatureCardContentType],
        restrictedTypes: [],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NerComparisonToggleContentType> };

export default function NerComparisonToggle({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'dark');
  const t = TONES[tone];
  const headerButton = readLink(content.HeaderButton);
  const cards = content.Cards ?? [];

  const views = [
    { label: content.FirstLabel, image: assetUrl(content.FirstImage), alt: content.FirstImageAlt, field: 'FirstImage' },
    { label: content.SecondLabel, image: assetUrl(content.SecondImage), alt: content.SecondImageAlt, field: 'SecondImage' },
  ]
    .filter((v) => v.label || v.image)
    .map((v, i) => ({
      label: v.label || `Option ${i + 1}`,
      view: v.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...pa(v.field)}
          src={v.image}
          alt={v.alt ?? ''}
          loading="lazy"
          className="h-auto w-full rounded-2xl border border-current/10"
        />
      ) : null,
    }));

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            {content.Eyebrow ? (
              <p {...pa('Eyebrow')} className={`${EYEBROW} ${t.eyebrow} mb-4`}>
                {content.Eyebrow}
              </p>
            ) : null}
            {content.Heading ? (
              <h2 {...pa('Heading')} className={HEADING}>
                {content.Heading}
              </h2>
            ) : null}
          </div>
          {headerButton ? (
            <a
              {...pa('HeaderButton')}
              href={headerButton.href}
              target={headerButton.target}
              rel={headerButton.rel}
              title={headerButton.title}
              className={`${buttonClass(tone, 'secondary')} shrink-0`}
            >
              {headerButton.text}
            </a>
          ) : null}
        </div>

        {views.length ? (
          <NerToggle
            options={views}
            dark={tone === 'dark'}
            caption={
              content.Caption ? (
                <span {...pa('Caption')} className={t.muted}>
                  {content.Caption}
                </span>
              ) : undefined
            }
          />
        ) : null}

        {cards.length ? (
          <ul
            {...pa('Cards')}
            data-tone={tone}
            data-pic="icon"
            className="group/cards mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3"
          >
            {cards.map((item, i) => (
              <li key={i} className="h-full">
                <OptimizelyComponent content={item} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
