export default function ProfileLoading() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat profil">
      <div className="rounded-[2rem] border border-cream-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="h-16 w-16 shrink-0 animate-pulse rounded-3xl bg-cream-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-20 animate-pulse rounded-full bg-cream-200" />
            <div className="h-6 w-48 animate-pulse rounded-full bg-cream-200" />
            <div className="h-3 w-40 animate-pulse rounded-full bg-cream-100" />
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-2xl bg-cream-100" />
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="grid grid-cols-3 gap-2.5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="aspect-square animate-pulse rounded-2xl bg-cream-200" />
          ))}
        </div>
        <div className="space-y-3">
          <div className="h-36 animate-pulse rounded-3xl bg-white" />
          <div className="h-24 animate-pulse rounded-3xl bg-cream-100" />
        </div>
      </div>
    </div>
  );
}
