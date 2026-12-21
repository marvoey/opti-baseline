import Link from 'next/link';
import s from '../setup-guide.module.css';
import { Check, OsSwitch, ShellSwitch } from '../_components/controls';
import { UsePowerShell } from '../_components/QuickStartBoxes';
import { Callout, Card, Cmd, Cmds, Example, Only, Step } from '../_components/ui';
import { NODE_EXAMPLE, NODE_MAJOR, YARN_VERSION } from '../_lib/versions';
import { NvmCommands, WINGET_FLAGS } from './PrepSteps';

/**
 * Quick start: Steps 1–6 of the guide (the tools on the laptop) for non-technical readers such as Sales Reps, who are
 * not expected to know what a terminal is. Windows (PowerShell) and macOS only: WSL is the advanced route and is not
 * offered here.
 *
 * Every step has the same shape: do one thing, "You should see…" (an example of the result), and "Doesn’t match?" (the
 * most likely fix). There are no background explanations: the full guide has those, and the page links to it.
 *
 * It uses the same tick-box ids as PrepSteps.tsx, so progress is shared with the full guide. Keep the commands and
 * the checks in step with PrepSteps.tsx. Versions come from _lib/versions.ts.
 */

const N = { os: 'win', mode: 'native' } as const; // PowerShell

export function QuickIntro() {
  return (
    <Card id="start">
      <div>
        <div className={s.eyebrow}>Quick start · Part 1 of the setup</div>
        <h1>Set up your laptop</h1>
        <p className={s.lede}>
          Six short steps to install the free tools you need. It takes about <b>30–45 minutes</b>. You can stop at any time:
          your ticks are saved, and you pick up where you left off.
        </p>

        <h3>Your computer</h3>
        <p>We guessed from your browser. If it’s wrong, click the right one:</p>
        <OsSwitch />

        <UsePowerShell />

        <h3>Before you start</h3>
        <ul>
          <li>
            <b>Turn off your VPN</b> if a download fails. Some company VPNs block downloads.
          </li>
          <Only {...N} as="li">
            <b>Say “Yes” to Windows pop-ups.</b> Windows asks <i>“Do you want to allow this app to make changes to your
            device?”</i> a few times. If you can’t click Yes, contact IT@optimizely.com.
          </Only>
          <Only os="mac" as="li">
            <b>One download can take a long time</b> (Step 3, up to 30 minutes). That’s normal. Leave it running.
          </Only>
          <li>
            <b>Keep this page open</b> next to your terminal, and tick each box as you go.
          </li>
        </ul>

        <h3>How each step works</h3>
        <ol>
          <li>
            <b>Do</b> the numbered actions, one at a time. Grey boxes are commands: click <b>Copy</b>, paste, press{' '}
            <kbd>Enter</kbd>.
          </li>
          <li>
            <b>Check</b> your screen against “You should see”.
          </li>
          <li>
            <b>If it doesn’t match</b>, try the fix underneath. Still stuck? <a href="#stuck">Jump to help</a>.
          </li>
        </ol>
      </div>
    </Card>
  );
}

/* ────────────────────────────── Step 1 ────────────────────────────── */

function Step1() {
  return (
    <Step
      n={1}
      title={
        <>
          <Only os="mac" as="span">Check your shell</Only>
          <Only {...N} as="span">Set up PowerShell</Only>
        </>
      }
      meta={
        <>
          <Only os="mac" as="span">2 min</Only>
          <Only {...N} as="span">About 5 min</Only>
        </>
      }
    >
      <Only os="mac">
        <ol>
          <li>
            Press <kbd>Cmd ⌘</kbd> <kbd>Space</kbd>, type <b>Terminal</b> and press <kbd>Enter</kbd>. A window opens.
          </li>
          <li>Click inside it, then run:</li>
        </ol>
        <Cmd c="echo $0" where="Terminal app" />
        <Example label="You should see (one of these)" lines={['-zsh', '-bash']} />
        <ol start={3}>
          <li>Click the one you see:</li>
        </ol>
        <ShellSwitch inline />
        <Callout kind="warn" title="Doesn’t match?">
          If you see <i>“The default interactive shell is now zsh”</i>, your shell is <b>bash</b>: click bash and carry
          on. If you see anything else, <a href="#stuck">get help</a>.
        </Callout>
        <Check id="mac-s1-shell" />
      </Only>

      <Only {...N}>
        <ol>
          <li>
            Click <b>Start</b>, type <b>PowerShell</b> and click <b>Windows PowerShell</b>. A blue or black window opens.
            <br />
            You will see several PowerShell options. Pick the one named exactly <b>Windows PowerShell</b>. Do{' '}
            <b>not</b> pick <i>Windows PowerShell ISE</i>, <i>Windows PowerShell (x86)</i> or <i>PowerShell 7</i>.
          </li>
          <li>Click inside it, then run:</li>
        </ol>
        <Cmd c="winget --version" where="PowerShell" />
        <Example label="You should see" lines={['v1.9.25200']} />
        <Callout kind="warn" title="Says “winget is not recognized”?">
          Open the <b>Microsoft Store</b>, search for <b>App Installer</b> and click <b>Update</b> (or <b>Get</b>). Then open
          a new PowerShell window and run the command again.
        </Callout>
        <Check id="native-s1a" />
        <ol start={3}>
          <li>Run these two commands, one at a time:</li>
        </ol>
        <Cmds
          where="PowerShell"
          items={[
            { c: 'Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force' },
            { c: 'Get-ExecutionPolicy -Scope CurrentUser' },
          ]}
        />
        <Example label="You should see (after the second command)" lines={['RemoteSigned']} />
        <Callout kind="warn" title="An error that says “overridden by a policy”?">
          Your company controls this setting. Contact IT@optimizely.com and ask them to allow <code>RemoteSigned</code> for
          PowerShell. Then run the two commands again.
        </Callout>
        <Check id="native-s1b" />
      </Only>
    </Step>
  );
}

