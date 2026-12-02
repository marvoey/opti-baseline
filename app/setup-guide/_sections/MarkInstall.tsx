import s from '../setup-guide.module.css';
import { Check } from '../_components/controls';
import { Callout, Only, Step } from '../_components/ui';

const MARK_DOWNLOAD = 'https://www.optimizely.com/downloads/ai';
const MARK_DOCS = 'https://docs.optimizely.com/agent-platform/docs/mark-desktop-app';

/**
 * Step 12: install Mark Desktop. Logging in, choosing the CMS instance and adding the project folder are in
 * MarkDesktop.tsx on the Create Custom Demos page. Source: the Mark Desktop app docs (MARK_DOCS) and the download
 * page (MARK_DOWNLOAD), which offers Windows, Mac and Linux downloads.
 */
export default function MarkInstall() {
  return (
    <Step n={12} title="Install Mark Desktop" meta="About 5 min">
      <p>
        <b>Mark Desktop</b> is the Mark app for your computer. Unlike Mark in a web browser, it can work with files on your
        laptop, so Mark can read your project and help build your demo site. In this step you install it. You log in and give it
        your demo site’s folder later, on the Create Custom Demos page.
      </p>
      <ol>
        <li>
          Open the download page:{' '}
          <a href={MARK_DOWNLOAD} target="_blank" rel="noopener noreferrer">
            optimizely.com/downloads/ai
          </a>
          .
        </li>
        <li>
          The page offers <b>Windows</b>, <b>Mac</b> and <b>Linux</b>. Choose{' '}
          <Only os="win" as="b">Windows</Only>
          <Only os="mac" as="b">Mac</Only> in the drop-down, then click <b>Download app</b>.
        </li>
        <li>
          Open the downloaded file and follow the steps on screen to install it.
          <Only os="mac" as="span"> Mark Desktop needs <b>macOS 13 or later</b>.</Only>
        </li>
        <li>
          When it’s finished, open <b>Mark</b>
          <Only os="win" as="span"> from the Start menu</Only>
          <Only os="mac" as="span"> from your Applications folder</Only>, if it hasn’t opened by itself.
        </li>
      </ol>
      <Only os="win">
        <Only mode="wsl">
          <Callout kind="tip" title="Using WSL?">
            Install Mark Desktop on Windows, not inside Ubuntu. It can still open your project folder in Ubuntu.
          </Callout>
        </Only>
      </Only>
      <p className={s.what}>
        By downloading Mark Desktop you agree to Optimizely’s Agent Platform Desktop App Terms, linked on the download page.
        More help:{' '}
        <a href={MARK_DOCS} target="_blank" rel="noopener noreferrer">
          Mark Desktop documentation
        </a>
        .
      </p>
      <Check id="s12-install" />
    </Step>
  );
}
