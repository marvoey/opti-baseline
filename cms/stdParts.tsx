import type { ReactNode } from 'react';
import type { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { widthClass } from './blockWidth';
import {
  accentText,
  backgroundClass,
  linkHref,
  mutedText,
  type StdBackground,
  type StdLink,
} from './stdShared';

/**
 * Small pieces shared by the Std* blocks. Plain server components (no hooks), so a block that uses them stays a
 * server component. No next/* and no lucide-react: this file is bundled by the CMS CLI with the blocks.
 */

/** `pa` from getPreviewUtils: the on-page-editing attributes for a property (empty outside the editor). */
export type Pa = ReturnType<typeof getPreviewUtils>['pa'];

const BUTTON_BASE =
  'inline-flex items-center justify-center rounded-button px-6 py-3 text-sm font-semibold transition-colors';
const BUTTON = {
  primaryLight: 'bg-blue-800 text-white hover:bg-blue-900',
  primaryDark: 'bg-white text-blue-950 hover:bg-blue-50',
  secondaryLight: 'border-2 border-blue-800 text-blue-800 hover:bg-blue-800 hover:text-white',
  secondaryDark: 'border-2 border-white text-white hover:bg-white hover:text-blue-950',
};

/** A `link` property shown as a button. Renders nothing unless it has both an address and a label. */
export function CtaLink({
  link,
  primary,
  onDark,
  edit,
}: {
  link: StdLink;
  primary: boolean;
  onDark: boolean;
  edit: object;
}) {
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

/** The full-width band every section block sits in: background colour, vertical rhythm, content width. */
export function SectionShell({
  edit,
  background,
  width,
  children,
}: {
  edit: object;
  background: StdBackground;
  width: string | null | undefined;
  children: ReactNode;
}) {
  return (
    <section {...edit} className={`w-full ${backgroundClass(background)} py-16 md:py-20`}>
      <div className={`mx-auto px-6 ${widthClass(width)}`}>{children}</div>
    </section>
  );
}

/** Eyebrow, heading (h2) and intro of a section block. Renders nothing when all three are empty. */
export function SectionHeader({
  pa,
  eyebrow,
  heading,
  intro,
  onDark,
  centered,
}: {
  pa: Pa;
  eyebrow?: string | null;
  heading?: string | null;
  intro?: string | null;
  onDark: boolean;
  centered: boolean;
}) {
  if (!eyebrow && !heading && !intro) return null;
  return (
    <header className={centered ? 'mx-auto mb-10 max-w-3xl text-center' : 'mb-10 max-w-3xl'}>
      {eyebrow ? (
        <p {...pa('Eyebrow')} className={`text-sm font-semibold uppercase tracking-wider ${accentText(onDark)}`}>
          {eyebrow}
        </p>
      ) : null}
      {heading ? (
        <h2 {...pa('Heading')} className="mt-2 font-display text-3xl leading-tight md:text-4xl">
          {heading}
        </h2>
      ) : null}
      {intro ? (
        <p {...pa('Intro')} className={`mt-4 text-lg ${mutedText(onDark)}`}>
          {intro}
        </p>
      ) : null}
    </header>
  );
}

/** The `target` / `rel` pair for a link that may open in a new tab. */
export function linkTarget(link: StdLink): { target?: string; rel?: string } {
  const target = link?.target || undefined;
  return { target, rel: target === '_blank' ? 'noopener noreferrer' : undefined };
}
