import type { ComponentProps } from 'react';
import { RichText } from '@optimizely/cms-sdk/react/richText';

/**
 * Shared building blocks for the [SGE] content blocks (Sge*.tsx in this folder).
 *
 * One place for the things every Seneca block repeats: the background-colour choice,
 * the pill button and the formatted-text wrapper. Images render through
 * app/_components/SgeImage.tsx (next/image), with CMS media first (cms/sgeMedia.ts). All colours are the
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

/**
 * "Ticket" badge: a small navy label with notched sides, in the Seneca heading font, that turns gold on
 * hover. The notches are two small circles in the surface colour, so tickets are made for white
 * surfaces (the cards). Theme colours only: navy, gold and white come from app/globals.css.
 */
const TICKET_CLASS = [
  'relative inline-flex min-h-8 items-center rounded-md bg-navy px-4 py-1 font-display text-base tracking-wider text-white transition-colors',
  "before:absolute before:-left-1 before:top-1/2 before:size-2 before:-translate-y-1/2 before:rounded-full before:bg-white before:content-['']",
  "after:absolute after:-right-1 after:top-1/2 after:size-2 after:-translate-y-1/2 after:rounded-full after:bg-white after:content-['']",
  'hover:bg-gold hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy',
].join(' ');

/** Row of buttons: big pill buttons (default) or small ticket badges. Links without a label are skipped. */
export function SgeButtons({
  links,
  tone,
  fallback = 'white',
  variant = 'pill',
  className = '',
}: {
  links: SgeLink[] | null | undefined;
  /** The block's Background value (may be unset); picks a button that reads well on it. */
  tone: string | null | undefined;
  /** Background the block uses when none is chosen. */
  fallback?: SgeTone;
  /** `pill` = big buttons for any background; `ticket` = small badges for white surfaces such as cards. */
  variant?: 'pill' | 'ticket';
  className?: string;
}) {
  const items = (links ?? []).filter((link) => !!link?.text);
  if (items.length === 0) return null;
  const classes = variant === 'ticket' ? TICKET_CLASS : sgeTone(tone, fallback).button;
  return (
    <div className={`flex flex-wrap ${variant === 'ticket' ? 'gap-2.5' : 'gap-3'} ${className}`}>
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

/**
 * True when a rich text value (`Field.json`) has content. The SDK delivers it either as an object or
 * as a serialized JSON string, depending on the query, so both are accepted (as the SDK renderer does).
 */
export function hasRichText(value: unknown): boolean {
  let node: unknown = value;
  if (typeof value === 'string') {
    try {
      node = JSON.parse(value);
    } catch {
      return value.trim().length > 0;
    }
  }
  const children = (node as { children?: unknown } | null | undefined)?.children;
  return Array.isArray(children) && children.length > 0;
}
