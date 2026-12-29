import { FxApiError, type FxApi } from './management';
import { planPageFlag, pointerSegment, type FxState, type PageFacts, type Plan } from './pageFlagPlan';
import { pageFlagKey } from './variant';

/**
 * Runs the plan of lib/fx/pageFlagPlan.ts against Feature Experimentation. Server only.
 *
 * The preview panel calls these today; a CMS webhook can call the same functions later. Each one is safe to
 * repeat: syncing a page that is already in FX does nothing, and a sync that stopped at an error carries on
 * where it stopped the next time.
 */

export type StepResult = { label: string; ok: boolean; message?: string };

export const messageOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** What FX holds for the page's flag: nothing when the flag does not exist. */
export async function readFxState(api: FxApi, pageKey: string): Promise<FxState> {
  const flagKey = pageFlagKey(pageKey);
  const flag = flagKey ? await api.getFlag(flagKey) : null;
  if (!flag) return { flag: null, variations: [], ruleset: null };
  const [variations, ruleset] = await Promise.all([api.listVariations(flagKey), api.getRuleset(flagKey)]);
  return { flag, variations: variations.map((v) => v.key), ruleset };
}

/** Read FX and work out the plan. No writes. */
export async function inspectPageFlag(api: FxApi, facts: PageFacts, environment: string): Promise<Plan> {
  return planPageFlag({ ...facts, environment, fx: await readFxState(api, facts.pageKey) });
}

/** Run the plan's steps in order and stop at the first error. */
export async function applyPlan(api: FxApi, plan: Plan): Promise<StepResult[]> {
  const results: StepResult[] = [];
  for (const step of plan.steps) {
    try {
      switch (step.kind) {
        case 'createFlag':
          await api.createFlag(step.body);
          break;
        case 'addVariable':
          await api.addVariable(plan.flagKey, step.body);
          break;
        case 'addVariation':
          await api.createVariation(plan.flagKey, step.body);
          break;
        case 'patchRuleset':
          await api.patchRuleset(plan.flagKey, step.ops);
          break;
      }
      results.push({ label: step.label, ok: true });
    } catch (err) {
      results.push({ label: step.label, ok: false, message: messageOf(err) });
      break;
    }
  }
  return results;
}

/**
 * Turn the page's test on: the flag in the environment, then the rule. Only what is not on yet.
 * The flag and its rule must exist (sync first).
 */
export async function startRule(api: FxApi, flagKey: string, ruleKey: string, environment: string): Promise<StepResult[]> {
  const results: StepResult[] = [];
  try {
    const ruleset = await api.getRuleset(flagKey);
    const rule = ruleset?.rules[ruleKey];
    if (!ruleset || !rule) {
      return [{ label: `Find the rule \u201C${ruleKey}\u201D`, ok: false, message: 'The rule is not in FX yet. Click Sync to FX first.' }];
    }
    if (!ruleset.enabled) {
      const label = `Turn the flag on in ${environment}`;
      await api.enableRuleset(flagKey);
      results.push({ label, ok: true });
    }
    if (!rule.enabled) {
      const label = `Start the rule \u201C${ruleKey}\u201D in ${environment}`;
      try {
        await api.patchRuleset(flagKey, [{ op: 'replace', path: `/rules/${pointerSegment(ruleKey)}/enabled`, value: true }]);
        results.push({ label, ok: true });
      } catch (err) {
        results.push({ label, ok: false, message: messageOf(err) });
      }
    }
  } catch (err) {
    const status = err instanceof FxApiError ? ` (${err.status || 'no answer'})` : '';
    results.push({ label: `Start the test in ${environment}${status}`, ok: false, message: messageOf(err) });
  }
  return results;
}
