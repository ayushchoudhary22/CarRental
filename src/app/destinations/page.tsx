import Link from "next/link";
import { trips } from "@/lib/destinations";
export const metadata = {
  title: "Private car routes from Jaipur",
  description:
    "Compare round trips from Jaipur to Pushkar, Agra and Udaipur by car with a driver. Plan distances, stops and rental days.",
  alternates: { canonical: "/destinations" },
};
export default function Routes() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <header className="trip-title mb-10">
        <p className="eyebrow">Rajasthan & beyond</p>
        <h1>
          Road trips from <em>Jaipur</em>
        </h1>
      </header>
      {trips.map((t) => (
        <Link
          key={t.slug}
          href={"/destinations/" + t.slug}
          className="block border-t border-sand py-7 space-y-3"
        >
          <h2 className="font-editorial text-4xl underline decoration-1 underline-offset-4">
            Jaipur to {t.city}
          </h2>
          <p className="text-copper">
            {t.days} {t.days === 1 ? "day" : "days"} · About {t.km} km round
            trip
          </p>
          <p>{t.plan}</p>
        </Link>
      ))}
    </div>
  );
}
