/* eslint-disable @next/next/no-img-element */
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import LogConsultationForm from '../app/_components/LogConsultationForm';
import { H2_CLASS, backgroundClass, imageSrc, isDarkBackground } from './logShared';

export const LogConsultationFormBlockContentType = contentType({
  key: 'LogConsultationFormBlock',
  baseType: '_component',
  displayName: '[LOG] Consultation Form',
  description:
    'Dark band with an icon, heading, intro and a demo consultation form that shows a thank-you message on submit and sends nothing.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Icon: {
      type: 'contentReference',
      displayName: 'Icon',
      description: 'Small icon above the heading, chosen from the asset library.',
      allowedTypes: ['_image'],
      sortOrder: 10,
    },
    IconAlt: {
      type: 'string',
      displayName: 'Icon description',
      description: 'Alt text for the icon. Leave empty if the icon is purely decorative.',
      isLocalized: true,
      sortOrder: 20,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Band heading, shown as an H2.',
      isLocalized: true,
      sortOrder: 30,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'Sentence under the heading.',
      isLocalized: true,
      sortOrder: 40,
    },
    SubmitLabel: {
      type: 'string',
      displayName: 'Submit button label',
      description: 'Text on the submit button. Default: Submit.',
      isLocalized: true,
      sortOrder: 50,
    },
    ThankYouHeading: {
      type: 'string',
      displayName: 'Thank-you heading',
      description: 'Heading shown after the visitor submits the form. Default: Thank you!',
      isLocalized: true,
      sortOrder: 60,
    },
    ThankYouText: {
      type: 'string',
      displayName: 'Thank-you text',
      description: 'Message shown after the visitor submits the form.',
      isLocalized: true,
      sortOrder: 70,
    },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Band colour. Default: dark.',
      sortOrder: 80,
      enum: [
        { value: 'dark', displayName: 'Dark' },
        { value: 'white', displayName: 'White' },
        { value: 'grey', displayName: 'Grey' },
      ],
    },
  },
});

type Props = { content: ContentProps<typeof LogConsultationFormBlockContentType> };

export default function LogConsultationFormBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const src = imageSrc(content.Icon);
  const dark = isDarkBackground(content.Background, 'dark');

  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background, 'dark')}`}>
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          {src ? (
            <img {...pa('Icon')} src={src} alt={content.IconAlt ?? ''} className="mb-4 h-10 w-auto max-w-14 object-contain object-left" />
          ) : null}
          {content.Heading ? (
            <h2 {...pa('Heading')} className={H2_CLASS}>
              {content.Heading}
            </h2>
          ) : null}
          {content.Intro ? (
            <p {...pa('Intro')} className="mt-4 text-base leading-relaxed md:text-lg">
              {content.Intro}
            </p>
          ) : null}
        </div>
        <div>
          <LogConsultationForm
            submitLabel={content.SubmitLabel || 'Submit'}
            thankYouHeading={content.ThankYouHeading || 'Thank you!'}
            thankYouText={content.ThankYouText || 'A Logisnext specialist will be in touch soon.'}
            onDark={dark}
            showThankYouPreview={!!content.__context?.edit}
          />
        </div>
      </div>
    </section>
  );
}