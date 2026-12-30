import { test } from "node:test";
import assert from "node:assert/strict";
import type { Lang } from "../src/i18n.ts";
import {
  notificationCopy,
  notificationText,
  type NotificationCopyKey,
} from "../src/ui/notifications-copy.ts";
import { publicCopy, publicText, type PublicCopyKey } from "../src/public-copy.ts";
import { activationCopy, activationText, type ActivationCopyKey } from "../src/ui/activation-copy.ts";

// Parity guards for the keyed message catalogs: each key carries both locales
// side by side, so these checks keep FR/EN copy aligned (non-empty strings,
// identical {placeholder} sets) and keep the typed accessors consistent with
// the catalog data. Update the expected key counts when keys are intentionally
// added or removed.
const langs: Lang[] = ["fr", "en"];
const placeholders = (value: string) =>
  [...value.matchAll(/\{([a-zA-Z]+)\}/g)].map((match) => match[1]).sort();

function assertCatalogParity(
  catalog: Record<string, { fr: string; en: string }>,
  text: (lang: Lang, key: string) => string,
): number {
  const keys = Object.keys(catalog);
  assert.ok(keys.length > 0, "catalog must not be empty");
  for (const key of keys) {
    const entry = catalog[key];
    for (const lang of langs) {
      assert.equal(typeof entry[lang], "string", `${key}.${lang} must be a string`);
      assert.ok(entry[lang].trim().length > 0, `${key}.${lang} must not be empty`);
      assert.equal(text(lang, key), entry[lang], `${key}.${lang} accessor mismatch`);
    }
    assert.deepEqual(
      placeholders(entry.fr),
      placeholders(entry.en),
      `${key}: FR/EN placeholders differ`,
    );
  }
  return keys.length;
}

test("notification copy catalog keeps FR/EN parity and aligned placeholders", () => {
  const count = assertCatalogParity(
    notificationCopy,
    (lang, key) => notificationText(lang, key as NotificationCopyKey),
  );
  assert.equal(count, 120);
});

test("activation copy catalog keeps FR/EN parity and aligned placeholders", () => {
  const count = assertCatalogParity(
    activationCopy,
    (lang, key) => activationText(lang, key as ActivationCopyKey),
  );
  assert.equal(count, 20);
});

test("public copy catalog keeps FR/EN parity and aligned placeholders", () => {
  const count = assertCatalogParity(
    publicCopy,
    (lang, key) => publicText(lang, key as PublicCopyKey),
  );
  assert.equal(count, 54);
});
