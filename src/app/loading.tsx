export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16" role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="mb-8 h-8 w-48 animate-pulse bg-white" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse bg-white" />)}
      </div>
    </div>
  );
}