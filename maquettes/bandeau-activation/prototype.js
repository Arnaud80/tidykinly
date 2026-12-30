// Prototype v2 copy and demo interactions: two discreet banners, compact
// single-row actions. Fictional data only; nothing real is subscribed/installed.

// Keyed FR/EN catalog: each key carries both locales side by side.
// Numbered note keys preserve order without parallel locale arrays.
const copy = {
  meta: { fr: "PROTOTYPE V2 · 29 DÉCEMBRE 2026", en: "PROTOTYPE V2 · DECEMBER 29, 2026" },
  language: { fr: "English", en: "Français" },
  eyebrow: { fr: "ATELIER DE CONCEPTION · PROPOSITION UNIQUE · V2 DISCÈTE", en: "DESIGN WORKSHOP · SINGLE PROPOSAL · DISCREET V2" },
  title: { fr: "Deux bandeaux discrets, trois choix.", en: "Two discreet banners, three choices." },
  lead: { fr: "Sous l’en-tête, deux bandeaux fins et indépendants — installation et notifications — avec des boutons compacts tenant sur une ligne : « Plus tard », l’action, ou « Ne plus afficher ».", en: "Under the header, two slim independent banners — install and notifications — with compact single-row buttons: “Later”, the action, or “Don’t show again”." },
  disclaimer: { fr: "Prototype visuel · données fictives · aucune notification envoyée · comportements à valider par le porteur.", en: "Visual prototype · fictional data · no notification sent · behaviors to be validated by the owner." },
  mobileEyebrow: { fr: "VUE 01 · SMARTPHONE", en: "VIEW 01 · SMARTPHONE" },
  mobileHeading: { fr: "Les deux bandeaux, empilés", en: "Both banners, stacked" },
  mobileDescription: { fr: "Sur smartphone non installé, le bandeau installation s’affiche ; le bandeau notifications s’y ajoute si le compte est connecté et l’appareil non abonné. Sur iPhone, l’installation reste prioritaire.", en: "On a smartphone that is not installed, the install banner shows; the notifications banner joins it when the account is connected and the device not subscribed. On iPhone, install stays first." },
  desktopEyebrow: { fr: "VUE 02 · ORDINATEUR", en: "VIEW 02 · DESKTOP" },
  desktopHeading: { fr: "Une ligne, des boutons compacts", en: "One line, compact buttons" },
  desktopDescription: { fr: "Sur ordinateur, le bandeau installation s’affiche aussi (Chrome et Edge le permettent). Texte à gauche, trois boutons compacts à droite, sur une seule ligne.", en: "On desktop the install banner shows too (Chrome and Edge allow it). Text on the left, three compact buttons on the right, on a single line." },
  choicesEyebrow: { fr: "VUE 03 · COMPORTEMENT DES TROIS CHOIX", en: "VIEW 03 · HOW THE THREE CHOICES BEHAVE" },
  choicesHeading: { fr: "Plus tard, le faire, ou ne plus afficher", en: "Later, do it, or don’t show again" },
  prefsEyebrow: { fr: "VUE 04 · REPLI TOUJOURS DISPONIBLE", en: "VIEW 04 · ALWAYS-AVAILABLE FALLBACK" },
  prefsHeading: { fr: "Depuis les préférences", en: "From preferences" },
  prefsDescription: { fr: "Même après « Ne plus afficher », les deux actions restent accessibles dans les préférences du compte : le bloc notifications push existe déjà, un bloc installation l’accompagne.", en: "Even after “Don’t show again”, both actions stay available in account preferences: the push block already exists, an install block joins it." },
  installText: { fr: "Installez Tidykinly sur votre écran d’accueil.", en: "Install Tidykinly on your home screen." },
  installIos: { fr: "iPhone / iPad : Partager → « Sur l’écran d’accueil ».", en: "iPhone / iPad: Share → “Add to Home Screen”." },
  installAction: { fr: "Installer", en: "Install" },
  installDone: { fr: "Installation lancée (démonstration).", en: "Install prompted (demo)." },
  pushText: { fr: "Activez les notifications sur cet appareil.", en: "Enable notifications on this device." },
  pushAction: { fr: "Activer", en: "Enable" },
  pushDone: { fr: "Notifications activées sur cet appareil (démonstration).", en: "Notifications enabled on this device (demo)." },
  later: { fr: "Plus tard", en: "Later" },
  never: { fr: "Ne plus afficher", en: "Don’t show again" },
  installConfirm: { fr: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours installer l’application depuis vos préférences.", en: "Noted: this banner won’t show again on this device. You can still install the app from your preferences." },
  pushConfirm: { fr: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours activer les notifications depuis vos préférences.", en: "Noted: this banner won’t show again on this device. You can still enable notifications from your preferences." },
  reset: { fr: "Revoir les bandeaux (démonstration)", en: "Show the banners again (demo)" },
  mobileNotes01: { fr: "Bandeau installation : appareil mobile ou ordinateur, application non installée (mode standalone non détecté), pas masqué définitivement.", en: "Install banner: mobile or desktop, app not installed (standalone mode not detected), not permanently dismissed." },
  mobileNotes02: { fr: "Bandeau notifications : compte connecté, push configuré, navigateur compatible, permission non refusée, appareil non abonné, pas masqué. Les deux bandeaux peuvent s’empiler, chacun avec ses trois choix.", en: "Notifications banner: connected account, push configured, compatible browser, permission not denied, device not subscribed, not dismissed. Both banners can stack, each with its three choices." },
  mobileNotes03: { fr: "Sur iPhone, l’installation reste prioritaire car le push y exige l’icône d’écran d’accueil (rappel affiché sous les bandeaux).", en: "On iPhone, install stays first because push requires the home-screen icon there (reminder shown under the banners)." },
  desktopNotes01: { fr: "Une seule ligne : message succinct à gauche, trois boutons compacts à droite (36 px de haut, au-dessus du minimum WCAG 2.2 AA de 24 px).", en: "A single line: succinct message on the left, three compact buttons on the right (36px tall, above the WCAG 2.2 AA 24px minimum)." },
  desktopNotes02: { fr: "Sur écran tactile, les boutons passent à 44 px et le bandeau s’empile verticalement (recommandation Apple HIG / WCAG 2.2 AAA).", en: "On touch screens, buttons grow to 44px and the banner stacks vertically (Apple HIG / WCAG 2.2 AAA recommendation)." },
  desktopNotes03: { fr: "Hiérarchie visuelle : une seule action pleine (verte), les deux choix de masquage en boutons fantômes discrets.", en: "Visual hierarchy: one filled action (green), both dismissal choices as quiet ghost buttons." },
  choiceLaterTitle: { fr: "Plus tard", en: "Later" },
  choiceLaterTag: { fr: "Temporaire", en: "Temporary" },
  choiceLaterBody: { fr: "Masque le bandeau concerné pour la session en cours (sessionStorage). Il réapparaît à la prochaine visite ; rien n’est enregistré côté compte.", en: "Hides the given banner for the current session (sessionStorage). It reappears on the next visit; nothing is stored on the account." },
  choiceActionTitle: { fr: "L’action proposée", en: "The proposed action" },
  choiceActionTag: { fr: "Immédiat", en: "Immediate" },
  choiceActionBody: { fr: "« Installer » déclenche l’invite native du navigateur (ou les instructions iOS) ; « Activer » demande la permission puis abonne cet appareil au push, comme le bouton des préférences.", en: "“Install” triggers the browser’s native prompt (or iOS instructions); “Enable” requests permission then subscribes this device to push, like the preferences button." },
  choiceNeverTitle: { fr: "Ne plus afficher", en: "Don’t show again" },
  choiceNeverTag: { fr: "Définitif, par appareil", en: "Permanent, per device" },
  choiceNeverBody: { fr: "Masque définitivement ce bandeau sur cet appareil (localStorage) et affiche une confirmation rappelant que l’action reste possible depuis les préférences. Les masquages installation et notifications sont indépendants.", en: "Permanently hides this banner on this device (localStorage) and shows a confirmation recalling that the action remains available from preferences. Install and notifications dismissals are independent." },
  prefsPushTitle: { fr: "Notifications push", en: "Push notifications" },
  prefsPushHelp: { fr: "En plus du centre de notifications, sur les navigateurs de vos appareils abonnés. Elles suivent les préférences « Dans l’application ».", en: "In addition to the notification centre, on your subscribed devices’ browsers. They follow the “In the application” preferences." },
  prefsPushStatus: { fr: "Désactivées sur cet appareil", en: "Disabled on this device" },
  prefsPushButton: { fr: "Activer sur cet appareil", en: "Enable on this device" },
  prefsInstallTitle: { fr: "Installer l’application", en: "Install the app" },
  prefsInstallHelp: { fr: "Ajoutez Tidykinly à l’écran d’accueil : l’icône ouvre l’application en plein écran. Sur iPhone ou iPad : Partager, puis « Sur l’écran d’accueil ».", en: "Add Tidykinly to the home screen: the icon opens the app full-screen. On iPhone or iPad: Share, then “Add to Home Screen”." },
  prefsInstallStatus: { fr: "Non installée sur cet appareil", en: "Not installed on this device" },
  prefsInstallButton: { fr: "Installer l’application", en: "Install the app" },
};

let lang = "fr";
const $ = (id) => document.getElementById(id);
const t = (key) => copy[key][lang];
const notes = (prefix) => Object.keys(copy)
  .filter((key) => key.startsWith(prefix))
  .sort((a, b) => a.localeCompare(b))
  .map((key) => t(key));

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
  $("prefs-eyebrow").textContent = t("prefsEyebrow");
  $("prefs-heading").textContent = t("prefsHeading");
  $("prefs-description").textContent = t("prefsDescription");
  document.querySelectorAll("[data-copy]").forEach((element) => {
    element.textContent = t(element.dataset.copy);
  });
  $("mobile-notes").innerHTML = `<ul>${notes("mobileNotes").map((n) => `<li>${n}</li>`).join("")}</ul>`;
  $("desktop-notes").innerHTML = `<ul>${notes("desktopNotes").map((n) => `<li>${n}</li>`).join("")}</ul>`;
  $("choices-grid").innerHTML = [
    ["choiceLaterTitle", "choiceLaterTag", "choiceLaterBody"],
    ["choiceActionTitle", "choiceActionTag", "choiceActionBody"],
    ["choiceNeverTitle", "choiceNeverTag", "choiceNeverBody"],
  ].map(([title, tag, body]) => `<article class="choice-card"><span class="choice-tag">${t(tag)}</span><h3>${t(title)}</h3><p>${t(body)}</p></article>`).join("");
  $("prefs-push-title").textContent = t("prefsPushTitle");
  $("prefs-push-help").textContent = t("prefsPushHelp");
  $("prefs-push-status").textContent = t("prefsPushStatus");
  $("prefs-push-button").textContent = t("prefsPushButton");
  $("prefs-install-title").textContent = t("prefsInstallTitle");
  $("prefs-install-help").textContent = t("prefsInstallHelp");
  $("prefs-install-status").textContent = t("prefsInstallStatus");
  $("prefs-install-button").textContent = t("prefsInstallButton");
  document.querySelectorAll("[data-reset]").forEach((reset) => {
    if (!reset.hidden) reset.textContent = t("reset");
  });
}

// Demo interactions, wired generically per banner: snooze hides the banner,
// dismiss shows the permanent-opt-out confirmation, the primary action shows
// a simulated result; the frame reset restores both banners of the frame.
document.querySelectorAll(".banner").forEach((banner) => {
  const kind = banner.dataset.kind;
  const frame = banner.dataset.frame;
  const confirm = banner.querySelector(".banner-confirm");
  const actions = banner.querySelector(".banner-actions");
  const reset = document.querySelector(`[data-reset="${frame}"]`);
  const showReset = () => {
    reset.hidden = false;
    reset.textContent = t("reset");
  };
  banner.querySelector('[data-action="snooze"]').addEventListener("click", () => {
    banner.hidden = true;
    showReset();
  });
  banner.querySelector('[data-action="dismiss"]').addEventListener("click", () => {
    actions.hidden = true;
    banner.querySelector(".banner-text").hidden = true;
    confirm.textContent = t(`${kind}Confirm`);
    confirm.hidden = false;
    showReset();
  });
  banner.querySelector('[data-action="done"]').addEventListener("click", () => {
    actions.hidden = true;
    banner.querySelector(".banner-text").hidden = true;
    confirm.textContent = t(`${kind}Done`);
    confirm.hidden = false;
    showReset();
  });
});

document.querySelectorAll("[data-reset]").forEach((reset) => {
  reset.addEventListener("click", () => {
    const frame = reset.dataset.reset;
    document.querySelectorAll(`.banner[data-frame="${frame}"]`).forEach((banner) => {
      banner.hidden = false;
      banner.querySelector(".banner-actions").hidden = false;
      banner.querySelector(".banner-text").hidden = false;
      banner.querySelector(".banner-confirm").hidden = true;
    });
    reset.hidden = true;
  });
});

$("language-toggle").addEventListener("click", () => {
  lang = lang === "fr" ? "en" : "fr";
  applyLanguage();
});
applyLanguage();
