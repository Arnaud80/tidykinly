import { accountCopy, accountPage, accountDialog, type ProfileDraft } from "./account.ts";
import "./ui/account.css";
import type { User } from "@supabase/supabase-js";
import { appVersion } from "./version.ts";
import "./style.css";
import { cleanRecoveryReturn, recoveryRedirect } from "./password-recovery.ts";
import { rememberOAuthFlow, consumeOAuthReturn } from "./oauth.ts";
import { enableSignupTrace } from "./signup-trace.ts";
import {
  taskCatalog,
  siteAdministration,
  bindTaskPicker,
  taskEditor,
  readTaskInput,
  bindConfigForm,
  readConfig,
  templateEditor,
  roomSuggestions,
} from "./catalog.ts";
import { roomSettings, roomEditor, roomTypeEditor } from "./rooms.ts";
import { roomCopy } from "./task-copy.ts";
import { taskCatalogAction } from "./api.ts";
import {
  activeRooms,
  suggestedRoomTasks,
  configuredRooms,
  configFor,
  taskTotals,
  taskImportCopy,
  roomPoints,
  roomPointTenths,
  type Catalog,
  availableTasks,
  listedTasks,
  canConfigureTasks,
  canManageHousehold,
  houseScore,
  latest,
  nextDue,
  ranking,
  roomsByNecessity,
  roomScore,
  roomTaskNeed,
  taskDueDate,
  taskNeed,
  taskCleanliness,
  scoreStatus,
  trophies,
  trophyEntries,
  type State,
  type Task,
  type RankingPeriod,
} from "./domain.ts";
import { escapeHtml as esc } from "./html.ts";
import { legalPage, legalFooter, isLegalPage, publicHome } from "./public.ts";
import {
  companion,
  roomCleanliness,
  motionButton,
} from "./ui/cleanliness.ts";
import { taskActionCard } from "./ui/task-action.ts";
import { pointsChart, bindPointsChart } from "./ui/points-chart.ts";
import { iconPicker, type IconKind } from "./ui/icon-picker.ts";
import { iconValueChanged } from "./ui/icon-field.ts";
import { cleanlinessCopy } from "./ui/cleanliness-copy.ts";
import { foldToggle } from "./ui/fold.ts";
import { messages, type Lang } from "./i18n.ts";
import {
  recoveryAuth,
  recoveryReturn,
  environment,
  loadHousehold,
  mutate,
  switchHousehold,
  supabase,
  invitationAction,
  invitationRecipient,
  sendInvitation,
  saveNotificationLanguage,
  type Invitation,
} from "./api.ts";
import { NotificationCenter } from "./ui/notifications.ts";
import { ActivationBanners } from "./ui/activation-banners.ts";
const app = document.querySelector<HTMLDivElement>("#app")!;
let lang: Lang = localStorage.getItem("tidykinly.lang") === "en" ? "en" : "fr";
let recoveryActive = recoveryReturn.active;
let recoveryReady = false;
let recoveryAccountEmail = "";
let recoveryPending = false;
if (recoveryActive) {
  lang = recoveryReturn.language;
  localStorage.setItem("tidykinly.lang", lang);
  window.history.replaceState(
    null,
    "",
    cleanRecoveryReturn(new URL(location.href)),
  );
}
let authenticated = false;
let householdFailed = false;
let invitations: Invitation[] = [];
let catalog: Catalog | null = null;
let accountIdentity: User | null = null;
let accountDraft: ProfileDraft | null = null;
let adminMode=false;
let accountPending=false;
let focusOrigin: { attribute: string; value: string } | null = null;
document.addEventListener(
  "click",
  (event) => {
    const button = (event.target as HTMLElement).closest("button");
    if (!button || button.closest("dialog")) return;
    for (const attribute of [
      "data-open",
      "data-task",
      "data-room",
      "data-edit-task",
      "data-edit-room",
      "data-import-template",
      "data-edit-template",
      "data-edit-room-type",
      "data-toggle-room-type",
      "data-correct-completion",
      "data-delete-completion",
      "data-manager-member",
    ]) {
      if (button.hasAttribute(attribute)) {
        focusOrigin = { attribute, value: button.getAttribute(attribute)! };
        break;
      }
    }
  },
  true,
);
let declarationDetails: { date?: string; performerId?: string } = {};
let editingRoomType = "";
let iconPickerOpen = false;
let editingTemplateId = "",
  editingRoomId = "",
  selectedRoom = "",
  expandedRoomId = "",
  editingCompletionId = "";
async function refreshCatalog() {
  try {
    catalog = await taskCatalogAction();
  } catch {
    catalog = null;
  }
}
let wantsInvitation = false;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let motionPaused = reducedMotion.matches;
let invitedEmail = "";
let invitationName = "";
let invitationCanConfirm = false;
let invitationLookup: Promise<void> | null = null;
async function resolveInvitation() {
  if (!pendingInvite) return;
  invitationLookup ??= invitationRecipient(pendingInvite)
    .then((recipient) => {
      invitedEmail = recipient.email;
      invitationCanConfirm = recipient.canConfirm;
    })
    .catch(() => {
      invitationLookup = null;
    });
  await invitationLookup;
}
let invitationError = "";
const inviteFragment = new URLSearchParams(location.hash.slice(1)).get(
  "invite",
);
if (inviteFragment && /^[a-f0-9]{32}$/i.test(inviteFragment)) {
  localStorage.setItem("tidykinly.invitation", inviteFragment.toLowerCase());
  window.history.replaceState(null, "", location.pathname + location.search);
}
let pendingInvite = localStorage.getItem("tidykinly.invitation") || "";
function emptyState(): State {
  return {
    householdId: "",
    name: "",
    timezone: "Europe/Paris",
    currentMemberId: "",
    members: [],
    rooms: [],
    tasks: [],
    initial: {},
    completions: [],
  };
}
let state: State = emptyState(),
  live = false,
  page = "home",
  period: RankingPeriod = "week",
  modal = "",
  selectedTask = "",
  editingTaskId = "",
  notice = "",
  busy = false,
  duplicate = false,
  rejectingId = "";
// Delete confirmation: the item waiting for the design-system dialog.
let pendingArchive: {
  kind: "room-archive" | "task-archive" | "template-archive" | "completion-delete";
  id: string;
  name: string;
} | null = null;
// History and trophies share the same member filter: "me" first, then any id.
let historyMember = "me";
let trophiesMember = "me";
// Collapsed settings sections survive re-renders within the session.
const expandedSections = new Set<string>();
// The email address waiting for confirmation after a signup.
let signupEmail = "";
// Retire the browser-only household without importing it into any connected account.
localStorage.removeItem("tidykinly.demo.v1");
const t = (key: keyof typeof messages.fr) => messages[lang][key];
const rawLabel = (o: { fr?: string; en?: string }) =>
  o[lang] ?? t("awaitingTranslation");
const label = (o: { fr?: string; en?: string }) => esc(rawLabel(o));
// Tasks never inherit a room's icon: each task and each room keeps its own.
const taskIcon = (task: Task) => task.icon || "🧹";
const user = () => state.members.find((m) => m.id === state.currentMemberId)!;
const owner = () => user()?.role === "owner";
const householdManager = () => canManageHousehold(state);
const dateText = (d: string) =>
  new Intl.DateTimeFormat(lang, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: state.timezone,
  }).format(new Date(d));
const status = (score: number | null) =>
  `<span class="status ${scoreStatus(score)}">${t(scoreStatus(score))}</span>`;
