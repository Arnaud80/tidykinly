export type Lang = "fr" | "en";

// Keyed message catalog: one entry per key with both locales side by side, so
// FR/EN parity is structural and no parallel locale objects remain for
// copy-paste detection to flag. All user-facing strings are preserved verbatim
// from the previous fr/en objects.
const messageCatalog = {
  onboarding: { fr: "Bienvenue chez vous", en: "Welcome home" },
  onboardingHelp: { fr: "Créez un foyer ou rejoignez votre famille.", en: "Create a household or join your family." },
  joinHousehold: { fr: "Rejoindre un foyer", en: "Join a household" },
  households: { fr: "Mes foyers", en: "My households" },
  newHousehold: { fr: "Créer un foyer", en: "Create a household" },
  alreadyOwner: { fr: "Vous gérez déjà un foyer. Rejoignez plutôt un autre foyer par invitation.", en: "You already manage a household. Join another one by invitation instead." },
  invalidMemberName: { fr: "Indiquez votre prénom.", en: "Enter your first name." },
  signupJoin: { fr: "Créer mon compte et rejoindre le foyer", en: "Create my account and join the household" },
  signinJoin: { fr: "Se connecter et rejoindre le foyer", en: "Sign in and join the household" },
  discardInvitation: { fr: "Ignorer cette invitation", en: "Dismiss this invitation" },
  invitationLink: { fr: "Lien d’invitation", en: "Invitation link" },
  joinHelp: { fr: "Ouvrez ou collez le lien reçu par e-mail.", en: "Open or paste the link received by email." },
  joinError: { fr: "Invitation invalide, expirée ou révoquée. Utilisez l’adresse destinataire confirmée.", en: "Invalid, expired or revoked invitation. Use the confirmed recipient address." },
  joinLimit: { fr: "Trop de tentatives. Réessayez dans 15 minutes.", en: "Too many attempts. Try again in 15 minutes." },
  joinEmailUnconfirmed: { fr: "Votre adresse e-mail n’est pas confirmée. Ouvrez le lien de confirmation envoyé par e-mail, puis réessayez : l’invitation et votre saisie sont conservées.", en: "Your email address is not confirmed. Open the confirmation link sent by email, then try again: the invitation and your entry are kept." },
  invitations: { fr: "Inviter dans mon foyer", en: "Invite to my household" },
  invitationHelp: { fr: "Invitez un adulte par e-mail. Valable 7 jours.", en: "Invite an adult by email. Valid for 7 days." },
  sendInvitation: { fr: "Envoyer l’invitation", en: "Send invitation" },
  invitationSent: { fr: "Invitation envoyée par e-mail.", en: "Invitation sent by email." },
  revokeInvitation: { fr: "Révoquer", en: "Revoke" },
  invitationExpired: { fr: "Expirée", en: "Expired" },
  invitationRevoked: { fr: "Révoquée", en: "Revoked" },
  invitationAccepted: { fr: "Acceptée", en: "Accepted" },
  invitationPending: { fr: "En attente", en: "Pending" },
  invitationReceived: { fr: "Utilisez l’adresse e-mail invitée.", en: "Use the invited email address." },
  mailUnavailable: { fr: "L’envoi d’invitations est indisponible. Réessayez plus tard.", en: "Invitation sending is unavailable. Try again later." },
  mailFailed: { fr: "L’envoi a échoué. Réessayez.", en: "Sending failed. Try again." },
  invitationLoadError: { fr: "Impossible de charger les invitations. Réessayez.", en: "Could not load invitations. Try again." },
  refreshInvitations: { fr: "Actualiser les invitations", en: "Refresh invitations" },
  invitedSignupHelp: { fr: "L’adresse invitée sera confirmée à la création du compte. Si vous la modifiez, une confirmation par e-mail sera nécessaire.", en: "The invited address will be confirmed when you create your account. If you change it, email confirmation will be required." },
  invitedSignupError: { fr: "Création impossible. Réessayez ou connectez-vous si vous avez déjà un compte. Si le lien a expiré, demandez une nouvelle invitation.", en: "Could not create your account. Try again or sign in if you already have one. If the link expired, request a new invitation." },
  signupHelp: { fr: "Confirmez votre e-mail, puis créez ou rejoignez un foyer.", en: "Confirm your email, then create or join a household." },
  taskName: { fr: "Nom de la tâche", en: "Task name" },
  translationHelp: { fr: "Traduction automatique pour les autres langues.", en: "Other languages are translated automatically." },
  awaitingTranslation: { fr: "Tâche en attente de traduction", en: "Task awaiting translation" },
  noTranslatedTasks: { fr: "Aucune tâche disponible dans votre langue pour le moment.", en: "No tasks are available in your language yet." },
  catalog: { fr: "Catalogue des tâches", en: "Task catalog" },
  catalogHelp: { fr: "Réglez les tâches proposées à votre foyer. Les points déjà enregistrés sont conservés.", en: "Configure the tasks available to your household. Previously recorded points are preserved." },
  catalogReadOnly: { fr: "Modification réservée aux adultes habilités.", en: "Only authorized adults can edit tasks." },
  addTask: { fr: "Ajouter une tâche", en: "Add a task" },
  editTask: { fr: "Modifier la tâche", en: "Edit task" },
  difficulty: { fr: "Pénibilité (1 à 3)", en: "Effort (1 to 3)" },
  referenceDuration: { fr: "Durée de référence (minutes)", en: "Reference duration (minutes)" },
  cleanlinessFactor: { fr: "Impact sur la propreté (0 — Aucun, 5 — Fort)", en: "Impact on cleanliness (0 — None, 5 — High)" },
  cleanlinessImpactHelp: { fr: "Plus l’impact est fort, plus le retard de cette tâche fait baisser l’indicateur de propreté de la pièce.", en: "The higher the impact, the more an overdue task lowers the room’s cleanliness indicator." },
  recurrence: { fr: "Récurrence", en: "Recurrence" },
  recurring: { fr: "Récurrente", en: "Recurring" },
  oneOff: { fr: "Ponctuelle", en: "One-off" },
  frequencyDays: { fr: "Fréquence (jours)", en: "Frequency (days)" },
  everyDay: { fr: "Tous les jours", en: "Every day" },
  everyDays: { fr: "Tous les {days} jours", en: "Every {days} days" },
  freqDaily: { fr: "Quotidienne", en: "Daily" },
  freqWeekly: { fr: "Hebdomadaire", en: "Weekly" },
  freqMonthly: { fr: "Mensuelle", en: "Monthly" },
  freqYearly: { fr: "Annuelle", en: "Yearly" },
  freqOther: { fr: "Tous les X jours", en: "Every X days" },
  freqPerDay: { fr: "fois par jour", en: "times a day" },
  freqPerWeek: { fr: "par semaine", en: "per week" },
  freqPerMonth: { fr: "par mois", en: "per month" },
  freqPerYear: { fr: "par an", en: "per year" },
  freqDaysUnit: { fr: "jours", en: "days" },
  timesPerDay: { fr: "{count} fois par jour", en: "{count} times a day" },
  timesPerWeek: { fr: "{count} fois par semaine", en: "{count} times a week" },
  timesPerMonth: { fr: "{count} fois par mois", en: "{count} times a month" },
  timesPerYear: { fr: "{count} fois par an", en: "{count} times a year" },
  myTasks: { fr: "Mes tâches", en: "My tasks" },
  myTrophies: { fr: "Mes trophés", en: "My trophies" },
  allMembers: { fr: "Tous", en: "Everyone" },
  signupSentTitle: { fr: "Confirmez votre adresse e-mail", en: "Confirm your email address" },
  signupSentHelp: { fr: "Un e-mail vient d’être envoyé à {email}. Ouvrez-le et cliquez sur le lien de confirmation pour activer votre compte.", en: "An email was just sent to {email}. Open it and click the confirmation link to activate your account." },
  adhocCta: { fr: "Tâche non répertoriée ? L’ajouter", en: "Task not listed? Add it" },
  deleteTitle: { fr: "Supprimer cet élément ?", en: "Delete this item?" },
  editIcon: { fr: "Modifier l’icône", en: "Edit icon" },
  icon: { fr: "Icône", en: "Icon" },
  customIcon: { fr: "Icône personnalisée", en: "Custom icon" },
  iconHelp: { fr: "Choisissez un emoji dans la grille ou saisissez le vôtre", en: "Choose an emoji from the grid or enter your own" },
  iconReadonly: { fr: "Seul un responsable du foyer peut modifier cette icône.", en: "Only a household manager can change this icon." },
  iconError: { fr: "Impossible d’enregistrer l’icône. Vérifiez la valeur et vos droits.", en: "Could not save the icon. Check the value and your permissions." },
  deleteCompletion: { fr: "Supprimer la réalisation", en: "Delete completion" },
  deleteCompletionConfirm: { fr: "Supprimer définitivement cette réalisation ? Les points, le classement, les trophées et la propreté seront recalculés.", en: "Permanently delete this completion? Points, ranking, trophies and cleanliness will be recalculated." },
  deleted: { fr: "La réalisation a été supprimée.", en: "The completion has been deleted." },
  adhocHelp: { fr: "Cette réalisation n’apparaîtra pas dans la liste du foyer.", en: "This completion stays out of the household list." },
  unlistedTag: { fr: "Non répertoriée", en: "Unlisted" },
  promote: { fr: "Enregistrer dans la liste", en: "Save to the list" },
  referencePoints: { fr: "Points de référence", en: "Reference points" },
  catalogImpact: { fr: "Les points enregistrés sont conservés. Un nouvel espace est considéré comme entretenu le jour de son association.", en: "Recorded points stay unchanged. A newly assigned space counts as maintained from that day." },
  taskSaveError: { fr: "Impossible d’enregistrer cette tâche. Vérifiez les champs, vos droits et votre connexion.", en: "Could not save this task. Check the fields, your permissions, and your connection." },
  taskSaved: { fr: "La tâche a été enregistrée.", en: "Task saved." },
  emptyCatalog: { fr: "Aucune tâche configurée.", en: "No tasks configured." },
  familyNote: { fr: "Fait pour toute la famille ♡", en: "Made for the whole family ♡" },
  addGarden: { fr: "Ajouter un jardin", en: "Add a garden" },
  home: { fr: "Accueil", en: "Home" },
  tasks: { fr: "Tâches", en: "Tasks" },
  ranking: { fr: "Classement", en: "Leaderboard" },
  history: { fr: "Historique", en: "History" },
  settings: { fr: "Paramètres", en: "Settings" },
  hello: { fr: "Bonjour", en: "Hello" },
  headline: { fr: "Une maison qui vit bien.", en: "A home that feels good." },
  subtitle: { fr: "Chaque petit geste fait du bien à la maison.", en: "Every little contribution makes a difference." },
  declare: { fr: "Déclarer une tâche", en: "Log a task" },
  day: { fr: "Jour", en: "Day" },
  week: { fr: "Semaine", en: "Week" },
  month: { fr: "Mois", en: "Month" },
  year: { fr: "Année", en: "Year" },
  "12months": { fr: "12 mois", en: "12 months" },
  thisWeek: { fr: "Les contributions", en: "Family contributions" },
  period: { fr: "Période", en: "Period" },
  pointsEvolution: { fr: "Évolution des points", en: "Points evolution" },
  pointsEvolutionHelp: { fr: "Points cumulés par participant pendant la période sélectionnée. Les points provisoires sont inclus, comme dans le classement.", en: "Cumulative points per participant during the selected period. Provisional points are included, as in the ranking." },
  legend: { fr: "Légende", en: "Legend" },
  chartData: { fr: "Voir les données du graphique", en: "View chart data" },
  small: { fr: "Un petit geste aujourd’hui", en: "A little care today" },
  allTasks: { fr: "Les tâches du foyer", en: "Household tasks" },
  noRoomTasks: { fr: "Aucune tâche configurée pour cette pièce.", en: "No tasks configured for this room." },
  unknown: { fr: "À renseigner", en: "Not assessed" },
  clean: { fr: "Propre", en: "Clean" },
  care: { fr: "À entretenir", en: "Needs care" },
  dirty: { fr: "À nettoyer", en: "Needs cleaning" },
  late: { fr: "Très en retard", en: "Very overdue" },
  family: { fr: "Notre équipe", en: "Our team" },
  householdManagers: { fr: "Responsables du foyer", en: "Household managers" },
  householdManagerHelp: { fr: "Désignez des adultes connectés comme responsables supplémentaires. Ils gèrent les tâches, les pièces et les déclarations du foyer.", en: "Designate connected adults as additional household managers. They manage household tasks, rooms and declarations." },
  manager: { fr: "Responsable", en: "Household manager" },
  makeManager: { fr: "Désigner responsable", en: "Designate manager" },
  revokeManager: { fr: "Retirer les droits", en: "Revoke access" },
  noManagerEligible: { fr: "Aucun adulte connecté n’est éligible.", en: "No connected adult is eligible." },
  connect: { fr: "Se connecter", en: "Sign in" },
  logout: { fr: "Se déconnecter", en: "Sign out" },
  empty: { fr: "Aucune contribution pour le moment.", en: "No contributions yet." },
  task: { fr: "Tâche réalisée", en: "Completed task" },
  performer: { fr: "Qui l’a réalisée ?", en: "Who did it?" },
  rooms: { fr: "Espaces concernés", en: "Spaces included" },
  date: { fr: "Date et heure de réalisation", en: "Completion date and time" },
  dueDate: { fr: "Échéance", en: "Due date" },
  duration: { fr: "Durée (minutes)", en: "Duration (minutes)" },
  save: { fr: "Enregistrer", en: "Save" },
  cancel: { fr: "Annuler", en: "Cancel" },
  points: { fr: "points", en: "points" },
  provisional: { fr: "Provisoire · validation sous 72 h", en: "Provisional · validated within 72 h" },
  validated: { fr: "Validée", en: "Validated" },
  rejected: { fr: "Refusée", en: "Rejected" },
  cancelled: { fr: "Annulée", en: "Cancelled" },
  durationWarning: { fr: "Durée inhabituelle : vérifiez avant de confirmer.", en: "Unusual duration: check before confirming." },
  confirmDuration: { fr: "Je confirme cette durée", en: "I confirm this duration" },
  duplicate: { fr: "Une réalisation similaire existe déjà. Vérifiez l’historique avant de confirmer.", en: "A similar completion already exists. Check history before confirming." },
  confirmDuplicate: { fr: "Confirmer une réalisation distincte", en: "Confirm a separate completion" },
  saved: { fr: "La contribution a été enregistrée.", en: "Contribution saved." },
  error: { fr: "Impossible d’enregistrer. Vérifiez la saisie et votre connexion.", en: "Could not save. Check your input and connection." },
  initialize: { fr: "Vient d’être entretenu", en: "Just maintained" },
  initHelp: { fr: "Initialise les échéances à aujourd’hui, sans points ni trophées.", en: "Starts due dates from today without points or trophies." },
  validate: { fr: "Valider", en: "Validate" },
  reject: { fr: "Refuser", en: "Reject" },
  rejectHelp: { fr: "Le membre sera informé du refus depuis son écran. Vous pouvez joindre un motif facultatif.", en: "The member will be notified of the rejection in their app. You can add an optional reason." },
  refusalReason: { fr: "Motif du refus (facultatif)", en: "Rejection reason (optional)" },
  reasonLabel: { fr: "Motif", en: "Reason" },
  rejectError: { fr: "Le motif ne peut pas dépasser 280 caractères.", en: "The reason cannot exceed 280 characters." },
  refusedNotice: { fr: "Votre déclaration a été refusée.", en: "Your declaration was rejected." },
  refusedBy: { fr: "Refusée par", en: "Rejected by" },
  markSeen: { fr: "J’ai compris", en: "Got it" },
  undo: { fr: "Annuler la réalisation", en: "Cancel completion" },
  by: { fr: "Saisie par", en: "Logged by" },
  for: { fr: "Réalisée par", en: "Completed by" },
  noHistory: { fr: "Aucune réalisation pour le moment.", en: "No completions yet." },
  timeSpent: { fr: "Temps passé (min)", en: "Time spent (min)" },
  email: { fr: "Adresse e-mail", en: "Email address" },
  show: { fr: "Afficher", en: "Show" },
  hide: { fr: "Masquer", en: "Hide" },
  loading: { fr: "Chargement…", en: "Loading…" },
  forgotPassword: { fr: "Mot de passe oublié ?", en: "Forgot your password?" },
  recoverySent: { fr: "Vérifiez votre messagerie", en: "Check your inbox" },
  recoverySentHelp: { fr: "Si un compte correspond à cette adresse, vous recevrez un lien pour réinitialiser votre mot de passe.", en: "If an account matches this address, you will receive a link to reset your password." },
  recoverySend: { fr: "Envoyer le lien", en: "Send reset link" },
  recoveryBack: { fr: "Retour à la connexion", en: "Back to sign in" },
  recoveryAccount: { fr: "Compte concerné :", en: "Account:" },
  recoveryTitle: { fr: "Choisir un nouveau mot de passe", en: "Choose a new password" },
  newPassword: { fr: "Nouveau mot de passe", en: "New password" },
  passwordHelp: { fr: "Au moins 8 caractères.", en: "At least 8 characters." },
  recoverySave: { fr: "Enregistrer le mot de passe", en: "Save password" },
  recoveryExpired: { fr: "Lien invalide ou expiré", en: "Invalid or expired link" },
  recoveryExpiredHelp: { fr: "Demandez un nouveau lien pour réinitialiser votre mot de passe.", en: "Request a new link to reset your password." },
  recoveryAgain: { fr: "Demander un nouveau lien", en: "Request a new link" },
  recoverySuccess: { fr: "Mot de passe modifié", en: "Password changed" },
  recoverySuccessHelp: { fr: "Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.", en: "You can now sign in with your new password." },
  recoveryRequestError: { fr: "Envoi impossible. Réessayez dans un instant.", en: "Unable to send. Try again in a moment." },
  recoveryUpdateError: { fr: "Modification impossible. Choisissez un mot de passe différent ou réessayez.", en: "Unable to change your password. Choose a different password or try again." },
  password: { fr: "Mot de passe", en: "Password" },
  confirmPassword: { fr: "Confirmer le mot de passe", en: "Confirm password" },
  signupError: { fr: "Création impossible. Vérifiez les champs ou réessayez.", en: "Could not create account. Check the fields or try again." },
  passwordMismatch: { fr: "Les mots de passe ne correspondent pas.", en: "Passwords do not match." },
  loginHelp: { fr: "Retrouvez votre foyer et les contributions de votre famille.", en: "Return to your household and your family’s contributions." },
  oauthError: { fr: "Connexion interrompue. Réessayez ou utilisez votre e-mail.", en: "Sign-in interrupted. Try again or use your email." },
  oauthSignup: { fr: "Ou se connecter avec", en: "Or sign in with" },
  oauthLogin: { fr: "Ou se connecter avec", en: "Or sign in with" },
  signup: { fr: "Créer un compte", en: "Create an account" },
  authMissing: { fr: "La connexion Supabase n’est pas encore configurée.", en: "Supabase sign-in has not been configured yet." },
  authSent: { fr: "Consultez votre boîte e-mail pour confirmer votre compte.", en: "Check your email to confirm your account." },
  setup: { fr: "Créer mon foyer", en: "Create my household" },
  householdName: { fr: "Nom du foyer", en: "Household name" },
  yourName: { fr: "Votre prénom", en: "Your first name" },
  memberName: { fr: "Prénom du membre", en: "Member’s first name" },
  addMember: { fr: "Ajouter un membre", en: "Add a member" },
  child: { fr: "Enfant sans accès", en: "Child without access" },
  adult: { fr: "Adulte sans accès", en: "Adult without access" },
  membersHelp: { fr: "Profils sans connexion personnelle.", en: "Profiles without personal sign-in." },
  needNow: { fr: "À faire maintenant", en: "Do it now" },
  needLater: { fr: "A prévoir", en: "To plan" },
  noDue: { fr: "Tout est à jour !", en: "Everything is up to date!" },
  trophies: { fr: "trophées", en: "trophies" },
  trophiesNav: { fr: "Trophées", en: "Trophies" },
  trophiesTitle: { fr: "Trophées", en: "Trophies" },
  memberFilter: { fr: "Membre", en: "Member" },
  unknownTask: { fr: "Tâche inconnue", en: "Unknown task" },
  firstTaskTrophy: { fr: "Première réalisation validée", en: "First validated completion" },
  milestoneTrophy: { fr: "{count} tâches validées", en: "{count} validated tasks" },
  validatedTasks: { fr: "Palier de contribution", en: "Contribution milestone" },
  noTrophies: { fr: "Aucun trophée pour le moment.", en: "No trophies yet." },
  back: { fr: "Fermer", en: "Close" },
  roomDetails: { fr: "État des espaces", en: "Your spaces" },
  longConfirm: { fr: "Veuillez confirmer la durée.", en: "Please confirm the duration." },
  selectRoom: { fr: "Choisissez au moins un espace.", en: "Choose at least one space." },
  future: { fr: "La date doit être passée ou actuelle.", en: "Choose a date in the past or present." },
  authError: { fr: "Connexion impossible. Vérifiez vos identifiants ou réessayez.", en: "Could not sign in. Check your details or try again." },
} as const;
export type MessagesKey = keyof typeof messageCatalog;

