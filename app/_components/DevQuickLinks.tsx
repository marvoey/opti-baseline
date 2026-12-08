import DevQuickLinksMenu from './DevQuickLinksMenu';
import { getQuickLinks } from '@/lib/devQuickLinks';

// The link list is built in lib/devQuickLinks.ts, which the static HTML pages in public/ also read
// (through /api/dev-quick-links) for their own copy of this menu (public/dev-quick-links.js).
export default function DevQuickLinks() {
  return <DevQuickLinksMenu links={getQuickLinks()} />;
}
