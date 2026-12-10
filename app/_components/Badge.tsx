import type { ReactNode } from 'react';

export type BadgeColor = 'blue' | 'green' | 'navy' | 'slate';

const BADGE_COLORS: Record<BadgeColor, string> = {
  blue:  'bg-blue-100 text-blue-800 border-blue-200',
  green: 'bg-green-100 text-green-800 border-green-200',
  navy:  'bg-blue-900/10 text-blue-900 border-blue-900/20',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
};

/** Brand pill badge. Shared component (usable in Server and Client trees). */
export function Badge({ children, color = 'blue' }: { children: ReactNode; color?: BadgeColor }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border tracking-wide ${BADGE_COLORS[color]}`}>
      {children}
    </span>
  );
}
