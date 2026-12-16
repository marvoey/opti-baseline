import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import NerTabs from '../app/_components/NerTabs';
import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, HEADING, SECTION_SPACING, TONES, assetUrl, buttonClass, readLink, toneField, toneOf } from './nerShared';

/**
 * [NER] Tabbed Showcase — "Clarity for the modern tech stack": a heading over a set of
 * tabs (APM, Digital Experience, AI Monitoring, ...). Each tab shows a few short tags,
 * a description, a button and an optional screenshot.
 *
 * Each tab is its own small content item ([NER] Showcase Tab, below). Every panel is
 * rendered on the server; the small client component app/_components/NerTabs.tsx only
 * switches which one is visible, so all text is in the page HTML.
 *
 * Section only: the CMS rejects a list property (`Tabs`) on an elementEnabled type.
 */

// ── The tab (one item of the list) ───────────────────────────────────────────

export const NerShowcaseTabContentType = contentType({
  key: 'NerShowcaseTab',
  baseType: '_component',
  displayName: '[NER] Showcase Tab',
  description: 'One tab in a [NER] Tabbed Showcase: tab name, tags, text, button and an optional picture.',
  properties: {
    Label: {
      type: 'string',
      displayName: 'Tab name',
      description: 'Short name on the tab itself, e.g. "APM".',
      isLocalized: true,
      sortOrder: 10,
    },
    Tags: {
      type: 'array',
      displayName: 'Tags',
      description: 'Two or three short outcomes shown as small labels, e.g. "Reduce MTTR".',
      isLocalized: true,
      sortOrder: 20,
      items: { type: 'string' },
    },
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Bold first words of the description, e.g. "Business-aligned."',
      isLocalized: true,
      sortOrder: 30,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'One or two sentences about this capability.',
      isLocalized: true,
      sortOrder: 40,
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Optional button, e.g. "Explore APM". The link text is the label.',
      isLocalized: true,
      sortOrder: 50,
    },
    Image: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Picture',
      description: 'Optional screenshot shown under the text.',
      sortOrder: 60,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Picture description',
      description: 'What the picture shows, read aloud by screen readers.',
      isLocalized: true,
      sortOrder: 70,
    },
  },
});

type TabProps = { content: ContentProps<typeof NerShowcaseTabContentType> };

/** The panel of one tab. The tab name itself is drawn by the showcase. */
export function NerShowcaseTab({ content }: TabProps) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const image = assetUrl(content.Image);
  const button = readLink(content.Button);
  const tags = (content.Tags ?? []).filter((t): t is string => typeof t === 'string' && t.trim() !== '');

  return (
    <article
      {...pa(block)}
      className={
        'rounded-2xl border border-blue-950/10 bg-white p-6 text-blue-950 sm:p-10 ' +
        'group-data-[tone=white]/tabs:bg-blue-50 ' +
        'group-data-[tone=dark]/tabs:border-white/10 group-data-[tone=dark]/tabs:bg-white/5 group-data-[tone=dark]/tabs:text-white'
      }
    >
      {content.Label ? (
        <h3 {...pa('Label')} className="text-2xl sm:text-3xl">
          {content.Label}
        </h3>
      ) : null}
      {tags.length ? (
        <ul {...pa('Tags')} className="mt-5 flex flex-wrap gap-2">
          {tags.map((tag, i) => (
            <li
              key={i}
              className={
                'rounded-full border px-3 py-1 font-mono text-xs uppercase tracking-[0.1em] ' +
                'border-blue-800/40 text-blue-800 group-data-[tone=dark]/tabs:border-blue-200/50 group-data-[tone=dark]/tabs:text-blue-200'
              }
            >
              {tag}
            </li>
          ))}
        </ul>
      ) : null}
      {content.Title || content.Text ? (
        <p className="mt-6 max-w-2xl text-lg leading-relaxed">
          {content.Title ? (
            <strong {...pa('Title')} className="font-semibold">
              {content.Title}{' '}
            </strong>
          ) : null}
          {content.Text ? (
            <span {...pa('Text')} className="text-blue-950/75 group-data-[tone=dark]/tabs:text-white/75">
              {content.Text}
            </span>
          ) : null}
        </p>
      ) : null}
      {button ? (
        <div className="mt-8">
          <a
            {...pa('Button')}
            href={button.href}
            target={button.target}
            rel={button.rel}
            title={button.title}
            className={
              'inline-flex min-h-12 items-center justify-center rounded-full border px-6 text-base font-medium ' +
              'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ' +
              'border-blue-950 bg-blue-200 text-blue-950 hover:bg-blue-100 ' +
              'group-data-[tone=dark]/tabs:border-blue-200'
            }
          >
            {button.text}
          </a>
        </div>
      ) : null}
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...pa('Image')}
          src={image}
          alt={content.ImageAlt ?? ''}
          loading="lazy"
          className="mt-8 h-auto w-full rounded-xl"
        />
      ) : null}
    </article>
  );
}

// ── The showcase (the block an editor places on a page) ──────────────────────

export const NerTabbedShowcaseContentType = contentType({
  key: 'NerTabbedShowcase',
  baseType: '_component',
  displayName: '[NER] Tabbed Showcase',
  description: 'A heading over a set of tabs; each tab has tags, a description, a button and an optional picture.',
  // Section only: the CMS rejects the `Tabs` list on an elementEnabled type.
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
      description: 'Heading above the tabs.',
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
    Tabs: {
      type: 'array',
      displayName: 'Tabs',
      description: 'The tabs, in order. Add a new [NER] Showcase Tab or reuse an existing one.',
      isLocalized: true,
      sortOrder: 40,
      items: {
        type: 'content',
        allowedTypes: [NerShowcaseTabContentType],
        restrictedTypes: [],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NerTabbedShowcaseContentType> };

export default function NerTabbedShowcase({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'tint');
  const t = TONES[tone];
  const headerButton = readLink(content.HeaderButton);
  const items = content.Tabs ?? [];
  const tabs = items.map((item, i) => ({
    label: (item as { Label?: string | null }).Label || `Tab ${i + 1}`,
    panel: <OptimizelyComponent content={item} />,
  }));

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        <div className="mb-10 flex flex-col gap-6 lg:mb-14 lg:flex-row lg:items-end lg:justify-between">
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

        <div {...pa('Tabs')} data-tone={tone} className="group/tabs">
          <NerTabs tabs={tabs} dark={tone === 'dark'} label={content.Heading ?? undefined} />
        </div>
      </div>
    </section>
  );
}
