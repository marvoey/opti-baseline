/**
 * Create and publish shared content block items from a JSON seed file.
 *
 * Usage:
 *   node seed/scripts/seed-blocks.mjs <path-to-seed.json> [--container=<key>]
 *   npm run seed:richtextblocks
 *
 * Flags:
 *   --container=<key>   Override the container key from the seed file or env.
 *
 * Seed file format:
 *   {
 *     "container": "<container-key>",
 *     "contentType": "RichTextBlock",
 *     "locale": "en",
 *     "items": [
 *       { "displayName": "...", "properties": { ... } }
 *     ]
 *   }
 *
 * Required env vars (add to .env):
 *   OPTIMIZELY_CMS_CLIENT_ID
 *   OPTIMIZELY_CMS_CLIENT_SECRET
 *   OPTIMIZELY_CMS_API_URL   (optional, defaults to https://api.cms.optimizely.com)
 */

import { readFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');

if (
  (!process.env.OPTIMIZELY_CMS_CLIENT_ID || !process.env.OPTIMIZELY_CMS_CLIENT_SECRET) &&
  typeof process.loadEnvFile === 'function'
) {
  try {
    process.loadEnvFile(join(ROOT, '.env'));
  } catch {
    // No .env file — continue with whatever is already in process.env.
  }
}

const DEFAULT_GATEWAY = 'https://api.cms.optimizely.com';

const containerArg = process.argv.find((a) => a.startsWith('--container='))?.split('=')[1];

function apiBase() {
  return (process.env.OPTIMIZELY_CMS_API_URL || DEFAULT_GATEWAY).replace(/\/$/, '');
}

function readCredentials() {
  const clientId = process.env.OPTIMIZELY_CMS_CLIENT_ID?.trim();
  const clientSecret = process.env.OPTIMIZELY_CMS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error(
      'Set OPTIMIZELY_CMS_CLIENT_ID and OPTIMIZELY_CMS_CLIENT_SECRET in .env\n' +
        '(create an API Client in CMS admin → Settings → API Clients).',
    );
  }
  return { clientId, clientSecret };
}

async function getAccessToken(base, clientId, clientSecret) {
  const res = await fetch(`${base}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
  });
  if (!res.ok) throw new Error(`Token request failed (${res.status}). Check credentials.`);
  const data = await res.json();
  if (!data.access_token) throw new Error('Token endpoint returned no access_token.');
  return data.access_token;
}

async function createBlock(base, token, containerKey, contentType, locale, item) {
  const body = {
    contentType,
    container: containerKey,
    initialVersion: {
      displayName: item.displayName,
      locale,
      properties: {},
    },
  };

  const res = await fetch(`${base}/v1/content`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      'cms-skip-validation': '*',
      prefer: 'return=representation',
    },
    body: JSON.stringify(body),
  });

  if (res.status === 409) return { existed: true };
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`POST /content failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  const key = data.key;
  const version = data.initialVersion?.version ?? data.version;
  if (!key || version == null) throw new Error('POST /content response missing key or version.');
  return { key, version, existed: false };
}

async function patchProperties(base, token, key, version, properties) {
  const res = await fetch(`${base}/v1/content/${encodeURIComponent(key)}/versions/${version}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/merge-patch+json',
      authorization: `Bearer ${token}`,
      'cms-skip-validation': '*',
    },
    body: JSON.stringify({ properties }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`PATCH properties failed (${res.status}): ${text}`);
  }
}

async function publishVersion(base, token, key, version) {
  const res = await fetch(`${base}/v1/content/${encodeURIComponent(key)}/versions/${version}:publish`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    let body = {};
    try { body = await res.json(); } catch { }
    const details = body.errors?.map((e) => e.detail).filter(Boolean).join('; ');
    throw new Error(`Publish failed (${res.status})${details ? `: ${details}` : ''}`);
  }
}

// ---------------------------------------------------------------------------

const filePath = process.argv[2];
if (!filePath) {
  console.error('Usage: node seed/scripts/seed-blocks.mjs <path-to-seed.json> [--container=<key>]');
  process.exit(1);
}

let seed;
try {
  seed = JSON.parse(readFileSync(resolve(process.cwd(), filePath), 'utf8'));
} catch (err) {
  console.error(`Could not read seed file: ${err.message}`);
  process.exit(1);
}

if (!Array.isArray(seed.items) || !seed.contentType) {
  console.error('Seed file must have "contentType" and "items" fields.');
  process.exit(1);
}

const containerKey = containerArg ?? seed.container;
if (!containerKey) {
  console.error('No container key. Set "container" in the seed file or pass --container=<key>.');
  process.exit(1);
}

async function main() {
  const cred = readCredentials();
  const base = apiBase();

  console.log('Authenticating…');
  const token = await getAccessToken(base, cred.clientId, cred.clientSecret);

  const locale = seed.locale ?? 'en';
  let created = 0;
  let skipped = 0;

  for (const item of seed.items) {
    process.stdout.write(`  "${item.displayName}"… `);

    const result = await createBlock(base, token, containerKey, seed.contentType, locale, item);

    if (result.existed) {
      console.log('skipped (already exists)');
      skipped++;
      continue;
    }

    await patchProperties(base, token, result.key, result.version, item.properties);
    await publishVersion(base, token, result.key, result.version);
    console.log(`done (${result.key})`);
    created++;
  }

  console.log(`\nFinished. Created: ${created}, Skipped: ${skipped}.`);
}

main().catch((err) => {
  console.error(`\nFailed: ${err.message}`);
  process.exit(1);
});
