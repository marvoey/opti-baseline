import {
  FxApiError,
  type FxApi,
  type FxFlagInfo,
  type FxRuleInfo,
  type FxRulesetInfo,
  type FxVariationInfo,
  type JsonPatchOp,
} from '@/lib/fx/management';
import { CMS_VARIATION_VARIABLE } from '@/lib/fx/variant';

/**
 * Feature Experimentation in memory, for the tests of lib/fx. It enforces the rules that matter to the sync:
 * a key can only be created once, a rule can only use variations the flag has, a rule's shares total 10000,
 * and a rule created through the API starts not running. It supports exactly the JSON Patch paths the sync
 * uses and refuses anything else, so a new kind of request cannot slip in unnoticed.
 */

type Flag = {
  variableKeys: string[];
  variations: Map<string, { name: string; value: string | null }>;
  rulesetEnabled: boolean;
  rules: Record<string, FxRuleInfo>;
  priorities: string[];
};

export class FakeFx implements FxApi {
  flags = new Map<string, Flag>();
  /** Every call, as "name:detail", in order. */
  calls: string[] = [];
  /** Make the calls this returns true for fail with a 400. */
  failOn: ((call: string) => boolean) | null = null;

  /** The calls that change something in FX. */
  writes(): string[] {
    return this.calls.filter((call) => !/^(getFlag|listVariations|getRuleset):/.test(call));
  }

  private note(call: string) {
    this.calls.push(call);
    if (this.failOn?.(call)) throw new FxApiError(`FX refused ${call}`, 400);
  }

  private flag(key: string): Flag {
    const flag = this.flags.get(key);
    if (!flag) throw new FxApiError(`There is no flag ${key}`, 404);
    return flag;
  }

  async getFlag(flagKey: string): Promise<FxFlagInfo | null> {
    this.note(`getFlag:${flagKey}`);
    const flag = this.flags.get(flagKey);
    return flag ? { key: flagKey, variableKeys: [...flag.variableKeys] } : null;
  }

  async createFlag(body: Record<string, unknown>): Promise<void> {
    const key = String(body.key);
    this.note(`createFlag:${key}`);
    if (this.flags.has(key)) throw new FxApiError(`The flag ${key} already exists`, 409);
    this.flags.set(key, {
      variableKeys: Object.keys((body.variable_definitions as Record<string, unknown> | undefined) ?? {}),
      variations: new Map([['off', { name: 'Off', value: null }]]),
      rulesetEnabled: false,
      rules: {},
      priorities: [],
    });
  }

  async addVariable(flagKey: string, body: Record<string, unknown>): Promise<void> {
    this.note(`addVariable:${String(body.key)}`);
    this.flag(flagKey).variableKeys.push(String(body.key));
  }

  async listVariations(flagKey: string): Promise<FxVariationInfo[]> {
    this.note(`listVariations:${flagKey}`);
    return [...this.flag(flagKey).variations].map(([key, v]) => ({ key, name: v.name }));
  }

  async createVariation(flagKey: string, body: Record<string, unknown>): Promise<void> {
    const key = String(body.key);
    this.note(`createVariation:${key}`);
    const flag = this.flag(flagKey);
    if (flag.variations.has(key)) throw new FxApiError(`The variation ${key} already exists`, 409);
    if (!flag.variableKeys.includes(CMS_VARIATION_VARIABLE)) throw new FxApiError('The flag has no such variable', 400);
    const variables = body.variables as Record<string, { value: string }> | undefined;
    flag.variations.set(key, { name: String(body.name), value: variables?.[CMS_VARIATION_VARIABLE]?.value ?? null });
  }

  async getRuleset(flagKey: string): Promise<FxRulesetInfo | null> {
    this.note(`getRuleset:${flagKey}`);
    const flag = this.flags.get(flagKey);
    return flag ? { enabled: flag.rulesetEnabled, rules: structuredClone(flag.rules) } : null;
  }

  async patchRuleset(flagKey: string, ops: JsonPatchOp[]): Promise<void> {
    this.note(`patchRuleset:${ops.map((op) => `${op.op} ${op.path}`).join(',')}`);
    const flag = this.flag(flagKey);
    const draft = structuredClone({ rules: flag.rules, priorities: flag.priorities });
    for (const op of ops) {
      const path = op.path.split('/').slice(1);
      const value = op.value as Record<string, unknown> & { percentage_included?: number };
      const rule = path[0] === 'rules' ? draft.rules[path[1]] : undefined;
      if (path[0] === 'rules' && path.length === 2 && op.op === 'add') {
        const variations = (value.variations ?? {}) as Record<string, { percentage_included: number }>;
        draft.rules[path[1]] = {
          key: path[1],
          type: String(value.type),
          enabled: false,
          variations: Object.fromEntries(Object.entries(variations).map(([key, v]) => [key, v.percentage_included])),
        };
      } else if (path[0] === 'rule_priorities' && op.op === 'add') {
        draft.priorities.unshift(String(op.value));
      } else if (rule && path[2] === 'variations' && path.length === 4 && op.op === 'add') {
        rule.variations[path[3]] = Number(value.percentage_included);
      } else if (rule && path[2] === 'variations' && path[4] === 'percentage_included' && op.op === 'replace') {
        if (!(path[3] in rule.variations)) throw new FxApiError(`No variation ${path[3]} in the rule`, 400);
        rule.variations[path[3]] = Number(op.value);
      } else if (rule && path[2] === 'enabled' && op.op === 'replace') {
        rule.enabled = op.value === true;
      } else {
        throw new FxApiError(`FakeFx does not support ${op.op} ${op.path}`, 400);
      }
    }
    for (const rule of Object.values(draft.rules)) {
      const keys = Object.keys(rule.variations);
      const unknown = keys.find((key) => !flag.variations.has(key));
      if (unknown) throw new FxApiError(`The rule uses a variation the flag does not have: ${unknown}`, 400);
      const total = keys.reduce((sum, key) => sum + rule.variations[key], 0);
      if (rule.type === 'a/b' && total !== 10000) throw new FxApiError(`The shares total ${total}, not 10000`, 400);
    }
    flag.rules = draft.rules;
    flag.priorities = draft.priorities;
  }

  async enableRuleset(flagKey: string): Promise<void> {
    this.note(`enableRuleset:${flagKey}`);
    this.flag(flagKey).rulesetEnabled = true;
  }
}
