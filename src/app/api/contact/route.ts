import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getRequestIp } from "@/lib/audit";
import { contactInquirySchema, getZodErrorMessage } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ip = await getRequestIp();
    const rate = await checkRateLimit({
      key: `contact:${ip}`,
      limit: 5,
      windowSeconds: 900,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many messages submitted. Please wait before sending another." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = contactInquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: getZodErrorMessage(parsed.error) }, { status: 400 });
    }

    const inquiry = await prisma.contactInquiry.create({
      data: parsed.data,
    });

    return NextResponse.json({ id: inquiry.id, ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Unable to submit your inquiry." }, { status: 500 });
  }
}
