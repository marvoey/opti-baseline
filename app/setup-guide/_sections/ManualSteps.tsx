import Link from 'next/link';
import s from '../setup-guide.module.css';
import { Check } from '../_components/controls';
import { FolderInputs, FolderName, FolderTree, CloneCommands } from '../_components/FolderSetup';
import { Callout, Cmd, Example, ModKey, Only, Step, StopKey } from '../_components/ui';
import { FACILITATOR } from '../_lib/contact';
import { REPO_URL, SITE_ACCELERATOR_URL } from '../_lib/repo';
import ApiKeys from './ApiKeys';
import MainEnv from './MainEnv';

/**
 * Manual setup, the long way: steps M1 to M5, with every command typed in the terminal. These are the guide's
 * old Steps 7 to 11, kept word for word. The Demo Manager (opti-baseline-mgr) does the same work with buttons and
 * forms, so the main guide no longer asks anyone to do this. It stays for anyone who wants to see how it works,
 * and as a fallback if the manager can't run. Shown on /setup-guide/manual-setup.
 *
 * Keep in step with the manager (opti-baseline-mgr: lib/base-repo.ts, ConnectPanel.tsx) if the project changes.
 * Their tick boxes (s7, s8-install, s9-env, s10-*, s11a, s11-push, s11b) are optional: see MANUAL_CHECK_IDS.
 */

// Shorthand for the two Windows variants.
const N = { os: 'win', mode: 'native' } as const; // PowerShell (default)
const W = { os: 'win', mode: 'wsl' } as const; // WSL (advanced)

function ManualDownload() {
  return (
    <Step n="M1" title="Download the project" meta="About 2 min">
      <p>
        Now download the project from GitHub. Developers call this <i>cloning</i>.
      </p>
      <h3>What you’re downloading</h3>
      <p>
        The project is called <b>opti-baseline</b>. It lives in a <b>GitHub repository</b> (a <i>repo</i>): an online
        folder that stores a project’s files and their full history. This one holds a ready-made website that shows its
        content from Optimizely CMS (SaaS). It’s the clean starting point for every demo site you’ll build: each demo site you
        create later is its own copy of it, with its own folder and settings.
      </p>
      <p>
        You can look at it any time:{' '}
        <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
          {REPO_URL.replace('https://', '')}
        </a>
        . It’s public, so you don’t need a GitHub account to open it or to download it.
      </p>
      <Callout kind="tip" title="Already know Site Accelerator?">
        Site Accelerator is Optimizely’s demo project, in this repo:{' '}
        <a href={SITE_ACCELERATOR_URL} target="_blank" rel="noopener noreferrer">
          {SITE_ACCELERATOR_URL.replace('https://', '')}
        </a>
        . The code in opti-baseline is different, but it uses the same Next.js base. Once you’re comfortable with this
        process, you can apply the same steps to Site Accelerator if you like. For now, just use opti-baseline.
      </Callout>
      <h3>Choose your folder names</h3>
      <p>
        The tools you’ll use later rely on this folder layout, so it’s worth a minute.
      </p>
      <FolderInputs />
      <FolderTree />
      <ul>
        <li>
          <b>
            <code>
              <FolderName which="container" />
            </code>
          </b>{' '}
          is the one folder that holds everything. The main project goes in it now. Later, every demo site you create gets
          its own folder in it too.
        </li>
        <li>
          <b>
            <code>
              <FolderName which="main" />
            </code>
          </b>{' '}
          is the folder for the main project. Pick a name you won’t use for a customer, because demo sites are created{' '}
          <b>next to this one</b>, not inside it.
        </li>
      </ul>
      <p>
        The commands below use your names. Run these four commands in VS Code’s terminal, in order:
      </p>
      <CloneCommands />
      <ol>
        <li>
          A new VS Code window opens with the project’s files listed on the left. If it asks{' '}
          <i>“Do you trust the authors of the files in this folder?”</i>, click <b>Yes, I trust the authors</b>.
        </li>
        <li>You can close the old VS Code window. Use the new one from now on.</li>
        <li>
          In the new window, open the terminal: <b>Terminal → New Terminal</b> (
          <Link href="/setup-guide#vscode">where is that?</Link>). The prompt should include <code>opti-baseline-main</code>.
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
          thousands of small files and syncing them makes everything slow. <code>
            C:\Users\you\
            <FolderName which="container" />
          </code> is the right
          place.
        </Callout>
        <Callout kind="tip" title="Seeing “code is not recognized”?">
          Close VS Code completely (<b>File → Exit</b>), open it again from the Start menu and open a new terminal. Then
          run the last command again.
        </Callout>
      </Only>
      <Only {...W}>
        <Callout kind="warn" title="Check the bottom-left corner">
          It should still say <b>WSL: Ubuntu</b>. This keeps the project inside Ubuntu, where it runs fast.
        </Callout>
      </Only>
      <Check id="s7" />
    </Step>
  );
}

