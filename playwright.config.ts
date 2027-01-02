import "./tests/e2e/check-target";
import { defineConfig } from "@playwright/test";

const baseURL = "http://localhost:3150";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "mobile",
      use: {
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
        reducedMotion: "reduce",
      },
    },
  ],
  webServer: {
    command: "npm run start -- --hostname localhost --port 3150",
    url: baseURL,
    reuseExistingServer: false,
    env: {
      NEXT_PUBLIC_APP_URL: baseURL,
      RAZORPAY_KEY_ID: "",
      RAZORPAY_KEY_SECRET: "",
      RAZORPAY_WEBHOOK_SECRET: "",
      SMTP_HOST: "",
      SMTP_USER: "",
      SMTP_PASS: "",
      CLOUDINARY_API_KEY: "",
    },
  },
});
