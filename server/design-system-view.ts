import { appVersion } from "../src/version.ts";
import {
  companion,
  roomCleanliness,
} from "../src/ui/cleanliness.ts";
import { houseMascot } from "../src/ui/mascot.ts";
import { cleanlinessCopy } from "../src/ui/cleanliness-copy.ts";
import { scoreStatus } from "../src/domain.ts";
import { itemActionButton, itemIcon } from "../src/ui/item-actions.ts";
import { activationBannerMarkup } from "../src/ui/activation-banner-view.ts";
import type { Lang } from "../src/i18n.ts";
// Keyed FR/EN design-system catalog; all user-facing strings are preserved verbatim.
const copy = {
  home: { fr: "Retour à l’application", en: "Back to the application" },
  intro: { fr: "Référence commune des composants Tidykinly. Les exemples ci-dessous utilisent des données fictives.", en: "Shared Tidykinly component reference. The examples below use fictional data." },
  foundations: { fr: "Fondations", en: "Foundations" },
  components: { fr: "Composants et états", en: "Components and states" },
  mascot: { fr: "Mascotte et propreté", en: "Mascot and cleanliness" },
  motion: { fr: "Mouvement", en: "Motion" },
  rule: { fr: "Même mascotte, mêmes seuils : < 40, < 70, < 90, puis ≥ 90. Sans données : état neutre. Les points restent indépendants de la propreté.", en: "One mascot, shared thresholds: < 40, < 70, < 90, then ≥ 90. Missing data: neutral. Points remain separate from cleanliness." },
  motionHelp: { fr: "Animations douces, pause par image au clic (bouton discret révélé sur la mascotte en cliquant dessus) et respect du réglage système de réduction des animations.", en: "Gentle animation, per-image pause on click (discreet button revealed on the mascot when clicking it) and system reduced-motion preferences." },
  primary: { fr: "Enregistrer", en: "Save" },
  secondary: { fr: "Annuler", en: "Cancel" },
  danger: { fr: "Supprimer", en: "Delete" },
  disabled: { fr: "Indisponible", en: "Unavailable" },
  field: { fr: "Nom du foyer", en: "Household name" },
  error: { fr: "Renseignez le nom du foyer.", en: "Enter the household name." },
  invalid: { fr: "Champ en erreur", en: "Invalid field" },
  loading: { fr: "Chargement…", en: "Loading…" },
  empty: { fr: "Aucune réalisation pour le moment.", en: "No completions yet." },
  success: { fr: "Contribution enregistrée.", en: "Contribution saved." },
  room: { fr: "Cuisine", en: "Kitchen" },
  buttonHelp: { fr: "Boutons sans ombre · focus vert · cibles de 44 px.", en: "Shadow-free buttons · green focus · 44 px targets." },
  itemActions: { fr: "Actions compactes et icônes personnalisables", en: "Compact actions and customizable icons" },
  itemActionHelp: { fr: "Actions à droite du nom · cibles 44 px · icône statique dans les listes · crayon réservé à la fiche · survol/focus et pression tactile grisés · focus vert · mouvement réduit respecté.", en: "Actions to the right of the name · 44 px targets · static icon in lists · pencil reserved to the sheet · hover/focus and touch press grayscale · green focus · reduced motion respected." },
  activationTitle: { fr: "Bandeaux d’activation", en: "Activation banners" },
  activationHelp: { fr: "Bandes pleines largeur au-dessus de la navigation · texte 13,6 px · boutons 32 px avec zone tactile 44 px · focus vert · sans ombre. Le second groupe présente la confirmation manuelle.", en: "Full-width bands above navigation · 13.6 px text · 32 px buttons with a 44 px touch hit area · green focus · no shadow. The second group shows manual confirmation." },
  itemMeta: { fr: "Salon · 20 min · 30 pts", en: "Living room · 20 min · 30 pts" },
  icon: { fr: "Icône", en: "Icon" },
  listIcon: { fr: "Icône statique dans les listes", en: "Static icon in lists" },
  sheetIcon: { fr: "Crayon de modification dans la fiche", en: "Edit pencil in the sheet" },
  editIconAction: { fr: "Modifier l’icône", en: "Edit icon" },
  editAction: { fr: "Modifier", en: "Edit" },
  deleteAction: { fr: "Supprimer", en: "Delete" },
  readonlyIcon: { fr: "Icône en lecture seule", en: "Read-only icon" },
  sample: { fr: "Exemple : aucune donnée enregistrée.", en: "Example: no data saved." },
  typography: { fr: "Typographie et espacements", en: "Typography and spacing" },
  typeHelp: { fr: "Police système · corps 16 px · interligne 1,5 · rayon boutons 12 px · cartes 24 px · espacements 4, 8, 12, 16, 24, 32, 48 px.", en: "System font · 16 px body · 1.5 line height · 12 px button radius · 24 px cards · 4, 8, 12, 16, 24, 32, 48 px spacing." },
  colours: { fr: ["Texte","Fond","Surface","Action","Accent","Focus","Danger"], en: ["Text","Canvas","Surface","Action","Accent","Focus","Danger"] },
  coverage: { fr: "Les pièces sans score sont exclues de la moyenne.", en: "Unassessed rooms are excluded from the average." },
} as const;

