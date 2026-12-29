import {
  createForwardingEventProcessor,
  createInstance,
  createPollingProjectConfigManager,
  type Client,
} from '@optimizely/optimizely-sdk';
import { reportWarning } from '@/lib/monitoring';
import { readFxConfig } from './config';

/**
 * The server's one Feature Experimentation client (JavaScript SDK v6). Server only.
 *
 * - The datafile is downloaded once and refreshed every minute in the background, so `decide()` is an
 *   in-memory call with no network round trip.
 * - Events (decisions, conversions) are sent one at a time as they happen (forwarding event processor),
 *   not batched: a serverless function can be frozen before a batch is flushed.
 * - It never blocks a page for long: if the datafile is not there within READY_TIMEOUT_MS, the page
 *   renders its defaults and the next request tries again.
 *
 * Kept on globalThis so `next dev` hot reloads reuse it instead of starting another poller each time.
 */

const READY_TIMEOUT_MS = 1500;
const DATAFILE_REFRESH_MS = 60_000;

type Holder = { sdkKey: string; client: Client | null };
const store = globalThis as typeof globalThis & { __optiFx?: Holder };

function createClient(): Client | null {
  const config = readFxConfig();
  if (!config) return null;
  if (store.__optiFx?.sdkKey === config.sdkKey) return store.__optiFx.client;
  let client: Client | null = null;
  try {
    client = createInstance({
      projectConfigManager: createPollingProjectConfigManager({
        sdkKey: config.sdkKey,
        datafileAccessToken: config.datafileAccessToken,
        autoUpdate: true,
        updateInterval: DATAFILE_REFRESH_MS,
      }),
      eventProcessor: createForwardingEventProcessor(),
    });
  } catch (err) {
    reportWarning('fx.client', err);
  }
  store.__optiFx = { sdkKey: config.sdkKey, client };
  return client;
}

/** The FX client with its datafile loaded, or null (FX not configured, or the datafile is not there yet). */
export async function getReadyFxClient(): Promise<Client | null> {
  const client = createClient();
  if (!client) return null;
  if (client.getOptimizelyConfig()) return client;
  try {
    await client.onReady({ timeout: READY_TIMEOUT_MS });
  } catch (err) {
    reportWarning('fx.ready', err, { timeoutMs: READY_TIMEOUT_MS });
  }
  return client.getOptimizelyConfig() ? client : null;
}
