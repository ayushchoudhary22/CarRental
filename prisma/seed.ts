import { PrismaClient, VehicleCategory, TransmissionType, FuelType } from "@prisma/client";

const prisma = new PrismaClient();

const SAMPLE_DISCLAIMER =
  "Development sample record — update specifications, verified rates, private registration number, and genuine vehicle photographs from the Admin Dashboard before launch.";

const SAMPLE_VEHICLES = [
  {
    slug: "maruti-suzuki-dzire-zxi",
    name: "Maruti Suzuki Dzire ZXi",
    brand: "Maruti Suzuki",
    model: "Dzire ZXi",
    manufacturingYear: 2024,
    registrationNumber: "SAMPLE-RJ14-01",
    category: VehicleCategory.SEDAN,
    seatingCapacity: 5,
    luggageCapacity: 2,
    luggageNote: "2 large suitcases + 1 cabin bag",
    hasAc: true,
    transmission: TransmissionType.MANUAL,
    fuelType: FuelType.PETROL,
    description:
      "Refined compact sedan suited for Jaipur airport transfers, city errands, and comfortable outstation highway journeys across Rajasthan.",
    specifications: {
      airConditioning: "Automatic Climate Control with Rear AC Vents",
      seatingNote: "4 passengers + chauffeur (5 total capacity)",
      safety: "Dual Airbags, ABS with EBD, Rear Parking Sensors",
      sampleStatus: "Sample development vehicle — verify exact trim specs in Admin",
    },
    mainImageUrl: null,
    mainImageAlt: "Maruti Suzuki Dzire ZXi sedan — genuine photograph pending admin upload",
    perKmRatePaise: 1300,
    dailyRentalRatePaise: 325000,
    minRentalDays: 1,
    minDailyKm: 250,
    extraKmRatePaise: 1300,
    driverAllowancePaise: 35000,
    tollPolicy: "State highway tolls and expressway FASTag charges payable as per actuals.",
    parkingPolicy: "Airport, monument, and hotel parking payable as per actual receipts.",
    estimatedTollPerDayPaise: 0,
    estimatedParkingPerDayPaise: 0,
    securityDepositPaise: 0,
    isAvailable: true,
    isFeatured: false,
    isActive: true,
    isSampleData: true,
    sampleDisclaimer: SAMPLE_DISCLAIMER,
  },
  {
    slug: "honda-city-zx",
    name: "Honda City ZX",
    brand: "Honda",
    model: "City ZX",
    manufacturingYear: 2024,
    registrationNumber: "SAMPLE-RJ14-02",
    category: VehicleCategory.EXECUTIVE_SEDAN,
    seatingCapacity: 5,
    luggageCapacity: 3,
    luggageNote: "3 full-size suitcases",
    hasAc: true,
    transmission: TransmissionType.AUTOMATIC,
    fuelType: FuelType.PETROL,
    description:
      "Quiet executive sedan offering generous rear legroom and composed highway manners for corporate travel from Jaipur to Udaipur, Jodhpur, or Delhi.",
    specifications: {
      airConditioning: "Automatic Climate Control with Rear AC Vents",
      seatingNote: "4 passengers + chauffeur (5 total capacity)",
      safety: "6 Airbags, Vehicle Stability Assist, LaneWatch Camera",
      sampleStatus: "Sample development vehicle — verify exact trim specs in Admin",
    },
    mainImageUrl: null,
    mainImageAlt: "Honda City ZX executive sedan — genuine photograph pending admin upload",
    perKmRatePaise: 1600,
    dailyRentalRatePaise: 400000,
    minRentalDays: 1,
    minDailyKm: 250,
    extraKmRatePaise: 1600,
    driverAllowancePaise: 40000,
    tollPolicy: "Highway and expressway tolls payable as per actual FASTag receipts.",
    parkingPolicy: "Parking fees at venues, airports, and hotels payable as per actuals.",
    estimatedTollPerDayPaise: 0,
    estimatedParkingPerDayPaise: 0,
    securityDepositPaise: 0,
    isAvailable: true,
    isFeatured: true,
    isActive: true,
    isSampleData: true,
    sampleDisclaimer: SAMPLE_DISCLAIMER,
  },
  {
    slug: "maruti-suzuki-ertiga-zxi-plus",
    name: "Maruti Suzuki Ertiga ZXi+",
    brand: "Maruti Suzuki",
    model: "Ertiga ZXi+",
    manufacturingYear: 2024,
    registrationNumber: "SAMPLE-RJ14-03",
    category: VehicleCategory.SUV,
    seatingCapacity: 7,
    luggageCapacity: 4,
    luggageNote: "4 suitcases with split-fold third row",
    hasAc: true,
    transmission: TransmissionType.MANUAL,
    fuelType: FuelType.PETROL,
    description:
      "Practical 7-seater family MPV with roof-mounted rear cooling for comfortable multi-day Rajasthan family journeys and airport group arrivals.",
    specifications: {
      airConditioning: "Dual-Zone Automatic AC with Roof Rear Blower",
      seatingNote: "Up to 6 passengers + chauffeur (7 total capacity)",
      safety: "4 Airbags, ESP with Hill Hold, ABS with EBD",
      sampleStatus: "Sample development vehicle — verify exact trim specs in Admin",
    },
    mainImageUrl: null,
    mainImageAlt: "Maruti Suzuki Ertiga ZXi+ 7-seater — genuine photograph pending admin upload",
    perKmRatePaise: 1700,
    dailyRentalRatePaise: 425000,
    minRentalDays: 1,
    minDailyKm: 250,
    extraKmRatePaise: 1700,
    driverAllowancePaise: 40000,
    tollPolicy: "Toll charges excluded from base km rate; billed as per actual receipts.",
    parkingPolicy: "Parking charges payable directly or settled on final trip invoice.",
    estimatedTollPerDayPaise: 0,
    estimatedParkingPerDayPaise: 0,
    securityDepositPaise: 0,
    isAvailable: true,
    isFeatured: false,
    isActive: true,
    isSampleData: true,
    sampleDisclaimer: SAMPLE_DISCLAIMER,
  },
  {
    slug: "toyota-innova-crysta-gx",
    name: "Toyota Innova Crysta GX",
    brand: "Toyota",
    model: "Innova Crysta GX",
    manufacturingYear: 2024,
    registrationNumber: "SAMPLE-RJ14-04",
    category: VehicleCategory.SUV,
    seatingCapacity: 7,
    luggageCapacity: 5,
    luggageNote: "5 suitcases + cabin luggage",
    hasAc: true,
    transmission: TransmissionType.MANUAL,
    fuelType: FuelType.DIESEL,
    description:
      "Long-distance highway tourer known for plush captain-style cabin stability, effortless diesel torque, and dependable multi-city comfort across Rajasthan.",
    specifications: {
      airConditioning: "Front & Rear Independent AC Vents",
      seatingNote: "6 passengers + chauffeur (7 total capacity)",
      safety: "3 Airbags, ABS with EBD, Vehicle Stability Control",
      sampleStatus: "Sample development vehicle — verify exact trim specs in Admin",
    },
    mainImageUrl: null,
    mainImageAlt: "Toyota Innova Crysta GX — genuine photograph pending admin upload",
    perKmRatePaise: 2000,
    dailyRentalRatePaise: 500000,
    minRentalDays: 1,
    minDailyKm: 250,
    extraKmRatePaise: 2000,
    driverAllowancePaise: 45000,
    tollPolicy: "All highway tolls and interstate border taxes payable as per actuals.",
    parkingPolicy: "Monument, station, airport, and hotel parking payable as per actuals.",
    estimatedTollPerDayPaise: 0,
    estimatedParkingPerDayPaise: 0,
    securityDepositPaise: 0,
    isAvailable: true,
    isFeatured: true,
    isActive: true,
    isSampleData: true,
    sampleDisclaimer: SAMPLE_DISCLAIMER,
  },
  {
    slug: "toyota-fortuner-4x2-at",
    name: "Toyota Fortuner 4x2 AT",
    brand: "Toyota",
    model: "Fortuner 4x2 AT",
    manufacturingYear: 2024,
    registrationNumber: "SAMPLE-RJ14-05",
    category: VehicleCategory.LUXURY_SUV,
    seatingCapacity: 7,
    luggageCapacity: 5,
    luggageNote: "5 large suitcases",
    hasAc: true,
    transmission: TransmissionType.AUTOMATIC,
    fuelType: FuelType.DIESEL,
    description:
      "Flagship full-size SUV combining commanding road presence, leather-appointed quiet cabin, and assured highway ride quality for executive and celebratory travel.",
    specifications: {
      airConditioning: "Dual-Zone Climate Control with Rear Roof Vents",
      seatingNote: "6 passengers + chauffeur (7 total capacity)",
      safety: "7 Airbags, Hill Assist Control, Brake Assist, Rear Camera",
      sampleStatus: "Sample development vehicle — verify exact trim specs in Admin",
    },
    mainImageUrl: null,
    mainImageAlt: "Toyota Fortuner 4x2 AT flagship SUV — genuine photograph pending admin upload",
    perKmRatePaise: 3200,
    dailyRentalRatePaise: 800000,
    minRentalDays: 1,
    minDailyKm: 250,
    extraKmRatePaise: 3200,
    driverAllowancePaise: 60000,
    tollPolicy: "Highway tolls and state permits payable as per actual FASTag/receipts.",
    parkingPolicy: "Venue and airport parking charges billed at actuals.",
    estimatedTollPerDayPaise: 0,
    estimatedParkingPerDayPaise: 0,
    securityDepositPaise: 500000,
    isAvailable: true,
    isFeatured: true,
    isActive: true,
    isSampleData: true,
    sampleDisclaimer: SAMPLE_DISCLAIMER,
  },
];

