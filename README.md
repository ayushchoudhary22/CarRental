# YatraMarg Travels — Jaipur Full-Car Rental Platform

Full-stack, production-oriented private car rental platform built for **YatraMarg Travels** (Jaipur, Rajasthan, India) using Next.js (App Router), TypeScript, PostgreSQL, Prisma ORM, Razorpay Standard Checkout, Tailwind CSS, GSAP + ScrollTrigger, and Lenis.

- **Currency:** INR (`₹`) stored in integer paise
- **Timezone:** `Asia/Kolkata` (IST, stored in UTC in PostgreSQL)
- **Date Display Format:** `DD-MM-YYYY`
- **Service Scope:** Private full-car rentals only (no buses, tempo travellers, or tour packages)

---

## Architecture & Security Highlights

1. **Database & Availability Concurrency (`PostgreSQL` + `Prisma`)**:
   - Normalized schema across `User`, `Session`, `VerificationToken`, `Vehicle`, `VehicleImage`, `AvailabilityBlock`, `Booking`, `BookingPricingSnapshot`, `Payment`, `Refund`, `WebhookEvent`, `Review`, `RentalPolicy`, `CompanySettings`, `AuditLog`, `ConsentRecord`, `ContactInquiry`, and `RateLimitEntry`.
   - Half-open booking intervals `[pickupAt, returnAt)` with admin-configurable turnaround buffer (`bufferMinutesBetweenBookings`, default 60 minutes) and checkout reservation hold (`reservationHoldMinutes`, default 15 minutes).
   - PostgreSQL `FOR UPDATE` row-level locking on `Vehicle` inside transactions + `idempotencyKey` uniqueness prevents double-booking race conditions and repeated button clicks.
   - Expired `PENDING_PAYMENT` holds are automatically released so abandoned payments never block the fleet.
2. **Server-Side Pricing Engine (`src/lib/pricing.ts`)**:
   - Computes `billedDays`, `chargeableKm = max(estimatedKm, billedDays * minDailyKm)`, `baseFarePaise`, driver allowance, tax (`taxRateBps`), refundable deposit, and `payableNowPaise` strictly on the server in integer paise.
   - Stores an immutable `BookingPricingSnapshot` per booking and reconciles final odometer readings (`actualKm`) and extra charges at trip completion.
3. **Razorpay Standard Checkout & Webhooks (`src/lib/razorpay.ts`, `src/lib/payment-service.ts`)**:
   - Server-side order creation (`POST /api/payments/razorpay/order`), HMAC-SHA256 payment signature verification (`crypto.timingSafeEqual`), and server-to-server payment status verification (`rzp.payments.fetch`).
   - Idempotent webhook handler (`POST /api/payments/razorpay/webhook`) verifying `x-razorpay-signature` and deduplicating via `WebhookEvent.eventId`.
   - Refund initiation through Razorpay on policy-eligible cancellations.
4. **Authentication & Security**:
   - HttpOnly, `SameSite=Lax` opaque session cookies backed by SHA-256 hashed server `Session` records (zero tokens in `localStorage`).
   - Adaptive `bcryptjs` password hashing, PostgreSQL-backed rate limiting, CSRF origin verification in `src/proxy.ts`, security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`), and strict private vehicle registration numbers (never returned publicly unless explicitly toggled by admin).
   - Genuine image upload validation (`detectImageMagicBytes` + `sharp` EXIF stripping & WebP re-encoding, supporting Cloudinary or local `/api/media/[filename]` storage).

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 20+ (tested on Node 22)
- PostgreSQL 16+ (via Docker Compose `docker compose up -d` or local PostgreSQL server)

### 2. Environment Configuration
Copy `.env.example` to `.env` and fill in strong secrets:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `SESSION_SECRET` — at least 32 random characters
- `ADMIN_BOOTSTRAP_TOKEN` — one-time secret required for web `/admin/setup`
- `CRON_SECRET` — secret bearer token for `/api/cron/expire-holds`

Optional / Integration variables:
- **Razorpay (Test Mode initially):** `RAZORPAY_KEY_ID` (`rzp_test_...`), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Cloudinary Image Storage:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (if omitted, validated WebP images are stored locally under `storage/uploads/` and served at `/api/media/[filename]`)
- **SMTP Email Notifications:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`

