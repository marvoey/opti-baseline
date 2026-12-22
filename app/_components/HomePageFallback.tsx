import { t } from '@/lib/i18n/t';

/** Shown on the start page while the CMS has no page for it. The words are the comingSoon.* messages. */
export default function HomePageFallback({ locale }: { locale: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-3xl font-semibold">{t(locale, 'comingSoon.title')}</h1>
      <p className="text-muted-foreground max-w-md">{t(locale, 'comingSoon.message')}</p>
    </main>
  );
}
