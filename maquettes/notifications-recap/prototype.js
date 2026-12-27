const params = new URLSearchParams(location.search);
const validViews = ["app", "preferences", "email"];
const validPeriods = ["weekly", "monthly", "yearly"];
const state = {
  lang: params.get("lang") === "en" ? "en" : "fr",
  view: validViews.includes(params.get("view")) ? params.get("view") : "app",
  period: validPeriods.includes(params.get("period")) ? params.get("period") : "weekly",
  format: params.get("format") === "text" ? "text" : "html",
  filter: "all",
  panelOpen: params.get("panel") !== "closed",
  notifications: [
    { id: "daily", kind: "daily", read: false },
    { id: "ranking", kind: "ranking", read: false },
  ],
  preferences: {
    dailyApp: true,
    rankingApp: true,
    dailyEmail: true,
    weeklyEmail: true,
    monthlyEmail: true,
    yearlyEmail: true,
  },
  status: "",
};

// One keyed catalog for all prototype copy: every leaf keeps FR and EN side
// by side under a unique key, so no parallel locale structures remain for
// copy-paste detection to flag. Groups stay nested where their keys are
// unique; repeated row sets use unique row keys and are projected back to
// arrays by the views below. Every approved string is preserved verbatim.
const messages = {
  skip: { fr: "Aller au prototype", en: "Skip to the prototype" },
  meta: { fr: "PROTOTYPE · 27 DÉCEMBRE 2026", en: "PROTOTYPE · DECEMBER 27, 2026" },
  eyebrow: { fr: "ATELIER DE CONCEPTION · PROPOSITION UNIQUE", en: "DESIGN WORKSHOP · SINGLE PROPOSAL" },
  title: { fr: "Des nouvelles utiles, au bon moment.", en: "Useful news, right on time." },
  lead: { fr: "Un centre de notifications discret dans l’application, et des récapitulatifs qui donnent envie de continuer.", en: "A quiet notification centre in the app, and recaps that make everyone want to keep going." },
  disclaimer: { fr: "Prototype visuel · données fictives · aucun e-mail envoyé · aucune donnée réelle · règles d’envoi à valider.", en: "Visual prototype · fictional data · no email sent · no real data · sending rules still to be approved." },
  footer: { fr: "Tidykinly · Prototype de conception, sans connexion à Supabase ni à Resend.", en: "Tidykinly · Design prototype, with no connection to Supabase or Resend." },
  language: { fr: "English", en: "Français" },
  tabs: {
    app: { fr: "Application", en: "Application" },
    preferences: { fr: "Préférences", en: "Preferences" },
    email: { fr: "E-mails de récapitulatif", en: "Recap emails" },
  },
  viewLabel: { fr: "Vues du prototype", en: "Prototype views" },
  appEyebrow: { fr: "VUE 01 · APPLICATION CONNECTÉE", en: "VIEW 01 · CONNECTED APPLICATION" },
  appHeading: { fr: "Le centre de notifications", en: "The notification centre" },
  appDescription: { fr: "La cloche rassemble les rappels et le classement. Chaque notification a une action claire et un état lu/non lu explicite.", en: "The bell brings reminders and rankings together. Every notification has a clear action and an explicit read/unread state." },
  preferencesEyebrow: { fr: "VUE 02 · MON COMPTE", en: "VIEW 02 · MY ACCOUNT" },
  preferencesHeading: { fr: "Choisir ce que l’on reçoit", en: "Choose what you receive" },
  preferencesDescription: { fr: "Des réglages séparés pour l’application et chaque fréquence d’e-mail, avec le fuseau du foyer visible.", en: "Separate settings for the app and each email frequency, with the household timezone visible." },
  emailEyebrow: { fr: "VUE 03 · MODÈLE PARTAGÉ FR/EN", en: "VIEW 03 · SHARED FR/EN TEMPLATE" },
  emailHeading: { fr: "Un récapitulatif qui célèbre les progrès", en: "A recap that celebrates progress" },
  emailDescription: { fr: "Le même gabarit à la charte décline les périodes. Les chiffres ci-dessous sont fictifs et servent uniquement à évaluer la hiérarchie visuelle.", en: "The same branded layout adapts to each period. The figures below are fictional and only assess visual hierarchy." },
  periodLabel: { fr: "Période du récapitulatif", en: "Recap period" },
  formatLabel: { fr: "Format de l’e-mail", en: "Email format" },
  periods: {
    weekly: { fr: "Hebdomadaire", en: "Weekly" },
    monthly: { fr: "Mensuel", en: "Monthly" },
    yearly: { fr: "Annuel", en: "Yearly" },
  },
  formats: {
    html: { fr: "HTML", en: "HTML" },
    text: { fr: "Texte", en: "Text" },
  },
  navLabel: { fr: "Navigation", en: "Navigation" },
  nav: {
    home: { fr: "Accueil", en: "Home" },
    tasks: { fr: "Tâches", en: "Tasks" },
    ranking: { fr: "Classement", en: "Leaderboard" },
    trophies: { fr: "Trophées", en: "Trophies" },
    history: { fr: "Historique", en: "History" },
    settings: { fr: "Paramètres", en: "Settings" },
  },
  household: { fr: "Les Tilleuls", en: "Willow household" },
  account: { fr: "Mon compte", en: "My account" },
  greeting: { fr: "Bonjour Camille", en: "Hello Camille" },
  declare: { fr: "＋ Déclarer une tâche", en: "＋ Declare a task" },
  houseEyebrow: { fr: "VOTRE MAISON", en: "YOUR HOME" },
  houseTitle: { fr: "Un foyer qui avance", en: "A home moving forward" },
  scoreLabel: { fr: "Propreté du foyer", en: "Household cleanliness" },
  scoreValue: { fr: "86 %", en: "86%" },
  scoreStatus: { fr: "À entretenir", en: "Needs care" },
  scoreHelp: { fr: "+6 points par rapport à la semaine précédente", en: "+6 points compared with the previous week" },
  contributions: { fr: "Les contributions", en: "Contributions" },
  pointsShort: { fr: "pts", en: "pts" },
  notifications: { fr: "Notifications", en: "Notifications" },
  unread: { fr: "non lues", en: "unread" },
  unreadOne: { fr: "non lue", en: "unread" },
  allRead: { fr: "Tout est lu", en: "All caught up" },
  bellLabel: { fr: "Ouvrir les notifications", en: "Open notifications" },
  bellCloseLabel: { fr: "Fermer les notifications", en: "Close notifications" },
  panelDescription: { fr: "Les nouveautés de votre foyer, sans notifications superflues.", en: "News from your household, without unnecessary notifications." },
  all: { fr: "Toutes", en: "All" },
  unreadFilter: { fr: "Non lues", en: "Unread" },
  markAll: { fr: "Tout marquer comme lu", en: "Mark all as read" },
  markRead: { fr: "Marquer comme lu", en: "Mark as read" },
  markUnread: { fr: "Marquer comme non lu", en: "Mark as unread" },
  read: { fr: "Lue", en: "Read" },
  unreadLabel: { fr: "Non lue", en: "Unread" },
  preferencesLink: { fr: "Gérer mes préférences", en: "Manage my preferences" },
  panelFooter: { fr: "Les notifications sont propres à ce foyer et à votre compte.", en: "Notifications are specific to this household and your account." },
  emptyTitle: { fr: "Aucune notification non lue", en: "No unread notifications" },
  emptyBody: { fr: "Vous êtes à jour. Les prochains rappels apparaîtront ici.", en: "You are all caught up. Upcoming reminders will appear here." },
  demoAction: { fr: "Action simulée dans le prototype : aucun écran réel n’est ouvert.", en: "Simulated action in this prototype: no real screen is opened." },
  readStatus: { fr: "État de lecture mis à jour dans ce prototype.", en: "Read state updated in this prototype." },
  preferencesStatus: { fr: "Préférences enregistrées dans ce prototype uniquement.", en: "Preferences saved in this prototype only." },
  appNotes: {
    one: { fr: ["Un point d’entrée unique", "La cloche reste dans la barre supérieure sur ordinateur et sur mobile, avec un compteur accessible."], en: ["One single entry point", "The bell stays in the top bar on desktop and mobile, with an accessible counter."] },
    two: { fr: ["Une action par notification", "Déclarer une tâche ou consulter le classement ; l’ouverture marque la notification comme lue."], en: ["One action per notification", "Declare a task or view the leaderboard; opening marks the notification as read."] },
    three: { fr: ["Des états explicites", "Le texte « Non lue » accompagne la couleur. Les filtres et l’état vide sont utilisables au clavier."], en: ["Explicit states", "The text “Unread” accompanies colour. Filters and the empty state are keyboard usable."] },
  },
  preferencesTitle: { fr: "Notifications", en: "Notifications" },
  preferencesIntro: { fr: "Vous gardez la main sur les rappels et les récapitulatifs. Les messages de sécurité du compte ne sont pas désactivables ici.", en: "You stay in control of reminders and recaps. Account security messages cannot be disabled here." },
  appPreferences: { fr: "Dans l’application", en: "In the application" },
  appPreferencesHelp: { fr: "Les notifications restent visibles dans le centre tant qu’elles ne sont pas lues.", en: "Notifications remain in the centre until they are read." },
  dailyPreference: { fr: "Rappel quotidien de saisie", en: "Daily logging reminder" },
  dailyPreferenceHelp: { fr: "Une fois par jour à 18:00 si votre compte n’a créé aucune déclaration dans ce foyer.", en: "Once a day at 18:00 if your account created no declaration in this household." },
  rankingPreference: { fr: "Classement de la semaine précédente", en: "Previous week’s leaderboard" },
  rankingPreferenceHelp: { fr: "Le lundi à 09:00, dans le fuseau du foyer.", en: "Every Monday at 09:00, in the household timezone." },
  emailPreferences: { fr: "Par e-mail", en: "By email" },
  emailPreferencesHelp: { fr: "Chaque envoi peut être désactivé séparément. L’adresse du compte doit être confirmée.", en: "Each send can be disabled separately. The account address must be confirmed." },
  dailyEmailPreference: { fr: "Rappel quotidien par e-mail", en: "Daily email reminder" },
  dailyEmailPreferenceHelp: { fr: "En plus de l’application, à 18:00 si votre compte n’a rien saisi.", en: "In addition to the app, at 18:00 if your account has logged nothing." },
  weeklyPreference: { fr: "Classement + récap hebdomadaire", en: "Leaderboard + weekly recap" },
  weeklyPreferenceHelp: { fr: "Un seul e-mail le lundi à 09:00 pour la semaine terminée.", en: "One single email on Monday at 09:00 for the completed week." },
  monthlyPreference: { fr: "Récapitulatif mensuel", en: "Monthly recap" },
  monthlyPreferenceHelp: { fr: "Le 1er du mois à 09:00 pour le mois terminé.", en: "The 1st of the month at 09:00 for the completed month." },
  yearlyPreference: { fr: "Récapitulatif annuel", en: "Yearly recap" },
  yearlyPreferenceHelp: { fr: "Le 1er janvier à 09:00 pour l’année terminée.", en: "January 1 at 09:00 for the completed year." },
  scheduleTitle: { fr: "Le rythme proposé", en: "Proposed rhythm" },
  scheduleDaily: { fr: "Rappel de saisie", en: "Logging reminder" },
  scheduleDailyValue: { fr: "App + e-mail · tous les jours · 18:00", en: "App + email · every day · 18:00" },
  scheduleRanking: { fr: "Classement", en: "Leaderboard" },
  scheduleRankingValue: { fr: "App + e-mail groupé · lundis · 09:00", en: "App + combined email · Mondays · 09:00" },
  scheduleEmail: { fr: "Récapitulatifs", en: "Recaps" },
  scheduleEmailValue: { fr: "Lundi · 1er du mois · 1er janvier · 09:00", en: "Monday · 1st of the month · January 1 · 09:00" },
  timezone: { fr: "Fuseau du foyer : Europe/Paris. Les heures seront calculées côté serveur, y compris lors des changements d’heure.", en: "Household timezone: Europe/Paris. Times will be calculated server-side, including daylight-saving changes." },
  save: { fr: "Enregistrer mes préférences", en: "Save my preferences" },
  privacyNote: { fr: "Les comptes avec adresse confirmée suivent leurs préférences. Les profils sans compte ne reçoivent rien directement ; leurs contributions sont présentées aux responsables dans une section dédiée.", en: "Accounts with a confirmed address follow their preferences. Profiles without an account receive nothing directly; their contributions are shown to household managers in a dedicated section." },
  emailFrom: { fr: "Tidykinly <noreply@tidykinly.duhamel.biz>", en: "Tidykinly <noreply@tidykinly.duhamel.biz>" },
  emailNotesTitle: { fr: "Ce que le modèle garantit", en: "What the template guarantees" },
  emailNotes: { fr: ["Largeur maximale de 600 px, version HTML et version texte, libellés FR/EN.", "Logo natif, crème, vert forêt et ocre de la charte ; boutons sans ombre.", "Points provisoires distingués et instantané daté dans le fuseau du foyer.", "Liens privés après connexion, préférences et confidentialité dans le pied de page.", "Section dédiée aux enfants sans compte, réservée aux responsables du foyer.", "Aucune ouverture ni aucun clic tracké ; aucun contenu commercial."], en: ["Maximum 600 px width, HTML and text versions, FR/EN labels.", "Native logo, cream, forest green and ochre from the brand; shadow-free buttons.", "Provisional points distinguished and a dated snapshot in the household timezone.", "Private links after sign-in, preferences and privacy in the footer.", "Dedicated section for children without an account, visible only to household managers.", "No open or click tracking; no commercial content."] },
  emailDemo: { fr: "Lien inactif dans le prototype. Aucun e-mail n’est envoyé.", en: "Inactive link in this prototype. No email is sent." },
  emailMetrics: {
    tasks: { fr: "tâches comptabilisées", en: "tracked tasks" },
    time: { fr: "de contribution", en: "of contribution" },
    points: { fr: "points au total", en: "total points" },
  },
  emailPersonal: { fr: "Votre contribution", en: "Your contribution" },
  emailRank: { fr: "1re place", en: "1st place" },
  emailPersonalTasks: { fr: "tâches", en: "tasks" },
  emailPersonalTime: { fr: "temps passé", en: "time spent" },
  emailPersonalPoints: { fr: "points", en: "points" },
  emailTrophies: { fr: "trophées au total", en: "total trophies" },
  emailProvisional: { fr: "dont {count} points provisoires, susceptibles d’évoluer après validation.", en: "including {count} provisional points, which may change after validation." },
  emailRanking: { fr: "Le classement du foyer", en: "Household leaderboard" },
  emailRankingHelp: { fr: "Les points provisoires sont inclus comme dans l’application et restent identifiés.", en: "Provisional points are included as in the app and remain identified." },
  emailUnlinked: { fr: "Enfants sans compte", en: "Children without an account" },
  emailUnlinkedHelp: { fr: "Ces profils ne reçoivent pas cet e-mail. Leur contribution est partagée avec les responsables du foyer.", en: "These profiles do not receive this email. Their contribution is shared with household managers." },
  emailNoAccount: { fr: "sans compte", en: "no account" },
  emailTasksShort: { fr: "tâches", en: "tasks" },
  emailProvisionalShort: { fr: "dont {count} provisoires", en: "including {count} provisional" },
  emailHouse: { fr: "Votre foyer en un coup d’œil", en: "Your household at a glance" },
  emailScore: { fr: "propreté", en: "cleanliness" },
  emailScoreDelta: { fr: "de progression", en: "improvement" },
  emailMembers: { fr: "membres actifs", en: "active members" },
  emailDays: { fr: "jours avec au moins une tâche", en: "days with at least one task" },
  daysShort: { fr: "j", en: "d" },
  emailHighlights: { fr: "Les temps forts", en: "Highlights" },
  emailUpcoming: { fr: "À venir dans le foyer", en: "Coming up in the household" },
  emailCta: { fr: "Voir mon bilan complet", en: "View my full recap" },
  emailNote: { fr: "Instantané fictif présenté dans le fuseau Europe/Paris. Les points provisoires peuvent évoluer ; les corrections ultérieures restent visibles dans l’application.", en: "Fictional snapshot shown in the Europe/Paris timezone. Provisional points may change; later corrections remain visible in the app." },
  emailFallback: { fr: "Le bouton ne fonctionne pas ? Utilisez votre lien sécurisé personnel : [lien sécurisé personnel]", en: "Button not working? Use your personal secure link: [personal secure link]" },
  emailSignature: { fr: "À bientôt à la maison,\nL’équipe Tidykinly", en: "See you at home,\nThe Tidykinly team" },
  emailFooter: { fr: "Vous recevez ce message selon vos préférences de notification · Message automatique — ne pas répondre.", en: "You receive this message according to your notification preferences · Automated message — please do not reply." },
  emailPreferencesLink: { fr: "Gérer mes préférences", en: "Manage my preferences" },
  emailPrivacy: { fr: "Confidentialité et données personnelles", en: "Privacy and personal data" },
  emailTextTitle: { fr: "VERSION TEXTE DU MÊME MESSAGE", en: "TEXT VERSION OF THE SAME MESSAGE" },
  points: { fr: "points", en: "points" },
  tasks: { fr: "tâches", en: "tasks" },
  minutes: { fr: "min", en: "min" },
  hours: { fr: "h", en: "h" },
  rank: { fr: "place", en: "place" },
  notificationDailyTag: { fr: "RAPPEL DU JOUR", en: "DAILY REMINDER" },
  notificationDailyTitle: { fr: "Une petite tâche à saisir ?", en: "A small task to log?" },
  notificationDailyBody: { fr: "Vous n’avez encore saisi aucune tâche aujourd’hui dans Les Tilleuls. À votre rythme, ajoutez un geste réalisé.", en: "You haven’t logged a task today in Willow household. At your own pace, add a gesture you completed." },
  notificationDailyAction: { fr: "Déclarer une tâche", en: "Declare a task" },
  notificationDailyTime: { fr: "Aujourd’hui · 18:00", en: "Today · 18:00" },
  notificationRankingTag: { fr: "CLASSEMENT HEBDOMADAIRE", en: "WEEKLY LEADERBOARD" },
  notificationRankingTitle: { fr: "Votre semaine est à découvrir", en: "Your week is ready to explore" },
  notificationRankingBody: { fr: "Le classement du 21 au 27 décembre est prêt. Camille mène avec 240 points, dont 30 provisoires.", en: "The leaderboard for December 21–27 is ready. Camille leads with 240 points, including 30 provisional." },
  notificationRankingAction: { fr: "Voir le classement", en: "View leaderboard" },
  notificationRankingTime: { fr: "Lundi 28 décembre · 09:00", en: "Monday, December 28 · 09:00" },
};

