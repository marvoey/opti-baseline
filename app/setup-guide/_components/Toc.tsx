import type { ReactNode } from 'react';
import s from '../setup-guide.module.css';
import { Only } from './ui';

/** A label that differs by computer / Windows terminal. */
const by = (mac: ReactNode, native: ReactNode, wsl: ReactNode = mac) => (
  <>
    <Only os="mac" as="span">{mac}</Only>
    <Only os="win" mode="native" as="span">{native}</Only>
    <Only os="win" mode="wsl" as="span">{wsl}</Only>
  </>
);

/** `n` is a step number, or a label such as "M1" on the manual setup page. */
export type TocItem = { href: string; n?: number | string; label: ReactNode };

/** The contents of the guide page. */
const GUIDE_ITEMS: TocItem[] = [
  { href: '#start', label: 'Before you start' },
  { href: '#basics', label: 'Terminal basics' },
  { href: '#vscode', label: 'Find the terminal in VS Code' },
  { href: '#s1', n: 1, label: by('Check your shell', 'Set up PowerShell', 'Install Ubuntu (WSL)') },
  { href: '#s2', n: 2, label: by('Install VS Code', 'Install the tools', 'Install VS Code') },
  { href: '#s3', n: 3, label: by('Install Git', 'Check Git', 'Install Git') },
  { href: '#s4', n: 4, label: by('Install Node.js', 'Check Node.js', 'Install Node.js') },
  { href: '#s5', n: 5, label: 'Install Yarn' },
  { href: '#s6', n: 6, label: 'Final check' },
  { href: '#manager', label: 'Next: the Demo Manager' },
  { href: '#s7', n: 7, label: 'Get the Demo Manager' },
  { href: '#s8', n: 8, label: 'Download the base project' },
  { href: '#s9', n: 9, label: 'Get your API keys' },
  { href: '#s10', n: 10, label: 'Install, connect and run' },
  { href: '#s11', n: 11, label: 'Install Mark Desktop' },
  { href: '#recap', label: 'What you’ve done' },
  { href: '#rules', label: 'Ground rules' },
  { href: '#help', label: 'Troubleshooting' },
  { href: '#envref', label: '.env reference' },
];

/** The side contents list. Defaults to the guide's own; other pages pass their `items`. */
export default function Toc({ items = GUIDE_ITEMS }: { items?: TocItem[] }) {
  return (
    <nav className={s.toc} aria-label="Contents">
      <div className={s.tocTitle}>On this page</div>
      <ul className={s.tocList}>
        {items.map(({ href, n, label }) => (
          <li key={href}>
            <a href={href}>
              {n !== undefined && <span className={s.tocNum}>{n}</span>}
              {n !== undefined && ' · '}
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
