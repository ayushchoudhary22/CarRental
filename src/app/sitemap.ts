import type { MetadataRoute } from "next";
import { getPublicFleet } from "@/lib/vehicle-queries";
import { getAppUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppUrl();
  const staticRoutes = [
    "",
    "/fleet",
    "/book",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms-and-conditions",
    "/cancellation-policy",
    "/cookie-policy",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/fleet" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/fleet" ? 0.9 : 0.7,
  }));

  try {
    const vehicles = await getPublicFleet();
    for (const v of vehicles) {
      entries.push({
        url: `${baseUrl}/fleet/${v.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch {
    // Database may not be reachable during static analysis
  }

  return entries;
}
