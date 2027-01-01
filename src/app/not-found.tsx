import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#0E5E6F]">
        Error 404 · Route Not Found
      </p>
      <h1 className="font-editorial mt-3 text-4xl sm:text-6xl font-medium text-[#0A1628]">
        This Road Does Not Exist
      </h1>
      <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-[#435063]">
        The page or vehicle listing you requested could not be found. Return to our Jaipur fleet or
        start a new reservation.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href="/"
          className="bg-[#0A1628] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F4] hover:bg-[#132540]"
        >
          Back to Home
        </Link>
        <Link
          href="/fleet"
          className="border border-[#0A1628] px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A1628] hover:bg-[#F2EDE3]"
        >
          Browse Fleet
        </Link>
      </div>
    </section>
  );
}
