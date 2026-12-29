import type { FxFlagInfo, FxRuleInfo, FxRulesetInfo, JsonPatchOp } from './management';
import { CMS_VARIATION_VARIABLE, FX_OFF_VARIATION_KEY, fxVariationKey, pageFlagKey } from './variant';

/**
 * Works out what must be created in Feature Experimentation for a CMS page and its variations. Pure: it gets
 * what the CMS and FX look like now and returns a list of steps (lib/fx/pageFlagSync.ts runs them). Nothing
 * here touches the network, so every rule below is unit tested.
 *
 * Rules:
 *   - Add only. Nothing is renamed, deleted or switched off. Running the plan twice does nothing the second time.
 *   - One flag per page, page_<page key>, with one string variable (cms-saas-content-variation), one FX variation
 *     per CMS variation (the variable carries the exact CMS name) and one A/B rule in ONE environment.
 *   - The rule is created NOT running. Starting it is a separate, deliberate step.
 *   - A flag whose test is RUNNING is not touched at all: changing a running A/B test changes its results. What the
 *     CMS has that FX lacks is reported, and the person stops the test in FX first.
 *   - A flag that already has its own A/B rule is left to the person who made it.
 */

export const PAGE_RULE_KEY = 'cms_page_test';
export const PAGE_RULE_NAME = 'CMS page test';
/** FX counts traffic out of 10000 (10000 = 100%). */
export const PERCENT_TOTAL = 10_000;

export type PageFacts = {
  /** The CMS page key (the same in every language). */
  pageKey: string;
  pageName: string;
  /** The page's path, for the flag's name only. */
  pageUrl: string;
  /** The page's CMS variation names (not the original). */
  cmsVariations: readonly string[];
};

/** What FX holds for the page's flag now. */
export type FxState = {
  /** Null when the flag does not exist. */
  flag: FxFlagInfo | null;
  /** The FX variation keys on the flag. */
  variations: readonly string[];
  /** The ruleset of the environment, null when there is none. */
  ruleset: FxRulesetInfo | null;
};

export type PlanInput = PageFacts & { environment: string; fx: FxState };

export type PlanStep =
  | { kind: 'createFlag'; label: string; body: Record<string, unknown> }
  | { kind: 'addVariable'; label: string; body: Record<string, unknown> }
  | { kind: 'addVariation'; label: string; body: Record<string, unknown> }
  | { kind: 'patchRuleset'; label: string; ops: JsonPatchOp[] };

export type PlanStatus =
  /** The page has no usable key. */
  | 'invalid'
  /** The page has no (usable) CMS variations. */
  | 'noVariations'
  /** There is no FX flag for the page yet. */
  | 'needsCreate'
  /** The flag exists but lacks something the CMS has. */
  | 'needsSync'
  /** Complete, and not running. */
  | 'ready'
  /** A test is running: nothing is changed. */
  | 'running';

export type Plan = {
  status: PlanStatus;
  flagKey: string;
  /** The A/B rule Start turns on: ours, or the one the flag already had. */
  ruleKey: string;
  steps: PlanStep[];
  /** Things the person should know that are not steps. */
  notices: string[];
  /** CMS variation names that are not (yet) in FX: on the flag, or in the rule. */
  missing: string[];
};

/** A JSON Pointer segment (RFC 6901). Our own keys never need it; keys read from FX might. */
export const pointerSegment = (key: string): string => key.replace(/~/g, '~0').replace(/\//g, '~1');

/** n equal shares out of 10000; the last one takes the rounding (3333, 3333, 3334). */
export function equalSplit(n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(PERCENT_TOTAL / n);
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? PERCENT_TOTAL - base * (n - 1) : base));
}

/** True when the shares are equal up to rounding, i.e. nobody tuned them by hand. */
export function isEvenSplit(shares: readonly number[]): boolean {
  return shares.length > 0 && Math.max(...shares) - Math.min(...shares) < shares.length;
}

const percent = (share: number) => `${Math.round(share) / 100}%`;
const quote = (text: string) => `\u201C${text}\u201D`;

