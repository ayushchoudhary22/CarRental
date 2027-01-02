import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Essential Only" }).click();
});

test("round trip estimate carries through to a live vehicle quote", async ({ page }) => {
  const fare = page.locator('form[action="/book"]').last();
  await fare.getByRole("button", { name: "Udaipur" }).click();
  await fare.getByRole("combobox").selectOption("honda-city-zx");
  await expect(fare.locator('[name="km"]')).toHaveValue("820");
  await fare.getByRole("button", { name: "Choose dates" }).click();
  await expect(page).toHaveURL(/\/book\?.*vehicle=honda-city-zx/);
  await page.getByRole("button", { name: "Continue to Journey Details" }).click();
  await expect(page.getByLabel(/Estimated Total Distance/)).toHaveValue("820");
  await expect(page.getByLabel("Destination / Route")).toHaveValue("Udaipur");
  await page.getByRole("button", { name: "Check Availability & Quote" }).click();
  await expect(page.getByText(/Honda City ZX is open for your schedule/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to Passenger Details" })).toBeEnabled();
});

test("fleet layout and motion preferences survive navigation to booking", async ({ page }) => {
  await page.getByRole("link", { name: /Explore our fleet/i }).click();
  await expect(page).toHaveURL(/\/fleet$/);
  const cars = page.locator(".fleet-entry");
  await expect(cars).toHaveCount(5);
  await cars.last().scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => cars.last().evaluate((el) => el.getAnimations({ subtree: true }).length))
    .toBe(0);
  const reserve = cars.last().getByRole("link", { name: "Reserve" });
  const href = await reserve.getAttribute("href");
  await reserve.click();
  await expect(page).toHaveURL(href!);
});

test("the 360 viewer responds to keyboard control", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const viewer = page.getByRole("slider", { name: /Vintage touring car/ });
  await viewer.scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Spin 360°" })).toBeEnabled();
  await viewer.press("End");
  await viewer.press("ArrowRight");
  await expect(viewer).toHaveAttribute("aria-valuenow", "0");
});

test("changing a car preserves the selection when returning from journey details", async ({ page, isMobile }) => {
  await page.goto("/book");
  const car = "Toyota Innova Crysta GX";
  const picker = page.getByRole("combobox", { name: "Choose your car" });
  if (isMobile) {
    await picker.selectOption({ label: car });
  } else {
    await page.getByRole("radio", { name: new RegExp(car) }).check();
  }
  const preview = page.getByRole("heading", { name: car });
  await expect(preview).toBeVisible();
  await page.getByRole("button", { name: "Continue to Journey Details" }).click();
  await expect(page.getByRole("navigation", { name: /Step 2 of 6/ })).toBeFocused();
  await page.getByRole("button", { name: "Change Car" }).click();
  await expect(preview).toBeVisible();
});

test("navigate to the fleet, filter by seats and reset", async ({ page, isMobile }) => {
  const menu = page.getByRole("button", { name: "Toggle navigation menu" });
  if (isMobile) {
    await menu.click();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await menu.click();
  }
  await page.locator("header").getByRole("link", { name: "Our Fleet" }).click();
  await page.getByLabel("Minimum Seats").selectOption("7");
  await page.getByRole("button", { name: "Apply filters" }).click();
  const cars = page.locator(".fleet-entry");
  await expect(cars).toHaveCount(3);
  await page.getByRole("link", { name: "Reset" }).click();
  await expect(cars).toHaveCount(5);
});

test("destination guides prefill round trip details", async ({ page }) => {
  await page.goto("/destinations");
  await page.getByRole("link", { name: /Jaipur to Agra/ }).click();
  await expect(page).toHaveTitle(/Jaipur to Agra/);
  await page.getByRole("link", { name: "Choose a car for Agra" }).click();
  await page.getByRole("button", { name: "Continue to Journey Details" }).click();
  await expect(page.getByLabel("Destination / Route")).toHaveValue("Agra");
  await expect(page.getByLabel(/Estimated Total Distance/)).toHaveValue("500");
});

test("readiness and public routes exclude private account content", async ({ request, page }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ ok: true });
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/destinations/jaipur-to-pushkar");
  expect(sitemap).not.toContain("/bookings/");
  await page.goto("/admin/reports");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.goto("/bookings/unknown/invoice");
  await expect(page).toHaveURL(/\/login/);
});
