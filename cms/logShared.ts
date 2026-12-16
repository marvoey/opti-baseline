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
  'prose max-w-none text-blue-950 [--tw-prose-body:#2f3f4a] [--tw-prose-bold:#2f3f4a] [--tw-prose-headings:#2f3f4a] [--tw-prose-bullets:#52778b] [--tw-prose-links:#2f3f4a]';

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