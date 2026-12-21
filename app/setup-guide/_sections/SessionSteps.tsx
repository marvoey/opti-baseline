import Link from 'next/link';
import s from '../setup-guide.module.css';
import { Check } from '../_components/controls';
import { CloneManagerCommands, FolderInputs, ManagerFolderTree } from '../_components/FolderSetup';
import { Callout, Card, Cmd, Example, ModKey, Only, Step, StopKey } from '../_components/ui';
import { FACILITATOR } from '../_lib/contact';
import { MGR_BASE_FOLDER, MGR_FOLDER } from '../_lib/repo';
import ApiKeys from './ApiKeys';
import MarkInstall from './MarkInstall';

/**
 * Steps 7–11: the Demo Manager (opti-baseline-mgr) sets up the project and connects it to the CMS, and Mark Desktop is installed.
 *
 *   7  get the manager        (terminal: clone, yarn install, yarn dev)
 *   8  the base code          (manager: "Clone the base code")
 *   9  API keys               (ApiKeys.tsx, mode "manager": CMS screens, then the manager's Settings file form)
 *   10 packages + CMS         (manager: "Install packages", then the connection panel in ConnectPanel.tsx)
 *   11 Mark Desktop           (MarkInstall.tsx)
 *
 * The button names and messages quoted here come from the manager's source (BaseRepoStatus, CloneButton, EnvForm,
 * EnvFilePanel, InstallPanel, ConnectPanel). Keep them in step if the manager's wording changes.
 * The old, by-hand versions of Steps 7–11 live in ManualSteps.tsx (page /setup-guide/manual-setup).
 */

const N = { os: 'win', mode: 'native' } as const; // PowerShell (default)
const W = { os: 'win', mode: 'wsl' } as const; // WSL (advanced)

function ManagerIntro() {
  return (
    <Card id="manager" className={s.connect}>
      <div className={s.eyebrow}>Steps 7–11</div>
      <h2>Next: let the Demo Manager set up your project</h2>
      <p>
        If you’ve ticked everything up to Step 6, your laptop is ready. From here on, a small app called the{' '}
        <b>Demo Manager</b> does most of the work. It runs on your laptop and opens in your web browser, so you click
        buttons and fill in a form instead of typing commands. These steps need private keys from the CMS, so take your
        time and don’t share the keys with anyone.
      </p>
      <h3>In these steps you’ll</h3>
      <ol start={7}>
        <li>download the Demo Manager and open it</li>
        <li>let it download the base project (the clean starting point for every demo)</li>
        <li>get your API keys from the CMS and paste them into the manager</li>
        <li>let it install the project, check the connection, add the project’s two content types to your CMS and start the website</li>
        <li>install Mark Desktop</li>
      </ol>
      <Callout kind="tip" title="Before you start">
        Check you can sign in to your CMS with your Optimizely account. Step 9 needs <b>administrator access</b> there, so
        if you can’t find the API Keys page, ask your CMS administrator to give you that access first. Nothing else is
        needed from anyone: every value is on this page or in your own CMS.
      </Callout>
      <Callout kind="tip" title="Want to see what the manager does for you?">
        Everything the manager does is also written out as terminal commands, step by step, on the{' '}
        <Link href="/setup-guide/manual-setup">manual setup page</Link>. You don’t need it to finish this guide. It’s
        there if you’re curious how things work, or as a fallback if the manager can’t run on your laptop.
      </Callout>
    </Card>
  );
}

