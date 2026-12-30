import {
  active,
  autoValidate,
  configuredRooms,
  houseScore,
  periodKey as domainPeriodKey,
  taskDueDate,
  taskNeed,
  trophyEntries,
  type Member,
  type RankingPeriod,
  type State,
} from "./domain.ts";

export type RecapKind = "weekly" | "monthly" | "yearly";
export type CandidateKind = "daily" | RecapKind;

export type NotificationPreferences = {
  dailyApp: boolean;
  dailyEmail: boolean;
  rankingApp: boolean;
  weeklyEmail: boolean;
  monthlyEmail: boolean;
  yearlyEmail: boolean;
};

export type NotificationCandidate = {
  kind: CandidateKind;
  periodKey: string;
  membershipId: string;
  userId: string;
  householdId: string;
  householdName: string;
  timezone: string;
  email: string | null;
  emailConfirmed: boolean;
  language: "fr" | "en";
  role: Member["role"];
  canManage: boolean;
  preferences: NotificationPreferences;
  state: State;
};

export type PeriodDetails = {
  kind: CandidateKind;
  key: string;
  start: string;
  end: string;
};

export type RecapTotals = {
  tasks: number;
  validatedTasks: number;
  provisionalTasks: number;
  minutes: number;
  points: number;
  provisionalPoints: number;
  activeMembers: number;
  activeDays: number;
  cleanliness: number | null;
};

export type PersonalRecap = {
  membershipId: string;
  name: string;
  role: Member["role"];
  accountLinked: boolean;
  rank: number | null;
  points: number;
  provisionalPoints: number;
  tasks: number;
  validatedTasks: number;
  provisionalTasks: number;
  minutes: number;
  trophies: number;
};

export type RankingEntry = Pick<
  PersonalRecap,
  | "membershipId"
  | "name"
  | "accountLinked"
  | "points"
  | "provisionalPoints"
  | "tasks"
>;

export type UpcomingTask = {
  taskId: string;
  icon: string;
  name: { fr?: string; en?: string };
  rooms: { id: string; icon: string; name: { fr?: string; en?: string } }[];
  need: number;
  dueAt: string | null;
};

export type DailyPayload = {
  version: 1;
  householdId: string;
  householdName: string;
  timezone: string;
  period: PeriodDetails;
  generatedAt: string;
  recipient: { membershipId: string; name: string };
};

export type RecapPayload = {
  version: 1;
  householdId: string;
  householdName: string;
  timezone: string;
  period: PeriodDetails;
  generatedAt: string;
  totals: RecapTotals;
  previous: RecapTotals;
  recipient: PersonalRecap;
  ranking: RankingEntry[];
  unlinkedMembers: PersonalRecap[];
  upcoming: UpcomingTask[];
};

export type GeneratedNotification = {
  membershipId: string;
  kind: "daily" | "ranking";
  periodKey: string;
  payload: DailyPayload | RecapPayload;
};

export type GeneratedDelivery = {
  membershipId: string;
  kind: CandidateKind;
  periodKey: string;
  language: "fr" | "en";
  payload: DailyPayload | RecapPayload;
};

// Push mirrors the in-app channel: one push item per generated app
// notification, saved only when the user owns at least one browser
// subscription (re-checked in SQL) and still gated by the same app preference.
export type GeneratedPushDelivery = {
  membershipId: string;
  kind: "daily" | "ranking";
  periodKey: string;
  language: "fr" | "en";
  payload: DailyPayload | RecapPayload;
};

const pad = (value: number) => String(value).padStart(2, "0");

