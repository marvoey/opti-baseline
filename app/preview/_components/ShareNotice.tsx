type Kind = 'invalid' | 'expired' | 'gone' | 'unavailable' | 'disabled';

const COPY: Record<Kind, { title: string; body: string }> = {
  invalid: {
    title: "This preview link isn't valid",
    body: 'Check that the whole link was copied, or ask the person who sent it for a new one.',
  },
  expired: {
    title: 'This preview link has expired',
    body: 'Ask the person who shared it with you for a new link.',
  },
  gone: {
    title: 'This draft is no longer available',
    body: 'The version that was shared has been removed. Ask the sender for a current link.',
  },
  unavailable: {
    title: "The draft can't be shown right now",
    body: 'Please try again in a moment. If it keeps happening, let the person who shared the link know.',
  },
  disabled: {
    title: 'Preview links are switched off',
    body: 'This site is not set up to open shared draft links.',
  },
};

/** What an outside reviewer sees instead of the page. Deliberately gives no technical detail. */
export default function ShareNotice({ kind }: { kind: Kind }) {
  const { title, body } = COPY[kind];
  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      <p className="mt-3 text-base text-gray-600">{body}</p>
    </main>
  );
}