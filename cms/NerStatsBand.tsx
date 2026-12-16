import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, HEADING, SECTION_SPACING, TONES, toneField, toneOf } from './nerShared';

/**
 * [NER] Stats Band — a row of big numbers with a short label under each ("200M+ Errors groups
 * detected daily!"). Each number is its own small content item ([NER] Stat, below).
 * Two to four sit side by side on a laptop; phones show two per row.
 *
 * Section only: the CMS rejects a list property (`Stats`) on an elementEnabled type.
 */

export const NerStatContentType = contentType({
  key: 'NerStat',
  baseType: '_component',
  displayName: '[NER] Stat',
  description: 'One number in a [NER] Stats Band: the number, a label and an optional source.',
  properties: {
    Value: {
      type: 'string',
      displayName: 'Number',
      description: 'The big number, as it should read, e.g. "200M+" or "99.6%".',
      isLocalized: true,
      sortOrder: 10,
    },
    Label: {
      type: 'string',
      displayName: 'Label',
      description: 'What the number means, e.g. "Errors groups detected daily".',
      isLocalized: true,
      sortOrder: 20,
    },
    Source: {
      type: 'string',
      displayName: 'Source',
      description: 'Optional small print, e.g. a customer name or footnote.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

type StatProps = { content: ContentProps<typeof NerStatContentType> };

export function NerStat({ content }: StatProps) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  return (
    <div {...pa(block)} className="text-center">
      {content.Value ? (
        <p {...pa('Value')} className="font-display text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
          {content.Value}
        </p>
      ) : null}
      {content.Label ? (
        <p {...pa('Label')} className="mt-3 text-base leading-snug opacity-80 sm:text-lg">
          {content.Label}
        </p>
      ) : null}
      {content.Source ? (
        <p {...pa('Source')} className="mt-2 text-sm opacity-60">
          {content.Source}
        </p>
      ) : null}
    </div>
  );
}

export const NerStatsBandContentType = contentType({
  key: 'NerStatsBand',
  baseType: '_component',
  displayName: '[NER] Stats Band',
  description: 'A row of big numbers, each with a short label, and an optional heading.',
  // Section only: the CMS rejects the `Stats` list on an elementEnabled type.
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
      description: 'Optional heading above the numbers.',
      isLocalized: true,
      sortOrder: 20,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'Optional sentence under the heading.',
      isLocalized: true,
      sortOrder: 30,
    },
    Stats: {
      type: 'array',
      displayName: 'Numbers',
      description: 'The numbers, in order. Two to four work best.',
      isLocalized: true,
      sortOrder: 40,
      items: {
        type: 'content',
        allowedTypes: [NerStatContentType],
        restrictedTypes: [],
      },
    },
  },
});

const COLS: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 lg:grid-cols-3',
};

type Props = { content: ContentProps<typeof NerStatsBandContentType> };

export default function NerStatsBand({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = toneOf(content.Background, 'tint');
  const t = TONES[tone];
  const stats = content.Stats ?? [];
  const cols = COLS[stats.length] ?? 'grid-cols-2 lg:grid-cols-4';

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        {content.Eyebrow || content.Heading || content.Intro ? (
          <div className="mx-auto mb-10 max-w-3xl text-center lg:mb-14">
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
            {content.Intro ? (
              <p {...pa('Intro')} className={`mt-4 text-lg leading-relaxed ${t.muted}`}>
                {content.Intro}
              </p>
            ) : null}
          </div>
        ) : null}
        <ul {...pa('Stats')} className={`grid gap-x-6 gap-y-10 ${cols}`}>
          {stats.map((item, i) => (
            <li key={i}>
              <OptimizelyComponent content={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