function flagName(facts: PageFacts): string {
  const where = facts.pageUrl ? ` (${facts.pageUrl})` : '';
  return `Page: ${facts.pageName || facts.pageKey}${where}`.slice(0, 100);
}

export function planPageFlag(input: PlanInput): Plan {
  const flagKey = pageFlagKey(input.pageKey);
  const steps: PlanStep[] = [];
  const notices: string[] = [];
  const empty = (status: PlanStatus): Plan => ({ status, flagKey, ruleKey: PAGE_RULE_KEY, steps, notices, missing: [] });

  if (!flagKey) {
    notices.push('This page has no usable key, so no FX flag can be named after it.');
    return empty('invalid');
  }

  // 1. Which CMS variations can be mirrored in FX.
  const usable: { cmsName: string; fxKey: string }[] = [];
  for (const raw of input.cmsVariations) {
    const cmsName = raw.trim();
    if (!cmsName || usable.some((u) => u.cmsName === cmsName)) continue;
    const fxKey = fxVariationKey(cmsName);
    if (!fxKey) {
      notices.push(
        `The CMS variation ${quote(cmsName)} is not synced: FX reserves the name "off" for the original page, and a name needs at least one letter or digit.`,
      );
      continue;
    }
    const clash = usable.find((u) => u.fxKey === fxKey);
    if (clash) {
      notices.push(
        `The CMS variation ${quote(cmsName)} is not synced: its FX key ${quote(fxKey)} is the same as ${quote(clash.cmsName)}. Rename one in the CMS.`,
      );
      continue;
    }
    usable.push({ cmsName, fxKey });
  }
  if (!usable.length) return empty('noVariations');

  const { fx } = input;
  const onFlag = new Set(fx.variations);
  const rules = fx.ruleset?.rules ?? {};
  const ours: FxRuleInfo | undefined = rules[PAGE_RULE_KEY];
  const foreign: FxRuleInfo | undefined = ours ? undefined : Object.values(rules).find((rule) => rule.type === 'a/b');
  const active = ours ?? foreign;
  const running = Boolean(fx.flag && active && fx.ruleset?.enabled && active.enabled);
  const wanted = [FX_OFF_VARIATION_KEY, ...usable.map((u) => u.fxKey)];
  const nameOf = (key: string) => usable.find((u) => u.fxKey === key)?.cmsName ?? (key === FX_OFF_VARIATION_KEY ? 'Off' : key);

  // What FX still lacks: not on the flag, or (for our own rule) not in the rule.
  const lacking = usable.filter((u) => !onFlag.has(u.fxKey) || (ours && !(u.fxKey in ours.variations)));
  const missing = fx.flag ? lacking.map((u) => u.cmsName) : usable.map((u) => u.cmsName);

  if (foreign) notices.push(`This flag already has its own A/B rule ${quote(foreign.key)}, so the sync left its rules alone.`);

  // 2. A running test is not touched.
  if (running && active) {
    if (lacking.length) {
      notices.push(
        `FX is missing ${lacking.map((u) => quote(u.cmsName)).join(', ')} and the test ${quote(active.key)} is running. Changing a running A/B test changes its results: stop the test in FX first, or create a new test.`,
      );
    }
    return { status: 'running', flagKey, ruleKey: active.key, steps, notices, missing };
  }

  // 3. The flag and its variable.
  if (!fx.flag) {
    steps.push({
      kind: 'createFlag',
      label: `Create flag ${flagKey} named ${quote(flagName(input))}, with the string variable ${CMS_VARIATION_VARIABLE}`,
      body: {
        key: flagKey,
        name: flagName(input),
        description: `Created from the CMS preview. Shows a CMS variation of the page ${input.pageKey}. Each variation's ${CMS_VARIATION_VARIABLE} value is the CMS variation name, exactly.`,
        variable_definitions: {
          [CMS_VARIATION_VARIABLE]: {
            key: CMS_VARIATION_VARIABLE,
            type: 'string',
            default_value: '',
            description: 'The name of the CMS variation to show. Empty: the original page.',
          },
        },
      },
    });
  } else if (!fx.flag.variableKeys.includes(CMS_VARIATION_VARIABLE)) {
    steps.push({
      kind: 'addVariable',
      label: `Add the string variable ${CMS_VARIATION_VARIABLE}`,
      body: {
        key: CMS_VARIATION_VARIABLE,
        type: 'string',
        default_value: '',
        description: 'The name of the CMS variation to show. Empty: the original page.',
      },
    });
  }

  // 4. One FX variation per CMS variation.
  for (const { cmsName, fxKey } of usable) {
    if (onFlag.has(fxKey)) continue;
    steps.push({
      kind: 'addVariation',
      label: `Add variation ${quote(cmsName)}`,
      body: {
        key: fxKey,
        name: cmsName,
        description: `The CMS variation ${quote(cmsName)} of ${input.pageName || input.pageKey}.`,
        variables: { [CMS_VARIATION_VARIABLE]: { value: cmsName } },
      },
    });
  }

  // 5. The A/B rule (not running).
  if (!active) {
    const shares = equalSplit(wanted.length);
    const variations = Object.fromEntries(
      wanted.map((key, i) => [key, { key, name: nameOf(key), percentage_included: shares[i] }]),
    );
    steps.push({
      kind: 'patchRuleset',
      label: `Add A/B rule ${quote(PAGE_RULE_KEY)} in ${input.environment}, not started: ${wanted
        .map((key, i) => `${key} ${percent(shares[i])}`)
        .join(', ')}`,
      ops: [
        {
          op: 'add',
          path: `/rules/${pointerSegment(PAGE_RULE_KEY)}`,
          value: {
            key: PAGE_RULE_KEY,
            name: PAGE_RULE_NAME,
            type: 'a/b',
            distribution_mode: 'manual',
            percentage_included: PERCENT_TOTAL,
            metrics: [],
            variations,
            audience_conditions: [],
          },
        },
        // An experiment has to be the first rule of a flag that has several.
        { op: 'add', path: '/rule_priorities/0', value: PAGE_RULE_KEY },
      ],
    });
  } else if (ours) {
    const absent = wanted.filter((key) => !(key in ours.variations));
    if (absent.length) {
      const existing = Object.entries(ours.variations);
      const even = isEvenSplit(existing.map(([, share]) => share));
      const finalKeys = [...existing.map(([key]) => key), ...absent];
      const shares = even ? equalSplit(finalKeys.length) : null;
      const shareOf = (key: string) => (shares ? shares[finalKeys.indexOf(key)] : 0);
      const ops: JsonPatchOp[] = [];
      if (shares) {
        for (const [key] of existing) {
          ops.push({
            op: 'replace',
            path: `/rules/${pointerSegment(PAGE_RULE_KEY)}/variations/${pointerSegment(key)}/percentage_included`,
            value: shareOf(key),
          });
        }
      }
      for (const key of absent) {
        ops.push({
          op: 'add',
          path: `/rules/${pointerSegment(PAGE_RULE_KEY)}/variations/${pointerSegment(key)}`,
          value: { key, name: nameOf(key), percentage_included: shareOf(key) },
        });
      }
      steps.push({
        kind: 'patchRuleset',
        label: `Add ${absent.map(quote).join(', ')} to the rule ${quote(PAGE_RULE_KEY)}${shares ? ' (traffic split equally again)' : ' with 0% of the traffic'}`,
        ops,
      });
      if (!shares) {
        notices.push(
          `${absent.map(quote).join(', ')} will be added with 0% of the traffic, because the split of the rule was changed by hand. Set its share in FX.`,
        );
      }
    }
  }

  const status: PlanStatus = !fx.flag ? 'needsCreate' : steps.length ? 'needsSync' : 'ready';
  return { status, flagKey, ruleKey: active?.key ?? PAGE_RULE_KEY, steps, notices, missing };
}
