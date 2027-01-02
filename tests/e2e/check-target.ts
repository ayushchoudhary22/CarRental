const db = new URL(process.env.DATABASE_URL || "postgresql://localhost/");
if (!["localhost", "127.0.0.1"].includes(db.hostname) || db.searchParams.get("schema") !== "car_test") {
  throw new Error("Use a local DATABASE_URL with schema=car_test. See README.");
}

if (process.env.NEXT_PUBLIC_APP_URL !== "http://localhost:3150") {
  throw new Error("Set NEXT_PUBLIC_APP_URL=http://localhost:3150 before the test build.");
}