### 3. Install Dependencies, Migrate, and Seed Sample Fleet

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

The seed script creates:
- Default `CompanySettings` (with editable Jaipur business/legal placeholders flagged `isProfileVerified: false`)
- Default `RentalPolicy` (60 min turnaround buffer, 15 min checkout hold, 5% tax, 24h free / 6h 50% cancellation policy)
- **5 sample starter vehicles** flagged `isSampleData: true` (no fictional data is presented as verified fleet data, and no fake car photos or default admin credentials are created).

### 4. Create the First Administrator Account (Secure Setup)
Never use default credentials. Create the first admin via CLI:

```bash
npm run admin:setup
```

For local development only, visit `/admin/setup` in your browser and supply your `ADMIN_BOOTSTRAP_TOKEN` from `.env`. Once the first admin account is created, `/admin/setup` locks permanently.

### 5. Run Development or Production Server

```bash
npm run dev
# or production build & start:
npm run build
npm run start
```

---

## Testing & Verification

Run TypeScript type checking, ESLint, and unit + PostgreSQL integration tests:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Test coverage includes:
- `tests/unit/pricing-and-format.test.ts`: INR paise math, `DD-MM-YYYY` IST parsing, prompt fare example, odometer reconciliation, cancellation refund tiers.
- `tests/unit/security-and-storage.test.ts`: Magic-byte upload validation, fake SVG/text payload rejection, `sharp` WebP conversion, Razorpay payment & webhook HMAC signature verification.
- `tests/integration/booking-and-availability.test.ts`: PostgreSQL concurrent booking race-condition lock (`FOR UPDATE`), idempotency key deduplication, turnaround buffer enforcement, maintenance block conflicts, expired hold release, signed webhook idempotency, and review completion/duplicate guards.

---

## Deployment Checklist (Vercel + Managed PostgreSQL)

1. Provision Managed PostgreSQL (e.g., Neon, Supabase, RDS) and configure `DATABASE_URL`.
2. Configure environment variables in Vercel (`SESSION_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`, Razorpay keys, Cloudinary keys, and optional SMTP credentials).
   - **Important for Vercel/Serverless:** Configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in production because serverless filesystems are ephemeral.
3. Run database migrations during deployment: `npm run prisma:deploy` followed by `npm run prisma:seed` (initial deploy only) and `npm run admin:setup`.
4. Configure Razorpay Webhook endpoint in your Razorpay Dashboard pointing to:
   `https://<your-domain>/api/payments/razorpay/webhook`
   with events `payment.captured`, `payment.authorized`, `payment.failed`, `refund.processed`, `refund.failed` and matching `RAZORPAY_WEBHOOK_SECRET`.
5. Configure a scheduled cron job (`POST /api/cron/expire-holds` with `Authorization: Bearer <CRON_SECRET>`) every 5–10 minutes to expire abandoned checkout holds proactively.
6. Log in to `/admin/settings` and `/admin/vehicles` to replace sample records, upload real vehicle photographs, set verified Jaipur office/GSTIN/grievance details, and have all legal policy pages reviewed by a qualified Indian legal advisor prior to launch.

## Owner desk

Run `npm run prisma:deploy` and `npm run prisma:generate` before starting this release. The owner desk migration adds driver assignments and inquiry resolution dates. Existing inquiries start open.

- Sign in at `/admin/login`. Use the first administrator setup above if needed.
- The daily desk uses Jaipur time. Pick a date for dispatch, returns and fleet blocks. Follow-up items and all-time receipts reflect the current records.
- In Bookings, choose New booking to check a fare. For a registered customer, use the account email to place a temporary payment hold. The customer pays in My Bookings. Confirmed trips and payment holds are distinct.
- Open a confirmed or ongoing trip to assign a driver. Use the same mobile number consistently. Overlap checks use the number and scheduled trip times. Notes are private to administrators.
- Open Inquiries to call or email a guest. Email links launch your mail app. Mark the inquiry resolved after replying.
- Payments separates live and test records. Net receipts subtract processed refunds from captured payments. They exclude operating costs, payment processing fees and cash transactions.

