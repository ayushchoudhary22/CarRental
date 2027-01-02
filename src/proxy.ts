import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProd = process.env.NODE_ENV === "production";
  if (isProd && (/(?:^|\/)\.(?!well-known(?:\/|$))|\.(?:bak|sql|dump|map|old|env|log|backup|sqlite|zip)$/i.test(pathname)
    || /^\/(?:debug|api\/debug)(?:\/|$)/i.test(pathname))) {
    return new NextResponse(null, { status: 404 });
  }
  if (pathname.startsWith("/api/") && MUTATING_METHODS.has(request.method) &&
      pathname !== "/api/payments/razorpay/webhook") {
    const origin = request.headers.get("origin");
    const expected = new URL(process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).origin;
    if ((origin && origin !== expected) || request.headers.get("sec-fetch-site") === "cross-site" ||
        (!origin && request.cookies.has("ym_session"))) {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}'${isProd ? "" : " 'unsafe-eval'"} https://checkout.razorpay.com`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https://res.cloudinary.com https://*.razorpay.com",
      "font-src 'self' https://fonts.gstatic.com",
      "frame-src https://api.razorpay.com https://checkout.razorpay.com",
      `connect-src 'self'${isProd ? "" : " ws: wss:"} https://api.razorpay.com https://lumberjack.razorpay.com https://lumberjack-cx.razorpay.com`,
      "frame-ancestors 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self' https://api.razorpay.com",
    ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  headers.set("x-nonce", nonce);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);

  // Prevent browser/proxy caching of private auth, booking, and admin responses
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/bookings") ||
    pathname.startsWith("/api/payments") ||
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
