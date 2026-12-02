import Link from 'next/link';
import { Figure } from './Figure';
import { DEFAULT_FOLDERS } from '../_lib/folders';
import { Callout, Cmd, Cmds, Example, Help, Only } from './ui';

const N = { os: 'win', mode: 'native' } as const; // PowerShell (default)
const W = { os: 'win', mode: 'wsl' } as const; // WSL (advanced)

/**
 * "Before you run the commands": for readers who have never used VS Code (or barely). Gets them from a
 * closed laptop to a terminal that is open on the main project, one small step at a time, with different
 * wording for a Mac, Windows with PowerShell, and Windows with Ubuntu (WSL). The last part checks it, using
 * the same pwd / (Get-Location).Path commands as Set up Mark Desktop. Keep in step with Step 7 and "Coming back later".
 */
export default function OpenProject() {
  // The same example names as the rest of this page; the note in part b says the reader's own may differ.
  const { container, main } = DEFAULT_FOLDERS;
  const project = `${container}/${main}/opti-baseline-main`;

  return (
    <>
      <p>
        It’s easiest to follow along with <b>VS Code open</b>, and to run the commands in <b>VS Code’s terminal</b>. A
        terminal opened there starts in the right folder, and the steps on this page match what you see on screen. The
        commands have to run inside your <b>main project</b>, the folder called <code>opti-baseline-main</code>, so these
        four short parts get VS Code open on it. If you already have it open on that folder with a terminal, skip to{' '}
        <a href="#check">part d</a>.
      </p>

      <h3>a. Open VS Code</h3>
      <Only os="mac">
        <ol>
          <li>
            Press <kbd>Cmd ⌘</kbd> and <kbd>Space</kbd> together. A search box appears in the middle of the screen.
          </li>
          <li>
            Type <b>Visual Studio Code</b> and press <kbd>Enter</kbd>. (Or open <b>Finder → Applications</b> and
            double-click <b>Visual Studio Code</b>.)
          </li>
        </ol>
      </Only>
      <Only os="win">
        <ol>
          <li>
            Click the <b>Start</b> button (the Windows logo at the bottom of the screen, or press the <kbd>Windows</kbd>{' '}
            key).
          </li>
          <li>
            Type <b>Visual Studio Code</b> and press <kbd>Enter</kbd>.
          </li>
        </ol>
      </Only>
      <p>
        VS Code may open on a project you used before, or on a blank Welcome page. Either is fine. You’ll open the right
        folder next.
      </p>

      <h3>b. Open your main project</h3>
      <ol>
        <li>
          Click <b>File</b> in the menu. On a Mac the menu is at the very top of the screen. On Windows it’s at the
          top-left of the VS Code window.
        </li>
        <li>
          Click <b>Open Recent</b>, then choose the entry that ends with <code>opti-baseline-main</code>. It looks like
          this:
          <Only os="mac">
            <Example lines={[`~/${project}`]} />
          </Only>
          <Only {...N}>
            <Example lines={[`C:\\Users\\you\\${project.replaceAll('/', '\\')}`]} />
          </Only>
          <Only {...W}>
            <Example lines={[`~/${project}  [WSL: Ubuntu]`]} />
          </Only>
        </li>
        <li>
          If VS Code asks <i>“Do you trust the authors of the files in this folder?”</i>, click{' '}
          <b>Yes, I trust the authors</b>.
        </li>
      </ol>
      <Callout kind="tip" title="Your folder names may be different">
        <code>{container}</code> and <code>{main}</code> are only examples. On your laptop, those folders have{' '}
        <b>whatever names you chose in <Link href="/setup-guide#s7">Step 7</Link></b>. Use your own names wherever you see
        these ones.
      </Callout>
      <Help q="I can’t find it in Open Recent">
        <Only os="mac">
          <p>
            Click <b>File → Open Folder…</b>. In the window that opens, go to your home folder, then <b>{container}</b>,
            then <b>{main}</b>, click <b>opti-baseline-main</b> and click <b>Open</b>.
          </p>
        </Only>
        <Only {...N}>
          <p>
            Click <b>File → Open Folder…</b>. In the window that opens, go to your user folder (the one with your name),
            then <b>{container}</b>, then <b>{main}</b>, click <b>opti-baseline-main</b> and click{' '}
            <b>Select Folder</b>.
          </p>
        </Only>
        <Only {...W}>
          <p>
            Close VS Code. Open the <b>Ubuntu</b> app from the Start menu and run these two commands, one at a time. The
            first goes to the folder, the second opens it in VS Code. Change the folder names in the first one to your own.
          </p>
          <Cmds
            where="Ubuntu app"
            items={[
              { c: `cd ~/${project}`, what: 'Moves into your main project’s folder. It prints nothing.' },
              { c: 'code .', what: 'Opens VS Code on this folder. The dot means “this folder”.' },
            ]}
          />
        </Only>
      </Help>

      <h3>c. Open a terminal</h3>
      <p>The terminal is the panel where you paste commands.</p>
      <ol>
        <li>
          In the menu, click <b>Terminal</b>, then <b>New Terminal</b>.
          <Only os="win" as="span">
            {' '}
            Can’t see <b>Terminal</b>? Click the three dots <b>…</b> in the menu first, then{' '}
            <b>Terminal → New Terminal</b>.
          </Only>
        </li>
        <li>
          A panel opens at the bottom of the window with a blinking cursor. You can also press{' '}
          <Only os="mac" as="span">
            <kbd>Control ⌃</kbd> (not Command)
          </Only>
          <Only os="win" as="span">
            <kbd>Ctrl</kbd>
          </Only>{' '}
          and <kbd>`</kbd> together (the backtick key, just below <kbd>Esc</kbd>) to open and close it.
        </li>
      </ol>
      <p>
        Want pictures? <Link href="/setup-guide#vscode">See where the terminal is in VS Code</Link>.
      </p>

      <h3 id="check">d. Check you’re in the right place</h3>
      <p>
        Look at the file list on the left, called the <b>Explorer</b>. Its first line, right under <b>EXPLORER</b>, shows
        the name of the folder VS Code is open on. It must say <b>opti-baseline-main</b>.
      </p>
      <Figure
        src="/setup-guide/vscode/explorer-heading.svg"
        width={640}
        height={300}
        small
        alt="Drawing of VS Code's file list, the Explorer. The first line under the word EXPLORER, opti-baseline-main, has a green frame around it. The project's folders and files are listed below it."
      >
        A simplified drawing of VS Code’s Explorer. Look for the project name, <code>opti-baseline-main</code>, right
        under <b>EXPLORER</b>.
      </Figure>
      <p>Then check the terminal is in the same folder:</p>
      <Only unix>
        <Cmd
          c="pwd"
          what={
            <>
              Prints the folder the terminal is in. The last part should be <code>opti-baseline-main</code>.
            </>
          }
        />
      </Only>
      <Only {...N}>
        <Cmd
          c="(Get-Location).Path"
          what={
            <>
              Prints the folder the terminal is in. The last part should be <code>opti-baseline-main</code>.
            </>
          }
        />
      </Only>
      <Only {...W}>
        <Callout kind="warn" title="Also check the bottom-left corner">
          It must say <b>WSL: Ubuntu</b>. If it doesn’t, click the coloured <b>&gt;&lt;</b> button in the bottom-left
          corner and choose <b>Connect to WSL</b>.
        </Callout>
      </Only>
      <p>
        If it shows a different folder, go back to part b and open the right one. Then open a new terminal (part c).
      </p>
    </>
  );
}
