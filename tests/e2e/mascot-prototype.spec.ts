import { test, expect } from "@playwright/test";

for (const language of ["fr", "en"]) {
  const fr = language === "fr";
  test(`mascot proposal shares score semantics, room actions and data states (${language})`, { tag: language === 'en' ? '@en-flow' : [] }, async ({
    page,
  }, info) => {
    const apiRequests: string[] = [];
    page.on("request", (r) => {
      if (/\/api\/|\/auth\/v1\/|supabase\.co|googleapis\.com/.test(r.url()))
        apiRequests.push(r.url());
    });
    await page.goto(`/maquettes/mascot-system/?lang=${language}`);
    await expect(page.locator(".companion-card .mascot")).toHaveClass(
      /house-mascot.*care/,
    );
    await expect(page.locator(".score strong")).toHaveText("78");
    await expect(page.locator(".coverage")).toContainText(
      fr ? "3 pièces renseignées sur 4" : "3 of 4 rooms assessed",
    );
    await expect(page.locator(".room-list meter")).toHaveCount(3);
    await expect(page.locator(".room-list .unknown-rail")).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/mascot-home-${language}-${info.project.name}.png`,
      fullPage: true,
    });
    await page.locator(".dev-controls summary").click();
    const range = page.locator("#demo-score");
    for (const [score, state] of [
      [0, "late"],
      [39, "late"],
      [40, "dirty"],
      [69, "dirty"],
      [70, "care"],
      [89, "care"],
      [90, "clean"],
      [100, "clean"],
    ] as const) {
      await range.evaluate((input: HTMLInputElement, value) => {
        input.value = String(value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }, score);
      await expect(page.locator(".companion-card .mascot")).toHaveClass(
        new RegExp(state),
      );
      await expect(page.locator(".score strong")).toHaveText(String(score));
    }
    await page.locator('[data-score="20"]').click();
    await page.locator(".companion-card").screenshot({
      path: `test-results/mascot-dirty-${language}-${info.project.name}.png`,
    });
    await page.locator('[data-score="96"]').click();
    await page.locator(".companion-card").screenshot({
      path: `test-results/mascot-clean-${language}-${info.project.name}.png`,
    });
    await page.locator("[data-score=unknown]").click();
    await expect(page.locator(".score strong")).toHaveText("—");
    await expect(page.locator(".companion-card .mascot")).toHaveClass(
      /unknown/,
    );
    await expect(page.locator(".room-list meter")).toHaveCount(0);
    await page.locator("[data-reset]").click();
    await page.locator('.room-card [data-room="3"]').click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.locator('[data-clean-room="3"]').click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(page.locator(".coverage")).toContainText(
      fr ? "4 pièces renseignées sur 4" : "4 of 4 rooms assessed",
    );
    await expect(page.locator(".score strong")).toHaveText("84");
    await expect(page.locator('.room-card [data-room="3"]')).toBeFocused();
    await page.locator(".dev-controls summary").click();
    await page.selectOption("#data-mode", "loading");
    await expect(page.locator(".companion-card")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await expect(page.locator(".score")).toHaveCount(0);
    await page.selectOption("#data-mode", "error");
    await expect(page.locator(".error-panel")).toContainText(
      fr ? "Propreté indisponible" : "Cleanliness unavailable",
    );
    await expect(page.locator(".score")).toHaveCount(0);
    await page.locator("[data-retry]").click();
    await expect(page.locator(".score strong")).toHaveText("84");
    expect(apiRequests).toEqual([]);
  });

  test(`design system reuses character/meters with accessible motion and keyboard controls (${language})`, { tag: language === 'en' ? '@en-flow' : [] }, async ({
    page,
  }, info) => {
    await page.goto(`/maquettes/mascot-system/?view=system&lang=${language}`);
    await expect(
      page.getByRole("heading", { name: "Design System", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".mascot-gallery .house-mascot")).toHaveCount(5);
    await expect(page.locator("#components meter")).toHaveCount(5);
    await expect(page.locator("#components .unknown-rail")).toHaveCount(2);
    await expect(page.locator("input[aria-invalid=true]")).toHaveAttribute(
      "aria-describedby",
      "sample-error",
    );
    await page.locator("[data-focus]").click();
    await expect(page.locator("#focus-sample")).toBeFocused();
    expect(
      await page
        .locator("#focus-sample")
        .evaluate((node) => getComputedStyle(node).outlineColor),
    ).toBe("rgb(29, 87, 47)");
    for (const button of await page.locator("button").all())
      expect(
        await button.evaluate((node) => getComputedStyle(node).boxShadow),
      ).toBe("none");
    await page.locator("[data-motion]").first().click();
    await expect(page.locator("[data-motion]").first()).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("[data-motion-status]")).toHaveText(
      fr ? "Animations en pause" : "Animations paused",
    );
    expect(
      await page
        .locator(".mascot-gallery .character")
        .first()
        .evaluate((node) => getComputedStyle(node).animationPlayState),
    ).toBe("paused");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("[data-motion]").first()).toBeDisabled();
    expect(
      await page
        .locator(".mascot-gallery .character")
        .first()
        .evaluate((node) => getComputedStyle(node).animationName),
    ).toBe("none");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.locator("#mascot").scrollIntoViewIfNeeded();
    await page.locator("#mascot").screenshot({
      path: `test-results/mascot-system-${language}-${info.project.name}.png`,
    });
    await page
      .locator(".side-nav a")
      .filter({ hasText: fr ? "Paramètres" : "Settings" })
      .click();
    await expect(page.locator("main h1")).toHaveText(
      fr ? "Paramètres" : "Settings",
    );
    await expect(page.locator("main")).not.toContainText(
      fr ? "thème" : "theme",
    );
    await expect(page.locator("main")).not.toContainText(
      fr ? "génération" : "generation",
    );
  });
}

for (const language of ["fr", "en"]) {
  test(`character alternative persists through navigation and language changes (${language})`, { tag: language === 'en' ? '@en-flow' : [] }, async ({
    page,
  }) => {
    for (const character of ["house", "leaf"]) {
      await page.goto(
        `/maquettes/mascot-system/?mascot=${character}&lang=${language}`,
      );
      await expect(page.locator(".companion-card .mascot")).toHaveClass(
        character === "house" ? /house-mascot/ : /mascot care/,
      );
      await page.locator("[data-language]").click();
      await expect(page).toHaveURL(new RegExp(`mascot=${character}`));
      await page.locator('.side-nav a[href*="view=system"]').click();
      await expect(page).toHaveURL(new RegExp(`mascot=${character}`));
      await expect(page.locator(".mascot-gallery .house-mascot")).toHaveCount(
        character === "house" ? 5 : 0,
      );
    }
  });
}
