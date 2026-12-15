import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';

import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, HEADING, RICH_TEXT, SECTION_SPACING, TONES, toneField, toneOf } from './nerShared';

/**
 * [NER] FAQ Accordion — a heading over a list of questions that open to show the answer.
 *
 * Each question has two parts (question + formatted answer), so each one is its own small
 * content item: [NER] FAQ Question, defined below. The accordion's `Questions` field is a
 * list that only accepts that type. Opening and closing uses the browser's built-in
 * <details> element: no JavaScript, keyboard and screen-reader friendly, and the answers
 * stay in the page for search engines.
 *
 * Section only: the CMS rejects a list property (`Questions`) on a type that is also
 * `elementEnabled`. So this block is a full-width band of its own in Visual Builder
 * (add it as a section); it cannot be dropped into a column of another section. On a
 * Page (v1), where blocks go in the Content area, this makes no difference.
 */

// ── One question (one item of the list) ──────────────────────────────────────

export const NerFaqItemContentType = contentType({
  key: 'NerFaqItem',
  baseType: '_component',
  displayName: '[NER] FAQ Question',
  description: 'One question and its answer in a [NER] FAQ Accordion.',
  properties: {
    Question: {
      type: 'string',
      displayName: 'Question',
      description: 'The question, shown in the closed list.',
      isLocalized: true,
      sortOrder: 10,
    },
    Answer: {
      type: 'richText',
      displayName: 'Answer',
      description: 'The answer, shown when the question is opened. Lists and links are fine.',
      isLocalized: true,
      sortOrder: 20,
    },
  },
});

type ItemProps = { content: ContentProps<typeof NerFaqItemContentType> };

export function NerFaqItem({ content }: ItemProps) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  return (
    <details
      {...pa(block)}
      className="group/faq border-b border-blue-950/15 group-data-[tone=dark]/faq-list:border-white/15"
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 sm:py-6 [&::-webkit-details-marker]:hidden">
        <h3 {...pa('Question')} className="text-lg sm:text-xl">
          {content.Question}
        </h3>
        {/* Plus sign that turns into a minus when open (drawn with CSS, decorative). */}
        <span
          aria-hidden="true"
          className={
            'relative mt-1.5 size-4 shrink-0 ' +
            'before:absolute before:left-0 before:top-1/2 before:h-0.5 before:w-4 before:-translate-y-1/2 before:bg-current ' +
            'after:absolute after:left-1/2 after:top-0 after:h-4 after:w-0.5 after:-translate-x-1/2 after:bg-current ' +
            'after:transition-transform group-open/faq:after:scale-y-0'
          }
        />
      </summary>
      {content.Answer?.json ? (
        <div
          {...pa('Answer')}
          className={
            `pb-6 pr-10 text-base sm:text-lg ${RICH_TEXT} ` +
            'text-blue-950/80 marker:text-blue-800 ' +
            'group-data-[tone=dark]/faq-list:text-white/80 group-data-[tone=dark]/faq-list:marker:text-blue-200 ' +
            'group-data-[tone=brand]/faq-list:marker:text-blue-950'
          }
        >
          <RichTextRenderer content={content.Answer?.json} />
        </div>
      ) : null}
    </details>
  );
}

// ── The accordion (the block an editor places on a page) ─────────────────────

export const NerFaqAccordionContentType = contentType({
  key: 'NerFaqAccordion',
  baseType: '_component',
  displayName: '[NER] FAQ Accordion',
  description: 'A heading over a list of questions that open to show their answers.',
  // Section only: the CMS rejects the `Questions` list on an elementEnabled type.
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
      description: 'Heading above the questions, e.g. "Frequently asked questions".',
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
    Questions: {
      type: 'array',
      displayName: 'Questions',
      description: 'The questions, in order. Add a new [NER] FAQ Question or reuse an existing one.',
      isLocalized: true,
      sortOrder: 40,
      items: {
        type: 'content',
        allowedTypes: [NerFaqItemContentType],
        restrictedTypes: [],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NerFaqAccordionContentType> };

export default function NerFaqAccordion({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'tint');
  const t = TONES[tone];
  const questions = content.Questions ?? [];
  // FAQs read best at a medium width, so that is the default when Width is left empty.
  const width = widthClass(content.BlockWidth || 'medium');

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${width}`}>
        {content.Eyebrow ? (
          <p {...pa('Eyebrow')} className={`${EYEBROW} ${t.eyebrow} mb-4 text-center`}>
            {content.Eyebrow}
          </p>
        ) : null}
        {content.Heading ? (
          <h2 {...pa('Heading')} className={`text-center ${HEADING}`}>
            {content.Heading}
          </h2>
        ) : null}
        {content.Intro ? (
          <p {...pa('Intro')} className={`mx-auto mt-4 max-w-2xl text-center text-lg leading-relaxed ${t.muted}`}>
            {content.Intro}
          </p>
        ) : null}

        <div
          {...pa('Questions')}
          data-tone={tone}
          className="group/faq-list mt-10 border-t border-blue-950/15 data-[tone=dark]:border-white/15 lg:mt-12"
        >
          {questions.map((item, i) => (
            <OptimizelyComponent key={i} content={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
