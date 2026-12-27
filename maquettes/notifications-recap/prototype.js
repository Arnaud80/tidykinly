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

const copy = {
  fr: {
    skip: "Aller au prototype",
    meta: "PROTOTYPE · 27 DÉCEMBRE 2026",
    eyebrow: "ATELIER DE CONCEPTION · PROPOSITION UNIQUE",
    title: "Des nouvelles utiles, au bon moment.",
    lead: "Un centre de notifications discret dans l’application, et des récapitulatifs qui donnent envie de continuer.",
    disclaimer: "Prototype visuel · données fictives · aucun e-mail envoyé · aucune donnée réelle · règles d’envoi à valider.",
    footer: "Tidykinly · Prototype de conception, sans connexion à Supabase ni à Resend.",
    language: "English",
    tabs: { app: "Application", preferences: "Préférences", email: "E-mails de récapitulatif" },
    viewLabel: "Vues du prototype",
    appEyebrow: "VUE 01 · APPLICATION CONNECTÉE",
    appHeading: "Le centre de notifications",
    appDescription: "La cloche rassemble les rappels et le classement. Chaque notification a une action claire et un état lu/non lu explicite.",
    preferencesEyebrow: "VUE 02 · MON COMPTE",
    preferencesHeading: "Choisir ce que l’on reçoit",
    preferencesDescription: "Des réglages séparés pour l’application et chaque fréquence d’e-mail, avec le fuseau du foyer visible.",
    emailEyebrow: "VUE 03 · MODÈLE PARTAGÉ FR/EN",
    emailHeading: "Un récapitulatif qui célèbre les progrès",
    emailDescription: "Le même gabarit à la charte décline les périodes. Les chiffres ci-dessous sont fictifs et servent uniquement à évaluer la hiérarchie visuelle.",
    periodLabel: "Période du récapitulatif",
    formatLabel: "Format de l’e-mail",
    periods: { weekly: "Hebdomadaire", monthly: "Mensuel", yearly: "Annuel" },
    formats: { html: "HTML", text: "Texte" },
    navLabel: "Navigation",
    nav: { home: "Accueil", tasks: "Tâches", ranking: "Classement", trophies: "Trophées", history: "Historique", settings: "Paramètres" },
    household: "Les Tilleuls",
    account: "Mon compte",
    greeting: "Bonjour Camille",
    declare: "＋ Déclarer une tâche",
    houseEyebrow: "VOTRE MAISON",
    houseTitle: "Un foyer qui avance",
    scoreLabel: "Propreté du foyer",
    scoreValue: "86 %",
    scoreStatus: "À entretenir",
    scoreHelp: "+6 points par rapport à la semaine précédente",
    contributions: "Les contributions",
    pointsShort: "pts",
    notifications: "Notifications",
    unread: "non lues",
    unreadOne: "non lue",
    allRead: "Tout est lu",
    bellLabel: "Ouvrir les notifications",
    bellCloseLabel: "Fermer les notifications",
    panelDescription: "Les nouveautés de votre foyer, sans notifications superflues.",
    all: "Toutes",
    unreadFilter: "Non lues",
    markAll: "Tout marquer comme lu",
    markRead: "Marquer comme lu",
    markUnread: "Marquer comme non lu",
    read: "Lue",
    unreadLabel: "Non lue",
    preferencesLink: "Gérer mes préférences",
    panelFooter: "Les notifications sont propres à ce foyer et à votre compte.",
    emptyTitle: "Aucune notification non lue",
    emptyBody: "Vous êtes à jour. Les prochains rappels apparaîtront ici.",
    demoAction: "Action simulée dans le prototype : aucun écran réel n’est ouvert.",
    readStatus: "État de lecture mis à jour dans ce prototype.",
    preferencesStatus: "Préférences enregistrées dans ce prototype uniquement.",
    appNotes: [
      ["Un point d’entrée unique", "La cloche reste dans la barre supérieure sur ordinateur et sur mobile, avec un compteur accessible."],
      ["Une action par notification", "Déclarer une tâche ou consulter le classement ; l’ouverture marque la notification comme lue."],
      ["Des états explicites", "Le texte « Non lue » accompagne la couleur. Les filtres et l’état vide sont utilisables au clavier."],
    ],
    notificationCopy: {
      daily: {
        tag: "RAPPEL DU JOUR",
        title: "Une petite tâche à saisir ?",
        body: "Vous n’avez encore saisi aucune tâche aujourd’hui dans Les Tilleuls. À votre rythme, ajoutez un geste réalisé.",
        action: "Déclarer une tâche",
        time: "Aujourd’hui · 18:00",
      },
      ranking: {
        tag: "CLASSEMENT HEBDOMADAIRE",
        title: "Votre semaine est à découvrir",
        body: "Le classement du 21 au 27 décembre est prêt. Camille mène avec 240 points, dont 30 provisoires.",
        action: "Voir le classement",
        time: "Lundi 28 décembre · 09:00",
      },
    },
    preferencesTitle: "Notifications",
    preferencesIntro: "Vous gardez la main sur les rappels et les récapitulatifs. Les messages de sécurité du compte ne sont pas désactivables ici.",
    appPreferences: "Dans l’application",
    appPreferencesHelp: "Les notifications restent visibles dans le centre tant qu’elles ne sont pas lues.",
    dailyPreference: "Rappel quotidien de saisie",
    dailyPreferenceHelp: "Une fois par jour à 18:00 si votre compte n’a créé aucune déclaration dans ce foyer.",
    rankingPreference: "Classement de la semaine précédente",
    rankingPreferenceHelp: "Le lundi à 09:00, dans le fuseau du foyer.",
    emailPreferences: "Par e-mail",
    emailPreferencesHelp: "Chaque envoi peut être désactivé séparément. L’adresse du compte doit être confirmée.",
    dailyEmailPreference: "Rappel quotidien par e-mail",
    dailyEmailPreferenceHelp: "En plus de l’application, à 18:00 si votre compte n’a rien saisi.",
    weeklyPreference: "Classement + récap hebdomadaire",
    weeklyPreferenceHelp: "Un seul e-mail le lundi à 09:00 pour la semaine terminée.",
    monthlyPreference: "Récapitulatif mensuel",
    monthlyPreferenceHelp: "Le 1er du mois à 09:00 pour le mois terminé.",
    yearlyPreference: "Récapitulatif annuel",
    yearlyPreferenceHelp: "Le 1er janvier à 09:00 pour l’année terminée.",
    scheduleTitle: "Le rythme proposé",
    scheduleDaily: "Rappel de saisie",
    scheduleDailyValue: "App + e-mail · tous les jours · 18:00",
    scheduleRanking: "Classement",
    scheduleRankingValue: "App + e-mail groupé · lundis · 09:00",
    scheduleEmail: "Récapitulatifs",
    scheduleEmailValue: "Lundi · 1er du mois · 1er janvier · 09:00",
    timezone: "Fuseau du foyer : Europe/Paris. Les heures seront calculées côté serveur, y compris lors des changements d’heure.",
    save: "Enregistrer mes préférences",
    privacyNote: "Les comptes avec adresse confirmée suivent leurs préférences. Les profils sans compte ne reçoivent rien directement ; leurs contributions sont présentées aux responsables dans une section dédiée.",
    emailFrom: "Tidykinly <noreply@tidykinly.duhamel.biz>",
    emailNotesTitle: "Ce que le modèle garantit",
    emailNotes: [
      "Largeur maximale de 600 px, version HTML et version texte, libellés FR/EN.",
      "Logo natif, crème, vert forêt et ocre de la charte ; boutons sans ombre.",
      "Points provisoires distingués et instantané daté dans le fuseau du foyer.",
      "Liens privés après connexion, préférences et confidentialité dans le pied de page.",
      "Section dédiée aux enfants sans compte, réservée aux responsables du foyer.",
      "Aucune ouverture ni aucun clic tracké ; aucun contenu commercial.",
    ],
    emailDemo: "Lien inactif dans le prototype. Aucun e-mail n’est envoyé.",
    emailMetrics: { tasks: "tâches comptabilisées", time: "de contribution", points: "points au total" },
    emailPersonal: "Votre contribution",
    emailRank: "1re place",
    emailPersonalTasks: "tâches",
    emailPersonalTime: "temps passé",
    emailPersonalPoints: "points",
    emailTrophies: "trophées au total",
    emailProvisional: "dont {count} points provisoires, susceptibles d’évoluer après validation.",
    emailRanking: "Le classement du foyer",
    emailRankingHelp: "Les points provisoires sont inclus comme dans l’application et restent identifiés.",
    emailUnlinked: "Enfants sans compte",
    emailUnlinkedHelp: "Ces profils ne reçoivent pas cet e-mail. Leur contribution est partagée avec les responsables du foyer.",
    emailNoAccount: "sans compte",
    emailTasksShort: "tâches",
    emailProvisionalShort: "dont {count} provisoires",
    emailHouse: "Votre foyer en un coup d’œil",
    emailScore: "propreté",
    emailScoreDelta: "de progression",
    emailMembers: "membres actifs",
    emailDays: "jours avec au moins une tâche",
    daysShort: "j",
    emailHighlights: "Les temps forts",
    emailUpcoming: "À venir dans le foyer",
    emailCta: "Voir mon bilan complet",
    emailNote: "Instantané fictif présenté dans le fuseau Europe/Paris. Les points provisoires peuvent évoluer ; les corrections ultérieures restent visibles dans l’application.",
    emailFallback: "Le bouton ne fonctionne pas ? Utilisez votre lien sécurisé personnel : [lien sécurisé personnel]",
    emailSignature: "À bientôt à la maison,\nL’équipe Tidykinly",
    emailFooter: "Vous recevez ce message selon vos préférences de notification · Message automatique — ne pas répondre.",
    emailPreferencesLink: "Gérer mes préférences",
    emailPrivacy: "Confidentialité et données personnelles",
    emailTextTitle: "VERSION TEXTE DU MÊME MESSAGE",
    points: "points",
    tasks: "tâches",
    minutes: "min",
    hours: "h",
    rank: "place",
  },
  en: {
    skip: "Skip to the prototype",
    meta: "PROTOTYPE · DECEMBER 27, 2026",
    eyebrow: "DESIGN WORKSHOP · SINGLE PROPOSAL",
    title: "Useful news, right on time.",
    lead: "A quiet notification centre in the app, and recaps that make everyone want to keep going.",
    disclaimer: "Visual prototype · fictional data · no email sent · no real data · sending rules still to be approved.",
    footer: "Tidykinly · Design prototype, with no connection to Supabase or Resend.",
    language: "Français",
    tabs: { app: "Application", preferences: "Preferences", email: "Recap emails" },
    viewLabel: "Prototype views",
    appEyebrow: "VIEW 01 · CONNECTED APPLICATION",
    appHeading: "The notification centre",
    appDescription: "The bell brings reminders and rankings together. Every notification has a clear action and an explicit read/unread state.",
    preferencesEyebrow: "VIEW 02 · MY ACCOUNT",
    preferencesHeading: "Choose what you receive",
    preferencesDescription: "Separate settings for the app and each email frequency, with the household timezone visible.",
    emailEyebrow: "VIEW 03 · SHARED FR/EN TEMPLATE",
    emailHeading: "A recap that celebrates progress",
    emailDescription: "The same branded layout adapts to each period. The figures below are fictional and only assess visual hierarchy.",
    periodLabel: "Recap period",
    formatLabel: "Email format",
    periods: { weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" },
    formats: { html: "HTML", text: "Text" },
    navLabel: "Navigation",
    nav: { home: "Home", tasks: "Tasks", ranking: "Leaderboard", trophies: "Trophies", history: "History", settings: "Settings" },
    household: "Willow household",
    account: "My account",
    greeting: "Hello Camille",
    declare: "＋ Declare a task",
    houseEyebrow: "YOUR HOME",
    houseTitle: "A home moving forward",
    scoreLabel: "Household cleanliness",
    scoreValue: "86%",
    scoreStatus: "Needs care",
    scoreHelp: "+6 points compared with the previous week",
    contributions: "Contributions",
    pointsShort: "pts",
    notifications: "Notifications",
    unread: "unread",
    unreadOne: "unread",
    allRead: "All caught up",
    bellLabel: "Open notifications",
    bellCloseLabel: "Close notifications",
    panelDescription: "News from your household, without unnecessary notifications.",
    all: "All",
    unreadFilter: "Unread",
    markAll: "Mark all as read",
    markRead: "Mark as read",
    markUnread: "Mark as unread",
    read: "Read",
    unreadLabel: "Unread",
    preferencesLink: "Manage my preferences",
    panelFooter: "Notifications are specific to this household and your account.",
    emptyTitle: "No unread notifications",
    emptyBody: "You are all caught up. Upcoming reminders will appear here.",
    demoAction: "Simulated action in this prototype: no real screen is opened.",
    readStatus: "Read state updated in this prototype.",
    preferencesStatus: "Preferences saved in this prototype only.",
    appNotes: [
      ["One single entry point", "The bell stays in the top bar on desktop and mobile, with an accessible counter."],
      ["One action per notification", "Declare a task or view the leaderboard; opening marks the notification as read."],
      ["Explicit states", "The text “Unread” accompanies colour. Filters and the empty state are keyboard usable."],
    ],
    notificationCopy: {
      daily: {
        tag: "DAILY REMINDER",
        title: "A small task to log?",
        body: "You haven’t logged a task today in Willow household. At your own pace, add a gesture you completed.",
        action: "Declare a task",
        time: "Today · 18:00",
      },
      ranking: {
        tag: "WEEKLY LEADERBOARD",
        title: "Your week is ready to explore",
        body: "The leaderboard for December 21–27 is ready. Camille leads with 240 points, including 30 provisional.",
        action: "View leaderboard",
        time: "Monday, December 28 · 09:00",
      },
    },
    preferencesTitle: "Notifications",
    preferencesIntro: "You stay in control of reminders and recaps. Account security messages cannot be disabled here.",
    appPreferences: "In the application",
    appPreferencesHelp: "Notifications remain in the centre until they are read.",
    dailyPreference: "Daily logging reminder",
    dailyPreferenceHelp: "Once a day at 18:00 if your account created no declaration in this household.",
    rankingPreference: "Previous week’s leaderboard",
    rankingPreferenceHelp: "Every Monday at 09:00, in the household timezone.",
    emailPreferences: "By email",
    emailPreferencesHelp: "Each send can be disabled separately. The account address must be confirmed.",
    dailyEmailPreference: "Daily email reminder",
    dailyEmailPreferenceHelp: "In addition to the app, at 18:00 if your account has logged nothing.",
    weeklyPreference: "Leaderboard + weekly recap",
    weeklyPreferenceHelp: "One single email on Monday at 09:00 for the completed week.",
    monthlyPreference: "Monthly recap",
    monthlyPreferenceHelp: "The 1st of the month at 09:00 for the completed month.",
    yearlyPreference: "Yearly recap",
    yearlyPreferenceHelp: "January 1 at 09:00 for the completed year.",
    scheduleTitle: "Proposed rhythm",
    scheduleDaily: "Logging reminder",
    scheduleDailyValue: "App + email · every day · 18:00",
    scheduleRanking: "Leaderboard",
    scheduleRankingValue: "App + combined email · Mondays · 09:00",
    scheduleEmail: "Recaps",
    scheduleEmailValue: "Monday · 1st of the month · January 1 · 09:00",
    timezone: "Household timezone: Europe/Paris. Times will be calculated server-side, including daylight-saving changes.",
    save: "Save my preferences",
    privacyNote: "Accounts with a confirmed address follow their preferences. Profiles without an account receive nothing directly; their contributions are shown to household managers in a dedicated section.",
    emailFrom: "Tidykinly <noreply@tidykinly.duhamel.biz>",
    emailNotesTitle: "What the template guarantees",
    emailNotes: [
      "Maximum 600 px width, HTML and text versions, FR/EN labels.",
      "Native logo, cream, forest green and ochre from the brand; shadow-free buttons.",
      "Provisional points distinguished and a dated snapshot in the household timezone.",
      "Private links after sign-in, preferences and privacy in the footer.",
      "Dedicated section for children without an account, visible only to household managers.",
      "No open or click tracking; no commercial content.",
    ],
    emailDemo: "Inactive link in this prototype. No email is sent.",
    emailMetrics: { tasks: "tracked tasks", time: "of contribution", points: "total points" },
    emailPersonal: "Your contribution",
    emailRank: "1st place",
    emailPersonalTasks: "tasks",
    emailPersonalTime: "time spent",
    emailPersonalPoints: "points",
    emailTrophies: "total trophies",
    emailProvisional: "including {count} provisional points, which may change after validation.",
    emailRanking: "Household leaderboard",
    emailRankingHelp: "Provisional points are included as in the app and remain identified.",
    emailUnlinked: "Children without an account",
    emailUnlinkedHelp: "These profiles do not receive this email. Their contribution is shared with household managers.",
    emailNoAccount: "no account",
    emailTasksShort: "tasks",
    emailProvisionalShort: "including {count} provisional",
    emailHouse: "Your household at a glance",
    emailScore: "cleanliness",
    emailScoreDelta: "improvement",
    emailMembers: "active members",
    emailDays: "days with at least one task",
    daysShort: "d",
    emailHighlights: "Highlights",
    emailUpcoming: "Coming up in the household",
    emailCta: "View my full recap",
    emailNote: "Fictional snapshot shown in the Europe/Paris timezone. Provisional points may change; later corrections remain visible in the app.",
    emailFallback: "Button not working? Use your personal secure link: [personal secure link]",
    emailSignature: "See you at home,\nThe Tidykinly team",
    emailFooter: "You receive this message according to your notification preferences · Automated message — please do not reply.",
    emailPreferencesLink: "Manage my preferences",
    emailPrivacy: "Privacy and personal data",
    emailTextTitle: "TEXT VERSION OF THE SAME MESSAGE",
    points: "points",
    tasks: "tasks",
    minutes: "min",
    hours: "h",
    rank: "place",
  },
};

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
    },
    fr: {
      subject: "Votre semaine avec Tidykinly", preheader: "18 tâches, 7 h 45 de contribution et de belles raisons de sourire.",
      tag: "VOTRE SEMAINE", title: "Chaque geste a compté.",
      intro: "Bonjour Camille, voici les contributions des Tilleuls du 21 au 27 décembre. Merci à chacun !",
      period: "Semaine du 21 au 27 décembre 2026",
      heroTitle: "Bravo à toute l’équipe !", heroBody: "Votre foyer a avancé ensemble, avec 3 membres actifs et une tâche enregistrée pendant 6 jours.",
      highlights: [
        ["🏅", "Première réalisation", "Camille a débloqué le trophée « Nettoyer les vitres »."],
        ["🏆", "Palier franchi", "Alex a atteint 10 tâches validées au total."],
        ["🌿", "Esprit d’équipe", "Sam a contribué pour la première fois cette semaine."],
      ],
      upcoming: [
        ["🧹", "Passer l’aspirateur", "Salon et chambre · à faire maintenant"],
        ["🪟", "Nettoyer les vitres", "Salon · à prévoir"],
        ["🌱", "Entretenir le jardin", "Jardin · échéance dimanche"],
      ],
    },
    en: {
      subject: "Your week with Tidykinly", preheader: "18 tasks, 7 h 45 of contribution and plenty of reasons to smile.",
      tag: "YOUR WEEK", title: "Every gesture mattered.",
      intro: "Hello Camille, here are Willow household’s contributions for December 21–27. Thank you, everyone!",
      period: "Week of December 21–27, 2026",
      heroTitle: "Well done, everyone!", heroBody: "Your household moved forward together, with 3 active members and a task recorded on 6 days.",
      highlights: [
        ["🏅", "First completion", "Camille unlocked the “Clean the windows” trophy."],
        ["🏆", "Milestone reached", "Alex reached 10 validated tasks in total."],
        ["🌿", "Team spirit", "Sam contributed for the first time this week."],
      ],
      upcoming: [
        ["🧹", "Vacuum the floor", "Living room and bedroom · do it now"],
        ["🪟", "Clean the windows", "Living room · to plan"],
        ["🌱", "Care for the garden", "Garden · due Sunday"],
      ],
    },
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
    },
    fr: {
      subject: "Votre mois avec Tidykinly", preheader: "72 tâches et 31 heures de gestes partagés : votre mois en un coup d’œil.",
      tag: "VOTRE MOIS", title: "Un mois de belles habitudes.",
      intro: "Bonjour Camille, découvrez le bilan des Tilleuls pour décembre 2026. Chaque contribution a laissé une trace positive.",
      period: "1–31 décembre 2026",
      heroTitle: "Votre foyer a pris son rythme !", heroBody: "72 tâches comptabilisées, 3 membres actifs et 24 jours avec au moins une contribution : voilà de quoi entretenir la motivation.",
      highlights: [
        ["🏆", "5 trophées pour Camille", "Des premières réalisations et des paliers de contribution à célébrer."],
        ["📈", "+4 points de propreté", "Le score du foyer progresse par rapport au mois précédent."],
        ["🤝", "Une équipe régulière", "Alex et Sam ont contribué sur 18 jours chacun."],
      ],
      upcoming: [
        ["🧺", "Trier la literie", "Chambres · à prévoir"],
        ["🚿", "Nettoyer la salle de bain", "Salle de bain · à faire maintenant"],
        ["🌱", "Préparer le jardin", "Jardin · à prévoir"],
      ],
    },
    en: {
      subject: "Your month with Tidykinly", preheader: "72 tasks and 31 hours of shared gestures: your month at a glance.",
      tag: "YOUR MONTH", title: "A month of good habits.",
      intro: "Hello Camille, here is Willow household’s recap for December 2026. Every contribution left a positive mark.",
      period: "December 1–31, 2026",
      heroTitle: "Your household found its rhythm!", heroBody: "72 tracked tasks, 3 active members and 24 days with at least one contribution: plenty to keep motivation growing.",
      highlights: [
        ["🏆", "5 trophies for Camille", "First completions and contribution milestones to celebrate."],
        ["📈", "+4 cleanliness points", "The household score improved compared with the previous month."],
        ["🤝", "A consistent team", "Alex and Sam contributed on 18 days each."],
      ],
      upcoming: [
        ["🧺", "Change the bedding", "Bedrooms · to plan"],
        ["🚿", "Clean the bathroom", "Bathroom · do it now"],
        ["🌱", "Prepare the garden", "Garden · to plan"],
      ],
    },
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
    },
    fr: {
      subject: "Votre année avec Tidykinly", preheader: "864 tâches, 312 heures partagées et une année de progrès à célébrer.",
      tag: "VOTRE ANNÉE", title: "Quelle belle année ensemble !",
      intro: "Bonjour Camille, voici l’histoire de vos contributions aux Tilleuls en 2026. Merci pour tous ces gestes qui comptent.",
      period: "Année 2026",
      heroTitle: "312 heures pour prendre soin de votre maison", heroBody: "864 tâches comptabilisées, 3 membres actifs et 286 jours de participation : une année de petites actions devenues de grandes habitudes.",
      highlights: [
        ["🏆", "18 trophées pour Camille", "Une collection de premières réalisations et de paliers franchis."],
        ["📈", "+12 points de propreté", "Le foyer termine l’année avec une progression mesurable."],
        ["💚", "Une équipe durable", "Camille, Alex et Sam ont contribué tout au long de l’année."],
      ],
      upcoming: [
        ["🎯", "Choisir les priorités de janvier", "Retrouvez les tâches à venir dans l’application."],
        ["🌱", "Préparer les routines de l’année", "Le calendrier du foyer reste consultable à tout moment."],
      ],
    },
    en: {
      subject: "Your year with Tidykinly", preheader: "864 tasks, 312 shared hours and a year of progress to celebrate.",
      tag: "YOUR YEAR", title: "What a year together!",
      intro: "Hello Camille, here is the story of Willow household’s contributions in 2026. Thank you for every gesture that mattered.",
      period: "Year 2026",
      heroTitle: "312 hours caring for your home", heroBody: "864 tracked tasks, 3 active members and 286 days of participation: a year of small actions becoming lasting habits.",
      highlights: [
        ["🏆", "18 trophies for Camille", "A collection of first completions and milestones reached."],
        ["📈", "+12 cleanliness points", "The household finishes the year with measurable progress."],
        ["💚", "A lasting team", "Camille, Alex and Sam contributed throughout the year."],
      ],
      upcoming: [
        ["🎯", "Choose January’s priorities", "Find upcoming tasks in the application."],
        ["🌱", "Prepare the year’s routines", "The household calendar remains available at any time."],
      ],
    },
  },
};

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
