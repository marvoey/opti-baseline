'use client';

import { useId } from 'react';
import s from '../setup-guide.module.css';
import { DEFAULT_FOLDERS, MAX_FOLDER_NAME, type Folders } from '../_lib/folders';
import { useGuide } from './GuideProvider';
import { Cmds, Example, Only } from './ui';
import { MGR_BASE_FOLDER, MGR_FOLDER, MGR_REPO_CLONE_URL, REPO_CLONE_URL } from '../_lib/repo';

/**
 * The folder names a reader chooses in Step 7. The reader types them once; the folder picture and the commands to
 * copy follow what was typed. Step 7 asks only for the container folder (the Demo Manager and the base code have
 * fixed names); manual step M1 asks for both.
 */

const N = { os: 'win', mode: 'native' } as const; // PowerShell (default)

const FIELDS: { which: keyof Folders; label: string; hint: string }[] = [
  { which: 'container', label: 'Container folder', hint: 'Holds all your demo work: the project and, later, every demo site.' },
  { which: 'main', label: 'Main project folder', hint: 'Holds the project you download now.' },
];

/** `only` limits the boxes shown (Step 7 shows just the container folder). */
export function FolderInputs({ only }: { only?: (keyof Folders)[] }) {
  const { typedFolders, setFolder, finishFolder } = useGuide();
  const id = useId();
  return (
    <div className={s.folderForm}>
      {FIELDS.filter(({ which }) => !only || only.includes(which)).map(({ which, label, hint }) => (
        <label key={which} className={s.field}>
          {label}
          <input
            type="text"
            value={typedFolders[which]}
            placeholder={DEFAULT_FOLDERS[which]}
            maxLength={MAX_FOLDER_NAME}
            onChange={(e) => setFolder(which, e.target.value)}
            onBlur={() => finishFolder(which)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={`${id}-${which}`}
          />
          <small id={`${id}-${which}`}>{hint}</small>
        </label>
      ))}
      <small className={s.folderRule}>
        Lower-case letters, numbers and dashes only, like <code>my-demos</code>. Spaces turn into dashes, and anything
        else is left out. Already ran the commands below? Changing a name now won’t rename folders you’ve already made.
      </small>
    </div>
  );
}

/** A folder name typed by the reader, for use inside a sentence. */
export function FolderName({ which }: { which: keyof Folders }) {
  return <>{useGuide().folders[which]}</>;
}

/** The folder layout with the reader's own names, or with `names` when a page wants fixed example names. */
export function FolderTree({ names }: { names?: Folders }) {
  const guide = useGuide();
  const folders = names ?? guide.folders;
  const rows: [left: string, note?: string][] = [
    [folders.container, 'holds all your demo work'],
    [`├─ ${folders.main}`, 'the main project’s folder'],
    ['│  └─ opti-baseline-main', 'the project you download now'],
    ['├─ acme', 'later: a folder for each customer demo,'],
    ['│  └─ opti-baseline-acme', '  with that demo’s site inside, created for you'],
    ['└─ …'],
  ];
  const width = Math.max(...rows.map(([left]) => left.length)) + 3;
  return (
    <Example
      label="How your folders will look"
      lines={rows.map(([left, note]) => (note ? `${left.padEnd(width)}← ${note}` : left))}
    />
  );
}

/** The four commands that create the folders and download the project. */
export function CloneCommands() {
  const { container, main } = useGuide().folders;
  const clone = {
    c: `git clone ${REPO_CLONE_URL} opti-baseline-main`,
    what: (
      <>
        Downloads the project into a new folder called <code>opti-baseline-main</code>. It takes under a minute and ends
        with a line like <code>Resolving deltas: 100%… done</code>. No GitHub login is needed.
      </>
    ),
  };
  const open = { c: 'code opti-baseline-main', what: 'Opens the project in a new VS Code window.' };
  const cdWhat =
    'Moves the terminal into that folder, like double-clicking it. It prints nothing, but the prompt now shows the folder name.';
  return (
    <>
      <Only unix>
        <Cmds
          items={[
            {
              c: `mkdir -p ~/${container}/${main}`,
              what: (
                <>
                  Creates both folders (<code>~</code> means your home folder). It prints nothing.
                </>
              ),
            },
            { c: `cd ~/${container}/${main}`, what: cdWhat },
            clone,
            open,
          ]}
        />
      </Only>
      <Only {...N}>
        <Cmds
          items={[
            {
              c: `mkdir -Force $HOME\\${container}\\${main}`,
              what: (
                <>
                  Creates both folders inside your user folder (<code>$HOME</code>, for example{' '}
                  <code>C:\Users\jsmith</code>). It prints a small table with the folder’s name. That’s normal.
                </>
              ),
            },
            { c: `cd $HOME\\${container}\\${main}`, what: cdWhat },
            clone,
            open,
          ]}
        />
      </Only>
    </>
  );
}

/** Step 7's folder layout: the container holds the Demo Manager, the base code the manager downloads, and later each demo. */
export function ManagerFolderTree() {
  const { container } = useGuide().folders;
  const rows: [left: string, note?: string][] = [
    [container, 'holds all your demo work'],
    [`├─ ${MGR_FOLDER}`, 'the Demo Manager: you download it now'],
    [`├─ ${MGR_BASE_FOLDER}`, 'the clean base project: the manager downloads it for you'],
    ['├─ acme', 'later: a folder for each customer demo,'],
    ['│  └─ opti-baseline-acme', '  created for you by the manager'],
    ['└─ …'],
  ];
  const width = Math.max(...rows.map(([left]) => left.length)) + 3;
  return (
    <Example
      label="How your folders will look"
      lines={rows.map(([left, note]) => (note ? `${left.padEnd(width)}← ${note}` : left))}
    />
  );
}

/** The commands that create the container folder, download the Demo Manager into it and open it in VS Code. */
export function CloneManagerCommands() {
  const { container } = useGuide().folders;
  const clone = {
    c: `git clone ${MGR_REPO_CLONE_URL} ${MGR_FOLDER}`,
    what: (
      <>
        Downloads the Demo Manager into a new folder called <code>{MGR_FOLDER}</code>. It takes under a minute and ends
        with a line like <code>Resolving deltas: 100%… done</code>. No GitHub login is needed.
      </>
    ),
  };
  const cdWhat =
    'Moves the terminal into that folder, like double-clicking it. It prints nothing, but the prompt now shows the folder name.';
  const open = { c: `code ${MGR_FOLDER}`, what: 'Opens the Demo Manager in a new VS Code window.' };
  return (
    <>
      <Only unix>
        <Cmds
          items={[
            {
              c: `mkdir -p ~/${container}`,
              what: (
                <>
                  Creates your container folder (<code>~</code> means your home folder). It prints nothing.
                </>
              ),
            },
            { c: `cd ~/${container}`, what: cdWhat },
            clone,
            open,
          ]}
        />
      </Only>
      <Only {...N}>
        <Cmds
          items={[
            {
              c: `mkdir -Force $HOME\\${container}`,
              what: (
                <>
                  Creates your container folder inside your user folder (<code>$HOME</code>, for example{' '}
                  <code>C:\Users\jsmith</code>). It prints a small table with the folder’s name. That’s normal.
                </>
              ),
            },
            { c: `cd $HOME\\${container}`, what: cdWhat },
            clone,
            open,
          ]}
        />
      </Only>
    </>
  );
}
