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
 *
 * Stable class names ("hooks"): the blocks carry a few `std-*` classes that have NO styling in the base. They are
 * a contract for a demo's own CSS (site/theme.css), so a brand can restyle every block in one place instead of
 * copying components. Keep them: a demo's CSS depends on them. The list is in cms/stdShared.ts.
 */

/** `pa` from getPreviewUtils: the on-page-editing attributes for a property (empty outside the editor). */
export type Pa = ReturnType<typeof getPreviewUtils>['pa'];

const BUTTON_BASE =
  'std-btn inline-flex items-center justify-center rounded-button px-6 py-3 text-sm font-semibold transition-colors';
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
  // Hooks: std-btn, std-btn-primary | std-btn-secondary, std-on-dark | std-on-light.
  const hooks = `${primary ? 'std-btn-primary' : 'std-btn-secondary'} ${onDark ? 'std-on-dark' : 'std-on-light'}`;
  return (
    <a
      {...edit}
      href={href}
      target={link?.target || undefined}
      rel={link?.target === '_blank' ? 'noopener noreferrer' : undefined}
      className={`${BUTTON_BASE} ${BUTTON[tone]} ${hooks}`}
    >
      {label}
    </a>
  );
}

/**
 * The full-width band every section block sits in: background colour, vertical rhythm, content width.
 * Hooks: std-section, std-on-dark | std-on-light.
 */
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
  const onDark = background === 'brand' || background === 'dark';
  return (
    <section
      {...edit}
      className={`w-full ${backgroundClass(background)} py-16 md:py-20 std-section ${onDark ? 'std-on-dark' : 'std-on-light'}`}
    >
      <div className={`mx-auto px-6 ${widthClass(width)}`}>{children}</div>
    </section>
  );
}

/**
 * Eyebrow, heading (h2), intro and an optional link of a section block. Renders nothing when all are empty.
 * The link (the block's `HeaderLink` property) sits at the right of the heading, or under the intro when the
 * header is centred. It shows only with both link text and an address, like a button.
 * Hooks: std-header, std-eyebrow, std-heading, std-intro, std-header-link.
 */
export function SectionHeader({
  pa,
  eyebrow,
  heading,
  intro,
  link,
  onDark,
  centered,
}: {
  pa: Pa;
  eyebrow?: string | null;
  heading?: string | null;
  intro?: string | null;
  link?: StdLink;
  onDark: boolean;
  centered: boolean;
}) {
  const href = linkHref(link);
  const hasLink = Boolean(href && link?.text);
  if (!eyebrow && !heading && !intro && !hasLink) return null;

  const text = (
    <>
      {eyebrow ? (
        <p {...pa('Eyebrow')} className={`std-eyebrow text-sm font-semibold uppercase tracking-wider ${accentText(onDark)}`}>
          {eyebrow}
        </p>
      ) : null}
      {heading ? (
        <h2 {...pa('Heading')} className="std-heading mt-2 font-display text-3xl leading-tight md:text-4xl">
          {heading}
        </h2>
      ) : null}
      {intro ? (
        <p {...pa('Intro')} className={`std-intro mt-4 text-lg ${mutedText(onDark)}`}>
          {intro}
        </p>
      ) : null}
    </>
  );
  const anchor = hasLink ? (
    <a
      {...pa('HeaderLink')}
      href={href!}
      {...linkTarget(link)}
      className={`std-header-link inline-flex text-base font-semibold hover:underline ${accentText(onDark)}`}
    >
      {link!.text}
    </a>
  ) : null;

  if (!anchor) {
    return <header className={`std-header ${centered ? 'mx-auto mb-10 max-w-3xl text-center' : 'mb-10 max-w-3xl'}`}>{text}</header>;
  }
  if (centered) {
    return (
      <header className="std-header mx-auto mb-10 max-w-3xl text-center">
        {text}
        <p className="mt-4">{anchor}</p>
      </header>
    );
  }
  return (
    <header className="std-header mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="max-w-3xl">{text}</div>
      {anchor}
    </header>
  );
}

/** The `target` / `rel` pair for a link that may open in a new tab. */
export function linkTarget(link: StdLink): { target?: string; rel?: string } {
  const target = link?.target || undefined;
  return { target, rel: target === '_blank' ? 'noopener noreferrer' : undefined };
}
