import type { ComponentProps } from 'react';
import { RichText } from '@optimizely/cms-sdk/react/richText';

/**
 * Shared building blocks for the [SGE] content blocks (Sge*.tsx in this folder).
 *
 * One place for the things every Seneca block repeats: the background-colour choice,
 * the pill button, the picture tag and the formatted-text wrapper. All colours are the
 * theme tokens from app/globals.css (blue-*, charcoal, mist), so a rebrand there
 * reskins every block. No next/* or lucide-react imports: the CLI bundler used by
 * `cms:push` cannot resolve them.
 *
 * Only functions and types are exported (no content types), so the push glob
 * ./cms/**\/*.tsx picks nothing up from this file, like wrappers.tsx.
 */

/* ---------------------------------------------------------------- colours */

export type SgeTone = 'white' | 'mist' | 'charcoal' | 'blue' | 'navy';

type ToneClasses = {
  /** Background and text colour of the whole band. */
  section: string;
  /** Softer text colour for secondary lines and footnotes. */
  muted: string;
  /** Solid highlight, used for the jackpot digit tiles and the sign-up confirmation. */
  accent: string;
  /** Pill button that stays readable on this background. */
  button: string;
};

const BUTTON_BASE =
  'inline-flex items-center justify-center rounded-full border-2 border-transparent px-6 py-3 text-base font-medium transition-colors';
const BUTTON_ON_LIGHT = `${BUTTON_BASE} bg-blue-800 text-white hover:border-blue-950`;
const BUTTON_ON_DARK = `${BUTTON_BASE} bg-blue-800 text-white hover:border-white`;
const BUTTON_ON_BLUE = `${BUTTON_BASE} bg-white text-blue-800 hover:border-blue-950`;

const TONES: Record<SgeTone, ToneClasses> = {
  white: {
    section: 'bg-white text-charcoal',
    muted: 'text-charcoal/70',
    accent: 'bg-blue-800 text-white',
    button: BUTTON_ON_LIGHT,
  },
  mist: {
    section: 'bg-mist text-charcoal',
    muted: 'text-charcoal/70',
    accent: 'bg-blue-800 text-white',
    button: BUTTON_ON_LIGHT,
  },
  charcoal: {
    section: 'bg-charcoal text-white',
    muted: 'text-white/75',
    accent: 'bg-blue-800 text-white',
    button: BUTTON_ON_DARK,
  },
  blue: {
    section: 'bg-blue-800 text-white',
    muted: 'text-white/85',
    accent: 'bg-white text-blue-800',
    button: BUTTON_ON_BLUE,
  },
  navy: {
    section: 'bg-blue-950 text-white',
    muted: 'text-white/75',
    accent: 'bg-blue-800 text-white',
    button: BUTTON_ON_DARK,
  },
};

const TONE_LABELS: Record<SgeTone, string> = {
  white: 'White',
  mist: 'Light grey',
  charcoal: 'Charcoal',
  blue: 'Seneca blue',
  navy: 'Navy',
};

/** Classes for the chosen background; an unset or unknown value uses `fallback`. */
export function sgeTone(value: string | null | undefined, fallback: SgeTone = 'white'): ToneClasses {
  return TONES[value as SgeTone] ?? TONES[fallback];
}

/** Spread into a content type's `properties` to add the "Background colour" choice. */
export function sgeBackground(sortOrder: number, fallback: SgeTone = 'white') {
  return {
    Background: {
      type: 'string' as const,
      displayName: 'Background colour',
      description: `Colour behind this block. Default: ${TONE_LABELS[fallback]}.`,
      sortOrder,
      enum: (Object.keys(TONE_LABELS) as SgeTone[]).map((value) => ({
        value,
        displayName: TONE_LABELS[value],
      })),
    },
  };
}

/* ---------------------------------------------------------------- buttons */

/** Spread into a content type's `properties` to add a short list of buttons (label + link). */
export function sgeButtonsField(sortOrder: number, maxItems: number, localized = true) {
  return {
    Buttons: {
      type: 'array' as const,
      displayName: 'Buttons',
      description: `Up to ${maxItems} buttons. Each has a label and a link.`,
      isLocalized: localized,
      sortOrder,
      maxItems,
      items: { type: 'link' as const },
    },
  };
}

/** The parts of a `link` property the buttons read (all optional, as Graph may omit them). */
export type SgeLink =
  | {
      text?: string | null;
      title?: string | null;
      target?: string | null;
      url?: { default?: string | null } | null;
    }
  | null
  | undefined;

/** Row of pill buttons. Links without a label are skipped. */
export function SgeButtons({
  links,
  tone,
  fallback = 'white',
  className = '',
}: {
  links: SgeLink[] | null | undefined;
  /** The block's Background value (may be unset); picks a button that reads well on it. */
  tone: string | null | undefined;
  /** Background the block uses when none is chosen. */
  fallback?: SgeTone;
  className?: string;
}) {
  const items = (links ?? []).filter((link) => !!link?.text);
  if (items.length === 0) return null;
  const classes = sgeTone(tone, fallback).button;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {items.map((link, i) => (
        <a
          key={i}
          href={link?.url?.default ?? '#'}
          target={link?.target || undefined}
          rel={link?.target === '_blank' ? 'noopener noreferrer' : undefined}
          title={link?.title || undefined}
          className={classes}
        >
          {link?.text}
        </a>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- images */

/**
 * Plain <img> (next/image cannot be imported here). `attrs` carries the on-page
 * editing markers from `pa('Field')`.
 */
export function SgeImage({
  src,
  alt,
  className,
  attrs,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  attrs?: Record<string, string>;
  eager?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      {...attrs}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  );
}

/* -------------------------------------------------------------- rich text */

/**
 * Formatted text that takes its colour from the band it sits in (the typography
 * plugin's colours are pointed at the surrounding text colour).
 */
export function SgeProse({
  content,
  attrs,
  className = '',
}: {
  content: ComponentProps<typeof RichText>['content'];
  attrs?: Record<string, string>;
  className?: string;
}) {
  return (
    <div
      {...attrs}
      className={`prose max-w-none text-inherit prose-p:my-3 [--tw-prose-body:currentColor] [--tw-prose-bold:currentColor] [--tw-prose-links:currentColor] [--tw-prose-headings:currentColor] ${className}`}
    >
      <RichText content={content} />
    </div>
  );
}
