import { test, expect } from "./fixtures.ts";

test("design-system ignores remote HTML and renders the shared static reference", async ({
  page,
}) => {
  const payload = {
    html: '<img src="invalid" onerror="window.__sonarXss=true"><div id="remote-xss">REMOTE_XSS</div>',
  };
  await page.route("**/api/design-system", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(payload),
    }),
  );

  try {
    await page.goto("/design-system/?lang=fr");

    // The intercepted response is only an authorization signal. Its markup
    // must never reach the DOM, while the shared local reference still renders.
    await expect(page.locator(".reference-gallery .house-mascot")).toHaveCount(5);
    await expect(page.locator("#remote-xss")).toHaveCount(0);
    await expect(page.locator("img[onerror]")).toHaveCount(0);
    await expect(page.locator("#design-system")).not.toContainText("REMOTE_XSS");
    expect(await page.evaluate(() => (window as any).__sonarXss)).toBeUndefined();
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
  } finally {
    await page.unroute("**/api/design-system");
  }
});
