// Shared helpers for the Std* core-library blocks (see cms/StdHero.tsx and cms/stdRegistry.ts).
// Kept as `.ts` (not `.tsx`) so the `./cms/**/*.tsx` push glob does not scan it: only files that define
// content types are pushed. Keep next/* and lucide-react out of here (it is bundled by the CMS CLI), and use
// relative imports only: the CLI bundler does not resolve the `@/` alias.
//
// Rules every Std block follows (the tests in tests/stdBlocks.test.ts check the ones that can be checked):
//   - Keys start with `Std` and are permanent in the shared CMS. Fields are only ever ADDED, never renamed or
//     removed; tests/fixtures/stdFields.json pins today's fields.
//   - A block with any array property is sectionEnabled only (the CMS rejects element + array).
//   - Section blocks share the header fields Eyebrow / Heading / Intro; the hero is the exception (Headline,
//     Subtext) because it carries the page's one h1. Every other heading on the page is an h2 (or lower).
//   - CTAs are `link` properties. Images are `contentReference` to `_image` with a separate alt text field.
//   - No UI text in the blocks (no "Read more", no "Close"): everything shown comes from the editor's content.
//   - Style choices (background, columns, alignment) use the setting names and choice keys below.
//   - Class hooks: stable `std-*` class names with NO styling in the base, so a demo restyles every block from its
//     own CSS (site/theme.css) instead of copying components. Never rename or remove one; adding is fine.
//       std-section, std-hero          the block's outer element; with std-on-dark or std-on-light
//       std-header                     the eyebrow / heading / intro group of a section block
//       std-eyebrow, std-heading, std-intro, std-hero-headline (the hero's h1), std-header-link
//       std-btn + std-btn-primary | std-btn-secondary, with std-on-dark | std-on-light (the surface it sits on)
//       std-card, std-card-tag, std-card-title, std-card-text, std-card-link   (StdCardGrid)
//       std-logos, std-logo                                                      (StdLogoStrip)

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

/** True when a link can be shown as a button: it has both an address and a label. */
export function hasLink(link: StdLink): boolean {
  return Boolean(linkHref(link) && link?.text);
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

// -- Background ------------------------------------------------------------------------------------

export const STD_BACKGROUNDS = ['light', 'muted', 'brand', 'dark'] as const;
export type StdBackground = (typeof STD_BACKGROUNDS)[number];

// Full class strings (not built at runtime) so Tailwind can see them. The colours come from the theme's
// blue-* scale, which each site remaps in site/theme.css, so a demo re-skins every Std block without touching them.
const BACKGROUND_CLASS: Record<StdBackground, string> = {
  light: 'bg-white text-blue-950',
  muted: 'bg-blue-50 text-blue-950',
  brand: 'bg-blue-800 text-white',
  dark: 'bg-blue-950 text-white',
};

/** The editor's background choice. `fallback` is the block's own default (a CTA band defaults to brand). */
export function backgroundOf(settings: StdSettings, fallback: StdBackground = 'light'): StdBackground {
  return choice(settings, 'background', STD_BACKGROUNDS, fallback);
}

export function backgroundClass(background: StdBackground): string {
  return BACKGROUND_CLASS[background];
}

/** True for the backgrounds where text and controls switch to light colours. */
export function isDark(background: StdBackground): boolean {
  return background === 'brand' || background === 'dark';
}

// Cards and tiles sitting on a section background. Translucent white on the dark ones so the section colour shows through.
const SURFACE_CLASS: Record<StdBackground, string> = {
  light: 'bg-blue-50 border border-blue-100',
  muted: 'bg-white border border-blue-100',
  brand: 'bg-white/10 border border-white/20',
  dark: 'bg-white/5 border border-white/15',
};

export function surfaceClass(background: StdBackground): string {
  return SURFACE_CLASS[background];
}

/** Supporting text colour (a step down from the main text colour of the section). */
export function mutedText(onDark: boolean): string {
  return onDark ? 'text-white/80' : 'text-blue-950/75';
}

/** Accent colour for eyebrows, tags and text links. */
export function accentText(onDark: boolean): string {
  return onDark ? 'text-blue-200' : 'text-blue-800';
}

/**
 * The `background` style setting. Every Std display template spreads this, so the setting name and its four
 * choices never differ between blocks. Never rename or remove a choice: sites store the value. `fallback` only
 * moves the "(Default)" label to the block's own default.
 */
export function backgroundSetting(sortOrder = 10, fallback: StdBackground = 'light') {
  const label = (key: StdBackground, name: string) => (key === fallback ? `${name} (Default)` : name);
  return {
    background: {
      displayName: 'Background',
      editor: 'select',
      sortOrder,
      choices: {
        light: { displayName: label('light', 'Light'), sortOrder: 10 },
        muted: { displayName: label('muted', 'Muted'), sortOrder: 20 },
        brand: { displayName: label('brand', 'Brand'), sortOrder: 30 },
        dark: { displayName: label('dark', 'Dark'), sortOrder: 40 },
      },
    },
  };
}

// -- Columns ---------------------------------------------------------------------------------------

export const STD_COLUMNS = ['col2', 'col3', 'col4'] as const;
export type StdColumns = (typeof STD_COLUMNS)[number];

// Mobile is always one column.
const COLUMNS_CLASS: Record<StdColumns, string> = {
  col2: 'md:grid-cols-2',
  col3: 'md:grid-cols-2 lg:grid-cols-3',
  col4: 'sm:grid-cols-2 lg:grid-cols-4',
};

export function columnsOf(settings: StdSettings): StdColumns {
  return choice(settings, 'columns', STD_COLUMNS, 'col3');
}

export function columnsClass(columns: StdColumns): string {
  return COLUMNS_CLASS[columns];
}

/** The `columns` style setting, for blocks that lay items out in a grid. */
export function columnsSetting(sortOrder = 20) {
  return {
    columns: {
      displayName: 'Columns',
      editor: 'select',
      sortOrder,
      choices: {
        col2: { displayName: '2 columns', sortOrder: 10 },
        col3: { displayName: '3 columns (Default)', sortOrder: 20 },
        col4: { displayName: '4 columns', sortOrder: 30 },
      },
    },
  };
}

// -- Alignment -------------------------------------------------------------------------------------

export const STD_ALIGNS = ['left', 'center'] as const;
export type StdAlign = (typeof STD_ALIGNS)[number];

export function alignOf(settings: StdSettings, fallback: StdAlign = 'left'): StdAlign {
  return choice(settings, 'align', STD_ALIGNS, fallback);
}

/** The `align` style setting (text alignment of a block's header and items). */
export function alignSetting(sortOrder = 30, fallback: StdAlign = 'left') {
  const label = (key: StdAlign, name: string) => (key === fallback ? `${name} (Default)` : name);
  return {
    align: {
      displayName: 'Alignment',
      editor: 'select',
      sortOrder,
      choices: {
        left: { displayName: label('left', 'Left'), sortOrder: 10 },
        center: { displayName: label('center', 'Centered'), sortOrder: 20 },
      },
    },
  };
}
