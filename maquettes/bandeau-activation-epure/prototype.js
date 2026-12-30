// Approved prototype v3, reference for lot 0.26.0: visual and interaction
// demo only. No real install prompt, notification subscription, or persistence
// is triggered.

const copy = {
  fr: {
    meta: "PROTOTYPE V3 APPROUVÉ · 30 DÉCEMBRE 2026",
    language: "English",
    eyebrow: "ATELIER DE CONCEPTION · PROTOTYPE APPROUVÉ · V3 ÉPURÉE",
    title: "Un bandeau simple, au-dessus du menu.",
    lead: "Une bande pleine largeur avant l’en-tête et la navigation, sans carte ni ombre. Le style reprend la capture fournie ; les trois choix et le repli dans les préférences sont conservés.",
    disclaimer: "Prototype approuvé le 30 décembre 2026 · données fictives · référence du lot 0.26.0 · aucune notification envoyée.",
    demoHeading: "Essayer la proposition",
    kindLabel: "Cas affiché dans les deux aperçus",
    kindInstallBrowser: "Installation · sans invite native",
    kindInstallPrompt: "Installation · invite native",
    kindPush: "Notifications",
    kindBoth: "Les deux bandeaux",
    reset: "Réinitialiser",
    mobileEyebrow: "VUE 01 · SMARTPHONE",
    mobileHeading: "Au-dessus de l’en-tête",
    mobileDescription: "La bande occupe toute la largeur et précède l’en-tête ainsi que la navigation basse. Sur petit écran, le texte passe au-dessus des actions.",
    desktopEyebrow: "VUE 02 · ORDINATEUR",
    desktopHeading: "Au-dessus du menu latéral",
    desktopDescription: "Sur ordinateur, la bande précède aussi le menu latéral et la topbar ; elle ne devient pas une carte flottante.",
    choicesEyebrow: "VUE 03 · COMPORTEMENT CONSERVÉ",
    choicesHeading: "Toujours trois choix",
    installBrowserText: "Dans le menu du navigateur, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».",
    installText: "Installez Tidykinly sur votre écran d’accueil.",
    installAction: "Installer",
    installConfirmedAction: "C’est installé",
    installConfirmedDone: "Installation confirmée (démonstration) : ce bandeau ne réapparaîtra pas sur cet appareil.",
    confirmedStatus: "Installation déclarée comme terminée (démonstration) ; aucune préférence réelle n’est modifiée.",
    pushText: "Activez les notifications sur cet appareil.",
    pushAction: "Activer",
    later: "Plus tard",
    never: "Ne plus afficher",
    installLabel: "Installer l’application",
    pushLabel: "Activer les notifications",
    installDone: "Installation lancée (démonstration).",
    pushDone: "Notifications activées sur cet appareil (démonstration).",
    installConfirm: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours installer l’application depuis vos préférences.",
    pushConfirm: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours activer les notifications depuis vos préférences.",
    snoozedStatus: "Bandeau masqué pour la session (démonstration). Utilisez « Réinitialiser » pour le revoir.",
    doneStatus: "Action simulée ; aucune installation ni notification réelle.",
    dismissedStatus: "Masquage définitif simulé ; aucune préférence réelle n’est modifiée.",
    resetStatus: "Aperçu réinitialisé.",
    mobileNotes: [
      "Bande pleine largeur, sans rayon, sans ombre et sans carte autour du message.",
      "Les boutons conservent une cible de 44 px dans l’aperçu mobile et le focus vert partagé.",
      "« Ne plus afficher » reste un libellé explicite, mais visuellement secondaire.",
      "Sans invite native, iOS ne notifie pas le site de l’ajout du raccourci : « C’est installé » permet une confirmation explicite. L’ouverture depuis l’icône est détectée en mode standalone.",
      "Le cas « Les deux bandeaux », affiché par défaut, empile installation native et notifications. Chaque bandeau garde ses choix indépendants ; sur iPhone, le push reste masqué tant que l’app n’est pas installée.",
    ],
    desktopNotes: [
      "Au-dessus de l’ensemble de la navigation, pas seulement au-dessus du contenu.",
      "Sur grand écran, texte et actions tiennent sur une ligne ; les actions passent à la ligne si nécessaire.",
      "L’action principale est pleine verte ; « Plus tard » est une pilule à contour et « Ne plus afficher » un lien discret.",
      "Dans le cas « Les deux bandeaux », les deux bandes se succèdent sans espace ni carte, au-dessus du menu latéral.",
    ],
    choiceLaterTitle: "Plus tard",
    choiceLaterTag: "Temporaire",
    choiceLaterBody: "Masque le bandeau concerné pour la session en cours. Il réapparaît à la prochaine visite, comme dans la version actuelle.",
    choiceActionTitle: "L’action proposée",
    choiceActionTag: "Immédiat",
    choiceActionBody: "« Installer » déclenche l’invite native lorsqu’elle est disponible ; dans le repli manuel, « C’est installé » enregistre une confirmation explicite. « Activer » demande la permission puis abonne cet appareil au push.",
    choiceNeverTitle: "Ne plus afficher",
    choiceNeverTag: "Définitif, par appareil",
    choiceNeverBody: "Masque durablement ce bandeau sur cet appareil et rappelle que l’action reste possible depuis les préférences. Les deux masquages restent indépendants.",
  },
  en: {
    meta: "APPROVED V3 PROTOTYPE · DECEMBER 30, 2026",
    language: "Français",
    eyebrow: "DESIGN WORKSHOP · APPROVED PROTOTYPE · CLEAN V3",
    title: "One simple banner, above the menu.",
    lead: "A full-width band before the header and navigation, with no card or shadow. The style follows the supplied screenshot; all three choices and the preferences fallback are preserved.",
    disclaimer: "Prototype approved on December 30, 2026 · fictional data · reference for lot 0.26.0 · no notification sent.",
    demoHeading: "Try the proposal",
    kindLabel: "Case shown in both previews",
    kindInstallBrowser: "Install · no native prompt",
    kindInstallPrompt: "Install · native prompt",
    kindPush: "Notifications",
    kindBoth: "Both banners",
    reset: "Reset",
    mobileEyebrow: "VIEW 01 · SMARTPHONE",
    mobileHeading: "Above the header",
    mobileDescription: "The band spans the full width and comes before the header and bottom navigation. On narrow screens, the message sits above the actions.",
    desktopEyebrow: "VIEW 02 · DESKTOP",
    desktopHeading: "Above the side menu",
    desktopDescription: "On desktop, the band also comes before the side menu and topbar; it does not become a floating card.",
    choicesEyebrow: "VIEW 03 · PRESERVED BEHAVIOR",
    choicesHeading: "Still three choices",
    installBrowserText: "From the browser menu, choose “Install app” or “Add to Home screen”.",
    installText: "Install Tidykinly on your home screen.",
    installAction: "Install",
    installConfirmedAction: "It’s installed",
    installConfirmedDone: "Install confirmed (demo): this banner won’t show again on this device.",
    confirmedStatus: "Install declared as complete (demo); no real preference was changed.",
    pushText: "Enable notifications on this device.",
    pushAction: "Enable",
    later: "Later",
    never: "Don’t show again",
    installLabel: "Install the app",
    pushLabel: "Enable notifications",
    installDone: "Install prompted (demo).",
    pushDone: "Notifications enabled on this device (demo).",
    installConfirm: "Noted: this banner won’t show again on this device. You can still install the app from your preferences.",
    pushConfirm: "Noted: this banner won’t show again on this device. You can still enable notifications from your preferences.",
    snoozedStatus: "Banner hidden for the session (demo). Use “Reset” to show it again.",
    doneStatus: "Simulated action; no real install or notification.",
    dismissedStatus: "Simulated permanent dismissal; no real preference was changed.",
    resetStatus: "Preview reset.",
    mobileNotes: [
      "Full-width band, with no radius, shadow, or card around the message.",
      "Buttons keep 44px targets in the mobile preview and the shared green focus.",
      "“Don’t show again” keeps an explicit label while remaining visually secondary.",
      "Without a native prompt, iOS does not notify the site when the shortcut is added: “It’s installed” provides explicit confirmation. Opening from the icon is detected in standalone mode.",
      "The “Both banners” case, shown by default, stacks native install and notifications. Each banner keeps independent choices; on iPhone, push stays hidden until the app is installed.",
    ],
    desktopNotes: [
      "Above the whole navigation, not only above the content.",
      "On wide screens, message and actions fit on one line; actions wrap when needed.",
      "The main action is filled green; “Later” is an outlined pill and “Don’t show again” a quiet link.",
      "In the “Both banners” case, the two bands follow each other with no gap or card, above the side menu.",
    ],
    choiceLaterTitle: "Later",
    choiceLaterTag: "Temporary",
    choiceLaterBody: "Hides the given banner for the current session. It reappears on the next visit, as in the current version.",
    choiceActionTitle: "The proposed action",
    choiceActionTag: "Immediate",
    choiceActionBody: "“Install” triggers the native prompt when available; in the manual fallback, “It’s installed” records explicit confirmation. “Enable” requests permission then subscribes this device to push.",
    choiceNeverTitle: "Don’t show again",
    choiceNeverTag: "Permanent, per device",
    choiceNeverBody: "Durably hides this banner on this device and recalls that the action remains available from preferences. Both dismissals stay independent.",
  },
};

let lang = "fr";
let kind = "both";
const states = { mobile: {}, desktop: {} };
const frames = ["mobile", "desktop"];
const $ = (id) => document.getElementById(id);
const t = (key) => copy[lang][key];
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
  $("mobile-notes").innerHTML = `<ul>${t("mobileNotes").map((note) => `<li>${esc(note)}</li>`).join("")}</ul>`;
  $("desktop-notes").innerHTML = `<ul>${t("desktopNotes").map((note) => `<li>${esc(note)}</li>`).join("")}</ul>`;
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
