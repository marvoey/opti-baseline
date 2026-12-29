/**
 * Optimizely Feature Experimentation (FX) settings, read from the environment. See .env.example.
 *
 * FX is optional: without OPTIMIZELY_FX_SDK_KEY this returns null and the app behaves exactly as it does
 * without FX (no visitor cookie, no SDK, no Graph variation queries, every personalized slot shows its
 * default variant). Pure: no imports, so proxy.ts and the tests can use it.
 */
export type FxConfig = {
  /** The SDK key of ONE FX environment (Development locally, Production on the live deployment). */
  sdkKey: string;
  /** Only for an FX environment set to "secure": the datafile access token. */
  datafileAccessToken?: string;
};

type EnvLike = Record<string, string | undefined>;

const clean = (value: string | undefined): string | undefined => value?.trim() || undefined;

export function readFxConfig(env: EnvLike = process.env): FxConfig | null {
  const sdkKey = clean(env.OPTIMIZELY_FX_SDK_KEY);
  if (!sdkKey) return null;
  return {
    sdkKey,
    datafileAccessToken: clean(env.OPTIMIZELY_FX_DATAFILE_ACCESS_TOKEN),
  };
}

/**
 * What the preview panel needs to create flags in Feature Experimentation (lib/fx/management.ts). Separate
 * from FxConfig: the SDK key lets the site READ decisions, this token lets the panel WRITE to the FX project.
 */
export type FxManageConfig = {
  /** A personal access token (Optimizely profile > API Access). A secret: server only. */
  apiToken: string;
  /** The FX project's numeric ID. */
  projectId: string;
  /** The one environment the panel creates and starts tests in. Default "development". */
  environment: string;
};

const ENV_KEY = /^[A-Za-z0-9_-]+$/;

export function readFxManageConfig(env: EnvLike = process.env): FxManageConfig | null {
  const apiToken = clean(env.OPTIMIZELY_FX_API_TOKEN);
  const projectId = clean(env.OPTIMIZELY_FX_PROJECT_ID);
  const environment = clean(env.OPTIMIZELY_FX_MANAGE_ENVIRONMENT) ?? 'development';
  if (!apiToken || !projectId || !/^\d+$/.test(projectId) || !ENV_KEY.test(environment)) return null;
  return { apiToken, projectId, environment };
}

/** What stops readFxManageConfig from returning settings, in words (shown by the preview panel). */
export function fxManageProblems(env: EnvLike = process.env): string[] {
  const problems: string[] = [];
  if (!clean(env.OPTIMIZELY_FX_API_TOKEN)) problems.push('OPTIMIZELY_FX_API_TOKEN is empty');
  const projectId = clean(env.OPTIMIZELY_FX_PROJECT_ID);
  if (!projectId) problems.push('OPTIMIZELY_FX_PROJECT_ID is empty');
  else if (!/^\d+$/.test(projectId)) problems.push('OPTIMIZELY_FX_PROJECT_ID must be the number from the FX project URL');
  const environment = clean(env.OPTIMIZELY_FX_MANAGE_ENVIRONMENT);
  if (environment && !ENV_KEY.test(environment)) {
    problems.push('OPTIMIZELY_FX_MANAGE_ENVIRONMENT may only hold letters, digits, "-" and "_"');
  }
  return problems;
}
