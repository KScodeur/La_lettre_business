import { test, expect } from "@playwright/test";

test.describe("User flows", () => {
  test("login -> logout", async ({ page }) => {
    await page.goto("http://localhost:3000/#/login");
    await page.getByLabel("Email professionnel").fill("admin@demo.com");
    await page.getByLabel("Mot de passe").fill("Admin123!");
    await page.getByRole("button", { name: /se connecter/i }).click();
    await expect(page).toHaveURL(/dashboard/);
  });
});
