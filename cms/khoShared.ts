// Shared helpers for the K. Hovnanian (Kho*) blocks. Kept as `.ts` (not `.tsx`) so the
// `./cms/**/*.tsx` push glob does not scan it: only files that define content types are pushed.
// Keep next/* and lucide-react out of here (it is bundled with the cms/*.tsx files).

/** Background choices shared by every Kho block (values stored in the CMS). */
export const KHO_BACKGROUND_ENUM = [
  { value: 'white', displayName: 'White' },
  { value: 'mist', displayName: 'Mist (#e1edf1)' },
  { value: 'ice', displayName: 'Ice (#f3f8fa)' },
  { value: 'brand50', displayName: 'Brand 50 (#c4dbe4)' },
  { value: 'sky', displayName: 'Sky (#89b8c9)' },
  { value: 'charcoal', displayName: 'Charcoal (#353a3e)' },
  { value: 'navy', displayName: 'Navy (#072531)' },
];

export type KhoBackground = 'white' | 'mist' | 'ice' | 'brand50' | 'sky' | 'charcoal' | 'navy';

// Full class strings (not built at runtime) so Tailwind can see them.
const BG_CLASS: Record<KhoBackground, string> = {
  white: 'bg-white text-khov-ink',
  mist: 'bg-blue-100 text-khov-ink',
  ice: 'bg-blue-50 text-khov-ink',
  brand50: 'bg-blue-200 text-khov-ink',
  sky: 'bg-blue-400 text-blue-950',
  charcoal: 'bg-khov-charcoal text-white',
  navy: 'bg-blue-950 text-white',
};

function asBackground(value: string | null | undefined, fallback: KhoBackground): KhoBackground {
  return value && value in BG_CLASS ? (value as KhoBackground) : fallback;
}

/** Background + base text colour classes for a band. */
export function bgClass(value: string | null | undefined, fallback: KhoBackground = 'white'): string {
  return BG_CLASS[asBackground(value, fallback)];
}

/** True for the dark backgrounds, where text and controls switch to light colours. */
export function isDark(value: string | null | undefined, fallback: KhoBackground = 'white'): boolean {
  const bg = asBackground(value, fallback);
  return bg === 'charcoal' || bg === 'navy';
}

/** The shape Graph returns for a `contentReference` (image) property. */
export type KhoImageRef = { url?: { default?: string | null } | null } | null | undefined;

/** Usable src of a referenced image (ImageMedia url.default is an absolute CMS URL). */
export function imageSrc(ref: KhoImageRef): string | null {
  return ref?.url?.default || null;
}

/** The shape Graph returns for a `link` property. */
export type KhoLink = {
  text?: string | null;
  title?: string | null;
  target?: string | null;
  url?: { default?: string | null } | null;
} | null | undefined;

export function linkHref(link: KhoLink): string | null {
  return link?.url?.default || null;
}

/** Rich text has visible text (empty editors return an empty paragraph). */
export function hasRichText(rt: unknown): boolean {
  const r = rt as { html?: string | null; json?: unknown } | null | undefined;
  if (!r) return false;
  if (typeof r.html === 'string') return r.html.replace(/<[^>]+>/g, '').trim().length > 0;
  return !!r.json;
}

/** Square-cornered brand buttons (khov.com style). */
export const BTN_PRIMARY =
  'inline-flex items-center justify-center px-6 py-3 text-sm font-semibold bg-blue-400 text-blue-950 hover:bg-blue-500 transition-colors';
export const BTN_ON_DARK =
  'inline-flex items-center justify-center px-6 py-3 text-sm font-semibold bg-white text-blue-950 hover:bg-blue-100 transition-colors';
export const BTN_OUTLINE =
  'inline-flex items-center justify-center px-6 py-3 text-sm font-semibold border-2 border-blue-800 text-blue-800 hover:bg-blue-800 hover:text-white transition-colors';

export const H2_CLASS = 'font-display text-3xl md:text-4xl leading-tight';
