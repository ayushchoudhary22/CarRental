import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { expireStaleReservations } from "@/lib/availability";
import { getCompanySettings } from "@/lib/settings";
import { getRazorpayConfig } from "@/lib/env";
import { formatDateInputValueIST, formatTimeIST, formatINRPaise, parseISTDateTime } from "@/lib/format";

export const metadata = { title: "Daily desk" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  await requireAdminSession();
  await expireStaleReservations();
  const { day } = await searchParams;
  const now = new Date();
  const today = formatDateInputValueIST(now);
  const start =
    (typeof day === "string" && parseISTDateTime(day, "00:00")) || parseISTDateTime(today, "00:00")!;
  const date = formatDateInputValueIST(start);
  const end = new Date(start.getTime() + 86400000);
  const when = { gte: start, lt: end };
  const mode = getRazorpayConfig().mode;
  const [
    trips,
    blocks,
    active,
    samples,
    holds,
    reviews,
    open,
    late,
    captured,
    refunded,
    settings,
    recent,
    completed,
    upcoming,
    created,
    total,
  ] = await Promise.all([
    prisma.booking.findMany({
      where: {
        bookingStatus: { in: ["CONFIRMED", "IN_PROGRESS"] },
        pickupAt: { lt: end },
        returnAt: { gte: start },
      },
      include: { vehicle: { select: { name: true } }, dispatch: true },
      orderBy: { pickupAt: "asc" },
    }),
    prisma.availabilityBlock.findMany({
      where: { startAt: { lt: end }, endAt: { gt: start } },
      include: { vehicle: { select: { name: true } } },
    }),
    prisma.vehicle.count({ where: { isActive: true } }),
    prisma.vehicle.count({ where: { isSampleData: true } }),
    prisma.booking.count({ where: { bookingStatus: "PENDING_PAYMENT" } }),
    prisma.review.count({ where: { moderationStatus: "PENDING" } }),
    prisma.contactInquiry.count({ where: { resolvedAt: null } }),
    prisma.booking.findMany({
      where: { bookingStatus: { in: ["IN_PROGRESS", "CONFIRMED"] }, returnAt: { lt: now } },
      orderBy: { returnAt: "asc" },
      select: { id: true, bookingReference: true, customerName: true },
    }),
    prisma.payment.aggregate({
      where: { mode, status: { in: ["CAPTURED", "REFUNDED", "PARTIALLY_REFUNDED"] } },
      _sum: { amountPaise: true },
    }),
    prisma.refund.aggregate({
      where: { status: "PROCESSED", payment: { mode } },
      _sum: { amountPaise: true },
    }),
    getCompanySettings(),
    prisma.booking.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { vehicle: { select: { name: true } } },
    }),
    prisma.booking.count({ where: { bookingStatus: "COMPLETED" } }),
    prisma.booking.count({ where: { bookingStatus: "CONFIRMED", pickupAt: { gte: now } } }),
    prisma.booking.count({ where: { createdAt: when } }),
    prisma.vehicle.count(),
  ]);
  const events = trips
    .flatMap((trip) => [
      { trip, time: trip.pickupAt, label: "Pickup" },
      { trip, time: trip.returnAt, label: "Return" },
    ])
    .filter((e) => e.time >= start && e.time < end)
    .sort((a, b) => +a.time - +b.time);
  const pickups = events.filter((e) => e.label === "Pickup").length;
  const missing = trips.filter((t) => !t.dispatch);
  const net = (captured._sum.amountPaise ?? 0) - (refunded._sum.amountPaise ?? 0);
  const heading = start.toLocaleDateString("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    <div className="space-y-8">
      <header>
        <div>
          <p className="desk-label">Daily desk · Jaipur · IST</p>
          <h1>{heading}</h1>
        </div>
        <form className="desk-tools">
          <input
            type="date"
            name="day"
            aria-label="Schedule date"
            key={date}
            defaultValue={date}
            required
          />
          <button className="desk-action primary">Show day</button>
          {date !== today && (
            <Link className="desk-action" href="/admin/dashboard">
              Today
            </Link>
          )}
        </form>
      </header>
      <div className="desk-totals">
        <div>
          <span>Scheduled pickups</span>
          <strong>{pickups}</strong>
        </div>
        <div>
          <span>Scheduled returns</span>
          <strong>{events.length - pickups}</strong>
        </div>
        <div>
          <span>New bookings</span>
          <strong>{created}</strong>
        </div>
        <Link href="/admin/payments">
          <span>Net receipts · {mode.toLowerCase()} · all time</span>
          <strong>{formatINRPaise(net)}</strong>
        </Link>
      </div>
      <div className="desk-columns">
        <div className="space-y-8">
          <section>
            <div className="desk-line">
              <h2>Dispatch schedule</h2>
              <Link className="underline" href="/admin/availability">
                Manage availability
              </Link>
            </div>
            {events.map(({ trip, time, label }) => (
              <div className="desk-line" key={trip.id + label}>
                <div className="w-24">
                  <b>{formatTimeIST(time)}</b>
                  <small>{label}</small>
                </div>
                <Link className="flex-1 basis-48" href={`/admin/bookings/${trip.id}`}>
                  <b>{trip.vehicle.name}</b>
                  <small>
                    {trip.pickupLocation} to {trip.destination}
                  </small>
                  <small>
                    {trip.customerName} · {trip.dispatch?.driverName ?? "Driver needed"}
                  </small>
                </Link>
                <a href={`tel:${trip.customerPhone}`}>Call guest</a>
              </div>
            ))}
            {!events.length && (
              <p className="desk-empty">No pickups or returns scheduled for this day.</p>
            )}
            {trips
              .filter((t) => t.pickupAt < start && t.returnAt >= end)
              .map((t) => (
                <Link className="desk-line" key={t.id} href={`/admin/bookings/${t.id}`}>
                  {t.vehicle.name} · Multi-day trip to {t.destination}
                </Link>
              ))}
            {blocks.map((block) => (
              <Link className="desk-line" key={block.id} href="/admin/availability">
                {block.vehicle.name}
                <span>Blocked · {block.reason}</span>
              </Link>
            ))}
          </section>
          <section>
            <h2>Latest bookings</h2>
            {!recent.length && (
              <p className="desk-empty">
                No reservations yet.{" "}
                <Link className="underline" href="/admin/vehicles">
                  Review fleet listings
                </Link>
              </p>
            )}
            {recent.map((b) => (
              <Link className="desk-line" key={b.id} href={`/admin/bookings/${b.id}`}>
                <div>
                  {b.customerName}
                  <small>
                    {b.bookingReference} · {b.vehicle.name}
                  </small>
                </div>
                <span>{b.bookingStatus.replaceAll("_", " ").toLowerCase()}</span>
              </Link>
            ))}
          </section>
        </div>
        <div className="space-y-8">
          <section>
            <h2>Follow up</h2>
            {late.map((t) => (
              <Link key={t.id} className="desk-line text-copper" href={`/admin/bookings/${t.id}`}>
                Past return time · {t.customerName} · {t.bookingReference}
              </Link>
            ))}
            {missing.map((t) => (
              <Link key={t.id} className="desk-line text-copper" href={`/admin/bookings/${t.id}#driver`}>
                Assign driver · {t.vehicle.name}
              </Link>
            ))}
            <Link className="desk-line" href="/admin/inquiries">
              Open inquiries <b>{open}</b>
            </Link>
            <Link className="desk-line" href="/admin/bookings?status=PENDING_PAYMENT">
              Awaiting payment <b>{holds}</b>
            </Link>
            <Link className="desk-line" href="/admin/reviews">
              Reviews pending <b>{reviews}</b>
            </Link>
          </section>
          <section>
            <h2>Business overview</h2>
            <Link className="desk-line" href="/admin/vehicles">
              Active fleet{" "}
              <b>
                {active} of {total}
              </b>
            </Link>
            <Link className="desk-line" href="/admin/bookings?status=CONFIRMED">
              Upcoming confirmed <b>{upcoming}</b>
            </Link>
            <Link className="desk-line" href="/admin/bookings?status=COMPLETED">
              Completed trips <b>{completed}</b>
            </Link>
            <div className="desk-tools mt-5">
              <Link className="desk-action primary" href="/admin/bookings/new">
                New booking
              </Link>
              <Link className="desk-action" href="/admin/availability">
                Block dates
              </Link>
            </div>
          </section>
          {(!settings.isProfileVerified || samples > 0) && (
            <div className="desk-note">
              <p className="desk-label mb-2">Before launch</p>
              {!settings.isProfileVerified && (
                <Link href="/admin/settings" className="block underline">
                  Verify company details
                </Link>
              )}
              {samples > 0 && (
                <Link href="/admin/vehicles" className="block underline">
                  Review sample vehicles ({samples})
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
