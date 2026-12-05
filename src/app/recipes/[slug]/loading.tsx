export default function RecipeDetailLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat detail resep">
      <div className="h-4 w-28 animate-pulse rounded-full bg-cream-200" />
      <div className="h-[240px] w-full animate-pulse rounded-[2rem] bg-cream-200 sm:h-[340px] lg:h-[400px]" />
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <div className="h-80 animate-pulse rounded-3xl bg-white" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-3xl bg-white" />
          ))}
        </div>
      </div>
    </div>
  );
}
