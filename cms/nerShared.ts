/**
 * Shared helpers for the [NER] New Relic blocks (cms/Ner*.tsx).
 *
 * Kept as `.ts` (not `.tsx`) so the `./cms/**\/*.tsx` push glob does not scan it:
 * it defines no content type, only field definitions and pure helpers.
 *
 * Colours: every class below uses the theme tokens from app/globals.css (the
 * remapped `blue-*` scale) or plain white. No colour codes live here or in the
 * blocks, so a rebrand only needs new hex values in globals.css.
 */

// ── Background / tone ───────────────────────────────────────────────────────

/** The section backgrounds an editor can pick. Names stay brand-neutral on purpose. */
export type NerTone = 'dark' | 'brand' | 'tint' | 'white';

/** Spread into a content type's `properties` to add the Background selector. */
export function toneField(sortOrder = 6) {
  return {
    Background: {
      type: 'string' as const,
      displayName: 'Background',
      description: 'Background colour of this section. Leave empty to use the block default.',
      sortOrder,
      enum: [
        { value: 'dark', displayName: 'Dark' },
        { value: 'brand', displayName: 'Brand colour' },
        { value: 'tint', displayName: 'Light tint' },
        { value: 'white', displayName: 'White' },
      ],
    },
  };
}

/** Read the Background field, falling back to the block's default. */
export function toneOf(value: unknown, fallback: NerTone): NerTone {
  return value === 'dark' || value === 'brand' || value === 'tint' || value === 'white' ? value : fallback;
}

type ToneClasses = {
  /** Section background + default text colour. */
  section: string;
  /** Small all-caps label above a heading. */
  eyebrow: string;
  /** Secondary text (intros, card text, answers). */
  muted: string;
  /** Bullet and number colour in rich text lists. */
  marker: string;
  /** Main button. */
  primary: string;
  /** Second, outlined button. */
  secondary: string;
};

// Contrast (WCAG): text on every background is 4.5:1 or better. The bright brand
// green (blue-200) only ever sits behind near-black text, never white.
export const TONES: Record<NerTone, ToneClasses> = {
  dark: {
    section: 'bg-blue-950 text-white',
    eyebrow: 'text-blue-200',
    muted: 'text-white/75',
    marker: 'marker:text-blue-200',
    primary: 'border-blue-200 bg-blue-200 text-blue-950 hover:border-blue-100 hover:bg-blue-100',
    secondary: 'border-white/40 bg-white/5 text-white hover:bg-white/15',
  },
  brand: {
    section: 'bg-blue-200 text-blue-950',
    eyebrow: 'text-blue-950/75',
    muted: 'text-blue-950/80',
    marker: 'marker:text-blue-950',
    primary: 'border-blue-950 bg-blue-950 text-white hover:bg-blue-950/85',
    secondary: 'border-blue-950/60 bg-blue-950/5 text-blue-950 hover:bg-blue-950/15',
  },
  tint: {
    section: 'bg-blue-50 text-blue-950',
    eyebrow: 'text-blue-800',
    muted: 'text-blue-950/75',
    marker: 'marker:text-blue-800',
    primary: 'border-blue-950 bg-blue-200 text-blue-950 hover:bg-blue-100',
    secondary: 'border-blue-950/55 bg-blue-950/5 text-blue-950 hover:bg-blue-950/15',
  },
  white: {
    section: 'bg-white text-blue-950',
    eyebrow: 'text-blue-800',
    muted: 'text-blue-950/75',
    marker: 'marker:text-blue-800',
    primary: 'border-blue-950 bg-blue-200 text-blue-950 hover:bg-blue-100',
    secondary: 'border-blue-950/55 bg-blue-950/5 text-blue-950 hover:bg-blue-950/15',
  },
};

// ── Shared class strings ────────────────────────────────────────────────────

/** Vertical rhythm + side padding of every block (phone first, roomier on laptops). */
export const SECTION_SPACING = 'px-4 py-16 sm:px-6 lg:py-24';

/** Small all-caps label above a heading (colour comes from the tone). */
export const EYEBROW = 'font-mono text-xs font-medium uppercase tracking-[0.14em]';

/** Section heading size (font, weight and tracking come from the h2 base style). */
export const HEADING = 'text-3xl sm:text-4xl lg:text-5xl';

const BUTTON_BASE =
  'inline-flex min-h-12 w-full items-center justify-center rounded-full border px-7 text-center text-base ' +
  'font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ' +
  'focus-visible:outline-current sm:min-h-14 sm:w-auto';