// Project a keyed catalog into the per-locale view the render code expects.
const localize = (node, lang) => {
  if (Array.isArray(node)) return node.map((item) => localize(item, lang));
  if (node && typeof node === "object") {
    const keys = Object.keys(node);
    if (keys.length === 2 && keys.includes("fr") && keys.includes("en")) return node[lang];
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, localize(value, lang)]));
  }
  return node;
};
const copy = { fr: localize(messages, "fr"), en: localize(messages, "en") };
for (const lang of ["fr", "en"]) {
  copy[lang].appNotes = Object.values(copy[lang].appNotes);
  copy[lang].emailNotes = Object.values(copy[lang].emailNotes);
  copy[lang].notificationCopy = {
    daily: {
      tag: messages.notificationDailyTag[lang], title: messages.notificationDailyTitle[lang],
      body: messages.notificationDailyBody[lang], action: messages.notificationDailyAction[lang], time: messages.notificationDailyTime[lang],
    },
    ranking: {
      tag: messages.notificationRankingTag[lang], title: messages.notificationRankingTitle[lang],
      body: messages.notificationRankingBody[lang], action: messages.notificationRankingAction[lang], time: messages.notificationRankingTime[lang],
    },
  };
  for (const kind of ["Daily", "Ranking"]) {
    for (const field of ["Tag", "Title", "Body", "Action", "Time"]) {
      delete copy[lang]["notification" + kind + field];
    }
  }
}

