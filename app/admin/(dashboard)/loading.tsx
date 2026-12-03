export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-56 animate-pulse rounded-xl bg-[color:var(--purple-soft)]/60" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-2xl bg-[color:var(--purple-soft)]/40" />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-[color:var(--purple-soft)]/40" />
    </div>
  );
}
