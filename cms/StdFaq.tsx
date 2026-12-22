import { contentType, displayTemplate, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText } from '@optimizely/cms-sdk/react/richText';
import { blockWidth } from './blockWidth';
import { SectionHeader, SectionShell } from './stdParts';
import {
  alignOf,
  alignSetting,
  backgroundOf,
  backgroundSetting,
  isDark,
  type StdSettings,
} from './stdShared';

/**
 * StdFaq: a heading and a list of questions that open to show the answer.
 *
 * Built from what 7 of the 12 demos on this base each made for themselves ("FAQ accordion", "disclosure"). It is
 * built on the browser's own <details> element: no script, keyboard accessible, and every answer is in the page
 * for search engines. Fields are only ever added, never renamed or removed. See cms/stdShared.ts for the rules
 * every Std block follows.
 */

/** One question and answer. Only exists inside a StdFaq, so it has no composition behaviour of its own. */
export const StdFaqItemContentType = contentType({
  key: 'StdFaqItem',
  baseType: '_component',
  displayName: '[STD] Question',
  description: 'One question and its answer.',
  mayContainTypes: [],
  properties: {
    Question: {
      type: 'string',
      displayName: 'Question',
      isLocalized: true,
      sortOrder: 10,
    },
    Answer: {
      type: 'richText',
      displayName: 'Answer',
      description: 'Formatted text. Shown when the question is opened.',
      isLocalized: true,
      sortOrder: 20,
    },
  },
});

export const StdFaqContentType = contentType({
  key: 'StdFaq',
  baseType: '_component',
  displayName: '[STD] FAQ',
  description: 'A section heading and a list of questions that open to show the answer.',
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
      displayName: 'Questions',
      items: { type: 'component', contentType: StdFaqItemContentType },
      sortOrder: 40,
    },
  },
});

/** Style choices editors see in Visual Builder. Setting names are shared across the Std library: keep them. */
export const StdFaqStyles = displayTemplate({
  key: 'StdFaqStyles',
  displayName: '[STD] FAQ style',
  contentType: 'StdFaq',
  isDefault: true,
  settings: {
    ...backgroundSetting(10),
    ...alignSetting(20),
  },
});

type Props = {
  content: ContentProps<typeof StdFaqContentType>;
  displaySettings?: StdSettings;
};

type Question = NonNullable<Props['content']['Items']>[number];

function QuestionView({ item, onDark }: { item: Question; onDark: boolean }) {
  const { pa } = getPreviewUtils(item);
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
        <span {...pa('Question')}>{item.Question}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 8l5 5 5-5" />
        </svg>
      </summary>
      <div {...pa('Answer')} className={`prose max-w-none pb-6 ${onDark ? 'prose-invert' : ''}`}>
        <RichText content={item.Answer?.json} />
      </div>
    </details>
  );
}

export default function StdFaq({ content, displaySettings }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const background = backgroundOf(displaySettings);
  const onDark = isDark(background);
  const centered = alignOf(displaySettings) === 'center';
  // A question without text has nothing to open: leave it out rather than show an empty row.
  const items = (content.Items ?? []).filter((item) => item.Question);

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
        <div {...pa('Items')} className="divide-y divide-current/15 border-y border-current/15">
          {items.map((item, i) => (
            <QuestionView key={i} item={item} onDark={onDark} />
          ))}
        </div>
      ) : null}
    </SectionShell>
  );
}
