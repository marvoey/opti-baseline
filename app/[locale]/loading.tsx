/**
 * Skeleton shown while the catch-all awaits the Graph fetch. Mirrors the ULI
 * homepage rhythm — a green hero band, then a row of pale stat cards — so soft
 * navigations feel snappy and on-brand.
 */
export default function Loading() {
  return (
    <div className="w-full animate-pulse">
      <div className="h-[420px] w-full bg-blue-100 xl:h-[563px]" />
      <div className="mx-auto max-w-5xl space-y-8 px-6 py-16">
        <div className="mx-auto h-8 w-3/4 bg-uli-grey-light" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 border-t-[2.5px] border-blue-200 bg-blue-50" />
          ))}
        </div>
      </div>
    </div>
  );
}
