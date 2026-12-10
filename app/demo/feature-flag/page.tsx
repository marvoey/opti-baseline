import type { Metadata } from 'next';
import { decideFlag } from '@/lib/optimizely/decide';

export const metadata: Metadata = {
  title: 'Feature Experimentation demo',
  robots: { index: false },
};

// Replace with a flag key from your Feature Experimentation project.
const DEMO_FLAG_KEY = 'corel_demo_flag';

export default async function FeatureFlagDemoPage() {
  const decision = await decideFlag(DEMO_FLAG_KEY);

  return (
    <main className="site-container py-12">
      <h1 className="text-2xl font-bold">Feature Experimentation demo</h1>
      <dl className="mt-6 space-y-2">
        <div>
          <dt className="font-semibold">Flag key</dt>
          <dd>{decision.flagKey}</dd>
        </div>
        <div>
          <dt className="font-semibold">Enabled</dt>
          <dd>{String(decision.enabled)}</dd>
        </div>
        <div>
          <dt className="font-semibold">Variation</dt>
          <dd>{decision.variationKey ?? 'none (default experience)'}</dd>
        </div>
      </dl>
      {decision.enabled ? (
        <p className="mt-8 rounded border border-green-600 p-4">
          You are seeing the <strong>{decision.variationKey}</strong> experience.
        </p>
      ) : (
        <p className="mt-8 rounded border p-4">
          Default experience — the flag is off, unassigned, or the SDK is not configured.
        </p>
      )}
    </main>
  );
}
