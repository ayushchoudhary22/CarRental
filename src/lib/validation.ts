import { z } from "zod";

export const indianPhoneSchema = z
  .string()
  .trim()
  .transform((val) => val.replace(/[\s\-()]/g, ""))
  .refine(
    (val) => /^(\+91)?[6-9]\d{9}$/.test(val),
    "Please enter a valid 10-digit Indian mobile number (e.g. +91 98290 12345)."
  );

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(128, "Password must be at most 128 characters.")
  .refine((val) => /[A-Za-z]/.test(val) && /[0-9]/.test(val), {
    message: "Password must include at least one letter and one number.",
  });

export const adminStrongPasswordSchema = z
  .string()
  .min(12, "Admin password must be at least 12 characters long.")
  .max(128, "Password must be at most 128 characters.")
  .refine(
    (val) =>
      /[A-Z]/.test(val) &&
      /[a-z]/.test(val) &&
      /[0-9]/.test(val) &&
      /[^A-Za-z0-9]/.test(val),
    "Admin password must include uppercase, lowercase, number, and special character."
  );

export const registerSchema = z.strictObject({
  fullName: z.string().trim().min(2, "Full name is required.").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(160),
  phone: indianPhoneSchema,
  password: strongPasswordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(160),
  password: z.string().min(1, "Password is required.").max(128),
});

export const profileUpdateSchema = z.strictObject({
  fullName: z.string().trim().min(2, "Full name is required.").max(100),
  phone: indianPhoneSchema,
});

export const vehicleInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().min(2).max(60),
  model: z.string().trim().min(1).max(80),
  manufacturingYear: z.coerce.number().int().min(2005).max(2030),
  registrationNumber: z.string().trim().min(4).max(32).toUpperCase(),
  category: z.enum(["SEDAN", "EXECUTIVE_SEDAN", "SUV", "LUXURY_SUV", "HATCHBACK"]),
  seatingCapacity: z.coerce.number().int().min(2).max(9),
  luggageCapacity: z.coerce.number().int().min(0).max(12),
  luggageNote: z.string().trim().max(160).optional().nullable(),
  hasAc: z.boolean().default(true),
  transmission: z.enum(["MANUAL", "AUTOMATIC"]),
  fuelType: z.enum(["PETROL", "DIESEL", "HYBRID", "CNG", "ELECTRIC"]),
  description: z.string().trim().min(15).max(2000),
  specifications: z.record(z.string(), z.string()).optional().nullable(),
  mainImageUrl: z.string().trim().max(500).optional().nullable(),
  mainImagePublicId: z.string().trim().max(300).optional().nullable(),
  mainImageAlt: z.string().trim().max(240).optional().nullable(),
  perKmRatePaise: z.coerce.number().int().min(100).max(500000),
  dailyRentalRatePaise: z.coerce.number().int().min(0).max(10000000),
  minRentalDays: z.coerce.number().int().min(1).max(30),
  minDailyKm: z.coerce.number().int().min(50).max(1000),
  extraKmRatePaise: z.coerce.number().int().min(100).max(500000),
  driverAllowancePaise: z.coerce.number().int().min(0).max(1000000),
  tollPolicy: z.string().trim().min(5).max(500),
  parkingPolicy: z.string().trim().min(5).max(500),
  estimatedTollPerDayPaise: z.coerce.number().int().min(0).max(1000000).default(0),
  estimatedParkingPerDayPaise: z.coerce.number().int().min(0).max(1000000).default(0),
  securityDepositPaise: z.coerce.number().int().min(0).max(50000000).default(0),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  isSampleData: z.boolean().default(false),
});

export const availabilityCheckSchema = z.strictObject({
  vehicleId: z.string().trim().min(1),
  pickupDate: z.string().trim().min(8),
  pickupTime: z.string().trim().regex(/^\d{2}:\d{2}$/, "Invalid pickup time."),
  returnDate: z.string().trim().min(8),
  returnTime: z.string().trim().regex(/^\d{2}:\d{2}$/, "Invalid return time."),
  estimatedKm: z.union([z.number(), z.string().regex(/^\d{1,5}$/).transform(Number)]).pipe(z.number().int().min(10, "Estimated distance must be at least 10 km.").max(50000)),
});

export const createBookingSchema = availabilityCheckSchema.extend({
  pickupLocation: z.string().trim().min(3, "Pickup location is required.").max(240),
  destination: z.string().trim().min(2, "Destination is required.").max(240),
  customerName: z.string().trim().min(2, "Customer full name is required.").max(100),
  customerPhone: indianPhoneSchema,
  customerEmail: z.string().trim().toLowerCase().email("Valid email address is required."),
  customerNotes: z.string().trim().max(1000).optional().nullable(),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const reviewCreateSchema = z.object({
  bookingId: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().min(10, "Please write at least 10 characters.").max(1500),
});

export const availabilityBlockSchema = z.object({
  vehicleId: z.string().trim().min(1),
  startDate: z.string().trim().min(8),
  startTime: z.string().trim().regex(/^\d{2}:\d{2}$/),
  endDate: z.string().trim().min(8),
  endTime: z.string().trim().regex(/^\d{2}:\d{2}$/),
  type: z.enum(["MAINTENANCE", "OWNER_HOLD", "EXTERNAL_BOOKING"]),
  reason: z.string().trim().min(3).max(300),
});

export const rentalPolicyUpdateSchema = z.object({
  bufferMinutesBetweenBookings: z.coerce.number().int().min(0).max(1440),
  reservationHoldMinutes: z.coerce.number().int().min(5).max(120),
  taxRateBps: z.coerce.number().int().min(0).max(2800),
  advancePaymentPercent: z.coerce.number().int().min(10).max(100),
  freeCancellationHours: z.coerce.number().int().min(0).max(720),
  partialRefundHours: z.coerce.number().int().min(0).max(720),
  partialRefundPercent: z.coerce.number().int().min(0).max(100),
  noRefundWithinHours: z.coerce.number().int().min(0).max(720),
  cancellationNotes: z.string().trim().min(10).max(2000),
  termsNotes: z.string().trim().min(10).max(2000),
});

export const companySettingsUpdateSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(2).max(180),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  heroImageUrl: z.string().trim().max(500).optional().nullable(),
  phone: z.string().trim().min(6).max(30),
  whatsappNumber: z.string().trim().min(8).max(20),
  email: z.string().trim().email().max(160),
  supportEmail: z.string().trim().email().max(160),
  grievanceOfficerName: z.string().trim().min(2).max(120),
  grievanceOfficerEmail: z.string().trim().email().max(160),
  officeAddress: z.string().trim().min(5).max(400),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  businessHours: z.string().trim().min(5).max(160),
  gstin: z.string().trim().max(60).optional().nullable(),
  exposeRegistrationPublicly: z.boolean(),
  enableEmailNotifications: z.boolean(),
  isProfileVerified: z.boolean(),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: indianPhoneSchema,
  email: z.string().trim().toLowerCase().email().max(160),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
});

export const consentSchema = z.object({
  essentialAccepted: z.literal(true),
  analyticsAccepted: z.boolean(),
  policyVersion: z.string().trim().min(1).max(32),
});

export function getZodErrorMessage(error: z.ZodError): string {
  return error.issues[0]?.message || "Invalid input provided.";
}
