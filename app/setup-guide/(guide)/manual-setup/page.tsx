import type { Metadata } from 'next';
import Link from 'next/link';
import s from '../../setup-guide.module.css';
import Toc, { type TocItem } from '../../_components/Toc';
import { Callout, Card } from '../../_components/ui';
import { recordView } from '../../_lib/recordView';
import ManualSteps from '../../_sections/ManualSteps';
import { EnvReference, GroundRules, Troubleshooting } from '../../_sections/Reference';
import { requireUser } from '@/lib/guide/session';

/** The side contents list: the intro, the five manual steps and the reference sections. */
const TOC_ITEMS: TocItem[] = [
  { href: '#start', label: 'About this page' },
  { href: '#m1', n: 'M1', label: 'Download the project' },
  { href: '#m2', n: 'M2', label: 'Install packages' },
  { href: '#mainenv', label: 'Why the main .env matters' },
  { href: '#m3', n: 'M3', label: 'Add your .env file' },
  { href: '#m4', n: 'M4', label: 'Get your API keys' },
  { href: '#m5', n: 'M5', label: 'Check it works' },
  { href: '#rules', label: 'Ground rules' },
  { href: '#help', label: 'Troubleshooting' },
  { href: '#envref', label: '.env reference' },
];

export const metadata: Metadata = { title: 'Manual setup · Setup guide' };

/**
 * /setup-guide/manual-setup — the guide's old Steps 7 to 11, kept word for word as steps M1 to M5, for readers who want
 * to see how the setup works or can't run the Demo Manager. The main guide (Steps 7 to 11) uses the manager instead.
 * Optional: nothing here counts towards the progress bar (see MANUAL_CHECK_IDS in _lib/checks.ts).
 * The guide's state comes from the shared layout.
 */
export default async function ManualSetupPage() {
  recordView(await requireUser());

  return (
    <div className={s.wrap}>
      <Toc items={TOC_ITEMS} />
      <main className={s.main} id="start">
        <Card className={s.hero}>
          <div>
            <div className={s.eyebrow}>Optional · The long way</div>
            <h1>Manual setup</h1>
            <p className={s.lede}>
              This is what the <b>Demo Manager</b> does for you in Steps 7–10 of the guide, written out as commands. Read it
              to see how things work, or use it if the manager can’t run on your laptop.{' '}
              <b>You don’t need to do anything on this page to finish the guide.</b>
            </p>
            <p>
              <Link href="/setup-guide#manager">← Back to the guide</Link>
            </p>
          </div>
        </Card>

        <Card>
          <h2>What the manager replaces</h2>
          <p>
            You still need Steps 1–6 of the guide first (the tools on your laptop). After that, each step below matches a
            part of the manager:
          </p>
          <table>
            <thead>
              <tr>
                <th>Here</th>
                <th>What it does</th>
                <th>In the guide, the manager…</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <a href="#m1">M1</a>
                </td>
                <td>Downloads the project from GitHub</td>
                <td>
                  <Link href="/setup-guide#s8">Step 8</Link>: <b>Clone the base code</b>
                </td>
              </tr>
              <tr>
                <td>
                  <a href="#m2">M2</a>
                </td>
                <td>Installs the project’s packages</td>
                <td>
                  <Link href="/setup-guide#s10">Step 10</Link>, part a: <b>Install packages</b>
                </td>
              </tr>
              <tr>
                <td>
                  <a href="#m3">M3</a> and <a href="#m4">M4</a>
                </td>
                <td>Makes the <code>.env</code> settings file and puts your CMS keys in it</td>
                <td>
                  <Link href="/setup-guide#s9">Step 9</Link>: the <b>Settings file</b> form
                </td>
              </tr>
              <tr>
                <td>
                  <a href="#m5">M5</a>
                </td>
                <td>Checks the CMS connection, adds the two content types, starts the website</td>
                <td>
                  <Link href="/setup-guide#s10">Step 10</Link>, parts b to d
                </td>
              </tr>
            </tbody>
          </table>
          <Callout kind="warn" title="Use one route or the other">
            Don’t do the same step twice: if the manager already did it, skip it here. The manager expects the base project
            in a folder called <code>000-base-code</code> next to it. If you download it by hand with M1 instead, keep it in
            the same container folder as the manager, and the manager can still find it.
          </Callout>
          <Callout kind="tip" title="Your ticks here are optional">
            The tick boxes on this page are saved to your account, but they don’t count towards your progress on the main
            guide.
          </Callout>
        </Card>

        <ManualSteps />
        <GroundRules />
        <Troubleshooting />
        <EnvReference />
      </main>
    </div>
  );
}
