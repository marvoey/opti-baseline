import 'server-only';
import { after } from 'next/server';
import type { GuideUser } from '@/lib/guide/users';
import { updateUser, viewChanges } from '@/lib/guide/users';

/** Records one page view on the person's GuideUser record, after the response has been sent. */
export function recordView(user: GuideUser) {
  after(async () => {
    try {
      await updateUser(user, viewChanges(user));
    } catch (err) {
      console.error('[setup-guide] could not record a page view:', err instanceof Error ? err.message : err);
    }
  });
}
