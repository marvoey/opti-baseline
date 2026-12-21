import type { Metadata } from 'next';
import s from '../../setup-guide.module.css';
import Toc, { type TocItem } from '../../_components/Toc';
import { HelpBox, ToolsGate } from '../../_components/QuickStartBoxes';
import { recordView } from '../../_lib/recordView';
import { QuickIntro, QuickSteps } from '../../_sections/QuickStart';
import { requireUser } from '@/lib/guide/session';

/** The side contents list: the six steps, the gate and the help box. */
const TOC_ITEMS: TocItem[] = [
  { href: '#start', label: 'Before you start' },
  { href: '#s1', n: 1, label: 'Set up your terminal' },
  { href: '#s2', n: 2, label: 'Install VS Code' },
  { href: '#s3', n: 3, label: 'Git' },
  { href: '#s4', n: 4, label: 'Node.js' },
  { href: '#s5', n: 5, label: 'Yarn' },
  { href: '#s6', n: 6, label: 'Final check' },
  { href: '#gate', label: 'Ready to continue' },
  { href: '#stuck', label: 'Stuck? Get help' },
];

export const metadata: Metadata = { title: 'Quick start · Setup guide' };

/**
 * /setup-guide/quick-start — Steps 1–6 of the guide (the tools on the laptop) with no background explanations, for
 * non-technical readers such as Sales Reps. Same tick boxes as the full guide, so progress is shared. Windows
 * (PowerShell) and macOS only. The guide's state comes from the shared layout; the CMS and Demo Manager steps
 * (7 onwards) stay on /setup-guide.
 */
export default async function QuickStartPage() {
  recordView(await requireUser());

  return (
    <div className={s.wrap}>
      <Toc items={TOC_ITEMS} />
      <main className={s.main}>
        <QuickIntro />
        <QuickSteps />
        <ToolsGate />
        <HelpBox />
      </main>
    </div>
  );
}