const icon: Record<string, string> = {
  home: "⌂",
  tasks: "✓",
  ranking: "♜",
  history: "◷",
  trophies: "🏆",
  settings: "⚙",
  account: "♙",
  "admin-templates": "☷",
  "admin-rooms": "▦",
};
function persist(next: State) {
  state = next;
}
const notifications = new NotificationCenter({
  lang: () => lang,
  state: () => state,
  live: () => live,
  render: () => render(),
  navigate: (nextPage) => {
    page = nextPage;
    modal = "";
    notice = "";
    accountDraft = null;
    adminMode = false;
  },
  openDeclare: () => {
    page = "home";
    modal = "declare";
    selectedRoom = "";
    editingCompletionId = "";
    declarationDetails = {};
    duplicate = false;
    selectedTask = availableTasks(state, lang)[0]?.id || "";
    render();
  },
  switchHousehold: async (householdId) => {
    persist(await switchHousehold(householdId));
    await refreshCatalog();
  },
  requireAuth: () => {
    page = "home";
    modal = "auth";
  },
  languageChanged: (language) => {
    lang = language;
    localStorage.setItem("tidykinly.lang", language);
  },
});
const activationBanners = new ActivationBanners({
  lang: () => lang,
  live: () => live,
  render: () => render(),
  notify: (message) => {
    notice = message;
    render();
  },
});
async function action(name: string, payload: unknown) {
  if (busy || !live) return;
  busy = true;
  try {
    persist(await mutate(name, payload));
    notice = name === "completion-delete" ? t("deleted") : t("saved");
    modal = "";
    render();
  } catch (e) {
    notice =
      e instanceof Error && e.message.includes("duplicate")
        ? t("duplicate")
        : t("error");
    render();
  } finally {
    busy = false;
  }
}
function board() {
  const rows = ranking(state, period);
  return `<section class="card leaderboard"><div class="eyebrow">${t("family")}</div><h2>${t("thisWeek")} <span class="sun">✺</span></h2><div class="segments">${(["day", "week", "month", "12months"] as const).map((p) => `<button data-period="${p}" aria-pressed="${period === p}" class="${period === p ? "active" : ""}">${t(p)}</button>`).join("")}</div>${rows.map((m, i) => `<div class="rank-row"><span class="rank-number">${i + 1}</span><span class="avatar avatar-${i}">${esc(m.avatar)}</span><div><strong>${esc(m.name)}</strong>${m.provisional ? `<small>${m.provisional} ${t("points")} · ${t("provisional").split(" · ")[0]}</small>` : ""}</div><span class="points">${m.points} <small>pts</small></span></div>`).join("")}${rows.every((m) => m.points === 0) ? `<div class="team-note">🌿 ${t("empty")}</div>` : ""}</section>`;
}
function taskIsDue(task: Task, roomId: string, now: number) {
  const at = latest(state, task.id, roomId);
  const config = configFor(task, roomId);
  return (
    !at ||
    (!!config?.frequencyDays && nextDue(at, config) <= now)
  );
}
function tasks() {
  const now = Date.now();
  return listedTasks(state, lang)
    .filter((task) => configuredRooms(state, task).length)
    .map((task) => {
      const roomIds = configuredRooms(state, task).map((r) => r.id);
      const total = taskTotals(state, task);
      const due = roomIds.filter((id) => taskIsDue(task, id, now));
      return {
        task,
        roomIds,
        total,
        due,
        need: taskNeed(state, task, now),
        // The task's own cleanliness, driven by its most urgent room.
        cleanliness: taskCleanliness(state, task, now),
        dueAt: Math.min(
          ...roomIds.map((id) => taskDueDate(state, task, id) ?? 0),
        ),
      };
    })
    .sort(
      (a, b) =>
        b.need - a.need ||
        a.dueAt - b.dueAt ||
        String(a.task.name[lang] ?? "").localeCompare(
          String(b.task.name[lang] ?? ""),
        ),
    )
    .map(({ task, roomIds, total, due, cleanliness }) => {
      return taskActionCard({
        id: task.id,
        name: rawLabel(task.name),
        subtitle: `${roomIds.map((id) => rawLabel(state.rooms.find((r) => r.id === id)!.name)).join(" · ")} · ${total.minutes} min`,
        icon: taskIcon(task),
        due: due.length > 0,
        cleanliness,
        lang,
        points: `${total.points} pts`,
      });
    })
    .join("");
}
function roomDetails(roomId: string) {
  const now = Date.now();
  const roomTasks = listedTasks(state, lang)
    .filter((task) =>
      configuredRooms(state, task).some((room) => room.id === roomId),
    )
    .map((task) => ({
      task,
      need: roomTaskNeed(state, task, roomId, now),
      dueDate: taskDueDate(state, task, roomId),
      isDue: taskIsDue(task, roomId, now),
      recurring: !!configFor(task, roomId)?.frequencyDays,
    }))
    .sort(
      (a, b) =>
        b.need - a.need ||
        (a.dueDate ?? 0) - (b.dueDate ?? 0) ||
        String(a.task.name[lang] ?? "").localeCompare(
          String(b.task.name[lang] ?? ""),
        ),
    );
  const list = roomTasks.length
    ? `<ul class="room-tasks room-task-details">${roomTasks
        .map(
          ({ task, need, dueDate, isDue, recurring }) =>
            `<li class="room-task-item">${taskActionCard({
              id: task.id,
              name: rawLabel(task.name),
              // One-off tasks have no échéance: never show the completion date.
              subtitle: recurring
                ? dueDate === null
                  ? t("unknown")
                  : `${t("dueDate")} : ${dateText(new Date(dueDate).toISOString())}`
                : "",
              icon: taskIcon(task),
              due: isDue,
              // The card shows the task's own cleanliness in this room, not
              // the room score shared by every task of the room.
              cleanliness: 100 - need,
              lang,
              roomId,
            })}</li>`,
        )
        .join("")}</ul>`
    : `<p class="muted">${t("noRoomTasks")}</p>`;
  return `${list}${householdManager() ? `<div class="room-initialize"><p class="muted">${t("initHelp")}</p><button class="primary" data-initialize="${esc(roomId)}">${t("initialize")}</button></div>` : ""}`;
}
function home() {
  const rooms = roomsByNecessity(state),
    score = houseScore(state);
  return `<header class="hero"><div><h1>${t("hello")} ${esc(user().name)}</h1></div><button class="primary" data-open="declare">＋ ${t("declare")}</button></header><div class="dashboard"><div>${companion(score, lang)}<section aria-labelledby="rooms-heading"><h2 id="rooms-heading">${cleanlinessCopy[lang].rooms}</h2><div class="cleanliness-rooms">${rooms.map((r) => roomCleanliness(r, roomScore(state, r.id), lang, { expanded: expandedRoomId === r.id, details: expandedRoomId === r.id ? roomDetails(r.id) : "" })).join("")}</div></section></div>${board()}</div>`;
}
function historyEntries() {
  // "all" shows the whole household history; otherwise filter by performer.
  const entries = [...state.completions]
    .filter((c) => historyMember === "all" || c.performerId === (historyMember === "me" ? state.currentMemberId : historyMember))
    .sort(
      (a, b) =>
        b.performedAt.localeCompare(a.performedAt) ||
        b.createdAt.localeCompare(a.createdAt),
    );
  const allowed = householdManager() || user().canValidate;
  return entries
    .map((c) => {
      const task = state.tasks.find((t) => t.id === c.taskId)!;
      return `<article class="card history-entry" data-performed-at="${esc(c.performedAt)}"><div><h3>${task ? `${esc(taskIcon(task))} ${label(task.name)}` : ""}</h3><p>${t("for")} <strong>${esc(state.members.find((m) => m.id === c.performerId)?.name)}</strong> · ${t("by")} ${esc(state.members.find((m) => m.id === c.authorId)?.name)}</p><small>${esc(dateText(c.performedAt))} · ${c.minutes} min · ${c.roomIds.map((id) => label(state.rooms.find((r) => r.id === id)!.name)).join(", ")}</small></div><div><span class="points">${c.points} pts</span><p class="status">${t(c.status)}</p>${c.status === "rejected" && c.rejectedReason ? `<p class="muted refusal-reason">${t("reasonLabel")} : ${esc(c.rejectedReason)}</p>` : ""}${allowed && c.status === "provisional" && c.authorId !== user().id ? `<button data-status="validated" data-id="${c.id}">${t("validate")}</button><button data-reject-completion="${c.id}">${t("reject")}</button><button data-correct-completion="${c.id}">${roomCopy[lang].correct}</button>` : ""}${c.status === "provisional" && c.authorId === user().id ? `<button data-correct-completion="${c.id}">${roomCopy[lang].correct}</button>` : ""}${allowed && c.status === "validated" ? `<button data-status="cancelled" data-id="${c.id}">${t("undo")}</button>` : ""}${(c.authorId === user().id || householdManager()) ? `<button class="danger" data-delete-completion="${c.id}">${t("deleteCompletion")}</button>` : ""}</div></article>`;
    })
    .join("");
}
function history() {
  const others = state.members.filter((m) => m.id !== state.currentMemberId);
  return `<h1>${t("history")}</h1><label class="history-filter">${t("task")}<select id="history-member">${`<option value="all" ${historyMember === "all" ? "selected" : ""}>${t("allMembers")}</option><option value="me" ${historyMember === "me" ? "selected" : ""}>${t("myTasks")}</option>`}${others
    .map(
      (m) =>
        `<option value="${esc(m.id)}" ${historyMember === m.id ? "selected" : ""}>${esc(m.name)}</option>`,
    )
    .join("")}</select></label><div class="history-list" id="history-list">${
    state.completions.length
      ? historyEntries() || `<p class="card">${t("empty")}</p>`
      : `<p class="card">${t("noHistory")}</p>`
  }</div>`;
}
function trophiesPage() {
  const others = state.members.filter((m) => m.id !== state.currentMemberId);
  const selectedId =
    trophiesMember === "me" ? state.currentMemberId : trophiesMember;
  const selected =
    trophiesMember === "all"
      ? state.members
      : state.members.filter((member) => member.id === selectedId);
  const cards = selected
    .map((member) => {
      const entries = trophyEntries(state, member.id);
      const firstTasks = entries.filter(
        (entry) => entry.kind === "first-task",
      );
      const milestones = entries.filter(
        (entry) => entry.kind === "milestone",
      );
      return `<section class="card trophy-member"><div class="member"><span class="avatar">${esc(member.avatar)}</span><strong>${esc(member.name)}</strong><small>${entries.length} ${t("trophies")}</small></div>${entries.length ? `<ul class="trophy-list">${firstTasks
        .map((entry) => {
          if (entry.kind !== "first-task") return "";
          const task = state.tasks.find((item) => item.id === entry.taskId);
          return `<li><span aria-hidden="true">🏅</span><div><strong>${task ? label(task.name) : esc(t("unknownTask"))}</strong><small>${t("firstTaskTrophy")}</small></div></li>`;
        })
        .join("")}${milestones
        .map((entry) => {
          if (entry.kind !== "milestone") return "";
          return `<li><span aria-hidden="true">🏆</span><div><strong>${esc(t("milestoneTrophy").replace("{count}", String(entry.milestone)))}</strong><small>${t("validatedTasks")}</small></div></li>`;
        })
        .join("")}</ul>` : `<p class="muted">${t("noTrophies")}</p>`}</section>`;
    })
    .join("");
  return `<h1>${t("trophiesTitle")}</h1><label class="history-filter">${t("memberFilter")}<select id="trophies-member"><option value="all" ${trophiesMember === "all" ? "selected" : ""}>${t("allMembers")}</option><option value="me" ${trophiesMember === "me" ? "selected" : ""}>${t("myTrophies")}</option>${others
    .map(
      (m) =>
        `<option value="${esc(m.id)}" ${trophiesMember === m.id ? "selected" : ""}>${esc(m.name)}</option>`,
    )
    .join("")}</select></label><div class="trophies-list">${cards || `<p class="card">${t("noTrophies")}</p>`}</div>`;
}

