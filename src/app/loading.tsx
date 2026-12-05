export default function Loading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Memuat halaman">
      <div className="rounded-[2rem] border border-cream-200 bg-white p-5 sm:p-6">
        <div className="space-y-3">
          <div className="h-3 w-24 animate-pulse rounded-full bg-cream-200" />
          <div className="h-9 w-3/4 max-w-md animate-pulse rounded-2xl bg-cream-200" />
          <div className="h-3.5 w-full max-w-lg animate-pulse rounded-full bg-cream-100" />
          <div className="flex gap-2 pt-2">
            <div className="h-10 w-32 animate-pulse rounded-full bg-cream-200" />
            <div className="h-10 w-28 animate-pulse rounded-full bg-cream-100" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-3xl border border-cream-200 bg-white">
            <div className="aspect-[4/3] animate-pulse bg-cream-200" />
            <div className="space-y-2 p-4">
              <div className="h-2.5 w-20 animate-pulse rounded-full bg-cream-200" />
              <div className="h-4 w-3/4 animate-pulse rounded-full bg-cream-200" />
              <div className="h-2.5 w-full animate-pulse rounded-full bg-cream-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
