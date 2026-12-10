import 'server-only';
import { cookies } from 'next/headers';
import type { UserAttributes } from '@optimizely/optimizely-sdk';
import { getOptimizelyClient } from './client';
import { VISITOR_COOKIE, isValidVisitorId } from './visitor';

export type FlagDecision = {
  flagKey: string;
  enabled: boolean;
  variationKey: string | null;
  variables: Record<string, unknown>;
};

/**
 * Decide a Feature Experimentation flag for the current visitor.
 *
 * Reads the visitor cookie, so any route that calls this is rendered dynamically
 * (per request) — keep it off pages you want fully static/ISR-cached.
 *
 * Always resolves: if the SDK is unconfigured/unavailable, the visitor has no
 * valid ID, or the decision throws, it returns the "off" default.
 */
export async function decideFlag(
  flagKey: string,
  attributes?: UserAttributes,
): Promise<FlagDecision> {
  const off: FlagDecision = { flagKey, enabled: false, variationKey: null, variables: {} };

  const visitorId = (await cookies()).get(VISITOR_COOKIE)?.value;
  if (!isValidVisitorId(visitorId)) return off;

  try {
    const client = await getOptimizelyClient();
    if (!client) return off;

    const decision = client.createUserContext(visitorId, attributes).decide(flagKey);
    return {
      flagKey,
      enabled: decision.enabled,
      variationKey: decision.variationKey,
      variables: decision.variables,
    };
  } catch (err) {
    console.warn('[optimizely] decide failed:', err instanceof Error ? err.message : err);
    return off;
  }
}
