import s from '../setup-guide.module.css';
import Toc from '../_components/Toc';
import { BeforeYouStart, Hero, TerminalBasics } from '../_sections/Intro';
import PrepSteps from '../_sections/PrepSteps';
import VsCodeTerminal from '../_sections/VsCodeTerminal';
import SessionSteps from '../_sections/SessionSteps';
import Recap from '../_sections/Recap';
import ImprovementNotice from '../_components/ImprovementNotice';
import { EnvReference, GroundRules, Troubleshooting } from '../_sections/Reference';
import { recordView } from '../_lib/recordView';
import { requireUser } from '@/lib/guide/session';

/**
 * /setup-guide — gets a colleague with no development experience from a bare laptop to a
 * running opti-baseline site: Steps 1–6 set up the laptop, Steps 7–10 use the Demo Manager (opti-baseline-mgr) to download the
 * project, connect it to the CMS and run it, and Step 11 installs Mark Desktop. The old by-hand versions of Steps 7–11 are on
 * /setup-guide/manual-setup.
 * The recap after Step 11 leads on to /setup-guide/create-custom-demos, where they create their own site.
 *
 * Sign-in is checked by the layout; every page view is recorded on the person's record after the response has been sent.
 */
export default async function SetupGuidePage() {
  recordView(await requireUser());

  return (
    <div className={s.wrap}>
      <Toc />
      <main className={s.main}>
        <Hero />
        <ImprovementNotice />
        <BeforeYouStart />
        <TerminalBasics />
        <VsCodeTerminal />
        <PrepSteps />
        <SessionSteps />
        <Recap />
        <GroundRules />
        <Troubleshooting />
        <EnvReference />
      </main>
    </div>
  );
}
