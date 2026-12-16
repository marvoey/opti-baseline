import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import { H2_CLASS, KHO_BACKGROUND_ENUM, bgClass, hasRichText, isDark } from './khoShared';

export const KhoIntroBlockContentType = contentType({
  key: 'KhoIntroBlock',
  baseType: '_component',
  displayName: '[KHO] Intro Text',
  description: 'Centred text band with an optional eyebrow, an h2 heading and optional body text on a chosen background.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Eyebrow: { type: 'string', displayName: 'Eyebrow', description: 'Small line above the heading.', isLocalized: true, sortOrder: 10 },
    Heading: { type: 'string', displayName: 'Heading', description: 'Section heading, rendered as h2.', isLocalized: true, sortOrder: 20 },
    Body: { type: 'richText', displayName: 'Body', description: 'Optional formatted body text under the heading.', isLocalized: true, sortOrder: 30 },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour behind the text. Default: White.', sortOrder: 40, enum: KHO_BACKGROUND_ENUM },
  },
});

type Props = { content: ContentProps<typeof KhoIntroBlockContentType> };

export default function KhoIntroBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const dark = isDark(content.Background);

  return (
    <section {...pa(block)} className={`w-full px-6 py-16 md:py-20 ${bgClass(content.Background)}`}>
      <div className="mx-auto max-w-3xl text-center">
        {content.Eyebrow ? (
          <p
            {...pa('Eyebrow')}
            className={`mb-4 text-xs font-semibold uppercase tracking-[0.25em] ${dark ? 'text-white/70' : 'text-khov-graphite'}`}
          >
            {content.Eyebrow}
          </p>
        ) : null}
        {content.Heading ? (
          <h2 {...pa('Heading')} className={`${H2_CLASS} ${dark ? 'text-white' : 'text-blue-950'}`}>
            {content.Heading}
          </h2>
        ) : null}
        {hasRichText(content.Body) ? (
          <div
            {...pa('Body')}
            className={`prose prose-lg mx-auto mt-6 max-w-none leading-relaxed ${dark ? 'prose-invert' : 'text-khov-graphite'}`}
          >
            <RichTextRenderer content={content.Body?.json} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