function GetManager() {
  return (
    <Step n={7} title="Get the Demo Manager" meta="About 10 min">
      <p>
        The <b>Demo Manager</b> is a small app that runs on your laptop. You open it in your browser and use it to set up
        your project, connect it to the CMS and, later, create and run your customer demo sites. Downloading it is the one
        part of the setup that still needs the terminal.
      </p>
      <h3>Choose your folder</h3>
      <p>
        Everything you create goes in one <b>container folder</b>. Pick a name, or keep the suggestion. The names inside it
        are fixed, because the manager looks for them.
      </p>
      <FolderInputs only={['container']} />
      <ManagerFolderTree />
      <p>Run these four commands in VS Code’s terminal, in order:</p>
      <CloneManagerCommands />
      <ol>
        <li>
          A new VS Code window opens with the manager’s files listed on the left. If it asks{' '}
          <i>“Do you trust the authors of the files in this folder?”</i>, click <b>Yes, I trust the authors</b>.
        </li>
        <li>You can close the old VS Code window. Use the new one from now on.</li>
        <li>
          In the new window, open the terminal: <b>Terminal → New Terminal</b> (<a href="#vscode">where is that?</a>). The
          prompt should include <code>{MGR_FOLDER}</code>.
        </li>
      </ol>
      <Only os="mac">
        <Callout kind="tip" title="Seeing “code: command not found”?">
          Redo the “Shell Command” part of Step 2, then try the last command again.
        </Callout>
      </Only>
      <Only {...N}>
        <Callout kind="warn" title="Keep it out of OneDrive">
          Don’t move this folder into <b>Documents</b>, <b>Desktop</b> or anywhere OneDrive syncs. The project has
          thousands of small files and syncing them makes everything slow. A folder directly in your user folder is the
          right place.
        </Callout>
        <Callout kind="tip" title="Seeing “code is not recognized”?">
          Close VS Code completely (<b>File → Exit</b>), open it again from the Start menu and open a new terminal. Then
          run the last command again.
        </Callout>
      </Only>
      <Only {...W}>
        <Callout kind="warn" title="Check the bottom-left corner">
          It should still say <b>WSL: Ubuntu</b>. This keeps the manager inside Ubuntu, where it runs fast.
        </Callout>
      </Only>

      <h3>Install and start the manager</h3>
      <p>In the new window’s terminal, run:</p>
      <Cmd
        c="yarn install"
        what="Downloads the building blocks the manager needs. It takes 1–3 minutes and prints a lot of text. Leave it alone until it finishes."
      />
      <Example lines={['➤ YN0000: · Yarn 4.19.0', '…', '➤ YN0000: · Done with warnings in 48s']} />
      <p>
        It’s done when the last line says <i>Done</i> (with or without “with warnings”) and the prompt comes back. Yellow
        lines are normal. Red lines that say <i>error</i> are not: check <a href="#help">Troubleshooting</a>. Then start
        the manager:
      </p>
      <Cmd c="yarn dev" what="Starts the Demo Manager on your laptop. After 10–30 seconds you’ll see a few lines like the example below." />
      <Example
        label="Simplified example. The number after “localhost:” can be different on your laptop. Don’t type this."
        lines={['▲ Next.js 16.5.3', '- Local:   http://localhost:3000', '✓ Ready in 2.4s']}
      />
      <ol>
        <li>
          Open the address shown after <b>Local:</b> in your web browser. You can also hold <ModKey /> and click it in the
          terminal.
        </li>
        <li>
          The first time, the page can take up to a minute to appear while the terminal shows <i>Compiling…</i>. That’s
          normal.
        </li>
        <li>
          You’ll see the Demo Manager. On a fresh laptop it says <b>The base code isn’t on this computer yet</b>. That’s
          expected: you fix it in Step 8.
        </li>
      </ol>
      <Callout kind="warn" title="This terminal is now busy">
        While the manager runs, this terminal won’t show a prompt or accept new commands. That’s normal. Leave it running
        for the rest of the setup. If you need the terminal, open a second one with the <b>+</b> at the top right of the
        terminal panel.
      </Callout>
      <Callout kind="tip" title="Coming back later?">
        To open the manager another day, open the <code>{MGR_FOLDER}</code> folder in VS Code, open a terminal and run{' '}
        <code>yarn dev</code> again. To stop it, click inside its terminal and press <StopKey /> <kbd>C</kbd>
        <Only os="mac" as="span"> (Control, not Command)</Only>.
      </Callout>
      <Check id="s7-mgr" />
    </Step>
  );
}

function BaseCode() {
  return (
    <Step n={8} title="Download the base project" meta="About 3 min">
      <p>
        The manager needs one clean copy of the project, called the <b>base code</b>. Every demo site you build later
        starts from it, and nobody builds a customer demo in it. The manager checks whether it’s there and downloads it
        for you.
      </p>
      <ol>
        <li>
          In the manager (your browser tab), find the card <b>The base code isn’t on this computer yet</b>. It says where
          the base code is expected: a folder called <code>{MGR_BASE_FOLDER}</code> next to the manager.
        </li>
        <li>
          Click <b>Clone the base code</b>. This can take a minute. Keep the page open.
        </li>
        <li>
          When it’s done, the card turns into a slim green banner that says <b>Your base code is ready</b>.
        </li>
      </ol>
      <Callout kind="tip" title="The clone didn’t work?">
        The manager says so in plain words. The usual cause is a VPN that blocks GitHub: switch it off and click the button
        again. Nothing is changed when a clone fails.
      </Callout>
      <Callout kind="tip" title="What did that button just do?">
        It ran <code>git clone</code> for the opti-baseline project into the <code>{MGR_BASE_FOLDER}</code> folder. The{' '}
        <Link href="/setup-guide/manual-setup">manual setup page</Link> shows the same step by hand.
      </Callout>
      <p>
        Right below the banner, the manager now shows a form called <b>Settings file</b>. That’s Step 9. Leave it as it is
        for now.
      </p>
      <Check id="s8-base" />
    </Step>
  );
}

