import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import SgeSignupFormClient from '../app/_components/SgeSignupFormClient';
import { sgeBackground, sgeTone } from './sgeUi';
import { mediaOf, resolveImage } from './sgeMedia';
import SgeImage from '../app/_components/SgeImage';

/**
 * [SGE] Sign-up Form: "Stay in the loop" email sign-up with a heading, text and an
 * optional picture. Built to be created ONCE as a shared block and referenced from
 * every page, so there is a single copy to edit. Section block.
 *
 * The form itself is a small client component (app/_components/SgeSignupFormClient.tsx),
 * because showing the thank-you message needs a script. It does not send the address
 * anywhere yet: see the comment in that file to connect a real service.
 *
 * The picture is a CMS media item (built-in ImageMedia); the old image URL field is kept,
 * deprecated, as the fallback.
 */
export const SgeSignupFormContentType = contentType({
  key: 'SgeSignupForm',
  baseType: '_component',
  displayName: '[SGE] Sign-up Form',
  description: 'Email sign-up with a heading, text, button, thank-you message and optional picture.',
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'The form title, for example Stay in the loop!',
      isLocalized: true,
      sortOrder: 10,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'A short line explaining what people get by signing up.',
      isLocalized: true,
      sortOrder: 20,
    },
    EmailLabel: {
      type: 'string',
      displayName: 'Email field label',
      description: 'The label above the email box, for example Email.',
      isLocalized: true,
      sortOrder: 30,
    },
    ButtonLabel: {
      type: 'string',
      displayName: 'Button label',
      description: 'Text on the send button.',
      isLocalized: true,
      sortOrder: 40,
    },
    SuccessMessage: {
      type: 'string',
      displayName: 'Thank-you message',
      description: 'Shown in place of the form after someone signs up.',
      isLocalized: true,
      sortOrder: 50,
    },
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Image',
      description: 'Optional photo beside the form, picked from the media library.',
      sortOrder: 60,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image description',
      description: 'Short description of the picture, read aloud for people who cannot see it.',
      isLocalized: true,
      sortOrder: 65,
    },
    ...sgeBackground(70),
    ImageUrl: {
      type: 'url',
      displayName: 'Image URL (deprecated)',
      description: 'Deprecated: use the Image field. Still shown when that field is empty.',
      sortOrder: 960,
    },
  },
});

type Props = { content: ContentProps<typeof SgeSignupFormContentType> };

const LABEL_CLASS = 'mb-2 block text-sm font-medium';
const INPUT_CLASS =
  'w-full rounded-full border-2 border-charcoal/20 bg-white px-5 py-3 text-base text-charcoal placeholder:text-charcoal/50 focus:border-blue-800 focus:outline-none';

export default function SgeSignupForm({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = sgeTone(content.Background, 'white');
  const image = resolveImage(content.ImageMedia, content.ImageUrl);
  const imageField = mediaOf(content.ImageMedia) ? 'ImageMedia' : 'ImageUrl';

  return (
    <section {...pa(block)} className={`w-full px-4 py-12 md:px-6 md:py-16 ${tone.section}`}>
      <div className={`mx-auto grid max-w-6xl items-center gap-8 md:gap-12 ${image ? 'md:grid-cols-2' : ''}`}>
        <div className={`min-w-0 ${image ? '' : 'mx-auto w-full max-w-xl text-center'}`}>
          {content.Heading ? (
            <h2 {...pa('Heading')} className="text-4xl md:text-5xl">
              {content.Heading}
            </h2>
          ) : null}
          {content.Text ? (
            <p {...pa('Text')} className="mt-3 text-lg">
              {content.Text}
            </p>
          ) : null}
          <div {...pa('ButtonLabel')} className="mt-6 text-left">
            <SgeSignupFormClient
              label={content.EmailLabel ?? ''}
              ariaLabel={content.EmailLabel ?? content.Heading ?? ''}
              buttonLabel={content.ButtonLabel ?? ''}
              successMessage={content.SuccessMessage ?? ''}
              labelClassName={LABEL_CLASS}
              inputClassName={INPUT_CLASS}
              buttonClassName={`${tone.button} w-full sm:w-auto`}
              successClassName={`rounded-2xl p-5 text-lg font-medium ${tone.accent}`}
            />
          </div>
        </div>
        {image ? (
          <SgeImage
            image={image}
            alt={content.ImageAlt ?? ''}
            sizes="(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw"
            attrs={pa(imageField)}
            className="h-auto w-full rounded-2xl object-cover"
          />
        ) : null}
      </div>
    </section>
  );
}
