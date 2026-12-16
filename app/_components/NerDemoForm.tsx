'use client';

import { useState, type FormEvent, type ReactNode } from 'react';

/**
 * Demo form for the [NER] Form block (cms/NerFormEmbed.tsx). Fields are rendered on the server
 * and passed in as children; this only intercepts the submit, checks the browser's built-in
 * validation, and swaps the form for the success message. Nothing is sent anywhere.
 * Kept free of next/* imports so the CMS CLI can bundle the block that imports it.
 */
export default function NerDemoForm({
  children,
  submitLabel,
  successMessage,
  dark = false,
}: {
  children: ReactNode;
  submitLabel: string;
  successMessage: string;
  dark?: boolean;
}) {
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (e.currentTarget.reportValidity()) setSent(true);
  };

  if (sent) {
    return (
      <div
        role="status"
        className={`rounded-2xl p-8 text-center text-lg ${dark ? 'bg-white/10 text-white' : 'bg-blue-50 text-blue-950'}`}
      >
        {successMessage}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate={false} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {children}
      <div className="sm:col-span-2">
        <button
          type="submit"
          className={
            'inline-flex min-h-12 w-full items-center justify-center rounded-full border px-7 text-base font-medium transition-colors ' +
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current sm:min-h-14 sm:w-auto ' +
            (dark
              ? 'border-blue-200 bg-blue-200 text-blue-950 hover:bg-blue-100'
              : 'border-blue-950 bg-blue-200 text-blue-950 hover:bg-blue-100')
          }
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
