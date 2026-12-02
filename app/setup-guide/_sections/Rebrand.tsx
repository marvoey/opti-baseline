import s from '../setup-guide.module.css';
import { Callout, Card } from '../_components/ui';
import RebrandPrompts from '../_components/RebrandPrompts';

/**
 * Rebrand your site, on the Create Custom Demos page after "Set up Mark Desktop": example prompts to paste
 * into Mark so it restyles the demo site to look like a customer's website. The files named in the prompts
 * (app/globals.css, lib/siteConfig.ts) are the project's rebrand points; keep them in step with the project.
 */
export default function Rebrand() {
  return (
    <Card id="rebrand">
      <h2>Rebrand your demo site</h2>
      <div className={s.meta}>About 10 min</div>
      <p>
        Your demo site starts with Optimizely’s look. To make it feel like your customer’s, you can ask Mark to restyle it
        to match their website. Type the customer’s website address below, then paste the prompts into the chat box in Mark
        Desktop, one at a time, in order.
      </p>
      <Callout kind="tip" title="Before you start">
        In Mark Desktop, check that <b>Workspaces</b> shows your demo site’s folder and that your CMS instance is chosen at
        the top right (both from <a href="#mark">Set up Mark Desktop</a>). Mark then only changes your demo site, never the
        main project. Read what Mark says after each prompt. If you don’t like a change, tell Mark: <i>“Undo that last
        change.”</i>
      </Callout>
      <RebrandPrompts />
      <Callout kind="warn" title="Mark can’t always read a website">
        Some websites block automated visitors, or load their content in a way Mark can’t see. If Mark says it couldn’t
        open the address, give it the details yourself: the brand colours as hex codes (for example <code>#0a3d62</code>),
        the font names and the logo file. The customer’s brand guidelines are the best place to find them.
      </Callout>
    </Card>
  );
}
