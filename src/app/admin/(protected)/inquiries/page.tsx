import Link from "next/link";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/format";
import { InquiryAction } from "@/components/AdminDeskForms";

export const metadata = { title: "Customer inquiries" };

export default async function Inquiries({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await requireAdminSession();
  const { view } = await searchParams;
  const resolved = view === "resolved";
  const messages = await prisma.contactInquiry.findMany({
    where: { resolvedAt: resolved ? { not: null } : null },
    orderBy: { createdAt: "desc" },
  });
  return (
    <div className="space-y-6">
      <header>
        <div>
          <p className="desk-label">Customer service</p>
          <h1>Inquiries</h1>
        </div>
        <div className="desk-tools">
          <Link className={"desk-action " + (!resolved ? "primary" : "")} href="/admin/inquiries">
            Open
          </Link>
          <Link
            className={"desk-action " + (resolved ? "primary" : "")}
            href="/admin/inquiries?view=resolved"
          >
            Resolved
          </Link>
        </div>
      </header>
      <p className="text-sm">
        {messages.length} {resolved ? "resolved" : "open"} · Replies open in your email app.
      </p>
      {messages.map((m) => (
        <article key={m.id} className="desk-line">
          <div className="flex-1 basis-80">
            <small>
              {m.name} · {formatDateTimeIST(m.createdAt)}
            </small>
            <h2>{m.subject}</h2>
            <p className="whitespace-pre-wrap">{m.message}</p>
            <div className="flex flex-wrap gap-4 mt-4">
              <a href={"tel:" + m.phone}>{m.phone}</a>
              <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: " + m.subject)}`}>
                {m.email}
              </a>
            </div>
          </div>
          <InquiryAction id={m.id} resolved={resolved} />
        </article>
      ))}
      {!messages.length && (
        <p className="desk-empty">
          {resolved
            ? "No resolved inquiries."
            : "No open inquiries. Messages from the contact page will appear here."}
        </p>
      )}
    </div>
  );
}
