export type Label = { fr: string; en: string };
export type Member = {
  id: string;
  name: string;
  role: "owner" | "adult" | "child";
  canValidate: boolean;
  // Household manager (responsable), distinct from the singleton site admin.
  canManage?: boolean;
  // Legacy household-admin flag. It is always false in server snapshots.
  canAdmin?: boolean;
  accountLinked?: boolean;
  avatar: string;
  // Author acknowledgment timestamp hiding in-app refusal notices.
  rejectedSeenAt?: string;
};
export type Room = {
  id: string;
  name: Label;
  icon: string;
  type?: string;
  customName?: string;
  archived?: boolean;
};
export type FrequencyMode =
  | "one-off"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "other";

export type TaskConfig = {
  minutes: number;
  difficulty: number;
  frequencyDays: number | null;
  factor: number;
  // Exact cadence kept for calendar-accurate due dates; frequencyDays stays
  // the canonical day-based value for legacy data and comparisons.
  frequencyMode?: FrequencyMode;
  frequencyCount?: number;
};
export type TaskTemplate = {
  id: string;
  icon?: string;
  name: Label;
  presets: Record<string, TaskConfig>;
  published: boolean;
  isDefault: boolean;
  revision: number;
};
export type RoomType = {
  type: string;
  name: Label;
  icon: string;
  active: boolean;
};
export type Catalog = {
  isAdmin: boolean;
  templates: TaskTemplate[];
  roomTypes?: RoomType[];
};
export type Task = {
  icon?: string;
  configs?: Record<string, TaskConfig>;
  originTemplateId?: string;
  suggestedPresets?: Record<string, TaskConfig>;
  archived?: boolean;
  needsReview?: boolean;
  // Server-set review marker for ambiguous metadata; never an authorization grant.
  securityReview?: boolean;
  // Unlisted task declared directly by a member; excluded from catalogs until
  // the household owner saves it through the task editor.
  adhoc?: boolean;
  sourceLanguage?: "fr" | "en";
  revision?: number;
  id: string;
  name: Partial<Label>;
  roomIds: string[];
  difficulty: number;
  minutes: number;
  frequencyDays: number | null;
  frequencyMode?: FrequencyMode;
  frequencyCount?: number;
  factor: number;
};
export type Completion = {
  id: string;
  requestId: string;
  taskId: string;
  performerId: string;
  authorId: string;
  roomIds: string[];
  performedAt: string;
  createdAt: string;
  minutes: number;
  points: number;
  roomDetails?: (TaskConfig & { roomId: string; points: number })[];
  status: "provisional" | "validated" | "rejected" | "cancelled";
  // Refusal trace: reason, timestamp and rejecting member.
  rejectedReason?: string;
  rejectedAt?: string;
  rejectedById?: string;
};
export type HouseholdRef = {
  householdId: string;
  name: string;
  role: "owner" | "adult" | "child";
  currentMemberId: string;
};
export type State = {
  canConfigureTasks?: boolean;
  canManage?: boolean;
  householdId: string;
  name: string;
  timezone: string;
  currentMemberId: string;
  members: Member[];
  rooms: Room[];
  tasks: Task[];
  completions: Completion[];
  initial: Record<string, string>;
  // Households the signed-in account belongs to; absent in offline/demo states.
  households?: HouseholdRef[];
};
export const DAY = 86400000;
export const active = (c: Completion) =>
  c.status === "validated" || c.status === "provisional";
