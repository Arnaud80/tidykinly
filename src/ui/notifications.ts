import "./notifications.css";
import type { Lang } from "../i18n.ts";
import type { State } from "../domain.ts";
import type {
  NotificationItem,
  NotificationPreferencesSnapshot,
  NotificationSchedule,
  NotificationSnapshot,
} from "../api.ts";
import {
  listNotifications,
  markAllNotifications,
  notificationPreferences,
  notificationSnapshot,
  saveNotificationPreferences,
  saveNotificationSchedule,
  setNotificationRead,
} from "../api.ts";
import type {
  DailyPayload,
  RecapPayload,
  NotificationPreferences,
} from "../notification-domain.ts";

const fr = {
  notifications: "Notifications",
  bell: "Ouvrir les notifications",
  close: "Fermer les notifications",
  unread: "non lues",
  unreadOne: "non lue",
  allRead: "Tout est lu",
  panelDescription: "Les nouveautés de vos foyers, sans notifications superflues.",
  all: "Toutes",
  unreadFilter: "Non lues",
  markAll: "Tout marquer comme lu",
  markRead: "Marquer comme lu",
  markUnread: "Marquer comme non lu",
  read: "Lue",
  unreadLabel: "Non lue",
  preferencesLink: "Gérer mes préférences",
  panelFooter: "Les notifications sont propres à chaque foyer et à votre compte.",
  emptyTitle: "Aucune notification",
  emptyBody: "Vous êtes à jour. Les prochains rappels apparaîtront ici.",
  emptyUnreadTitle: "Aucune notification non lue",
  dailyTag: "RAPPEL DU JOUR",
  dailyTitle: "Une petite tâche à saisir ?",
  dailyBody: "Vous n’avez encore saisi aucune déclaration aujourd’hui dans {household}. À votre rythme, ajoutez un geste réalisé.",
  declare: "Déclarer une tâche",
  rankingTag: "CLASSEMENT HEBDOMADAIRE",
  rankingTitle: "Votre semaine est à découvrir",
  rankingBody: "Classement de la semaine : {period}. {leader} mène avec {points}.",
  rankingEmpty: "Classement de la semaine : {period}. Aucune contribution active n’a été enregistrée.",
  viewRanking: "Voir le classement",
  loading: "Chargement…",
  retry: "Réessayer",
  error: "Impossible de charger les notifications. Réessayez.",
  preferencesTitle: "Notifications",
  preferencesIntro: "Vous gardez la main sur les rappels et les récapitulatifs. Les messages de sécurité du compte ne sont pas désactivables ici.",
  appPreferences: "Dans l’application",
  appPreferencesHelp: "Les notifications restent visibles dans le centre tant qu’elles ne sont pas lues.",
  dailyPreference: "Rappel quotidien de saisie",
  dailyPreferenceHelp: "Une fois par jour si votre compte n’a créé aucune déclaration dans ce foyer.",
  rankingPreference: "Classement de la semaine précédente",
  rankingPreferenceHelp: "Le lundi à 09:00, dans le fuseau du foyer.",
  emailPreferences: "Par e-mail",
  emailPreferencesHelp: "Chaque envoi peut être désactivé séparément. L’adresse du compte doit être confirmée.",
  dailyEmailPreference: "Rappel quotidien par e-mail",
  dailyEmailPreferenceHelp: "En plus de l’application, si votre compte n’a rien saisi.",
  weeklyPreference: "Classement + récap hebdomadaire",
  weeklyPreferenceHelp: "Un seul e-mail le lundi à 09:00 pour la semaine terminée.",
  monthlyPreference: "Récapitulatif mensuel",
  monthlyPreferenceHelp: "Le 1er du mois à 09:00 pour le mois terminé.",
  yearlyPreference: "Récapitulatif annuel",
  yearlyPreferenceHelp: "Le 1er janvier à 09:00 pour l’année terminée.",
  scheduleTitle: "Le rythme du foyer",
  scheduleHelp: "Les responsables peuvent modifier le rappel quotidien et le créneau hebdomadaire. Les récapitulatifs mensuels et annuels restent à 09:00.",
  dailySchedule: "Rappel de saisie",
  weeklySchedule: "Classement et récap hebdomadaire",
  weekday: "Jour",
  hour: "Heure",
  minute: "Minute",
  save: "Enregistrer mes préférences",
  saveSchedule: "Enregistrer les horaires",
  saved: "Préférences enregistrées.",
  scheduleSaved: "Horaires enregistrés.",
  saveError: "Impossible d’enregistrer. Vérifiez la saisie et réessayez.",
  timezone: "Fuseau du foyer",
  timezoneHelp: "Les heures sont calculées côté serveur, y compris lors des changements d’heure.",
  privacyNote: "Les comptes avec adresse confirmée suivent leurs préférences. Les profils sans compte ne reçoivent rien directement ; leurs contributions sont présentées aux responsables dans une section dédiée.",
  snapshot: "Instantané en lecture seule",
  snapshotHelp: "Ce message conserve les données au moment de sa génération. Les corrections ultérieures restent visibles dans l’application.",
  snapshotMissing: "Cet instantané est introuvable ou n’est plus accessible.",
  back: "Retour à l’application",
  sourceApp: "Notification application",
  sourceEmail: "E-mail envoyé",
  generatedAt: "Généré le",
  period: "Période",
  household: "Foyer",
  personal: "Votre contribution",
  rank: "Place",
  noRank: "Pas encore de place",
  tasks: "tâches",
  taskOne: "tâche",
  minutes: "min",
  points: "points",
  provisional: "points provisoires",
  trophies: "trophées au total",
  ranking: "Le classement du foyer",
  rankingHelp: "Les points provisoires sont inclus comme dans l’application et restent identifiés.",
  noAccount: "sans compte",
  unlinked: "Enfants sans compte",
  unlinkedHelp: "Ces profils ne reçoivent pas cet e-mail. Leur contribution est partagée avec les responsables du foyer.",
  house: "Votre foyer en un coup d’œil",
  cleanliness: "propreté",
  progression: "points par rapport à la période précédente",
  activeMembers: "membres actifs",
  memberOne: "membre actif",
  activeDays: "jours avec au moins une tâche",
  dayOne: "jour avec au moins une tâche",
  upcoming: "À venir dans le foyer",
  noUpcoming: "Aucune tâche à venir n’est configurée pour le moment.",
  now: "à faire maintenant",
  plan: "à prévoir",
  upToDate: "à jour",
  dailySnapshotBody: "Ce rappel indique qu’aucune déclaration n’avait été créée par votre compte ce jour-là dans ce foyer.",
  noActivity: "Aucune contribution active sur cette période.",
  monday: "Lundi",
  tuesday: "Mardi",
  wednesday: "Mercredi",
  thursday: "Jeudi",
  friday: "Vendredi",
  saturday: "Samedi",
  sunday: "Dimanche",
};
const en: Record<keyof typeof fr, string> = {
  notifications: "Notifications",
  bell: "Open notifications",
  close: "Close notifications",
  unread: "unread",
  unreadOne: "unread",
  allRead: "All caught up",
  panelDescription: "News from your households, without unnecessary notifications.",
  all: "All",
  unreadFilter: "Unread",
  markAll: "Mark all as read",
  markRead: "Mark as read",
  markUnread: "Mark as unread",
  read: "Read",
  unreadLabel: "Unread",
  preferencesLink: "Manage my preferences",
  panelFooter: "Notifications are specific to each household and your account.",
  emptyTitle: "No notifications",
  emptyBody: "You are up to date. Upcoming reminders will appear here.",
  emptyUnreadTitle: "No unread notifications",
  dailyTag: "DAILY REMINDER",
  dailyTitle: "A small task to log?",
  dailyBody: "You have not logged a declaration today in {household}. At your own pace, add a gesture you completed.",
  declare: "Log a task",
  rankingTag: "WEEKLY LEADERBOARD",
  rankingTitle: "Your week is ready to discover",
  rankingBody: "Leaderboard for the week: {period}. {leader} leads with {points}.",
  rankingEmpty: "Leaderboard for the week: {period}. No active contribution was recorded.",
  viewRanking: "View leaderboard",
  loading: "Loading…",
  retry: "Try again",
  error: "Could not load notifications. Please try again.",
  preferencesTitle: "Notifications",
  preferencesIntro: "You control reminders and recaps. Account security messages cannot be disabled here.",
  appPreferences: "In the application",
  appPreferencesHelp: "Notifications stay in the centre until they are read.",
  dailyPreference: "Daily logging reminder",
  dailyPreferenceHelp: "Once a day if your account created no declaration in this household.",
  rankingPreference: "Previous-week leaderboard",
  rankingPreferenceHelp: "Monday at 09:00 in the household timezone.",
  emailPreferences: "By email",
  emailPreferencesHelp: "Each sending can be disabled separately. The account address must be confirmed.",
  dailyEmailPreference: "Daily reminder by email",
  dailyEmailPreferenceHelp: "In addition to the app, if your account has logged nothing.",
  weeklyPreference: "Leaderboard + weekly recap",
  weeklyPreferenceHelp: "One email on Monday at 09:00 for the completed week.",
  monthlyPreference: "Monthly recap",
  monthlyPreferenceHelp: "On the first day of the month at 09:00 for the completed month.",
  yearlyPreference: "Yearly recap",
  yearlyPreferenceHelp: "On January 1 at 09:00 for the completed year.",
  scheduleTitle: "Household rhythm",
  scheduleHelp: "Managers can change the daily reminder and weekly slot. Monthly and yearly recaps remain at 09:00.",
  dailySchedule: "Logging reminder",
  weeklySchedule: "Leaderboard and weekly recap",
  weekday: "Day",
  hour: "Hour",
  minute: "Minute",
  save: "Save my preferences",
  saveSchedule: "Save schedule",
  saved: "Preferences saved.",
  scheduleSaved: "Schedule saved.",
  saveError: "Could not save. Check the fields and try again.",
  timezone: "Household timezone",
  timezoneHelp: "Times are calculated server-side, including daylight-saving changes.",
  privacyNote: "Accounts with a confirmed address follow their preferences. Profiles without an account receive nothing directly; their contributions are shown to managers in a dedicated section.",
  snapshot: "Read-only snapshot",
  snapshotHelp: "This message preserves the data from its generation time. Later corrections remain visible in the application.",
  snapshotMissing: "This snapshot cannot be found or is no longer accessible.",
  back: "Back to the application",
  sourceApp: "In-app notification",
  sourceEmail: "Sent email",
  generatedAt: "Generated on",
  period: "Period",
  household: "Household",
  personal: "Your contribution",
  rank: "Rank",
  noRank: "No rank yet",
  tasks: "tasks",
  taskOne: "task",
  minutes: "min",
  points: "points",
  provisional: "provisional points",
  trophies: "total trophies",
  ranking: "Household leaderboard",
  rankingHelp: "Provisional points are included as in the app and remain identified.",
  noAccount: "no account",
  unlinked: "Children without accounts",
  unlinkedHelp: "These profiles do not receive this email. Their contribution is shared with household managers.",
  house: "Your household at a glance",
  cleanliness: "cleanliness",
  progression: "points vs previous period",
  activeMembers: "active members",
  memberOne: "active member",
  activeDays: "days with at least one task",
  dayOne: "day with at least one task",
  upcoming: "Coming up in the household",
  noUpcoming: "No upcoming task is configured yet.",
  now: "do it now",
  plan: "to plan",
  upToDate: "up to date",
  dailySnapshotBody: "This reminder records that your account had created no declaration that day in this household.",
  noActivity: "No active contribution during this period.",
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};
const copy = { fr, en };
type CopyKey = keyof typeof fr;
const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(household|period|leader|points)\}/g, (_, key: string) => String(values[key] ?? ""));
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const number = (value: unknown, lang: Lang) => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB").format(Number.isFinite(Number(value)) ? Number(value) : 0);
const duration = (value: unknown, lang: Lang) => {
  const minutes = Math.max(0, Math.round(Number(value) || 0));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return lang === "fr" ? (hours ? `${hours} h${rest ? ` ${String(rest).padStart(2, "0")}` : ""}` : `${rest} min`) : (hours ? `${hours} hr${rest ? ` ${rest} min` : ""}` : `${rest} min`);
};
const points = (value: unknown, lang: Lang) => `${number(value, lang)} pts`;
const day = (value: string, lang: Lang) => {
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(date) : value;
};
const dateTime = (value: string, lang: Lang, timezone = "Europe/Paris") => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { timeZone: timezone, dateStyle: "medium", timeStyle: "short" }).format(date);
  } catch {
    return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(date);
  }
};
const periodText = (payload: DailyPayload | RecapPayload, lang: Lang) => {
  const period = payload.period;
  if (period.kind === "daily") return day(period.key, lang);
  if (period.kind === "yearly") return lang === "fr" ? `Année ${period.key}` : `Year ${period.key}`;
  return lang === "fr" ? `Du ${day(period.start, lang)} au ${day(period.end, lang)}` : `${day(period.start, lang)} – ${day(period.end, lang)}`;
};
const label = (value: { fr?: string; en?: string } | undefined, lang: Lang, fallback: string) => esc(value?.[lang] || value?.fr || value?.en || fallback);

