import { appVersion } from "./version.ts";
import "./style.css";
import "./ui/reference.css";
import { companion, roomCleanliness, motionButton } from "./ui/cleanliness.ts";
import { houseMascot } from "./ui/mascot.ts";
import { cleanlinessCopy } from "./ui/cleanliness-copy.ts";
import { scoreStatus } from "./domain.ts";
import type { Lang } from "./i18n.ts";
let lang: Lang =
  new URLSearchParams(location.search).get("lang") === "en"
    ? "en"
    : localStorage.getItem("tidykinly.lang") === "en"
      ? "en"
      : "fr";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches;
const copy = {
  fr: {
    home: "Retour à l’application",
    intro:
      "Référence commune des composants Tidykinly. Les exemples ci-dessous utilisent des données fictives.",
    foundations: "Fondations",
    components: "Composants et états",
    mascot: "Mascotte et propreté",
    motion: "Mouvement",
    rule: "Même mascotte, mêmes seuils : < 40, < 70, < 90, puis ≥ 90. Sans données : état neutre. Les points restent indépendants de la propreté.",
    motionHelp:
      "Animations douces, pause manuelle et respect du réglage système de réduction des animations.",
    primary: "Enregistrer",
    secondary: "Annuler",
    disabled: "Indisponible",
    field: "Nom du foyer",
    error: "Renseignez le nom du foyer.",
    invalid: "Champ en erreur",
    loading: "Chargement…",
    empty: "Aucune réalisation pour le moment.",
    success: "Contribution enregistrée.",
    room: "Cuisine",
    buttonHelp: "Boutons sans ombre · focus vert · cibles de 44 px.",
    sample: "Exemple : aucune donnée enregistrée.",
    typography: "Typographie et espacements",
    typeHelp:
      "Police système · corps 16 px · interligne 1,5 · rayon boutons 12 px · cartes 24 px · espacements 4, 8, 12, 16, 24, 32, 48 px.",
    colours: ["Texte", "Fond", "Surface", "Action", "Accent", "Focus"],
    coverage:
      "Les pièces sans score sont exclues de la moyenne et leur nombre est affiché.",
  },
  en: {
    home: "Back to the application",
    intro:
      "Shared Tidykinly component reference. The examples below use fictional data.",
    foundations: "Foundations",
    components: "Components and states",
    mascot: "Mascot and cleanliness",
    motion: "Motion",
    rule: "One mascot, shared thresholds: < 40, < 70, < 90, then ≥ 90. Missing data: neutral. Points remain separate from cleanliness.",
    motionHelp:
      "Gentle animation, manual pause and system reduced-motion preferences.",
    primary: "Save",
    secondary: "Cancel",
    disabled: "Unavailable",
    field: "Household name",
    error: "Enter the household name.",
    invalid: "Invalid field",
    loading: "Loading…",
    empty: "No completions yet.",
    success: "Contribution saved.",
    room: "Kitchen",
    buttonHelp: "Shadow-free buttons · green focus · 44 px targets.",
    sample: "Example: no data saved.",
    typography: "Typography and spacing",
    typeHelp:
      "System font · 16 px body · 1.5 line height · 12 px button radius · 24 px cards · 4, 8, 12, 16, 24, 32, 48 px spacing.",
    colours: ["Text", "Canvas", "Surface", "Action", "Accent", "Focus"],
    coverage:
      "Unassessed rooms are excluded from the average; coverage is displayed.",
  },
};
function render() {
  const c = copy[lang],
    scores = [20, 55, 80, 96, null];
  document.documentElement.lang = lang;
  document.body.classList.toggle("paused", paused || reduced.matches);
  document.querySelector("#design-system")!.innerHTML =
    `<div class="reference-shell"><header class="public-header"><a class="brand" href="/">⌃ tidykinly</a><div><a href="/">${c.home}</a><button id="reference-language" aria-label="${lang === "fr" ? "Switch to English" : "Passer en français"}">FR / EN</button>${motionButton(lang, paused || reduced.matches, reduced.matches)}</div></header><main><h1>Design System</h1><p>v${appVersion} ${import.meta.env.VITE_APP_ENV === "preprod" ? '<span class="preprod">Préprod</span>' : ""}</p><p>${c.intro}</p><nav class="reference-nav" aria-label="Design System">${["foundations", "components", "mascot", "motion"].map((id) => `<a href="#${id}">${c[id as "foundations"]}</a>`).join("")}</nav><section id="foundations"><h2>${c.foundations}</h2><div class="reference-swatches">${["ink", "canvas", "surface", "action", "accent", "focus"].map((token, i) => `<article class="card"><div class="reference-swatch swatch-${token}"></div><strong>${c.colours[i]}</strong><code>--color-${token}</code></article>`).join("")}</div><h3>${c.typography}</h3><p>${c.typeHelp}</p></section><section id="components"><h2>${c.components}</h2><div class="reference-grid"><div class="card"><div class="dialog-actions"><button class="primary" data-example>${c.primary}</button><button data-example>${c.secondary}</button><button disabled>${c.disabled}</button></div><p>${c.buttonHelp}</p><p id="reference-feedback" role="status"></p></div><div class="card"><label for="reference-name">${c.field}</label><input id="reference-name" autocomplete="off"><label for="reference-invalid">${c.invalid}</label><input id="reference-invalid" aria-invalid="true" aria-describedby="reference-error"><p id="reference-error" class="form-error">${c.error}</p><label for="reference-disabled">${c.disabled}</label><input id="reference-disabled" disabled></div><div class="card"><p role="status">${c.success}</p><p>${c.empty}</p><p aria-busy="true">${c.loading}</p><p class="form-error">${c.error}</p></div></div></section><section id="mascot"><h2>${c.mascot}</h2><p>${c.rule}</p><div class="reference-gallery">${scores.map((score) => `<article class="card">${houseMascot(score, lang)}<strong>${cleanlinessCopy[lang].states[scoreStatus(score)]}</strong><p>${cleanlinessCopy[lang].moods[scoreStatus(score)]}</p></article>`).join("")}</div><div class="reference-grid">${scores.map((score, i) => roomCleanliness({ id: `specimen-${i}`, name: { fr: "Cuisine", en: "Kitchen" }, icon: "🍲" }, score, lang)).join("")}</div><p>${c.coverage}</p>${companion(78, 3, 4, lang)}</section><section id="motion" class="card"><h2>${c.motion}</h2><p>${c.motionHelp}</p>${motionButton(lang, paused || reduced.matches, reduced.matches)}</section></main><dialog id="reference-dialog" aria-labelledby="reference-dialog-title"><h2 id="reference-dialog-title">${c.room}</h2><p>${c.sample}</p><button id="reference-close">${c.secondary}</button></dialog></div>`;
  document.querySelector<HTMLButtonElement>("#reference-language")!.onclick =
    () => {
      lang = lang === "fr" ? "en" : "fr";
      history.replaceState(null, "", `?lang=${lang}`);
      render();
      document.querySelector<HTMLButtonElement>("#reference-language")!.focus();
    };
  document.querySelectorAll<HTMLButtonElement>("[data-motion]").forEach(
    (button) =>
      (button.onclick = () => {
        paused = !paused;
        updateMotion();
      }),
  );
  document
    .querySelectorAll<HTMLButtonElement>("[data-example]")
    .forEach(
      (button) =>
        (button.onclick = () =>
          (document.querySelector("#reference-feedback")!.textContent =
            c.sample)),
    );
  const dialog =
    document.querySelector<HTMLDialogElement>("#reference-dialog")!;
  document
    .querySelectorAll<HTMLButtonElement>("[data-room]")
    .forEach((button) => (button.onclick = () => dialog.showModal()));
  document.querySelector<HTMLButtonElement>("#reference-close")!.onclick = () =>
    dialog.close();
}
function updateMotion() {
  document.body.classList.toggle("paused", paused || reduced.matches);
  document
    .querySelectorAll<HTMLButtonElement>("[data-motion]")
    .forEach((button) => {
      const template = document.createElement("template");
      template.innerHTML = motionButton(
        lang,
        paused || reduced.matches,
        reduced.matches,
      );
      const next = template.content.firstElementChild!;
      button.innerHTML = next.innerHTML;
      button.disabled = reduced.matches;
      button.setAttribute("aria-label", next.getAttribute("aria-label")!);
      button.setAttribute("aria-pressed", next.getAttribute("aria-pressed")!);
    });
}
reduced.addEventListener("change", () => {
  paused = reduced.matches;
  updateMotion();
});
render();
