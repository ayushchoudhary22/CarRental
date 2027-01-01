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

  const entry = await prisma.$transaction(async (tx) => {
    const existing = await tx.rateLimitEntry.findUnique({
      where: { key },
    });

    if (!existing || existing.resetAt <= now) {
      return tx.rateLimitEntry.upsert({
        where: { key },
        create: {
          key,
          count: 1,
          resetAt: nextResetAt,
        },
        update: {
          count: 1,
          resetAt: nextResetAt,
        },
      });
    }

    return tx.rateLimitEntry.update({
      where: { key },
      data: {
        count: { increment: 1 },
      },
    });
  });

  const allowed = entry.count <= limit;
  const remaining = Math.max(0, limit - entry.count);

  return {
    allowed,
    remaining,
    resetAt: entry.resetAt,
  };
}
