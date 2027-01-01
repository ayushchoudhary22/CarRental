import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Enforce CSRF Origin check on mutating API routes except Razorpay webhooks
  if (
    pathname.startsWith("/api/") &&
    !pathname.startsWith("/api/payments/razorpay/webhook") &&
    MUTATING_METHODS.has(request.method)
  ) {
    const origin = request.headers.get("origin");
    if (origin) {
      const requestHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
      let originHost = "";
      try {
        originHost = new URL(origin).host;
      } catch {
        return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
      }

      if (requestHost && originHost !== requestHost) {
        return NextResponse.json({ error: "Cross-origin mutation blocked." }, { status: 403 });
      }
    }
  }

  const response = NextResponse.next();

  // Prevent browser/proxy caching of private auth, booking, and admin responses
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/bookings") ||
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/profile")
  ) {
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