/** New Relic pill button: full width on phones, natural width from the `sm` breakpoint. */
export function buttonClass(tone: NerTone, kind: 'primary' | 'secondary'): string {
  return `${BUTTON_BASE} ${TONES[tone][kind]}`;
}

/**
 * Styling for content from a Rich Text field (paragraphs, lists, links, sub-headings).
 * Text colour is inherited from the section; add the tone's `marker` for bullet colour.
 */
export const RICH_TEXT =
  '[&_p]:my-3 [&_p]:leading-relaxed [&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 ' +
  '[&_ol]:my-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_li]:pl-1 [&_li]:leading-relaxed ' +
  '[&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-semibold ' +
  '[&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-xl [&_h4]:mb-2 [&_h4]:mt-5 [&_h4]:font-semibold ' +
  '[&>:first-child]:mt-0 [&>:last-child]:mb-0';

// ── Field values from Graph ─────────────────────────────────────────────────

/**
 * Turn a url-ish value from Graph (a string, or `{ default, base }`) into a string.
 *
 * `withBase` puts the host in front of a site-relative path. Use it for ASSETS (images,
 * files), which live on another host. Never for LINKS: a link to one of our own pages must
 * stay relative (like `ctaHref` in shared.ts), or a visitor on localhost or a preview host
 * would be sent to whichever host the CMS has on record instead.
 */
function urlString(value: unknown, withBase = false): string | null {
  if (typeof value === 'string') return value.trim() || null;
  if (!value || typeof value !== 'object') return null;
  const v = value as { default?: unknown; base?: unknown };
  const path = typeof v.default === 'string' ? v.default.trim() : '';
  if (!path) return null;
  if (withBase && path.startsWith('/') && typeof v.base === 'string' && v.base) {
    try {
      return new URL(path, v.base).href;
    } catch {
      return path;
    }
  }
  return path;
}

/** Address of an image (or other asset) picked in a `contentReference` field, or null. */
export function assetUrl(ref: unknown): string | null {
  if (!ref) return null;
  if (typeof ref === 'string') return urlString(ref, true);
  if (typeof ref !== 'object') return null;
  const r = ref as { url?: unknown };
  return urlString(r.url, true);
}

export type NerLink = { href: string; text: string; target?: string; rel?: string; title?: string };

/**
 * A `link` field as a button: address + label (both from the editor). Returns null when
 * either is missing, so an empty field shows no button and no label is typed in code.
 * Site-relative addresses stay relative, so buttons keep visitors on the current host.
 */
export function readLink(value: unknown): NerLink | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as { text?: unknown; title?: unknown; target?: unknown; url?: unknown };
  const href = urlString(v.url);
  const text = typeof v.text === 'string' ? v.text.trim() : '';
  if (!href || !text) return null;
  const target = typeof v.target === 'string' && v.target ? v.target : undefined;
  return {
    href,
    text,
    target,
    rel: target === '_blank' ? 'noopener noreferrer' : undefined,
    title: typeof v.title === 'string' && v.title ? v.title : undefined,
  };
}

export type NerVideo = { kind: 'file' | 'embed'; src: string };

/**
 * Work out how to show a video address an editor pasted:
 * - .mp4 / .webm / .ogg / .mov file  -> a native <video> player
 * - YouTube, Vimeo or Wistia page    -> that service's embed player
 * - any other https address          -> embedded as-is
 */
export function videoSource(value: unknown): NerVideo | null {
  const raw = urlString(value);
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;

  const host = u.hostname.replace(/^www\./, '');
  const path = u.pathname;

  if (/\.(mp4|webm|ogg|mov)$/i.test(path)) return { kind: 'file', src: u.href };

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    const match = path.match(/^\/(?:embed|shorts|live)\/([\w-]+)/);
    const id = u.searchParams.get('v') ?? (match ? match[1] : null);
    return id ? { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === 'youtu.be') {
    const id = path.slice(1).split('/')[0];
    return id ? { kind: 'embed', src: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === 'vimeo.com') {
    const match = path.match(/^\/(\d+)/);
    return match ? { kind: 'embed', src: `https://player.vimeo.com/video/${match[1]}` } : null;
  }
  if (host.endsWith('wistia.com') || host.endsWith('wistia.net') || host === 'wi.st') {
    const match = path.match(/\/(?:medias|embed\/iframe|embed\/medias)\/([a-z0-9]+)/i);
    if (match) return { kind: 'embed', src: `https://fast.wistia.net/embed/iframe/${match[1]}` };
  }
  return u.protocol === 'https:' ? { kind: 'embed', src: u.href } : null;
}
