/**
 * From a Feature Experimentation decision to the CMS content to show. Pure: no imports, so the Std block
 * (cms/StdPersonalized.tsx, bundled by the CMS CLI) can use it through a relative import.
 *
 * One naming rule for both ways of personalizing:
 *   - A page variation (option B): the CMS variation of the page whose name equals the key.
 *   - A personalized slot (option A, StdPersonalized): the variant whose Variation key equals the key.
 *
 * The key comes from the flag variable `cms-saas-content-variation`, the name Optimizely's own CMS (SaaS)
 * integration uses (https://docs.optimizely.com/feature-experimentation/docs/configure-optimizely-cms-saas).
 * A flag without that variable falls back to the FX variation key. Keys are case-sensitive, as in the CMS.
 */

export const CMS_VARIATION_VARIABLE = 'cms-saas-content-variation';

/** Keys that mean "the original / default content" rather than a named variation. Compared case-insensitively. */
const DEFAULT_KEYS = new Set(['', 'default', 'original', 'off']);

export function isDefaultVariantKey(key: string | null | undefined): boolean {
  return DEFAULT_KEYS.has((key ?? '').trim().toLowerCase());
}

/** The parts of an FX `OptimizelyDecision` read here. */
export type FxDecisionLike = {
  enabled: boolean;
  variationKey: string | null;
  variables?: Record<string, unknown>;
};

/** The CMS variation a decision points at, or null for "show the default". A flag that is off is null. */
export function variantKeyOf(decision: FxDecisionLike | null | undefined): string | null {
  if (!decision?.enabled) return null;
  const variable = decision.variables?.[CMS_VARIATION_VARIABLE];
  const key = typeof variable === 'string' && variable.trim() ? variable.trim() : (decision.variationKey ?? '').trim();
  return isDefaultVariantKey(key) ? null : key;
}

/**
 * The slot variant to show for a key: the exact match, else the default variant (Variation key empty,
 * "default" or "original"), else the first one. Undefined only when there are no variants.
 */
export function pickVariant<T extends { VariationKey?: string | null }>(
  variants: readonly T[],
  key: string | null | undefined,
): T | undefined {
  const keyOf = (v: T) => (v.VariationKey ?? '').trim();
  if (key) {
    const hit = variants.find((v) => keyOf(v) === key);
    if (hit) return hit;
  }
  return variants.find((v) => isDefaultVariantKey(keyOf(v))) ?? variants[0];
}

// ---- Names of the objects the preview panel creates in FX (lib/fx/pageFlagSync.ts) ----------------------------

export const PAGE_FLAG_PREFIX = 'page_';
/** FX keys hold letters, digits, "-" and "_", up to 64 characters (docs: Manage flags). */
export const FX_KEY_MAX = 64;
/** FX gives every flag this variation; it is the control of an A/B test, and here it means "the original page". */
export const FX_OFF_VARIATION_KEY = 'off';

/**
 * The key of the FX flag for a CMS page: page_<page key>. Empty when the key is not usable.
 * The CMS page key is the same in every language and survives renames and moves, which a URL does not
 * (an FX flag key cannot be changed once created).
 */
export function pageFlagKey(pageKey: string | null | undefined): string {
  const id = (pageKey ?? '').trim().toLowerCase().replace(/-/g, '');
  return /^[a-z0-9]{8,48}$/.test(id) ? `${PAGE_FLAG_PREFIX}${id}` : '';
}

/**
 * The FX variation key for a CMS variation name: the same letters where FX allows them, "_" in place of the
 * rest. Null for a name with no letter or digit at all, and for "off", which FX reserves.
 */
export function fxVariationKey(cmsName: string): string | null {
  const key = cmsName.trim().replace(/[^A-Za-z0-9_-]/g, '_').slice(0, FX_KEY_MAX);
  if (!/[A-Za-z0-9]/.test(key) || key.toLowerCase() === FX_OFF_VARIATION_KEY) return null;
  return key;
}

/** The parts of the SDK's OptimizelyConfig (the datafile, as the SDK exposes it) read by pageFlagsFor. */
export type FxConfigLike = {
  featuresMap: Record<
    string,
    {
      key: string;
      variablesMap?: Record<string, unknown>;
      experimentRules?: FxRuleLike[];
      deliveryRules?: FxRuleLike[];
    }
  >;
};
type FxRuleLike = { variationsMap?: Record<string, { variablesMap?: Record<string, { value?: string } | undefined> }> };

/**
 * The flags that can show one of a page's CMS variations: every flag that has the
 * `cms-saas-content-variation` variable and, in one of its rules (A/B tests and deliveries), a variation
 * whose value of that variable is one of the page's variation names. Sorted by key, so the order (and
 * which flag wins when two match, see personalizePage) is stable.
 *
 * This is what lets each page have its own flag with its own variation names, with nothing to configure in
 * the app: the names the editor gives the CMS variations ARE the link to Feature Experimentation.
 *
 * A page's own flag, page_<page key> (what the preview panel creates), wins: when the datafile has it, it is
 * the only flag asked, so two pages that reuse a variation name never meet.
 */
export function pageFlagsFor(
  config: FxConfigLike | null | undefined,
  variationNames: readonly string[],
  pageKey?: string | null,
): string[] {
  if (!config || !variationNames.length) return [];
  const own = pageFlagKey(pageKey);
  if (own && config.featuresMap?.[own]) return [own];
  const names = new Set(variationNames);
  const flags: string[] = [];
  for (const flag of Object.values(config.featuresMap ?? {})) {
    if (!flag.variablesMap || !(CMS_VARIATION_VARIABLE in flag.variablesMap)) continue;
    const rules = [...(flag.experimentRules ?? []), ...(flag.deliveryRules ?? [])];
    const matches = rules.some((rule) =>
      Object.values(rule.variationsMap ?? {}).some((variation) => {
        const value = variation.variablesMap?.[CMS_VARIATION_VARIABLE]?.value?.trim();
        return Boolean(value && names.has(value));
      }),
    );
    if (matches) flags.push(flag.key);
  }
  return flags.sort();
}

/** The page variation to show for a key, else the original. Variations are matched on `_metadata.variation`. */
export function pickPageVariation<T extends { _metadata?: { variation?: string | null } }>(
  original: T,
  variations: readonly T[],
  key: string | null | undefined,
): T {
  if (!key) return original;
  return variations.find((v) => v._metadata?.variation === key) ?? original;
}
