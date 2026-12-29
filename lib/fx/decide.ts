import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { reportWarning } from '@/lib/monitoring';
import { getReadyFxClient } from './client';
import { pageFlagsFor, variantKeyOf, type FxConfigLike } from './variant';
import { FX_PATH_HEADER, FX_VISITOR_COOKIE, FX_VISITOR_HEADER, isVisitorId } from './visitor';

/**
 * Feature Experimentation decisions for the current request. Server only.
 *
 * Every decision in the app goes through decideVariant(), so getFxUser() below is the only place that
 * knows who the visitor is. Adding ODP later changes getFxUser() (identify the visitor,
 * fetch their real-time segments) and nothing that calls decideVariant().
 *
 * Both functions are cached per request (React cache): generateMetadata, the page and every slot on it
 * share one decision per flag, so the SDK sends one decision event per flag per page view.
 */

export type FxUser = {
  /** The FX user ID: the visitor cookie set by proxy.ts. */
  id: string;
  /** Attributes FX audiences can target. Add more here; name each one the same in the FX project. */
  attributes: { path: string };
};

/** The visitor this request is for, or null (no visitor ID: FX is off, or the route skips proxy.ts, as /preview does). */
export const getFxUser = cache(async (): Promise<FxUser | null> => {
  const requestHeaders = await headers();
  const id = requestHeaders.get(FX_VISITOR_HEADER) ?? (await cookies()).get(FX_VISITOR_COOKIE)?.value;
  if (!isVisitorId(id)) return null;
  return { id, attributes: { path: requestHeaders.get(FX_PATH_HEADER) ?? '' } };
});

/**
 * The flags in the current datafile that can pick one of these CMS variation names (see pageFlagsFor).
 * Empty when FX is off, there is no visitor, or the datafile is not loaded. Never throws.
 */
export async function pageFlags(variationNames: readonly string[], pageKey?: string | null): Promise<string[]> {
  try {
    if (!variationNames.length || !(await getFxUser())) return [];
    const client = await getReadyFxClient();
    return pageFlagsFor(client?.getOptimizelyConfig() as FxConfigLike | null | undefined, variationNames, pageKey);
  } catch (err) {
    reportWarning('fx.pageFlags', err);
    return [];
  }
}

/**
 * The CMS variation key the flag picks for this visitor, or null for "show the default". Never throws:
 * any problem (FX not configured, datafile not loaded, unknown flag) means the default.
 */
export const decideVariant = cache(async (flagKey: string): Promise<string | null> => {
  try {
    const user = await getFxUser();
    if (!user) return null;
    const client = await getReadyFxClient();
    if (!client) return null;
    return variantKeyOf(client.createUserContext(user.id, user.attributes).decide(flagKey));
  } catch (err) {
    reportWarning('fx.decide', err, { flag: flagKey });
    return null;
  }
});