/* ────────────────────────────── Step 2 ────────────────────────────── */

function Step2() {
  return (
    <Step
      n={2}
      title={
        <>
          <Only os="mac" as="span">Install VS Code</Only>
          <Only {...N} as="span">Install VS Code, Git and Node.js</Only>
        </>
      }
      meta="About 10 min"
    >
      <Only os="mac">
        <ol>
          <li>
            Go to{' '}
            <a href="https://code.visualstudio.com/download" target="_blank" rel="noopener noreferrer">
              code.visualstudio.com/download
            </a>{' '}
            and click the big <b>Mac</b> button.
          </li>
          <li>
            Open your <b>Downloads</b> folder. If you see a <code>.zip</code> file, double-click it. Drag{' '}
            <b>Visual Studio Code</b> into your <b>Applications</b> folder.
          </li>
          <li>
            Open <b>Applications</b> and double-click <b>Visual Studio Code</b>. If your Mac asks{' '}
            <i>“Are you sure you want to open it?”</i>, click <b>Open</b>.
          </li>
        </ol>
        <Check id="mac-s2a" />
        <ol start={4}>
          <li>
            In VS Code press <kbd>Cmd ⌘</kbd> <kbd>Shift</kbd> <kbd>P</kbd>, type <b>shell command</b> and click{' '}
            <b>Shell Command: Install ‘code’ command in PATH</b>.
          </li>
        </ol>
        <Example
          label="You should see"
          lines={['Shell command ‘code’ successfully installed in PATH.']}
        />
        <Callout kind="warn" title="Asked for administrator privileges?">
          Click <b>OK</b> and enter your Mac login password.
        </Callout>
        <Check id="mac-s2b" />
        <ol start={5}>
          <li>
            In the menu bar at the very top of the screen, click <b>Terminal → New Terminal</b>. A panel opens at the bottom
            of VS Code. This is your terminal from now on. Click inside it, then run:
          </li>
        </ol>
        <Cmd c="echo $0" />
        <Example label="You should see (the same shell as Step 1)" lines={['/bin/zsh']} />
        <Callout kind="warn" title="Different from Step 1?">
          No problem. Click the shell VS Code shows, so the commands match:
          <ShellSwitch inline />
        </Callout>
        <Check id="mac-s2-shell" />
      </Only>

      <Only {...N}>
        <Callout kind="warn" title="Windows will ask for permission">
          Git and Node.js each open a window asking <i>“Do you want to allow this app to make changes to your device?”</i>{' '}
          Click <b>Yes</b>.
        </Callout>
        <ol>
          <li>
            Go back to the PowerShell window from Step 1 (open a new one if you closed it) and run these three commands,{' '}
            <b>one at a time</b>. Wait for each to finish before the next.
          </li>
        </ol>
        <Cmds
          where="PowerShell"
          items={[
            { c: `winget install --id Microsoft.VisualStudioCode ${WINGET_FLAGS}` },
            { c: `winget install --id Git.Git ${WINGET_FLAGS}` },
            { c: `winget install --id OpenJS.NodeJS.${NODE_MAJOR} ${WINGET_FLAGS}` },
          ]}
        />
        <Example
          label="You should see (after each command)"
          lines={['Downloading https://…', 'Successfully installed']}
        />
        <Callout kind="warn" title="The Node.js command says a newer version is already installed?">
          Open <b>Settings → Apps → Installed apps</b>, uninstall <b>Node.js</b>, then run the Node.js command again.
        </Callout>
        <ol start={2}>
          <li>
            When all three say “Successfully installed”, <b>close the PowerShell window</b>. This matters: it lets new apps
            find the new tools.
          </li>
          <li>
            Click <b>Start</b>, type <b>Visual Studio Code</b> and open it. Close the welcome tab if there is one.
          </li>
          <li>
            In the menu at the top, click <b>Terminal → New Terminal</b>. This is your terminal from now on.
          </li>
        </ol>
        <Check id="native-s2a" />
        <Example label="You should see (at the bottom of VS Code)" lines={['PS C:\\Users\\yourname>']} />
        <Callout kind="warn" title="The line doesn’t start with PS?">
          The terminal is not PowerShell. See the full guide:{' '}
          <Link href="/setup-guide#help">“VS Code’s terminal isn’t PowerShell”</Link>.
        </Callout>
        <Check id="native-s2b" />
      </Only>
    </Step>
  );
}

