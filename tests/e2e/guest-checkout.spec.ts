import { expect, test } from "@playwright/test";

// Needs a seeded database, Stripe test keys and `stripe listen` forwarding to the app.
test("a guest buys a piece with a test card", async ({ page }) => {
  await page.goto("/shop?sort=price_asc&category=keychain");
  await page.locator("main ul li a").filter({ hasNotText: "Sold out" }).first().click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.goto("/cart");
  await page.getByRole("button", { name: "Go to payment" }).click();

  await page.waitForURL(/checkout\.stripe\.com/);
  await page.getByLabel("Email").fill("guest@example.com");
  await page.locator("#shippingName").fill("Test Guest");
  await page.locator("#shippingCountry").selectOption("FR");
  await page.locator("#shippingAddressLine1").fill("1 Rue de Test");
  await page.locator("#shippingPostalCode").fill("69001");
  await page.locator("#shippingLocality").fill("Lyon");
  await page.locator("#cardNumber").fill("4242424242424242");
  await page.locator("#cardExpiry").fill("12 / 34");
  await page.locator("#cardCvc").fill("123");
  await page.locator("#billingName").fill("Test Guest");
  await page.getByTestId("hosted-payment-submit-button").click();

  await page.waitForURL(/checkout\/success/);
  await expect(page.getByText(/K4C-/)).toBeVisible();
  await expect(page.getByText("Your payment is confirmed")).toBeVisible({ timeout: 60_000 });
});
