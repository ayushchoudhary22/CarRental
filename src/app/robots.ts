import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/fleet", "/book", "/about", "/contact"],
      disallow: ["/admin", "/api/", "/bookings", "/profile", "/login", "/register"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
