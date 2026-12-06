import {
  mascot as leafMascot,
  meter,
  roomCard,
  stateFor,
  status,
  states,
  stateLabels,
  moodLabels,
  esc,
} from "./components.js";
import { houseMascot } from "./house-mascot.js";

// This isolated visual proposal never reads accounts, calls APIs or persists household data.
const params = new URLSearchParams(location.search);
const character = params.get("mascot") === "leaf" ? "leaf" : "house";
const mascot = character === "house" ? houseMascot : leafMascot;
let language = params.get("lang") === "en" ? "en" : "fr";
let view = ["tasks", "ranking", "settings", "system"].includes(
  params.get("view"),
)
  ? params.get("view")
  : "home";
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
let mode = "ready";
let notice = "";
let dialogOrigin = null;
const initialRooms = () => [
  { fr: "Cuisine", en: "Kitchen", icon: "◷", score: 82 },
  { fr: "Salon", en: "Living room", icon: "▱", score: 58 },
  { fr: "Salle de bain", en: "Bathroom", icon: "♧", score: 94 },
  { fr: "Chambre", en: "Bedroom", icon: "☾", score: null },
];
let rooms = initialRooms();
const copy = {
  fr: {
    proposal: "Archive de conception · Données fictives · Référence actuelle : /design-system/",
    home: "Accueil",
    tasks: "Tâches",
    ranking: "Classement",
    settings: "Paramètres",
    system: "Design System",
    household: "Foyer des Tilleuls",
    hello: "Bonjour, Camille",
    intro: "Un petit geste fait la différence.",
    log: "Déclarer une tâche",
    cleanliness: "Propreté du foyer",
    rooms: "Vos pièces",
    roomCount: "pièces",
    score: "Score de propreté",
    coverage: (n, total) => `${n} pièces renseignées sur ${total}`,
    partial: "Les pièces à renseigner sont exclues du calcul.",
    moods: {
      late: "Un peu de réconfort ?",
      dirty: "On lui redonne de l’éclat ?",
      care: "Sur la bonne voie.",
      clean: "Ça lui fait du bien !",
      unknown: "Tout commence ici.",
    },
    moodHelp: {
      late: "Un geste à la fois, ensemble.",
      dirty: "Quelques tâches attendent votre foyer.",
      care: "Chaque petite contribution compte.",
      clean: "Le foyer est bien entretenu.",
      unknown: "Renseignez vos pièces pour découvrir son humeur.",
    },
    week: "Cette semaine",
    points: "pts",
    rankingHelp:
      "Les points récompensent les contributions. Ils ne mesurent pas la propreté.",
    allTasks: "Voir les tâches",
    priorities: "Un petit geste pour commencer",
    pause: "Mettre les animations en pause",
    resume: "Reprendre les animations",
    reduced: "Animations réduites",
    paused: "Animations en pause",
    running: "Animations actives",
    testControls: "Commandes de recette du prototype",
    simulation: "Simulation du score global",
    dataState: "État des données",
    ready: "Disponible",
    loading: "Chargement",
    error: "Erreur",
    retry: "Réessayer",
    reset: "Réinitialiser l’aperçu",
    errorTitle: "Propreté indisponible",
    errorHelp: "Les informations précédentes sont conservées. Réessayez.",
    loadingHelp: "Chargement de la propreté…",
    sampleUpdated: "Aperçu mis à jour.",
    roomTasks: "Tâches de cette pièce",
    initialize: "Renseigner un entretien",
    simulate: "Simuler un entretien",
    close: "Fermer",
    dialogHelp:
      "Cette action modifie uniquement les données fictives du prototype.",
    taskNames: [
      "Nettoyer le plan de travail",
      "Passer l’aspirateur",
      "Nettoyer le lavabo",
    ],
    time: "min",
    sample: "Aperçu",
    footer: "Proposition mascotte · 0.12.0",
    systemIntro:
      "La référence commune pour concevoir les prochaines interfaces Tidykinly.",
    systemNote:
      "Palette existante conservée. Mascotte, mouvements et composition proposés à validation.",
    foundations: "Fondations",
    components: "Composants",
    mascot: "Mascotte & états",
    motion: "Mouvement",
    semantics: "Règles de propreté",
    colors: [
      "Texte",
      "Fond",
      "Surface",
      "Action",
      "Accent",
      "Focus",
      "Propre",
      "À entretenir",
    ],
    typeTitle: "Typographie",
    typeBody: "Des mots simples, des efforts reconnus.",
    typeHelp:
      "Police système · corps 16 px · interligne 1,5 · libellés ≥ 14 px.",
    spacing: "Espacements & rayons",
    spacingHelp:
      "Grille de 4 px · contrôles 12 px · cartes 24 px · cibles tactiles ≥ 44 px.",
    buttons: "Boutons",
    primary: "Action principale",
    secondary: "Action secondaire",
    disabled: "Indisponible",
    focus: "Tester le focus",
    fields: "Champs",
    label: "Nom du foyer",
    invalid: "Champ invalide",
    invalidHelp: "Saisissez un nom pour continuer.",
    normal: "État normal",
    notifications: "Retours & disponibilité",
    saved: "Les modifications sont enregistrées.",
    empty: "Aucune tâche à afficher.",
    meterTitle: "Niveaux des pièces",
    unknownHelp:
      "Une valeur manquante reste distincte de 0 %. Aucun faux score.",
    moodRule:
      "Une seule mascotte, une géométrie commune, quatre humeurs et un état sans données.",
    threshold: "Score non arrondi",
    state: "État",
    appearance: "Expression",
    motionHelp:
      "Respiration douce et clignement des yeux. Les salissures et les effluves augmentent avec le retard ; les éclats accompagnent un foyer propre.",
    motionRule:
      "Pause accessible à tout moment. Avec « Réduire les animations », aucun mouvement automatique.",
    rules: [
      "La moyenne globale porte uniquement sur les pièces renseignées.",
      "Les barres sont des mesures de propreté, pas des jauges de points.",
      "Valeur, libellé et état restent lisibles sans couleur ni animation.",
      "Chargement et erreur ne deviennent jamais une humeur triste ou un score de 0.",
    ],
    family: "Famille",
    preferences: "Préférences",
    members: "4 membres",
    invite: "Inviter un membre",
    language: "Langue",
    emailNotifications: "Notifications e-mail",
    existingSettings:
      "Les paramètres du foyer et des membres conservent leurs fonctions existantes.",
    settingsInfo:
      "Les invitations réelles ne sont pas envoyées depuis cet aperçu.",
    public: "Accueil public",
    publicCopy:
      "Un foyer entretenu ensemble, des efforts reconnus pour chacun.",
    publicNote:
      "La mascotte remplace également l’illustration d’accueil. Hors connexion, elle reste générique et ne représente aucun foyer réel.",
    emailNote:
      "La signature et les e-mails emploient le même vocabulaire du foyer ; les illustrations de maison et les mentions de personnalisation sont retirées lors de l’intégration.",
  },
  en: {
    proposal: "Design archive · Fictional data · Current reference: /design-system/",
    home: "Home",
    tasks: "Tasks",
    ranking: "Ranking",
    settings: "Settings",
    system: "Design System",
    household: "Linden household",
    hello: "Hello, Camille",
    intro: "Every small contribution makes a difference.",
    log: "Log a task",
    cleanliness: "Household cleanliness",
    rooms: "Your rooms",
    roomCount: "rooms",
    score: "Cleanliness score",
    coverage: (n, total) => `${n} of ${total} rooms assessed`,
    partial: "Unassessed rooms are excluded from the calculation.",
    moods: {
      late: "A little care?",
      dirty: "Shall we bring back the sparkle?",
      care: "On the right track.",
      clean: "Feeling bright!",
      unknown: "It starts here.",
    },
    moodHelp: {
      late: "One small gesture at a time, together.",
      dirty: "A few tasks are waiting for your household.",
      care: "Every little contribution counts.",
      clean: "The household is well cared for.",
      unknown: "Assess your rooms to discover its mood.",
    },
    week: "This week",
    points: "pts",
    rankingHelp:
      "Points recognise contributions. They do not measure cleanliness.",
    allTasks: "View tasks",
    priorities: "A small gesture to start",
    pause: "Pause animations",
    resume: "Resume animations",
    reduced: "Reduced motion",
    paused: "Animations paused",
    running: "Animations active",
    testControls: "Prototype testing controls",
    simulation: "Simulate overall score",
    dataState: "Data state",
    ready: "Available",
    loading: "Loading",
    error: "Error",
    retry: "Try again",
    reset: "Reset preview",
    errorTitle: "Cleanliness unavailable",
    errorHelp: "Previous information is kept. Try again.",
    loadingHelp: "Loading cleanliness…",
    sampleUpdated: "Preview updated.",
    roomTasks: "Tasks in this room",
    initialize: "Record a recent clean",
    simulate: "Simulate cleaning",
    close: "Close",
    dialogHelp: "This changes only fictional prototype data.",
    taskNames: ["Wipe the worktop", "Vacuum the floor", "Clean the basin"],
    time: "min",
    sample: "Preview",
    footer: "Mascot proposal · 0.12.0",
    systemIntro: "The shared reference for future Tidykinly interfaces.",
    systemNote:
      "Existing palette retained. Character, motion and composition await approval.",
    foundations: "Foundations",
    components: "Components",
    mascot: "Mascot & states",
    motion: "Motion",
    semantics: "Cleanliness rules",
    colors: [
      "Text",
      "Canvas",
      "Surface",
      "Action",
      "Accent",
      "Focus",
      "Clean",
      "Needs care",
    ],
    typeTitle: "Typography",
    typeBody: "Simple words. Contributions recognised.",
    typeHelp: "System font · 16 px body · 1.5 line height · labels ≥ 14 px.",
    spacing: "Spacing & radii",
    spacingHelp:
      "4 px grid · 12 px controls · 24 px cards · touch targets ≥ 44 px.",
    buttons: "Buttons",
    primary: "Primary action",
    secondary: "Secondary action",
    disabled: "Unavailable",
    focus: "Test keyboard focus",
    fields: "Fields",
    label: "Household name",
    invalid: "Invalid field",
    invalidHelp: "Enter a name to continue.",
    normal: "Default state",
    notifications: "Feedback & availability",
    saved: "Your changes have been saved.",
    empty: "No tasks to display.",
    meterTitle: "Room cleanliness levels",
    unknownHelp: "Missing data stays distinct from 0%. Never invent a score.",
    moodRule:
      "One character, consistent geometry, four moods and an unassessed state.",
    threshold: "Unrounded score",
    state: "State",
    appearance: "Expression",
    motionHelp:
      "Gentle breathing and blinking. Dirt and odour increase as tasks become overdue; sparkles accompany a clean household.",
    motionRule:
      "Pause is always available. With reduced motion enabled, no automatic animation plays.",
    rules: [
      "The overall average includes assessed rooms only.",
      "Bars measure cleanliness, not contribution points.",
      "Value, label and state remain clear without colour or animation.",
      "Loading or errors never become a sad mood or a score of zero.",
    ],
    family: "Family",
    preferences: "Preferences",
    members: "4 members",
    invite: "Invite a member",
    language: "Language",
    emailNotifications: "Email notifications",
    existingSettings:
      "Household and member settings retain their existing functions.",
    settingsInfo: "This preview does not send real invitations.",
    public: "Public home",
    publicCopy:
      "A household cared for together. Everyone’s efforts recognised.",
    publicNote:
      "The mascot also replaces the public welcome illustration. While signed out it is generic and never represents a real household.",
    emailNote:
      "Email copy uses the same household vocabulary; home illustrations and personalisation references are retired during integration.",
  },
};
const t = () => copy[language];
const average = () => {
  const known = rooms.filter((r) => r.score !== null);
  return known.length
    ? known.reduce((sum, r) => sum + r.score, 0) / known.length
    : null;
};
function ranking() {
  const c = t();
  return `<section class="panel"><h2>${c.week}</h2>${[
    ["C", "Camille", 120],
    ["A", "Alex", 95],
    ["L", "Lou", 60],
  ]
    .map(
      ([initial, name, points], i) =>
        `<div class="ranking-row"><span class="rank-number">${i + 1}</span><span class="avatar">${initial}</span><strong>${name}</strong><span class="points">${points} <small>${c.points}</small></span></div>`,
    )
    .join("")}<p class="ranking-note">${c.rankingHelp}</p></section>`;
}
function taskList() {
  const c = t();
  return `<div>${c.taskNames.map((name, i) => `<article class="task-row"><span class="task-icon" aria-hidden="true">${["✧", "⌁", "♧"][i]}</span><div><h3>${name}</h3><small>${rooms[i][language]} · ${[5, 15, 10][i]} ${c.time}</small></div><button class="small" data-room="${i}">${c.roomTasks}</button></article>`).join("")}</div>`;
}
function companionCard() {
  const c = t(),
    score = average(),
    state = stateFor(score);
  if (mode === "error")
    return `<section class="panel error-panel"><h2>${c.errorTitle}</h2><p class="muted" style="margin-top:12px" role="alert">${c.errorHelp}</p><button class="primary" data-retry style="margin-top:20px">${c.retry}</button></section>`;
  if (mode === "loading")
    return `<section class="panel companion-card" aria-busy="true"><div class="companion-layout"><div><h2>${c.loadingHelp}</h2><div class="skeleton"></div><div class="skeleton short"></div></div>${mascot(null, language)}</div></section>`;
  const n = rooms.filter((r) => r.score !== null).length;
  return `<section class="panel companion-card"><div class="companion-layout"><div class="companion-copy"><p class="eyebrow">${c.cleanliness}</p><h2>${c.moods[state]}</h2>${status(score, language)}<div class="score" aria-label="${c.score}"><strong>${score === null ? "—" : Math.round(score)}</strong>${score === null ? "" : "<span>/ 100</span>"}</div><p class="muted">${c.moodHelp[state]}</p><p class="coverage">${c.coverage(n, rooms.length)}${n < rooms.length ? `<br>${c.partial}` : ""}</p></div>${mascot(score, language)}</div></section>`;
}
function home() {
  const c = t();
  return `<div class="heading"><div><h1>${c.hello}</h1><p class="muted">${c.intro}</p></div><button class="primary" data-view="tasks">＋ ${c.log}</button></div><div class="workspace"><div>${companionCard()}<section aria-labelledby="rooms-heading"><div class="section-title"><h2 id="rooms-heading">${c.rooms}</h2><span class="muted small-copy">${rooms.length} ${c.roomCount}</span></div><div class="room-list">${mode === "ready" ? rooms.map((r, i) => roomCard(r, i, language)).join("") : `<p class="panel muted">${mode === "error" ? c.errorTitle : c.loadingHelp}</p>`}</div></section><section><div class="section-title"><h2>${c.priorities}</h2><a href="${href("tasks")}">${c.allTasks}</a></div><div class="panel">${taskList()}</div></section></div>${ranking()}</div>`;
}
function settings() {
  const c = t();
  return `<div class="heading"><div><h1>${c.settings}</h1><p class="muted">${c.existingSettings}</p></div></div><div class="settings-stack"><section class="panel"><h2>${c.household}</h2><div class="setting-row"><div><strong>${c.family}</strong><p>${c.members}</p></div><button data-settings-info>${c.invite}</button></div></section><section class="panel"><h2>${c.preferences}</h2><div class="setting-row"><strong>${c.language}</strong><button data-language>${language === "fr" ? "Français / English" : "English / Français"}</button></div><div class="setting-row"><strong>${c.pause}</strong><button data-motion aria-pressed="${paused}" ${matchMedia("(prefers-reduced-motion: reduce)").matches ? "disabled" : ""}>${matchMedia("(prefers-reduced-motion: reduce)").matches ? c.reduced : paused ? c.resume : c.pause}</button></div><div class="setting-row"><strong>${c.emailNotifications}</strong><span class="muted">${c.sample}</span></div></section></div>`;
}
function system() {
  const c = t(),
    swatches = [
      ["--color-ink", "#183c29"],
      ["--color-canvas", "#f7f3eb"],
      ["--color-surface", "#fffaf3"],
      ["--color-action", "#1d572f"],
      ["--color-accent", "#df8c49"],
      ["--color-focus", "#1d572f"],
      ["--color-clean", "#236c43"],
      ["--color-care", "#5c712b"],
    ];
  return `<div class="system-intro"><h1>Design System</h1><p>${c.systemIntro}</p><p class="muted small-copy">${c.systemNote}</p></div><nav class="system-jump" aria-label="Design System">${["foundations", "components", "mascot", "motion", "semantics"].map((id) => `<a href="#${id}">${c[id]}</a>`).join("")}</nav><section class="system-section" id="foundations"><h2>${c.foundations}</h2><div class="swatch-grid">${swatches.map(([name, color], i) => `<article class="swatch"><div class="swatch-color" style="--swatch:${color}"></div><div class="swatch-body"><strong>${c.colors[i]}</strong><code>${name}</code><span>${color}</span></div></article>`).join("")}</div><div class="spec-grid" style="margin-top:20px"><section class="panel"><h3>${c.typeTitle}</h3><p style="font-size:1.75rem;font-weight:700;line-height:1.2">${c.typeBody}</p><p class="muted small-copy">${c.typeHelp}</p></section><section class="panel"><h3>${c.spacing}</h3><p class="muted small-copy">${c.spacingHelp}</p><div class="row">${[4, 8, 12, 16, 24, 32, 48].map((n) => `<span><span class="sample-space" style="--sample-width:${n}px"></span><br><small>${n}</small></span>`).join("")}</div></section></div></section><section class="system-section" id="components"><h2>${c.components}</h2><div class="spec-grid"><section class="panel"><h3>${c.buttons}</h3><div class="row"><button class="primary" id="focus-sample" data-sample>${c.primary}</button><button data-sample>${c.secondary}</button><button disabled>${c.disabled}</button><button class="text" data-focus>${c.focus}</button></div><p class="muted small-copy">${language === "fr" ? "Aucune ombre · focus vert · cibles de 44 px." : "No shadows · green focus · 44 px targets."}</p></section><section class="panel"><h3>${c.fields}</h3><label for="sample-name">${c.label}</label><input id="sample-name" value="${c.household}" autocomplete="off"><label for="sample-invalid">${c.invalid}</label><input id="sample-invalid" aria-invalid="true" aria-describedby="sample-error"><p id="sample-error" class="form-error">${c.invalidHelp}</p><label for="sample-disabled">${c.disabled}</label><input id="sample-disabled" disabled value="${c.sample}"></section><section class="panel"><h3>${c.meterTitle}</h3><div class="room-list" style="margin-top:16px">${[96, 80, 55, 20, null].map((score, i) => `<div><div class="room-name"><strong>${stateLabels[language][stateFor(score)]}</strong><small>${score === null ? "—" : score + " %"}</small></div>${meter(score, stateLabels[language][stateFor(score)], language)}</div>`).join("")}</div><p class="muted small-copy">${c.unknownHelp}</p></section><section class="panel"><h3>${c.rooms}</h3><div class="room-list">${[0, 3].map((i) => roomCard(rooms[i], i, language)).join("")}</div></section><section class="panel"><h3>${c.notifications}</h3><p class="live-notice">${c.saved}</p><p class="form-error">${c.errorTitle} · ${c.retry}</p><p class="muted">${c.empty}</p><div aria-label="${c.loading}"><div class="skeleton"></div><div class="skeleton short"></div></div></section></div></section><section class="system-section" id="mascot"><h2>${c.mascot}</h2><p class="muted" style="margin-bottom:20px">${c.moodRule}</p><div class="mascot-gallery">${[20, 55, 80, 96, null].map((score) => `<article class="panel state-card">${mascot(score, language)}${status(score, language)}<p>${moodLabels[language][stateFor(score)]}</p></article>`).join("")}</div></section><section class="system-section panel" id="motion"><h2>${c.motion}</h2><p style="margin-top:12px">${c.motionHelp}</p><p class="muted small-copy">${c.motionRule}</p><div class="motion-options"><button data-motion aria-pressed="${paused}" ${matchMedia("(prefers-reduced-motion: reduce)").matches ? "disabled" : ""}>${matchMedia("(prefers-reduced-motion: reduce)").matches ? c.reduced : paused ? c.resume : c.pause}</button><span class="muted small-copy" data-motion-status>${matchMedia("(prefers-reduced-motion: reduce)").matches ? c.reduced : paused ? c.paused : c.running}</span></div></section><section class="system-section panel" id="semantics"><h2>${c.semantics}</h2><table class="rule-table"><thead><tr><th>${c.threshold}</th><th>${c.state}</th><th>${c.appearance}</th></tr></thead><tbody>${[
    ["0–<40", "late"],
    ["40–<70", "dirty"],
    ["70–<90", "care"],
    ["90–100", "clean"],
    ["—", "unknown"],
  ]
    .map(
      ([range, state]) =>
        `<tr><td>${range}</td><td>${stateLabels[language][state]}</td><td>${moodLabels[language][state]}</td></tr>`,
    )
    .join(
      "",
    )}</tbody></table><ul>${c.rules.map((rule) => `<li>${rule}</li>`).join("")}</ul></section><section class="system-section panel"><h2>${c.public}</h2><div class="companion-layout"><div><h3>${c.publicCopy}</h3><p class="muted small-copy" style="margin-top:16px">${c.publicNote}</p></div>${mascot(null, language)}</div><p class="muted small-copy">${c.emailNote}</p></section>`;
}
function controls() {
  const c = t();
  return `<details class="dev-controls" ${mode !== "ready" ? "open" : ""}><summary>${c.testControls}</summary><div class="dev-grid"><div><label for="demo-score">${c.simulation} : <output id="demo-value">${average() === null ? "—" : Math.round(average())}</output></label><input id="demo-score" type="range" min="0" max="100" step="1" value="${average() ?? 50}"><div class="row dev-actions">${[20, 55, 80, 96, null].map((score) => `<button class="small" data-score="${score === null ? "unknown" : score}">${stateLabels[language][stateFor(score)]}</button>`).join("")}</div></div><div><label for="data-mode">${c.dataState}</label><select id="data-mode">${["ready", "loading", "error"].map((v) => `<option value="${v}" ${mode === v ? "selected" : ""}>${c[v]}</option>`).join("")}</select><div class="row dev-actions"><button data-reset>${c.reset}</button></div></div></div></details>`;
}
function href(next) {
  return `?view=${next}&lang=${language}&mascot=${character}`;
}
function render() {
  const c = t();
  document.documentElement.lang = language;
  document.body.classList.toggle("paused", paused);
  const icon = {
    home: "◉",
    tasks: "✓",
    ranking: "♧",
    settings: "⚙",
    system: "◫",
  };
  document.title = `Tidykinly — ${c[view]}`;
  document.querySelector("#prototype").innerHTML =
    `<a class="skip" href="#main">${language === "fr" ? "Aller au contenu" : "Skip to content"}</a><div class="notice-strip">${c.proposal}</div><div class="frame"><aside><a class="brand" href="${href("home")}"><span aria-hidden="true">⌃</span>tidykinly</a><nav class="side-nav" aria-label="Navigation">${["home", "tasks", "ranking", "settings", "system"].map((next) => `<a href="${href(next)}" ${view === next ? 'aria-current="page"' : ""}><span class="nav-icon" aria-hidden="true">${icon[next]}</span>${c[next]}</a>`).join("")}</nav><div class="side-bottom"><p>${c.footer}</p><span class="badge">Préprod</span></div></aside><div class="content"><header class="topbar"><span>${c.household}</span><div class="topbar-controls"><button class="small text" data-language aria-label="${language === "fr" ? "Switch to English" : "Passer en français"}">${language === "fr" ? "FR / EN" : "EN / FR"}</button><button class="small" data-motion aria-pressed="${paused}" ${matchMedia("(prefers-reduced-motion: reduce)").matches ? "disabled" : ""} aria-label="${matchMedia("(prefers-reduced-motion: reduce)").matches ? c.reduced : paused ? c.resume : c.pause}">${paused ? "▷" : "Ⅱ"} <span>${matchMedia("(prefers-reduced-motion: reduce)").matches ? c.reduced : paused ? c.resume : c.pause}</span></button><span class="avatar" aria-label="Camille">C</span></div></header><main id="main">${notice ? `<p class="live-notice" role="status">${notice}</p>` : ""}${view === "system" ? system() : view === "home" ? home() : view === "settings" ? settings() : view === "ranking" ? `<div class="heading"><h1>${c.ranking}</h1></div>${ranking()}` : `<div class="heading"><h1>${c.tasks}</h1></div><section class="panel">${taskList()}</section>`}${view === "home" ? controls() : ""}</main><footer class="footer"><span>${c.footer}</span><span class="badge">Préprod</span></footer></div></div>`;
  bind();
}
function setView(next) {
  view = next;
  notice = "";
  history.replaceState(null, "", href(view));
  render();
  window.scrollTo(0, 0);
  const title = document.querySelector("main h1");
  if (title) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}