function ManualInstall() {
  return (
    <Step n="M2" title="Install the project’s packages" meta="2–5 min">
      <p>
        In VS Code’s terminal (the prompt should include <code>opti-baseline-main</code>), run:
      </p>
      <Cmd
        c="yarn install"
        what="Downloads all the building blocks the website needs. It takes 2–5 minutes and prints a lot of text. Leave it alone until it finishes."
      />
      <Example lines={['➤ YN0000: · Yarn 4.14.1', '…', '➤ YN0000: · Done with warnings in 1m 12s']} />
      <ul>
        <li>
          <b>You’re done</b> when the last line says <i>Done</i> (with or without “with warnings”) and the prompt comes
          back.
        </li>
        <li>
          <b>Yellow lines and warnings are normal.</b> Red lines that say <i>error</i> are not, so check{' '}
          <a href="#help">Troubleshooting</a>.
        </li>
        <li>
          A new folder called <code>node_modules</code> appears in the Explorer. Don’t open or change it.
        </li>
        <Only {...N} as="li">
          <b>On some Windows laptops it takes longer</b>, for example when antivirus software checks each new file. Be
          patient and wait for the last line.
        </Only>
      </ul>
      <Check id="s8-install" />
      <Callout kind="ok" title="The project is on your laptop.">
        Your laptop is ready. <a href="#m3">Carry on with step M3</a>, where you’ll set up your settings file and get
        your keys from the CMS.
      </Callout>
    </Step>
  );
}

function ManualEnv() {
  return (
    <Step n="M3" title="Add your .env file" meta="About 3 min">
      <p>
        The <code>.env</code> file holds the passwords that connect your site to Optimizely CMS. The project comes with
        a template called <code>.env.example</code>. It already has the port number and the two content IDs filled in.
        You’ll copy it into your own <code>.env</code> file, then add your private keys in step M4.
      </p>
      <Callout kind="tip" title="This file is the parent of your future sites">
        Later, <code>yarn site:new</code> reads this file to create each of your demo sites in the CMS and to write their
        own <code>.env</code> files. <a href="#mainenv">Read why it matters</a> before you paste.
      </Callout>
      <ol>
        <li>
          In VS Code, look at the file list on the left (called the <b>Explorer</b>). Click once on an empty space{' '}
          <b>below</b> the files, so no folder is highlighted.
        </li>
        <li>
          Move your mouse over the project name at the top of the Explorer (<b>OPTI-BASELINE-MAIN</b>). Click the{' '}
          <b>New File</b> icon that appears (a page with a <b>+</b>).
        </li>
        <li>
          Type <code>.env</code> (with the dot at the start and nothing after it) and press <kbd>Enter</kbd>. An empty
          file opens on the right.
        </li>
        <li>
          Open the template: in the same file list, click <code>.env.example</code> (it sits close to the{' '}
          <code>.env</code> you just made). Click inside its text, select all of it (<ModKey /> <kbd>A</kbd>) and copy it
          (<ModKey /> <kbd>C</kbd>). Don’t type anything in this file.
        </li>
        <li>
          Click the <code>.env</code> tab at the top to go back to your empty file. Click inside it and paste with{' '}
          <ModKey /> <kbd>V</kbd>. Then save with <ModKey /> <kbd>S</kbd>. A white dot on the file’s tab means it isn’t
          saved yet. The dot disappears once it’s saved.
        </li>
        <li>
          Leave the rest of the template as it is. The port number and the two content IDs are already filled in. You’ll
          fill in the empty lines for your private keys in <a href="#m4">step M4</a>.
        </li>
      </ol>
      <p>
        The <code>.env</code> file should sit next to <code>package.json</code> in the list, not inside another folder.
        Its name shows in grey, which is expected: it means the file stays private on your laptop.
      </p>
      <p>To double-check, run:</p>
      <Only unix>
        <Cmd
          c="ls -a"
          what={
            <>
              Lists every file in the project folder, including hidden ones whose names start with a dot. Look for{' '}
              <code>.env</code> in the list.
            </>
          }
        />
      </Only>
      <Only {...N}>
        <Cmd
          c="Get-ChildItem -Force"
          what={
            <>
              Lists every file in the project folder, including hidden ones. Look for <code>.env</code> in the Name
              column.
            </>
          }
        />
      </Only>
      <Only os="mac">
        <Callout kind="tip" title="Can’t see it in Finder?">
          That’s normal. Finder hides files whose names start with a dot. VS Code shows them.
        </Callout>
      </Only>
      <Callout kind="warn" title="Treat your .env like a password">
        Don’t paste its contents into chat, email or screenshots. Only ever type passwords into <code>.env</code>, never
        into <code>.env.example</code>. The template is part of the project and isn’t private, so leave it exactly as it
        is.
      </Callout>
      <Check id="s9-env" />
    </Step>
  );
}