async function main() {
  console.log("Seeding YatraMarg Travels configuration and 5 sample starter vehicles...");

  await prisma.companySettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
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

  await prisma.rentalPolicy.upsert({
    where: { name: "Standard Jaipur Full-Car Rental Policy" },
    update: {},
    create: {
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
        "Free full refund when cancelled at least 24 hours before scheduled pickup (IST). Cancellations between 24 hours and 6 hours prior to pickup receive a 50% refund of the paid rental amount. Cancellations within 6 hours of pickup are non-refundable unless cancelled by YatraMarg Travels.",
      termsNotes:
        "Full-car rental with chauffeur or verified private hire across Jaipur and Rajasthan. Final invoice reconciles actual odometer kilometres, extra hours if applicable, state tolls, and parking receipts.",
    },
  });

  const existingVehicleCount = await prisma.vehicle.count();
  if (existingVehicleCount === 0) {
    for (const vehicle of SAMPLE_VEHICLES) {
      await prisma.vehicle.create({
        data: vehicle,
      });
    }
    console.log("Created 5 sample vehicles marked with isSampleData=true.");
  } else {
    console.log(`Skipped vehicle seeding: ${existingVehicleCount} vehicles already present.`);
  }

  console.log("Seed completed successfully (no default admin credentials created).");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
