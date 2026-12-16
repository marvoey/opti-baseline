// Small helpers shared by the [LOG] blocks. Kept as `.ts` (not `.tsx`) so the `./cms/**/*.tsx`
// push glob does not scan it: only files that define content types are picked up by cms:push.

export type Background = 'white' | 'grey' | 'dark';

const BACKGROUND_CLASS: Record<Background, string> = {
  white: 'bg-white text-blue-950',
  grey: 'bg-neutral-gray-4 text-blue-950',
  dark: 'bg-blue-950 text-white',
};

function pick(value: string | null | undefined, fallback: Background): Background {
  return value === 'white' || value === 'grey' || value === 'dark' ? value : fallback;
}

/** Tailwind classes (background and text colour) for the chosen Background value. */
export function backgroundClass(value: string | null | undefined, fallback: Background = 'white'): string {
  return BACKGROUND_CLASS[pick(value, fallback)];
}

/** True when the chosen Background is the dark slate band, so the text must be white. */
export function isDarkBackground(value: string | null | undefined, fallback: Background = 'white'): boolean {
  return pick(value, fallback) === 'dark';
}

/** Logisnext H2: 34px on phones and laptops, 48px from 1440px wide (the brand site's breakpoint). */
export const H2_CLASS =
  'font-display text-3xl font-extrabold leading-tight md:text-[2.125rem] min-[1440px]:text-5xl';

/** Body copy in rich text, in the brand slate instead of the typography plugin's grey. */
export const PROSE_CLASS =
  'prose max-w-none text-blue-950 [--tw-prose-body:#2f3f4a] [--tw-prose-bold:#2f3f4a] [--tw-prose-headings:#2f3f4a] [--tw-prose-bullets:#52778b] [--tw-prose-links:#2f3f4a] [&_h2]:mt-0 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-extrabold [&_h2]:leading-tight md:[&_h2]:text-[2.125rem]';

/**
 * A `contentReference` to an image as Graph delivers it. Only `url` (and, for media, `item`) is
 * selected, never the image's own properties.
 */
export type ImageRef =
  | { url?: { default?: string | null } | null; item?: { [key: string]: unknown } | null }
  | null
  | undefined;

/** The browser-ready address of a referenced image, or null when none is chosen. */
export function imageSrc(ref: ImageRef): string | null {
  const direct = ref?.url?.default;
  if (direct) return direct;
  const meta = ref?.item?._assetMetadata as { url?: string | null } | undefined;
  return meta?.url ?? null;
}

/** Rich text on a dark band: white text, yellow bullets. */
export const PROSE_INVERT_CLASS =
  'prose max-w-none text-white [--tw-prose-body:#ffffff] [--tw-prose-bold:#ffffff] [--tw-prose-headings:#ffffff] [--tw-prose-bullets:#f7bb17] [--tw-prose-links:#ffffff]';

/** Bulleted lists inside rich text are the Logisnext "callout": a yellow vertical bar beside the list. */
export const CALLOUT_LIST_CLASS = '[&_ul]:ml-0 [&_ul]:border-l-4 [&_ul]:border-bright-yellow [&_ul]:pl-8';

/** Where a video comes from, as the media band's player needs it. */
export type MediaSource = { kind: 'youtube' | 'vimeo' | 'file'; id?: string; url: string };

/** Turns a YouTube, Vimeo or direct video-file address into a MediaSource, or null when it is none of those. */
export function parseVideoUrl(raw: string | null | undefined): MediaSource | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      return id ? { kind: 'youtube', id, url: raw } : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const id = u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts)\/([\w-]{6,})/)?.[1];
      return id ? { kind: 'youtube', id, url: raw } : null;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = u.pathname.match(/(\d{5,})/)?.[1];
      return id ? { kind: 'vimeo', id, url: raw } : null;
    }
    if (/\.(mp4|webm|mov|m4v)$/i.test(u.pathname)) return { kind: 'file', url: raw };
  } catch {
    /* not a valid address */
  }
  return null;
}