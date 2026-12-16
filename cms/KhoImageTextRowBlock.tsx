import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import {
  BTN_ON_DARK,
  BTN_PRIMARY,
  H2_CLASS,
  KHO_BACKGROUND_ENUM,
  bgClass,
  hasRichText,
  imageSrc,
  isDark,
  linkHref,
} from './khoShared';

export const KhoImageTextRowBlockContentType = contentType({
  key: 'KhoImageTextRowBlock',
  baseType: '_component',
  displayName: '[KHO] Image and Text Row',
  description: 'Two-column row with a photo and an h2 heading, body text and optional button, with the photo on the left or right.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    // Added in batch 2 (additive PATCH on the live type).
    Eyebrow: { type: 'string', displayName: 'Eyebrow', description: 'Optional small label above the heading.', isLocalized: true, sortOrder: 5 },
    Heading: { type: 'string', displayName: 'Heading', description: 'Row heading, rendered as h2.', isLocalized: true, sortOrder: 10 },
    Body: { type: 'richText', displayName: 'Body', description: 'Formatted body text.', isLocalized: true, sortOrder: 20 },
    Cta: { type: 'link', displayName: 'Button', description: 'Optional button under the text.', isLocalized: true, sortOrder: 30 },
    Image: { type: 'contentReference', displayName: 'Image', description: 'The row photo.', allowedTypes: ['_image'], sortOrder: 40 },
    ImageAlt: { type: 'string', displayName: 'Image alt text', description: 'Alternative text for the photo.', isLocalized: true, sortOrder: 50 },
    ImagePosition: {
      type: 'string',
      displayName: 'Image position',
      description: 'Which side the photo sits on. Default: left.',
      sortOrder: 60,
      enum: [
        { value: 'left', displayName: 'Image on the left' },
        { value: 'right', displayName: 'Image on the right' },
      ],
    },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour behind the row. Default: White.', sortOrder: 70, enum: KHO_BACKGROUND_ENUM },
  },
});

type Props = { content: ContentProps<typeof KhoImageTextRowBlockContentType> };

export default function KhoImageTextRowBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const dark = isDark(content.Background);
  const img = imageSrc(content.Image);
  const right = content.ImagePosition === 'right';
  const ctaHref = linkHref(content.Cta);

  return (
    <section {...pa(block)} className={`w-full px-6 py-12 md:py-16 ${bgClass(content.Background)}`}>
      <div className="container mx-auto grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className={right ? 'md:order-2' : undefined}>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              {...pa('Image')}
              src={img}
              alt={content.ImageAlt ?? ''}
              className="aspect-[4/3] h-auto w-full object-cover"
            />
          ) : null}
        </div>
        <div className={right ? 'md:order-1' : undefined}>
          {content.Eyebrow ? (
            <p
              {...pa('Eyebrow')}
              className={`mb-3 text-xs font-semibold uppercase tracking-[0.25em] ${dark ? 'text-white/70' : 'text-khov-graphite'}`}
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
              className={`prose mt-5 max-w-none leading-relaxed ${dark ? 'prose-invert' : 'text-khov-graphite'}`}
            >
              <RichTextRenderer content={content.Body?.json} />
            </div>
          ) : null}
          {ctaHref && content.Cta?.text ? (
            <a
              {...pa('Cta')}
              href={ctaHref}
              target={content.Cta.target ?? undefined}
              title={content.Cta.title ?? undefined}
              className={`mt-8 ${dark ? BTN_ON_DARK : BTN_PRIMARY}`}
            >
              {content.Cta.text}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}
