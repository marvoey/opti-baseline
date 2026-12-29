import type { FxManageConfig } from './config';

/**
 * A small client for the Feature Experimentation REST API (https://api.optimizely.com/flags/v1), only the
 * calls the preview panel needs. Server only: it carries the personal access token.
 *
 * Request bodies follow Optimizely's REST API cookbook (create a flag and variables, create variations,
 * create experiment, launch experiment). The response shapes of "fetch a flag" and "fetch a ruleset" are NOT
 * in the docs we could read, so the normalize* functions accept both a map keyed by key and an array, and
 * anything missing reads as empty. FX's own error text is passed on word for word (the token never is).
 */

const BASE_URL = 'https://api.optimizely.com/flags/v1';
const TIMEOUT_MS = 15_000;

export class FxApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'FxApiError';
    this.status = status;
  }
}

/** One operation of an RFC 6902 JSON Patch, as the ruleset endpoint takes it. */
export type JsonPatchOp = { op: 'add' | 'replace' | 'remove'; path: string; value?: unknown };

export type FxFlagInfo = { key: string; variableKeys: string[] };
export type FxVariationInfo = { key: string; name: string };
export type FxRuleInfo = {
  key: string;
  /** "a/b" for an A/B test. */
  type: string;
  enabled: boolean;
  /** Variation key -> share of the rule's traffic, out of 10000. */
  variations: Record<string, number>;
};
export type FxRulesetInfo = { enabled: boolean; rules: Record<string, FxRuleInfo> };

export type FxApi = {
  /** Null when the flag does not exist. */
  getFlag(flagKey: string): Promise<FxFlagInfo | null>;
  createFlag(body: Record<string, unknown>): Promise<void>;
  addVariable(flagKey: string, body: Record<string, unknown>): Promise<void>;
  listVariations(flagKey: string): Promise<FxVariationInfo[]>;
  createVariation(flagKey: string, body: Record<string, unknown>): Promise<void>;
  /** Null when the environment has no ruleset yet. */
  getRuleset(flagKey: string): Promise<FxRulesetInfo | null>;
  patchRuleset(flagKey: string, ops: JsonPatchOp[]): Promise<void>;
  /** Turn the flag on in the environment (POST .../ruleset/enabled). */
  enableRuleset(flagKey: string): Promise<void>;
};

// ---- Normalizing responses -------------------------------------------------------------------------------

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A map keyed by key, or an array of objects that carry their key: both as [key, object] pairs. */
function keyed(value: unknown): [string, Record<string, unknown>][] {
  if (Array.isArray(value)) {
    return value
      .filter(isObject)
      .map((item): [string, Record<string, unknown>] => [String(item.key ?? ''), item])
      .filter(([key]) => key);
  }
  if (isObject(value)) {
    return Object.entries(value)
      .filter((entry): entry is [string, Record<string, unknown>] => isObject(entry[1]))
      .map(([key, item]): [string, Record<string, unknown>] => [key, item]);
  }
  return [];
}

export function normalizeFlag(raw: unknown): FxFlagInfo {
  const flag = isObject(raw) ? raw : {};
  return { key: String(flag.key ?? ''), variableKeys: keyed(flag.variable_definitions).map(([key]) => key) };
}

export function normalizeVariations(raw: unknown): FxVariationInfo[] {
  const list = Array.isArray(raw) ? raw : isObject(raw) ? raw.items : [];
  if (isObject(raw) && Number(raw.total_pages ?? 1) > 1) {
    throw new FxApiError('This flag has more than one page of variations in FX, which the panel does not read yet.', 0);
  }
  return keyed(list).map(([key, item]) => ({ key, name: String(item.name ?? key) }));
}

export function normalizeRuleset(raw: unknown): FxRulesetInfo {
  const ruleset = isObject(raw) ? raw : {};
  const rules: Record<string, FxRuleInfo> = {};
  for (const [key, rule] of keyed(ruleset.rules)) {
    const variations: Record<string, number> = {};
    for (const [variationKey, variation] of keyed(rule.variations)) {
      variations[variationKey] = Number(variation.percentage_included ?? 0);
    }
    rules[key] = { key, type: String(rule.type ?? ''), enabled: rule.enabled === true, variations };
  }
  return { enabled: ruleset.enabled === true, rules };
}

// ---- Errors ------------------------------------------------------------------------------------------------

function describeFailure(status: number, text: string): string {
  let detail = text.trim().slice(0, 300);
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const message = parsed.message ?? parsed.error ?? parsed.detail;
    if (message) detail = typeof message === 'string' ? message : JSON.stringify(message);
  } catch {
    // Not JSON: the trimmed text stays.
  }
  if (status === 401) {
    return 'Feature Experimentation rejected the API token (401). Generate a new personal access token and update OPTIMIZELY_FX_API_TOKEN.';
  }
  if (status === 403) {
    return `Feature Experimentation says this token has no access to the project or environment (403)${detail ? `: ${detail}` : ''}`;
  }
  return `Feature Experimentation answered ${status}${detail ? `: ${detail}` : ''}`;
}

// ---- The client --------------------------------------------------------------------------------------------

export function createFxApi(config: FxManageConfig, fetchImpl: typeof fetch = fetch): FxApi {
  const project = `${BASE_URL}/projects/${encodeURIComponent(config.projectId)}`;
  const flagUrl = (flag: string) => `${project}/flags/${encodeURIComponent(flag)}`;
  const rulesetUrl = (flag: string) =>
    `${flagUrl(flag)}/environments/${encodeURIComponent(config.environment)}/ruleset`;

  /** Null for a 404 when `missingOk`. Anything else that is not a 2xx throws an FxApiError. */
  async function call(method: string, url: string, body?: unknown, missingOk = false): Promise<unknown> {
    let response: Response;
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          Authorization: `Bearer ${config.apiToken}`,
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: 'no-store',
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'TimeoutError' || name === 'AbortError') {
        throw new FxApiError(`Feature Experimentation did not answer within ${TIMEOUT_MS / 1000} seconds.`, 0);
      }
      throw new FxApiError(`Could not reach Feature Experimentation: ${err instanceof Error ? err.message : String(err)}`, 0);
    }
    const text = await response.text();
    if (response.status === 404 && missingOk) return null;
    if (!response.ok) throw new FxApiError(describeFailure(response.status, text), response.status);
    if (!text) return {};
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return {};
    }
  }

  return {
    async getFlag(flagKey) {
      const raw = await call('GET', flagUrl(flagKey), undefined, true);
      return raw === null ? null : normalizeFlag(raw);
    },
    async createFlag(body) {
      await call('POST', `${project}/flags`, body);
    },
    async addVariable(flagKey, body) {
      await call('POST', `${flagUrl(flagKey)}/variable_definitions`, body);
    },
    async listVariations(flagKey) {
      return normalizeVariations(await call('GET', `${flagUrl(flagKey)}/variations`));
    },
    async createVariation(flagKey, body) {
      await call('POST', `${flagUrl(flagKey)}/variations`, body);
    },
    async getRuleset(flagKey) {
      const raw = await call('GET', rulesetUrl(flagKey), undefined, true);
      return raw === null ? null : normalizeRuleset(raw);
    },
    async patchRuleset(flagKey, ops) {
      await call('PATCH', rulesetUrl(flagKey), ops);
    },
    async enableRuleset(flagKey) {
      await call('POST', `${rulesetUrl(flagKey)}/enabled`);
    },
  };
}
