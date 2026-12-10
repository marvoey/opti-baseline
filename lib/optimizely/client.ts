import 'server-only';
import {
  createInstance,
  createPollingProjectConfigManager,
  createForwardingEventProcessor,
  type Client,
} from '@optimizely/optimizely-sdk';

/**
 * Server-side Optimizely Feature Experimentation client (one per server process).
 *
 * OPTIMIZELY_FEATURE_SDK_KEY is deliberately NOT prefixed NEXT_PUBLIC_: decisions are made
 * on the server, so the key never ships to the browser. `server-only` makes the
 * build fail if a Client Component ever imports this file.
 *
 * - Datafile: fetched from Optimizely's CDN and refreshed in the background.
 * - Events: the forwarding processor sends each impression immediately. The batch
 *   processor buffers in memory, which loses events when a serverless instance is
 *   frozen between requests.
 */

const READY_TIMEOUT_MS = 2000;

type OnReadyResult = { success: boolean; reason?: string };

const globalForOptimizely = globalThis as unknown as {
  __optimizelyClient?: Client;
};

function create(sdkKey: string): Client {
  return createInstance({
    projectConfigManager: createPollingProjectConfigManager({
      sdkKey,
      autoUpdate: true,
      updateInterval: 5 * 60 * 1000,
    }),
    eventProcessor: createForwardingEventProcessor(),
  });
}

/**
 * Returns a ready client, or null when the SDK key is unset or the datafile could
 * not be loaded in time. Callers must treat null as "use the default experience"
 * (fail closed) — an Optimizely outage must never break page rendering.
 */
export async function getOptimizelyClient(): Promise<Client | null> {
  const sdkKey = process.env.OPTIMIZELY_FEATURE_SDK_KEY?.trim();
  if (!sdkKey) return null;

  // Cached on globalThis so dev-mode HMR doesn't spawn a new poller per reload.
  const client = (globalForOptimizely.__optimizelyClient ??= create(sdkKey));

  // The SDK types onReady() as Promise<unknown> and doesn't export its result type.
  const result = (await client.onReady({ timeout: READY_TIMEOUT_MS })) as OnReadyResult;
  if (!result.success) {
    // Log the reason only — never the SDK key.
    console.warn('[optimizely] client not ready:', result.reason);
    return null;
  }
  return client;
}
