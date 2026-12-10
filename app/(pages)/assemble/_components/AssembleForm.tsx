'use client';

import { useState } from 'react';
import type { TaxonomyFilters } from '@/lib/cms/fetchByTaxonomy';

type Step = 'idle' | 'loading' | 'done' | 'error';

export function AssembleForm({ filters }: { filters: TaxonomyFilters }) {
  const [step,  setStep]  = useState<Step>('idle');
  const [url,   setUrl]   = useState('');
  const [error, setError] = useState('');

  async function handleAssemble() {
    setStep('loading');
    setError('');
    try {
      const res = await fetch('/api/assemble', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          productCategory: filters.productCategory || undefined,
          makerAttribute:  filters.makerAttribute  || undefined,
          recognition:     filters.recognition     || undefined,
          event:           filters.event           || undefined,
        }),
      });
      const data = await res.json() as { ok: boolean; url?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Assembly failed');
        setStep('error');
        return;
      }
      setUrl(data.url ?? '/');
      setStep('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStep('error');
    }
  }

  if (step === 'done') {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-green-700 dark:text-green-400">
          Published at <span className="font-mono">{url}</span>
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
        >
          View page ↗
        </a>
      </div>
    );
  }

  if (step === 'error') {
    return (
      <div className="flex items-center gap-3">
        <span className="max-w-sm truncate font-mono text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
        <button
          onClick={() => setStep('idle')}
          className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        >
          ← Try again
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleAssemble}
      disabled={step === 'loading'}
      className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-60"
    >
      {step === 'loading' ? 'Assembling…' : 'Assemble this page in CMS →'}
    </button>
  );
}