## Google Search launch

1. Publish the app on a public HTTPS domain with a production database. Replace sample cars and placeholder business details with the owner's actual inventory and contact information.
2. Set `NEXT_PUBLIC_APP_URL` to the public origin before building. Rebuild after changing it. Check that `/robots.txt`, `/sitemap.xml` and page canonical URLs use the same HTTPS domain.
3. Verify ownership in Google Search Console using DNS or the URL-prefix HTML tag method. For the tag method set `GOOGLE_SITE_VERIFICATION` to the content value only and redeploy.
4. Submit `sitemap.xml` in Search Console. Inspect the homepage and a vehicle page with the live URL test, request indexing and monitor the Pages report. Indexing and ranking are up to Google.

The trip selector uses editable planning examples. The road drawings are illustrative. Check distances against the actual pickup, stops and return route before confirming a quote.

## Security rollout

- Apply `npm run prisma:deploy` to a staging copy first. Migration `20270102070000_private_tables` enables PostgreSQL row security on 19 application tables. With no policies, ordinary non-owner roles cannot access rows. Table owners, superusers and BYPASSRLS roles bypass that restriction. Prisma currently enforces customer ownership in server queries. This is not per-customer database isolation.
- If the runtime role differs from the migration owner, provision explicit policies and least-privilege grants for the dedicated backend role before rolling out the migration. Verify bookings, staff actions and background jobs using that role in staging. Never grant browser roles backend permissions. Keep database credentials server-side.
- Set `NEXT_PUBLIC_APP_URL` to the exact HTTPS origin customers use. Redirect alternate domains before sign-in. Supply secrets via the hosting secret store. Provision the first production administrator with `npm run admin:setup`. Web setup is limited to development.
- Configure the trusted proxy to replace forwarded IP headers, limit multipart bodies to 6 MiB before buffering, and serve only the application and its intended static files. Individual images must be JPEG, PNG or WebP up to 5 MiB and 25 megapixels. Keep local storage outside public or configure Cloudinary.
- Use Razorpay test mode to exercise checkout, signed webhook delivery and refunds before switching to live credentials. Monitor webhook processing errors. Reconcile late captures with the provider and verify availability before confirming a released reservation. Client checkout dismissal is informational.
- Run `npm test` against an isolated migrated test database, then `npm run lint` and `npm run build`. No coupon redemption or AI tool execution is part of this release.

## Phase 1 verification

The GitHub Actions workflow in `.github/workflows/verify.yml` runs on pull requests and pushes to main. It starts disposable PostgreSQL 17, migrates and seeds five sample vehicles, then builds, type-checks, lints and runs Vitest and Playwright. The workflow only reads repository contents. No deployment credentials are needed.

To reproduce in a clean local checkout, use Node 22 and an empty dedicated PostgreSQL test database. Export its local connection string with the `car_test` schema in a separate terminal. Replace the example connection details before running these commands. Never point tests or the seed command at a client database.

```bash
export DATABASE_URL='postgresql://user:password@localhost:5432/rental_ci?schema=car_test'
export NEXT_PUBLIC_APP_URL='http://localhost:3150'
npm ci
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
npx --no-install playwright install chromium
npm run verify
```

The browser tests start their own production build on port 3150. They cover estimate to quote, fleet navigation, mobile overflow, reduced motion and keyboard rotation. They stop before passenger registration or payment. Use `npm run test:e2e` to repeat just the browser suite after building with the test settings. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for an existing Chromium installation. Failure traces and screenshots are saved under `test-results/` and retained for three days in CI.

The app now reads all alternative vehicle calendars in a batch. These suggestions are advisory. Reservation creation still checks availability inside a transaction with a vehicle lock. Keep live availability and customer data out of shared caches.

## Production operations

See the [AWS Lightsail deployment, monitoring and restore runbook](deploy/README.md).
