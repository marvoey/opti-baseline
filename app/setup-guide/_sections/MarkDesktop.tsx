import Link from 'next/link';
import s from '../setup-guide.module.css';
import { Figure, Pin } from '../_components/Figure';
import { DemoFolder, DemoSitePath } from '../_components/DemoSite';
import { DEFAULT_FOLDERS } from '../_lib/folders';
import { Callout, Card, Cmd, Only } from '../_components/ui';

const N = { os: 'win', mode: 'native' } as const; // PowerShell (default)
const W = { os: 'win', mode: 'wsl' } as const; // WSL (advanced)

/**
 * Set up Mark Desktop, on the Create Custom Demos page. Installing it is Step 12 of the guide (MarkInstall.tsx).
 * Here, in order: log in and select the CMS product instance (a), then add the project folder as a Workspace (b).
 */
export default function MarkDesktop() {
  return (
    <Card id="mark">
      <h2>Set up Mark Desktop</h2>
      <div className={s.meta}>About 5 min</div>
      <p>
        You installed Mark Desktop in <Link href="/setup-guide#s12">Step 12</Link>. Now tell it which CMS to use, and give
        it your demo site’s folder.
      </p>

      <h3>a. Log in and choose your CMS instance</h3>
      <ol>
        <li>
          In Mark Desktop, click <b>Log in</b> and sign in with your Optimizely account (Opti ID). That’s the same account
          you use for the CMS.
        </li>
        <li>
          Choose your <b>Organization</b> and <b>Instance</b> from the two drop-down lists, then click <b>Go</b>. Pick the
          same Organization that’s shown at the top left of your CMS, next to the Optimizely logo. If a list has only one
          choice, pick that one. You can switch later, so you can’t get this wrong.
        </li>
        <li>
          The Mark chat page opens. Look at its <b>top-right corner</b> for <b>Select Product Instance</b> (marker{' '}
          <Pin n={1} />
          ). Click it and choose <b>your CMS instance</b>.
        </li>
      </ol>
      <Figure
        src="/setup-guide/mark/mark-select-instance.png"
        width={1310}
        height={376}
        alt="The Mark chat page. Marker 1 is on the Select Product Instance button in the top-right corner. Marker 2 is on the Workspaces button above the chat box."
      >
        <Pin n={1} /> <b>Select Product Instance</b>, top right: choose your CMS here. <Pin n={2} /> <b>Workspaces</b>,
        above the chat box: you’ll use it in part b.
      </Figure>
      <Callout kind="warn" title="Pick the CMS from Step 10">
        Your organization may have several product instances, for example other CMSs or Web Experimentation. Choose the
        CMS you got your API keys from in Step 10. Its name is shown in the bar at the top of the CMS, after{' '}
        <i>Content Management System</i>, for example <i>Content Management System (jsmith001: Production)</i>. While the
        button still says <b>Select Product Instance</b>, no instance is chosen yet.
      </Callout>
      <p>
        <b>Why it matters:</b> Mark works with the product instance chosen here. If none is chosen, or the wrong one, Mark
        can’t see your CMS, or it looks at a different one. This is a separate choice from the one at login: the login
        picks your Mark account, and this button picks the Optimizely product Mark works with.
      </p>

      <h3>b. Give Mark your demo site</h3>
      <p>
        The project to give Mark is <b>the demo site you just created</b>, in the folder{' '}
        <code>
          <DemoFolder />
        </code>
        . It is not the main project, <code>opti-baseline-main</code>. Mark can only open folders you add to its{' '}
        <b>Workspaces</b>, so first get the demo site’s full location (its <i>path</i>).
      </p>
      <p>
        Open the demo site in VS Code, the same way as in <a href="#before">Before you run the commands</a>: click{' '}
        <b>File → Open Recent</b> and choose the entry that ends with{' '}
        <code>
          <DemoFolder />
        </code>
        , then open a terminal with <b>Terminal → New Terminal</b>. The first line under <b>EXPLORER</b> should now say{' '}
        <b>
          <DemoFolder />
        </b>
        .
      </p>
      <Only os="mac">
        <Cmd
          c="pwd"
          what="Prints the full path of the folder the terminal is in. Run it in the terminal you just opened on the demo site."
        />
        <DemoSitePath kind="mac" />
        <p>
          Select the line it prints and copy it (<kbd>Cmd ⌘</kbd> <kbd>C</kbd>).
        </p>
      </Only>
      <Only {...N}>
        <Cmd
          c="(Get-Location).Path"
          what="Prints the full path of the folder the terminal is in. Run it in the terminal you just opened on the demo site."
        />
        <DemoSitePath kind="native" />
        <p>
          Select the line it prints and copy it (<kbd>Ctrl</kbd> <kbd>C</kbd>).
        </p>
      </Only>
      <Only {...W}>
        <Cmd
          c="explorer.exe ."
          what="Opens the demo site’s folder in Windows File Explorer. Run it in the terminal you just opened on the demo site."
        />
        <p>Click the address bar at the top of File Explorer and copy the path. It looks like this:</p>
        <DemoSitePath kind="wsl" />
      </Only>
      <Callout kind="tip" title="Your folder names may be different">
        <code>{DEFAULT_FOLDERS.container}</code> is only an example: your container folder has whatever name you chose in{' '}
        <Link href="/setup-guide#s7">Step 7</Link>. The site’s own folder names follow the boxes in{' '}
        <a href="#ready">Create your demo site</a>, and show <code>acme-corp</code> until you fill them in.
      </Callout>
      <p>Then, in Mark Desktop:</p>
      <ol>
        <li>
          Click <b>Workspaces</b>, just above the chat box (marker <Pin n={2} />
          ), then <b>Add Workspace</b>.
        </li>
        <li>
          A folder window opens. Go to your demo site’s folder by pasting the path:
          <Only os="mac" as="span">
            {' '}
            press <kbd>Cmd ⌘</kbd> <kbd>Shift</kbd> <kbd>G</kbd>, paste with <kbd>Cmd ⌘</kbd> <kbd>V</kbd>, press{' '}
            <kbd>Enter</kbd>, then click <b>Open</b>.
          </Only>
          <Only os="win" as="span">
            {' '}
            click the address bar at the top of the window, paste with <kbd>Ctrl</kbd> <kbd>V</kbd>, press <kbd>Enter</kbd>,
            then click <b>Select Folder</b>.
          </Only>
        </li>
        <li>
          Click <b>Done</b>. Your demo site’s folder,{' '}
          <code>
            <DemoFolder />
          </code>
          , appears in the list.
        </li>
      </ol>
      <Callout kind="tip" title="Add only this project folder">
        Mark can read and change everything inside a workspace, so don’t add your whole home folder. Mark Desktop asks you to
        pick a smaller folder if you try. To take access away later, click <b>Workspaces</b> and then <b>Remove</b> next to
        the folder.
      </Callout>
    </Card>
  );
}