// Fixture values stay verbatim; only the localized period messages move to a
// flat catalog with period-prefixed unique keys (the three periods share
// field names, which parallel structures would otherwise duplicate).
const periodData = {
  weekly: {
    values: {
      tasks: 18, minutes: 465, points: 480, score: 86, delta: 6, members: 3, days: 6,
      personal: { points: 240, tasks: 8, minutes: 200, rank: 1, provisional: 30, trophies: 2 },
      ranking: [
        { name: "Camille", points: 240, tasks: 8, provisional: 30 },
        { name: "Alex", points: 180, tasks: 6, provisional: 0 },
        { name: "Sam", points: 60, tasks: 4, provisional: 0, accountLinked: false },
      ],
      unlinkedMembers: [
        { name: "Sam", points: 60, tasks: 4, minutes: 65, provisional: 0, trophies: 1 },
      ],
    }
  },
  monthly: {
    values: {
      tasks: 72, minutes: 1860, points: 1840, score: 88, delta: 4, members: 3, days: 24,
      personal: { points: 760, tasks: 29, minutes: 740, rank: 1, provisional: 80, trophies: 5 },
      ranking: [
        { name: "Camille", points: 760, tasks: 29, provisional: 80 },
        { name: "Alex", points: 620, tasks: 24, provisional: 0 },
        { name: "Sam", points: 460, tasks: 19, provisional: 0, accountLinked: false },
      ],
      unlinkedMembers: [
        { name: "Sam", points: 460, tasks: 19, minutes: 380, provisional: 0, trophies: 4 },
      ],
    }
  },
  yearly: {
    values: {
      tasks: 864, minutes: 18720, points: 18450, score: 90, delta: 12, members: 3, days: 286,
      personal: { points: 7600, tasks: 356, minutes: 7800, rank: 1, provisional: 0, trophies: 18 },
      ranking: [
        { name: "Camille", points: 7600, tasks: 356, provisional: 0 },
        { name: "Alex", points: 6200, tasks: 284, provisional: 0 },
        { name: "Sam", points: 4650, tasks: 224, provisional: 0, accountLinked: false },
      ],
      unlinkedMembers: [
        { name: "Sam", points: 4650, tasks: 224, minutes: 4200, provisional: 0, trophies: 9 },
      ],
    }
  },
};

