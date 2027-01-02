import "server-only";
import { prisma } from "@/lib/prisma";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const { key, limit, windowSeconds } = params;
  const now = new Date();
  const nextResetAt = new Date(now.getTime() + windowSeconds * 1000);

  // PostgreSQL serializes concurrent claims on the same key, including window rollover.
  const [entry] = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimitEntry" ("key", "count", "resetAt", "updatedAt")
    VALUES (${key}, 1, ${nextResetAt}, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitEntry"."resetAt" <= EXCLUDED."updatedAt"
        THEN 1 ELSE "RateLimitEntry"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitEntry"."resetAt" <= EXCLUDED."updatedAt"
        THEN EXCLUDED."resetAt" ELSE "RateLimitEntry"."resetAt" END,
      "updatedAt" = EXCLUDED."updatedAt"
    RETURNING "count", "resetAt"
  `;

  const allowed = entry.count <= limit;
  const remaining = Math.max(0, limit - entry.count);

  return {
    allowed,
    remaining,
    resetAt: entry.resetAt,
  };
}
