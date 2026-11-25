import { test, expect, signIn } from "./fixtures.ts";
test("declare for a child, inspect history and cancel with recalculation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Une maison qui vit bien." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "＋ Déclarer une tâche", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Qui l’a réalisée ?").selectOption({ label: "Léa" });
  await dialog.getByLabel("Chambre", { exact: true }).uncheck();
  await expect(dialog.locator("output")).toHaveText("60 points");
  await dialog
    .getByRole("button", { name: "Enregistrer", exact: true })
    .click();
  await page.getByRole("button", { name: "Historique", exact: true }).click();
  await expect(page.locator(".history-entry")).toContainText("Léa");
  await expect(page.locator(".history-entry")).toContainText("Camille");
  await expect(page.locator(".history-entry")).toContainText("Validée");
  await page.reload();
  await page.getByRole("button", { name: "Historique", exact: true }).click();
  await expect(page.locator(".history-entry")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Annuler la réalisation", exact: true })
    .click();
  await expect(page.locator(".history-entry")).toContainText("Annulée");
});
test("English navigation and theme persist; no horizontal overflow", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(
    page.getByRole("heading", { name: "A home that feels good." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("button", { name: "Modern home", exact: true }).click();
  await page.reload();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Modern home", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});
test("long duration needs explicit confirmation and points update", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "＋ Déclarer une tâche", exact: true })
    .click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Durée (minutes)", { exact: true }).fill("50");
  await expect(d.locator("output")).toHaveText("150 points");
  await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(d.getByRole("alert")).toContainText("Veuillez confirmer");
  await d.getByLabel("Je confirme cette durée").check();
  await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(d).toHaveCount(0);
});

test("home visual and asset are available", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator(".house-art img")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".house-art img")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.screenshot({
    path: `test-results/home-${info.project.name}.png`,
    fullPage: true,
  });
});

test("configure a task, retain historical points and use the new defaults", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "＋ Déclarer une tâche", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Qui l’a réalisée ?")
    .selectOption({ label: "Léa" });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Enregistrer", exact: true })
    .click();
  await page.getByRole("button", { name: "Paramètres", exact: true }).click();
  const catalog = page.getByRole("region", { name: "Catalogue des tâches" });
  await expect(catalog.locator(".catalog-task")).toHaveCount(4);
  await catalog
    .getByRole("button", {
      name: "Modifier la tâche : Passer l’aspirateur",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nom de la tâche").fill("Aspirer les sols");
  await dialog.getByLabel("Difficulté (1 à 5)", { exact: true }).focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByRole("slider", { name: "Difficulté (1 à 5)", exact: true })).toHaveValue("5");
  await dialog.getByLabel("Durée de référence (minutes)").fill("30");
  await dialog.getByLabel("Fréquence (jours)").fill("14");
  await dialog
    .getByLabel("Impact sur la propreté (1 — Faible, 5 — Fort)", { exact: true })
    .focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await dialog.getByLabel("Chambre", { exact: true }).uncheck();
  await expect(dialog.locator("output")).toHaveText("150 points");
  await dialog
    .getByRole("button", { name: "Enregistrer", exact: true })
    .click();
  await expect(catalog).toContainText("Aspirer les sols");
  await expect(catalog).toContainText("Tous les 14 jours");
  await page.reload();
  await page.getByRole("button", { name: "Historique", exact: true }).click();
  await expect(page.locator(".history-entry .points")).toHaveText("60 pts");
  await page.getByRole("button", { name: "Tâches", exact: true }).click();
  await page.getByRole("button", { name: /Aspirer les sols/ }).click();
  await expect(
    page.getByRole("dialog").getByLabel("Durée (minutes)", { exact: true }),
  ).toHaveValue("30");
  await expect(page.getByRole("dialog").locator("output")).toHaveText(
    "150 points",
  );
  await expect(
    page
      .getByRole("dialog")
      .getByRole("checkbox", { name: "Chambre", exact: true }),
  ).toHaveCount(0);
});

test("create a task in the current language and hide it until translation is available", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Paramètres", exact: true }).click();
  await page
    .getByRole("button", { name: "＋ Ajouter une tâche", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nom de la tâche").fill("Laver les vitres");
  await dialog
    .getByLabel("Récurrence", { exact: true })
    .selectOption("one-off");
  await expect(dialog.getByLabel("Fréquence (jours)")).toBeDisabled();
  await dialog.getByLabel("Salon", { exact: true }).uncheck();
  await dialog
    .getByRole("button", { name: "Enregistrer", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "Choisissez au moins un espace",
  );
  await dialog.getByLabel("Cuisine", { exact: true }).check();
  await dialog
    .getByRole("button", { name: "Enregistrer", exact: true })
    .click();
  await expect(
    page
      .getByRole("region", { name: "Catalogue des tâches" })
      .locator(".catalog-task"),
  ).toHaveCount(5);
  await page.getByRole("button", { name: "Switch to English" }).click();
  const catalog = page.getByRole("region", { name: "Task catalog" });
  await expect(catalog).not.toContainText("Laver les vitres");
  await expect(catalog.locator(".catalog-task")).toHaveCount(4);
  await page.getByRole("button", { name: "Tasks", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Laver les vitres/ }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await page
    .getByRole("button", { name: "＋ Log a task", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByRole("option", { name: "Laver les vitres" }),
  ).toHaveCount(0);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close", exact: true })
    .click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page
    .getByRole("button", { name: "＋ Add a task", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Task name", { exact: true })
    .fill("Wash the windows");
  await expect(
    page.getByRole("dialog").locator("input[type=text],input:not([type])"),
  ).toHaveCount(1);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await expect(catalog).toContainText("Wash the windows");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});

test("unauthorized members can read the catalog but cannot edit it", async ({
  page, connectedHousehold,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Paramètres", exact: true }).click();
  await page
    .getByRole("button", { name: "＋ Ajouter une tâche", exact: true })
    .click();
  await page.getByRole("dialog").getByLabel("Nom de la tâche").fill("Test");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Enregistrer", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByRole("button", { name: "Se déconnecter", exact: true }).click();
  await expect(page.locator(".landing")).toBeVisible();
  await signIn(page, connectedHousehold.adultEmail, connectedHousehold.password);
  await page.getByRole("button", { name: "Paramètres", exact: true }).click();
  const catalog = page.getByRole("region", { name: "Catalogue des tâches" });
  await expect(catalog.locator(".catalog-task")).toHaveCount(5);
  await expect(catalog.getByRole("button")).toHaveCount(0);
  await expect(catalog).toContainText("Modification réservée aux adultes habilités.");
});