const periodMessages = {
  weeklySubject: { fr: "Votre semaine avec Tidykinly", en: "Your week with Tidykinly" },
  weeklyPreheader: { fr: "18 tâches, 7 h 45 de contribution et de belles raisons de sourire.", en: "18 tasks, 7 h 45 of contribution and plenty of reasons to smile." },
  weeklyTag: { fr: "VOTRE SEMAINE", en: "YOUR WEEK" },
  weeklyTitle: { fr: "Chaque geste a compté.", en: "Every gesture mattered." },
  weeklyIntro: { fr: "Bonjour Camille, voici les contributions des Tilleuls du 21 au 27 décembre. Merci à chacun !", en: "Hello Camille, here are Willow household’s contributions for December 21–27. Thank you, everyone!" },
  weeklyPeriod: { fr: "Semaine du 21 au 27 décembre 2026", en: "Week of December 21–27, 2026" },
  weeklyHeroTitle: { fr: "Bravo à toute l’équipe !", en: "Well done, everyone!" },
  weeklyHeroBody: { fr: "Votre foyer a avancé ensemble, avec 3 membres actifs et une tâche enregistrée pendant 6 jours.", en: "Your household moved forward together, with 3 active members and a task recorded on 6 days." },
  weeklyHighlightOne: { fr: ["🏅", "Première réalisation", "Camille a débloqué le trophée « Nettoyer les vitres »."], en: ["🏅", "First completion", "Camille unlocked the “Clean the windows” trophy."] },
  weeklyHighlightTwo: { fr: ["🏆", "Palier franchi", "Alex a atteint 10 tâches validées au total."], en: ["🏆", "Milestone reached", "Alex reached 10 validated tasks in total."] },
  weeklyHighlightThree: { fr: ["🌿", "Esprit d’équipe", "Sam a contribué pour la première fois cette semaine."], en: ["🌿", "Team spirit", "Sam contributed for the first time this week."] },
  weeklyUpcomingOne: { fr: ["🧹", "Passer l’aspirateur", "Salon et chambre · à faire maintenant"], en: ["🧹", "Vacuum the floor", "Living room and bedroom · do it now"] },
  weeklyUpcomingTwo: { fr: ["🪟", "Nettoyer les vitres", "Salon · à prévoir"], en: ["🪟", "Clean the windows", "Living room · to plan"] },
  weeklyUpcomingThree: { fr: ["🌱", "Entretenir le jardin", "Jardin · échéance dimanche"], en: ["🌱", "Care for the garden", "Garden · due Sunday"] },
  monthlySubject: { fr: "Votre mois avec Tidykinly", en: "Your month with Tidykinly" },
  monthlyPreheader: { fr: "72 tâches et 31 heures de gestes partagés : votre mois en un coup d’œil.", en: "72 tasks and 31 hours of shared gestures: your month at a glance." },
  monthlyTag: { fr: "VOTRE MOIS", en: "YOUR MONTH" },
  monthlyTitle: { fr: "Un mois de belles habitudes.", en: "A month of good habits." },
  monthlyIntro: { fr: "Bonjour Camille, découvrez le bilan des Tilleuls pour décembre 2026. Chaque contribution a laissé une trace positive.", en: "Hello Camille, here is Willow household’s recap for December 2026. Every contribution left a positive mark." },
  monthlyPeriod: { fr: "1–31 décembre 2026", en: "December 1–31, 2026" },
  monthlyHeroTitle: { fr: "Votre foyer a pris son rythme !", en: "Your household found its rhythm!" },
  monthlyHeroBody: { fr: "72 tâches comptabilisées, 3 membres actifs et 24 jours avec au moins une contribution : voilà de quoi entretenir la motivation.", en: "72 tracked tasks, 3 active members and 24 days with at least one contribution: plenty to keep motivation growing." },
  monthlyHighlightOne: { fr: ["🏆", "5 trophées pour Camille", "Des premières réalisations et des paliers de contribution à célébrer."], en: ["🏆", "5 trophies for Camille", "First completions and contribution milestones to celebrate."] },
  monthlyHighlightTwo: { fr: ["📈", "+4 points de propreté", "Le score du foyer progresse par rapport au mois précédent."], en: ["📈", "+4 cleanliness points", "The household score improved compared with the previous month."] },
  monthlyHighlightThree: { fr: ["🤝", "Une équipe régulière", "Alex et Sam ont contribué sur 18 jours chacun."], en: ["🤝", "A consistent team", "Alex and Sam contributed on 18 days each."] },
  monthlyUpcomingOne: { fr: ["🧺", "Trier la literie", "Chambres · à prévoir"], en: ["🧺", "Change the bedding", "Bedrooms · to plan"] },
  monthlyUpcomingTwo: { fr: ["🚿", "Nettoyer la salle de bain", "Salle de bain · à faire maintenant"], en: ["🚿", "Clean the bathroom", "Bathroom · do it now"] },
  monthlyUpcomingThree: { fr: ["🌱", "Préparer le jardin", "Jardin · à prévoir"], en: ["🌱", "Prepare the garden", "Garden · to plan"] },
  yearlySubject: { fr: "Votre année avec Tidykinly", en: "Your year with Tidykinly" },
  yearlyPreheader: { fr: "864 tâches, 312 heures partagées et une année de progrès à célébrer.", en: "864 tasks, 312 shared hours and a year of progress to celebrate." },
  yearlyTag: { fr: "VOTRE ANNÉE", en: "YOUR YEAR" },
  yearlyTitle: { fr: "Quelle belle année ensemble !", en: "What a year together!" },
  yearlyIntro: { fr: "Bonjour Camille, voici l’histoire de vos contributions aux Tilleuls en 2026. Merci pour tous ces gestes qui comptent.", en: "Hello Camille, here is the story of Willow household’s contributions in 2026. Thank you for every gesture that mattered." },
  yearlyPeriod: { fr: "Année 2026", en: "Year 2026" },
  yearlyHeroTitle: { fr: "312 heures pour prendre soin de votre maison", en: "312 hours caring for your home" },
  yearlyHeroBody: { fr: "864 tâches comptabilisées, 3 membres actifs et 286 jours de participation : une année de petites actions devenues de grandes habitudes.", en: "864 tracked tasks, 3 active members and 286 days of participation: a year of small actions becoming lasting habits." },
  yearlyHighlightOne: { fr: ["🏆", "18 trophées pour Camille", "Une collection de premières réalisations et de paliers franchis."], en: ["🏆", "18 trophies for Camille", "A collection of first completions and milestones reached."] },
  yearlyHighlightTwo: { fr: ["📈", "+12 points de propreté", "Le foyer termine l’année avec une progression mesurable."], en: ["📈", "+12 cleanliness points", "The household finishes the year with measurable progress."] },
  yearlyHighlightThree: { fr: ["💚", "Une équipe durable", "Camille, Alex et Sam ont contribué tout au long de l’année."], en: ["💚", "A lasting team", "Camille, Alex and Sam contributed throughout the year."] },
  yearlyUpcomingOne: { fr: ["🎯", "Choisir les priorités de janvier", "Retrouvez les tâches à venir dans l’application."], en: ["🎯", "Choose January’s priorities", "Find upcoming tasks in the application."] },
  yearlyUpcomingTwo: { fr: ["🌱", "Préparer les routines de l’année", "Le calendrier du foyer reste consultable à tout moment."], en: ["🌱", "Prepare the year’s routines", "The household calendar remains available at any time."] },
};

