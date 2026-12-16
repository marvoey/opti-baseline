import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ctaHref } from './shared';
import { H2_CLASS, backgroundClass, imageSrc } from './logShared';
import LogTestimonialSlider, { type Slide } from '../app/_components/LogTestimonialSlider';

/** One testimonial slide. Embedded in a Testimonial Slider, never placed on a page on its own. */
export const LogTestimonialContentType = contentType({
  key: 'LogTestimonial',
  baseType: '_component',
  displayName: '[LOG] Testimonial',
  description: 'One testimonial slide: quote, name, optional company, job title, optional photo and a story link.',
  mayContainTypes: [],
  properties: {
    Quote: { type: 'string', displayName: 'Quote', description: 'The testimonial quote. A few sentences at most.', isLocalized: true, sortOrder: 10 },
    Name: { type: 'string', displayName: 'Name', description: 'Name of the person quoted.', isLocalized: true, sortOrder: 20 },
    Company: { type: 'string', displayName: 'Company', description: 'Optional company name.', isLocalized: true, sortOrder: 30 },
    JobTitle: { type: 'string', displayName: 'Job title', description: 'Job title of the person quoted.', isLocalized: true, sortOrder: 40 },
    Photo: {
      type: 'contentReference',
      displayName: 'Photo',
      description: 'Optional square photo, chosen from the asset library.',
      allowedTypes: ['_image'],
      sortOrder: 50,
    },
    PhotoAlt: { type: 'string', displayName: 'Photo description', description: 'Alt text for the photo.', isLocalized: true, sortOrder: 60 },
    Link: { type: 'link', displayName: 'Link', description: 'Optional text link, for example View Story.', isLocalized: true, sortOrder: 70 },
  },
});

export const LogTestimonialSliderBlockContentType = contentType({
  key: 'LogTestimonialSliderBlock',
  baseType: '_component',
  displayName: '[LOG] Testimonial Slider',
  description: 'Heading row above testimonials shown one at a time, with previous and next buttons and an N / total counter.',
  // An array of components cannot be an element, only a section.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: { type: 'string', displayName: 'Heading', description: 'Slider heading, shown as an H2.', isLocalized: true, sortOrder: 10 },
    Intro: { type: 'string', displayName: 'Intro', description: 'Optional line under the heading.', isLocalized: true, sortOrder: 20 },
    HeaderButton: {
      type: 'link',
      displayName: 'Header button',
      description: 'Optional button in the heading row, for example View Customer Stories.',
      isLocalized: true,
      sortOrder: 30,
    },
    Slides: {
      type: 'array',
      displayName: 'Testimonials',
      description: 'The testimonials in display order. The slider loops.',
      isLocalized: true,
      sortOrder: 40,
      items: { type: 'component', contentType: LogTestimonialContentType },
    },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Colour behind the block. Default: white.',
      sortOrder: 50,
      enum: [
        { value: 'white', displayName: 'White' },
        { value: 'grey', displayName: 'Grey' },
      ],
    },
  },
});

type Props = { content: ContentProps<typeof LogTestimonialSliderBlockContentType> };

export default function LogTestimonialSliderBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const buttonText = content.HeaderButton?.text;
  const hasButton = !!(buttonText || content.HeaderButton?.url?.default);
  const slides: Slide[] = (content.Slides ?? []).map((s) => ({
    quote: s.Quote ?? '',
    name: s.Name ?? '',
    company: s.Company ?? '',
    jobTitle: s.JobTitle ?? '',
    photo: imageSrc(s.Photo),
    photoAlt: s.PhotoAlt ?? '',
    linkText: s.Link?.text || (s.Link?.url?.default ? 'View Story' : ''),
    linkHref: s.Link?.url?.default ? ctaHref(s.Link) : '',
  }));

  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background)}`}>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            {content.Heading ? (
              <h2 {...pa('Heading')} className={H2_CLASS}>
                {content.Heading}
              </h2>
            ) : null}
            {content.Intro ? (
              <p {...pa('Intro')} className="mt-3 text-base leading-relaxed md:text-lg">
                {content.Intro}
              </p>
            ) : null}
          </div>
          {hasButton ? (
            <a {...pa('HeaderButton')} href={ctaHref(content.HeaderButton)} className="btn">
              {buttonText || 'Learn more'}
            </a>
          ) : null}
        </div>
        <div {...pa('Slides')} className="mt-10">
          <LogTestimonialSlider slides={slides} label={content.Heading || 'Testimonials'} />
        </div>
      </div>
    </section>
  );
}
