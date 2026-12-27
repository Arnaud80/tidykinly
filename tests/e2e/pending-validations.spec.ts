import { test, expect, signIn } from "./fixtures";

for (const language of ["fr", "en"] as const) {
  const en = language === "en";
  test(`${language}: the owner validates, corrects and rejects pending declarations from history`, {
    tag: en ? "@en-flow" : [],
  }, async ({ page, connectedHousehold }) => {
    // Sign-ins happen with the default French labels; the language is switched
    // once the owner session is open.
    // An adult member declares a task for themselves: it stays provisional.
    await page.locator("#logout").click();
    await signIn(page, connectedHousehold.adultEmail, connectedHousehold.password);
    await page
      .getByRole("button", { name: "Tâches", exact: true })
      .click();
    await page.locator("[data-task=vacuum]").click();
    const d = page.getByRole("dialog");
    await d.locator("[data-select-all]").click();
    await d
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();

    // The owner finds the provisional declaration in History, which holds the
    // validation, rejection and correction actions for it.
    await page.locator("#logout").click();
    await signIn(page, connectedHousehold.ownerEmail, connectedHousehold.password);
    if (en) await page.locator("#language").click();
    await page
      .getByRole("button", { name: en ? "History" : "Historique", exact: true })
      .click();
    // The declaration belongs to another member: show the whole history.
    await page.locator("#history-member").selectOption("all");
    const entry = page.locator(".history-entry").first();
    await expect(entry).toHaveCount(1);
    await expect(entry).toContainText(en ? "Completed by" : "Réalisée par");
    await expect(entry).toContainText("Alex");
    await expect(entry).toContainText(
      en ? "Provisional · validated within 72 h" : "Provisoire · validation sous 72 h",
    );
    await page.screenshot({
      path: `/tmp/tidykinly-pending-history-${language}.png`,
    });

    // Correcting adjusts the time spent per room and recomputes the points.
    await entry.getByRole("button", { name: en ? "Correct" : "Corriger" }).click();
    await d.locator("[name=override-living]").fill("9");
    await expect(d.locator("#duration-preview")).toHaveText("19 min");
    await expect(d.locator("#point-preview")).toHaveText("29 points");
    await page.screenshot({
      path: `/tmp/tidykinly-pending-correction-${language}.png`,
    });
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(entry).toContainText("19 min");
    await expect(entry).toContainText("29 pts");
    // A correction stays pending: validation remains explicit.
    await expect(entry).toContainText(
      en ? "Provisional" : "Provisoire",
    );

    // Refusing opens a dialog with an optional reason; the record stays
    // visible with its status and the member is notified in their app.
    await entry
      .getByRole("button", { name: en ? "Reject" : "Refuser" })
      .click();
    const d3 = page.getByRole("dialog");
    await d3
      .locator("#reject-reason")
      .fill(en ? "Not finished, please redo it." : "Pas terminé, merci de recommencer.");
    await d3
      .getByRole("button", { name: en ? "Reject" : "Refuser", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(entry).toContainText(en ? "Rejected" : "Refusée");
    await expect(entry).toContainText(en ? "Reason" : "Motif");
    await expect(
      entry.getByRole("button", { name: en ? "Validate" : "Valider" }),
    ).toHaveCount(0);
    await page.screenshot({
      path: `/tmp/tidykinly-pending-rejected-${language}.png`,
    });

    // The author sees the refusal notice with the reason until acknowledged.
    // Sign-ins use the French labels: restore them before leaving the session.
    if (en) await page.locator("#language").click();
    await page.locator("#logout").click();
    await signIn(page, connectedHousehold.adultEmail, connectedHousehold.password);
    if (en) await page.locator("#language").click();
    const refusal = page.locator("#refusals .refusal");
    await expect(refusal).toHaveCount(1);
    await expect(refusal).toContainText(
      en ? "Your declaration was rejected." : "Votre déclaration a été refusée.",
    );
    await expect(refusal).toContainText(
      en ? "Not finished, please redo it." : "Pas terminé, merci de recommencer.",
    );
    await page.screenshot({
      path: `/tmp/tidykinly-refusal-notice-${language}.png`,
    });
    await refusal.locator("#reject-ack").click();
    await expect(page.locator("#refusals")).toHaveCount(0);
    await page.reload();
    await expect(page.locator("#refusals")).toHaveCount(0);
    // Sign-ins use the French labels: restore them before leaving the session.
    if (en) await page.locator("#language").click();

    // Still signed in as the author: declare the same task again.
    await page
      .getByRole("button", { name: "Tâches", exact: true })
      .click();
    await page.locator("[data-task=vacuum]").click();
    const d2 = page.getByRole("dialog");
    await d2.locator("[data-select-all]").click();
    await d2
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();

    // The owner validates the new declaration: its points count.
    await page.locator("#logout").click();
    await signIn(page, connectedHousehold.ownerEmail, connectedHousehold.password);
    if (en) await page.locator("#language").click();
    await page
      .getByRole("button", { name: en ? "History" : "Historique", exact: true })
      .click();
    await page.locator("#history-member").selectOption("all");
    const pending = page
      .locator(".history-entry")
      .filter({ has: page.getByText(en ? "Provisional" : "Provisoire") });
    await expect(pending).toHaveCount(1);
    await pending
      .getByRole("button", { name: en ? "Validate" : "Valider" })
      .click();
    await expect(pending).toHaveCount(0);
    await expect(page.locator(".history-entry").first()).toContainText(
      en ? "Validated" : "Validée",
    );
    await expect(page.locator(".history-entry").first()).toContainText("30 pts");
  });
}