/* ────────────────────────────── Step 3 ────────────────────────────── */

function Step3() {
  return (
    <Step
      n={3}
      title={
        <>
          <Only os="mac" as="span">Install Git</Only>
          <Only {...N} as="span">Check Git</Only>
        </>
      }
      meta={
        <>
          <Only os="mac" as="span">5–30 min, mostly waiting</Only>
          <Only {...N} as="span">About 1 min</Only>
        </>
      }
    >
      <Only os="mac">
        <ol>
          <li>Click inside VS Code’s terminal and run:</li>
        </ol>
        <Cmd c="xcode-select --install" />
        <ol start={2}>
          <li>
            A window asks to install the <i>command line developer tools</i>. Click <b>Install</b>, then <b>Agree</b>. The
            download takes 5–30 minutes. <b>Leave it running</b> until it says <i>“The software was installed”</i>.
          </li>
          <li>When it’s done, run:</li>
        </ol>
        <Cmd c="git --version" />
        <Example label="You should see (any line starting with “git version”)" lines={['git version 2.39.5 (Apple Git-154)']} />
        <Callout kind="warn" title="No window appeared, and the message says “already installed”?">
          Good news: you already have it. That’s true even if the message includes the word <i>error</i>. Just run{' '}
          <code>git --version</code>.
        </Callout>
        <Check id="mac-s3" />
      </Only>

      <Only {...N}>
        <ol>
          <li>Click inside VS Code’s terminal and run:</li>
        </ol>
        <Cmd c="git --version" />
        <Example label="You should see (any line starting with “git version”)" lines={['git version 2.56.1.windows.1']} />
        <Callout kind="warn" title="Says “git is not recognized”?">
          Close VS Code completely (<b>File → Exit</b>), open it again from the Start menu, open a new terminal (
          <b>Terminal → New Terminal</b>) and run the command again.
        </Callout>
        <Check id="native-s3" />
      </Only>
    </Step>
  );
}

/* ────────────────────────────── Step 4 ────────────────────────────── */

function Step4() {
  return (
    <Step
      n={4}
      title={
        <>
          <Only os="mac" as="span">Install Node.js {NODE_MAJOR}</Only>
          <Only {...N} as="span">Check Node.js {NODE_MAJOR}</Only>
        </>
      }
      meta={
        <>
          <Only os="mac" as="span">About 5 min</Only>
          <Only {...N} as="span">About 1 min</Only>
        </>
      }
    >
      <Only os="mac">
        <ol>
          <li>
            Run these four commands, one at a time. They match your shell (<ShellSwitch inline />).
          </li>
        </ol>
        <NvmCommands />
        <Example label="You should see (after the last one)" lines={['nvm']} />
        <ol start={2}>
          <li>Now run these three:</li>
        </ol>
        <Cmds
          items={[{ c: `nvm install ${NODE_MAJOR}` }, { c: `nvm alias default ${NODE_MAJOR}` }, { c: 'node -v' }]}
        />
        <Example label={`You should see (any number starting with v${NODE_MAJOR}.)`} lines={[NODE_EXAMPLE]} />
      </Only>

      <Only {...N}>
        <ol>
          <li>Click inside VS Code’s terminal and run:</li>
        </ol>
        <Cmd c="node -v" />
        <Example label={`You should see (any number starting with v${NODE_MAJOR}.)`} lines={[NODE_EXAMPLE]} />
        <Callout kind="warn" title="A different number, or “node is not recognized”?">
          <b>Different number:</b> open <b>Settings → Apps → Installed apps</b>, uninstall every <b>Node.js</b>, run the
          Node.js command from Step 2 again, and open a new VS Code window. <b>Not recognized:</b> close VS Code completely
          (<b>File → Exit</b>) and open it again.
        </Callout>
      </Only>
      <Check id="s4" />

      <ol start={3}>
        <li>
          Open a fresh terminal: click the <b>+</b> at the top right of the terminal panel. In it, run{' '}
          <code>node -v</code> again.
        </li>
      </ol>
      <Example label={`You should still see v${NODE_MAJOR}`} lines={[NODE_EXAMPLE]} />
      <Check id="s4b" />
    </Step>
  );
}

