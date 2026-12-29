import type { PreviewParams } from '@optimizely/cms-sdk';
import type { CmsContent } from '@/lib/cms/content';
import { fxManageProblems, type FxManageConfig } from './config';
import type { FxApi } from './management';
import { type Plan, type PlanStatus } from './pageFlagPlan';
import { applyPlan, inspectPageFlag, messageOf, startRule, type StepResult } from './pageFlagSync';

/**
 * What the buttons in the CMS preview do (app/preview/actions.ts calls runPreviewAction). Server only.
 *
 * /preview is a public URL and these actions write to the FX project, so before anything else the action
 * fetches the preview again with the CMS's preview token: Graph refuses a missing or wrong token, so only
 * someone in a live CMS preview session gets through. The action then works on the page that fetch returned,
 * never on a key the browser names on its own. Dependencies are passed in so every refusal is unit tested.
 */

export type PreviewFlagAction = 'inspect' | 'sync' | 'start';

/** The CMS preview parameters the page was opened with (all strings; the browser sends them back). */
export type PreviewActionParams = { key: string; ver: string; loc: string; ctx: string; preview_token: string };

/** The content types that can have variations (pages). Blocks and media never get an FX test. */
export const PAGE_TYPENAMES: readonly string[] = ['BlankExperience', 'Page'];
export const isPageTypename = (typename: string | null | undefined): boolean => PAGE_TYPENAMES.includes(typename ?? '');

export type PanelResult = {
  ok: boolean;
  /** The error (ok false) or a short note (ok true). */
  message?: string;
  status?: PlanStatus;
  flagKey?: string;
  environment?: string;
  /** The CMS variations looked at, drafts included. */
  variations?: string[];
  /** Of those: only in a draft, so visitors cannot see them until they are published. */
  draftOnly?: string[];
  /** CMS variations FX does not have yet. */
  missing?: string[];
  notices?: string[];
  /** What a click would do (the plan's step labels). */
  planned?: string[];
  /** What the click did, step by step. */
  steps?: StepResult[];
  /** False: the site is not asking FX yet (OPTIMIZELY_FX_SDK_KEY is empty). */
  sdkKeySet: boolean;
};

export type PreviewFlagDeps = {
  manage: FxManageConfig | null;
  sdkKeySet: boolean;
  getPreview: (params: PreviewParams) => Promise<CmsContent>;
  getVariationNames: (pageKey: string) => Promise<string[]>;
  makeApi: (config: FxManageConfig) => FxApi;
};

const normalizeKey = (key: string | null | undefined): string => (key ?? '').trim().toLowerCase().replace(/-/g, '');

export async function runPreviewAction(
  action: PreviewFlagAction,
  rawParams: PreviewActionParams,
  deps: PreviewFlagDeps,
): Promise<PanelResult> {
  const { sdkKeySet } = deps;
  const refuse = (message: string): PanelResult => ({ ok: false, message, sdkKeySet });

  if (!deps.manage) {
    const problems = fxManageProblems().join('; ');
    return refuse(`FX management is not set up${problems ? `: ${problems}` : ''}. See .env.example.`);
  }
  const { manage } = deps;

  const params: PreviewParams = {
    key: String(rawParams?.key ?? '').trim(),
    ver: String(rawParams?.ver ?? '').trim(),
    loc: String(rawParams?.loc ?? '').trim(),
    ctx: String(rawParams?.ctx ?? '').trim(),
    preview_token: String(rawParams?.preview_token ?? '').trim(),
  };
  if (!params.key || !params.ver || !params.preview_token) {
    return refuse('Open this page from the CMS preview: the preview key, version and token are missing.');
  }

  let content: CmsContent;
  try {
    content = await deps.getPreview(params);
  } catch {
    return refuse('The CMS did not accept this preview session. Reload the preview from the CMS and try again.');
  }
  const pageKey = normalizeKey(content._metadata?.key);
  if (!pageKey || pageKey !== normalizeKey(params.key)) return refuse('The preview does not match the page it was opened for.');
  if (!isPageTypename(content.__typename)) return refuse('Only pages can have an FX test, not blocks or media.');

  let published: string[];
  try {
    published = await deps.getVariationNames(pageKey);
  } catch (err) {
    return refuse(`Could not read the page's variations from Optimizely Graph: ${messageOf(err)}`);
  }
  // The variation being previewed counts even when it is a draft: that is usually what the editor is looking at.
  const previewing = content._metadata?.variation?.trim() || '';
  const draftOnly = previewing && !published.includes(previewing) ? [previewing] : [];
  const names = [...published, ...draftOnly];

  const facts = {
    pageKey,
    pageName: content._metadata?.displayName?.trim() || '',
    pageUrl: content._metadata?.url?.default?.trim() || '',
    cmsVariations: names,
  };
  const api = deps.makeApi(manage);
  const view = (plan: Plan, extra: Partial<PanelResult> = {}): PanelResult => ({
    ok: true,
    status: plan.status,
    flagKey: plan.flagKey,
    environment: manage.environment,
    variations: names,
    draftOnly,
    missing: plan.missing,
    notices: plan.notices,
    planned: plan.steps.map((step) => step.label),
    sdkKeySet,
    ...extra,
  });

  try {
    const plan = await inspectPageFlag(api, facts, manage.environment);
    if (action === 'inspect') return view(plan);

    if (action === 'sync') {
      const steps = await applyPlan(api, plan);
      const failed = steps.find((s) => !s.ok);
      // Show where things stand now, whether or not every step worked.
      const after = await inspectPageFlag(api, facts, manage.environment).catch(() => plan);
      return view(after, { ok: !failed, message: failed?.message, steps });
    }

    // start
    if (plan.status === 'running') return view(plan, { message: 'The test is already running.' });
    if (plan.status !== 'ready') return view(plan, { ok: false, message: 'Sync the page to FX before starting the test.' });
    const steps = await startRule(api, plan.flagKey, plan.ruleKey, manage.environment);
    const failed = steps.find((s) => !s.ok);
    const after = await inspectPageFlag(api, facts, manage.environment).catch(() => plan);
    return view(after, { ok: !failed, message: failed?.message, steps });
  } catch (err) {
    return refuse(messageOf(err));
  }
}
