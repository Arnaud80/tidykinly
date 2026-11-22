import "./style.css";
import { taskCatalog, taskEditor, readTaskInput } from "./catalog.ts";
import {
  autoValidate,
  availableTasks,
  canConfigureTasks,
  saveTask,
  changeStatus,
  declare,
  houseScore,
  initializeRoom,
  latest,
  ranking,
  roomScore,
  scoreStatus,
  setTheme,
  trophies,
  DAY,
  type State,
  type Theme,
} from "./domain.ts";
import { demoState } from "./demo.ts";
import { messages, type Lang } from "./i18n.ts";
import { environment, loadHousehold, mutate, supabase } from "./api.ts";
const app = document.querySelector<HTMLDivElement>("#app")!;
let lang: Lang = localStorage.getItem("tidykinly.lang") === "en" ? "en" : "fr";
let state: State = demoState(),
  live = false,
  page = "home",
  period: "week" | "month" | "year" = "week",
  modal = "",
  selectedTask = "",
  editingTaskId = "",
  notice = "",
  busy = false,
  duplicate = false;
try {
  const saved = localStorage.getItem("tidykinly.demo.v1");
  if (saved) state = autoValidate(JSON.parse(saved));
} catch {
  localStorage.removeItem("tidykinly.demo.v1");
}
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
  if (!live) localStorage.setItem("tidykinly.demo.v1", JSON.stringify(state));
}
async function action(name: string, payload: unknown, local: () => State) {
  if (busy) return;
  busy = true;
  try {
    persist(live ? await mutate(name, payload) : local());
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
function home() {
  const score = houseScore(state),
    known = state.rooms.filter((r) => roomScore(state, r.id) !== null).length;
  return `<header class="hero"><div><p class="greeting">${t("hello")} ${esc(user().name)} <span class="sun">☀</span></p><h1>${t("headline")}</h1><p class="subtitle">${t("subtitle")}</p></div><button class="primary" data-open="declare">＋ ${t("declare")}</button></header><div class="summary"><span class="score">♧ ${score === null ? "—" : Math.round(score)}<small>/ 100</small></span>${status(score)}<span class="muted">${known} ${t("initialized")} ${state.rooms.length}</span></div><div class="dashboard"><section class="house-panel theme-${state.theme}" aria-label="${t("roomDetails")}"><div class="house-art"><img src="/house.png" alt=""></div><div class="room-grid">${state.rooms.map((r) => `<button class="room-chip ${r.id}" data-room="${r.id}"><span>${r.icon} ${label(r.name)}</span>${status(roomScore(state, r.id))}</button>`).join("")}</div></section>${board()}</div><section class="suggestions"><div class="section-heading"><h2>${t("small")} <span class="sun">✺</span></h2><button class="text-button" data-page="tasks">${t("allTasks")}</button></div><div class="task-grid">${tasks()}</div></section>`;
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
function settings() {
  return `<h1>${t("settings")}</h1>${taskCatalog(state, lang)}<section class="card settings-card"><h2>${t("theme")}</h2><p>${t("themeHelp")}</p><div class="theme-grid">${(["warm", "modern", "modest"] as Theme[]).map((theme) => `<button class="theme-choice ${theme} ${state.theme === theme ? "selected" : ""}" data-theme="${theme}" ${owner() ? "" : "disabled"} aria-pressed="${state.theme === theme}"><span aria-hidden="true">⌂</span>${t(theme)}</button>`).join("")}</div><small>${t("visualPending")}</small></section><section class="card settings-card"><h2>${t("family")}</h2>${state.members.map((m) => `<div class="member"><span class="avatar">${esc(m.avatar)}</span><strong>${esc(m.name)}</strong><small>${t("trophies")}: ${trophies(state, m.id).firstTasks.length + trophies(state, m.id).milestones.length}</small></div>`).join("")}<p>${t("membersHelp")}</p>${owner() ? `<form id="member-form"><label>${t("memberName")}<input name="name" maxlength="60" required></label><label><select name="role"><option value="child">${t("child")}</option><option value="adult">${t("adult")}</option></select></label><button class="primary">${t("addMember")}</button></form>` : ""}</section>${owner() && !state.rooms.some((r) => r.id === "garden") ? `<button class="primary" id="add-garden">${t("addGarden")}</button>` : ""}${!live ? `<button class="text-button danger" id="reset">${t("reset")}</button>` : ""}`;
}
function dialog() {
  if (!modal) return "";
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
  } else if (modal === "auth") {
    body = `<h2>${t("connect")}</h2><p>${t("authHelp")}</p>${!supabase ? `<p>${t("authMissing")}</p>` : `<form id="auth-form"><label>${t("email")}<input type="email" name="email" required autocomplete="email"></label><label>${t("password")}<input type="password" name="password" minlength="8" required autocomplete="current-password"></label><div class="dialog-actions"><button name="intent" value="signup">${t("signup")}</button><button name="intent" value="login" class="primary">${t("connect")}</button></div></form><div class="oauth">${["Google", "Apple", "X"].map((p) => `<button data-provider="${p === "X" ? "twitter" : p.toLowerCase()}">${p}</button>`).join("")}</div>`}`;
  } else if (modal === "setup") {
    body = `<h2>${t("newHousehold")}</h2><form id="setup-form"><label>${t("householdName")}<input name="householdName" maxlength="80" required></label><label>${t("yourName")}<input name="name" maxlength="60" required></label><button class="primary">${t("setup")}</button></form>`;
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
  document.documentElement.lang = lang;
  app.innerHTML = `<div class="shell"><aside class="sidebar"><a class="brand" href="#home"><span>⌃</span>tidykinly</a><nav aria-label="Navigation">${["home", "tasks", "ranking", "history", "settings"].map((p) => `<button data-page="${p}" class="${page === p ? "active" : ""}" ${page === p ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon[p]}</span>${t(p as keyof typeof messages.fr)}</button>`).join("")}</nav><div class="sidebar-footer"><span>v0.4.0</span>${environment === "preprod" ? '<span class="preprod">Préprod</span>' : ""}<small>${t("familyNote")}</small></div></aside><main><div class="topbar"><span class="household">♧ ${esc(state.name)}</span><div><button id="language" class="text-button" aria-label="${lang === "fr" ? "Switch to English" : "Passer en français"}">${lang === "fr" ? "<strong>FR</strong> / EN" : "FR / <strong>EN</strong>"}</button><button class="text-button" ${live ? 'id="logout"' : 'data-open="auth"'}>${live ? t("logout") : t("connect")}</button></div></div>${!live ? `<div class="demo-banner">${t("demo")}</div>` : ""}${notice ? `<div class="notice" role="status">${esc(notice)}<button id="dismiss" aria-label="${t("back")}">×</button></div>` : ""}${page === "home" ? home() : page === "tasks" ? `<h1>${t("allTasks")}</h1><div class="task-grid">${tasks()}</div>` : page === "ranking" ? `<h1>${t("ranking")}</h1>${board()}` : page === "history" ? history() : settings()}<footer>Tidykinly v0.4.0 ${environment === "preprod" ? '<b class="preprod">Préprod</b>' : ""} <span>·</span> ${t("subtitle")}</footer></main></div>${dialog()}`;
  bind();
  if (modal) {
    const d = document.querySelector("dialog")!;
    d.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    setTimeout(
      () =>
        d
          .querySelector<HTMLElement>("input,select,button:not(.close)")
          ?.focus(),
      0,
    );
  }
}
function close() {
  modal = "";
  duplicate = false;
  render();
}
function bind() {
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
          live ? await mutate("task-save", input) : saveTask(state, input),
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
    void action("garden", {}, () => ({
      ...state,
      rooms: [
        ...state.rooms,
        demoState().rooms.find((r) => r.id === "garden")!,
      ],
      tasks: [
        ...state.tasks,
        demoState().tasks.find((t) => t.id === "garden-task")!,
      ],
    }));
  });
  document.querySelectorAll<HTMLButtonElement>("[data-page]").forEach(
    (b) =>
      (b.onclick = () => {
        page = b.dataset.page!;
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
      (b.onclick = () => {
        modal = b.dataset.open!;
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
      (b.onclick = () => {
        modal = `room:${b.dataset.room}`;
        render();
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-period]").forEach(
    (b) =>
      (b.onclick = () => {
        period = b.dataset.period as typeof period;
        render();
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-theme]").forEach(
    (b) =>
      (b.onclick = () => {
        void action("theme", { theme: b.dataset.theme }, () =>
          setTheme(state, b.dataset.theme as Theme),
        );
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-initialize]").forEach(
    (b) =>
      (b.onclick = () => {
        void action("initialize", { roomId: b.dataset.initialize }, () =>
          initializeRoom(state, b.dataset.initialize!),
        );
      }),
  );
  document.querySelectorAll<HTMLButtonElement>("[data-status]").forEach(
    (b) =>
      (b.onclick = () => {
        void action(
          "status",
          { id: b.dataset.id, status: b.dataset.status },
          () =>
            changeStatus(
              state,
              b.dataset.id!,
              b.dataset.status as "validated" | "rejected" | "cancelled",
            ),
        );
      }),
  );
  document.querySelector("#reset")?.addEventListener("click", () => {
    if (confirm(t("resetConfirm"))) {
      persist(demoState());
      render();
    }
  });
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
        persist(live ? await mutate("declare", input) : declare(state, input));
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
  document
    .querySelector<HTMLFormElement>("#auth-form")
    ?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(e.target as HTMLFormElement),
        credentials = {
          email: String(f.get("email")),
          password: String(f.get("password")),
        };
      busy = true;
      try {
        const intent = (e as SubmitEvent).submitter?.getAttribute("value");
        const { data, error } =
          intent === "signup"
            ? await supabase!.auth.signUp(credentials)
            : await supabase!.auth.signInWithPassword(credentials);
        if (error) throw error;
        if (data.session) await restore();
        else {
          notice = t("authSent");
          modal = "";
          render();
        }
      } catch {
        notice = t("authError");
        render();
      } finally {
        busy = false;
      }
    });
  document.querySelectorAll<HTMLButtonElement>("[data-provider]").forEach(
    (b) =>
      (b.onclick = async () => {
        const { error } = await supabase!.auth.signInWithOAuth({
          provider: b.dataset.provider as "google" | "apple" | "twitter",
          options: { redirectTo: window.location.origin },
        });
        if (error) {
          notice = t("authError");
          render();
        }
      }),
  );
  document.querySelector("#logout")?.addEventListener("click", async () => {
    await supabase!.auth.signOut();
    live = false;
    state = demoState();
    try {
      state =
        JSON.parse(localStorage.getItem("tidykinly.demo.v1") || "null") ||
        state;
    } catch {}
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
  document
    .querySelector<HTMLFormElement>("#member-form")
    ?.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target as HTMLFormElement),
        name = String(f.get("name")).trim(),
        role = f.get("role") as "child" | "adult";
      if (!name) return;
      void action("member", { name, role }, () => ({
        ...state,
        members: [
          ...state.members,
          {
            id: crypto.randomUUID(),
            name,
            role,
            canValidate: false,
            avatar: name.slice(0, 1).toUpperCase(),
          },
        ],
      }));
    });
}
async function restore() {
  if (!supabase) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;
  try {
    const loaded = await loadHousehold();
    if (loaded) {
      state = loaded;
      live = true;
      modal = "";
    } else modal = "setup";
    render();
  } catch {
    notice = t("error");
    render();
  }
}
render();
void restore();
setInterval(() => {
  if (!live) {
    persist(autoValidate(state));
    if (!modal) render();
  } else if (!modal) {
    void restore();
  }
}, 60000);
document.addEventListener("keydown", (e) => {
  if (!modal) return;
  if (e.key === "Escape") {
    close();
    return;
  }
  if (e.key === "Tab") {
    const items = [
      ...document.querySelectorAll<HTMLElement>(
        "dialog button,dialog input,dialog select",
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