function ManualCheck() {
  return (
    <Step n="M5" title="Check it works" meta="About 10 min">
      <p>
        Three things happen here. You check that your laptop can talk to your CMS. You add the two building blocks the
        project needs to the CMS. Then you start the website.
      </p>

      <h3>a. Check the connection to the CMS</h3>
      <Cmd c="yarn cms:align" what="Compares the project with your CMS. It only reads, and changes nothing." />
      <p>
        On a new CMS, this check <b>ends with a red ✗ and the word “failure”. That’s expected</b>, so don’t worry. It
        means your laptop reached your CMS and signed in. The CMS just doesn’t have the project’s two building blocks
        yet:
      </p>
      <Example
        label="Simplified example of what you’ll see the first time. Don’t type this."
        lines={[
          'cms:align — 2 local type(s) vs https://api.cms.optimizely.com',
          '',
          '  ✗ Page                           MISSING in CMS  → npm run cms:push',
          '  ✗ RichTextBlock                  MISSING in CMS  → npm run cms:push',
          '',
          '  0 in sync · 2 missing · 0 drift · 0 lint error(s) · 0 lint warning(s)',
          '  Fix missing:  npm run cms:push -- --dry   (then without --dry)',
          '',
          '✗ cms:align: 2 failure(s)',
        ]}
      />
      <div className={s.grid}>
        <div>
          <b>What’s missing?</b>Two <i>content types</i>. A content type is a template for one kind of content.{' '}
          <code>Page</code> is a basic web page. <code>RichTextBlock</code> is a block of formatted text.
        </div>
        <div>
          <b>Why are they missing?</b>Your CMS is brand new and empty. The project describes both types in its own
          code (the <code>cms</code> folder). In part b you copy them into your CMS.
        </div>
      </div>
      <ul>
        <li>
          <b>As expected:</b> the only <b>✗</b> lines are <code>Page</code> and <code>RichTextBlock</code>, marked{' '}
          <b>MISSING in CMS</b>. Go on to part b. (The hint says <code>npm run</code>. In this guide we use{' '}
          <code>yarn</code> for the same thing.)
        </li>
        <li>
          <b>Already fine:</b> both lines show <b>✓ in sync</b> and the last line says <b>passed</b>. Your CMS already
          has them. Skip part b.
        </li>
        <li>
          <b>Not working:</b> the output mentions <code>401</code>, <code>403</code>, <i>unauthorized</i> or{' '}
          <i>Missing environment variable</i>. Your keys aren’t right yet. Check them against{' '}
          <a href="#m4">step M4</a>, or see <a href="#help">Troubleshooting</a>.
        </li>
        <li>
          <b>Something else:</b> a red <b>DRIFT</b>, or errors under <b>Lint</b>. Don’t push anything. Check{' '}
          <a href="#help">Troubleshooting</a>, or ask {FACILITATOR}.
        </li>
      </ul>
      <Check id="s11a" />

      <h3>b. Add Page and RichTextBlock to your CMS</h3>
      <p>First, a preview. It shows what would be added and sends nothing:</p>
      <Cmd c="yarn cms:push --dry" what="Lists the content types your CMS is missing. Changes nothing." />
      <Example
        label="Simplified example. Don’t type this."
        lines={[
          'Content types to push (2): [DRY RUN — nothing sent]',
          '  → Page',
          '  → RichTextBlock',
          '',
          'Re-run without --dry to apply.',
        ]}
      />
      <p>
        You might also see a few lines like <i>Content Type Page found in …</i> above the list. That’s normal. Check that
        the list shows <b>exactly</b> <code>Page</code> and <code>RichTextBlock</code>. If it shows anything else, stop and
        tell {FACILITATOR}.
      </p>
      <p>Now add them for real:</p>
      <Cmd
        c="yarn cms:push --allow-main"
        what={
          <>
            Copies the two content types into your CMS. It takes a few seconds. <code>--allow-main</code> unlocks a
            safety lock: the project won’t change a CMS from the main folder unless you add it. You need it only this
            once, to set up your new CMS.
          </>
        }
      />
      <Example
        label="Simplified example. Don’t type this."
        lines={['Content types to push (2):', '  → Page', '  → RichTextBlock', '', 'Uploading…', '', '✓ Upload complete']}
      />
      <Callout kind="warn" title={'Seeing “Refusing to write to the CMS from the baseline branch "main"”?'}>
        You ran it without <code>--allow-main</code>. Nothing was changed. Copy the command above and run it exactly as
        shown.
      </Callout>
      <Callout kind="tip" title="Safe to run twice">
        <code>cms:push</code> only <b>adds</b> content types that are missing. It never changes or deletes anything that’s
        already in your CMS. If you’re not sure it worked, run it again: it says <i>Nothing to push</i>.
      </Callout>

      <h3>c. Check again</h3>
      <Cmd c="yarn cms:align" what="The same check as in part a. This time it should pass." />
      <Example
        label="Simplified example. Don’t type this."
        lines={[
          '  ✓ Page                           in sync',
          '  ✓ RichTextBlock                  in sync',
          '',
          '  2 in sync · 0 missing · 0 drift · 0 lint error(s) · 0 lint warning(s)',
          '✓ cms:align: passed',
        ]}
      />
      <p>
        <b>Working:</b> both lines show <b>✓ in sync</b> and the last line says <b>passed</b>. In the CMS, you can now
        also find them under <b>Settings → Content Types</b>, as <b>Page (v1)</b> and <b>Rich Text (Prose)</b>.
      </p>
      <Check id="s11-push" />

      <h3>d. Start the website on your laptop</h3>
      <Cmd c="yarn dev" what="Starts the website on your laptop. After 10–30 seconds you’ll see a few lines like the example below." />
      <Example lines={['▲ Next.js 16.4.6', '- Local:   http://localhost:3034', '✓ Ready in 3.1s']} />
      <ol>
        <li>
          Open{' '}
          <a href="http://localhost:3034" target="_blank" rel="noopener noreferrer">
            http://localhost:3034
          </a>{' '}
          in your web browser. You can also hold <ModKey /> and click the link in the terminal.
        </li>
        <li>
          The first time, the page can take up to a minute to appear while the terminal shows <i>Compiling…</i>. That’s
          normal.
        </li>
        <li>
          This main copy of the project is intentionally almost empty. A plain page means it works. An error page, or{' '}
          <i>“This site can’t be reached”</i>, means it doesn’t.
        </li>
      </ol>
      <Only {...N}>
        <Callout kind="tip" title="A Windows Firewall window pops up?">
          The first time, Windows may ask whether to let <b>Node.js</b> use the network. The website only needs your own
          laptop, so you can click <b>Cancel</b> or <b>Allow access</b>. Either way it works.
        </Callout>
      </Only>
      <Callout kind="warn" title="This terminal is now busy">
        While the website runs, this terminal won’t show a prompt or accept new commands. That’s normal. Leave it
        running. To run other commands, open a second terminal with the <b>+</b> at the top right of the terminal panel.
      </Callout>
      <p>
        <b>To stop the website</b>, click inside that terminal and press <StopKey /> <kbd>C</kbd>
        <Only os="mac" as="span"> (Control, not Command)</Only>. The prompt comes back.
      </p>
      <Check id="s11b" />
    </Step>
  );
}

export default function ManualSteps() {
  return (
    <>
      <ManualDownload />
      <ManualInstall />
      <MainEnv />
      <ManualEnv />
      <ApiKeys mode="env" />
      <ManualCheck />
    </>
  );
}
