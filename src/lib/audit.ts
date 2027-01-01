import "server-only";
import { Prisma } from "@prisma/client";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function getRequestIp(): Promise<string> {
  try {
    const h = await headers();
    const xff = h.get("x-forwarded-for");
    if (xff) {
      return xff.split(",")[0]?.trim() || "unknown";
    }
    return h.get("x-real-ip") || "unknown";
  } catch {
    return "unknown";
  }
}

export async function writeAuditLog(params: {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  try {
    const ipAddress = params.ipAddress ?? (await getRequestIp());
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorRole: params.actorRole ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details ? (params.details as Prisma.InputJsonValue) : undefined,
        ipAddress,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err instanceof Error ? err.message : "unknown");
  }
}
