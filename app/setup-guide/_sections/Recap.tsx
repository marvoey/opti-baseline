'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import s from '../setup-guide.module.css';
import { appliesTo, stepOf, TRACKED_CHECK_IDS } from '../_lib/checks';
import { MGR_BASE_FOLDER, MGR_FOLDER } from '../_lib/repo';
import { useGuide } from '../_components/GuideProvider';
import { useReadiness } from '../_components/readiness';
import { Card } from '../_components/ui';

/** Whether every tick box that applies to this reader is ticked for the given step (0 = terminal basics). */
function useStepDone() {
  const { checks, os, winMode } = useGuide();
  return (n: number) => {
    const ids = TRACKED_CHECK_IDS.filter((id) => stepOf(id) === n && appliesTo(id, os, winMode));
    return ids.length > 0 && ids.every((id) => checks.has(id));
  };
}

/**
 * The wrap-up after Step 11: what the reader has set up, in their own terms (their computer, terminal and
 * folder names), with a tick for each part they have finished. The button to "Create Custom Demos" opens when
 * every box is ticked.
 */
export default function Recap() {
  const { os, winMode, shell, folders } = useGuide();
  const { ready, left, nextHref, nextLabel } = useReadiness();
  const done = useStepDone();

  const computer =
    os === 'mac' ? (
      <>macOS, with the <code>{shell}</code> terminal</>
    ) : winMode === 'wsl' ? (
      <>Windows, with Ubuntu (WSL) and the <code>{shell}</code> terminal</>
    ) : (
      <>Windows, with PowerShell</>
    );

  const rows: { step: number; text: ReactNode }[] = [
    { step: 0, text: 'You learned your way around the terminal.' },
    { step: 1, text: <>You prepared your computer: {computer}.</> },
    {
      step: 2,
      text: os === 'win' && winMode === 'native' ? 'You installed VS Code, Git and Node.js.' : 'You installed VS Code.',
    },
    ...(os === 'win' && winMode === 'native'
      ? []
      : [
          { step: 3, text: 'You installed Git.' },
          { step: 4, text: 'You installed Node.js 24.' },
        ]),
    { step: 5, text: 'You installed Yarn.' },
    { step: 6, text: 'You checked that all the tools work together.' },
    {
      step: 7,
      text: (
        <>
          You downloaded the Demo Manager into <code>~/{folders.container}/{MGR_FOLDER}</code> and opened it.
        </>
      ),
    },
    {
      step: 8,
      text: (
        <>
          The manager downloaded the base project into <code>~/{folders.container}/{MGR_BASE_FOLDER}</code>.
        </>
      ),
    },
    { step: 9, text: <>You created your CMS API keys and saved them in the manager’s settings file (<code>.env</code>).</> },
    {
      step: 10,
      text: 'The manager installed the project’s packages, connected it to your CMS, added the missing content types and started the website.',
    },
    { step: 11, text: 'You installed Mark Desktop.' },
  ];

  return (
    <Card id="recap" className={s.recap}>
      <h2>What you’ve done</h2>
      <p>
        That’s the whole setup. Here’s what is now in place on your laptop. A tick means you finished it, so scroll back
        to anything that isn’t ticked yet.
      </p>
      <ul className={s.recapList}>
        {rows.map(({ step, text }) => (
          <li key={step} className={done(step) ? s.recapDone : s.recapTodo}>
            <span className={s.recapMark} aria-hidden="true">
              {done(step) ? '✓' : '○'}
            </span>
            <span>
              <span className={s.srOnly}>{done(step) ? 'Done: ' : 'Not done yet: '}</span>
              {text}
            </span>
          </li>
        ))}
      </ul>
      <p>
        With this in place you can create as many demo sites as you like. Each one gets its own folder, its own settings
        and its own pages in your CMS, and the base project is only ever used as the starting point.
        Curious how it works under the hood? The <Link href="/setup-guide/manual-setup">manual setup page</Link> shows
        every step the manager did for you, as commands.
      </p>
      {ready ? (
        <Link className={s.primaryLink} href="/setup-guide/create-custom-demos">
          Continue: Create Custom Demos →
        </Link>
      ) : (
        <>
          <button type="button" className={s.primaryButton} disabled>
            Continue: Create Custom Demos →
          </button>
          <p className={s.lockNote}>
            {left} {left === 1 ? 'box' : 'boxes'} left to tick. <a href={nextHref}>Go to {nextLabel}</a>
          </p>
        </>
      )}
    </Card>
  );
}
