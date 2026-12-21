import { contentType, displayTemplate, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { blockWidth, widthClass } from './blockWidth';
import {
  backgroundClass,
  backgroundOf,
  backgroundSetting,
  choice,
  isDark,
  linkHref,
  type StdLink,
  type StdSettings,
} from './stdShared';

/**
 * StdHero: the first block of the shared Std* core library.
 *
 * Same fields in every demo. The look comes from the StdHeroStyles display template (background, layout,
 * height). A demo that needs an exact match overrides the renderer in its own registry, writing it natively
 * against THESE property names (on-page editing breaks if a renderer reuses another type's property names).
 * Fields are only ever added, never renamed or removed: keys are permanent and every demo shares this type.
 */
export const StdHeroContentType = contentType({
  key: 'StdHero',
  baseType: '_component',
  displayName: '[STD] Hero',
  description:
    'Page hero: eyebrow, headline (the page h1), supporting text, up to two buttons and an image or video. Background, layout and height are style choices.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  // Explicit on purpose (see RichText.tsx): CLI v3 otherwise defaults a `_component` to mayContainTypes ['*'].
  mayContainTypes: [],
  properties: {
    ...blockWidth(),
    Eyebrow: {
      type: 'string',
      displayName: 'Eyebrow',
      description: 'Short label above the headline.',
      isLocalized: true,
      sortOrder: 10,
    },
    Headline: {
      type: 'string',
      displayName: 'Headline',
      description: 'The page title. The only h1 on the page.',
      isLocalized: true,
      sortOrder: 20,
    },
    HeadlineHighlight: {
      type: 'string',
      displayName: 'Headline highlight',
      description: 'Optional words shown after the headline in the accent colour.',
      isLocalized: true,
      sortOrder: 30,
    },
    Subtext: {
      type: 'string',
      displayName: 'Subtext',
      description: 'Supporting line under the headline.',
      isLocalized: true,
      sortOrder: 40,
    },
    PrimaryCta: {
      type: 'link',
      displayName: 'Primary button',
      description: 'Main call to action.',
      isLocalized: true,
      sortOrder: 50,
    },
    SecondaryCta: {
      type: 'link',
      displayName: 'Secondary button',
      description: 'Optional second call to action.',
      isLocalized: true,
      sortOrder: 60,
    },
    Image: {
      type: 'contentReference',
      displayName: 'Image',
      description: 'Hero image. With the Full-bleed layout it fills the background.',
      allowedTypes: ['_image'],
      sortOrder: 70,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image alt text',
      description: 'Alternative text for the image. Leave empty if the image is decorative.',
      isLocalized: true,
      sortOrder: 80,
    },
    VideoUrl: {
      type: 'url',
      displayName: 'Video URL',
      description:
        'Optional direct link to an MP4 or WebM file. Shown with play controls in place of the image. Not used by the Full-bleed layout.',
      sortOrder: 90,
    },
  },
});

const LAYOUTS = ['imageRight', 'imageLeft', 'textOnly', 'centered', 'fullBleed'] as const;
const HEIGHTS = ['compact', 'standard', 'tall'] as const;

/** Style choices editors see in Visual Builder. Setting names are shared across the Std library: keep them. */
export const StdHeroStyles = displayTemplate({
  key: 'StdHeroStyles',
  displayName: '[STD] Hero style',
  contentType: 'StdHero',
  isDefault: true,
  settings: {
    ...backgroundSetting(10),
    layout: {
      displayName: 'Layout',
      editor: 'select',
      sortOrder: 20,
      choices: {
        imageRight: { displayName: 'Image right (Default)', sortOrder: 10 },
        imageLeft: { displayName: 'Image left', sortOrder: 20 },
        textOnly: { displayName: 'Text only', sortOrder: 30 },
        centered: { displayName: 'Centered, image below', sortOrder: 40 },
        fullBleed: { displayName: 'Full-bleed image', sortOrder: 50 },
      },
    },
    height: {
      displayName: 'Height',
      editor: 'select',
      sortOrder: 30,
      choices: {
        standard: { displayName: 'Standard (Default)', sortOrder: 10 },
        compact: { displayName: 'Compact', sortOrder: 20 },
        tall: { displayName: 'Tall', sortOrder: 30 },
      },
    },
  },
});

// Full class strings (not built at runtime) so Tailwind can see them.
const PADDING: Record<(typeof HEIGHTS)[number], string> = {
  compact: 'py-12 md:py-16',
  standard: 'py-16 md:py-24',
  tall: 'py-24 md:py-36',
};
const FULL_BLEED_MIN_HEIGHT: Record<(typeof HEIGHTS)[number], string> = {
  compact: 'min-h-[360px]',
  standard: 'min-h-[520px]',
  tall: 'min-h-[680px]',
};
const BUTTON_BASE = 'inline-flex items-center justify-center px-6 py-3 text-sm font-semibold transition-colors';
const BUTTON = {
  primaryLight: 'bg-blue-800 text-white hover:bg-blue-900',
  primaryDark: 'bg-white text-blue-950 hover:bg-blue-50',
  secondaryLight: 'border-2 border-blue-800 text-blue-800 hover:bg-blue-800 hover:text-white',
  secondaryDark: 'border-2 border-white text-white hover:bg-white hover:text-blue-950',
};

type Props = {
  content: ContentProps<typeof StdHeroContentType>;
  displaySettings?: StdSettings;
};

function CtaLink({ link, primary, onDark, edit }: { link: StdLink; primary: boolean; onDark: boolean; edit: object }) {
  const href = linkHref(link);
  const label = link?.text;
  if (!href || !label) return null;
  const tone = `${primary ? 'primary' : 'secondary'}${onDark ? 'Dark' : 'Light'}` as keyof typeof BUTTON;
  return (
    <a
      {...edit}
      href={href}
      target={link?.target || undefined}
      rel={link?.target === '_blank' ? 'noopener noreferrer' : undefined}
      className={`${BUTTON_BASE} ${BUTTON[tone]}`}
    >
      {label}
    </a>
  );
}

export default function StdHero({ content, displaySettings }: Props) {
  const { pa, src } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const background = backgroundOf(displaySettings);
  const requestedLayout = choice(displaySettings, 'layout', LAYOUTS, 'imageRight');
  const height = choice(displaySettings, 'height', HEIGHTS, 'standard');

  const image = src(content.Image) ?? null;
  const video = content.VideoUrl?.default ?? null;

  // Full-bleed needs an image to sit behind the text: without one, fall back to the centred layout.
  const layout = requestedLayout === 'fullBleed' && !image ? 'centered' : requestedLayout;
  const fullBleed = layout === 'fullBleed';
  const centredText = fullBleed || layout === 'centered';
  const onDark = fullBleed || isDark(background);
  const accent = onDark ? 'text-blue-200' : 'text-blue-800';

  const hasCta = Boolean(
    (linkHref(content.PrimaryCta) && content.PrimaryCta?.text) ||
      (linkHref(content.SecondaryCta) && content.SecondaryCta?.text),
  );

  const text = (
    <div className={centredText ? 'mx-auto max-w-3xl text-center' : 'max-w-xl'}>
      {content.Eyebrow ? (
        <p {...pa('Eyebrow')} className={`text-sm font-semibold uppercase tracking-wider ${accent}`}>
          {content.Eyebrow}
        </p>
      ) : null}
      {content.Headline ? (
        <h1 {...pa('Headline')} className="mt-3 font-display text-4xl leading-tight md:text-6xl">
          {content.Headline}
          {content.HeadlineHighlight ? (
            <>
              {' '}
              <span {...pa('HeadlineHighlight')} className={accent}>
                {content.HeadlineHighlight}
              </span>
            </>
          ) : null}
        </h1>
      ) : null}
      {content.Subtext ? (
        <p {...pa('Subtext')} className={`mt-4 text-lg md:text-xl ${onDark ? 'text-white/90' : 'text-blue-950/80'}`}>
          {content.Subtext}
        </p>
      ) : null}
      {hasCta ? (
        <div className={`mt-8 flex flex-wrap gap-3 ${centredText ? 'justify-center' : ''}`}>
          <CtaLink link={content.PrimaryCta} primary onDark={onDark} edit={pa('PrimaryCta')} />
          <CtaLink link={content.SecondaryCta} primary={false} onDark={onDark} edit={pa('SecondaryCta')} />
        </div>
      ) : null}
    </div>
  );

  // Media slot for every layout except full-bleed (which uses the image as a background).
  const media = video ? (
    <video
      {...pa('VideoUrl')}
      className="aspect-video w-full rounded-lg bg-black object-cover"
      src={video}
      poster={image ?? undefined}
      controls
      muted
      playsInline
      preload="metadata"
    />
  ) : image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...pa('Image')} src={image} alt={content.ImageAlt ?? ''} className="aspect-[4/3] w-full rounded-lg object-cover" />
  ) : null;

  const inner = `mx-auto px-6 ${widthClass(content.BlockWidth)}`;

  return (
    <section
      {...pa(block)}
      className={`relative w-full overflow-hidden ${backgroundClass(background)} ${PADDING[height]} ${
        fullBleed ? `flex items-center ${FULL_BLEED_MIN_HEIGHT[height]}` : ''
      }`}
    >
      {fullBleed ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...pa('Image')} src={image ?? undefined} alt={content.ImageAlt ?? ''} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/40" aria-hidden="true" />
          <div className={`relative z-10 w-full ${inner}`}>{text}</div>
        </>
      ) : layout === 'imageRight' || layout === 'imageLeft' ? (
        <div className={`grid items-center gap-10 ${inner} ${media ? 'md:grid-cols-2' : ''}`}>
          <div className={layout === 'imageLeft' ? 'md:order-2' : ''}>{text}</div>
          {media ? <div className={layout === 'imageLeft' ? 'md:order-1' : ''}>{media}</div> : null}
        </div>
      ) : layout === 'centered' ? (
        <div className={inner}>
          {text}
          {media ? <div className="mt-12">{media}</div> : null}
        </div>
      ) : (
        <div className={inner}>{text}</div>
      )}
    </section>
  );
}