import Link from "next/link";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatINRPaise as money } from "@/lib/format";
import { reportPeriod } from "@/lib/report-period";
import { PrintButton } from "@/components/PrintButton";
export const metadata = {
  title: "Monthly collections | Admin",
  robots: { index: false, follow: false },
};
export default async function Reports({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; mode?: string }>;
}) {
  await requireAdminSession();
  const query = await searchParams;
  const { month, start, end } = reportPeriod(query.month);
  const mode = query.mode === "TEST" ? "TEST" : "LIVE";
  const rows = await prisma.$queryRaw<
    {
      id: string;
      name: string;
      registrationNumber: string;
      gross: bigint;
      refunds: bigint;
      count: bigint;
    }[]
  >`
WITH ledger AS (
SELECT "bookingId", "amountPaise" AS gross, 0 AS refunds, 1 AS captures FROM "Payment"
WHERE mode=${mode} AND "verifiedAt">=${start} AND "verifiedAt"<${end} AND status IN ('CAPTURED','PARTIALLY_REFUNDED','REFUNDED')
UNION ALL
SELECT r."bookingId",0,r."amountPaise",0 FROM "Refund" r JOIN "Payment" p ON p.id=r."paymentId"
WHERE p.mode=${mode} AND r.status='PROCESSED' AND r."updatedAt">=${start} AND r."updatedAt"<${end}
)
SELECT v.id,v.name,v."registrationNumber",SUM(l.gross) AS gross,SUM(l.refunds) AS refunds,SUM(l.captures) AS count
FROM ledger l JOIN "Booking" b ON b.id=l."bookingId" JOIN "Vehicle" v ON v.id=b."vehicleId"
GROUP BY v.id ORDER BY gross DESC,v.name`;
  const gross = rows.reduce((t, r) => t + Number(r.gross), 0);
  const refunds = rows.reduce((t, r) => t + Number(r.refunds), 0);
  return (
    <section className="space-y-6 trip-invoice">
      <Link className="underline print:hidden" href="/admin/payments">
        Payments & refunds
      </Link>
      <h1 className="font-editorial text-4xl">
        Monthly collections · {month} · {mode}
      </h1>
      <form className="desk-tools print:hidden">
        <label>
          Month (IST)
          <input type="month" name="month" defaultValue={month} required />
        </label>
        <label>
          Gateway
          <select name="mode" defaultValue={mode}>
            <option>LIVE</option>
            <option>TEST</option>
          </select>
        </label>
        <button className="desk-action primary">Show report</button>
      </form>
      <p className="font-editorial text-3xl">
        Net collections {money(gross - refunds)}
      </p>
      <p>
        Captured {money(gross)} · Refunded {money(refunds)}
      </p>
      <p className="text-sm">
        Includes deposits. Captures use verification time and processed refunds
        use their last update. Excludes cash, gateway fees and pending refunds.
      </p>
      {rows.length === 0 ? (
        <p>No transactions for this period.</p>
      ) : (
        <table className="responsive-table w-full text-left text-sm">
          <thead>
            <tr>
              {["Vehicle", "Captures", "Gross", "Refunds", "Net"].map((x) => (
                <th key={x} className="py-3">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-sand">
                <td data-label="Vehicle" className="py-4">
                  <Link
                    className="underline"
                    href={"/admin/vehicles/" + r.id + "/edit"}
                  >
                    {r.name} · {r.registrationNumber}
                  </Link>
                </td>
                <td data-label="Captures">{String(r.count)}</td>
                <td data-label="Gross">{money(Number(r.gross))}</td>
                <td data-label="Refunds">{money(Number(r.refunds))}</td>
                <td data-label="Net">{money(Number(r.gross - r.refunds))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <PrintButton />
    </section>
  );
}
