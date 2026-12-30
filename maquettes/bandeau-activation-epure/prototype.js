// Approved prototype v3, reference for lot 0.26.0: visual and interaction
// demo only. No real install prompt, notification subscription, or persistence
// is triggered.

// Keyed FR/EN catalog: each key carries both locales side by side.
// Numbered note keys preserve order without parallel locale arrays.
const copy = {
  meta: { fr: "PROTOTYPE V3 APPROUVÉ · 30 DÉCEMBRE 2026", en: "APPROVED V3 PROTOTYPE · DECEMBER 30, 2026" },
  language: { fr: "English", en: "Français" },
  eyebrow: { fr: "ATELIER DE CONCEPTION · PROTOTYPE APPROUVÉ · V3 ÉPURÉE", en: "DESIGN WORKSHOP · APPROVED PROTOTYPE · CLEAN V3" },
  title: { fr: "Un bandeau simple, au-dessus du menu.", en: "One simple banner, above the menu." },
  lead: { fr: "Une bande pleine largeur avant l’en-tête et la navigation, sans carte ni ombre. Le style reprend la capture fournie ; les trois choix et le repli dans les préférences sont conservés.", en: "A full-width band before the header and navigation, with no card or shadow. The style follows the supplied screenshot; all three choices and the preferences fallback are preserved." },
  disclaimer: { fr: "Prototype approuvé le 30 décembre 2026 · données fictives · référence du lot 0.26.0 · aucune notification envoyée.", en: "Prototype approved on December 30, 2026 · fictional data · reference for lot 0.26.0 · no notification sent." },
  demoHeading: { fr: "Essayer la proposition", en: "Try the proposal" },
  kindLabel: { fr: "Cas affiché dans les deux aperçus", en: "Case shown in both previews" },
  kindInstallBrowser: { fr: "Installation · sans invite native", en: "Install · no native prompt" },
  kindInstallPrompt: { fr: "Installation · invite native", en: "Install · native prompt" },
  kindPush: { fr: "Notifications", en: "Notifications" },
  kindBoth: { fr: "Les deux bandeaux", en: "Both banners" },
  reset: { fr: "Réinitialiser", en: "Reset" },
  mobileEyebrow: { fr: "VUE 01 · SMARTPHONE", en: "VIEW 01 · SMARTPHONE" },
  mobileHeading: { fr: "Au-dessus de l’en-tête", en: "Above the header" },
  mobileDescription: { fr: "La bande occupe toute la largeur et précède l’en-tête ainsi que la navigation basse. Sur petit écran, le texte passe au-dessus des actions.", en: "The band spans the full width and comes before the header and bottom navigation. On narrow screens, the message sits above the actions." },
  desktopEyebrow: { fr: "VUE 02 · ORDINATEUR", en: "VIEW 02 · DESKTOP" },
  desktopHeading: { fr: "Au-dessus du menu latéral", en: "Above the side menu" },
  desktopDescription: { fr: "Sur ordinateur, la bande précède aussi le menu latéral et la topbar ; elle ne devient pas une carte flottante.", en: "On desktop, the band also comes before the side menu and topbar; it does not become a floating card." },
  choicesEyebrow: { fr: "VUE 03 · COMPORTEMENT CONSERVÉ", en: "VIEW 03 · PRESERVED BEHAVIOR" },
  choicesHeading: { fr: "Toujours trois choix", en: "Still three choices" },
  installBrowserText: { fr: "Dans le menu du navigateur, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».", en: "From the browser menu, choose “Install app” or “Add to Home screen”." },
  installText: { fr: "Installez Tidykinly sur votre écran d’accueil.", en: "Install Tidykinly on your home screen." },
  installAction: { fr: "Installer", en: "Install" },
  installConfirmedAction: { fr: "C’est installé", en: "It’s installed" },
  installConfirmedDone: { fr: "Installation confirmée (démonstration) : ce bandeau ne réapparaîtra pas sur cet appareil.", en: "Install confirmed (demo): this banner won’t show again on this device." },
  confirmedStatus: { fr: "Installation déclarée comme terminée (démonstration) ; aucune préférence réelle n’est modifiée.", en: "Install declared as complete (demo); no real preference was changed." },
  pushText: { fr: "Activez les notifications sur cet appareil.", en: "Enable notifications on this device." },
  pushAction: { fr: "Activer", en: "Enable" },
  later: { fr: "Plus tard", en: "Later" },
  never: { fr: "Ne plus afficher", en: "Don’t show again" },
  installLabel: { fr: "Installer l’application", en: "Install the app" },
  pushLabel: { fr: "Activer les notifications", en: "Enable notifications" },
  installDone: { fr: "Installation lancée (démonstration).", en: "Install prompted (demo)." },
  pushDone: { fr: "Notifications activées sur cet appareil (démonstration).", en: "Notifications enabled on this device (demo)." },
  installConfirm: { fr: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours installer l’application depuis vos préférences.", en: "Noted: this banner won’t show again on this device. You can still install the app from your preferences." },
  pushConfirm: { fr: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours activer les notifications depuis vos préférences.", en: "Noted: this banner won’t show again on this device. You can still enable notifications from your preferences." },
  snoozedStatus: { fr: "Bandeau masqué pour la session (démonstration). Utilisez « Réinitialiser » pour le revoir.", en: "Banner hidden for the session (demo). Use “Reset” to show it again." },
  doneStatus: { fr: "Action simulée ; aucune installation ni notification réelle.", en: "Simulated action; no real install or notification." },
  dismissedStatus: { fr: "Masquage définitif simulé ; aucune préférence réelle n’est modifiée.", en: "Simulated permanent dismissal; no real preference was changed." },
  resetStatus: { fr: "Aperçu réinitialisé.", en: "Preview reset." },
  mobileNotes01: { fr: "Bande pleine largeur, sans rayon, sans ombre et sans carte autour du message.", en: "Full-width band, with no radius, shadow, or card around the message." },
  mobileNotes02: { fr: "Les boutons conservent une cible de 44 px dans l’aperçu mobile et le focus vert partagé.", en: "Buttons keep 44px targets in the mobile preview and the shared green focus." },
  mobileNotes03: { fr: "« Ne plus afficher » reste un libellé explicite, mais visuellement secondaire.", en: "“Don’t show again” keeps an explicit label while remaining visually secondary." },
  mobileNotes04: { fr: "Sans invite native, iOS ne notifie pas le site de l’ajout du raccourci : « C’est installé » permet une confirmation explicite. L’ouverture depuis l’icône est détectée en mode standalone.", en: "Without a native prompt, iOS does not notify the site when the shortcut is added: “It’s installed” provides explicit confirmation. Opening from the icon is detected in standalone mode." },
  mobileNotes05: { fr: "Le cas « Les deux bandeaux », affiché par défaut, empile installation native et notifications. Chaque bandeau garde ses choix indépendants ; sur iPhone, le push reste masqué tant que l’app n’est pas installée.", en: "The “Both banners” case, shown by default, stacks native install and notifications. Each banner keeps independent choices; on iPhone, push stays hidden until the app is installed." },
  desktopNotes01: { fr: "Au-dessus de l’ensemble de la navigation, pas seulement au-dessus du contenu.", en: "Above the whole navigation, not only above the content." },
  desktopNotes02: { fr: "Sur grand écran, texte et actions tiennent sur une ligne ; les actions passent à la ligne si nécessaire.", en: "On wide screens, message and actions fit on one line; actions wrap when needed." },
  desktopNotes03: { fr: "L’action principale est pleine verte ; « Plus tard » est une pilule à contour et « Ne plus afficher » un lien discret.", en: "The main action is filled green; “Later” is an outlined pill and “Don’t show again” a quiet link." },
  desktopNotes04: { fr: "Dans le cas « Les deux bandeaux », les deux bandes se succèdent sans espace ni carte, au-dessus du menu latéral.", en: "In the “Both banners” case, the two bands follow each other with no gap or card, above the side menu." },
  choiceLaterTitle: { fr: "Plus tard", en: "Later" },
  choiceLaterTag: { fr: "Temporaire", en: "Temporary" },
  choiceLaterBody: { fr: "Masque le bandeau concerné pour la session en cours. Il réapparaît à la prochaine visite, comme dans la version actuelle.", en: "Hides the given banner for the current session. It reappears on the next visit, as in the current version." },
  choiceActionTitle: { fr: "L’action proposée", en: "The proposed action" },
  choiceActionTag: { fr: "Immédiat", en: "Immediate" },
  choiceActionBody: { fr: "« Installer » déclenche l’invite native lorsqu’elle est disponible ; dans le repli manuel, « C’est installé » enregistre une confirmation explicite. « Activer » demande la permission puis abonne cet appareil au push.", en: "“Install” triggers the native prompt when available; in the manual fallback, “It’s installed” records explicit confirmation. “Enable” requests permission then subscribes this device to push." },
  choiceNeverTitle: { fr: "Ne plus afficher", en: "Don’t show again" },
  choiceNeverTag: { fr: "Définitif, par appareil", en: "Permanent, per device" },
  choiceNeverBody: { fr: "Masque durablement ce bandeau sur cet appareil et rappelle que l’action reste possible depuis les préférences. Les deux masquages restent indépendants.", en: "Durably hides this banner on this device and recalls that the action remains available from preferences. Both dismissals stay independent." },
};

let lang = "fr";
let kind = "both";
const states = { mobile: {}, desktop: {} };
const frames = ["mobile", "desktop"];
const $ = (id) => document.getElementById(id);
const t = (key) => copy[key][lang];
const notes = (prefix) => Object.keys(copy)
  .filter((key) => key.startsWith(prefix))
  .sort((a, b) => a.localeCompare(b))
  .map((key) => t(key));
const esc = (value) => String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

function demoKinds() {
  return kind === "both" ? ["install-prompt", "push"] : [kind];
}

function resetStates() {
  frames.forEach((frame) => { states[frame] = {}; });
}

function visibleBanner(bannerKind) {
  const isPush = bannerKind === "push";
  const textKey = bannerKind === "install-browser" ? "installBrowserText" : isPush ? "pushText" : "installText";
  const actionKey = bannerKind === "install-browser" ? "installConfirmedAction" : isPush ? "pushAction" : "installAction";
  const action = bannerKind === "install-browser" ? "confirm-installed" : "done";
  const primary = `<button type="button" class="activation-button activation-primary" data-action="${action}">${esc(t(actionKey))}</button>`;
  return `<section class="activation-banner" data-demo-kind="${bannerKind}" data-activation-banner="${isPush ? "push" : "install"}" role="region" aria-label="${esc(t(isPush ? "pushLabel" : "installLabel"))}"><div class="activation-inner"><p class="activation-text">${esc(t(textKey))}</p><div class="activation-actions">${primary}<button type="button" class="activation-button activation-later" data-action="snooze">${esc(t("later"))}</button><button type="button" class="activation-never" data-action="dismiss">${esc(t("never"))}</button></div></div></section>`;
}

function confirmationBanner(frame, bannerKind) {
  const isPush = bannerKind === "push";
  const state = states[frame][bannerKind];
  const messageKey = state === "dismissed"
    ? isPush ? "pushConfirm" : "installConfirm"
    : state === "confirmed"
      ? "installConfirmedDone"
      : isPush ? "pushDone" : "installDone";
  return `<section class="activation-banner activation-confirm" data-demo-kind="${bannerKind}" data-activation-banner="${isPush ? "push" : "install"}" role="status" tabindex="-1"><div class="activation-inner"><p>${esc(t(messageKey))}</p></div></section>`;
}

function renderFrame(frame) {
  const host = document.querySelector(`[data-banner-frame="${frame}"]`);
  host.innerHTML = demoKinds().map((bannerKind) => {
    const state = states[frame][bannerKind] ?? "visible";
    if (state === "snoozed") return "";
    return state === "visible" ? visibleBanner(bannerKind) : confirmationBanner(frame, bannerKind);
  }).join("");
  host.querySelectorAll("button[data-action]").forEach((button) => {
    const bannerKind = button.closest("[data-demo-kind]").dataset.demoKind;
    button.addEventListener("click", () => handleAction(frame, bannerKind, button.dataset.action));
  });
}

function renderAll() {
  frames.forEach(renderFrame);
  document.querySelectorAll("[data-kind]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.kind === kind));
  });
}

function handleAction(frame, bannerKind, action) {
  if (action === "snooze") {
    states[frame][bannerKind] = "snoozed";
    renderFrame(frame);
    $("demo-status").textContent = t("snoozedStatus");
    $("reset-demo").focus();
    return;
  }
  states[frame][bannerKind] = action === "dismiss" ? "dismissed" : action === "confirm-installed" ? "confirmed" : "done";
  renderFrame(frame);
  const statusKey = action === "dismiss" ? "dismissedStatus" : action === "confirm-installed" ? "confirmedStatus" : "doneStatus";
  $("demo-status").textContent = t(statusKey);
  document.querySelector(`[data-banner-frame="${frame}"] [data-demo-kind="${bannerKind}"].activation-confirm`)?.focus();
}

function applyLanguage() {
  document.documentElement.lang = lang;
  $("language-toggle").textContent = t("language");
  $("prototype-meta").textContent = t("meta");
  $("prototype-eyebrow").textContent = t("eyebrow");
  $("prototype-title").textContent = t("title");
  $("prototype-lead").textContent = t("lead");
  $("prototype-disclaimer").textContent = t("disclaimer");
  $("mobile-eyebrow").textContent = t("mobileEyebrow");
  $("mobile-heading").textContent = t("mobileHeading");
  $("mobile-description").textContent = t("mobileDescription");
  $("desktop-eyebrow").textContent = t("desktopEyebrow");
  $("desktop-heading").textContent = t("desktopHeading");
  $("desktop-description").textContent = t("desktopDescription");
  $("choices-eyebrow").textContent = t("choicesEyebrow");
  $("choices-heading").textContent = t("choicesHeading");
  document.querySelectorAll("[data-copy]").forEach((element) => {
    element.textContent = t(element.dataset.copy);
  });
  $("mobile-notes").innerHTML = `<ul>${notes("mobileNotes").map((note) => `<li>${esc(note)}</li>`).join("")}</ul>`;
  $("desktop-notes").innerHTML = `<ul>${notes("desktopNotes").map((note) => `<li>${esc(note)}</li>`).join("")}</ul>`;
  $("choices-grid").innerHTML = [
    ["choiceLaterTitle", "choiceLaterTag", "choiceLaterBody"],
    ["choiceActionTitle", "choiceActionTag", "choiceActionBody"],
    ["choiceNeverTitle", "choiceNeverTag", "choiceNeverBody"],
  ].map(([title, tag, body]) => `<article class="choice-card"><span class="choice-tag">${esc(t(tag))}</span><h3>${esc(t(title))}</h3><p>${esc(t(body))}</p></article>`).join("");
  renderAll();
}

document.querySelectorAll("[data-kind]").forEach((button) => {
  button.addEventListener("click", () => {
    kind = button.dataset.kind;
    resetStates();
    $("demo-status").textContent = "";
    renderAll();
  });
});

$("reset-demo").addEventListener("click", () => {
  resetStates();
  $("demo-status").textContent = t("resetStatus");
  renderAll();
});

$("language-toggle").addEventListener("click", () => {
  lang = lang === "fr" ? "en" : "fr";
  applyLanguage();
});

applyLanguage();