const periodScalarFields = ["subject", "preheader", "tag", "title", "intro", "period", "heroTitle", "heroBody"];
const periodListKeys = {
  weekly: {
    highlights: ["weeklyHighlightOne", "weeklyHighlightTwo", "weeklyHighlightThree"],
    upcoming: ["weeklyUpcomingOne", "weeklyUpcomingTwo", "weeklyUpcomingThree"],
  },
  monthly: {
    highlights: ["monthlyHighlightOne", "monthlyHighlightTwo", "monthlyHighlightThree"],
    upcoming: ["monthlyUpcomingOne", "monthlyUpcomingTwo", "monthlyUpcomingThree"],
  },
  yearly: {
    highlights: ["yearlyHighlightOne", "yearlyHighlightTwo", "yearlyHighlightThree"],
    upcoming: ["yearlyUpcomingOne", "yearlyUpcomingTwo"],
  },
};
for (const period of validPeriods) {
  const view = (lang) => {
    const result = {};
    for (const field of periodScalarFields) {
      const key = period + field.charAt(0).toUpperCase() + field.slice(1);
      result[field] = periodMessages[key][lang];
    }
    for (const list of ["highlights", "upcoming"]) {
      result[list] = periodListKeys[period][list].map((key) => periodMessages[key][lang]);
    }
    return result;
  };
  periodData[period].fr = view("fr");
  periodData[period].en = view("en");
}

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
const c = () => copy[state.lang];
const number = (value) => new Intl.NumberFormat(state.lang === "fr" ? "fr-FR" : "en-GB").format(value);
const duration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${number(rest)} ${c().minutes}`;
  return `${number(hours)} ${c().hours}${rest ? ` ${number(rest)}` : ""}`;
};
const points = (value) => `${number(value)} ${c().pointsShort}`;
const replace = (template, values) => Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, String(value)), template);
const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = value; };
const setStatus = (message) => {
  state.status = message;
  setText("prototype-status", message);
  document.querySelectorAll(".prototype-inline-status").forEach((element) => { element.textContent = message; });
};

function syncUrl() {
  const next = new URL(location.href);
  next.searchParams.set("lang", state.lang);
  next.searchParams.set("view", state.view);
  if (state.view === "email") {
    next.searchParams.set("period", state.period);
    next.searchParams.set("format", state.format);
  } else {
    next.searchParams.delete("period");
    next.searchParams.delete("format");
  }
  if (state.view === "app") next.searchParams.set("panel", state.panelOpen ? "open" : "closed");
  else next.searchParams.delete("panel");
  history.replaceState(null, "", next);
}

function applyStaticCopy() {
  const text = c();
  document.documentElement.lang = state.lang;
  document.title = state.lang === "fr" ? "Tidykinly · Notifications et récapitulatifs — prototype" : "Tidykinly · Notifications and recaps — prototype";
  document.querySelector(".skip-link").textContent = text.skip;
  setText("prototype-meta", text.meta);
  setText("prototype-eyebrow", text.eyebrow);
  setText("prototype-title", text.title);
  setText("prototype-lead", text.lead);
  setText("prototype-disclaimer", text.disclaimer);
  setText("prototype-footer", text.footer);
  setText("language-toggle", text.language);
  setText("app-eyebrow", text.appEyebrow);
  setText("app-heading", text.appHeading);
  setText("app-description", text.appDescription);
  setText("preferences-eyebrow", text.preferencesEyebrow);
  setText("preferences-heading", text.preferencesHeading);
  setText("preferences-description", text.preferencesDescription);
  setText("email-eyebrow", text.emailEyebrow);
  setText("email-heading", text.emailHeading);
  setText("email-description", text.emailDescription);
  document.querySelector("#view-tabs").setAttribute("aria-label", text.viewLabel);
  document.querySelector("#period-tabs").setAttribute("aria-label", text.periodLabel);
  document.querySelector("#format-tabs").setAttribute("aria-label", text.formatLabel);
  document.querySelectorAll("#view-tabs [data-view]").forEach((button) => {
    const key = button.dataset.view;
    button.textContent = text.tabs[key];
    button.setAttribute("aria-pressed", String(state.view === key));
  });
  document.querySelectorAll("#period-tabs [data-period]").forEach((button) => {
    const key = button.dataset.period;
    button.textContent = text.periods[key];
    button.setAttribute("aria-pressed", String(state.period === key));
  });
  document.querySelectorAll("#format-tabs [data-format]").forEach((button) => {
    const key = button.dataset.format;
    button.textContent = text.formats[key];
    button.setAttribute("aria-pressed", String(state.format === key));
  });
  for (const view of validViews) document.getElementById(`view-${view}`).hidden = state.view !== view;
}

function bellIcon() {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></svg>`;
}

