export default function GenerateLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat halaman buat resep">
      <div className="space-y-2">
        <div className="h-3 w-24 animate-pulse rounded-full bg-cream-200" />
        <div className="h-9 w-80 max-w-full animate-pulse rounded-2xl bg-cream-200" />
        <div className="h-3.5 w-full max-w-xl animate-pulse rounded-full bg-cream-100" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.02fr_0.98fr]">
        <div className="space-y-4">
          <div className="rounded-3xl border border-cream-200 bg-white p-5">
            <div className="h-5 w-44 animate-pulse rounded-full bg-cream-200" />
            <div className="mt-3 h-11 w-full animate-pulse rounded-2xl bg-cream-100" />
            <div className="mt-4 space-y-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-11 w-full animate-pulse rounded-2xl bg-cream-100" />
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-cream-200 bg-white p-5">
            <div className="h-5 w-36 animate-pulse rounded-full bg-cream-200" />
            <div className="mt-3 h-16 w-full animate-pulse rounded-2xl bg-cream-100" />
            <div className="mt-4 h-11 w-full animate-pulse rounded-full bg-cream-200" />
          </div>
        </div>

        <div className="rounded-3xl border border-cream-200 bg-white p-6">
          <div className="mx-auto h-12 w-12 animate-pulse rounded-2xl bg-cream-100" />
          <div className="mx-auto mt-4 h-5 w-48 animate-pulse rounded-full bg-cream-200" />
          <div className="mx-auto mt-2 h-3.5 w-64 animate-pulse rounded-full bg-cream-100" />
        </div>
      </div>
    </div>
  );
}