function openRoom(index, origin) {
  const c = t(),
    room = rooms[index],
    dialog = document.querySelector("#room-dialog");
  dialogOrigin = origin;
  dialog.innerHTML = `<div class="dialog-heading"><h2 id="room-title">${esc(room[language])}</h2><button class="dialog-close" data-dialog-close aria-label="${c.close}">×</button></div>${status(room.score, language)}<div style="margin-top:20px">${meter(room.score, room[language], language)}</div><p class="muted small-copy" style="margin-top:20px">${c.dialogHelp}</p><div class="dialog-actions"><button data-dialog-close>${c.close}</button><button class="primary" data-clean-room="${index}">${room.score === null ? c.initialize : c.simulate}</button></div>`;
  dialog
    .querySelectorAll("[data-dialog-close]")
    .forEach((b) => (b.onclick = () => dialog.close()));
  dialog.querySelector("[data-clean-room]").onclick = () => {
    room.score = 100;
    mode = "ready";
    notice = c.sampleUpdated;
    dialog.close();
    render();
    document.querySelector(`[data-room="${index}"]`)?.focus();
  };
  dialog.showModal();
}
function bind() {
  document.querySelectorAll('a[href^="?view="]').forEach(
    (a) =>
      (a.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setView(new URL(a.href).searchParams.get("view"));
      }),
  );
  document
    .querySelectorAll("[data-view]")
    .forEach((b) => (b.onclick = () => setView(b.dataset.view)));
  document.querySelectorAll("[data-language]").forEach(
    (b) =>
      (b.onclick = () => {
        language = language === "fr" ? "en" : "fr";
        history.replaceState(null, "", href(view));
        render();
        document.querySelector("[data-language]")?.focus();
      }),
  );
  document.querySelectorAll("[data-motion]").forEach(
    (b) =>
      (b.onclick = () => {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        paused = !paused;
        document.body.classList.toggle("paused", paused);
        document.querySelectorAll("[data-motion]").forEach((button) => {
          button.setAttribute("aria-pressed", String(paused));
          button.setAttribute("aria-label", paused ? t().resume : t().pause);
          button.textContent = paused ? t().resume : t().pause;
        });
        document
          .querySelectorAll("[data-motion-status]")
          .forEach(
            (node) => (node.textContent = paused ? t().paused : t().running),
          );
      }),
  );
  document
    .querySelectorAll("[data-room]")
    .forEach((b) => (b.onclick = () => openRoom(Number(b.dataset.room), b)));
  document.querySelector("[data-retry]")?.addEventListener("click", () => {
    mode = "ready";
    render();
  });
  document.querySelectorAll("[data-score]").forEach(
    (b) =>
      (b.onclick = () => {
        const score =
          b.dataset.score === "unknown" ? null : Number(b.dataset.score);
        rooms.forEach((r) => (r.score = score));
        mode = "ready";
        render();
        document.querySelector(".dev-controls").open = true;
        document.querySelector(`[data-score="${b.dataset.score}"]`)?.focus();
      }),
  );
  const range = document.querySelector("#demo-score");
  range?.addEventListener("input", () => {
    const value = Number(range.value);
    document.querySelector("#demo-value").textContent = value;
  });
  range?.addEventListener("change", () => {
    rooms.forEach((r) => (r.score = Number(range.value)));
    mode = "ready";
    render();
    document.querySelector(".dev-controls").open = true;
    document.querySelector("#demo-score")?.focus();
  });
  document.querySelector("#data-mode")?.addEventListener("change", (e) => {
    mode = e.target.value;
    render();
    document.querySelector("#data-mode")?.focus();
  });
  document.querySelector("[data-reset]")?.addEventListener("click", () => {
    rooms = initialRooms();
    mode = "ready";
    notice = "";
    render();
    document.querySelector(".dev-controls").open = true;
    document.querySelector("[data-reset]")?.focus();
  });
  document.querySelector("[data-focus]")?.addEventListener("click", () => {
    const sample = document.querySelector("#focus-sample");
    sample.focus();
    sample.classList.add("forced-focus");
    sample.addEventListener(
      "blur",
      () => sample.classList.remove("forced-focus"),
      { once: true },
    );
  });
  document.querySelectorAll("[data-sample]").forEach(
    (b) =>
      (b.onclick = () => {
        let node = document.querySelector("#sample-button-result");
        if (!node) {
          node = document.createElement("p");
          node.id = "sample-button-result";
          node.className = "live-notice";
          node.setAttribute("role", "status");
          b.closest(".panel").append(node);
        }
        node.textContent = t().saved;
      }),
  );
  document
    .querySelector("[data-settings-info]")
    ?.addEventListener("click", () => {
      notice = t().settingsInfo;
      render();
    });
}
document.querySelector("#room-dialog").addEventListener("close", () => {
  if (dialogOrigin?.isConnected) dialogOrigin.focus();
});
matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
  "change",
  (e) => {
    if (e.matches) {
      paused = true;
      render();
    }
  },
);
render();
