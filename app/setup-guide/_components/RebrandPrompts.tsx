'use client';

import { useId, useState } from 'react';
import s from '../setup-guide.module.css';
import { MAX_URL, finishedUrl, typedUrl } from '../_lib/webAddress';
import { CopyButton } from './controls';
import { Callout } from './ui';

/**
 * Rebrand prompts: the reader types the website address they want their demo site to look like, and each
 * prompt below fills it in, ready to paste into Mark's chat box. The address lives only in this component
 * (it is not saved with the guide's progress) and is only ever written into the prompt text.
 */

const PLACEHOLDER = '[WEBSITE ADDRESS]';

type Prompt = { id: string; title: string; when: string; text: (url: string) => string };

const PROMPTS: Prompt[] = [
  {
    id: 'look',
    title: '1. Look first, change nothing',
    when: 'Start here. Mark reports back, and you decide what happens next.',
    text: (url) =>
      `Open ${url} and study how the brand looks: the colours, the fonts, the logo, the shape of the buttons and the tone of the text. Do not change any files yet. Tell me in plain language what you found, and list the files in this project you would change to make my demo site look like it.`,
  },
  {
    id: 'colours',
    title: '2. Colours',
    when: 'Changes the whole colour theme in one place.',
    text: (url) =>
      `Change the colours of this demo site to match the brand on ${url}. The colour theme is in app/globals.css, in the block marked "REBRAND HERE". Pick the brand's darkest colour for the footer and header, its main colour for links and buttons, and lighter tints for the rest, and keep the text easy to read against the backgrounds. Only edit that colour block. Then tell me the new colours and which part of the site each one is used for.`,
  },
  {
    id: 'logo',
    title: '3. Logo and site name',
    when: 'Swaps the logo and every place the old name shows up.',
    text: (url) =>
      `Rebrand the logo and the name of this site to match ${url}. Use the logo from that website if you can download it. If you can’t, tell me which file to save into the public folder and what to call it. Update lib/siteConfig.ts: the site name, the page title and description, the logo file and its alt text, and the footer text. Do not change any other file for this step, and do not rename the site’s folder, its branch or its .env file.`,
  },
  {
    id: 'fonts',
    title: '4. Fonts and look and feel',
    when: 'Typography, buttons and rounded corners.',
    text: (url) =>
      `Look at the typography and the style of the buttons and cards on ${url}. Change the fonts of this site to the closest match that is free to use (for example from Google Fonts), and adjust the button shape and corner roundness to feel the same. Keep the pages working on a phone as well as on a laptop. Show me what you changed before you go on.`,
  },
  {
    id: 'leftovers',
    title: '5. Find what still says the old brand',
    when: 'A cleanup pass once the main changes are in.',
    text: (url) =>
      `Search this project for text that visitors can still see and that belongs to the old brand: page titles, the footer, link labels, image descriptions and the social sharing image. Replace it so it fits the brand on ${url}. Do NOT change code names: leave package names, environment variable names, content type keys and the three-letter prefix on them exactly as they are, because the CMS depends on them. List everything you changed.`,
  },
  {
    id: 'check',
    title: '6. Check the result',
    when: 'Run this last, then look at the site yourself.',
    text: (url) =>
      `Check that this site still builds without errors after the rebrand to ${url}. If something is broken, fix it. Then list every file you changed in this whole conversation, in plain language, and tell me the address where I can look at the site on my laptop.`,
  },
];

export default function RebrandPrompts() {
  const [typed, setTyped] = useState('');
  const id = useId();
  const url = finishedUrl(typed) || PLACEHOLDER;

  return (
    <>
      <div className={s.folderForm}>
        <label className={s.field}>
          <span>Website address to copy the brand from</span>
          <input
            type="text"
            inputMode="url"
            value={typed}
            placeholder="https://www.acme.com"
            maxLength={MAX_URL}
            aria-describedby={`${id}-url`}
            onChange={(e) => setTyped(typedUrl(e.target.value))}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <small id={`${id}-url`}>
            The customer’s website, for example acme.com. It is filled into every prompt below. It isn’t saved anywhere.
          </small>
        </label>
      </div>
      {!typed && (
        <Callout kind="tip" title="Fill in the address first">
          Until you type an address, the prompts below show <code>{PLACEHOLDER}</code>. Type it above and it is filled in
          for you, so there is nothing to edit after you copy.
        </Callout>
      )}
      {PROMPTS.map((p) => {
        const text = p.text(url);
        return (
          <div key={p.id}>
            <h3>{p.title}</h3>
            <p>{p.when}</p>
            <div className={`${s.code} ${s.promptBox}`}>
              <div className={s.codeLabel}>Paste in: Mark Desktop chat box</div>
              <CopyButton text={text} />
              <pre>
                <code>{text}</code>
              </pre>
            </div>
          </div>
        );
      })}
    </>
  );
}
