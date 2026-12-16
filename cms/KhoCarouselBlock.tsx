import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import KhoCarouselClient, { type KhoCarouselItem } from '../app/_components/KhoCarouselClient';
import { BTN_ON_DARK, BTN_PRIMARY, H2_CLASS, KHO_BACKGROUND_ENUM, bgClass, hasRichText, imageSrc, isDark, linkHref } from './khoShared';

export const KhoCarouselSlideContentType = contentType({
  key: 'KhoCarouselSlide',
  baseType: '_component',
  displayName: '[KHO] Carousel Slide',
  description: 'One slide of a carousel: title, photo, body text and an optional button.',
  mayContainTypes: [],
  properties: {
    Title: { type: 'string', displayName: 'Title', description: 'Slide title. For Looks it is the look name (Loft, Farmhouse...).', isLocalized: true, sortOrder: 10 },
    Image: { type: 'contentReference', displayName: 'Image', description: 'Slide photo.', allowedTypes: ['_image'], sortOrder: 20 },
    ImageAlt: { type: 'string', displayName: 'Image alt text', description: 'Alternative text for the photo. Falls back to the title.', isLocalized: true, sortOrder: 30 },
    Body: { type: 'richText', displayName: 'Body', description: 'Slide text. In the accordion variant it is revealed by Show more.', isLocalized: true, sortOrder: 40 },
    Cta: { type: 'link', displayName: 'Button', description: 'Optional button shown with the body text.', isLocalized: true, sortOrder: 50 },
  },
});

export const KhoCarouselBlockContentType = contentType({
  key: 'KhoCarouselBlock',
  baseType: '_component',
  displayName: '[KHO] Carousel',
  description: 'Slide carousel with previous and next buttons, a status line and a progress bar, as a Looks carousel or an expandable accordion carousel.',
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Variant: {
      type: 'string',
      displayName: 'Variant',
      description: 'Looks shows photo, logotype and text. Accordion shows tall image cards with an expandable body. Default: Looks.',
      sortOrder: 10,
      enum: [
        { value: 'looks', displayName: 'Looks' },
        { value: 'accordion', displayName: 'Accordion' },
      ],
    },
    Heading: { type: 'string', displayName: 'Heading', description: 'Optional heading above the slides, rendered as h2.', isLocalized: true, sortOrder: 20 },
    Intro: { type: 'string', displayName: 'Intro', description: 'Optional paragraph under the heading.', isLocalized: true, sortOrder: 30 },
    Slides: {
      type: 'array',
      displayName: 'Slides',
      description: 'The slides, edited in place.',
      sortOrder: 40,
      items: { type: 'component', contentType: KhoCarouselSlideContentType },
    },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour behind the carousel. Default: Mist.', sortOrder: 50, enum: KHO_BACKGROUND_ENUM },
  },
});

type Props = { content: ContentProps<typeof KhoCarouselBlockContentType> };

export default function KhoCarouselBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const dark = isDark(content.Background, 'mist');
  const variant = content.Variant === 'accordion' ? 'accordion' : 'looks';

  const items: KhoCarouselItem[] = (content.Slides ?? []).map((s, i) => {
    const src = imageSrc(s.Image);
    const ctaHref = linkHref(s.Cta);
    const body = hasRichText(s.Body) ? <RichTextRenderer content={s.Body?.json} /> : null;
    const cta =
      ctaHref && s.Cta?.text ? (
        <a
          href={ctaHref}
          target={s.Cta.target ?? undefined}
          title={s.Cta.title ?? undefined}
          className={`mt-5 ${dark ? BTN_ON_DARK : BTN_PRIMARY}`}
        >
          {s.Cta.text}
        </a>
      ) : null;
    const media = src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={s.ImageAlt || s.Title || ''}
        className={`w-full object-cover ${variant === 'looks' ? 'aspect-[4/3]' : 'aspect-[4/5]'}`}
      />
    ) : (
      <div className={`w-full bg-blue-200 ${variant === 'looks' ? 'aspect-[4/3]' : 'aspect-[4/5]'}`} />
    );

    if (variant === 'looks') {
      return {
        id: String(i),
        media,
        content: (
          <div className="p-6">
            {s.Title ? (
              <p className="flex items-baseline gap-3 text-blue-950" aria-label={`Looks: ${s.Title}`}>
                <span className="font-display text-3xl italic">looks.</span>
                <span className="text-khov-stone" aria-hidden="true">|</span>
                <span className="text-sm font-semibold uppercase tracking-[0.25em]">{s.Title}</span>
              </p>
            ) : null}
            {body ? <div className="prose prose-sm mt-4 max-w-none text-khov-graphite">{body}</div> : null}
            {cta}
          </div>
        ),
      };
    }
    return {
      id: String(i),
      media,
      title: s.Title,
      body:
        body || cta ? (
          <div className={dark ? 'text-white/90' : 'text-khov-graphite'}>
            {body ? <div className={`prose prose-sm max-w-none ${dark ? 'prose-invert' : ''}`}>{body}</div> : null}
            {cta}
          </div>
        ) : null,
    };
  });

  return (
    <section {...pa(block)} className={`w-full px-6 py-16 md:py-20 ${bgClass(content.Background, 'mist')}`}>
      <div className="container mx-auto">
        {content.Heading || content.Intro ? (
          <div className={`mb-10 max-w-3xl ${dark ? '' : 'mx-auto text-center'}`}>
            {content.Heading ? (
              <h2 {...pa('Heading')} className={`${H2_CLASS} ${dark ? 'text-white' : 'text-blue-950'}`}>
                {content.Heading}
              </h2>
            ) : null}
            {content.Intro ? (
              <p {...pa('Intro')} className={`mt-4 text-lg leading-relaxed ${dark ? 'text-white/80' : 'text-khov-graphite'}`}>
                {content.Intro}
              </p>
            ) : null}
          </div>
        ) : null}
        <div {...pa('Slides')}>
          <KhoCarouselClient variant={variant} items={items} dark={dark} />
        </div>
      </div>
    </section>
  );
}
