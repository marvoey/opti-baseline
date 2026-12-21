// Shared helpers for the Std* core-library blocks (see cms/StdHero.tsx and cms/stdRegistry.ts).
// Kept as `.ts` (not `.tsx`) so the `./cms/**/*.tsx` push glob does not scan it: only files that define
// content types are pushed. Keep next/* and lucide-react out of here (it is bundled by the CMS CLI).

/** The shape Graph returns for a `link` property. */
export type StdLink = {
  text?: string | null;
  title?: string | null;
  target?: string | null;
  url?: { default?: string | null } | null;
} | null | undefined;

/** Usable href of a `link` property, or null when the editor left it empty. */
export function linkHref(link: StdLink): string | null {
  return link?.url?.default || null;
}

/** Style choices as the SDK hands them to a component (parsed from the display template settings). */
export type StdSettings = Record<string, string | boolean> | undefined;

/** Read one style choice. Falls back to the default when it is unset or not one of the allowed values. */
export function choice<T extends string>(
  settings: StdSettings,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = settings?.[key];
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

export const STD_BACKGROUNDS = ['light', 'muted', 'brand', 'dark'] as const;
export type StdBackground = (typeof STD_BACKGROUNDS)[number];

// Full class strings (not built at runtime) so Tailwind can see them. The colours come from the theme's
// blue-* scale, which each site remaps in app/globals.css, so a demo re-skins every Std block without touching them.
const BACKGROUND_CLASS: Record<StdBackground, string> = {
  light: 'bg-white text-blue-950',
  muted: 'bg-blue-50 text-blue-950',
  brand: 'bg-blue-800 text-white',
  dark: 'bg-blue-950 text-white',
};

export function backgroundOf(settings: StdSettings): StdBackground {
  return choice(settings, 'background', STD_BACKGROUNDS, 'light');
}

export function backgroundClass(background: StdBackground): string {
  return BACKGROUND_CLASS[background];
}

/** True for the backgrounds where text and controls switch to light colours. */
export function isDark(background: StdBackground): boolean {
  return background === 'brand' || background === 'dark';
}

/**
 * The `background` style setting. Every Std display template spreads this, so the setting name and its four
 * choices never differ between blocks. Never rename or remove a choice: sites store the value.
 */
export function backgroundSetting(sortOrder = 10) {
  return {
    background: {
      displayName: 'Background',
      editor: 'select',
      sortOrder,
      choices: {
        light: { displayName: 'Light (Default)', sortOrder: 10 },
        muted: { displayName: 'Muted', sortOrder: 20 },
        brand: { displayName: 'Brand', sortOrder: 30 },
        dark: { displayName: 'Dark', sortOrder: 40 },
      },
    },
  };
}