function ConnectInManager() {
  return (
    <Step n={10} title="Install, connect and run" meta="About 10 min">
      <p>
        With the settings saved, the rest happens on the same manager page, one part at a time. Three things happen here.
        The manager installs the project’s packages. It checks that your laptop can talk to your CMS and adds the two
        building blocks the project needs. Then you start the website.
      </p>

      <h3>a. Install the packages</h3>
      <p>
        Click <b>Install packages</b>. It takes 2–5 minutes and shows a lot of text. Yellow warnings are normal. It’s done
        when the output ends with <i>Done</i> and the card says <b>The project’s packages are installed</b>.
      </p>
      <Only {...N}>
        <Callout kind="tip" title="Slow on Windows?">
          On some Windows laptops it takes longer, for example when antivirus software checks each new file. Be patient and
          wait for the last line.
        </Callout>
      </Only>
      <Check id="s10-packages" />

      <h3>b. Check the connection to the CMS</h3>
      <p>
        As soon as the packages are in, the manager checks your CMS by itself. The check only reads and changes nothing. You
        can run it again any time with <b>Check the connection</b>. Read what it says:
      </p>
      <ul>
        <li>
          <b>As expected on a new CMS:</b> “Connected. Your CMS is just missing Page and RichTextBlock.” Go on to part c.
        </li>
        <li>
          <b>Already fine:</b> “Connected, and your CMS already has Page and RichTextBlock.” Skip part c and go to part d.
        </li>
        <li>
          <b>Not working:</b> “The CMS didn’t accept your keys.” A value is wrong or missing. Open <b>Details and edit</b>{' '}
          on the <b>Settings file</b> banner and fix it. Also check that your key has all six rights on <b>Root</b> (Step
          9), or see <a href="#help">Troubleshooting</a>.
        </li>
        <li>
          <b>Something else:</b> “Something unexpected came up.” Don’t add anything to the CMS. Open the output and ask{' '}
          {FACILITATOR}.
        </li>
      </ul>

      <h3>c. Add Page and RichTextBlock to your CMS</h3>
      <div className={s.grid}>
        <div>
          <b>What’s missing?</b>Two <i>content types</i>. A content type is a template for one kind of content.{' '}
          <code>Page</code> is a basic web page. <code>RichTextBlock</code> is a block of formatted text.
        </div>
        <div>
          <b>Why are they missing?</b>Your CMS is brand new and empty. The project describes both types in its own code,
          and the manager copies them into your CMS.
        </div>
      </div>
      <ol>
        <li>
          Click <b>Preview</b>. It lists what would be added and sends nothing. It should say it lists exactly{' '}
          <code>Page</code> and <code>RichTextBlock</code>. If it says it lists something else, stop and tell {FACILITATOR}.
        </li>
        <li>
          Click <b>Add them to the CMS</b>. It’s only available after a good preview. It takes a few seconds, and it only{' '}
          <b>adds</b> types that are missing: it never changes or deletes anything already in your CMS.
        </li>
        <li>
          Click <b>Check again</b>. It should now say the CMS is connected and <b>Page and RichTextBlock are in sync</b>. In
          the CMS you can also find them under <b>Settings → Content Types</b>, as <b>Page (v1)</b> and{' '}
          <b>Rich Text (Prose)</b>.
        </li>
      </ol>
      <Callout kind="tip" title="Safe to run twice">
        If you’re not sure it worked, run the preview again: it says <i>Nothing to add</i> once they’re in.
      </Callout>
      <Callout kind="ok" title="The page changed? That’s good news.">
        As soon as the manager confirms the connection, its home page turns into the <b>Demos</b> dashboard. The setup
        steps don’t go away: they’re all under <b>Setup</b> in the manager’s top menu, and the connection part shows as{' '}
        <b>Connected to your CMS</b>.
      </Callout>
      <Check id="s10-connect" />

      <h3>d. Start the website</h3>
      <p>
        In the manager’s top menu, click <b>Setup</b>. Open <b>Connected to your CMS</b> (click <b>Options</b>), find part d
        and click <b>Start the website</b>. It starts the base project’s website on your laptop, and a link appears next to
        the button. Open it. The first page can take up to a minute to appear. This main copy of the project is
        intentionally almost empty: a plain page means it works. An error page, or{' '}
        <i>“This site can’t be reached”</i>, means it doesn’t.
      </p>
      <Only {...N}>
        <Callout kind="tip" title="A Windows Firewall window pops up?">
          The first time, Windows may ask whether to let <b>Node.js</b> use the network. The website only needs your own
          laptop, so you can click <b>Cancel</b> or <b>Allow access</b>. Either way it works.
        </Callout>
      </Only>
      <p>
        When you’re done, click <b>Stop the website</b>. The <b>Demos</b> dashboard is where you’ll create your demo sites
        later.
      </p>
      <Check id="s10-site" />
      <Callout kind="ok" title="That’s the setup done.">
        Your laptop is connected to your CMS. Only Mark Desktop is left: <a href="#s11">carry on with Step 11</a>.
      </Callout>
    </Step>
  );
}

export default function SessionSteps() {
  return (
    <>
      <ManagerIntro />
      <GetManager />
      <BaseCode />
      <ApiKeys />
      <ConnectInManager />
      <MarkInstall />
    </>
  );
}
