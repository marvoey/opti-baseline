import type { ReactNode } from 'react';
import { headers } from 'next/headers';
import s from '../setup-guide.module.css';
import { GuideRoot } from '../_components/controls';
import { GuideProvider } from '../_components/GuideProvider';
import TopBar from '../_components/TopBar';
import { isCheckId, type Os } from '../_lib/checks';
import { isFacilitator, requireUser } from '@/lib/guide/session';

/**
 * Shared by the signed-in guide pages (the guide itself, Manual setup and Create Custom Demos).
 *
 * The guide state lives here, above both pages, so it survives moving between them: ticks, the
 * computer and terminal switches, the folder names and the site boxes are not lost, and an
 * unsent save is not dropped when the reader navigates. The person's progress comes from their
 * GuideUser record in the CMS. Sign-in is required: no account, no guide.
 */
export default async function GuideLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();

  // First visit: guess the computer from the browser so the right steps show straight away.
  const guessedOs: Os = /Windows/i.test((await headers()).get('user-agent') ?? '') ? 'win' : 'mac';
  const initial = {
    checks: user.progress.checks.filter(isCheckId),
    os: user.progress.os ?? guessedOs,
    shell: user.progress.shell,
    winMode: user.progress.winMode ?? ('native' as const),
    folders: user.progress.folders,
    site: user.progress.site,
  };

  return (
    <GuideProvider initial={initial}>
      <GuideRoot>
        <a className={s.skip} href="#start">
          Skip to the guide
        </a>
        <TopBar name={user.fullName || user.email} facilitator={isFacilitator(user)} />
        {children}
      </GuideRoot>
    </GuideProvider>
  );
}
