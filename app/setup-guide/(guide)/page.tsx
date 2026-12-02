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
 * running opti-baseline site: Steps 1–8 set up the laptop, Steps 9–12 connect the project to the CMS, run it and install Mark Desktop.
 * The recap after Step 12 leads on to /setup-guide/create-custom-demos, where they create their own site.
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
