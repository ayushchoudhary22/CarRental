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
  await page.getByLabel("Destination / Route").fill("Udaipur");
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
