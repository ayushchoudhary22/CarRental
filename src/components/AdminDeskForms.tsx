"use client";

import { useActionState, useState } from "react";
import { saveDriver, setInquiryResolved } from "@/app/admin/(protected)/actions";
import type { Dispatch } from "@prisma/client";

export function DriverForm({ id, driver }: { id: string; driver: Dispatch | null }) {
  const [message, submit, pending] = useActionState(saveDriver.bind(null, id), "");
  const [name, setName] = useState(driver?.driverName ?? "");
  const [phone, setPhone] = useState(driver?.driverPhone ?? "");
  const [notes, setNotes] = useState(driver?.notes ?? "");
  return (
    <form action={submit} id="driver" className="desk-note space-y-3 scroll-mt-24">
      <h2>Driver assignment</h2>
      <label className="grid">
        Driver name
        <input
          required
          name="name"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label className="grid">
        Mobile number (India)
        <input
          required
          name="phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </label>
      <label className="grid">
        Private trip notes
        <textarea
          name="notes"
          maxLength={500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button className="desk-action primary" disabled={pending}>
          {pending ? "Saving…" : "Save driver"}
        </button>
        {driver && <a href={"tel:+91" + driver.driverPhone}>Call {driver.driverName}</a>}
      </div>
      <p role="status">{message}</p>
    </form>
  );
}

export function InquiryAction({ id, resolved }: { id: string; resolved: boolean }) {
  const [message, submit, pending] = useActionState(() => setInquiryResolved(id, !resolved), "");
  return (
    <form action={submit}>
      <button className="desk-action" disabled={pending}>
        {pending ? "Saving…" : resolved ? "Reopen" : "Mark resolved"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
