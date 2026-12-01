// Small shared helpers for the ULI blocks. Kept as `.ts` (not `.tsx`) so the
// `./cms/**/*.tsx` push glob does not scan it: it defines no content type.
import type { OptiLink } from './shared';

/** A `url` property as Graph delivers it (an object), or a plain string when set by hand. */
export type UrlValue =
  | string
  | { default?: string | null; base?: string | null; internal?: string | null }
  | null
  | undefined;

/** Resolve a usable string from a `url` property ('' when empty). */
export function urlOf(value: UrlValue): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.default ?? value.internal ?? '';
}

/** Anchor attributes for a `link` property. Opens in the same tab unless the editor chose otherwise. */
export function linkAttrs(link: OptiLink | undefined) {
  const target = link?.target && link.target !== '_self' ? link.target : undefined;
  return {
    href: link?.url?.default ?? '#',
    target,
    rel: target === '_blank' ? 'noopener noreferrer' : undefined,
  };
}

/** Link text with a fallback. */
export function linkText(link: OptiLink | undefined, fallback = ''): string {
  return link?.text ?? fallback;
}

/** Split a string on newlines (used for headings that contain a visual line break). */
export function lines(value: string | null | undefined): string[] {
  return (value ?? '').split(/\r?\n/);
}