type MessagesCatalog = Record<Lang, Record<MessagesKey, string>>;

// Derived per-locale view kept for existing consumers (`messages[lang].key`).
export const messages: MessagesCatalog = (() => {
  const fr = {} as Record<MessagesKey, string>;
  const en = {} as Record<MessagesKey, string>;
  for (const key of Object.keys(messageCatalog) as MessagesKey[]) {
    fr[key] = messageCatalog[key].fr;
    en[key] = messageCatalog[key].en;
  }
  return { fr, en };
})();

export type { FrequencyMode } from "./domain.ts";
import { frequencyModeOf, type FrequencyMode } from "./domain.ts";

// Human label for a task frequency. The stored mode and count take precedence
// so "twice a week" style cadences display exactly; legacy data falls back to
// the canonical day value.
export function frequencyText(
  days: number | null,
  lang: Lang,
  config?: { frequencyMode?: FrequencyMode; frequencyCount?: number },
): string {
  const m = messages[lang];
  if (days === null) return m.oneOff;
  const { mode, count } =
    config?.frequencyMode && config.frequencyMode !== "one-off"
      ? { mode: config.frequencyMode, count: config.frequencyCount || 1 }
      : frequencyModeOf(days);
  if (mode === "daily")
    return count > 1
      ? m.timesPerDay.replace("{count}", String(count))
      : m.everyDay;
  if (mode === "weekly")
    return count > 1
      ? m.timesPerWeek.replace("{count}", String(count))
      : m.freqWeekly;
  if (mode === "monthly")
    return count > 1
      ? m.timesPerMonth.replace("{count}", String(count))
      : m.freqMonthly;
  if (mode === "yearly")
    return count > 1
      ? m.timesPerYear.replace("{count}", String(count))
      : m.freqYearly;
  return m.everyDays.replace("{days}", String(days));
}

// Inverse of frequencyText: the select mode and count for an editor.
export const frequencyMode = frequencyModeOf;

export function frequencyDaysOf(mode: FrequencyMode, count: number): number | null {
  const c = Math.max(1, Math.round(count) || 1);
  if (mode === "one-off") return null;
  if (mode === "daily") return 1 / c;
  if (mode === "weekly") return 7 / c;
  if (mode === "monthly") return 30 / c;
  if (mode === "yearly") return 365 / c;
  return c;
}
