import "./style.css";
import { rememberOAuthFlow, consumeOAuthReturn } from "./oauth.ts";
import { enableSignupTrace } from "./signup-trace.ts";
import { taskCatalog, taskEditor, readTaskInput } from "./catalog.ts";
import {
  availableTasks,
  canConfigureTasks,
  houseScore,
  latest,
  ranking,
  roomScore,
  scoreStatus,
  trophies,
  DAY,
  type State,
  type Theme,
} from "./domain.ts";
import { legalPage, legalFooter, isLegalPage, publicHome } from "./public.ts";
import { houseImageSettings, houseImageCopy } from "./house-images.ts";
import { messages, type Lang } from "./i18n.ts";
import { environment, loadHousehold, mutate, supabase, invitationAction, invitationRecipient, sendInvitation, type Invitation, houseImageRequest, houseImageAction, type HouseImageStatus } from "./api.ts";
const app = document.querySelector<HTMLDivElement>("#app")!;
let lang: Lang = localStorage.getItem("tidykinly.lang") === "en" ? "en" : "fr";
let authenticated = false;
let householdFailed = false;
let invitations: Invitation[] = [];
let houseImage: HouseImageStatus | null = null;
let houseImageError = "";
let generatingHouse = false;
let wantsInvitation = false;
async function refreshHouseImage() {
  if (!live) return;
  try { houseImage = await houseImageRequest(); }
  catch { houseImage = null; }
}
let invitedEmail = "";
let invitationName = "";
let invitationCanConfirm = false;
let invitationLookup: Promise<void> | null = null;
async function resolveInvitation() {
  if (!pendingInvite) return;
  invitationLookup ??= invitationRecipient(pendingInvite).then(recipient => { invitedEmail = recipient.email; invitationCanConfirm = recipient.canConfirm; }).catch(() => { invitationLookup = null; });
  await invitationLookup;
}
let invitationError = "";
const inviteFragment = new URLSearchParams(location.hash.slice(1)).get("invite");
if (inviteFragment && /^[a-f0-9]{32}$/i.test(inviteFragment)) {
  localStorage.setItem("tidykinly.invitation", inviteFragment.toLowerCase());
  window.history.replaceState(null, "", location.pathname + location.search);
}
let pendingInvite = localStorage.getItem("tidykinly.invitation") || "";
function emptyState(): State {
  return { householdId: "", name: "", timezone: "Europe/Paris", theme: "warm", currentMemberId: "", members: [], rooms: [], tasks: [], initial: {}, completions: [] };
}
let state: State = emptyState(),
  live = false,
  page = "home",
  period: "week" | "month" | "year" = "week",
  modal = "",
  selectedTask = "",
  editingTaskId = "",
  notice = "",
  busy = false,
  duplicate = false;
// Retire the browser-only household without importing it into any connected account.
localStorage.removeItem("tidykinly.demo.v1");
const t = (key: keyof typeof messages.fr) => messages[lang][key];
const esc = (s: unknown) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const label = (o: { fr?: string; en?: string }) =>
  esc(o[lang] ?? t("awaitingTranslation"));
