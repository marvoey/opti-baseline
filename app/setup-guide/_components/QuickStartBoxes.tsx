'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import s from '../setup-guide.module.css';
import { FACILITATOR } from '../_lib/contact';
import { CopyButton } from './controls';
import { useGuide } from './GuideProvider';
import { useToolsReady } from './readiness';
import { Card } from './ui';

/** Windows readers on WSL (the advanced route) are not served by the Quick start: its steps and tick boxes are for PowerShell. */
function useUnsupportedTerminal() {
  const { os, winMode } = useGuide();
  return os === 'win' && winMode === 'wsl';
}

/**
 * The end of the Quick start: stays locked until every tick box in Steps 1–6 is ticked, so nobody carries on to the
 * Demo Manager with a tool missing. The same boxes feed the full guide's progress, so nothing is ticked twice.
 */
export function ToolsGate() {
  const { total, left, ready, nextStep } = useToolsReady();
  const unsupported = useUnsupportedTerminal();

  if (unsupported) {
    return (
      <Card id="gate">
        <h2>Switch to PowerShell first</h2>
        <p>
          The Quick start is for <b>PowerShell</b> on Windows. Use the <b>Windows terminal</b> switch at the top of the
          page to choose <b>PowerShell</b>.
        </p>
      </Card>
    );
  }

  if (ready) {
    return (
      <Card id="gate" className={s.recap}>
        <h2>Your laptop is ready ✓</h2>
        <p>All the tools are installed and checked. Next you’ll download the Demo Manager, which does the rest of the setup.</p>
        <Link className={s.primaryLink} href="/setup-guide#manager">
          Continue: set up the Demo Manager →
        </Link>
      </Card>
    );
  }

  return (
    <Card id="gate" className={s.recap}>
      <h2>Almost there</h2>
      <p>
        Tick every box above to unlock the next part. This makes sure each tool really works before you go on.
      </p>
      <button type="button" className={s.primaryButton} disabled>
        Continue: set up the Demo Manager →
      </button>
      <p className={s.lockNote}>
        {left} of {total} boxes left to tick. <a href={nextStep ? `#s${nextStep}` : '#s1'}>Go to Step {nextStep ?? 1}</a>
      </p>
    </Card>
  );
}

/**
 * "Stuck?": a block of plain details (computer, terminal, how far they got) the reader can copy and send. It holds no
 * names, passwords or keys. The last line of defence for a reader who can’t fix a step themselves.
 */
export function HelpBox() {
  const { os, winMode, shell } = useGuide();
  const { total, left, nextStep } = useToolsReady();

  const computer = os === 'mac' ? `macOS (${shell})` : winMode === 'wsl' ? 'Windows (WSL)' : 'Windows (PowerShell)';
  const text = [
    'Setup guide, Quick start: help request',
    `Computer: ${computer}`,
    `Tick boxes done: ${total - left} of ${total}`,
    nextStep === null ? 'Stuck at: nothing, all steps are ticked' : `Stuck at: Step ${nextStep}`,
  ].join('\n');

  return (
    <Card id="stuck">
      <h2>Stuck? Here’s what to do</h2>
      <ol>
        <li>
          <b>Run the final check</b> from Step 6 (even if it shows errors) and take a screenshot of the terminal.
        </li>
        <li>
          <b>Copy your details</b> with the button below. They hold no passwords or keys.
        </li>
        <li>
          <b>Send both</b> to {FACILITATOR}, and say which step you’re on and what you see on screen.
        </li>
      </ol>
      <div className={s.code}>
        <div className={s.codeLabel}>Your details</div>
        <CopyButton text={text} />
        <pre>
          <code>{text}</code>
        </pre>
      </div>
      <p className={s.what}>
        If a step asks for administrator approval and you can’t give it, or an install is blocked by your laptop’s
        settings, contact IT at <a href="mailto:IT@optimizely.com">IT@optimizely.com</a> instead.
      </p>
    </Card>
  );
}

/**
 * The quick start only has PowerShell instructions on Windows. If the saved choice is WSL, every Windows block would be
 * hidden and the steps would look empty, so switch to PowerShell while this page is open.
 */
export function UsePowerShell() {
  const { os, winMode, setWinMode } = useGuide();
  useEffect(() => {
    if (os === 'win' && winMode === 'wsl') setWinMode('native');
  }, [os, winMode, setWinMode]);
  return null;
}