export function points(difficulty: number, minutes: number) {
  if (
    !Number.isInteger(difficulty) ||
    difficulty < 1 ||
    difficulty > 3 ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 1440
  )
    throw new Error("invalid_duration");
  return roomPoints(difficulty, minutes);
}
// Keep fractional points until all selected rooms have been added.
export function roomPoints(level: number, minutes: number) {
  return roomPointTenths(level, minutes) / 10;
}
export function roomPointTenths(level: number, minutes: number) {
  return minutes * [0, 8, 10, 15][level];
}
export function latest(state: State, taskId: string, roomId: string) {
  const dates = state.completions
    .filter(
      (c) => active(c) && c.taskId === taskId && c.roomIds.includes(roomId),
    )
    .map((c) => c.performedAt);
  const baseline = state.initial[`${taskId}:${roomId}`];
  if (baseline) dates.push(baseline);
  // Server timestamps are canonical UTC ISO strings, whose lexicographic order
  // is chronological. Use an explicit comparator and a non-mutating sort.
  const sorted = dates.toSorted((a, b) => a.localeCompare(b));
  return sorted.at(-1);
}
export function roomScore(
  state: State,
  roomId: string,
  now = Date.now(),
): number | null {
  const tasks = state.tasks.filter(
    (t) =>
      !t.archived &&
      configFor(t, roomId)?.frequencyDays &&
      t.roomIds.includes(roomId),
  );
  // Every room shows a score: a room without recurring tasks is clean.
  if (!tasks.length) return 100;
  const weights = tasks.reduce((s, t) => s + configFor(t, roomId)!.factor, 0);
  // Zero-impact tasks weigh nothing: without any weight the room stays clean.
  if (!weights) return 100;
  return (
    100 -
    (tasks.reduce((s, t) => {
      // A recurring task is done from its creation baseline; a missing date
      // (legacy data before the backfill) counts as done now.
      const at =
        latest(state, t.id, roomId) ?? new Date(now).toISOString();
      const config = configFor(t, roomId)!;
      const frequency = config.frequencyDays! * DAY;
      const due = nextDue(at, config);
      return (
        s +
        Math.min(1, Math.max(0, (now - due) / frequency)) *
          config.factor
      );
    }, 0) /
      weights) *
      100
  );
}
export function houseScore(state: State, now = Date.now()) {
  const scores = state.rooms
    .filter((r) => !r.archived)
    .map((r) => roomScore(state, r.id, now))
    .filter((n): n is number => n !== null);
  return scores.length
    ? scores.reduce((a, b) => a + b, 0) / scores.length
    : null;
}
export function scoreStatus(score: number | null) {
  return score === null
    ? "unknown"
    : score >= 90
      ? "clean"
      : score >= 70
        ? "care"
        : score >= 40
          ? "dirty"
          : "late";
}
export type RankingPeriod = "day" | "week" | "month" | "year" | "12months";
export function periodKey(
  date: string,
  period: RankingPeriod,
  timezone: string,
) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(date));
  const get = (type: string) => p.find((x) => x.type === type)!.value;
  const day = `${get("year")}-${get("month")}-${get("day")}`;
  if (period === "day") return day;
  if (period === "year") return day.slice(0, 4);
  if (period === "month" || period === "12months") return day.slice(0, 7);
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// The rolling twelve-month window always includes the household's current
// calendar month and the eleven preceding months.
export function rollingMonthKeys(now = new Date(), timezone: string): string[] {
  const currentDay = periodKey(now.toISOString(), "day", timezone);
  const [year, month] = currentDay.split("-").map(Number);
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 12 + index, 1));
    return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}`;
  });
}

export function ranking(
  state: State,
  period: RankingPeriod,
  now = new Date().toISOString(),
) {
  const rollingMonths =
    period === "12months"
      ? new Set(rollingMonthKeys(new Date(now), state.timezone))
      : null;
  return state.members
    .map((m) => ({
      ...m,
      ...state.completions
        .filter(
          (c) =>
            active(c) &&
            c.performerId === m.id &&
            (rollingMonths
              ? rollingMonths.has(periodKey(c.performedAt, "month", state.timezone))
              : periodKey(c.performedAt, period, state.timezone) ===
                periodKey(now, period, state.timezone)),
        )
        .reduce(
          (s, c) => ({
            points: s.points + c.points,
            provisional:
              s.provisional + (c.status === "provisional" ? c.points : 0),
          }),
          { points: 0, provisional: 0 },
        ),
    }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}
export type PointsEvolution = {
  buckets: string[];
  members: (Member & { points: number[]; provisional: number[] })[];
};
const pad2 = (value: number) => String(value).padStart(2, "0");
function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
function hourKey(date: string, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(date));
  return `${periodKey(date, "day", timezone)}T${parts.find((part) => part.type === "hour")?.value ?? "00"}`;
}
// Cumulative active points per participant for the active calendar period.
// Day uses hourly buckets, Week/Month daily buckets, Year and rolling twelve
// months use monthly buckets.
export function pointsEvolution(
  state: State,
  period: RankingPeriod,
  now = new Date(),
): PointsEvolution {
  const currentDay = periodKey(now.toISOString(), "day", state.timezone);
  let buckets: string[];
  if (period === "day") {
    buckets = Array.from({ length: 24 }, (_, hour) => `${currentDay}T${pad2(hour)}`);
  } else if (period === "week") {
    const weekday = new Date(`${currentDay}T12:00:00Z`).getUTCDay();
    const monday = shiftDay(currentDay, -((weekday + 6) % 7));
    buckets = Array.from({ length: 7 }, (_, index) => shiftDay(monday, index));
  } else if (period === "month") {
    const [year, month] = currentDay.split("-").map(Number);
    const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    buckets = Array.from({ length: count }, (_, index) =>
      `${currentDay.slice(0, 7)}-${pad2(index + 1)}`,
    );
  } else if (period === "12months") {
    buckets = rollingMonthKeys(now, state.timezone);
  } else {
    buckets = Array.from({ length: 12 }, (_, index) =>
      `${currentDay.slice(0, 4)}-${pad2(index + 1)}`,
    );
  }
  const allowed = new Set(buckets);
  const keyFor = (date: string) =>
    period === "day"
      ? hourKey(date, state.timezone)
      : period === "year" || period === "12months"
        ? periodKey(date, "month", state.timezone)
        : periodKey(date, "day", state.timezone);
  const completions = state.completions.filter(
    (completion) =>
      active(completion) &&
      Date.parse(completion.performedAt) <= now.getTime() &&
      allowed.has(keyFor(completion.performedAt)),
  );
  return {
    buckets,
    members: state.members.map((member) => {
      const points = new Array<number>(buckets.length).fill(0);
      const provisional = new Array<number>(buckets.length).fill(0);
      let total = 0;
      let provisionalTotal = 0;
      buckets.forEach((bucket, index) => {
        completions
          .filter(
            (completion) =>
              completion.performerId === member.id &&
              keyFor(completion.performedAt) === bucket,
          )
          .forEach((completion) => {
            total += completion.points;
            if (completion.status === "provisional")
              provisionalTotal += completion.points;
          });
        points[index] = total;
        provisional[index] = provisionalTotal;
      });
      return { ...member, points, provisional };
    }),
  };
}
export function trophies(state: State, memberId: string) {
  const cs = state.completions.filter(
    (c) => c.status === "validated" && c.performerId === memberId,
  );
  return {
    firstTasks: [...new Set(cs.map((c) => c.taskId))],
    milestones: [
      5,
      10,
      20,
      50,
      100,
      ...Array.from(
        { length: Math.max(0, Math.floor(cs.length / 100) - 1) },
        (_, i) => (i + 2) * 100,
      ),
    ].filter((n) => cs.length >= n),
  };
}

export type TrophyEntry =
  | { kind: "first-task"; taskId: string }
  | { kind: "milestone"; milestone: number };

// Trophies are derived from validated completions, so the menu and the existing
// points/ranking calculations can never disagree about earned awards.
export function trophyEntries(state: State, memberId: string): TrophyEntry[] {
  const earned = trophies(state, memberId);
  return [
    ...earned.firstTasks.map((taskId) => ({ kind: "first-task", taskId }) as const),
    ...earned.milestones.map((milestone) => ({ kind: "milestone", milestone }) as const),
  ];
}
export function declare(
  state: State,
  input: {
    requestId: string;
    taskId: string;
    performerId: string;
    roomIds: string[];
    performedAt: string;
    minutes?: number;
    confirmDuplicate?: boolean;
  },
  now = new Date().toISOString(),
): State {
  if (state.completions.some((c) => c.requestId === input.requestId))
    return state;
  const task = state.tasks.find((t) => t.id === input.taskId);
  if (
    !task ||
    task.archived ||
    !state.members.some((m) => m.id === input.performerId) ||
    !input.roomIds.length ||
    new Set(input.roomIds).size !== input.roomIds.length ||
    input.roomIds.some(
      (id) =>
        !task.roomIds.includes(id) ||
        !state.rooms.some((r) => r.id === id && !r.archived),
    )
  )
    throw new Error("invalid_selection");
  if (
    !Number.isFinite(Date.parse(input.performedAt)) ||
    Date.parse(input.performedAt) > Date.parse(now)
  )
    throw new Error("invalid_date");
  const duplicate = state.completions.some(
    (c) =>
      active(c) &&
      c.taskId === task.id &&
      c.performedAt.slice(0, 16) === input.performedAt.slice(0, 16) &&
      c.roomIds.some((id) => input.roomIds.includes(id)),
  );
  if (duplicate && !input.confirmDuplicate) throw new Error("duplicate");
  const c: Completion = {
    ...input,
    id: crypto.randomUUID(),
    authorId: state.currentMemberId,
    createdAt: now,
    minutes: task.configs
      ? taskTotals(state, task, input.roomIds).minutes
      : input.minutes!,
    points: task.configs
      ? taskTotals(state, task, input.roomIds).points
      : Math.round(points(task.difficulty, input.minutes!)),
    ...(task.configs
      ? {
          roomDetails: input.roomIds.map((roomId) => ({
            ...configFor(task, roomId)!,
            roomId,
            points: points(
              configFor(task, roomId)!.difficulty,
              configFor(task, roomId)!.minutes,
            ),
          })),
        }
      : {}),
    status:
      input.performerId === state.currentMemberId ? "provisional" : "validated",
  };
  return { ...state, completions: [...state.completions, c] };
}
export function changeStatus(
  state: State,
  id: string,
  status: "validated" | "rejected" | "cancelled",
): State {
  const c = state.completions.find((c) => c.id === id),
    member = state.members.find((m) => m.id === state.currentMemberId)!;
  if (
    !c ||
    !active(c) ||
    !(member.role === "owner" || member.canManage === true || member.canValidate) ||
    (c.status === "provisional" &&
      c.authorId === member.id &&
      status !== "cancelled") ||
    (c.status === "validated" && status !== "cancelled") ||
    (c.status === "provisional" && status === "cancelled")
  )
    throw new Error("forbidden");
  return {
    ...state,
    completions: state.completions.map((c) =>
      c.id === id ? { ...c, status } : c,
    ),
  };
}
export function deleteCompletion(state: State, id: string): State {
  const completion = state.completions.find((entry) => entry.id === id);
  const member = state.members.find(
    (entry) => entry.id === state.currentMemberId,
  );
  if (
    !completion ||
    !member ||
    (completion.authorId !== member.id &&
      member.role !== "owner" &&
      member.canManage !== true)
  ) {
    throw new Error("forbidden");
  }
  return {
    ...state,
    completions: state.completions.filter((entry) => entry.id !== id),
  };
}
export function autoValidate(state: State, now = Date.now()): State {
  return {
    ...state,
    completions: state.completions.map((c) =>
      c.status === "provisional" && now - Date.parse(c.createdAt) >= 3 * DAY
        ? { ...c, status: "validated" }
        : c,
    ),
  };
}
export function initializeRoom(
  state: State,
  roomId: string,
  date = new Date().toISOString(),
): State {
  const member = state.members.find((m) => m.id === state.currentMemberId);
  if (member?.role !== "owner" && member?.canManage !== true)
    throw new Error("forbidden");
  const initial = { ...state.initial };
  state.tasks
    .filter(
      (t) =>
        !t.archived &&
        configFor(t, roomId)?.frequencyDays &&
        t.roomIds.includes(roomId),
    )
    .forEach((t) => {
      initial[`${t.id}:${roomId}`] = date;
    });
  return { ...state, initial };
}

export type TaskInput = Omit<
  Task,
  "id" | "name" | "sourceLanguage" | "revision"
> & {
  id?: string;
  language: "fr" | "en";
  name: string;
};

export function availableTasks(state: State, language: "fr" | "en"): Task[] {
  return state.tasks.filter(
    (task) => !task.archived && !!task.name[language]?.trim(),
  );
}

// Catalog-listed tasks: unlisted (ad hoc) declarations stay out until saved.
export function listedTasks(state: State, language: "fr" | "en"): Task[] {
  return availableTasks(state, language).filter((task) => !task.adhoc);
}
export function taskImportCopy(state: State, templateId: string): Task | undefined {
  return state.tasks.find(
    (task) => !task.archived && !task.securityReview && task.originTemplateId === templateId,
  );
}

export function canConfigureTasks(state: State): boolean {
  const member = state.members.find(
    (member) => member.id === state.currentMemberId,
  );
  return (
    member?.role === "owner" ||
    member?.canManage === true ||
    (member?.role === "adult" && state.canConfigureTasks === true)
  );
}
export function canManageHousehold(state: State): boolean {
  const member = state.members.find(
    (member) => member.id === state.currentMemberId,
  );
  return member?.role === "owner" || member?.canManage === true;
}
// Kept as a compatibility alias for older callers. Household administrators
// no longer exist; this now means household manager/responsible.
export function canAdministerHousehold(state: State): boolean {
  return canManageHousehold(state);
}

// One user-perceived character per icon: grapheme clusters keep emoji with
// variation selectors, joiners or skin-tone modifiers counting as one.
export function iconGraphemeCount(value: string): number {
  return [
    ...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value),
  ].length;
}

export function saveTask(state: State, input: TaskInput): State {
  if (!canConfigureTasks(state)) throw new Error("forbidden");
  if (input.icon !== undefined && !canManageHousehold(state))
    throw new Error("forbidden");
  if (
    input.icon !== undefined &&
    (typeof input.icon !== "string" ||
      !input.icon.trim() ||
      iconGraphemeCount(input.icon.trim()) > 1)
  )
    throw new Error("invalid_icon");
  if (
    !["fr", "en"].includes(input.language) ||
    typeof input.name !== "string" ||
    !input.name.trim() ||
    [...input.name.trim()].length > 120
  ) {
    throw new Error("invalid_task_name");
  }
  if (input.configs) Object.values(input.configs).forEach(validateConfig);
  points(input.difficulty, input.minutes);
  if (
    !Number.isInteger(input.factor) ||
    input.factor < 0 ||
    input.factor > 5 ||
    (input.frequencyDays !== null &&
      (!Number.isFinite(input.frequencyDays) ||
        input.frequencyDays <= 0 ||
        input.frequencyDays > 3650))
  ) {
    throw new Error("invalid_task_settings");
  }
  if (
    !Array.isArray(input.roomIds) ||
    (!input.configs && !input.roomIds.length) ||
    new Set(input.roomIds).size !== input.roomIds.length ||
    input.roomIds.some(
      (id) => !state.rooms.some((room) => room.id === id && !room.archived),
    )
  ) {
    throw new Error("invalid_rooms");
  }
  if (
    input.id !== undefined &&
    !state.tasks.some((task) => task.id === input.id)
  )
    throw new Error("task_not_found");
  const existing = state.tasks.find((task) => task.id === input.id);
  const renamed =
    !existing || existing.name[input.language] !== input.name.trim();
  const task: Task = {
    id: input.id ?? crypto.randomUUID(),
    name: renamed
      ? { [input.language]: input.name.trim() }
      : { ...existing!.name },
    sourceLanguage: renamed
      ? input.language
      : (existing!.sourceLanguage ?? "fr"),
    revision: renamed
      ? (existing?.revision ?? 0) + 1
      : (existing!.revision ?? 1),
    ...(input.icon !== undefined
      ? { icon: input.icon.trim() }
      : existing?.icon !== undefined && !existing.securityReview
        ? { icon: existing.icon }
        : {}),
    ...(existing?.originTemplateId && !existing.securityReview
      ? {
          originTemplateId: existing.originTemplateId,
          suggestedPresets: existing.suggestedPresets,
        }
      : {}),
    ...(input.configs
      ? { configs: structuredClone(input.configs), needsReview: false }
      : {}),
    roomIds: [...input.roomIds],
    difficulty: input.difficulty,
    minutes: input.minutes,
    frequencyDays: input.frequencyDays,
    factor: input.factor,
  };
  // A new recurring assignment counts as done at creation time, mirroring the
  // server action: the room score never waits for a first declaration.
  const initial = { ...state.initial };
  (task.configs ? Object.keys(task.configs) : task.roomIds).forEach((rid) => {
    if (
      configFor(task, rid)?.frequencyDays &&
      !initial[`${task.id}:${rid}`] &&
      !state.completions.some(
        (c) =>
          c.taskId === task.id &&
          ["provisional", "validated"].includes(c.status) &&
          c.roomIds.includes(rid),
      )
    )
      initial[`${task.id}:${rid}`] = new Date().toISOString();
  });
  return {
    ...state,
    tasks: input.id
      ? state.tasks.map((existing) =>
          existing.id === task.id ? task : existing,
        )
      : [...state.tasks, task],
    initial,
  };
}

export const activeRooms = (state: State) =>
  state.rooms.filter((room) => !room.archived);
export function roomNeed(state: State, roomId: string, now = Date.now()) {
  const needs = state.tasks
    .filter((task) => !task.archived && configFor(task, roomId))
    .map((task) => roomTaskNeed(state, task, roomId, now));
  return needs.length ? Math.max(...needs) : 0;
}
export function roomsByNecessity(state: State, now = Date.now()) {
  return activeRooms(state).sort(
    (a, b) =>
      (roomScore(state, a.id, now) ?? -1) -
        (roomScore(state, b.id, now) ?? -1) ||
      roomNeed(state, b.id, now) - roomNeed(state, a.id, now) ||
      String(a.name.fr ?? "").localeCompare(String(b.name.fr ?? "")),
  );
}
export function configFor(task: Task, roomId: string): TaskConfig | undefined {
  if (task.configs) return task.configs[roomId];
  if (!task.roomIds.includes(roomId)) return undefined;
  const n = task.roomIds.length,
    index = task.roomIds.indexOf(roomId);
  const duration = Math.max(task.minutes, n);
  return {
    minutes: Math.floor(duration / n) + (index < duration % n ? 1 : 0),
    difficulty: task.difficulty,
    frequencyDays: task.frequencyDays,
    frequencyMode: task.frequencyMode,
    frequencyCount: task.frequencyCount,
    factor: task.factor,
  };
}
// Inverse mapping of a canonical day value to the editor mode and count.
export function frequencyModeOf(days: number | null): {
  mode: FrequencyMode;
  count: number;
} {
  if (days === null) return { mode: "one-off", count: 1 };
  if (days === 1) return { mode: "daily", count: 1 };
  if (days > 0 && days < 1) return { mode: "daily", count: Math.round(1 / days) };
  if (days === 7) return { mode: "weekly", count: 1 };
  if (days === 30) return { mode: "monthly", count: 1 };
  if (days === 365) return { mode: "yearly", count: 1 };
  return { mode: "other", count: days };
}
// Next due date of a recurring assignment. Monthly and yearly single counts
// use calendar periods (one real month/year), not 30/365-day approximations.
export function nextDue(from: string, config: TaskConfig): number {
  const days = config.frequencyDays;
  if (!days || days <= 0) return Date.parse(from);
  const { mode, count } =
    config.frequencyMode && config.frequencyMode !== "one-off"
      ? { mode: config.frequencyMode, count: config.frequencyCount || 1 }
      : frequencyModeOf(days);
  const base = Date.parse(from);
  // Calendar periods clamp to the target month's last day (Jan 31 + 1 month
  // stays on Feb 28/29 instead of overflowing into March).
  if (mode === "monthly" && count === 1) {
    const due = new Date(base),
      day = due.getDate();
    due.setMonth(due.getMonth() + 1);
    if (due.getDate() !== day) due.setDate(0);
    return due.getTime();
  }
  if (mode === "yearly" && count === 1) {
    const due = new Date(base),
      day = due.getDate();
    due.setFullYear(due.getFullYear() + 1);
    if (due.getDate() !== day) due.setDate(0);
    return due.getTime();
  }
  return base + days * DAY;
}
// The need of one task/room assignment grows from 0 % just after a completion
// to 100 % at its next due date. Overdue assignments stay at 100 %. One-off
// tasks need execution once and are done after their latest active completion.
export function roomTaskNeed(
  state: State,
  task: Task,
  roomId: string,
  now = Date.now(),
): number {
  const config = configFor(task, roomId);
  if (!config) return 0;
  const at = latest(state, task.id, roomId);
  if (!config.frequencyDays) return at ? 0 : 100;
  if (!at) return 100;
  const from = Date.parse(at);
  const period = Math.max(1, nextDue(at, config) - from);
  return Math.min(100, Math.max(0, ((now - from) / period) * 100));
}
export function taskDueDate(
  state: State,
  task: Task,
  roomId: string,
): number | null {
  const config = configFor(task, roomId);
  const at = latest(state, task.id, roomId);
  // One-off tasks have no next due date: never present the completion date as
  // an échéance. Only recurring assignments carry a due date.
  return config && config.frequencyDays && at ? nextDue(at, config) : null;
}
export function configuredRooms(state: State, task: Task): Room[] {
  return activeRooms(state).filter((room) => !!configFor(task, room.id));
}
// A task's own cleanliness follows its most urgent configured room: 100 %
// just after a completion there, down to 0 % at its due date. One-off tasks
// read 100 % once done and 0 % until then. Room scores stay on the room cards.
export function taskCleanliness(
  state: State,
  task: Task,
  now = Date.now(),
): number {
  return 100 - taskNeed(state, task, now);
}
// A multi-room task is as urgent as its most urgent room: declaring it can
// address that room immediately. The due-date tie-breaker is handled by the UI.
export function taskNeed(state: State, task: Task, now = Date.now()): number {
  const needs = configuredRooms(state, task).map((room) =>
    roomTaskNeed(state, task, room.id, now),
  );
  return needs.length ? Math.max(...needs) : 0;
}
export function taskTotals(
  state: State,
  task: Task,
  ids = configuredRooms(state, task).map((r) => r.id),
) {
  const sum = ids.reduce(
    (total, id) => {
      const c = configFor(task, id);
      if (!c || !activeRooms(state).some((r) => r.id === id))
        throw new Error("invalid_rooms");
      return {
        minutes: total.minutes + c.minutes,
        points: total.points + Math.round(points(c.difficulty, c.minutes) * 10),
      };
    },
    { minutes: 0, points: 0 },
  );
  return { ...sum, points: Math.round(sum.points / 10) };
}
export function validateConfig(c: TaskConfig) {
  points(c.difficulty, c.minutes);
  if (
    !Number.isInteger(c.factor) ||
    c.factor < 0 ||
    c.factor > 5 ||
    (c.frequencyDays !== null &&
      (!Number.isFinite(c.frequencyDays) ||
        c.frequencyDays <= 0 ||
        c.frequencyDays > 3650))
  )
    throw new Error("invalid_task_settings");
}

export function suggestedRoomTasks(
  state: State,
  roomId: string,
  language: "fr" | "en",
): Task[] {
  const room = activeRooms(state).find((room) => room.id === roomId);
  if (!room) return [];
  return availableTasks(state, language).filter(
    (task) =>
      !configFor(task, roomId) &&
      !!task.suggestedPresets?.[room.type || "custom"],
  );
}
