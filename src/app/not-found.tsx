import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-jade">
        Error 404 · Route Not Found
      </p>
      <h1 className="font-editorial mt-3 text-4xl sm:text-6xl font-medium text-pine">
        This Road Does Not Exist
      </h1>
      <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-leaf">
        The page or vehicle listing you requested could not be found. Return to our Jaipur fleet or
        start a new reservation.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href="/"
          className="bg-pine px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-paper hover:bg-forest"
        >
          Back to Home
        </Link>
        <Link
          href="/fleet"
          className="border border-pine px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-pine hover:bg-sand"
        >
          Browse Fleet
        </Link>
      </div>
    </section>
  );
}