/* ────────────────────────────── Step 5 ────────────────────────────── */

function Step5() {
  return (
    <Step
      n={5}
      title="Install Yarn"
      meta={
        <>
          <Only os="mac" as="span">About 2 min</Only>
          <Only {...N} as="span">About 3 min</Only>
        </>
      }
    >
      <Only os="mac">
        <ol>
          <li>In VS Code’s terminal, run these four commands, one at a time:</li>
        </ol>
        <Cmds
          items={[
            { c: 'corepack enable' },
            { c: `corepack install --global yarn@${YARN_VERSION}` },
            { c: 'yarn config set --home nodeLinker node-modules' },
            { c: 'yarn --version' },
          ]}
        />
      </Only>

      <Only {...N}>
        <p>
          <b>Part a: one command in an administrator window</b>
        </p>
        <ol>
          <li>
            Click <b>Start</b> and type <b>PowerShell</b>. Right-click <b>Windows PowerShell</b>, choose{' '}
            <b>Run as administrator</b> and click <b>Yes</b>.
          </li>
          <li>Run this command, then close the window:</li>
        </ol>
        <Cmd c="corepack enable" where="PowerShell (as administrator)" />
        <p>
          <b>Part b: three commands back in VS Code’s terminal</b>
        </p>
        <Cmds
          items={[
            { c: `corepack install --global yarn@${YARN_VERSION}` },
            { c: 'yarn config set --home nodeLinker node-modules' },
            { c: 'yarn --version' },
          ]}
        />
        <Callout kind="warn" title="“yarn is not recognized”, or “running scripts is disabled”?">
          <b>Not recognized:</b> part a didn’t run. Do it again. <b>Scripts disabled:</b> redo the two commands in Step 1.
        </Callout>
      </Only>

      <Example label="You should see (after the last command)" lines={[YARN_VERSION]} />
      <Callout kind="warn" title="Asked “Do you want to continue? [Y/n]”?">
        Type <kbd>Y</kbd> and press <kbd>Enter</kbd>.
      </Callout>
      <Check id="s5" />
    </Step>
  );
}

/* ────────────────────────────── Step 6 ────────────────────────────── */

function Step6() {
  return (
    <Step n={6} title="Final check" meta="1 min">
      <ol>
        <li>Open a fresh terminal (the <b>+</b> at the top right of the terminal panel) and run:</li>
      </ol>
      <Only os="mac">
        <Cmd c="echo $0; git --version; node -v; yarn --version; yarn config get nodeLinker" />
        <Only os="mac" shell="zsh">
          <Example
            label="You should see five lines like these"
            lines={['/bin/zsh', 'git version 2.39.5 (Apple Git-154)', NODE_EXAMPLE, YARN_VERSION, 'node-modules']}
          />
        </Only>
        <Only os="mac" shell="bash">
          <Example
            label="You should see five lines like these"
            lines={['/bin/bash', 'git version 2.39.5 (Apple Git-154)', NODE_EXAMPLE, YARN_VERSION, 'node-modules']}
          />
        </Only>
        <ul>
          <li>Line 1 matches your shell, line 2 starts with <code>git version</code>.</li>
          <li>
            Line 3 starts with <code>v{NODE_MAJOR}.</code>, line 4 is exactly <code>{YARN_VERSION}</code>, line 5 is exactly{' '}
            <code>node-modules</code>.
          </li>
        </ul>
        <Check id="s6" label="All five lines look right" />
      </Only>
      <Only {...N}>
        <Cmd c="git --version; node -v; yarn --version; yarn config get nodeLinker" />
        <Example
          label="You should see four lines like these"
          lines={['git version 2.56.1.windows.1', NODE_EXAMPLE, YARN_VERSION, 'node-modules']}
        />
        <ul>
          <li>Line 1 starts with <code>git version</code>.</li>
          <li>
            Line 2 starts with <code>v{NODE_MAJOR}.</code>, line 3 is exactly <code>{YARN_VERSION}</code>, line 4 is exactly{' '}
            <code>node-modules</code>.
          </li>
        </ul>
        <Check id="s6" label="All four lines look right" />
      </Only>
      <Callout kind="warn" title="A line is wrong?">
        Redo the step it belongs to: Git is Step 3, Node is Step 4, Yarn and the last line are Step 5. Still wrong?{' '}
        <a href="#stuck">Get help</a>, and include a screenshot of these lines.
      </Callout>
      <p className={s.what}>
        Want to know why each tool is needed? The{' '}
        <Link href="/setup-guide#s1">full guide</Link> explains every step.
      </p>
    </Step>
  );
}

export function QuickSteps() {
  return (
    <>
      <Step1 />
      <Step2 />
      <Step3 />
      <Step4 />
      <Step5 />
      <Step6 />
    </>
  );
}