// In-app notification: refused declarations of the current member that are
// newer than the member's acknowledgment timestamp stay visible until acked.
function refusalNotices() {
  if (!live) return "";
  const seen = user()?.rejectedSeenAt;
  const refused = state.completions.filter(
    (c) =>
      c.status === "rejected" &&
      c.authorId === state.currentMemberId &&
      (!seen || (c.rejectedAt ?? "") > seen),
  );
  if (!refused.length) return "";
  return `<div id="refusals" aria-label="${t("refusedNotice")}">${refused
    .map((c) => {
      const task = state.tasks.find((t) => t.id === c.taskId);
      const rejector = state.members.find((m) => m.id === c.rejectedById)?.name;
      return `<div class="notice refusal"><div><p><strong>${t("refusedNotice")}</strong> ${task ? `${esc(taskIcon(task))} ${label(task.name)}` : ""}${rejector ? ` · ${t("refusedBy")} ${esc(rejector)}` : ""}</p>${c.rejectedReason ? `<p class="refusal-reason">« ${esc(c.rejectedReason)} »</p>` : ""}</div><button id="reject-ack">${t("markSeen")}</button></div>`;
    })
    .join("")}</div>`;
}
function invitationSettings() {
  if (!live || !owner()) return "";
  return `<section class="card settings-card"><div class="catalog-heading"><h2>${t("invitations")}</h2>${foldToggle("fold-invitations", t("invitations"))}</div><div id="fold-invitations" class="fold-body"><p>${t("invitationHelp")}</p><form id="invite-form"><label>${t("email")}<input name="email" type="email" maxlength="254" autocomplete="email" required></label><button class="primary" type="submit">${t("sendInvitation")}</button></form><div class="dialog-actions"><button id="refresh-invitations">${t("refreshInvitations")}</button></div><div id="invitation-results">${invitationResults()}</div></div></section>`;
}
function invitationResults() {
  return `${invitationError ? `<p role="alert">${esc(invitationError)}</p>` : ""}<ul class="invitation-list">${invitations.map((i) => `<li><strong>${esc(i.email)}</strong><small>${esc(dateText(i.expiresAt))} · ${i.accepted ? t("invitationAccepted") : i.revoked ? t("invitationRevoked") : Date.parse(i.expiresAt) <= Date.now() ? t("invitationExpired") : t("invitationPending")}</small>${!i.revoked && !i.accepted && Date.parse(i.expiresAt) > Date.now() ? `<button data-revoke-invitation="${i.id}">${t("revokeInvitation")}</button>` : ""}</li>`).join("")}</ul>`;
}
// Refresh results only: background responses must not detach open editors or settings fields.
async function refreshInvitationResults() {
  await refreshInvitations();
  const results = document.querySelector("#invitation-results");
  if (results && live && owner()) results.innerHTML = invitationResults();
}
async function refreshInvitations() {
  try {
    invitations = await invitationAction<Invitation[]>("list");
    invitationError = "";
  } catch {
    invitationError = t("invitationLoadError");
  }
}
function setupBody() {
  if (pendingInvite)
    return `<h2>${t("joinHousehold")}</h2><form id="join-form"><label for="invitation-name">${t("yourName")}<input id="invitation-name" name="name" value="${esc(invitationName)}" maxlength="60" autocomplete="given-name" required></label><p id="join-error" role="alert">${esc(invitationError)}</p><div class="dialog-actions"><button type="button" id="discard-invitation">${t("discardInvitation")}</button><button class="primary" type="submit">${t("joinHousehold")}</button></div></form>`;
  // Already onboarded: the household menu opens this dialog to join another
  // household, and to create one while the account still owns none.
  if (live && state.households) {
    const owns = state.households.some((h) => h.role === "owner");
    return `<h2>${t("households")}</h2><div class="onboarding-options">${owns ? "" : `<section><h3>${t("newHousehold")}</h3><form id="setup-form"><label>${t("householdName")}<input name="householdName" maxlength="80" required></label><label>${t("yourName")}<input name="name" maxlength="60" required></label><button class="primary">${t("setup")}</button></form></section>`}<section><h3>${t("joinHousehold")}</h3><p>${t("joinHelp")}</p><form id="join-form"><label>${t("yourName")}<input name="name" maxlength="60" required></label><label>${t("invitationLink")}<input name="token" type="url" value="${pendingInvite ? esc(`${location.origin}/#invite=${pendingInvite}`) : ""}" maxlength="500" autocomplete="off" required></label><p id="join-error" role="alert"></p><button class="primary" type="submit">${t("joinHousehold")}</button></form></section></div>`;
  }
  return `<h2>${t("onboarding")}</h2><p>${t("onboardingHelp")}</p>${pendingInvite || wantsInvitation ? `<p>${t("invitationReceived")}</p>` : ""}<div class="onboarding-options"><section><h3>${t("newHousehold")}</h3><form id="setup-form"><label>${t("householdName")}<input name="householdName" maxlength="80" required></label><label>${t("yourName")}<input name="name" maxlength="60" required></label><button class="primary">${t("setup")}</button></form></section><section><h3>${t("joinHousehold")}</h3><p>${t("joinHelp")}</p><form id="join-form"><label>${t("yourName")}<input name="name" maxlength="60" required></label><label>${t("invitationLink")}<input name="token" type="url" value="${pendingInvite ? esc(`${location.origin}/#invite=${pendingInvite}`) : ""}" maxlength="500" autocomplete="off" required></label><p id="join-error" role="alert"></p><button class="primary" type="submit">${t("joinHousehold")}</button></form></section></div>`;
}
// The topbar household name becomes a switcher once the account holds several
// households or may create/join one; plain label otherwise (demo, admin).
function householdSwitcher() {
  if (adminMode)
    return `<span class="household">${accountCopy[lang].admin}</span>`;
  if (!state.households?.length)
    return `<span class="household">${esc(state.name)}</span>`;
  const owns = state.households.some((h) => h.role === "owner");
  return `<details class="household-switcher"><summary class="household" aria-haspopup="menu">${esc(state.name)}<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary><div class="household-menu" role="menu" aria-label="${t("households")}">${state.households.map((h) => `<button role="menuitem" data-switch-household="${h.householdId}"${h.householdId === state.householdId ? ' class="active" aria-current="true"' : ""}>${esc(h.name)}</button>`).join("")}${owns ? "" : `<button role="menuitem" data-open="setup">${t("newHousehold")}</button>`}<button role="menuitem" data-open="setup">${t("joinHousehold")}</button></div></details>`;
}
function householdManagerSettings() {
  if (!householdManager()) return "";
  const eligible = state.members.filter(
    (member) => member.role === "adult" && member.accountLinked,
  );
  return `<section class="card settings-card" aria-labelledby="household-managers-heading"><div class="catalog-heading"><h2 id="household-managers-heading">${t("householdManagers")}</h2>${foldToggle("fold-household-managers", t("householdManagers"))}</div><div id="fold-household-managers" class="fold-body"><p>${t("householdManagerHelp")}</p>${eligible.length ? `<div class="manager-member-list">${eligible.map((member) => `<div class="member"><span class="avatar">${esc(member.avatar)}</span><strong>${esc(member.name)}</strong>${member.canManage ? `<small>${t("manager")}</small>` : ""}<button type="button" data-manager-member="${esc(member.id)}" data-manager-value="${member.canManage ? "false" : "true"}">${member.canManage ? t("revokeManager") : t("makeManager")}</button></div>`).join("")}</div>` : `<p class="muted">${t("noManagerEligible")}</p>`}</div></section>`;
}
function settings() {
  return `<h1>${t("settings")}</h1>${invitationSettings()}${householdManagerSettings()}${roomSettings(state, lang)}${taskCatalog(state, lang, catalog)}<section class="card settings-card"><div class="catalog-heading"><h2>${t("family")}</h2>${foldToggle("fold-family", t("family"))}</div><div id="fold-family" class="fold-body">${state.members.map((m) => `<div class="member"><span class="avatar">${esc(m.avatar)}</span><strong>${esc(m.name)}</strong><small>${t("trophies")}: ${trophies(state, m.id).firstTasks.length + trophies(state, m.id).milestones.length}</small></div>`).join("")}${owner() ? `<form id="member-form"><label>${t("memberName")}<input name="name" maxlength="60" required></label><label><select name="role"><option value="child">${t("child")}</option><option value="adult">${t("adult")}</option></select></label><button class="primary">${t("addMember")}</button></form>` : ""}</div></section>`;
}
function accountPrivacyLink() {
  const label =
    lang === "fr"
      ? "Confidentialité et données personnelles"
      : "Privacy and personal data";
  const hint =
    lang === "fr" ? "s’ouvre dans un nouvel onglet" : "opens in a new tab";
  return `<a href="#privacy" target="_blank" rel="noopener">${label}<span class="sr-only"> — ${hint}</span></a>`;
}
function passwordVisibilityIcon(visible: boolean) {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${visible ? '<path d="m3 3 18 18"/>' : ""}</svg>`;
}
function passwordField(
  id: string,
  name: string,
  labelKey: "password" | "confirmPassword" | "newPassword",
  signup: boolean,
) {
  return `<div class="password-field"><label for="${id}">${t(labelKey)}</label><div class="password-control"><input id="${id}" type="password" name="${name}" minlength="8" required autocomplete="${signup ? "new-password" : "current-password"}"${id.startsWith("recovery-") ? ' aria-describedby="recovery-help password-error"' : labelKey === "confirmPassword" ? ' aria-describedby="password-error"' : ""}><button type="button" class="password-toggle" data-password-toggle aria-controls="${id}" aria-pressed="false" aria-label="${t("show")}: ${t(labelKey)}">${passwordVisibilityIcon(false)}</button></div></div>`;
}
function dialog() {
  if (
    !modal ||
    (!live &&
      ![
        "auth",
        "signup",
        "invitation-auth",
        "setup",
        "recovery-request",
        "recovery-sent",
        "recovery-reset",
        "recovery-expired",
        "recovery-success",
        "declare-adhoc",
        "signup-sent",
      ].includes(modal))
  )
    return "";
  let body = "";
  if (modal.startsWith("account-")) {
    body=accountDialog(modal,accountIdentity,lang);
  } else if (modal.startsWith("recovery-")) {
    const back = `<button type="button" class="text-button recovery-back" data-recovery-back>${t("recoveryBack")}</button>`;
    if (modal === "recovery-request")
      body = `<h2>${t("forgotPassword")}</h2>${!supabase ? `<p>${t("authMissing")}</p>` : `<form id="recovery-form" data-intent="recovery-request" data-language="${lang}"><label for="recovery-email">${t("email")}<input id="recovery-email" name="email" type="email" required autocomplete="username" autocapitalize="none" spellcheck="false"></label><p id="recovery-error" role="alert" class="form-error"></p><div class="dialog-actions"><button type="submit" class="primary">${t("recoverySend")}</button></div></form>`}${back}`;
    else if (modal === "recovery-sent")
      body = `<h2>${t("recoverySent")}</h2><p role="status">${t("recoverySentHelp")}</p>${back}`;
    else if (modal === "recovery-reset")
      body = `<h2>${t("recoveryTitle")}</h2>${recoveryReady ? `<p class="recovery-account">${t("recoveryAccount")} <strong>${esc(recoveryAccountEmail)}</strong></p><form id="recovery-form" data-intent="recovery-reset" data-language="${lang}"><p id="recovery-help">${t("passwordHelp")}</p>${passwordField("recovery-password", "password", "newPassword", true)}${passwordField("recovery-confirmation", "confirmPassword", "confirmPassword", true)}<p id="password-error" class="form-error" role="alert"></p><div class="dialog-actions"><button class="primary" type="submit">${t("recoverySave")}</button></div></form>` : `<p role="status" aria-busy="true">${t("loading")}</p>`}`;
    else if (modal === "recovery-success")
      body = `<h2>${t("recoverySuccess")}</h2><p role="status">${t("recoverySuccessHelp")}</p><button class="primary" data-recovery-back>${t("connect")}</button>`;
    else
      body = `<h2>${t("recoveryExpired")}</h2><p role="alert">${t("recoveryExpiredHelp")}</p><button class="primary" data-recovery-request>${t("recoveryAgain")}</button>${back}`;
  } else if (modal === "room-icon-editor" || modal === "task-icon-editor") {
    const kind: IconKind = modal === "room-icon-editor" ? "room" : "task";
    const item = kind === "room"
      ? state.rooms.find((room) => room.id === editingRoomId)
      : state.tasks.find((task) => task.id === editingTaskId);
    if (!item) {
      modal = "";
      return "";
    }
    const current = item.icon || (kind === "task" ? "🧹" : "🏠");
    body = `<h2>${t("editIcon")}</h2><p><strong>${label(item.name)}</strong></p><form id="icon-editor-form" data-kind="${kind}" data-id="${esc(item.id)}">${iconPicker(kind, current, lang)}<p class="form-error" role="alert" data-editor-error></p><div class="dialog-actions"><button type="button" data-close>${t("cancel")}</button><button class="primary" type="submit">${t("save")}</button></div></form>`;
  } else if (modal === "task-editor") {
    body = taskEditor(state, lang, editingTaskId, iconPickerOpen);
  } else if (modal === "room-editor") {
    body = roomEditor(state, lang, editingRoomId, catalog?.roomTypes || [], iconPickerOpen);
  } else if (modal === "room-type-editor") {
    body = roomTypeEditor(
      lang,
      catalog?.roomTypes?.find((type) => type.type === editingRoomType),
      iconPickerOpen,
    );
  } else if (modal === "room-suggestions") {
    if (!suggestedRoomTasks(state, editingRoomId, lang).length) {
      modal = "";
      return "";
    }
    body = roomSuggestions(state, editingRoomId, lang);
  } else if (modal === "template-editor") {
    body = templateEditor(
      lang,
      catalog?.templates.find((x) => x.id === editingTemplateId),
      catalog?.roomTypes || [],
      iconPickerOpen,
    );
  } else if (modal === "reject") {
    const completion = state.completions.find((x) => x.id === rejectingId);
    const task = state.tasks.find((t) => t.id === completion?.taskId);
    body = `<h2>${t("reject")}</h2><p>${t("rejectHelp")}</p><form id="reject-form"><label for="reject-reason">${t("refusalReason")}<textarea id="reject-reason" name="reason" maxlength="280" rows="3"></textarea></label><p data-editor-error role="alert"></p><div class="dialog-actions"><button type="button" data-close>${t("back")}</button><button type="submit" class="primary">${t("reject")}</button></div></form><p class="muted">${task ? `${esc(taskIcon(task))} ${label(task.name)}` : ""}${completion ? ` · ${esc(dateText(completion.performedAt))}` : ""}</p>`;
  } else if (modal === "confirm-archive") {
    const deletingCompletion = pendingArchive?.kind === "completion-delete";
    body = `<h2>${t("deleteTitle")}</h2><p>${deletingCompletion ? t("deleteCompletionConfirm") : roomCopy[lang].archiveConfirm}</p>${pendingArchive?.name ? `<p><strong>${esc(pendingArchive.name)}</strong></p>` : ""}<p class="form-error" role="alert" id="form-error"></p><div class="dialog-actions"><button type="button" class="primary danger" data-confirm-archive>${deletingCompletion ? t("deleteCompletion") : roomCopy[lang].archive}</button><button type="button" data-close>${t("cancel")}</button></div>`;
  } else if (modal === "declare") {
    const choices = listedTasks(state, lang).filter(
      (task) => configuredRooms(state, task).length,
    );
    const completion = state.completions.find(
      (x) => x.id === editingCompletionId,
    );
    // Correcting a declaration of an unlisted (ad hoc) task keeps that task
    // selectable even though it stays out of the catalogs.
    const completionTask = completion
      ? state.tasks.find((x) => x.id === completion.taskId)
      : undefined;
    if (completionTask?.adhoc && !choices.some((x) => x.id === completionTask.id))
      choices.unshift(completionTask);
    const task = choices.find((x) => x.id === selectedTask) || choices[0];
    if (!task)
      return `<dialog open aria-modal="true" aria-label="${t("declare")}"><button data-close>${t("back")}</button><p>${t("noTranslatedTasks")}</p></dialog><div class="backdrop"></div>`;
    selectedTask = task.id;
    const date = completion?.performedAt || new Date().toISOString();
    const localDate =
      declarationDetails.date ||
      new Date(Date.parse(date) - new Date(date).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    const rooms = configuredRooms(state, task);
    const selected =
      completion?.roomIds || (selectedRoom ? [selectedRoom] : []);
    // Every declaring member may adjust the time spent per room; the recorded
    // points follow the entered durations.
    body = `<h2>${editingCompletionId ? roomCopy[lang].correct : t("declare")}</h2><form id="declare-form"><label>${t("task")}<select name="task">${choices.map((x) => `<option value="${esc(x.id)}" ${x.id === task.id ? "selected" : ""}>${esc(taskIcon(x))} ${label(x.name)}</option>`).join("")}</select></label><label>${t("performer")}<select name="performer">${state.members.map((m) => `<option value="${m.id}" ${m.id === (declarationDetails.performerId || completion?.performerId || user().id) ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label><fieldset><legend>${t("rooms")}</legend><button type="button" data-select-all>${roomCopy[lang].selectAll}</button>${rooms
      .map((r) => {
        const cfg = configFor(task, r.id)!;
        const saved = completion?.roomDetails?.find((d) => d.roomId === r.id);
        const override = `<label class="time-spent"><span class="sr-only">${t("timeSpent")} — ${esc(label(r.name))}</span><input type="number" name="override-${esc(r.id)}" min="1" max="1440" step="1" inputmode="numeric" value="${saved?.minutes ?? cfg.minutes}" aria-label="${t("timeSpent")} — ${esc(label(r.name))}"><span class="time-unit" aria-hidden="true">min</span></label>`;
        return `<div class="check room-time"><label class="check"><input type="checkbox" name="rooms" value="${esc(r.id)}" ${selected.includes(r.id) ? "checked" : ""}>${label(r.name)}</label>${override}</div>`;
      })
      .join(
        "",
      )}</fieldset><label>${t("date")}<input type="datetime-local" name="date" value="${localDate}" required></label><div class="completion-totals" aria-live="polite"><span>${roomCopy[lang].totalDuration}: <strong id="duration-preview"></strong></span><output class="preview-points" id="point-preview"></output></div><p class="form-error" role="alert" id="form-error"></p><div id="duplicate-details"></div><label class="check" id="duplicate-confirm" hidden><input type="checkbox" name="duplicateConfirmed">${t("confirmDuplicate")}</label><div class="dialog-actions"><button type="button" data-close>${t("cancel")}</button><button class="primary" type="submit">${t("save")}</button></div></form>`;
  } else if (modal === "declare-adhoc") {
    // Unlisted-task declaration: any member may record it; the owner can save
    // it to the household catalog afterwards from the task catalog.
    const localDate =
      declarationDetails.date ||
      new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    body = `<h2>${t("declare")}</h2><form id="adhoc-declare-form"><label>${t("taskName")}<input name="adhocName" maxlength="120" required></label><p class="muted">${t("adhocHelp")}</p><label>${t("performer")}<select name="performer">${state.members.map((m) => `<option value="${m.id}" ${m.id === (declarationDetails.performerId || user().id) ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label><label>${t("duration")}<input name="duration" type="number" min="1" max="1440" step="1" inputmode="numeric" value="15" required></label><fieldset><legend>${t("rooms")}</legend>${activeRooms(state).map((r) => `<div class="check"><label class="check"><input type="checkbox" name="rooms" value="${esc(r.id)}" ${selectedRoom === r.id ? "checked" : ""}>${esc(r.icon)} ${label(r.name)}</label></div>`).join("")}</fieldset><label>${t("date")}<input type="datetime-local" name="date" value="${localDate}" required></label><p class="form-error" role="alert" id="form-error"></p><div class="dialog-actions"><button type="button" data-adhoc-back>${t("cancel")}</button><button class="primary" type="submit">${t("save")}</button></div></form>`;
  } else if (modal === "signup-sent") {
    body = `<h2>${t("signupSentTitle")}</h2><p role="status">${t("signupSentHelp").replace("{email}", `<strong>${esc(signupEmail)}</strong>`)}</p><div class="dialog-actions"><button type="button" data-open="auth">${t("connect")}</button></div>`;
  } else if (modal === "invitation-auth") {
    body = `<h2>${lang === "fr" ? "Vous avez reçu une invitation" : "You received an invitation"}</h2><div class="dialog-actions"><button class="primary" data-open="signup">${t("signup")}</button><button data-open="auth">${t("connect")}</button></div>`;
  } else if (modal === "auth" || modal === "signup") {
    const signup = modal === "signup";
    body = `<h2>${t(signup ? "signup" : "connect")}</h2>${signup ? `<p>${t(pendingInvite && invitedEmail && invitationCanConfirm ? "invitedSignupHelp" : "signupHelp")}</p>` : ""}<p>${accountPrivacyLink()}</p>${!signup && (pendingInvite || wantsInvitation) ? `<p>${t("invitationReceived")}</p>` : ""}${!supabase ? `<p>${t("authMissing")}</p>` : `<form id="auth-form" name="${signup ? "tidykinly-signup" : "tidykinly-signin"}" method="post" data-language="${lang}" data-intent="${signup ? "signup" : "login"}"><label for="auth-email">${t("email")}<input id="auth-email" type="email" name="email" required value="${esc(pendingInvite ? invitedEmail : "")}" autocomplete="username" autocapitalize="none" spellcheck="false"></label>${pendingInvite && invitedEmail ? `<label for="auth-name">${t("yourName")}<input id="auth-name" name="memberName" maxlength="60" autocomplete="given-name" required></label>` : ""}${passwordField("auth-password", "password", "password", signup)}${signup ? passwordField("auth-password-confirmation", "confirmPassword", "confirmPassword", true) : ""}<p id="password-error" class="form-error" role="alert"></p><div class="dialog-actions"><button type="submit" class="primary">${t(pendingInvite && invitedEmail ? (signup ? "signupJoin" : "signinJoin") : signup ? "signup" : "connect")}</button></div></form>${!signup ? `<button type="button" class="text-button recovery-back" data-recovery-request>${t("forgotPassword")}</button>` : ""}<p class="oauth-label">${t(signup ? "oauthSignup" : "oauthLogin")}</p><div class="oauth">${["Google", "X"].map((p) => `<button type="button" data-provider="${p.toLowerCase()}"><img src="/brands/${p.toLowerCase()}.${p === "Google" ? "png" : "svg"}" alt="" width="20" height="20">${p}</button>`).join("")}</div>`}`;
  } else if (modal === "setup") {
    body = setupBody();
  }
  return `<dialog open aria-modal="true" aria-labelledby="dialog-title"><button class="close" data-close aria-label="${t("back")}">×</button><div>${body.replace("<h2>", '<h2 id="dialog-title">')}</div></dialog><div class="backdrop"></div>`;
}
function render() {
  const currentForm = document.querySelector<HTMLFormElement>(
    "#auth-form, #recovery-form",
  );
  const intent =
    modal === "signup"
      ? "signup"
      : modal === "auth"
        ? "login"
        : ["recovery-request", "recovery-reset"].includes(modal)
          ? modal
          : null;
  // Generated-password tracking depends on continuous DOM attachment, not only
  // node identity or retained values. Do not rebuild an open account dialog.
  if (
    intent &&
    currentForm?.dataset.intent === intent &&
    currentForm.dataset.language === lang &&
    !authenticated &&
    !live &&
    !isLegalPage(location.hash.slice(1))
  ) {
    const feedback = document.querySelector<HTMLElement>("#feedback");
    if (feedback) {
      feedback.innerHTML = notice
        ? `<div class="notice" role="status">${esc(notice)}<button id="dismiss" aria-label="${t("back")}">×</button></div>`
        : "";
      feedback.querySelector("#dismiss")?.addEventListener("click", () => {
        notice = "";
        render();
      });
    }
    return;
  }
  document.documentElement.lang = lang;
  document.body.classList.toggle(
    "paused",
    motionPaused || reducedMotion.matches,
  );
  const route = location.hash.slice(1);
  const legal = isLegalPage(route);
  const adminFooterLink = authenticated && catalog?.isAdmin ? `<button type="button" class="footer-admin-link" data-admin-toggle aria-pressed="${adminMode}">${accountCopy[lang][adminMode?"userMode":"adminMode"]}</button>` : "";
  const footer = legalFooter(lang, environment, adminFooterLink);
  if(!catalog?.isAdmin){adminMode=false;if(page.startsWith("admin-"))page="home";}
  document.body.classList.toggle("admin-mode",adminMode);
  const navigation=adminMode ? ["admin-templates","admin-rooms","account"] : ["home","tasks","ranking","trophies","history","settings","account"];
  const accountShortcut = authenticated ? `<button class="text-button account-shortcut" data-page="account">${accountCopy[lang].account}</button>` : "";
  const languageButton = `<button id="language" class="text-button" aria-label="${lang === "fr" ? "Switch to English" : "Passer en français"}">${lang === "fr" ? "<strong>FR</strong> / EN" : "FR / <strong>EN</strong>"}</button>`;
  const motionControl = motionButton(
    lang,
    motionPaused || reducedMotion.matches,
    reducedMotion.matches,
  );
  const accountButton = `<button class="text-button" ${authenticated ? 'id="logout"' : 'data-open="auth"'}>${authenticated ? t("logout") : t("connect")}</button>`;
  const feedback = notice
    ? `<div class="notice" role="status">${esc(notice)}<button id="dismiss" aria-label="${t("back")}">×</button></div>`
    : "";
  if ((!live && !(authenticated && (page === "account" || (adminMode && catalog?.isAdmin)))) || legal) {
    app.innerHTML = `<div class="public-shell"><header class="public-header"><a class="brand" href="#home"><span>⌃</span>tidykinly</a><div>${accountShortcut}${motionControl}${languageButton}${accountButton}</div></header><main><div id="feedback">${feedback}</div>${legal ? legalPage(route, lang, environment) : householdFailed ? `<section class="card"><h1>${t("error")}</h1><button class="primary" id="retry-household">${lang === "fr" ? "Réessayer" : "Try again"}</button></section>` : authenticated ? `<section class="card"><h1>${t(pendingInvite ? "joinHousehold" : "onboarding")}</h1>${pendingInvite ? "" : `<p>${t("onboardingHelp")}</p>`}<button class="primary" data-open="setup">${pendingInvite ? t("joinHousehold") : `${t("setup")} / ${t("joinHousehold")}`}</button></section>` : publicHome(lang)}</main>${footer}</div>${dialog()}`;
  } else {
    app.innerHTML = `<div class="shell"><aside class="sidebar"><a class="brand" href="#home"><span>⌃</span>tidykinly</a><nav aria-label="Navigation">${navigation.map((p) => `<button data-page="${p}" class="${page === p ? "active" : ""}" ${page === p ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon[p]}</span>${p === "account" ? accountCopy[lang].account : p === "admin-templates" ? roomCopy[lang].admin : p === "admin-rooms" ? roomCopy[lang].roomTypes : p === "trophies" ? t("trophiesNav") : t(p as keyof typeof messages.fr)}</button>`).join("")}</nav><div class="sidebar-footer"><span>v${appVersion}</span>${environment === "preprod" ? '<span class="preprod">Préprod</span>' : ""}</div></aside><main><div class="topbar">${householdSwitcher()}<div class="topbar-actions">${notifications.bell()}${accountShortcut}${motionControl}${languageButton}${accountButton}</div></div>${activationBanners.banners()}${notifications.panel()}<div id="feedback">${feedback}</div>${refusalNotices()}${page === "notification-snapshot" ? notifications.snapshotPage() : page === "account" ? `${accountPage(state,accountIdentity,lang,accountDraft)}${notifications.preferencesSection()}${activationBanners.installSection()}` : adminMode && catalog?.isAdmin ? siteAdministration(catalog,lang,page) : page === "home" ? home() : page === "tasks" ? `<div class="page-heading"><h1>${t("allTasks")}</h1><button type="button" class="adhoc-cta" data-adhoc>＋ ${t("adhocCta")}</button></div><div class="task-grid">${tasks()}</div>` : page === "ranking" ? `<h1>${t("ranking")}</h1>${board()}${pointsChart(state, period, lang)}` : page === "trophies" ? trophiesPage() : page === "history" ? history() : settings()}${footer}</main></div>${dialog()}`;
  }
  bind();
  if (!modal && focusOrigin) {
    document
      .querySelector<HTMLElement>(
        `[${focusOrigin.attribute}="${CSS.escape(focusOrigin.value)}"]`,
      )
      ?.focus();
    focusOrigin = null;
  }
  if (modal) {
    const d = document.querySelector("dialog")!;
    d.removeAttribute("open");
    d.showModal();
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    // Focus synchronously after showModal: a deferred callback can steal focus
    // from a field the user has already started editing.
    const editorFocus: Record<string, string> = {
      "task-editor": "[name=taskName]",
      "room-editor": "[name=customName]",
      "template-editor": "[name=fr]",
      "room-type-editor": "[name=fr]",
    };
    const target = iconPickerOpen && editorFocus[modal]
      ? d.querySelector<HTMLElement>("[data-icon-choice]")
      : d.querySelector<HTMLElement>(editorFocus[modal] || "input,select,button:not(.close)");
    target?.focus();
  }
}
function close() {
  if(accountPending)return;
  if (recoveryPending) return;
  if (recoveryActive) {
    void leaveRecovery(false);
    return;
  }
  modal = "";
  iconPickerOpen = false;
  duplicate = false;
  render();
}
function bind() {
  document.querySelectorAll<HTMLButtonElement>("[data-admin-toggle]").forEach(button=>button.onclick=()=>{
    if(!catalog?.isAdmin)return;adminMode=!adminMode;page=adminMode?"admin-templates":"home";modal="";accountDraft=null;render();
  });
  const profile=document.querySelector<HTMLFormElement>("#account-profile-form");
  profile?.addEventListener("input",()=>{const fields=new FormData(profile);accountDraft={firstName:String(fields.get("firstName")||""),householdName:String(fields.get("householdName")||"")};});
  profile?.addEventListener("submit",async event=>{
    event.preventDefault();if(busy)return;const fields=new FormData(profile),name=String(fields.get("firstName")||"").trim(),householdName=String(fields.get("householdName")||"").trim();
    const error=profile.querySelector<HTMLElement>("#account-profile-error")!,button=profile.querySelector<HTMLButtonElement>("[type=submit]")!;
    if(!name||(owner()&&!householdName)){error.textContent=accountCopy[lang].invalid;return;}
    busy=true;button.disabled=true;
    try{const result=await supabase!.rpc("account_profile",{payload:{firstName:name,...(owner()?{householdName}:{})}});if(result.error)throw result.error;persist(result.data);accountDraft=null;notice=accountCopy[lang].saved;render();document.querySelector<HTMLButtonElement>("#account-profile-form [type=submit]")?.focus();}
    catch{error.textContent=accountCopy[lang].error;}finally{busy=false;button.disabled=false;}
  });
  const security=document.querySelector<HTMLFormElement>("#account-security-form");
  security?.addEventListener("submit",async event=>{
    event.preventDefault();if(accountPending)return;accountPending=true;
    const controls=[...document.querySelectorAll<HTMLButtonElement>("dialog button")];controls.forEach(b=>b.disabled=true);
    try{
      const verified=await supabase!.auth.getUser();if(verified.error||verified.data.user?.id!==accountIdentity?.id)throw new Error("account_changed");
      const emailChange=modal === "account-email";
      if(emailChange){const email=String(new FormData(security).get("email")||"").trim();const result=await supabase!.auth.updateUser({email},{emailRedirectTo:location.origin});if(result.error)throw result.error;accountIdentity=result.data.user;}
      else{const result=await supabase!.auth.resetPasswordForEmail(verified.data.user!.email!,{redirectTo:recoveryRedirect(location.origin,lang)});if(result.error)throw result.error;}
      modal="";focusOrigin=null;notice=accountCopy[lang][emailChange?"emailSent":"passwordSent"];render();
      const feedback=document.querySelector<HTMLElement>("#feedback");if(feedback){feedback.tabIndex=-1;feedback.focus({preventScroll:true});}window.scrollTo(0,0);
    }catch{security.querySelector<HTMLElement>("#account-security-error")!.textContent=accountCopy[lang].retry;}
    finally{accountPending=false;controls.forEach(b=>b.disabled=false);}
  });
  document
    .querySelectorAll<HTMLButtonElement>("[data-motion]")
    .forEach((button) => {
      button.onclick = () => {
        motionPaused = !motionPaused;
        document.body.classList.toggle(
          "paused",
          motionPaused || reducedMotion.matches,
        );
        document
          .querySelectorAll<HTMLButtonElement>("[data-motion]")
          .forEach((control) => {
            const template = document.createElement("template");
            template.innerHTML = motionButton(
              lang,
              motionPaused || reducedMotion.matches,
              reducedMotion.matches,
            );
            const next = template.content.firstElementChild!;
            control.innerHTML = next.innerHTML;
            control.setAttribute(
              "aria-label",
              next.getAttribute("aria-label")!,
            );
            control.setAttribute(
              "aria-pressed",
              next.getAttribute("aria-pressed")!,
            );
          });
      };
    });
  document
    .querySelectorAll<HTMLButtonElement>("[data-recovery-request]")
    .forEach((button) => {
      button.onclick = () => {
        if (busy || recoveryPending) return;
        const email =
          document.querySelector<HTMLInputElement>("#auth-email")?.value || "";
        modal = "recovery-request";
        notice = "";
        render();
        const recoveryEmail =
          document.querySelector<HTMLInputElement>("#recovery-email");
        if (recoveryEmail) recoveryEmail.value = email;
      };
    });
  document
    .querySelectorAll<HTMLButtonElement>("[data-recovery-back]")
    .forEach((button) => {
      button.onclick = () => {
        if (!recoveryPending) void leaveRecovery(true);
      };
    });
  const recoveryForm =
    document.querySelector<HTMLFormElement>("#recovery-form");
  if (recoveryForm)
    recoveryForm.onsubmit = async (event) => {
      event.preventDefault();
      if (busy || recoveryPending) return;
      const resetting = recoveryForm.dataset.intent === "recovery-reset";
      const fields = new FormData(recoveryForm);
      const errorNode =
        recoveryForm.querySelector<HTMLElement>("[role=alert]")!;
      errorNode.textContent = "";
      if (
        resetting &&
        fields.get("password") !== fields.get("confirmPassword")
      ) {
        errorNode.textContent = t("passwordMismatch");
        recoveryForm
          .querySelector<HTMLInputElement>("[name=confirmPassword]")!
          .focus();
        return;
      }
      recoveryPending = true;
      const controls = document.querySelectorAll<HTMLButtonElement>(
        "dialog button, #language, .public-header button",
      );
      controls.forEach((button) => (button.disabled = true));
      recoveryForm.setAttribute("aria-busy", "true");
      try {
        if (resetting) {
          if (!recoveryReady || !recoveryAuth)
            throw new Error("recovery_expired");
          const { error } = await recoveryAuth.updateUser({
            password: String(fields.get("password")),
          });
          if (error) {
            if (
              [401, 403].includes(error.status || 0) ||
              ["session_not_found", "refresh_token_not_found"].includes(
                error.code || "",
              )
            ) {
              recoveryReady = false;
              modal = "recovery-expired";
            }
            throw error;
          }
          // Drop the temporary recovery session. The ordinary account session is untouched.
          await recoveryAuth.signOut({ scope: "local" });
          recoveryReady = false;
          recoveryAccountEmail = "";
          modal = "recovery-success";
        } else {
          const { error } = await supabase!.auth.resetPasswordForEmail(
            String(fields.get("email")).trim(),
            {
              redirectTo: recoveryRedirect(location.origin, lang),
            },
          );
          if (error) throw error;
          modal = "recovery-sent";
        }
        render();
      } catch {
        if (modal === "recovery-expired") render();
        else
          errorNode.textContent = t(
            resetting ? "recoveryUpdateError" : "recoveryRequestError",
          );
      } finally {
        recoveryPending = false;
        recoveryForm.removeAttribute("aria-busy");
        controls.forEach((button) => (button.disabled = false));
      }
    };
  bindTaskPicker();
  const iconInput = document.querySelector<HTMLInputElement>("dialog [data-icon-input]");
  const updateIcon = (value: string, syncInput = false) => {
    document.querySelectorAll<HTMLElement>("dialog [data-icon-current], dialog .form-icon-editor .icon-glyph").forEach((current) => {
      current.textContent = value;
    });
    if (syncInput && iconInput) iconInput.value = value;
    document.querySelectorAll<HTMLButtonElement>("dialog [data-icon-choice]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.iconChoice === value));
    });
  };
  document.querySelectorAll<HTMLButtonElement>("dialog [data-icon-choice]").forEach((button) => {
    button.onclick = () => updateIcon(button.dataset.iconChoice || "", true);
  });
  iconInput?.addEventListener("input", (event) => {
    // Icons hold a single user-perceived character: keep the first grapheme
    // cluster and never fight an active IME composition.
    if (!(event as InputEvent).isComposing) {
      const graphemes = [
        ...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
          iconInput.value,
        ),
      ];
      if (graphemes.length > 1) iconInput.value = graphemes[0].segment;
    }
    updateIcon(iconInput.value);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-icon-toggle]").forEach((button) => {
    button.onclick = () => {
      const panel = document.getElementById(button.getAttribute("aria-controls") || "");
      if (!panel) return;
      panel.hidden = !panel.hidden;
      iconPickerOpen = !panel.hidden;
      button.setAttribute("aria-expanded", String(!panel.hidden));
      if (!panel.hidden) panel.querySelector<HTMLElement>("[data-icon-choice]")?.focus();
      else button.focus();
    };
  });
  document
    .querySelector("#discard-invitation")
    ?.addEventListener("click", () => {
      pendingInvite = "";
      invitedEmail = "";
      invitationName = "";
      invitationLookup = null;
      invitationCanConfirm = false;
      invitationError = "";
      localStorage.removeItem("tidykinly.invitation");
      render();
    });
  document
    .querySelector("#retry-household")
    ?.addEventListener("click", () => void restore());
  document
    .querySelectorAll<HTMLButtonElement>("[data-edit-task]")
    .forEach((button) => {
      button.onclick = () => {
        if (!canConfigureTasks(state)) return;
        editingTaskId = button.dataset.editTask!;
        if (button.closest('[role="menu"]'))
          focusOrigin = { attribute: "id", value: "add-task-button" };
        iconPickerOpen = false;
        modal = "task-editor";
        render();
      };
    });
  document.querySelectorAll<HTMLButtonElement>("[data-edit-room]").forEach(
    (button) =>
      (button.onclick = () => {
        if (!canConfigureTasks(state)) return;
        editingRoomId = button.dataset.editRoom!;
        iconPickerOpen = false;
        modal = "room-editor";
        render();
      }),
  );
  document
    .querySelectorAll<HTMLButtonElement>("[data-manager-member]")
    .forEach((button) => {
      button.onclick = () => {
        if (!householdManager() || busy) return;
        void action("manager-save", {
          memberId: button.dataset.managerMember,
          canManage: button.dataset.managerValue === "true",
        });
      };
    });
  document
    .querySelectorAll<HTMLButtonElement>("[data-import-template]")
    .forEach((button) => {
      button.onclick = async () => {
        if (busy || !canConfigureTasks(state)) return;
        const model = catalog?.templates.find(
          (model) => model.id === button.dataset.importTemplate,
        );
        if (!model) return;
        busy = true;
        button.disabled = true;
        let added: State | null = null;
        try {
          added = await mutate("task-import", {
            templateId: model.id,
            language: lang,
            name: model.name[lang],
            configs: Object.fromEntries(
              activeRooms(state).flatMap((room) => {
                const config = model.presets[room.type || "custom"];
                return config ? [[room.id, config]] : [];
              }),
            ),
          });
        } catch {
          // A lost response or a concurrent import may already have created the copy.
          try {
            added = await loadHousehold();
          } catch {
            /* Keep retry available. */
          }
        } finally {
          busy = false;
        }
        const copy = added ? taskImportCopy(added, model.id) : undefined;
        if (added && copy) {
          persist(added);
          editingTaskId = copy.id;
          iconPickerOpen = false;
          modal = "task-editor";
          notice = "";
          focusOrigin = { attribute: "data-edit-task", value: copy.id };
          render();
        } else {
          button.disabled = false;
          notice = roomCopy[lang].taskError;
          render();
        }
      };
    });
  document.querySelectorAll<HTMLButtonElement>("[data-edit-template]").forEach(
    (button) =>
      (button.onclick = () => {
        if (!catalog?.isAdmin) return;
        editingTemplateId = button.dataset.editTemplate!;
        iconPickerOpen = false;
        modal = "template-editor";
        render();
      }),
  );
  document
    .querySelector("[data-refresh-catalog]")
    ?.addEventListener("click", async () => {
      await refreshCatalog();
      render();
      if (!modal) document.getElementById("add-task-button")?.focus();
    });
  for (const [attribute, name] of [
    ["data-archive-room", "room-archive"],
    ["data-archive-task", "task-archive"],
    ["data-archive-template", "template-archive"],
    ["data-delete-completion", "completion-delete"],
  ]) {
    document.querySelectorAll<HTMLButtonElement>(`[${attribute}]`).forEach(
      (button) =>
        (button.onclick = () => {
          // The destructive action waits for the design-system confirmation
          // dialog instead of the native browser prompt.
          const id = button.getAttribute(attribute)!;
          pendingArchive = {
            kind: name as "room-archive" | "task-archive" | "template-archive" | "completion-delete",
            id,
            name:
              name === "room-archive"
                ? label(state.rooms.find((r) => r.id === id)?.name ?? {})
                : name === "task-archive" || name === "completion-delete"
                  ? label(
                      state.tasks.find((task) =>
                        name === "completion-delete"
                          ? task.id === state.completions.find((entry) => entry.id === id)?.taskId
                          : task.id === id,
                      )?.name ?? {},
                    )
                  : label(
                      catalog?.templates.find((x) => x.id === id)?.name ?? {},
                    ),
          };
          modal = "confirm-archive";
          render();
        }),
    );
  }
  const confirmArchive = () => {
    if (!pendingArchive) return;
    const target = pendingArchive;
    pendingArchive = null;
    if (modal === "confirm-archive") modal = "";
    if (target.kind === "completion-delete")
      void action("completion-delete", { id: target.id });
    else if (target.kind === "template-archive")
      void taskCatalogAction("archive", { id: target.id })
        .then((value) => {
          catalog = value;
          render();
        })
        .catch(() => {
          notice = t("error");
          render();
        });
    else void action(target.kind, { id: target.id });
  };
  document
    .querySelectorAll<HTMLButtonElement>("[data-confirm-archive]")
    .forEach((button) => (button.onclick = confirmArchive));
  const wireForm = (
    selector: string,
    callback: (form: HTMLFormElement) => Promise<void>,
    errorMessage: string,
  ) => {
    const form = document.querySelector<HTMLFormElement>(selector);
    if (!form) return;
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      const submit = form.querySelector<HTMLButtonElement>("[type=submit]")!;
      submit.disabled = true;
      try {
        await callback(form);
        iconPickerOpen = false;
        notice = t("saved");
        render();
      } catch {
        form.querySelector("[data-editor-error]")!.textContent = errorMessage;
      } finally {
        busy = false;
        submit.disabled = false;
      }
    };
  };
  const taskForm = document.querySelector<HTMLFormElement>("#task-editor-form");
  if (taskForm) bindConfigForm(taskForm, lang);
  wireForm(
    "#task-editor-form",
    async (form) => {
      const input = readTaskInput(form, editingTaskId, lang);
      persist(await mutate("task-save", input));
      modal = "";
    },
    roomCopy[lang].taskError,
  );
  document.querySelectorAll<HTMLButtonElement>("[data-edit-room-type]").forEach(
    (button) =>
      (button.onclick = () => {
        if (!catalog?.isAdmin) return;
        editingRoomType = button.dataset.editRoomType!;
        iconPickerOpen = false;
        modal = "room-type-editor";
        render();
      }),
  );
  document
    .querySelectorAll<HTMLButtonElement>("[data-toggle-room-type]")
    .forEach(
      (button) =>
        (button.onclick = async () => {
          if (busy || !catalog?.isAdmin) return;
          const type = catalog.roomTypes?.find(
            (type) => type.type === button.dataset.toggleRoomType,
          );
          if (!type) return;
          busy = true;
          button.disabled = true;
          try {
            catalog = await taskCatalogAction(
              type.active ? "room-type-hide" : "room-type-restore",
              { type: type.type },
            );
            notice = t("saved");
            render();
          } catch {
            notice = roomCopy[lang].roomTypeError;
            render();
          } finally {
            busy = false;
          }
        }),
    );
  wireForm(
    "#room-type-editor-form",
    async (form) => {
      const f = new FormData(form);
      catalog = await taskCatalogAction("room-type-save", {
        ...(editingRoomType ? { type: editingRoomType } : {}),
        name: { fr: String(f.get("fr")), en: String(f.get("en")) },
        icon: String(f.get("icon")),
      });
      modal = "";
    },
    roomCopy[lang].roomTypeError,
  );
  const modelForm = document.querySelector<HTMLFormElement>(
    "#template-editor-form",
  );
  if (modelForm) bindConfigForm(modelForm, lang, true);
  wireForm(
    "#template-editor-form",
    async (form) => {
      const f = new FormData(form);
      catalog = await taskCatalogAction("save", {
        ...(editingTemplateId ? { id: editingTemplateId } : {}),
        name: { fr: String(f.get("fr")), en: String(f.get("en")) },
        ...(f.has("icon") && (!editingTemplateId || iconValueChanged(form, f)) ? { icon: String(f.get("icon")) } : {}),
        presets: Object.fromEntries(
          f
            .getAll("templateTypes")
            .map(String)
            .map((type) => [type, readConfig(form, "type-" + type)]),
        ),
        published: f.has("published"),
        isDefault: f.has("isDefault"),
      });
      modal = "";
    },
    roomCopy[lang].templateError,
  );
  wireForm(
    "#icon-editor-form",
    async (form) => {
      const kind = form.dataset.kind,
        id = form.dataset.id;
      if (!kind || !id) throw new Error("invalid_icon");
      persist(
        await mutate(kind === "room" ? "room-icon-save" : "task-icon-save", {
          id,
          icon: String(new FormData(form).get("icon") || ""),
        }),
      );
      modal = "";
    },
    t("iconError"),
  );
  wireForm(
    "#room-editor-form",
    async (form) => {
      const f = new FormData(form);
      const previous = new Set(state.rooms.map((r) => r.id));
      persist(
        await mutate("room-save", {
          ...(editingRoomId ? { id: editingRoomId } : {}),
          type: f.get("type"),
          customName: f.get("customName"),
          ...(f.has("icon") && (!editingRoomId || iconValueChanged(form, f)) ? { icon: String(f.get("icon")) } : {}),
        }),
      );
      if (!editingRoomId) {
        editingRoomId = state.rooms.find((r) => !previous.has(r.id))!.id;
        modal = suggestedRoomTasks(state, editingRoomId, lang).length
          ? "room-suggestions"
          : "";
      } else modal = "";
    },
    roomCopy[lang].roomError,
  );
  wireForm(
    "#room-suggestions-form",
    async (form) => {
      persist(
        await mutate("room-assign", {
          roomId: editingRoomId,
          taskIds: new FormData(form).getAll("suggestedTasks"),
        }),
      );
      modal = "";
    },
    roomCopy[lang].taskError,
  );
  document
    .querySelectorAll<HTMLButtonElement>("[data-correct-completion]")
    .forEach(
      (button) =>
        (button.onclick = () => {
          const completion = state.completions.find(
            (x) => x.id === button.dataset.correctCompletion,
          )!;
          editingCompletionId = completion.id;
          selectedTask = completion.taskId;
          declarationDetails = {};
          modal = "declare";
          render();
        }),
    );
  document.querySelectorAll<HTMLButtonElement>("[data-page]").forEach(
    (b) =>
      (b.onclick = () => {
        const nextPage=b.dataset.page!;
        if(page !== nextPage)accountDraft=null;
        page = nextPage;
        if (page === "settings" && live) void refreshInvitationResults();
        modal = "";
        notice = "";
        render();
        window.scrollTo(0, 0);
      }),
  );
  document.querySelector("#language")?.addEventListener("click", () => {
    if (recoveryPending) return;
    lang = lang === "fr" ? "en" : "fr";
    localStorage.setItem("tidykinly.lang", lang);
    if (authenticated) void saveNotificationLanguage(lang).catch(() => undefined);
    render();
  });
  document.querySelector("#dismiss")?.addEventListener("click", () => {
    notice = "";
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-open]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (busy || recoveryActive || recoveryPending || accountPending) return;
        wantsInvitation = b.hasAttribute("data-auth-invitation");
        if (pendingInvite && ["signup", "auth"].includes(b.dataset.open!))
          await resolveInvitation();
        modal = wantsInvitation ? "invitation-auth" : b.dataset.open!;
        if (modal === "declare") {
          selectedRoom = "";
          editingCompletionId = "";
          declarationDetails = {};
        }
        if (modal === "declare-adhoc") {
          selectedRoom = "";
          declarationDetails = {};
        }
        duplicate = false;
        render();
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-task]").forEach(
    (b) =>
      (b.onclick = () => {
        selectedTask = b.dataset.task!;
        selectedRoom = b.dataset.fromRoom || "";
        editingCompletionId = "";
        declarationDetails = {};
        modal = "declare";
        duplicate = false;
        render();
      }),
  );
  document
    .querySelectorAll<HTMLButtonElement>("[data-close]")
    .forEach((b) => (b.onclick = close));
  document.querySelectorAll<HTMLButtonElement>("[data-room]").forEach(
    (b) =>
      (b.onclick = () => {
        expandedRoomId = expandedRoomId === b.dataset.room ? "" : b.dataset.room!;
        modal = "";
        render();
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-period]").forEach(
    (b) =>
      (b.onclick = async () => {
        period = b.dataset.period as typeof period;
        render();
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-initialize]").forEach(
    (b) =>
      (b.onclick = () => {
        void action("initialize", { roomId: b.dataset.initialize });
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-reject-completion]").forEach(
    (b) =>
      (b.onclick = () => {
        rejectingId = b.dataset.rejectCompletion!;
        modal = "reject";
        render();
      }),
  );
  document.querySelector("#reject-ack")?.addEventListener("click", async () => {
    if (busy || !live) return;
    busy = true;
    try {
      persist(await mutate("reject-seen", {}));
      render();
    } catch {
      notice = t("error");
      render();
    } finally {
      busy = false;
    }
  });
  wireForm(
    "#reject-form",
    async (form) => {
      persist(
        await mutate("status", {
          id: rejectingId,
          status: "rejected",
          reason: new FormData(form).get("reason"),
        }),
      );
      modal = "";
    },
    t("rejectError"),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-status]").forEach(
    (b) =>
      (b.onclick = () => {
        void action("status", { id: b.dataset.id, status: b.dataset.status });
      }),
  );
  const form = document.querySelector<HTMLFormElement>("#declare-form");
  if (form) {
    form.querySelector<HTMLSelectElement>("[name=task]")!.onchange = (e) => {
      declarationDetails = {
        date: String(new FormData(form).get("date")),
        performerId: String(new FormData(form).get("performer")),
      };
      selectedTask = (e.target as HTMLSelectElement).value;
      render();
    };
    const updateTotals = () => {
      const task = state.tasks.find((task) => task.id === selectedTask)!;
      const f = new FormData(form),
        ids = f.getAll("rooms").map(String);
      // Time-spent overrides (validator corrections) recompute the totals;
      // their point sum arrives in tenths and is rounded once at the end.
      const overridden = !!form.querySelector("[name^=override-]");
      const total = overridden
        ? ids.reduce(
            (acc, id) => {
              const cfg = configFor(task, id)!,
                v = Number(f.get(`override-${id}`)),
                minutes =
                  Number.isInteger(v) && v >= 1 && v <= 1440
                    ? v
                    : cfg.minutes;
              return {
                minutes: acc.minutes + minutes,
                points:
                  acc.points +
                  Math.round(roomPointTenths(cfg.difficulty, minutes)),
              };
            },
            { minutes: 0, points: 0 },
          )
        : taskTotals(state, task, ids);
      form.querySelector("#point-preview")!.textContent =
        `${overridden ? Math.round(total.points / 10) : total.points} ${t("points")}`;
      form.querySelector("#duration-preview")!.textContent =
        `${total.minutes} min`;
      form.querySelector<HTMLButtonElement>("[type=submit]")!.disabled =
        !ids.length;
      form.querySelector("[data-select-all]")!.textContent =
        ids.length === configuredRooms(state, task).length
          ? roomCopy[lang].deselectAll
          : roomCopy[lang].selectAll;
    };
    form.querySelectorAll<HTMLInputElement>("[name=rooms]").forEach(
      (input) =>
        (input.onchange = () => {
          form.querySelector<HTMLInputElement>(
            "[name=duplicateConfirmed]",
          )!.checked = false;
          updateTotals();
        }),
    );
    form.addEventListener("input", (event) => {
      if ((event.target as HTMLInputElement).name?.startsWith("override-"))
        updateTotals();
    });
    form.querySelector("[data-select-all]")!.addEventListener("click", () => {
      const inputs = [
          ...form.querySelectorAll<HTMLInputElement>("[name=rooms]"),
        ],
        all = inputs.every((x) => x.checked);
      inputs.forEach((x) => (x.checked = !all));
      form.querySelector<HTMLInputElement>(
        "[name=duplicateConfirmed]",
      )!.checked = false;
      updateTotals();
    });
    updateTotals();
    form.querySelector<HTMLInputElement>("[name=date]")!.oninput = () => {
      form.querySelector<HTMLInputElement>(
        "[name=duplicateConfirmed]",
      )!.checked = false;
    };
    const requestId = crypto.randomUUID();
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (busy) return;
      const f = new FormData(form),
        task = state.tasks.find((t) => t.id === selectedTask)!,
        err = document.querySelector("#form-error")!;
      const roomIds = f.getAll("rooms").map(String);
      if (!roomIds.length) {
        err.textContent = t("selectRoom");
        return;
      }
      const input = {
        requestId,
        taskId: task.id,
        performerId: String(f.get("performer")),
        roomIds,
        performedAt: new Date(String(f.get("date"))).toISOString(),
        ...(editingCompletionId ? { id: editingCompletionId } : {}),
        // Time spent per room, when the form offers validator overrides.
        ...(form.querySelector("[name^=override-]")
          ? {
              roomMinutes: Object.fromEntries(
                roomIds.map((rid) => [rid, Number(f.get(`override-${rid}`))]),
              ),
            }
          : {}),
        confirmDuplicate: !!f.get("duplicateConfirmed"),
      };
      if (Date.parse(input.performedAt) > Date.now()) {
        err.textContent = t("future");
        return;
      }
      busy = true;
      try {
        persist(
          await mutate(
            editingCompletionId ? "completion-edit" : "declare",
            input,
          ),
        );
        notice = t("saved");
        modal = "";
        duplicate = false;
        render();
      } catch (error) {
        if (
          String((error as { message?: string })?.message).includes("duplicate")
        ) {
          err.textContent = t("duplicate");
          try {
            const current = await loadHousehold();
            if (current) persist(current);
          } catch {
            /* Preserve the form for retry. */
          }
          const conflicts = state.completions.filter(
            (c) =>
              c.id !== editingCompletionId &&
              c.taskId === input.taskId &&
              ["provisional", "validated"].includes(c.status) &&
              c.performedAt.slice(0, 16) === input.performedAt.slice(0, 16) &&
              c.roomIds.some((id) => input.roomIds.includes(id)),
          );
          form.querySelector("#duplicate-details")!.innerHTML = conflicts
            .map(
              (c) =>
                `<p>${esc(state.members.find((m) => m.id === c.performerId)?.name)} · ${esc(dateText(c.performedAt))} · ${c.roomIds.map((id) => label(state.rooms.find((r) => r.id === id)!.name)).join(", ")}</p>`,
            )
            .join("");
          document.querySelector<HTMLElement>("#duplicate-confirm")!.hidden =
            false;
        } else err.textContent = t("error");
      } finally {
        busy = false;
      }
    };
  }
  // Unlisted-task declaration: switch between the catalog picker and the
  // free-form form inside the declare dialog.
  document.querySelectorAll<HTMLButtonElement>("[data-adhoc]").forEach(
    (b) =>
      (b.onclick = () => {
        modal = "declare-adhoc";
        duplicate = false;
        render();
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-adhoc-back]").forEach(
    (b) =>
      (b.onclick = () => {
        // Opened from the household-tasks sections, not from the declare
        // form: cancelling closes the dialog.
        modal = "";
        render();
      }),
  );
  const adhocForm = document.querySelector<HTMLFormElement>(
    "#adhoc-declare-form",
  );
  if (adhocForm) {
    adhocForm.onsubmit = async (e) => {
      e.preventDefault();
      if (busy) return;
      const f = new FormData(adhocForm),
        err = adhocForm.querySelector<HTMLElement>("#form-error")!;
      const roomIds = f.getAll("rooms").map(String);
      if (!roomIds.length) {
        err.textContent = t("selectRoom");
        return;
      }
      const performedAt = new Date(String(f.get("date"))).toISOString();
      if (Date.parse(performedAt) > Date.now()) {
        err.textContent = t("future");
        return;
      }
      const minutes = Number(f.get("duration"));
      busy = true;
      try {
        persist(
          await mutate("declare", {
            requestId: crypto.randomUUID(),
            adhocTask: { name: String(f.get("adhocName")), minutes },
            language: lang,
            performerId: String(f.get("performer")),
            roomIds,
            performedAt,
            roomMinutes: Object.fromEntries(
              roomIds.map((rid) => [rid, minutes]),
            ),
          }),
        );
        notice = t("saved");
        modal = "";
        render();
      } catch (error) {
        err.textContent = String((error as { message?: string })?.message).includes(
          "duplicate",
        )
          ? t("duplicate")
          : t("error");
      } finally {
        busy = false;
      }
    };
  }
  // History filter: switching member re-renders the list.
  const historySelect = document.querySelector<HTMLSelectElement>(
    "#history-member",
  );
  historySelect?.addEventListener("change", () => {
    historyMember = historySelect.value;
    render();
    document.querySelector<HTMLSelectElement>("#history-member")?.focus();
  });
  const trophiesSelect = document.querySelector<HTMLSelectElement>(
    "#trophies-member",
  );
  trophiesSelect?.addEventListener("change", () => {
    trophiesMember = trophiesSelect.value;
    render();
    document.querySelector<HTMLSelectElement>("#trophies-member")?.focus();
  });
  bindPointsChart();
  // Settings sections start collapsed; the expanded set survives re-renders.
  document.querySelectorAll<HTMLButtonElement>("[data-fold]").forEach((b) => {
    const id = b.dataset.fold!,
      body = document.getElementById(id);
    const apply = () => {
      if (body) body.hidden = !expandedSections.has(id);
      b.setAttribute("aria-expanded", String(expandedSections.has(id)));
    };
    apply();
    b.onclick = () => {
      if (expandedSections.has(id)) expandedSections.delete(id);
      else expandedSections.add(id);
      apply();
    };
  });
  // Room editor: the single name field follows the chosen type's default
  // until the member types a custom name.
  const roomForm = document.querySelector<HTMLFormElement>("#room-editor-form");
  if (roomForm) {
    const typeSelect = roomForm.querySelector<HTMLSelectElement>("[name=type]"),
      nameInput = roomForm.querySelector<HTMLInputElement>("[name=customName]");
    if (typeSelect && nameInput) {
      nameInput.dataset.previousDefault =
        typeSelect.selectedOptions[0]?.dataset.name || "";
      typeSelect.onchange = () => {
        const option = typeSelect.selectedOptions[0];
        if (
          nameInput.value === nameInput.dataset.previousDefault ||
          !nameInput.value
        )
          nameInput.value = option?.dataset.name || "";
        nameInput.dataset.previousDefault = option?.dataset.name || "";
        nameInput.required = option?.value === "custom";
      };
    }
  }
  document
    .querySelectorAll<HTMLButtonElement>("[data-password-toggle]")
    .forEach((button) => {
      button.addEventListener("click", () => {
        const input = document.getElementById(
          button.getAttribute("aria-controls")!,
        ) as HTMLInputElement;
        const visible = input.type === "password";
        // Change the existing input in place: browser-managed fields stay attached.
        input.type = visible ? "text" : "password";
        button.setAttribute("aria-pressed", String(visible));
        const labelKey =
          input.name === "confirmPassword"
            ? "confirmPassword"
            : input.id === "recovery-password"
              ? "newPassword"
              : "password";
        button.setAttribute(
          "aria-label",
          `${t(visible ? "hide" : "show")}: ${t(labelKey)}`,
        );
        button.innerHTML = passwordVisibilityIcon(visible);
      });
    });
  document
    .querySelector<HTMLFormElement>("#auth-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      const f = new FormData(e.target as HTMLFormElement),
        credentials = {
          email: String(f.get("email")),
          password: String(f.get("password")),
        };
      busy = true;
      try {
        const intent = (e.target as HTMLFormElement).dataset.intent;
        if (
          intent === "signup" &&
          credentials.password !== String(f.get("confirmPassword"))
        ) {
          document.querySelector<HTMLElement>("#password-error")!.textContent =
            t("passwordMismatch");
          document
            .querySelector<HTMLInputElement>('[name="confirmPassword"]')!
            .focus();
          return;
        }
        if (
          pendingInvite &&
          invitedEmail &&
          !String(f.get("memberName") || "").trim()
        ) {
          document.querySelector<HTMLElement>("#password-error")!.textContent =
            t("invalidMemberName");
          document.querySelector<HTMLInputElement>("#auth-name")?.focus();
          return;
        }
        let result;
        if (
          intent === "signup" &&
          pendingInvite &&
          invitedEmail &&
          invitationCanConfirm &&
          credentials.email.trim().toLowerCase() === invitedEmail
        ) {
          const response = await fetch("/api/invitation-signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...credentials,
              token: pendingInvite,
              language: lang,
            }),
          });
          if (!response.ok) throw new Error("invitation_signup_failed");
          result = await supabase!.auth.signInWithPassword(credentials);
        } else
          result =
            intent === "signup"
              ? await supabase!.auth.signUp({
                  ...credentials,
                  options: {
                    emailRedirectTo: window.location.origin,
                    data: { language: lang },
                  },
                })
              : await supabase!.auth.signInWithPassword(credentials);
        const { data, error } = result;
        if (error) throw error;
        if (data.session) {
          accountIdentity=data.user;
          const name = String(f.get("memberName") || "").trim();
          if (
            pendingInvite &&
            invitedEmail &&
            credentials.email.trim().toLowerCase() === invitedEmail &&
            name
          ) {
            invitationName = name;
            try {
              await acceptPendingInvitation(name);
              render();
            } catch (error) {
              invitationError =
                error instanceof Error &&
                error.message.includes("email_unconfirmed")
                  ? t("joinEmailUnconfirmed")
                  : t("joinError");
              await restore();
            }
          } else await restore();
        } else {
          // Email confirmation required: tell the member where to activate
          // the account instead of a transient notice.
          signupEmail = credentials.email.trim();
          modal = "signup-sent";
          render();
        }
      } catch {
        // Leave the submitted fields attached after a retryable Auth failure.
        const error = document.querySelector<HTMLElement>("#password-error");
        if (error)
          error.textContent = t(
            modal === "signup" && pendingInvite && invitedEmail
              ? "invitedSignupError"
              : modal === "signup"
                ? "signupError"
                : "authError",
          );
      } finally {
        busy = false;
      }
    });
  document.querySelectorAll<HTMLButtonElement>("[data-provider]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (busy) return;
        busy = true;
        const flow = modal === "signup" ? "signup" : "auth";
        rememberOAuthFlow(sessionStorage, flow);
        const controls = document.querySelectorAll<HTMLButtonElement>(
          "#auth-form button,[data-provider],[data-recovery-request]",
        );
        controls.forEach((button) => (button.disabled = true));
        try {
          const { error } = await supabase!.auth.signInWithOAuth({
            provider: b.dataset.provider as "google" | "x",
            options: {
              redirectTo: window.location.origin,
              ...(b.dataset.provider === "google"
                ? {
                    scopes: "openid email profile",
                    queryParams: { prompt: "select_account" },
                  }
                : {}),
            },
          });
          if (error) throw error;
        } catch {
          sessionStorage.removeItem("tidykinly.oauth-flow");
          const error = document.querySelector<HTMLElement>("#password-error");
          if (error) error.textContent = t("oauthError");
        } finally {
          busy = false;
          controls.forEach((button) => (button.disabled = false));
        }
      }),
  );
  document.querySelector("#logout")?.addEventListener("click", async () => {
    await supabase!.auth.signOut();
    live = false;
    authenticated = false;
    invitations = [];
    catalog = null;
    state = emptyState();
    page = "home";
    notice = "";
    modal = "";
    notifications.clear(true);
    render();
    notifications.route(location.hash);
  });
  document
    .querySelectorAll<HTMLButtonElement>("[data-switch-household]")
    .forEach(
      (b) =>
        (b.onclick = async () => {
          // The active household stays put; only another entry switches.
          if (busy || b.hasAttribute("aria-current")) {
            b.closest("details")?.removeAttribute("open");
            return;
          }
          busy = true;
          try {
            persist(await switchHousehold(b.dataset.switchHousehold!));
            await refreshCatalog();
            await notifications.refresh();
            await activationBanners.refresh();
            page = "home";
            notice = "";
            modal = "";
            render();
          } catch {
            notice = t("error");
            render();
          } finally {
            busy = false;
          }
        }),
    );
  document
    .querySelectorAll<HTMLDetailsElement>(".household-switcher")
    .forEach((d) =>
      d.addEventListener("toggle", () => {
        if (!d.open) return;
        document
          .querySelectorAll<HTMLDetailsElement>(".household-switcher")
          .forEach((other) => {
            if (other !== d) other.open = false;
          });
      }),
    );
  document
    .querySelector<HTMLFormElement>("#setup-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      const f = new FormData(e.target as HTMLFormElement);
      try {
        const created = await mutate("create", {
          name: f.get("householdName"),
          memberName: f.get("name"),
        });
        live = true;
        localStorage.removeItem("tidykinly.invitation");
        pendingInvite = "";
        persist(created);
        await refreshCatalog();
        modal = "";
        render();
      } catch (error) {
        notice =
          error instanceof Error && error.message.includes("already_owner")
            ? t("alreadyOwner")
            : t("error");
        render();
      } finally {
        busy = false;
      }
    });
  document
    .querySelector<HTMLFormElement>("#join-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (busy) return;
      busy = true;
      const form = e.target as HTMLFormElement;
      const button = form.querySelector<HTMLButtonElement>(
        'button[type="submit"]',
      )!;
      button.disabled = true;
      const f = new FormData(form);
      let token = pendingInvite || String(f.get("token") || "").trim();
      try {
        if (!pendingInvite)
          token =
            new URLSearchParams(new URL(token).hash.slice(1)).get("invite") ||
            "";
        const joined = await invitationAction<State>("join", {
          token,
          memberName: f.get("name"),
        });
        live = true;
        persist(joined);
        await refreshCatalog();
        pendingInvite = "";
        invitedEmail = "";
        invitationName = "";
        invitationLookup = null;
        invitationCanConfirm = false;
        localStorage.removeItem("tidykinly.invitation");
        modal = "";
        page = "home";
        notice = t("saved");
        render();
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        form.querySelector("#join-error")!.textContent = message.includes(
          "rate_limited",
        )
          ? t("joinLimit")
          : message.includes("email_unconfirmed")
            ? t("joinEmailUnconfirmed")
            : t("joinError");
      } finally {
        busy = false;
        button.disabled = false;
      }
    });
  const invitationOperation = async (operation: () => Promise<void>) => {
    if (busy) return;
    busy = true;
    document
      .querySelectorAll<HTMLButtonElement>(
        "#invite-form button,[data-revoke-invitation]",
      )
      .forEach((b) => (b.disabled = true));
    try {
      await operation();
      await refreshInvitations();
    } catch (error) {
      notice =
        error instanceof Error && error.message === "mail_unavailable"
          ? t("mailUnavailable")
          : t("mailFailed");
    } finally {
      busy = false;
      render();
    }
  };
  document
    .querySelector<HTMLFormElement>("#invite-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = String(
        new FormData(e.target as HTMLFormElement).get("email"),
      );
      void invitationOperation(async () => {
        await sendInvitation(email, lang);
        notice = t("invitationSent");
      });
    });
  document
    .querySelector("#refresh-invitations")
    ?.addEventListener("click", () => void refreshInvitationResults());
  document
    .querySelector("#invitation-results")
    ?.addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
        "[data-revoke-invitation]",
      );
      if (!button) return;
      void invitationOperation(async () => {
        await invitationAction("revoke", {
          id: button.dataset.revokeInvitation,
        });
        notice = t("saved");
      });
    });
  document
    .querySelector<HTMLFormElement>("#member-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target as HTMLFormElement),
        name = String(f.get("name")).trim(),
        role = f.get("role") as "child" | "adult";
      if (!name) return;
      void action("member", { name, role });
    });
  notifications.bind();
  activationBanners.bind();
}
async function acceptPendingInvitation(name: string) {
  const joined = await invitationAction<State>("join", {
    token: pendingInvite,
    memberName: name,
  });
  persist(joined);
  live = true;
  authenticated = true;
  pendingInvite = "";
  invitedEmail = "";
  invitationName = "";
  invitationCanConfirm = false;
  invitationLookup = null;
  localStorage.removeItem("tidykinly.invitation");
  invitationError = "";
  modal = "";
  page = "home";
  await refreshCatalog();
  await notifications.refresh();
  await activationBanners.refresh();
}
async function initializeRecovery() {
  recoveryPending = true;
  try {
    if (
      !recoveryAuth ||
      recoveryReturn.failed ||
      !recoveryReturn.accessToken ||
      !recoveryReturn.refreshToken
    )
      throw new Error("recovery_expired");
    const { data, error } = await recoveryAuth.setSession({
      access_token: recoveryReturn.accessToken,
      refresh_token: recoveryReturn.refreshToken,
    });
    if (error || !data.session) throw error || new Error("recovery_expired");
    const verified = await recoveryAuth.getUser();
    if (verified.error || !verified.data.user?.email)
      throw new Error("recovery_expired");
    recoveryAccountEmail = verified.data.user.email;
    recoveryReady = true;
    modal = "recovery-reset";
  } catch {
    modal = "recovery-expired";
  } finally {
    recoveryPending = false;
    recoveryReturn.accessToken = "";
    recoveryReturn.refreshToken = "";
    render();
  }
}
async function leaveRecovery(signIn: boolean) {
  if (recoveryPending) return;
  if (recoveryAuth) await recoveryAuth.signOut({ scope: "local" });
  recoveryReady = false;
  recoveryAccountEmail = "";
  recoveryActive = false;
  modal = signIn ? "auth" : "";
  notice = "";
  if (signIn) await resolveInvitation();
  // Keep the explicit sign-in action; do not accept an invitation here.
  render();
}
async function restore() {
  if (recoveryActive) return;
  if (!supabase) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    await resolveInvitation();
    live = false;
    authenticated = false;
    state = emptyState();
    notifications.clear(true);
    if (pendingInvite && !isLegalPage(location.hash.slice(1)))
      modal = ["auth", "signup"].includes(modal) ? modal : "invitation-auth";
    else if (modal !== "auth" && modal !== "signup") modal = "";
    render();
    return;
  }
  authenticated = true;
  accountIdentity=(await supabase.auth.getUser()).data.user;
  await refreshCatalog();
  householdFailed = false;
  try {
    const loaded = await loadHousehold();
    if (loaded) {
      state = loaded;
      live = true;
      await refreshCatalog();
      await notifications.refresh();
      await activationBanners.refresh();
      // An invitation link kept for an already-onboarded account still asks
      // for its explicit acceptance through the join dialog.
      modal =
        pendingInvite && !isLegalPage(location.hash.slice(1)) ? "setup" : "";
    } else {
      live = false;
      state = emptyState();
      notifications.clear(true);
      if (!isLegalPage(location.hash.slice(1)) && page !== "account" && !adminMode) modal = "setup";
    }
    render();
    await notifications.afterRestore();
  } catch {
    live = false;
    state = emptyState();
    notifications.clear(true);
    householdFailed = true;
    notice = t("error");
    render();
  }
}
supabase?.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    authenticated = false;
    live = false;
    householdFailed = false;
    state = emptyState();
    invitations = [];
    catalog = null;
    accountIdentity=null;accountDraft=null;adminMode=false;page="home";
    modal = "";
    notice = "";
    notifications.clear(true);
    render();
    notifications.route(location.hash);
  }
});
if (
  environment === "preprod" &&
  new URLSearchParams(location.search).has("auth-trace")
)
  enableSignupTrace();
window.addEventListener("hashchange", () => {
  if (recoveryActive) return;
  if (notifications.route(location.hash)) return;
  notifications.leaveRoute();
  const token = new URLSearchParams(location.hash.slice(1)).get("invite");
  if (token && /^[a-f0-9]{32}$/i.test(token)) {
    modal = "";
    pendingInvite = token.toLowerCase();
    invitedEmail = "";
    invitationCanConfirm = false;
    invitationLookup = null;
    localStorage.setItem("tidykinly.invitation", pendingInvite);
    window.history.replaceState(null, "", location.pathname + location.search);
    void restore();
  } else {
    modal = "";
    page = "home";
    render();
  }
});
const callbackUrl = new URL(location.href);
const failedOAuthFlow = recoveryActive
  ? null
  : consumeOAuthReturn(callbackUrl, sessionStorage);
if (failedOAuthFlow) {
  window.history.replaceState(
    null,
    "",
    callbackUrl.pathname + callbackUrl.search + callbackUrl.hash,
  );
  modal = failedOAuthFlow;
  notice = t("oauthError");
}
if (recoveryActive) {
  modal = "recovery-reset";
  render();
  void initializeRecovery();
} else {
  notifications.route(location.hash);
  render();
  void restore();
}
setInterval(() => {
  if (
    authenticated &&
    !modal &&
    page !== "account" &&
    !document.querySelector("#task-add-menu:not([hidden])")
  )
    void restore();
}, 60000);

reducedMotion.addEventListener("change", () => {
  motionPaused = reducedMotion.matches;
  render();
});
