'use client';

import { useState, type FormEvent } from 'react';

/**
 * Email sign-up form for the [SGE] Sign-up Form block (cms/SgeSignupForm.tsx).
 * Lives here, not in cms/, because it needs client-side state to show the thank-you
 * message, and cms/*.tsx files must stay free of client-only code.
 *
 * DEMO BEHAVIOUR: submitting only shows the thank-you message. The address is not
 * sent anywhere. To connect a real service (email platform, Optimizely Data Platform,
 * a form endpoint), post `new FormData(event.currentTarget)` inside `onSubmit` below
 * before calling `setSent(true)`.
 *
 * All visible text and all styling come in as props from the block, so nothing a
 * visitor reads is typed in this file.
 */
export default function SgeSignupFormClient({
  label,
  ariaLabel,
  buttonLabel,
  successMessage,
  labelClassName,
  inputClassName,
  buttonClassName,
  successClassName,
}: {
  label: string;
  ariaLabel: string;
  buttonLabel: string;
  successMessage: string;
  labelClassName: string;
  inputClassName: string;
  buttonClassName: string;
  successClassName: string;
}) {
  const [sent, setSent] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  if (sent) {
    return (
      <p role="status" className={successClassName}>
        {successMessage}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        {label ? (
          <label htmlFor="sge-signup-email" className={labelClassName}>
            {label}
          </label>
        ) : null}
        <input
          id="sge-signup-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          // Password managers inject an icon next to inputs before React hydrates, which causes a
          // hydration mismatch. This is a plain contact field, so ask them to leave it alone.
          data-lpignore="true"
          data-1p-ignore
          aria-label={label ? undefined : ariaLabel || undefined}
          className={inputClassName}
        />
      </div>
      <div>
        <button type="submit" className={buttonClassName}>
          {buttonLabel}
        </button>
      </div>
    </form>
  );
}