function shiftDay(key: string, amount: number): string {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function shiftMonth(key: string, amount: number): string {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + amount, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

export function previousPeriodKey(kind: RecapKind, key: string): string {
  if (kind === "weekly") return shiftDay(key, -7);
  if (kind === "monthly") return shiftMonth(key, -1);
  return String(Number(key) - 1);
}

export function periodDetails(kind: CandidateKind, key: string): PeriodDetails {
  if (kind === "daily") return { kind, key, start: key, end: key };
  if (kind === "weekly") return { kind, key, start: key, end: shiftDay(key, 6) };
  if (kind === "monthly") {
    const [year, month] = key.split("-").map(Number);
    const end = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return { kind, key, start: `${key}-01`, end: `${key}-${pad(end)}` };
  }
  return { kind, key, start: `${key}-01-01`, end: `${key}-12-31` };
}

function matchesPeriod(completion: { performedAt: string }, kind: RecapKind, key: string, timezone: string): boolean {
  const period: RankingPeriod = kind === "weekly" ? "week" : kind === "monthly" ? "month" : "year";
  return domainPeriodKey(completion.performedAt, period, timezone) === key;
}

function emptyTotals(): RecapTotals {
  return {
    tasks: 0,
    validatedTasks: 0,
    provisionalTasks: 0,
    minutes: 0,
    points: 0,
    provisionalPoints: 0,
    activeMembers: 0,
    activeDays: 0,
    cleanliness: null,
  };
}

function totalsFor(
  state: State,
  completions: State["completions"],
  timezone: string,
  cleanlinessAt?: number,
): RecapTotals {
  const totals = emptyTotals();
  const activeMembers = new Set<string>();
  const activeDays = new Set<string>();
  for (const completion of completions) {
    if (!active(completion)) continue;
    totals.tasks += 1;
    if (completion.status === "validated") totals.validatedTasks += 1;
    if (completion.status === "provisional") {
      totals.provisionalTasks += 1;
      totals.provisionalPoints += completion.points;
    }
    totals.minutes += completion.minutes;
    totals.points += completion.points;
    activeMembers.add(completion.performerId);
    activeDays.add(domainPeriodKey(completion.performedAt, "day", timezone));
  }
  totals.activeMembers = activeMembers.size;
  totals.activeDays = activeDays.size;
  if (cleanlinessAt !== undefined) {
    const score = houseScore(state, cleanlinessAt);
    totals.cleanliness = score === null ? null : Math.round(score * 10) / 10;
  }
  return totals;
}

function stateAtGeneration(candidate: NotificationCandidate, generatedAt: string): State {
  const timestamp = Date.parse(generatedAt);
  if (!Number.isFinite(timestamp)) throw new Error("invalid_generated_at");
  const matured = autoValidate(candidate.state, timestamp);
  return {
    ...matured,
    completions: matured.completions.filter((completion) => {
      const created = Date.parse(completion.createdAt);
      const performed = Date.parse(completion.performedAt);
      return Number.isFinite(created) && Number.isFinite(performed) && created <= timestamp && performed <= timestamp;
    }),
  };
}

function memberRecap(
  state: State,
  member: Member,
  completions: State["completions"],
  rank: number | null,
): PersonalRecap {
  const own = completions.filter((completion) => completion.performerId === member.id && active(completion));
  return {
    membershipId: member.id,
    name: member.name,
    role: member.role,
    accountLinked: member.accountLinked === true,
    rank,
    points: own.reduce((sum, completion) => sum + completion.points, 0),
    provisionalPoints: own.reduce((sum, completion) => sum + (completion.status === "provisional" ? completion.points : 0), 0),
    tasks: own.length,
    validatedTasks: own.filter((completion) => completion.status === "validated").length,
    provisionalTasks: own.filter((completion) => completion.status === "provisional").length,
    minutes: own.reduce((sum, completion) => sum + completion.minutes, 0),
    trophies: trophyEntries(state, member.id).length,
  };
}

function upcomingTasks(state: State, generatedAt: string): UpcomingTask[] {
  const timestamp = Date.parse(generatedAt);
  return state.tasks
    .filter((task) => !task.archived && configuredRooms(state, task).length > 0)
    .map((task) => {
      const rooms = configuredRooms(state, task);
      const dueDates = rooms.map((room) => taskDueDate(state, task, room.id)).filter((value): value is number => value !== null);
      return {
        taskId: task.id,
        icon: task.icon || "🧹",
        name: task.name,
        rooms: rooms.map((room) => ({ id: room.id, icon: room.icon, name: room.name })),
        need: Math.round(taskNeed(state, task, timestamp)),
        dueAt: dueDates.length ? new Date(Math.min(...dueDates)).toISOString() : null,
      };
    })
    .sort((a, b) => b.need - a.need || (a.dueAt ?? "").localeCompare(b.dueAt ?? "") || String(a.name.fr ?? a.name.en ?? "").localeCompare(String(b.name.fr ?? b.name.en ?? "")))
    .slice(0, 3);
}

export function buildDailyPayload(candidate: NotificationCandidate, generatedAt: string): DailyPayload {
  const member = candidate.state.members.find((item) => item.id === candidate.membershipId);
  if (!member) throw new Error("invalid_membership");
  return {
    version: 1,
    householdId: candidate.householdId,
    householdName: candidate.householdName,
    timezone: candidate.timezone,
    period: periodDetails("daily", candidate.periodKey),
    generatedAt,
    recipient: { membershipId: member.id, name: member.name },
  };
}

export function buildRecapPayload(candidate: NotificationCandidate, generatedAt: string): RecapPayload {
  if (candidate.kind === "daily") throw new Error("invalid_recap_kind");
  const kind = candidate.kind;
  const state = stateAtGeneration(candidate, generatedAt);
  const timestamp = Date.parse(generatedAt);
  const completions = state.completions.filter((completion) => matchesPeriod(completion, kind, candidate.periodKey, candidate.timezone));
  const previousKey = previousPeriodKey(kind, candidate.periodKey);
  const previousCompletions = state.completions.filter((completion) => matchesPeriod(completion, kind, previousKey, candidate.timezone));
  const totals = totalsFor(state, completions, candidate.timezone, timestamp);
  const previous = totalsFor(state, previousCompletions, candidate.timezone);
  const ranked = state.members
    .map((member) => memberRecap(state, member, completions, null))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  const hasContributions = totals.tasks > 0;
  const withRanks = ranked.map((member, index) => ({ ...member, rank: hasContributions ? index + 1 : null }));
  const recipient = withRanks.find((member) => member.membershipId === candidate.membershipId);
  if (!recipient) throw new Error("invalid_membership");
  return {
    version: 1,
    householdId: candidate.householdId,
    householdName: candidate.householdName,
    timezone: candidate.timezone,
    period: periodDetails(kind, candidate.periodKey),
    generatedAt,
    totals,
    previous,
    recipient,
    ranking: withRanks.map((member) => ({
      membershipId: member.membershipId,
      name: member.name,
      accountLinked: member.accountLinked,
      points: member.points,
      provisionalPoints: member.provisionalPoints,
      tasks: member.tasks,
    })),
    // Detailed unlinked-child data is added only to a manager's private payload.
    unlinkedMembers: candidate.canManage ? withRanks.filter((member) => !member.accountLinked) : [],
    upcoming: upcomingTasks(state, generatedAt),
  };
}

export function buildGenerationItems(candidate: NotificationCandidate, generatedAt: string): {
  notifications: GeneratedNotification[];
  deliveries: GeneratedDelivery[];
  push: GeneratedPushDelivery[];
} {
  const notifications: GeneratedNotification[] = [];
  const deliveries: GeneratedDelivery[] = [];
  const push: GeneratedPushDelivery[] = [];
  if (candidate.kind === "daily") {
    const payload = buildDailyPayload(candidate, generatedAt);
    if (candidate.preferences.dailyApp) {
      notifications.push({ membershipId: candidate.membershipId, kind: "daily", periodKey: candidate.periodKey, payload });
      push.push({ membershipId: candidate.membershipId, kind: "daily", periodKey: candidate.periodKey, language: candidate.language, payload });
    }
    if (candidate.preferences.dailyEmail && candidate.emailConfirmed) deliveries.push({ membershipId: candidate.membershipId, kind: "daily", periodKey: candidate.periodKey, language: candidate.language, payload });
    return { notifications, deliveries, push };
  }
  const payload = buildRecapPayload(candidate, generatedAt);
  if (candidate.kind === "weekly") {
    if (candidate.preferences.rankingApp) {
      notifications.push({ membershipId: candidate.membershipId, kind: "ranking", periodKey: candidate.periodKey, payload });
      push.push({ membershipId: candidate.membershipId, kind: "ranking", periodKey: candidate.periodKey, language: candidate.language, payload });
    }
    if (candidate.preferences.weeklyEmail && candidate.emailConfirmed) deliveries.push({ membershipId: candidate.membershipId, kind: "weekly", periodKey: candidate.periodKey, language: candidate.language, payload });
  } else if (candidate.kind === "monthly" && candidate.preferences.monthlyEmail && candidate.emailConfirmed) {
    deliveries.push({ membershipId: candidate.membershipId, kind: "monthly", periodKey: candidate.periodKey, language: candidate.language, payload });
  } else if (candidate.kind === "yearly" && candidate.preferences.yearlyEmail && candidate.emailConfirmed) {
    deliveries.push({ membershipId: candidate.membershipId, kind: "yearly", periodKey: candidate.periodKey, language: candidate.language, payload });
  }
  return { notifications, deliveries, push };
}