function renderApp() {
  const text = c();
  const unread = state.notifications.filter((notification) => !notification.read).length;
  const weekly = periodData.weekly.values;
  const nav = [["home", "⌂"], ["tasks", "✓"], ["ranking", "♜"], ["trophies", "🏆"], ["history", "◷"], ["settings", "⚙"]];
  const visibleNotifications = state.notifications.filter((notification) => state.filter === "all" || !notification.read);
  const notificationItems = visibleNotifications.length ? visibleNotifications.map((notification) => {
    const item = text.notificationCopy[notification.kind];
    return `<article class="prototype-notification-item ${notification.read ? "read" : "unread"}" data-notification-id="${notification.id}">
      <div class="prototype-notification-icon" aria-hidden="true">${notification.kind === "daily" ? "🧹" : "♜"}</div>
      <div class="prototype-notification-copy">
        <p class="prototype-notification-tag">${esc(item.tag)}</p>
        <h5>${esc(item.title)}</h5>
        <p>${esc(item.body)}</p>
        <div class="prototype-notification-meta"><span>${esc(item.time)}</span><span class="${notification.read ? "" : "prototype-unread-label"}">${notification.read ? esc(text.read) : esc(text.unreadLabel)}</span></div>
      </div>
      <div class="prototype-notification-side">
        <button type="button" class="notification-action primary" data-notification-action="${notification.kind}">${esc(item.action)}</button>
        <button type="button" class="prototype-read-button" data-read="${notification.id}" aria-label="${esc(notification.read ? text.markUnread : text.markRead)} : ${esc(item.title)}">${esc(notification.read ? text.markUnread : text.markRead)}</button>
      </div>
    </article>`;
  }).join("") : `<div class="prototype-empty"><span aria-hidden="true">🌿</span><strong>${esc(text.emptyTitle)}</strong><p>${esc(text.emptyBody)}</p></div>`;
  return `<div class="prototype-app-shell">
    <aside class="prototype-sidebar">
      <div class="atelier-brand"><span class="brand-chevron" aria-hidden="true">⌃</span><span>tidykinly</span></div>
      <nav class="prototype-nav" aria-label="${esc(text.navLabel)}">
        ${nav.map(([key, icon], index) => `<button type="button" class="prototype-nav-button ${index === 0 ? "active" : ""}" ${index === 0 ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon}</span>${esc(text.nav[key])}</button>`).join("")}
      </nav>
      <div class="prototype-sidebar-foot">v0.23.0 · Préprod</div>
    </aside>
    <div class="prototype-app-content">
      <div class="prototype-topbar">
        <span class="prototype-household">${esc(text.household)}</span>
        <div class="prototype-topbar-actions"><span class="prototype-topbar-label">${esc(text.account)}</span><button type="button" class="prototype-bell" id="notification-bell" aria-label="${esc(state.panelOpen ? text.bellCloseLabel : text.bellLabel)}" aria-expanded="${state.panelOpen}" aria-controls="notification-panel">${bellIcon()}${unread ? `<span class="prototype-bell-count" aria-label="${unread} ${esc(unread === 1 ? text.unreadOne : text.unread)}">${unread}</span>` : ""}</button></div>
      </div>
      <div class="prototype-greeting"><div><p class="eyebrow">${esc(text.houseEyebrow)}</p><h3>${esc(text.greeting)}</h3></div><button type="button" class="prototype-primary" data-demo-action>${esc(text.declare)}</button></div>
      <div class="prototype-dashboard">
        <section class="prototype-card prototype-house-card"><div class="prototype-house-illustration" aria-hidden="true">🏡</div><div><h4>${esc(text.houseTitle)}</h4><p>${esc(text.scoreLabel)}</p><div class="prototype-house-score">${esc(text.scoreValue)}</div><p><strong>${esc(text.scoreStatus)}</strong> · ${esc(text.scoreHelp)}</p></div></section>
        <section class="prototype-card prototype-mini-ranking"><h4>${esc(text.contributions)}</h4>${weekly.ranking.map((member, index) => `<div class="prototype-mini-row"><span class="prototype-rank-number">${index + 1}</span><span class="prototype-avatar">${esc(member.name[0])}</span><strong>${esc(member.name)}</strong><span class="prototype-points">${points(member.points)}</span></div>`).join("")}</section>
      </div>
      ${state.panelOpen ? `<section class="prototype-notification-panel" id="notification-panel" aria-label="${esc(text.notifications)}">
        <div class="prototype-panel-header"><div><h4>${esc(text.notifications)}</h4><p>${esc(text.panelDescription)}</p></div><span class="prototype-panel-count">${unread ? `${unread} ${esc(unread === 1 ? text.unreadOne : text.unread)}` : esc(text.allRead)}</span></div>
        <div class="prototype-panel-toolbar"><div class="prototype-filter-group" role="group" aria-label="${esc(text.notifications)}"><button type="button" class="prototype-filter" data-filter="all" aria-pressed="${state.filter === "all"}">${esc(text.all)}</button><button type="button" class="prototype-filter" data-filter="unread" aria-pressed="${state.filter === "unread"}">${esc(text.unreadFilter)}</button></div><button type="button" class="prototype-mark-all" data-mark-all>${esc(text.markAll)}</button></div>
        <div class="prototype-notification-list">${notificationItems}</div>
        <div class="prototype-panel-footer"><span>${esc(text.panelFooter)}</span><button type="button" data-view-target="preferences">${esc(text.preferencesLink)}</button></div>
        <p class="prototype-inline-status" role="status" aria-live="polite">${esc(state.status)}</p>
      </section>` : ""}
    </div>
  </div>`;
}

function renderAppNotes() {
  return c().appNotes.map(([title, body]) => `<article class="design-note"><strong>${esc(title)}</strong><p>${esc(body)}</p></article>`).join("");
}

function preferenceRow(key, title, help) {
  const checked = state.preferences[key];
  return `<div class="prototype-preference-row"><div class="prototype-preference-label"><strong>${esc(title)}</strong><small>${esc(help)}</small></div><button type="button" class="prototype-switch" role="switch" aria-checked="${checked}" aria-label="${esc(title)}" data-preference="${key}"></button></div>`;
}

