/**
 * Inline line icons for the ULI blocks. Self-contained (no lucide-react) so the
 * cms/*.tsx files that import this stay inside the CLI bundler's rules.
 * Stroke = currentColor, so colour comes from the text colour of the parent.
 */
export type StatIcon = 'people' | 'flag' | 'globe' | 'skyline';

type IconProps = { className?: string; strokeWidth?: number };

function Svg({
  children,
  className,
  strokeWidth = 1,
  viewBox = '0 0 24 24',
}: IconProps & { children: React.ReactNode; viewBox?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** The four stat-card icons (thin, 1px stroke on a 24px grid). */
export function StatIconGlyph({ name, className }: { name: string | null | undefined; className?: string }) {
  switch (name) {
    case 'flag':
      return (
        <Svg className={className}>
          <path d="M5 21V4" />
          <path d="M5 4.5c3-1.6 5 1.6 8 0s5 1 6 .5v8c-1 .5-3-1.1-6 .5s-5-1.6-8 0" />
        </Svg>
      );
    case 'globe':
      return (
        <Svg className={className}>
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19" />
          <path d="M12 2.5c2.7 2.6 4 5.8 4 9.5s-1.3 6.9-4 9.5c-2.7-2.6-4-5.8-4-9.5s1.3-6.9 4-9.5z" />
        </Svg>
      );
    case 'skyline':
      return (
        <Svg className={className}>
          <path d="M3 21V9h5v12" />
          <path d="M8 21V4h6v17" />
          <path d="M14 21V11h7v10" />
          <path d="M2 21h20" />
          <path d="M10.5 8h1M10.5 11h1M10.5 14h1M10.5 17h1" />
        </Svg>
      );
    case 'people':
    default:
      return (
        <Svg className={className}>
          <circle cx="12" cy="7" r="3.2" />
          <path d="M5.5 20v-2.2a6.5 6.5 0 0 1 13 0V20" />
          <circle cx="4.8" cy="9.5" r="2.2" />
          <path d="M1 18.5v-1.2a3.9 3.9 0 0 1 4-3.8" />
          <circle cx="19.2" cy="9.5" r="2.2" />
          <path d="M23 18.5v-1.2a3.9 3.9 0 0 0-4-3.8" />
        </Svg>
      );
  }
}

/** UI glyphs (1.75px stroke). */
export function ArrowRightIcon({ className }: IconProps) {
  return (
    <Svg className={className} strokeWidth={1.75}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Svg>
  );
}
export function ChevronIcon({ className, dir = 'right' }: IconProps & { dir?: 'left' | 'right' | 'down' }) {
  const d = { left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6', down: 'm6 9 6 6 6-6' }[dir];
  return (
    <Svg className={className} strokeWidth={2}>
      <path d={d} />
    </Svg>
  );
}
export function PlayCircleIcon({ className }: IconProps) {
  return (
    <Svg className={className} strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" />
      <path d="m10 8.5 5.5 3.5-5.5 3.5z" fill="currentColor" />
    </Svg>
  );
}
export function PauseCircleIcon({ className }: IconProps) {
  return (
    <Svg className={className} strokeWidth={1.5}>
      <circle cx="12" cy="12" r="10" />
      <path d="M10 9v6M14 9v6" />
    </Svg>
  );
}
export function ClockIcon({ className }: IconProps) {
  return (
    <Svg className={className} strokeWidth={1.75}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Svg>
  );
}
export function PinIcon({ className }: IconProps) {
  return (
    <Svg className={className} strokeWidth={1.75}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </Svg>
  );
}
