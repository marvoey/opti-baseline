import { siteConfig } from '@/lib/siteConfig';

/** Shown on the start page while the CMS has no page for it. The words are pages.comingSoon in site.config.ts. */
export default function HomePageFallback() {
  const { title, message } = siteConfig.pages.comingSoon;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="text-muted-foreground max-w-md">{message}</p>
    </main>
  );
}