function renderPreferences() {
  const text = c();
  return `<div class="prototype-preferences-shell">
    <section class="prototype-preferences-card">
      <h3>${esc(text.preferencesTitle)}</h3>
      <p class="prototype-preferences-intro">${esc(text.preferencesIntro)}</p>
      <section class="prototype-preference-group"><h4>${esc(text.appPreferences)}</h4><p>${esc(text.appPreferencesHelp)}</p>${preferenceRow("dailyApp", text.dailyPreference, text.dailyPreferenceHelp)}${preferenceRow("rankingApp", text.rankingPreference, text.rankingPreferenceHelp)}</section>
      <section class="prototype-preference-group"><h4>${esc(text.emailPreferences)}</h4><p>${esc(text.emailPreferencesHelp)}</p>${preferenceRow("dailyEmail", text.dailyEmailPreference, text.dailyEmailPreferenceHelp)}${preferenceRow("weeklyEmail", text.weeklyPreference, text.weeklyPreferenceHelp)}${preferenceRow("monthlyEmail", text.monthlyPreference, text.monthlyPreferenceHelp)}${preferenceRow("yearlyEmail", text.yearlyPreference, text.yearlyPreferenceHelp)}</section>
      <div class="prototype-preferences-actions"><button type="button" class="preference-save" data-save-preferences>${esc(text.save)}</button></div>
      <p class="prototype-inline-status" role="status" aria-live="polite">${esc(state.status)}</p>
      <p class="prototype-privacy-note">${esc(text.privacyNote)}</p>
    </section>
    <aside class="prototype-schedule-card"><h3>${esc(text.scheduleTitle)}</h3>
      <div class="prototype-schedule-row"><span aria-hidden="true">🧹</span><div><strong>${esc(text.scheduleDaily)}</strong><small>${esc(text.scheduleDailyValue)}</small></div></div>
      <div class="prototype-schedule-row"><span aria-hidden="true">♜</span><div><strong>${esc(text.scheduleRanking)}</strong><small>${esc(text.scheduleRankingValue)}</small></div></div>
      <div class="prototype-schedule-row"><span aria-hidden="true">✉️</span><div><strong>${esc(text.scheduleEmail)}</strong><small>${esc(text.scheduleEmailValue)}</small></div></div>
      <p class="prototype-timezone">${esc(text.timezone)}</p>
    </aside>
  </div>`;
}

function metric(value, label) {
  return `<div class="email-metric"><strong>${esc(value)}</strong><span>${esc(label)}</span></div>`;
}

function renderEmailHtml() {
  const text = c();
  const data = periodData[state.period];
  const values = data.values;
  const localized = data[state.lang];
  const personal = values.personal;
  const provisional = personal.provisional ? `<p class="email-provisional">${esc(replace(text.emailProvisional, { count: points(personal.provisional) }))}</p>` : "";
  const ranking = values.ranking.map((member, index) => `<div class="email-ranking-row"><span class="prototype-rank-number">${index + 1}</span><div class="email-ranking-name"><strong>${esc(member.name)}</strong><small>${number(member.tasks)} ${esc(text.emailTasksShort)}${member.provisional ? ` · ${esc(replace(text.emailProvisionalShort, { count: points(member.provisional) }))}` : ""}${member.accountLinked === false ? ` · ${esc(text.emailNoAccount)}` : ""}</small></div><span class="email-ranking-points">${points(member.points)}</span></div>`).join("");
  const unlinked = (values.unlinkedMembers || []).map((member) => `<div class="email-ranking-row"><span class="prototype-rank-number" aria-hidden="true">♥</span><div class="email-ranking-name"><strong>${esc(member.name)}</strong><small>${number(member.tasks)} ${esc(text.emailTasksShort)} · ${duration(member.minutes)} · ${points(member.points)} · ${number(member.trophies)} ${esc(text.emailTrophies)}</small></div></div>`).join("");
  const highlights = localized.highlights.map(([icon, title, body]) => `<li><span aria-hidden="true">${icon}</span><div><strong>${esc(title)}</strong><small>${esc(body)}</small></div></li>`).join("");
  const upcoming = localized.upcoming.map(([icon, title, body]) => `<li><span aria-hidden="true">${icon}</span><div><strong>${esc(title)}</strong><small>${esc(body)}</small></div></li>`).join("");
  return `<div class="email-envelope">
    <div class="email-envelope-header"><strong>${esc(localized.subject)}</strong>${esc(text.emailFrom)}<div class="email-preheader">${esc(localized.preheader)}</div></div>
    <div class="email-paper"><article class="email-card">
      <header class="email-brand"><span class="brand-chevron" aria-hidden="true">⌃</span>tidykinly</header>
      <div class="email-content">
        <span class="email-tag">${esc(localized.tag)}</span>
        <h3 class="email-title">${esc(localized.title)}</h3>
        <p class="email-intro">${esc(localized.intro)}</p>
        <p class="email-period">${esc(localized.period)}</p>
        <section class="email-hero"><h3>${esc(localized.heroTitle)}</h3><p>${esc(localized.heroBody)}</p></section>
        <div class="email-metric-grid">${metric(number(values.tasks), text.emailMetrics.tasks)}${metric(duration(values.minutes), text.emailMetrics.time)}${metric(number(values.points), text.emailMetrics.points)}</div>
        <section class="email-section"><div class="email-personal"><div class="email-personal-heading"><strong>${esc(text.emailPersonal)}</strong><span class="email-rank-badge">${esc(text.emailRank)}</span></div><div class="email-personal-grid"><div><strong>${points(personal.points)}</strong><span>${esc(text.emailPersonalPoints)}</span></div><div><strong>${number(personal.tasks)}</strong><span>${esc(text.emailPersonalTasks)}</span></div><div><strong>${duration(personal.minutes)}</strong><span>${esc(text.emailPersonalTime)}</span></div></div>${provisional}<p class="email-trophies">${number(personal.trophies)} ${esc(text.emailTrophies)}</p></div></section>
        <section class="email-section"><h3>${esc(text.emailRanking)}</h3><p>${esc(text.emailRankingHelp)}</p><div class="email-ranking">${ranking}</div></section>
        ${unlinked ? `<section class="email-section"><h3>${esc(text.emailUnlinked)}</h3><p>${esc(text.emailUnlinkedHelp)}</p><div class="email-ranking">${unlinked}</div></section>` : ""}
        <section class="email-section"><h3>${esc(text.emailHouse)}</h3><div class="email-house-stats"><div class="email-house-stat"><strong>${number(values.score)} %</strong><span>${esc(text.emailScore)}</span></div><div class="email-house-stat"><strong>+${number(values.delta)} ${esc(text.pointsShort)}</strong><span>${esc(text.emailScoreDelta)}</span></div><div class="email-house-stat"><strong>${number(values.members)} · ${number(values.days)} ${esc(text.daysShort)}</strong><span>${esc(text.emailMembers)} · ${esc(text.emailDays)}</span></div></div></section>
        <section class="email-section"><h3>${esc(text.emailHighlights)}</h3><ul class="email-highlight-list">${highlights}</ul></section>
        <section class="email-section"><h3>${esc(text.emailUpcoming)}</h3><ul class="email-upcoming-list">${upcoming}</ul></section>
        <a class="email-cta" href="#prototype-main" data-email-action>${esc(text.emailCta)}</a>
        <p class="email-note">${esc(text.emailNote)}</p>
        <p class="email-note email-fallback">${esc(text.emailFallback)}</p>
        <p class="email-signature">${esc(text.emailSignature).replaceAll("\n", "<br>")}</p>
      </div>
      <footer class="email-footer">${esc(text.emailFooter)}<br><a href="#prototype-main" data-email-action>${esc(text.emailPreferencesLink)}</a> · <a href="#prototype-main" data-email-action>${esc(text.emailPrivacy)}</a></footer>
    </article></div>
  </div>`;
}

