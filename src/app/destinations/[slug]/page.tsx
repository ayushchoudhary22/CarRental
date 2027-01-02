import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { trips } from "@/lib/destinations";
import { getDefaultBookingDatesIST } from "@/lib/format";
import { getAppUrl } from "@/lib/env";
type Props = { params: Promise<{ slug: string }> };
async function route({ params }: Props) {
  const { slug } = await params;
  return trips.find((t) => t.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const t = await route(props);
  const title = "Jaipur to " + t.city + " car rental with driver";
  const description =
    "Plan a " +
    t.days +
    "-day round trip from Jaipur to " +
    t.city +
    " by private car. About " +
    t.km +
    " km including the return. Compare vehicles and check your fare.";
  const url = "/destinations/" + t.slug;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: ["/jaipur.webp"],
    },
    twitter: {
      title,
      description,
      card: "summary_large_image" as const,
      images: ["/jaipur.webp"],
    },
  };
}
export default async function Destination(props: Props) {
  const t = await route(props);
  const pickup = getDefaultBookingDatesIST().pickupDate;
  const drop = new Date(Date.parse(pickup) + (t.days - 1) * 86400000)
    .toISOString()
    .slice(0, 10);
  const query = new URLSearchParams({
    pickup,
    drop,
    km: String(t.km),
    destination: t.city,
  });
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: "Routes from Jaipur", url: "/destinations" },
      { name: "Jaipur to " + t.city, url: "/destinations/" + t.slug },
    ].map((x, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: x.name,
      item: getAppUrl() + x.url,
    })),
  };
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 space-y-7 leading-relaxed">
      <script
        nonce={(await headers()).get("x-nonce") ?? undefined}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />
      <Link href="/destinations" className="underline">
        Routes from Jaipur
      </Link>
      <header className="trip-title">
        <p className="eyebrow">Private car with driver</p>
        <h1>
          Jaipur to <em>{t.city}</em>
        </h1>
      </header>
      <p className="text-copper">
        {t.days} {t.days === 1 ? "day" : "days"} · About {t.km} km round trip
      </p>
      <p>{t.plan}</p>
      <h2 className="font-editorial text-3xl">Before you leave</h2>
      <p>{t.tip}</p>
      <p>
        The booking form starts with this itinerary. Adjust your dates and
        kilometres to include extra stops. Daily minimums apply and attraction
        tickets are separate.
      </p>
      <Link
        className="inline-block bg-ink text-paper px-6 py-3"
        href={"/book?" + query}
      >
        Choose a car for {t.city}
      </Link>
    </article>
  );
}
