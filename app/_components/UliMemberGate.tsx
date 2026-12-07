'use client';

import { useEffect, useState, type ReactNode } from 'react';

const STORAGE_KEY = 'uli-demo-member';

/**
 * Member-only gate for library items (DEMO). Non-members see a sign-in panel
 * instead of the full text and file. "Sign in" here only sets a flag in this
 * browser: in production the front end would check the visitor's NetForum /
 * Entra session on the server and never send member-only fields to anyone else
 * (the access level comes from the CMS, in the same API response as the item).
 *
 * Editors in Visual Builder always see the full content, outlined.
 */
export default function UliMemberGate({
  locked,
  editing = false,
  title,
  children,
}: {
  locked: boolean;
  editing?: boolean;
  title: string;
  children: ReactNode;
}) {
  const [member, setMember] = useState(false);

  useEffect(() => {
    try {
      setMember(window.localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      /* storage blocked: stay signed out */
    }
  }, []);

  const toggle = (value: boolean) => {
    setMember(value);
    try {
      if (value) window.localStorage.setItem(STORAGE_KEY, '1');
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  };

  if (!locked) return <>{children}</>;

  if (editing) {
    return (
      <div className="border-2 border-dashed border-uli-green-bright p-5">
        <p className="mb-4 text-sm font-bold uppercase tracking-[0.7px] text-blue-800">
          Members only: visitors who are not signed in see the summary and a sign-in prompt
        </p>
        {children}
      </div>
    );
  }

  if (member) {
    return (
      <div>
        <p className="mb-6 flex flex-wrap items-center gap-3 bg-uli-green-pale px-4 py-3 text-sm text-uli-charcoal">
          <span className="font-bold">Signed in as a ULI member (demo).</span>
          <button type="button" onClick={() => toggle(false)} className="font-bold text-blue-800 underline underline-offset-2">
            Sign out
          </button>
        </p>
        {children}
      </div>
    );
  }

  return (
    <div className="border border-uli-grey bg-uli-grey-light p-8">
      <p className="text-sm font-bold uppercase tracking-[0.7px] text-blue-800">Member exclusive</p>
      <h2 className="uli-type-sm mt-3 text-uli-charcoal">Sign in to read {title || 'this report'}</h2>
      <p className="mt-3 text-uli-slate">
        The full report and download are a benefit of ULI membership. Members can sign in with their ULI account.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => toggle(true)} className="uli-btn bg-blue-800 text-white hover:bg-blue-700">
          Sign in (demo)
        </button>
        <a href="https://uli.org/join-uli/" className="uli-btn border border-blue-800 text-blue-800 hover:bg-blue-50">
          Join ULI
        </a>
      </div>
    </div>
  );
}
