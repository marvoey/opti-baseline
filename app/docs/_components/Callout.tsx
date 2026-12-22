/** A plain-language aside: a tip, or a term explained for beginners. */
export default function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <aside className="my-6 rounded-xl border-l-4 border-blue-600 bg-blue-50 p-4 text-sm leading-relaxed text-slate-800">
      <p className="mb-1 font-bold text-blue-900">{title}</p>
      {children}
    </aside>
  );
}
