import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";

export const getCompanySettings = cache(async () => {
  const existing = await prisma.companySettings.findUnique({
    where: { id: "default" },
  });

  if (existing) {
    return existing;
  }

  return prisma.companySettings.create({
    data: {
      id: "default",
      companyName: "YatraMarg Travels",
      tagline: "Jaipur Private Full-Car Rentals",
      phone: "+91 141 000 0000",
      whatsappNumber: "911410000000",
      email: "bookings@yatramargtravels.example",
      supportEmail: "support@yatramargtravels.example",
      grievanceOfficerName: "[Editable: Grievance Officer Name]",
      grievanceOfficerEmail: "privacy@yatramargtravels.example",
      officeAddress: "[Editable Jaipur Office Address, Jaipur, Rajasthan 302001]",
      city: "Jaipur",
      state: "Rajasthan",
      businessHours: "Monday to Sunday · 07:00 AM to 10:00 PM IST",
      gstin: "[Editable GSTIN if registered]",
      exposeRegistrationPublicly: false,
      enableEmailNotifications: false,
      isProfileVerified: false,
    },
  });
});

export async function getDefaultRentalPolicy() {
  const existing = await prisma.rentalPolicy.findFirst({
    where: { isDefault: true },
    orderBy: { createdAt: "asc" },
  });

  if (existing) {
    return existing;
  }

  return prisma.rentalPolicy.create({
    data: {
      name: "Standard Jaipur Full-Car Rental Policy",
      isDefault: true,
      bufferMinutesBetweenBookings: 60,
      reservationHoldMinutes: 15,
      taxRateBps: 500,
      advancePaymentPercent: 100,
      freeCancellationHours: 24,
      partialRefundHours: 6,
      partialRefundPercent: 50,
      noRefundWithinHours: 6,
      cancellationNotes:
        "Free full refund when cancelled at least 24 hours before scheduled pickup (IST). Cancellations between 24 hours and 6 hours prior to pickup receive a 50% refund. Cancellations within 6 hours of pickup are non-refundable unless cancelled by YatraMarg Travels.",
      termsNotes:
        "Full-car rental with verified private hire across Jaipur and Rajasthan. Final invoice reconciles actual odometer kilometres, state tolls, and parking receipts.",
    },
  });
}

// Keep setup values editable in the console without publishing them to customers.
export async function getPublicSettings() {
  const settings = await getCompanySettings();
  const email = (value: string) => value.endsWith(".example") ? "" : value;
  const phone = (value: string) => value.replace(/\D/g, "") === "911410000000" ? "" : value;
  return {
    ...settings,
    phone: phone(settings.phone),
    whatsappNumber: phone(settings.whatsappNumber),
    email: email(settings.email),
    supportEmail: email(settings.supportEmail),
    grievanceOfficerEmail: email(settings.grievanceOfficerEmail),
    grievanceOfficerName: settings.grievanceOfficerName.startsWith("[Editable")
      ? "Privacy team" : settings.grievanceOfficerName,
    officeAddress: settings.officeAddress.startsWith("[Editable")
      ? [settings.city, settings.state].join(", ") : settings.officeAddress,
  };
}