// Project the keyed catalog into the per-locale view expected by the renderer.
// FR/EN parity is structural: every key carries both locales side by side.
type DesignSystemCopy = {
  [K in keyof typeof copy]: (typeof copy)[K][Lang];
};
const localizedCopy = (lang: Lang): DesignSystemCopy => Object.fromEntries(
  Object.entries(copy).map(([key, value]) => [key, value[lang]]),
) as DesignSystemCopy;
export function designSystemPage(lang: Lang, preprod: boolean) {
  const c = localizedCopy(lang),
    scores = [20, 55, 80, 96, null];
  const itemExamples = `<div class="reference-item-list"><article class="catalog-task">${itemIcon("🧹", `${c.icon} : ${c.room}`)}<div class="catalog-item-copy"><h3>${c.room}</h3><p>${c.listIcon}</p></div><div class="catalog-actions item-actions">${itemActionButton("edit", `${c.editAction} : ${c.room}`, "data-example", "reference-edit")}${itemActionButton("delete", `${c.deleteAction} : ${c.room}`, "data-example", "reference-delete")}</div></article><article class="catalog-task">${itemIcon("🧹", `${c.editIconAction} : ${c.room}`, { attribute: "data-example", id: "reference-icon" })}<div class="catalog-item-copy"><h3>${c.room}</h3><p>${c.sheetIcon}</p></div></article><article class="catalog-task">${itemIcon("🧹", c.readonlyIcon)}<div class="catalog-item-copy"><h3>${c.room}</h3><p>${c.readonlyIcon}</p></div><div class="catalog-actions item-actions">${itemActionButton("delete", `${c.deleteAction} : ${c.room}`, "data-example", "reference-disabled", true)}</div></article></div>`;
  const activationExamples = `<div class="reference-activation"><h3>${c.activationTitle}</h3><div class="activation-banners">${activationBannerMarkup({ lang, kind: "install", labelKey: "bannerInstallLabel", textKey: "bannerInstallText", action: "install", actionLabelKey: "bannerInstallAction", example: true })}${activationBannerMarkup({ lang, kind: "push", labelKey: "bannerPushLabel", textKey: "bannerPushText", action: "push", actionLabelKey: "bannerPushAction", example: true })}</div><div class="activation-banners">${activationBannerMarkup({ lang, kind: "install", labelKey: "bannerInstallLabel", textKey: "bannerInstallBrowser", action: "confirm-install", actionLabelKey: "bannerInstallConfirmedAction", example: true })}</div><p>${c.activationHelp}</p></div>`;
  return `<div class="reference-shell"><header class="public-header"><a class="brand" href="/">⌃ tidykinly</a><div><a href="/">${c.home}</a><button id="reference-language" aria-label="${lang === "fr" ? "Switch to English" : "Passer en français"}">FR / EN</button></div></header><main><h1>Design System</h1><p>v${appVersion} ${preprod ? '<span class="preprod">Préprod</span>' : ""}</p><p>${c.intro}</p><nav class="reference-nav" aria-label="Design System">${["foundations", "components", "mascot", "motion"].map((id) => `<a href="#${id}">${c[id as "foundations"]}</a>`).join("")}</nav><section id="foundations"><h2>${c.foundations}</h2><div class="reference-swatches">${["ink", "canvas", "surface", "action", "accent", "focus", "danger"].map((token, i) => `<article class="card"><div class="reference-swatch swatch-${token}"></div><strong>${c.colours[i]}</strong><code>--color-${token}</code></article>`).join("")}</div><h3>${c.typography}</h3><p>${c.typeHelp}</p></section><section id="components"><h2>${c.components}</h2><div class="reference-grid"><div class="card"><div class="dialog-actions"><button class="primary" data-example>${c.primary}</button><button data-example>${c.secondary}</button><button class="primary danger" data-example>${c.danger}</button><button disabled>${c.disabled}</button></div><p>${c.buttonHelp}</p><p id="reference-feedback" role="status"></p></div><div class="card"><label for="reference-name">${c.field}</label><input id="reference-name" autocomplete="off"><label for="reference-invalid">${c.invalid}</label><input id="reference-invalid" aria-invalid="true" aria-describedby="reference-error"><p id="reference-error" class="form-error">${c.error}</p><label for="reference-disabled">${c.disabled}</label><input id="reference-disabled" disabled></div><div class="card"><p role="status">${c.success}</p><p>${c.empty}</p><p aria-busy="true">${c.loading}</p><p class="form-error">${c.error}</p></div></div><div class="card reference-item-actions"><h3>${c.itemActions}</h3>${itemExamples}<p>${c.itemActionHelp}</p></div>${activationExamples}</section><section id="mascot"><h2>${c.mascot}</h2><p>${c.rule}</p><div class="reference-gallery">${scores.map((score) => `<article class="card">${houseMascot(score, lang, `gallery-${score ?? "unknown"}`)}<strong>${cleanlinessCopy[lang].states[scoreStatus(score)]}</strong><p>${cleanlinessCopy[lang].moods[scoreStatus(score)]}</p></article>`).join("")}</div><div class="reference-grid">${scores.map((score, i) => roomCleanliness({ id: `specimen-${i}`, name: { fr: "Cuisine", en: "Kitchen" }, icon: "🍲" }, score, lang)).join("")}</div><p>${c.coverage}</p>${companion(78, lang)}</section><section id="motion" class="card"><h2>${c.motion}</h2><p>${c.motionHelp}</p></section></main><dialog id="reference-dialog" aria-labelledby="reference-dialog-title"><h2 id="reference-dialog-title">${c.room}</h2><p>${c.sample}</p><button id="reference-close">${c.secondary}</button></dialog></div>`;
}
