import "./style.css";
import "./ui/reference.css";
import "./ui/activation-banners.css";
import { environment, supabase } from "./api.ts";
import { designSystemPage } from "../server/design-system-view.ts";
import { bindAnimationToggles } from "./ui/animation-toggle.ts";
import type { Lang } from "./i18n.ts";
let lang: Lang =
  new URLSearchParams(location.search).get("lang") === "en"
    ? "en"
    : localStorage.getItem("tidykinly.lang") === "en"
      ? "en"
      : "fr";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let authorized = false;
const accessCopy = {
  fr: {
    loading: "Vérification de l’accès…",
    denied: "Cette page est réservée à l’administrateur du site.",
    signin:
      "Connectez-vous avec un compte administrateur pour consulter cette référence.",
    error: "Impossible de vérifier l’accès. Réessayez.",
    retry: "Réessayer",
    back: "Retour à l’application",
  },
  en: {
    loading: "Checking access…",
    denied: "This page is reserved for the site administrator.",
    signin: "Sign in with an administrator account to view this reference.",
    error: "Could not verify access. Try again.",
    retry: "Try again",
    back: "Back to the application",
  },
};
function accessState(kind: "loading" | "denied" | "signin" | "error") {
  authorized = false;
  const c = accessCopy[lang];
  document.documentElement.lang = lang;
  document.querySelector("#design-system")!.innerHTML =
    `<main class="reference-shell"><h1>Design System</h1><p role="${kind === "loading" ? "status" : "alert"}">${c[kind]}</p><a href="/">${c.back}</a>${kind === "error" ? `<button id="reference-retry">${c.retry}</button>` : ""}<button id="reference-language" aria-label="${lang === "fr" ? "Switch to English" : "Passer en français"}">FR / EN</button></main>`;
  document
    .querySelector("#reference-language")!
    .addEventListener("click", () => {
      lang = lang === "fr" ? "en" : "fr";
      void render();
    });
  document
    .querySelector("#reference-retry")
    ?.addEventListener("click", () => void render());
}
async function render() {
  if (!authorized) accessState("loading");
  try {
    const session = (await supabase?.auth.getSession())?.data.session;
    if (!session) {
      accessState("signin");
      return;
    }
    const response = await fetch("/api/design-system", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ language: lang }),
    });
    if (!response.ok) {
      accessState(
        response.status === 401
          ? "signin"
          : response.status === 403
            ? "denied"
            : "error",
      );
      return;
    }
    const result = await response.json();
    if (
      !result.html ||
      (await supabase!.auth.getSession()).data.session?.access_token !==
        session.access_token
    ) {
      accessState("signin");
      return;
    }
    authorized = true;
    document.documentElement.lang = lang;
    document.body.classList.toggle("paused", reduced.matches);
    // The response proves administrator authorization, but its HTML is not a
    // trusted DOM source. Render the same static reference from the shared
    // local view instead of injecting remote markup.
    document.querySelector("#design-system")!.innerHTML = designSystemPage(
      lang,
      environment === "preprod",
    );

    document.querySelector<HTMLButtonElement>("#reference-language")!.onclick =
      () => {
        lang = lang === "fr" ? "en" : "fr";
        history.replaceState(null, "", `?lang=${lang}`);
        void render().then(() =>
          document
            .querySelector<HTMLButtonElement>("#reference-language")
            ?.focus(),
        );
      };
    bindAnimationToggles(lang);
    document
      .querySelectorAll<HTMLButtonElement>("[data-example]")
      .forEach(
        (button) =>
          (button.onclick = () =>
            (document.querySelector("#reference-feedback")!.textContent =
              lang === "fr"
                ? "Exemple : aucune donnée enregistrée."
                : "Example: no data saved.")),
      );
    const dialog =
      document.querySelector<HTMLDialogElement>("#reference-dialog")!;
    document
      .querySelectorAll<HTMLButtonElement>("[data-room]")
      .forEach((button) => (button.onclick = () => dialog.showModal()));
    document.querySelector<HTMLButtonElement>("#reference-close")!.onclick =
      () => dialog.close();
  } catch {
    accessState("error");
  }
}

reduced.addEventListener("change", () => {
  // No rendered input depends on the motion preference anymore (per-image
  // pause buttons are hidden by a CSS media query), so only the shared body
  // class is updated: re-rendering here would detach the gallery nodes.
  document.body.classList.toggle("paused", reduced.matches);
});
void render();
supabase?.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") accessState("signin");
});
