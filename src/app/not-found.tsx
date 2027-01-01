import Link from "next/link";

export const metadata = { title: "Page not found", description: "Return to our Jaipur fleet or start a new reservation." };

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-copper">
        404 · Page not found
      </p>
      <h1 className="font-editorial mt-3 text-4xl sm:text-6xl font-medium text-ink">
        A wrong turn in Jaipur
      </h1>
      <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-muted">
        The page or vehicle listing you requested could not be found. Return to our Jaipur fleet or
        start a new reservation.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href="/"
          className="bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-paper hover:bg-espresso"
        >
          Back to Home
        </Link>
        <Link
          href="/fleet"
          className="border border-ink px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink hover:bg-sand"
        >
          Browse Fleet
        </Link>
      </div>
    </section>
  );
}
