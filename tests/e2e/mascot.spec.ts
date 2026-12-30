import { test, expect, expandAllFolds } from "./fixtures.ts";
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
const sql = (input: string) => {
  const result = spawnSync(
    "docker",
    [
      "exec",
      "-i",
      "supabase_db_tidykinly-local",
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { input, encoding: "utf8" },
  );
  expect(result.status, result.stderr).toBe(0);
};
for (const lang of ["fr", "en"] as const)
  test(`${lang}: live cleanliness mascot, room meters, motion and retired generation`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({
    page,
    request,
    connectedHousehold,
  }, info) => {
    if (lang === "en") await page.locator("#language").click();
    const apiRequests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/house-images")) apiRequests.push(r.url());
    });
    const client = createClient(
      process.env.VITE_SUPABASE_URL!,
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    try {
      expect(
        (
          await client.auth.signInWithPassword({
            email: connectedHousehold.ownerEmail,
            password: connectedHousehold.password,
          })
        ).error,
      ).toBeNull();
      const loaded = await client.rpc("household_snapshot");
      expect(loaded.error).toBeNull();
      const id = loaded.data.householdId;
      await expect(page.locator(".companion-card .house-mascot")).toBeVisible();
      // Every room shows a score: no room stays without a meter.
      await expect(page.locator(".cleanliness-room-content meter")).toHaveCount(5);
      await expect(
        page.locator(".cleanliness-rooms .unknown-rail"),
      ).toHaveCount(0);
      const columns = await page.locator(".cleanliness-rooms").evaluate(node => getComputedStyle(node).gridTemplateColumns.split(" ").length);
      expect(columns).toBe(info.project.name === "mobile" ? 1 : 2);
      await expect(page.locator(".home-tasks")).toHaveCount(0);
      await page.locator("[data-page=tasks]").click();
      await expect(page.locator(".task-action-card.is-due").first()).toContainText(lang === "fr" ? "À faire maintenant" : "Do it now");
      await expect(page.locator(".task-action-card.is-due").first()).toContainText("%");
      await expect(page.locator(".task-action-card.is-planned").first()).toContainText(lang === "fr" ? "A prévoir" : "To plan");
      await expect(page.locator(".task-action-card.is-planned").first()).toContainText("%");
      await page.locator("[data-page=home]").click();
      await page.screenshot({
        path: `test-results/live-mascot-${lang}-${info.project.name}.png`,
        fullPage: true,
        animations: "disabled",
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const figure = page.locator('[data-animation-figure="companion"]');
      const toggle = figure.locator("[data-animation-toggle]");
      // Discreet overlay: hidden until the figure is hovered (fine pointers),
      // always visible on touch pointers.
      if (info.project.name !== "mobile") {
        expect(await toggle.evaluate((node) => getComputedStyle(node).opacity)).toBe("0");
        await figure.hover();
        await expect(toggle).toHaveCSS("opacity", "1");
      } else {
        expect(parseFloat(await toggle.evaluate((node) => getComputedStyle(node).opacity))).toBeGreaterThan(0);
      }
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-pressed", "true");
      expect(
        await figure
          .locator(".character")
          .evaluate((node) => getComputedStyle(node).animationPlayState),
      ).toBe("paused");
      // The per-image pause survives SPA re-renders (module-level state).
      await page.locator("[data-page=tasks]").click();
      await page.locator("[data-page=home]").click();
      const toggleAfterRender = page.locator('[data-animation-figure="companion"] [data-animation-toggle]');
      await expect(toggleAfterRender).toHaveAttribute("aria-pressed", "true");
      expect(
        await page
          .locator('[data-animation-figure="companion"] .character')
          .evaluate((node) => getComputedStyle(node).animationPlayState),
      ).toBe("paused");
      // Resume on a second click.
      await page.locator('[data-animation-figure="companion"]').hover();
      await toggleAfterRender.click();
      await expect(toggleAfterRender).toHaveAttribute("aria-pressed", "false");
      expect(
        await page
          .locator('[data-animation-figure="companion"] .character')
          .evaluate((node) => getComputedStyle(node).animationPlayState),
      ).toBe("running");
      await page.locator("[data-room=bathroom]").click();
      await expect(page.locator("#room-details-bathroom")).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.locator("[data-initialize=bathroom]").click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.locator("#room-details-bathroom")).toBeVisible();
      await expect(page.locator(".cleanliness-room-content meter")).toHaveCount(5);
      await expect(page.locator(".coverage")).toHaveCount(0);
      const records = await client.rpc("household_snapshot");
      expect(records.data.completions).toHaveLength(0);
      // Disposable fixture only: the UI still reads the real local snapshot RPC.
      for (const [age, mood] of [
        [1000, "late"],
        [0, "clean"],
      ] as const) {
        sql(
          `update private.households set state=jsonb_set(state,'{initial}',(select jsonb_object_agg(t->>'id'||':'||r,to_jsonb((now()-interval '${age} days')::text)) from jsonb_array_elements(state->'tasks') t cross join lateral jsonb_array_elements_text(t->'roomIds') r)) where id='${id}';`,
        );
        await page.reload();
        await expect(page.locator(".companion-card .house-mascot")).toHaveClass(
          new RegExp(mood),
        );
        await expect(page.locator(".cleanliness-score strong")).toHaveText(
          age ? "0" : "100",
        );
      }
      sql(
        `update private.households set state=jsonb_set(state,'{initial}','{}') where id='${id}';`,
      );
      await page.reload();
      // Missing dates fall back to the creation baseline: the house stays
      // clean instead of dropping to the removed "unknown" state.
      await expect(page.locator(".companion-card .house-mascot")).toHaveClass(
        /clean/,
      );
      await expect(page.locator(".cleanliness-score strong")).toHaveText("100");
      await expect(page.locator(".cleanliness-room-content meter")).toHaveCount(5);
      await page.locator("[data-page=settings]").click();
      await expandAllFolds(page);
      await expect(
        page.locator("[data-theme],#house-image-settings,#house-image-form"),
      ).toHaveCount(0);
      await expect(page.locator("main")).not.toContainText(
        lang === "fr" ? "thème" : "theme",
      );
      expect(apiRequests).toEqual([]);
      expect(
        (
          await request.post("/api/house-images", {
            data: { description: "Legacy request" },
          })
        ).status(),
      ).toBe(410);
      expect(
        (
          await client.rpc("house_image_action", {
            action: "apply",
            payload: { id: "legacy" },
          })
        ).error,
      ).toBeTruthy();
      expect(
        (
          await client.rpc("household_action", {
            action: "theme",
            payload: { theme: "modern" },
          })
        ).error,
      ).toBeTruthy();
      await expect(page.locator('a[href="/design-system/"]')).toHaveCount(0);
      await page.goto(`/design-system/?lang=${lang}`);
      await expect(page.locator('[role="alert"]')).toContainText(lang === "fr" ? "réservée" : "reserved");
      await expect(page.locator(".reference-gallery")).toHaveCount(0);
      const userId=(await client.auth.getUser()).data.user!.id;
      sql(`insert into private.site_administrators(user_id) values('${userId}');`);
      await page.goto(`/design-system/?lang=${lang}`);
      await expect(
        page.locator(".reference-gallery .house-mascot"),
      ).toHaveCount(5);
      await expect(page.locator(".reference-grid meter")).toHaveCount(4);
      // Every gallery mascot carries its own discreet pause button.
      await expect(page.locator(".reference-gallery [data-animation-toggle]")).toHaveCount(5);
      await page.emulateMedia({ reducedMotion: "reduce" });
      // Reduced motion: animations off and per-image pause buttons hidden.
      await expect(page.locator(".reference-gallery [data-animation-toggle]").first()).toBeHidden();
      // Auto-retrying assertion: the locator is re-resolved until the reduced
      // motion styles apply (a raw evaluate could read a detached node).
      await expect(
        page.locator(".reference-gallery .character").first(),
      ).toHaveCSS("animation-name", "none");
      await page
        .locator("#mascot")
        .screenshot({
          path: `test-results/design-system-${lang}-${info.project.name}.png`,
          animations: "disabled",
        });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      sql(`delete from private.site_administrators where user_id='${userId}';`);
      await page.reload();
      await expect(page.locator(".reference-gallery")).toHaveCount(0);
      await expect(page.locator('[role="alert"]')).toContainText(lang === "fr" ? "réservée" : "reserved");
      expect((await request.post('/api/design-system',{data:{language:lang,isAdmin:true}})).status()).toBe(401);
      await page.route("**/rest/v1/rpc/household_snapshot", route => route.fulfill({ status: 503, contentType: "application/json", body: '{"message":"unavailable"}' }));
      await page.goto("/");
      await expect(page.locator("#retry-household")).toBeVisible();
      await expect(page.locator(".companion-card,.cleanliness-score,.cleanliness-rooms")).toHaveCount(0);
      await page.unroute("**/rest/v1/rpc/household_snapshot");
      await page.locator("#retry-household").click();
      // The household reloads: every room shows a score, so the mascot is clean.
      await expect(page.locator(".companion-card .house-mascot")).toHaveClass(/clean/);
    } finally {
      await client.auth.signOut();
    }
  });
