import { test, expect } from "@playwright/test";

test("public invitation rendering keeps a malicious recipient as inert input text", async ({
  page,
}) => {
  const payload =
    '\"><img src="invalid" onerror="window.__sonarMainXss=true"><div id="remote-main-xss">REMOTE_MAIN_XSS</div>';
  await page.addInitScript(() => {
    localStorage.setItem(
      "tidykinly.invitation",
      "0123456789abcdef0123456789abcdef",
    );
  });
  await page.route("**/rest/v1/rpc/household_invitation_recipient", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ email: payload, canConfirm: false }),
    }),
  );

  try {
    await page.goto("/");
    const invitationDialog = page.getByRole("dialog");
    await invitationDialog
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();

    const email = page.locator("#auth-email");
    await expect(email).toHaveValue(payload);
    await expect(page.locator("#remote-main-xss")).toHaveCount(0);
    await expect(page.locator("img[onerror]")).toHaveCount(0);
    await expect(page.locator("#app")).not.toContainText("REMOTE_MAIN_XSS");
    expect(
      await page.evaluate(() => (window as any).__sonarMainXss),
    ).toBeUndefined();
  } finally {
    await page.unroute("**/rest/v1/rpc/household_invitation_recipient");
  }
});