const user = () => state.members.find((m) => m.id === state.currentMemberId)!;
const owner = () => user()?.role === "owner";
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
  settings: "⚙",
};
function persist(next: State) {
  state = next;
}
async function action(name: string, payload: unknown) {
  if (busy || !live) return;
  busy = true;
  try {
    persist(await mutate(name, payload));
    notice = t("saved");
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
  return `<section class="card leaderboard"><div class="eyebrow">${t("family")}</div><h2>${t("thisWeek")} <span class="sun">✺</span></h2><div class="segments">${(["week", "month", "year"] as const).map((p) => `<button data-period="${p}" aria-pressed="${period === p}" class="${period === p ? "active" : ""}">${t(p)}</button>`).join("")}</div>${rows.map((m, i) => `<div class="rank-row"><span class="rank-number">${i + 1}</span><span class="avatar avatar-${i}">${esc(m.avatar)}</span><div><strong>${esc(m.name)}</strong>${m.provisional ? `<small>${m.provisional} ${t("points")} · ${t("provisional").split(" · ")[0]}</small>` : ""}</div><span class="points">${m.points} <small>pts</small></span></div>`).join("")}${rows.every((m) => m.points === 0) ? `<div class="team-note">🌿 ${t("empty")}</div>` : ""}</section>`;
}
function tasks() {
  return availableTasks(state, lang)
    .map((task) => {
      const due = task.roomIds.filter(
        (id) =>
          !latest(state, task.id, id) ||
          (task.frequencyDays &&
            Date.parse(latest(state, task.id, id)!) +
              task.frequencyDays * DAY <=
              Date.now()),
      );
      return `<button class="task-card" data-task="${task.id}"><span class="task-icon">${state.rooms.find((r) => r.id === task.roomIds[0])?.icon}</span><span class="task-copy"><strong>${label(task.name)}</strong><small>${task.roomIds.map((id) => label(state.rooms.find((r) => r.id === id)!.name)).join(" · ")} · ${task.minutes} min</small><span class="task-due">${due.length ? t("due") : "✓"}</span></span><span class="points">${task.difficulty * task.minutes} pts</span><span class="plus">+</span></button>`;
    })
    .join("");
}
const themeImage = (theme: Theme) => theme === "warm" ? "/house.png" : `/houses/${theme}.png`;
function home() {
  const score = houseScore(state),
    known = state.rooms.filter((r) => roomScore(state, r.id) !== null).length;
  return `<header class="hero"><div><p class="greeting">${t("hello")} ${esc(user().name)} <span class="sun">☀</span></p><h1>${t("headline")}</h1></div><button class="primary" data-open="declare">＋ ${t("declare")}</button></header><div class="summary"><span class="score">♧ ${score === null ? "—" : Math.round(score)}<small>/ 100</small></span>${status(score)}<span class="muted">${known} ${t("initialized")} ${state.rooms.length}</span></div><div class="dashboard"><section class="house-panel theme-${state.theme} ${!houseImage?.activeUrl ? "builtin-house" : ""}" aria-label="${t("roomDetails")}"><div class="house-art"><img src="${esc(houseImage?.activeUrl || themeImage(state.theme))}" alt=""></div><div class="room-grid">${state.rooms.map((r) => `<button class="room-chip ${r.id}" data-room="${r.id}"><span>${r.icon} ${label(r.name)}</span>${status(roomScore(state, r.id))}</button>`).join("")}</div></section>${board()}</div><section class="suggestions"><div class="section-heading"><h2>${t("small")} <span class="sun">✺</span></h2><button class="text-button" data-page="tasks">${t("allTasks")}</button></div><div class="task-grid">${tasks()}</div></section>`;
}
function history() {
  return `<h1>${t("history")}</h1><div class="history-list">${
    state.completions.length
      ? [...state.completions]
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((c) => {
            const task = state.tasks.find((t) => t.id === c.taskId)!,
              allowed = owner() || user().canValidate;
            return `<article class="card history-entry"><div><h3>${label(task.name)}</h3><p>${t("for")} <strong>${esc(state.members.find((m) => m.id === c.performerId)?.name)}</strong> · ${t("by")} ${esc(state.members.find((m) => m.id === c.authorId)?.name)}</p><small>${esc(dateText(c.performedAt))} · ${c.minutes} min · ${c.roomIds.map((id) => label(state.rooms.find((r) => r.id === id)!.name)).join(", ")}</small></div><div><span class="points">${c.points} pts</span><p class="status">${t(c.status)}</p>${allowed && c.status === "provisional" && c.authorId !== user().id ? `<button data-status="validated" data-id="${c.id}">${t("validate")}</button><button data-status="rejected" data-id="${c.id}">${t("reject")}</button>` : ""}${allowed && c.status === "validated" ? `<button data-status="cancelled" data-id="${c.id}">${t("undo")}</button>` : ""}</div></article>`;
          })
          .join("")
      : `<p class="card">${t("noHistory")}</p>`
  }</div>`;
}
function invitationSettings() {
  if (!live || !owner()) return "";
  return `<section class="card settings-card"><h2>${t("invitations")}</h2><p>${t("invitationHelp")}</p><form id="invite-form"><label>${t("email")}<input name="email" type="email" maxlength="254" autocomplete="email" required></label><button class="primary" type="submit">${t("sendInvitation")}</button></form><div class="dialog-actions"><button id="refresh-invitations">${t("refreshInvitations")}</button></div>${invitationError ? `<p role="alert">${esc(invitationError)}</p>` : ""}<ul class="invitation-list">${invitations.map(i => `<li><strong>${esc(i.email)}</strong><small>${esc(dateText(i.expiresAt))} · ${i.accepted ? t("invitationAccepted") : i.revoked ? t("invitationRevoked") : Date.parse(i.expiresAt) <= Date.now() ? t("invitationExpired") : t("invitationPending")}</small>${!i.revoked && !i.accepted && Date.parse(i.expiresAt) > Date.now() ? `<button data-revoke-invitation="${i.id}">${t("revokeInvitation")}</button>` : ""}</li>`).join("")}</ul></section>`;
}
async function refreshInvitations() {
  try { invitations = await invitationAction<Invitation[]>("list"); invitationError = ""; }
  catch { invitationError = t("invitationLoadError"); }
}
function setupBody() {
  if (pendingInvite) return `<h2>${t("joinHousehold")}</h2><form id="join-form"><label for="invitation-name">${t("yourName")}<input id="invitation-name" name="name" value="${esc(invitationName)}" maxlength="60" autocomplete="given-name" required></label><p id="join-error" role="alert">${esc(invitationError)}</p><div class="dialog-actions"><button type="button" id="discard-invitation">${t("discardInvitation")}</button><button class="primary" type="submit">${t("joinHousehold")}</button></div></form>`;
  return `<h2>${t("onboarding")}</h2><p>${t("onboardingHelp")}</p>${pendingInvite || wantsInvitation ? `<p>${t("invitationReceived")}</p>` : ""}<div class="onboarding-options"><section><h3>${t("newHousehold")}</h3><form id="setup-form"><label>${t("householdName")}<input name="householdName" maxlength="80" required></label><label>${t("yourName")}<input name="name" maxlength="60" required></label><button class="primary">${t("setup")}</button></form></section><section><h3>${t("joinHousehold")}</h3><p>${t("joinHelp")}</p><form id="join-form"><label>${t("yourName")}<input name="name" maxlength="60" required></label><label>${t("invitationLink")}<input name="token" type="url" value="${pendingInvite ? esc(`${location.origin}/#invite=${pendingInvite}`) : ""}" maxlength="500" autocomplete="off" required></label><p id="join-error" role="alert"></p><button class="primary" type="submit">${t("joinHousehold")}</button></form></section></div>`;
}
function settings() {
  return `<h1>${t("settings")}</h1>${invitationSettings()}<section class="card settings-card"><h2>${t("theme")}</h2><p>${t("themeHelp")}</p><div class="theme-grid">${(["warm", "modern", "modest"] as Theme[]).map((theme) => `<button class="theme-choice ${theme} ${state.theme === theme ? "selected" : ""}" aria-label="${t(theme)}" data-theme="${theme}" ${owner() ? "" : "disabled"} aria-pressed="${state.theme === theme}"><img src="${themeImage(theme)}" alt=""><span>${t(theme)}</span></button>`).join("")}</div></section>${owner() ? houseImageSettings(houseImage, lang, generatingHouse, houseImageError) : ""}${taskCatalog(state, lang)}<section class="card settings-card"><h2>${t("family")}</h2>${state.members.map((m) => `<div class="member"><span class="avatar">${esc(m.avatar)}</span><strong>${esc(m.name)}</strong><small>${t("trophies")}: ${trophies(state, m.id).firstTasks.length + trophies(state, m.id).milestones.length}</small></div>`).join("")}${owner() ? `<form id="member-form"><label>${t("memberName")}<input name="name" maxlength="60" required></label><label><select name="role"><option value="child">${t("child")}</option><option value="adult">${t("adult")}</option></select></label><button class="primary">${t("addMember")}</button></form>` : ""}</section>${owner() && !state.rooms.some((r) => r.id === "garden") ? `<button class="primary" id="add-garden">${t("addGarden")}</button>` : ""}`;
}
function accountPrivacyLink() {
  const label = lang === "fr" ? "Confidentialité et données personnelles" : "Privacy and personal data";
  const hint = lang === "fr" ? "s’ouvre dans un nouvel onglet" : "opens in a new tab";
  return `<a href="#privacy" target="_blank" rel="noopener">${label}<span class="sr-only"> — ${hint}</span></a>`;
}
function passwordVisibilityIcon(visible: boolean) {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${visible ? '<path d="m3 3 18 18"/>' : ""}</svg>`;
}
function passwordField(id: string, name: string, labelKey: "password" | "confirmPassword", signup: boolean) {
  return `<div class="password-field"><label for="${id}">${t(labelKey)}</label><div class="password-control"><input id="${id}" type="password" name="${name}" minlength="8" required autocomplete="${signup ? "new-password" : "current-password"}"${labelKey === "confirmPassword" ? ' aria-describedby="password-error"' : ""}><button type="button" class="password-toggle" data-password-toggle aria-controls="${id}" aria-pressed="false" aria-label="${t("show")}: ${t(labelKey)}">${passwordVisibilityIcon(false)}</button></div></div>`;
}
function dialog() {
  if (!modal || (!live && !["auth", "signup", "invitation-auth", "setup"].includes(modal))) return "";
  let body = "";
  if (modal === "task-editor") {
    body = taskEditor(state, lang, editingTaskId);
  } else if (modal === "declare") {
    const task =
      availableTasks(state, lang).find((t) => t.id === selectedTask) ||
      availableTasks(state, lang)[0];
    if (!task)
      return `<dialog open aria-modal="true"><button data-close>${t("back")}</button><p>${t("noTranslatedTasks")}</p></dialog><div class="backdrop"></div>`;
    selectedTask = task.id;
    const localDate = new Date(
      Date.now() - new Date().getTimezoneOffset() * 60000,
    )
      .toISOString()
      .slice(0, 16);
    body = `<h2>${t("declare")}</h2><form id="declare-form"><label>${t("task")}<select name="task">${availableTasks(
      state,
      lang,
    )
      .map(
        (x) =>
          `<option value="${x.id}" ${x.id === task.id ? "selected" : ""}>${label(x.name)}</option>`,
      )
      .join(
        "",
      )}</select></label><label>${t("performer")}<select name="performer">${state.members.map((m) => `<option value="${m.id}" ${m.id === user().id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label><fieldset><legend>${t("rooms")}</legend>${task.roomIds.map((id) => `<label class="check"><input type="checkbox" name="rooms" value="${id}" checked>${label(state.rooms.find((r) => r.id === id)!.name)}</label>`).join("")}</fieldset><div class="form-row"><label>${t("date")}<input type="datetime-local" name="date" value="${localDate}" required></label><label>${t("duration")}<input type="number" name="minutes" value="${task.minutes}" min="1" max="1440" step="1" required></label></div><output class="preview-points" id="point-preview">${task.minutes * task.difficulty} ${t("points")}</output><div id="duration-warning" hidden><p>${t("durationWarning")}</p><label class="check"><input type="checkbox" name="longConfirmed">${t("confirmDuration")}</label></div><p class="form-error" role="alert" id="form-error"></p><label class="check" id="duplicate-confirm" ${duplicate ? "" : "hidden"}><input type="checkbox" name="duplicateConfirmed">${t("confirmDuplicate")}</label><div class="dialog-actions"><button type="button" data-close>${t("cancel")}</button><button class="primary" type="submit">${t("save")}</button></div></form>`;
  } else if (modal === "invitation-auth") {
    body = `<h2>${lang === "fr" ? "Vous avez reçu une invitation" : "You received an invitation"}</h2><div class="dialog-actions"><button class="primary" data-open="signup">${t("signup")}</button><button data-open="auth">${t("connect")}</button></div>`;
  } else if (modal === "auth" || modal === "signup") {
    const signup = modal === "signup";
    body = `<h2>${t(signup ? "signup" : "connect")}</h2>${signup ? `<p>${t(pendingInvite && invitedEmail && invitationCanConfirm ? "invitedSignupHelp" : "signupHelp")}</p>` : ""}<p>${accountPrivacyLink()}</p>${!signup && (pendingInvite || wantsInvitation) ? `<p>${t("invitationReceived")}</p>` : ""}${!supabase ? `<p>${t("authMissing")}</p>` : `<form id="auth-form" name="${signup ? "tidykinly-signup" : "tidykinly-signin"}" method="post" data-language="${lang}" data-intent="${signup ? "signup" : "login"}"><label for="auth-email">${t("email")}<input id="auth-email" type="email" name="email" required value="${esc(pendingInvite ? invitedEmail : "")}" autocomplete="username" autocapitalize="none" spellcheck="false"></label>${pendingInvite && invitedEmail ? `<label for="auth-name">${t("yourName")}<input id="auth-name" name="memberName" maxlength="60" autocomplete="given-name" required></label>` : ""}${passwordField("auth-password", "password", "password", signup)}${signup ? passwordField("auth-password-confirmation", "confirmPassword", "confirmPassword", true) : ""}<p id="password-error" class="form-error" role="alert"></p><div class="dialog-actions"><button type="submit" class="primary">${t(pendingInvite && invitedEmail ? signup ? "signupJoin" : "signinJoin" : signup ? "signup" : "connect")}</button></div></form><p class="oauth-label">${t(signup ? "oauthSignup" : "oauthLogin")}</p><div class="oauth">${["Google", "X"].map((p) => `<button type="button" data-provider="${p.toLowerCase()}"><img src="/brands/${p.toLowerCase()}.${p === "Google" ? "png" : "svg"}" alt="" width="20" height="20">${p}</button>`).join("")}</div>`}`;
  } else if (modal === "setup") {
    body = setupBody();
  } else if (modal.startsWith("room:")) {
    const id = modal.split(":")[1],
      r = state.rooms.find((r) => r.id === id)!;
    body = `<h2>${r.icon} ${label(r.name)}</h2>${status(roomScore(state, id))}<ul class="room-tasks">${availableTasks(
      state,
      lang,
    )
      .filter((task) => task.roomIds.includes(id))
      .map(
        (task) =>
          `<li><strong>${label(task.name)}</strong><small>${latest(state, task.id, id) ? esc(dateText(new Date(Date.parse(latest(state, task.id, id)!) + (task.frequencyDays || 0) * DAY).toISOString())) : t("unknown")}</small><button data-task="${task.id}">${t("declare")}</button></li>`,
      )
      .join(
        "",
      )}</ul>${owner() ? `<p>${t("initHelp")}</p><button class="primary" data-initialize="${id}">${t("initialize")}</button>` : ""}`;
  }
  return `<dialog open aria-modal="true" aria-labelledby="dialog-title"><button class="close" data-close aria-label="${t("back")}">×</button><div id="dialog-title">${body}</div></dialog><div class="backdrop"></div>`;
}
function render() {
  const currentForm = document.querySelector<HTMLFormElement>("#auth-form");
  const intent = modal === "signup" ? "signup" : modal === "auth" ? "login" : null;
  // Generated-password tracking depends on continuous DOM attachment, not only
  // node identity or retained values. Do not rebuild an open account dialog.
  if (intent && currentForm?.dataset.intent === intent && currentForm.dataset.language === lang && !authenticated && !live && !isLegalPage(location.hash.slice(1))) {
    const feedback = document.querySelector<HTMLElement>("#feedback");
    if (feedback) {
      feedback.innerHTML = notice ? `<div class="notice" role="status">${esc(notice)}<button id="dismiss" aria-label="${t("back")}">×</button></div>` : "";
      feedback.querySelector("#dismiss")?.addEventListener("click", () => { notice = ""; render(); });
    }
    return;
  }
  document.documentElement.lang = lang;
  const route = location.hash.slice(1);
  const legal = isLegalPage(route);
  const footer = legalFooter(lang, environment);
  const languageButton = `<button id="language" class="text-button" aria-label="${lang === "fr" ? "Switch to English" : "Passer en français"}">${lang === "fr" ? "<strong>FR</strong> / EN" : "FR / <strong>EN</strong>"}</button>`;
  const accountButton = `<button class="text-button" ${authenticated ? 'id="logout"' : 'data-open="auth"'}>${authenticated ? t("logout") : t("connect")}</button>`;
  const feedback = notice ? `<div class="notice" role="status">${esc(notice)}<button id="dismiss" aria-label="${t("back")}">×</button></div>` : "";
  if (!live || legal) {
    app.innerHTML = `<div class="public-shell"><header class="public-header"><a class="brand" href="#home"><span>⌃</span>tidykinly</a><div>${languageButton}${accountButton}</div></header><main><div id="feedback">${feedback}</div>${legal ? legalPage(route, lang, environment) : householdFailed ? `<section class="card"><h1>${t("error")}</h1><button class="primary" id="retry-household">${lang === "fr" ? "Réessayer" : "Try again"}</button></section>` : authenticated ? `<section class="card"><h1>${t(pendingInvite ? "joinHousehold" : "onboarding")}</h1>${pendingInvite ? "" : `<p>${t("onboardingHelp")}</p>`}<button class="primary" data-open="setup">${pendingInvite ? t("joinHousehold") : `${t("setup")} / ${t("joinHousehold")}`}</button></section>` : publicHome(lang)}</main>${footer}</div>${dialog()}`;
  } else {
    app.innerHTML = `<div class="shell"><aside class="sidebar"><a class="brand" href="#home"><span>⌃</span>tidykinly</a><nav aria-label="Navigation">${["home", "tasks", "ranking", "history", "settings"].map((p) => `<button data-page="${p}" class="${page === p ? "active" : ""}" ${page === p ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon[p]}</span>${t(p as keyof typeof messages.fr)}</button>`).join("")}</nav><div class="sidebar-footer"><span>v0.10.0</span>${environment === "preprod" ? '<span class="preprod">Préprod</span>' : ""}</div></aside><main><div class="topbar"><span class="household">♧ ${esc(state.name)}</span><div>${languageButton}${accountButton}</div></div><div id="feedback">${feedback}</div>${page === "home" ? home() : page === "tasks" ? `<h1>${t("allTasks")}</h1><div class="task-grid">${tasks()}</div>` : page === "ranking" ? `<h1>${t("ranking")}</h1>${board()}` : page === "history" ? history() : settings()}${footer}</main></div>${dialog()}`;
  }
  bind();
  if (modal) {
    const d = document.querySelector("dialog")!;
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    setTimeout(
      () => d.querySelector<HTMLElement>("input,select,button:not(.close)")?.focus(),
      0,
    );
  }
}
function close() {
  modal = "";
  duplicate = false;
  render();
}
async function applyHouseImage(action: string, payload: unknown) {
  if (busy) return;
  busy = true;
  try { persist(await houseImageAction(action, payload)); await refreshHouseImage(); notice = t("saved"); }
  catch { notice = t("error"); }
  finally { busy = false; render(); }
}
function bind() {
  document.querySelector("#discard-invitation")?.addEventListener("click", () => {
    pendingInvite = ""; invitedEmail = ""; invitationName = ""; invitationLookup = null; invitationCanConfirm = false; invitationError = "";
    localStorage.removeItem("tidykinly.invitation"); render();
  });
  document.querySelector<HTMLFormElement>("#house-image-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (generatingHouse || busy) return;
    const form = event.target as HTMLFormElement;
    const fields = new FormData(form);
    generatingHouse = true;
    houseImageError = "";
    const description = String(fields.get("description"));
    render();
    try {
      await houseImageRequest({ description, confirmed: fields.get("consent") === "on", requestId: crypto.randomUUID() });
      await refreshHouseImage();
    } catch (error) {
      const code = error instanceof Error ? error.message : "generation_failed";
      houseImageError = houseImageCopy[lang][code as keyof typeof houseImageCopy.fr] || houseImageCopy[lang].generation_failed;
      await refreshHouseImage();
    } finally { generatingHouse = false; render(); }
  });
  document.querySelector("#refresh-house-image")?.addEventListener("click", () => void refreshHouseImage().then(render));
  document.querySelector<HTMLButtonElement>("#apply-house-image")?.addEventListener("click", event => {
    void applyHouseImage("apply", { id: (event.currentTarget as HTMLButtonElement).dataset.imageId });
  });
  document.querySelector("#retry-household")?.addEventListener("click", () => void restore());
  document
    .querySelectorAll<HTMLButtonElement>("[data-edit-task]")
    .forEach((button) => {
      button.onclick = () => {
        if (!canConfigureTasks(state)) return;
        editingTaskId = button.dataset.editTask!;
        modal = "task-editor";
        render();
      };
    });
  const taskForm = document.querySelector<HTMLFormElement>("#task-editor-form");
  if (taskForm) {
    taskForm.addEventListener("input", () => {
      const input = readTaskInput(taskForm, editingTaskId, lang);
      taskForm.querySelector("output")!.textContent =
        `${input.difficulty * input.minutes} ${t("points")}`;
    });
    taskForm.querySelector<HTMLSelectElement>("[name=recurrence]")!.onchange = (
      event,
    ) => {
      const recurring =
        (event.target as HTMLSelectElement).value === "recurring";
      taskForm.querySelector<HTMLElement>("#frequency-field")!.hidden =
        !recurring;
      const frequency = taskForm.querySelector<HTMLInputElement>(
        "[name=frequencyDays]",
      )!;
      frequency.disabled = !recurring;
      frequency.required = recurring;
    };
    taskForm.onsubmit = async (event) => {
      event.preventDefault();
      if (busy) return;
      const input = readTaskInput(taskForm, editingTaskId, lang);
      const error = taskForm.querySelector<HTMLElement>("#catalog-error")!;
      if (!input.roomIds.length) {
        error.textContent = t("selectRoom");
        return;
      }
      busy = true;
      const submit =
        taskForm.querySelector<HTMLButtonElement>("[type=submit]")!;
      submit.disabled = true;
      try {
        persist(
          await mutate("task-save", input),
        );
        modal = "";
        notice = t("taskSaved");
        render();
      } catch {
        error.textContent = t("taskSaveError");
      } finally {
        busy = false;
        submit.disabled = false;
      }
    };
  }

  document.querySelector("#add-garden")?.addEventListener("click", () => {
    void action("garden", {});
  });
  document.querySelectorAll<HTMLButtonElement>("[data-page]").forEach(
    (b) =>
      (b.onclick = () => {
        page = b.dataset.page!;
        if (page === "settings" && live) void Promise.all([refreshInvitations(), refreshHouseImage()]).then(render);
        modal = "";
        notice = "";
        render();
        window.scrollTo(0, 0);
      }),
  );
  document.querySelector("#language")?.addEventListener("click", () => {
    lang = lang === "fr" ? "en" : "fr";
    localStorage.setItem("tidykinly.lang", lang);
    render();
  });
  document.querySelector("#dismiss")?.addEventListener("click", () => {
    notice = "";
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-open]").forEach(
    (b) =>
      (b.onclick = async () => {
        wantsInvitation = b.hasAttribute("data-auth-invitation");
        if (pendingInvite && ["signup", "auth"].includes(b.dataset.open!)) await resolveInvitation();
        modal = wantsInvitation ? "invitation-auth" : b.dataset.open!;
        duplicate = false;
        render();
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-task]").forEach(
    (b) =>
      (b.onclick = () => {
        selectedTask = b.dataset.task!;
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
      (b.onclick = async () => {
        modal = `room:${b.dataset.room}`;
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
  document.querySelectorAll<HTMLButtonElement>("[data-theme]").forEach(
    (b) =>
      (b.onclick = async () => {
        void applyHouseImage("builtin", { theme: b.dataset.theme });
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-initialize]").forEach(
    (b) =>
      (b.onclick = () => {
        void action("initialize", { roomId: b.dataset.initialize });
      }),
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
      selectedTask = (e.target as HTMLSelectElement).value;
      render();
    };
    form.querySelector<HTMLInputElement>("[name=minutes]")!.oninput = (e) => {
      const n = Number((e.target as HTMLInputElement).value),
        task = state.tasks.find((t) => t.id === selectedTask)!;
      document.querySelector("#point-preview")!.textContent =
        `${n * task.difficulty} ${t("points")}`;
      document.querySelector<HTMLElement>("#duration-warning")!.hidden =
        n <= task.minutes * 2;
      form.querySelector<HTMLInputElement>("[name=longConfirmed]")!.checked =
        false;
    };
    let requestId = crypto.randomUUID();
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (busy) return;
      const f = new FormData(form),
        task = state.tasks.find((t) => t.id === selectedTask)!,
        err = document.querySelector("#form-error")!;
      if (
        Number(f.get("minutes")) > task.minutes * 2 &&
        !f.get("longConfirmed")
      ) {
        err.textContent = t("longConfirm");
        return;
      }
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
        minutes: Number(f.get("minutes")),
        confirmDuplicate: !!f.get("duplicateConfirmed"),
      };
      if (Date.parse(input.performedAt) > Date.now()) {
        err.textContent = t("future");
        return;
      }
      busy = true;
      try {
        persist(await mutate("declare", input));
        notice = t("saved");
        modal = "";
        duplicate = false;
        render();
      } catch (error) {
        if (error instanceof Error && error.message.includes("duplicate")) {
          err.textContent = t("duplicate");
          document.querySelector<HTMLElement>("#duplicate-confirm")!.hidden =
            false;
        } else err.textContent = t("error");
      } finally {
        busy = false;
      }
    };
  }
  document.querySelectorAll<HTMLButtonElement>("[data-password-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.getAttribute("aria-controls")!) as HTMLInputElement;
      const visible = input.type === "password";
      // Change the existing input in place: browser-managed fields stay attached.
      input.type = visible ? "text" : "password";
      button.setAttribute("aria-pressed", String(visible));
      const labelKey = input.name === "confirmPassword" ? "confirmPassword" : "password";
      button.setAttribute("aria-label", `${t(visible ? "hide" : "show")}: ${t(labelKey)}`);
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
        if (intent === "signup" && credentials.password !== String(f.get("confirmPassword"))) {
          document.querySelector<HTMLElement>("#password-error")!.textContent = t("passwordMismatch");
          document.querySelector<HTMLInputElement>('[name="confirmPassword"]')!.focus();
          return;
        }
        if (pendingInvite && invitedEmail && !String(f.get("memberName") || "").trim()) {
          document.querySelector<HTMLElement>("#password-error")!.textContent = t("invalidMemberName");
          document.querySelector<HTMLInputElement>("#auth-name")?.focus();
          return;
        }
        let result;
        if (intent === "signup" && pendingInvite && invitedEmail && invitationCanConfirm && credentials.email.trim().toLowerCase() === invitedEmail) {
          const response = await fetch("/api/invitation-signup", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...credentials, token: pendingInvite, language: lang }),
          });
          if (!response.ok) throw new Error("invitation_signup_failed");
          result = await supabase!.auth.signInWithPassword(credentials);
        } else result = intent === "signup"
          ? await supabase!.auth.signUp({ ...credentials, options: { emailRedirectTo: window.location.origin, data: { language: lang } } })
          : await supabase!.auth.signInWithPassword(credentials);
        const { data, error } = result;
        if (error) throw error;
        if (data.session) {
          const name = String(f.get("memberName") || "").trim();
          if (pendingInvite && invitedEmail && credentials.email.trim().toLowerCase() === invitedEmail && name) {
            invitationName = name;
            try { await acceptPendingInvitation(name); render(); }
            catch { invitationError = t("joinError"); await restore(); }
          } else await restore();
        }
        else {
          notice = t("authSent");
          modal = "";
          render();
        }
      } catch {
        // Leave the submitted fields attached after a retryable Auth failure.
        const error = document.querySelector<HTMLElement>("#password-error");
        if (error) error.textContent = t(modal === "signup" && pendingInvite && invitedEmail ? "invitedSignupError" : modal === "signup" ? "signupError" : "authError");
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
        const controls = document.querySelectorAll<HTMLButtonElement>("#auth-form button,[data-provider]");
        controls.forEach(button => button.disabled = true);
        try {
          const { error } = await supabase!.auth.signInWithOAuth({
            provider: b.dataset.provider as "google" | "x",
            options: {
              redirectTo: window.location.origin,
              ...(b.dataset.provider === "google" ? {
                scopes: "openid email profile",
                queryParams: { prompt: "select_account" },
              } : {}),
            },
          });
          if (error) throw error;
        } catch {
          sessionStorage.removeItem("tidykinly.oauth-flow");
          const error = document.querySelector<HTMLElement>("#password-error");
          if (error) error.textContent = t("oauthError");
        } finally {
          busy = false;
          controls.forEach(button => button.disabled = false);
        }
      }),
  );
  document.querySelector("#logout")?.addEventListener("click", async () => {
    await supabase!.auth.signOut();
    live = false;
    authenticated = false;
    invitations = [];
    houseImage = null;
    state = emptyState();
    page = "home";
    notice = "";
    modal = "";
    render();
  });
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
        modal = "";
        render();
      } catch {
        notice = t("error");
        render();
      } finally {
        busy = false;
      }
    });
  document.querySelector<HTMLFormElement>("#join-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    busy = true;
    const form = e.target as HTMLFormElement;
    const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    button.disabled = true;
    const f = new FormData(form);
    let token = pendingInvite || String(f.get("token") || "").trim();
    try {
      if (!pendingInvite) token = new URLSearchParams(new URL(token).hash.slice(1)).get("invite") || "";
      const joined = await invitationAction<State>("join", { token, memberName: f.get("name") });
      live = true;
      persist(joined);
      pendingInvite = ""; invitedEmail = ""; invitationName = ""; invitationLookup = null; invitationCanConfirm = false;
      localStorage.removeItem("tidykinly.invitation");
      modal = "";
      page = "home";
      notice = t("saved");
      render();
    } catch (error) {
      form.querySelector("#join-error")!.textContent = error instanceof Error && error.message.includes("rate_limited") ? t("joinLimit") : t("joinError");
    } finally { busy = false; button.disabled = false; }
  });
  const invitationOperation = async (operation: () => Promise<void>) => {
    if (busy) return;
    busy = true;
    document.querySelectorAll<HTMLButtonElement>("#invite-form button,[data-revoke-invitation]").forEach(b => b.disabled = true);
    try { await operation(); await refreshInvitations(); }
    catch (error) { notice = error instanceof Error && error.message === "mail_unavailable" ? t("mailUnavailable") : t("mailFailed"); }
    finally { busy = false; render(); }
  };
  document.querySelector<HTMLFormElement>("#invite-form")?.addEventListener("submit", e => {
    e.preventDefault();
    const email = String(new FormData(e.target as HTMLFormElement).get("email"));
    void invitationOperation(async () => { await sendInvitation(email, lang); notice = t("invitationSent"); });
  });
  document.querySelector("#refresh-invitations")?.addEventListener("click", () => void refreshInvitations().then(render));
  document.querySelectorAll<HTMLButtonElement>("[data-revoke-invitation]").forEach(b => b.onclick = () => void invitationOperation(async () => {
    await invitationAction("revoke", { id: b.dataset.revokeInvitation });
    notice = t("saved");
  }));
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
}
async function acceptPendingInvitation(name: string) {
  const joined = await invitationAction<State>("join", { token: pendingInvite, memberName: name });
  persist(joined); live = true; authenticated = true;
  pendingInvite = ""; invitedEmail = ""; invitationName = ""; invitationCanConfirm = false; invitationLookup = null;
  localStorage.removeItem("tidykinly.invitation");
  invitationError = ""; modal = ""; page = "home";
  await refreshHouseImage();
}
async function restore() {
  if (!supabase) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    await resolveInvitation();
    live = false; authenticated = false; state = emptyState();
    if (pendingInvite && !isLegalPage(location.hash.slice(1))) modal = ["auth", "signup"].includes(modal) ? modal : "invitation-auth";
    else if (modal !== "auth" && modal !== "signup") modal = "";
    render(); return;
  }
  authenticated = true;
  householdFailed = false;
  try {
    const loaded = await loadHousehold();
    if (loaded) {
      state = loaded;
      live = true;
      await refreshHouseImage();
      modal = "";
    } else { live = false; state = emptyState(); if (!isLegalPage(location.hash.slice(1))) modal = "setup"; }
    render();
  } catch {
    live = false; state = emptyState(); householdFailed = true;
    notice = t("error");
    render();
  }
}
supabase?.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    authenticated = false; live = false; householdFailed = false;
    state = emptyState(); invitations = []; houseImage = null; modal = ""; notice = "";
    render();
  }
});
if (environment === "preprod" && new URLSearchParams(location.search).has("auth-trace")) enableSignupTrace();
window.addEventListener("hashchange", () => {
  const token = new URLSearchParams(location.hash.slice(1)).get("invite");
  if (token && /^[a-f0-9]{32}$/i.test(token)) {
    modal = "";
    pendingInvite = token.toLowerCase(); invitedEmail = ""; invitationCanConfirm = false; invitationLookup = null;
    localStorage.setItem("tidykinly.invitation", pendingInvite);
    window.history.replaceState(null, "", location.pathname + location.search);
    void restore();
  } else { modal = ""; page = "home"; render(); }
});
const callbackUrl = new URL(location.href);
const failedOAuthFlow = consumeOAuthReturn(callbackUrl, sessionStorage);
if (failedOAuthFlow) {
  window.history.replaceState(null, "", callbackUrl.pathname + callbackUrl.search + callbackUrl.hash);
  modal = failedOAuthFlow;
  notice = t("oauthError");
}
render();
void restore();
setInterval(() => { if (authenticated && !modal) void restore(); }, 60000);
document.addEventListener("keydown", (e) => {
  if (!modal) return;
  if (e.key === "Escape") {
    close();
    return;
  }
  if (e.key === "Tab") {
    const items = [
      ...document.querySelectorAll<HTMLElement>(
        "dialog button,dialog input,dialog select,dialog a",
      ),
    ].filter((el) => !el.closest("[hidden]") && !el.hasAttribute("disabled"));
    const first = items[0],
      last = items.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }
});