type Route =
  | { name: "preferences" }
  | { name: "declare"; householdId: string }
  | { name: "snapshot"; source: "app" | "email"; id: string };
function parseRoute(hash: string): Route | null {
  const raw = hash.replace(/^#/, "");
  if (raw === "preferences") return { name: "preferences" };
  const declare = raw.match(/^declare=([^&]+)$/);
  if (declare) {
    try {
      const householdId = decodeURIComponent(declare[1]);
      return uuid.test(householdId) ? { name: "declare", householdId } : null;
    } catch { return null; }
  }
  const snapshot = raw.match(/^snapshot=(app|email):([^&]+)$/);
  if (snapshot) {
    try {
      const id = decodeURIComponent(snapshot[2]);
      return uuid.test(id) ? { name: "snapshot", source: snapshot[1] as "app" | "email", id } : null;
    } catch { return null; }
  }
  return null;
}

export type NotificationHooks = {
  lang: () => Lang;
  state: () => State;
  live: () => boolean;
  render: () => void;
  navigate: (page: string) => void;
  openDeclare: () => void;
  switchHousehold: (householdId: string) => Promise<void>;
  requireAuth: () => void;
  languageChanged: (language: Lang) => void;
};

export class NotificationCenter {
  items: NotificationItem[] = [];
  preferences: NotificationPreferencesSnapshot | null = null;
  filter: "all" | "unread" = "all";
  open = false;
  busy = false;
  error = "";
  status = "";
  snapshot: NotificationSnapshot | null = null;
  snapshotError = "";
  private pendingHash = "";
  private routeSequence = 0;
  private focusAfterRender = "";
  private focusPreferences = false;
  private keydown: (event: KeyboardEvent) => void;

  constructor(private hooks: NotificationHooks) {
    this.keydown = event => {
      if (event.key === "Escape" && this.open) {
        this.open = false;
        this.focusAfterRender = "#notification-bell";
        this.hooks.render();
      }
    };
    document.addEventListener("keydown", this.keydown);
  }

  private c(key: CopyKey): string { return copy[this.hooks.lang()][key]; }
  private count(value: unknown, plural: CopyKey, singular: CopyKey): string {
    const numeric = Number(value) || 0;
    return `${number(numeric, this.hooks.lang())} ${this.c(numeric === 1 ? singular : plural)}`;
  }
  private get unread(): number { return this.items.filter(item => !item.readAt).length; }

  clear(preserveRoute = false) {
    const pendingHash = this.pendingHash;
    this.routeSequence += 1;
    this.items = [];
    this.preferences = null;
    this.filter = "all";
    this.open = false;
    this.busy = false;
    this.error = "";
    this.status = "";
    this.snapshot = null;
    this.snapshotError = "";
    this.focusAfterRender = "";
    this.focusPreferences = false;
    this.pendingHash = preserveRoute ? pendingHash : "";
  }

  leaveRoute() {
    this.routeSequence += 1;
    this.pendingHash = "";
    this.busy = false;
    this.snapshot = null;
    this.snapshotError = "";
    this.open = false;
  }

  async refresh() {
    if (!this.hooks.live()) { this.clear(); return; }
    const [itemsResult, preferencesResult] = await Promise.allSettled([listNotifications(), notificationPreferences()]);
    if (itemsResult.status === "fulfilled") {
      this.items = itemsResult.value;
      this.error = "";
    } else this.error = this.c("error");
    if (preferencesResult.status === "fulfilled") {
      this.preferences = preferencesResult.value;
      const language = preferencesResult.value?.language;
      if (language && language !== this.hooks.lang()) this.hooks.languageChanged(language);
    } else if (!this.error) this.error = this.c("error");
  }

  route(hash: string): boolean {
    const parsed = parseRoute(hash);
    if (!parsed) return false;
    if (!this.hooks.live()) {
      this.pendingHash = hash;
      this.hooks.requireAuth();
      this.hooks.render();
      return true;
    }
    this.pendingHash = "";
    void this.openRoute(parsed);
    return true;
  }

  async afterRestore() {
    if (!this.pendingHash || !this.hooks.live()) return;
    const parsed = parseRoute(this.pendingHash);
    this.pendingHash = "";
    if (parsed) await this.openRoute(parsed);
  }

  private async openRoute(route: Route) {
    const sequence = ++this.routeSequence;
    if (route.name === "preferences") {
      this.open = false;
      this.snapshot = null;
      this.hooks.navigate("account");
      this.focusPreferences = true;
      this.hooks.render();
      return;
    }
    if (route.name === "declare") {
      this.open = false;
      this.snapshot = null;
      try {
        if (this.hooks.state().householdId !== route.householdId) {
          await this.hooks.switchHousehold(route.householdId);
          await this.refresh();
        }
        if (sequence !== this.routeSequence) return;
        this.hooks.openDeclare();
      } catch {
        if (sequence !== this.routeSequence) return;
        this.error = this.c("error");
        this.hooks.render();
      }
      return;
    }
    this.open = false;
    this.snapshot = null;
    this.snapshotError = "";
    this.busy = true;
    this.hooks.navigate("notification-snapshot");
    this.hooks.render();
    try {
      const result = await notificationSnapshot(route.source, route.id);
      if (sequence !== this.routeSequence) return;
      if (!result) throw new Error("snapshot_missing");
      this.snapshot = result;
      if (route.source === "app") {
        try {
          await setNotificationRead(route.id, true);
          const item = this.items.find(item => item.id === route.id);
          if (item) item.readAt = new Date().toISOString();
        } catch { /* The snapshot remains readable if read-state sync fails. */ }
      }
    } catch {
      if (sequence === this.routeSequence) this.snapshotError = this.c("snapshotMissing");
    } finally {
      if (sequence === this.routeSequence) {
        this.busy = false;
        this.hooks.render();
      }
    }
  }

  bell(): string {
    if (!this.hooks.live()) return "";
    const unread = this.unread;
    const labelText = `${this.c("bell")}${unread ? ` — ${unread} ${this.c(unread === 1 ? "unreadOne" : "unread")}` : ""}`;
    return `<button type="button" id="notification-bell" class="notification-bell" data-notification-toggle aria-label="${esc(labelText)}" aria-expanded="${this.open}" aria-controls="notification-panel"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>${unread ? `<span class="notification-badge" aria-hidden="true">${unread > 99 ? "99+" : unread}</span>` : ""}</button>`;
  }

  private itemView(item: NotificationItem) {
    const lang = this.hooks.lang();
    const payload = item.payload;
    const daily = item.kind === "daily";
    const recap = payload as RecapPayload;
    const leader = recap.ranking?.[0];
    const body = daily
      ? fill(this.c("dailyBody"), { household: payload.householdName })
      : recap.totals?.tasks
        ? fill(this.c("rankingBody"), { period: periodText(payload, lang), leader: leader?.name || "—", points: points(leader?.points, lang) })
        : fill(this.c("rankingEmpty"), { period: periodText(payload, lang) });
    return {
      tag: this.c(daily ? "dailyTag" : "rankingTag"),
      title: this.c(daily ? "dailyTitle" : "rankingTitle"),
      body,
      action: this.c(daily ? "declare" : "viewRanking"),
    };
  }

  panel(): string {
    if (!this.open || !this.hooks.live()) return "";
    const filtered = this.items.filter(item => this.filter === "all" || !item.readAt);
    const rows = filtered.map(item => {
      const view = this.itemView(item);
      const unread = !item.readAt;
      return `<article class="notification-item ${unread ? "unread" : "read"}" data-notification-item="${esc(item.id)}"><div class="notification-item-heading"><span class="notification-tag">${esc(view.tag)}</span><span class="notification-read-state">${esc(this.c(unread ? "unreadLabel" : "read"))}</span></div><h3>${esc(view.title)}</h3><p>${esc(view.body)}</p><p class="notification-meta"><strong>${esc(item.payload.householdName)}</strong> · ${esc(dateTime(item.createdAt, this.hooks.lang(), item.payload.timezone))}</p><div class="notification-item-actions"><button type="button" class="primary" data-notification-open="${esc(item.id)}">${esc(view.action)}</button><button type="button" data-notification-read="${esc(item.id)}" aria-pressed="${!unread}">${esc(this.c(unread ? "markRead" : "markUnread"))}</button></div></article>`;
    }).join("");
    return `<section id="notification-panel" class="notification-panel" aria-label="${esc(this.c("notifications"))}"><div class="notification-panel-header"><div><h2>${esc(this.c("notifications"))}</h2><p>${esc(this.c("panelDescription"))}</p></div><button type="button" class="notification-close" data-notification-close aria-label="${esc(this.c("close"))}">×</button></div><div class="notification-toolbar"><div role="group" aria-label="${esc(this.c("notifications"))}"><button type="button" data-notification-filter="all" aria-pressed="${this.filter === "all"}">${esc(this.c("all"))}</button><button type="button" data-notification-filter="unread" aria-pressed="${this.filter === "unread"}">${esc(this.c("unreadFilter"))}</button></div><button type="button" data-notification-mark-all ${this.unread ? "" : "disabled"}>${esc(this.c("markAll"))}</button></div>${this.error ? `<p role="alert" class="form-error">${esc(this.error)}</p>` : ""}<div class="notification-list">${rows || `<div class="notification-empty"><h3>${esc(this.c(this.filter === "unread" ? "emptyUnreadTitle" : "emptyTitle"))}</h3><p>${esc(this.c("emptyBody"))}</p></div>`}</div><div class="notification-panel-footer"><span>${esc(this.c("panelFooter"))}</span><button type="button" data-notification-preferences>${esc(this.c("preferencesLink"))}</button></div><p class="sr-only" role="status" aria-live="polite">${esc(this.status)}</p></section>`;
  }

  private preferenceRow(key: keyof NotificationPreferences, title: string, help: string) {
    const checked = this.preferences?.[key] === true;
    return `<label class="notification-preference"><span><strong>${esc(title)}</strong><small>${esc(help)}</small></span><input type="checkbox" name="${key}" role="switch" ${checked ? "checked" : ""}></label>`;
  }

  preferencesSection(): string {
    if (!this.hooks.live()) return "";
    const preferences = this.preferences;
    return `<section id="notification-preferences" class="card notification-preferences" aria-labelledby="notification-preferences-heading"><div class="catalog-heading"><h2 id="notification-preferences-heading">${esc(this.c("preferencesTitle"))}</h2></div><p>${esc(this.c("preferencesIntro"))}</p>${!preferences ? `<p role="status">${esc(this.c("loading"))}</p><button type="button" data-notification-retry>${esc(this.c("retry"))}</button>` : `<form id="notification-preferences-form"><fieldset><legend>${esc(this.c("appPreferences"))}</legend><p class="muted">${esc(this.c("appPreferencesHelp"))}</p>${this.preferenceRow("dailyApp", this.c("dailyPreference"), this.c("dailyPreferenceHelp"))}${this.preferenceRow("rankingApp", this.c("rankingPreference"), this.c("rankingPreferenceHelp"))}</fieldset><fieldset><legend>${esc(this.c("emailPreferences"))}</legend><p class="muted">${esc(this.c("emailPreferencesHelp"))}</p>${this.preferenceRow("dailyEmail", this.c("dailyEmailPreference"), this.c("dailyEmailPreferenceHelp"))}${this.preferenceRow("weeklyEmail", this.c("weeklyPreference"), this.c("weeklyPreferenceHelp"))}${this.preferenceRow("monthlyEmail", this.c("monthlyPreference"), this.c("monthlyPreferenceHelp"))}${this.preferenceRow("yearlyEmail", this.c("yearlyPreference"), this.c("yearlyPreferenceHelp"))}</fieldset><button class="primary" type="submit">${esc(this.c("save"))}</button></form>${this.scheduleSection(preferences)}`}<p class="notification-status" role="status" aria-live="polite">${esc(this.status)}</p>${this.error ? `<p class="form-error" role="alert">${esc(this.error)}</p>` : ""}<p class="muted">${esc(this.c("privacyNote"))}</p></section>`;
  }

  private scheduleSection(preferences: NotificationPreferencesSnapshot): string {
    const schedule = preferences.schedule;
    const weekdays = [this.c("monday"), this.c("tuesday"), this.c("wednesday"), this.c("thursday"), this.c("friday"), this.c("saturday"), this.c("sunday")];
    return `<div class="notification-schedule"><h3>${esc(this.c("scheduleTitle"))}</h3><p class="muted">${esc(this.c("scheduleHelp"))}</p><p><strong>${esc(this.c("timezone"))} :</strong> ${esc(preferences.timezone)}<br><small>${esc(this.c("timezoneHelp"))}</small></p>${preferences.canManage ? `<form id="notification-schedule-form"><div class="notification-schedule-grid"><fieldset><legend>${esc(this.c("dailySchedule"))}</legend><label>${esc(this.c("hour"))}<input name="dailyHour" type="number" min="0" max="23" required value="${schedule.dailyHour}"></label><label>${esc(this.c("minute"))}<input name="dailyMinute" type="number" min="0" max="59" required value="${schedule.dailyMinute}"></label></fieldset><fieldset><legend>${esc(this.c("weeklySchedule"))}</legend><label>${esc(this.c("weekday"))}<select name="weeklyWeekday">${weekdays.map((weekday, index) => `<option value="${index + 1}" ${schedule.weeklyWeekday === index + 1 ? "selected" : ""}>${esc(weekday)}</option>`).join("")}</select></label><label>${esc(this.c("hour"))}<input name="weeklyHour" type="number" min="0" max="23" required value="${schedule.weeklyHour}"></label><label>${esc(this.c("minute"))}<input name="weeklyMinute" type="number" min="0" max="59" required value="${schedule.weeklyMinute}"></label></fieldset></div><button type="submit">${esc(this.c("saveSchedule"))}</button></form>` : `<p class="muted">${esc(this.c("dailySchedule"))} · ${String(schedule.dailyHour).padStart(2, "0")}:${String(schedule.dailyMinute).padStart(2, "0")}<br>${esc(this.c("weeklySchedule"))} · ${esc(weekdays[schedule.weeklyWeekday - 1] || "")} · ${String(schedule.weeklyHour).padStart(2, "0")}:${String(schedule.weeklyMinute).padStart(2, "0")}</p>`}</div>`;
  }

  snapshotPage(): string {
    if (this.busy) return `<p role="status">${esc(this.c("loading"))}</p>`;
    if (this.snapshotError) return `<section class="card"><h1>${esc(this.c("notifications"))}</h1><p role="alert">${esc(this.snapshotError)}</p><button type="button" data-notification-back>${esc(this.c("back"))}</button></section>`;
    const snapshot = this.snapshot;
    if (!snapshot) return `<section class="card"><p>${esc(this.c("snapshotMissing"))}</p><button type="button" data-notification-back>${esc(this.c("back"))}</button></section>`;
    const payload = snapshot.payload;
    const lang = this.hooks.lang();
    const daily = payload.period.kind === "daily";
    const recap = payload as RecapPayload;
    return `<div class="notification-snapshot"><div class="page-heading"><div><p class="eyebrow">${esc(this.c(daily ? "dailyTag" : "rankingTag"))}</p><h1>${esc(daily ? this.c("dailyTitle") : this.c("rankingTitle"))}</h1></div><button type="button" data-notification-back>${esc(this.c("back"))}</button></div><p class="notification-snapshot-badge">${esc(this.c("snapshot"))} · ${esc(this.c(snapshot.source === "app" ? "sourceApp" : "sourceEmail"))}</p><section class="card notification-snapshot-meta"><p><strong>${esc(this.c("household"))} :</strong> ${esc(payload.householdName)}</p><p><strong>${esc(this.c("period"))} :</strong> ${esc(periodText(payload, lang))}</p><p><strong>${esc(this.c("generatedAt"))} :</strong> ${esc(dateTime(payload.generatedAt, lang, payload.timezone))} · ${esc(payload.timezone)}</p><p class="muted">${esc(this.c("snapshotHelp"))}</p></section>${daily ? `<section class="card"><p>${esc(fill(this.c("dailyBody"), { household: payload.householdName }))}</p><p class="muted">${esc(this.c("dailySnapshotBody"))}</p><button class="primary" type="button" data-snapshot-declare="${esc(payload.householdId)}">${esc(this.c("declare"))}</button></section>` : this.recapSnapshot(recap)}<div class="notification-snapshot-actions"><button type="button" data-notification-preferences>${esc(this.c("preferencesLink"))}</button></div></div>`;
  }

  private recapSnapshot(payload: RecapPayload): string {
    const lang = this.hooks.lang();
    const totals = payload.totals;
    const personal = payload.recipient;
    const delta = totals.points - payload.previous.points;
    const ranking = payload.ranking.map((member, index) => `<li><span class="notification-rank">${totals.tasks ? index + 1 : "—"}</span><div><strong>${esc(member.name)}</strong><small>${esc(this.count(member.tasks, "tasks", "taskOne"))}${member.provisionalPoints ? ` · ${esc(points(member.provisionalPoints, lang))} ${esc(this.c("provisional"))}` : ""}${member.accountLinked === false ? ` · ${esc(this.c("noAccount"))}` : ""}</small></div><strong>${esc(points(member.points, lang))}</strong></li>`).join("");
    const unlinked = payload.unlinkedMembers.map(member => `<li><div><strong>${esc(member.name)}</strong><small>${esc(this.count(member.tasks, "tasks", "taskOne"))} · ${esc(duration(member.minutes, lang))} · ${esc(points(member.points, lang))}${member.provisionalPoints ? ` · ${esc(points(member.provisionalPoints, lang))} ${esc(this.c("provisional"))}` : ""} · ${esc(number(member.trophies, lang))} ${esc(this.c("trophies"))}</small></div></li>`).join("");
    const upcoming = payload.upcoming.length ? payload.upcoming.map(task => `<li><span aria-hidden="true">${esc(task.icon)}</span><div><strong>${label(task.name, lang, "—")}</strong><small>${esc(task.rooms.map(room => room.name?.[lang] || room.name?.fr || room.name?.en || "").filter(Boolean).join(", "))} · ${esc(this.c(task.need >= 100 ? "now" : task.need >= 50 ? "plan" : "upToDate"))}${task.dueAt ? ` · ${esc(dateTime(task.dueAt, lang, payload.timezone))}` : ""}</small></div></li>`).join("") : `<li>${esc(this.c("noUpcoming"))}</li>`;
    return `<section class="card notification-recap"><h2>${esc(this.c("house"))}</h2><div class="notification-metric-grid"><div><strong>${esc(number(totals.tasks, lang))}</strong><span>${esc(this.c(totals.tasks === 1 ? "taskOne" : "tasks"))}</span></div><div><strong>${esc(duration(totals.minutes, lang))}</strong><span>${esc(this.c("minutes"))}</span></div><div><strong>${esc(points(totals.points, lang))}</strong><span>${esc(this.c("points"))}</span></div></div><p>${totals.tasks ? "" : esc(this.c("noActivity"))}</p><h2>${esc(this.c("personal"))}</h2><p><strong>${esc(personal.rank === null ? this.c("noRank") : `${this.c("rank")} ${personal.rank}`)}</strong> · ${esc(points(personal.points, lang))} · ${esc(this.count(personal.tasks, "tasks", "taskOne"))} · ${esc(duration(personal.minutes, lang))}</p><p>${esc(number(personal.trophies, lang))} ${esc(this.c("trophies"))}${personal.provisionalPoints ? ` · ${esc(points(personal.provisionalPoints, lang))} ${esc(this.c("provisional"))}` : ""}</p><h2>${esc(this.c("ranking"))}</h2><p class="muted">${esc(this.c("rankingHelp"))}</p><ul class="notification-ranking">${ranking}</ul>${unlinked ? `<h2>${esc(this.c("unlinked"))}</h2><p class="muted">${esc(this.c("unlinkedHelp"))}</p><ul class="notification-ranking">${unlinked}</ul>` : ""}<h2>${esc(this.c("house"))}</h2><p>${esc(totals.cleanliness === null ? "—" : `${number(totals.cleanliness, lang)} %`)} ${esc(this.c("cleanliness"))} · ${delta >= 0 ? "+" : ""}${esc(number(delta, lang))} ${esc(this.c("progression"))} · ${esc(this.count(totals.activeMembers, "activeMembers", "memberOne"))} · ${esc(this.count(totals.activeDays, "activeDays", "dayOne"))}</p><h2>${esc(this.c("upcoming"))}</h2><ul class="notification-upcoming">${upcoming}</ul></section>`;
  }

  bind() {
    document.querySelectorAll<HTMLButtonElement>("[data-notification-toggle]").forEach(button => button.onclick = () => {
      this.open = !this.open;
      this.focusAfterRender = this.open ? "#notification-panel button" : "#notification-bell";
      this.hooks.render();
      if (this.open) void this.refresh().then(() => this.hooks.render());
    });
    document.querySelectorAll<HTMLButtonElement>("[data-notification-close]").forEach(button => button.onclick = () => {
      this.open = false;
      this.focusAfterRender = "#notification-bell";
      this.hooks.render();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-notification-filter]").forEach(button => button.onclick = () => {
      this.filter = button.dataset.notificationFilter === "unread" ? "unread" : "all";
      this.hooks.render();
    });
    document.querySelector<HTMLButtonElement>("[data-notification-mark-all]")?.addEventListener("click", async () => {
      if (this.busy) return;
      this.busy = true;
      try {
        await markAllNotifications(true);
        const readAt = new Date().toISOString();
        this.items.forEach(item => { item.readAt = readAt; });
        this.status = this.c("allRead");
      } catch { this.error = this.c("error"); }
      finally { this.busy = false; this.hooks.render(); }
    });
    document.querySelectorAll<HTMLButtonElement>("[data-notification-read]").forEach(button => button.onclick = async () => {
      const item = this.items.find(item => item.id === button.dataset.notificationRead);
      if (!item || this.busy) return;
      this.busy = true;
      try {
        const read = !item.readAt;
        await setNotificationRead(item.id, read);
        item.readAt = read ? new Date().toISOString() : null;
      } catch { this.error = this.c("error"); }
      finally { this.busy = false; this.hooks.render(); }
    });
    document.querySelectorAll<HTMLButtonElement>("[data-notification-open]").forEach(button => button.onclick = async () => {
      const item = this.items.find(item => item.id === button.dataset.notificationOpen);
      if (!item || this.busy) return;
      this.busy = true;
      try {
        if (!item.readAt) {
          await setNotificationRead(item.id, true);
          item.readAt = new Date().toISOString();
        }
        const hash = item.kind === "daily" ? `#declare=${encodeURIComponent(item.payload.householdId)}` : `#snapshot=app:${encodeURIComponent(item.id)}`;
        if (location.hash === hash) this.route(hash);
        else location.hash = hash;
      } catch { this.error = this.c("error"); this.hooks.render(); }
      finally { this.busy = false; }
    });
    document.querySelectorAll<HTMLButtonElement>("[data-notification-preferences]").forEach(button => button.onclick = () => {
      const hash = "#preferences";
      if (location.hash === hash) this.route(hash);
      else location.hash = hash;
    });
    document.querySelectorAll<HTMLButtonElement>("[data-notification-retry]").forEach(button => button.onclick = () => void this.refresh().then(() => this.hooks.render()));
    document.querySelector<HTMLFormElement>("#notification-preferences-form")?.addEventListener("submit", async event => {
      event.preventDefault();
      if (this.busy) return;
      const form = event.currentTarget as HTMLFormElement;
      const value = (key: keyof NotificationPreferences) => form.querySelector<HTMLInputElement>(`[name="${key}"]`)?.checked === true;
      this.busy = true;
      this.status = "";
      this.error = "";
      try {
        this.preferences = await saveNotificationPreferences({
          dailyApp: value("dailyApp"), dailyEmail: value("dailyEmail"), rankingApp: value("rankingApp"),
          weeklyEmail: value("weeklyEmail"), monthlyEmail: value("monthlyEmail"), yearlyEmail: value("yearlyEmail"),
          language: this.hooks.lang(),
        });
        this.status = this.c("saved");
      } catch { this.error = this.c("saveError"); }
      finally { this.busy = false; this.hooks.render(); }
    });
    document.querySelector<HTMLFormElement>("#notification-schedule-form")?.addEventListener("submit", async event => {
      event.preventDefault();
      if (this.busy) return;
      const fields = new FormData(event.currentTarget as HTMLFormElement);
      const schedule: NotificationSchedule = {
        dailyHour: Number(fields.get("dailyHour")), dailyMinute: Number(fields.get("dailyMinute")),
        weeklyWeekday: Number(fields.get("weeklyWeekday")), weeklyHour: Number(fields.get("weeklyHour")), weeklyMinute: Number(fields.get("weeklyMinute")),
      };
      this.busy = true;
      this.status = "";
      this.error = "";
      try {
        this.preferences = await saveNotificationSchedule(schedule);
        this.status = this.c("scheduleSaved");
      } catch { this.error = this.c("saveError"); }
      finally { this.busy = false; this.hooks.render(); }
    });
    document.querySelectorAll<HTMLButtonElement>("[data-notification-back]").forEach(button => button.onclick = () => {
      this.snapshot = null;
      this.snapshotError = "";
      history.replaceState(null, "", location.pathname + location.search);
      this.hooks.navigate("home");
      this.hooks.render();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-snapshot-declare]").forEach(button => button.onclick = () => {
      const hash = `#declare=${encodeURIComponent(button.dataset.snapshotDeclare || "")}`;
      if (location.hash === hash) this.route(hash);
      else location.hash = hash;
    });
    if (this.focusAfterRender) {
      const selector = this.focusAfterRender;
      this.focusAfterRender = "";
      document.querySelector<HTMLElement>(selector)?.focus();
    }
    if (this.focusPreferences) {
      this.focusPreferences = false;
      const section = document.querySelector<HTMLElement>("#notification-preferences");
      section?.scrollIntoView({ block: "start" });
      section?.querySelector<HTMLElement>("input,button")?.focus({ preventScroll: true });
    }
  }
}
