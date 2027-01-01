export default function Loading() {
  return (
    <div role="status" className="mx-auto max-w-7xl px-5 py-16">
      <span className="sr-only">Loading page</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-3 w-32 bg-sand" />
        <div className="h-12 w-2/3 bg-sand" />
        <div className="h-64 bg-parchment" />
      </div>
    </div>
  );
}
