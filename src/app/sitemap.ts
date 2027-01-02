import { trips } from "@/lib/destinations";
import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getAppUrl();
  const pages = [
    "",
    "/fleet",
    "/destinations",
    ...trips.map(t => "/destinations/" + t.slug),
    "/book",
    "/about",
    "/contact",
    "/reviews",
    "/privacy-policy",
    "/terms-and-conditions",
    "/cancellation-policy",
    "/cookie-policy",
  ];
  const vehicles = await prisma.vehicle.findMany({
    where: { isActive: true },
    select: { slug: true, updatedAt: true },
    orderBy: { slug: "asc" },
  });

  return [
    ...pages.map((path) => ({ url: base + (path || "/") })),
    ...vehicles.map(({ slug, updatedAt }) => ({
      url: base + "/fleet/" + encodeURIComponent(slug),
      lastModified: updatedAt,
    })),
  ];
}