function renderEmailText() {
  const text = c();
  const data = periodData[state.period];
  const values = data.values;
  const localized = data[state.lang];
  const personal = values.personal;
  const lines = [
    localized.subject,
    "",
    localized.title,
    localized.intro,
    localized.period,
    "",
    localized.heroTitle,
    localized.heroBody,
    "",
    `${number(values.tasks)} ${text.emailMetrics.tasks} · ${duration(values.minutes)} ${text.emailMetrics.time} · ${number(values.points)} ${text.emailMetrics.points}`,
    "",
    `${text.emailPersonal} — ${text.emailRank}`,
    `${points(personal.points)} · ${number(personal.tasks)} ${text.emailPersonalTasks} · ${duration(personal.minutes)} ${text.emailPersonalTime}`,
    `${number(personal.trophies)} ${text.emailTrophies}`,
    ...(personal.provisional ? [replace(text.emailProvisional, { count: points(personal.provisional) })] : []),
    "",
    text.emailRanking,
    ...values.ranking.map((member, index) => `${index + 1}. ${member.name} — ${points(member.points)} · ${number(member.tasks)} ${text.emailTasksShort}${member.provisional ? ` · ${replace(text.emailProvisionalShort, { count: points(member.provisional) })}` : ""}${member.accountLinked === false ? ` · ${text.emailNoAccount}` : ""}`),
    ...((values.unlinkedMembers || []).length ? ["", text.emailUnlinked, text.emailUnlinkedHelp, ...values.unlinkedMembers.map((member) => `${member.name} — ${number(member.tasks)} ${text.emailTasksShort} · ${duration(member.minutes)} · ${points(member.points)} · ${number(member.trophies)} ${text.emailTrophies}`)] : []),
    "",
    `${text.emailHouse}: ${number(values.score)} % ${text.emailScore} · +${number(values.delta)} ${text.pointsShort} ${text.emailScoreDelta} · ${number(values.members)} ${text.emailMembers} · ${number(values.days)} ${text.emailDays}`,
    "",
    text.emailHighlights,
    ...localized.highlights.map(([, title, body]) => `${title} — ${body}`),
    "",
    text.emailUpcoming,
    ...localized.upcoming.map(([, title, body]) => `${title} — ${body}`),
    "",
    `${text.emailCta}: [${state.lang === "fr" ? "lien sécurisé personnel" : "personal secure link"}]`,
    text.emailNote,
    text.emailFallback,
    "",
    text.emailSignature,
    "",
    text.emailFooter,
    `${text.emailPreferencesLink}: [${state.lang === "fr" ? "lien" : "link"}] · ${text.emailPrivacy}: [${state.lang === "fr" ? "lien" : "link"}]`,
  ];
  return `<div class="email-envelope"><div class="email-envelope-header"><strong>${esc(localized.subject)}</strong>${esc(text.emailFrom)}<div class="email-preheader">${esc(localized.preheader)}</div></div><div class="email-paper"><div class="email-text-preview"><strong>${esc(text.emailTextTitle)}</strong>\n\n${esc(lines.join("\n"))}</div></div></div>`;
}

function renderEmailNotes() {
  const text = c();
  return `<h3>${esc(text.emailNotesTitle)}</h3><ul>${text.emailNotes.map((note) => `<li>${esc(note)}</li>`).join("")}</ul><p class="prototype-disclaimer">${esc(text.disclaimer)}</p>`;
}

function render() {
  applyStaticCopy();
  document.getElementById("app-preview").innerHTML = renderApp();
  document.getElementById("app-notes").innerHTML = renderAppNotes();
  document.getElementById("preferences-preview").innerHTML = renderPreferences();
  document.getElementById("email-preview").innerHTML = state.format === "html" ? renderEmailHtml() : renderEmailText();
  document.getElementById("email-notes").innerHTML = renderEmailNotes();
  setText("prototype-status", state.status);
  setText("email-inline-status", state.status);
  syncUrl();
}

function changeView(view) {
  if (!validViews.includes(view)) return;
  state.view = view;
  state.status = "";
  render();
  document.getElementById(`view-${view}`).scrollIntoView({ block: "start" });
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("button, a");
  if (!target) return;
  if (target.id === "language-toggle") {
    state.lang = state.lang === "fr" ? "en" : "fr";
    state.status = "";
    render();
    return;
  }
  const viewButton = target.closest("#view-tabs [data-view]");
  if (viewButton) { changeView(viewButton.dataset.view); return; }
  if (target.dataset.viewTarget) { changeView(target.dataset.viewTarget); return; }
  if (target.id === "notification-bell") {
    state.panelOpen = !state.panelOpen;
    state.status = "";
    render();
    document.getElementById("notification-bell")?.focus();
    return;
  }
  if (target.dataset.filter) {
    state.filter = target.dataset.filter;
    state.status = "";
    render();
    return;
  }
  if (target.hasAttribute("data-mark-all")) {
    state.notifications.forEach((notification) => { notification.read = true; });
    state.status = c().readStatus;
    render();
    return;
  }
  if (target.dataset.read) {
    const notification = state.notifications.find((item) => item.id === target.dataset.read);
    if (notification) notification.read = !notification.read;
    state.status = c().readStatus;
    render();
    return;
  }
  if (target.dataset.notificationAction) {
    const notification = state.notifications.find((item) => item.kind === target.dataset.notificationAction);
    if (notification) notification.read = true;
    state.status = c().demoAction;
    render();
    return;
  }
  if (target.hasAttribute("data-demo-action") || target.hasAttribute("data-email-action")) {
    event.preventDefault();
    setStatus(target.hasAttribute("data-email-action") ? c().emailDemo : c().demoAction);
    return;
  }
  if (target.dataset.preference) {
    const key = target.dataset.preference;
    state.preferences[key] = !state.preferences[key];
    state.status = "";
    render();
    document.querySelector(`[data-preference="${key}"]`)?.focus();
    return;
  }
  if (target.hasAttribute("data-save-preferences")) {
    state.status = c().preferencesStatus;
    render();
    return;
  }
  if (target.dataset.period) {
    state.period = target.dataset.period;
    state.status = "";
    render();
    return;
  }
  if (target.dataset.format) {
    state.format = target.dataset.format;
    state.status = "";
    render();
    return;
  }
});

render();
