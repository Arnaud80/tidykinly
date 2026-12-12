import {
  activeRooms,
  canConfigureTasks,
  availableTasks,
  suggestedRoomTasks,
  configFor,
  configuredRooms,
  taskTotals,
  roomPoints,
  roomPointTenths,
  type State,
  type Task,
  type TaskConfig,
  type TaskInput,
  type Catalog,
  type RoomType,
  type TaskTemplate,
} from "./domain.ts";
import { messages, type Lang } from "./i18n.ts";
import { roomCopy } from "./task-copy.ts";
import { roomTypeAdministration } from "./rooms.ts";
import { escapeHtml as esc } from "./html.ts";
export const defaultTaskConfig = (): TaskConfig => ({
  minutes: 15,
  difficulty: 2,
  frequencyDays: 7,
  factor: 3,
});
export function configFields(
  config: TaskConfig,
  prefix: string,
  lang: Lang,
  helpId = "task-impact-help",
) {
  const t = roomCopy[lang];
  return `<div class="config-fields"><label>${t.duration}<input name="${prefix}-minutes" type="number" min="1" max="1440" step="1" value="${config.minutes}" required></label><label class="rating-control"><span>${t.difficulty}<span data-range-value aria-hidden="true">${config.difficulty}</span></span><input aria-label="${t.difficulty}" aria-describedby="${prefix}-effort-help" type="range" name="${prefix}-difficulty" min="1" max="3" step="1" value="${config.difficulty}">${ratingScale(3)}</label><p class="muted impact-help effort-help" id="${prefix}-effort-help">${t.effortHelp}</p><label>${t.frequency}<small>${t.zero}</small><input name="${prefix}-frequencyDays" type="number" min="0" max="3650" step="1" value="${config.frequencyDays ?? 0}" required></label><label class="rating-control"><span>${t.impact}<span data-range-value aria-hidden="true">${config.factor}</span></span><input aria-label="${t.impact}" aria-describedby="${helpId}" type="range" name="${prefix}-factor" min="1" max="5" step="1" value="${config.factor}">${ratingScale()}</label></div>`;
}
function ratingScale(count = 5) {
  return `<span class="rating-scale" aria-hidden="true">${Array.from({ length: count }, (_, i) => `<span>${i + 1}</span>`).join("")}</span>`;
}
function summary(c: TaskConfig, lang: Lang) {
  const t = roomCopy[lang];
  return `${c.minutes} min · ${roomPoints(c.difficulty, c.minutes).toLocaleString(lang)} pts · ${c.frequencyDays ? messages[lang].everyDays.replace("{days}", String(c.frequencyDays)) : t.oneOff}`;
}
function help(lang: Lang) {
  return `<p class="muted impact-help" id="task-impact-help">${roomCopy[lang].scale} · ${messages[lang].cleanlinessImpactHelp}</p>`;
}
function footer(lang: Lang, text: string = messages[lang].save) {
  return `<p class="form-error" role="alert" data-editor-error></p><div class="dialog-actions"><button type="button" data-close>${messages[lang].cancel}</button><button class="primary" type="submit">${text}</button></div>`;
}
export function taskCatalog(
  state: State,
  lang: Lang,
  catalog: Catalog | null,
): string {
  const t = messages[lang],
    c = roomCopy[lang],
    editable = canConfigureTasks(state);
  return `<section class="card settings-card" aria-labelledby="catalog-heading"><div class="catalog-heading"><h2 id="catalog-heading">${c.householdTasks}</h2>${editable ? taskPicker(state, lang, catalog) : ""}</div>${!editable ? `<p class="muted">${c.permission}</p>` : ""}<div class="catalog-list">${
    availableTasks(state, lang)
      .map((task) => {
        const total = taskTotals(state, task);
        return `<article class="catalog-task"><div><h3>${esc(task.name[lang])}</h3><p>${
          configuredRooms(state, task)
            .map((r) => esc(r.name[lang]))
            .join(" · ") || c.noRooms
        }</p>${task.needsReview ? `<small>${c.needsReview}</small>` : ""}<span class="tag">${total.minutes} min · ${total.points} pts</span></div>${editable ? `<div class="catalog-actions"><button data-edit-task="${esc(task.id)}" aria-label="${t.editTask} : ${esc(task.name[lang])}">${t.editTask}</button><button data-archive-task="${esc(task.id)}">${c.archive}</button></div>` : ""}</article>`;
      })
      .join("") || `<p>${t.emptyCatalog}</p>`
  }</div></section>`;
}
export function siteAdministration(catalog: Catalog, lang: Lang, section: string) {
 const c=roomCopy[lang];
 if(!catalog.isAdmin)return "";
 return `
 ${section === "admin-templates" ? `<section class="card settings-card"><div class="catalog-heading"><h2>${c.admin}</h2><a href="/design-system/">Design System</a><button data-edit-template="">${c.newTemplate}</button></div>${catalog.templates.map((model) => `<article class="catalog-task"><div><h3>${esc(model.name[lang] || model.name.fr || model.name.en || c.draft)}</h3><small>${model.published ? c.published : c.draft}${model.isDefault ? " · " + c.isDefault : ""}</small></div><div class="catalog-actions"><button data-edit-template="${esc(model.id)}">${c.edit}</button><button data-archive-template="${esc(model.id)}">${c.archive}</button></div></article>`).join("")}</section>` : ""}${section === "admin-rooms" ? roomTypeAdministration(catalog, lang) : ""}`;
}
function taskPicker(state: State, lang: Lang, catalog: Catalog | null): string {
  const t = messages[lang],
    c = roomCopy[lang];
  const models = (catalog?.templates || [])
    .filter((model) => model.published)
    .sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
  return `<div class="task-add-picker"><button type="button" id="add-task-button" aria-haspopup="menu" aria-expanded="false" aria-controls="task-add-menu">${t.addTask}</button><div id="task-add-menu" class="task-add-menu" role="menu" aria-labelledby="add-task-button" hidden>${
    catalog
      ? models
          .map((model) => {
            const added = state.tasks.some(
              (task) => !task.archived && task.originTemplateId === model.id,
            );
            return `<button type="button" role="menuitem" tabindex="-1" data-import-template="${esc(model.id)}" ${added ? "disabled" : ""}>${esc(model.name[lang])}${added ? ` <small>· ${c.added}</small>` : ""}</button>`;
          })
          .join("") ||
        `<button type="button" role="menuitem" tabindex="-1" disabled>${c.empty}</button>`
      : `<button type="button" role="menuitem" tabindex="-1" data-refresh-catalog>${c.loadError} ${c.retry}</button>`
  }<div role="separator" class="task-add-separator"></div><button type="button" role="menuitem" tabindex="-1" data-edit-task="">${c.private}</button></div></div>`;
}
let taskPickerEvents: AbortController | undefined;
export function bindTaskPicker(): void {
  taskPickerEvents?.abort();
  taskPickerEvents = new AbortController();
  const signal = taskPickerEvents.signal;
  const button = document.querySelector<HTMLButtonElement>("#add-task-button"),
    menu = document.querySelector<HTMLElement>("#task-add-menu");
  if (!button || !menu) return;
  const items = () => [
    ...menu.querySelectorAll<HTMLButtonElement>(
      "[role=menuitem]:not(:disabled)",
    ),
  ];
  const close = (focus = false) => {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (focus) button.focus();
  };
  const place = () => {
    menu.style.transform = "";
    const box = button.getBoundingClientRect(),
      below = innerHeight - box.bottom - 16,
      above = box.top - 16;
    const up = below < Math.min(360, innerHeight / 2) && above > below;
    menu.classList.toggle("opens-up", up);
    menu.style.maxHeight = `${Math.max(100, Math.min(360, up ? above : below))}px`;
    const bounds = menu.getBoundingClientRect();
    const offset =
      bounds.left < 12
        ? 12 - bounds.left
        : bounds.right > innerWidth - 12
          ? innerWidth - 12 - bounds.right
          : 0;
    menu.style.transform = `translateX(${offset}px)`;
  };
  const open = (last = false) => {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    place();
    (last ? items().at(-1) : items()[0])?.focus();
  };
  button.onclick = () => {
    if (menu.hidden) open();
    else close(true);
  };
  button.onkeydown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      open(event.key === "ArrowUp");
    }
  };
  menu.onkeydown = (event) => {
    const choices = items(),
      index = choices.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === "Tab") {
      close(true);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? choices.length - 1
            : event.key === "ArrowDown"
              ? (index + 1) % choices.length
              : (index - 1 + choices.length) % choices.length;
      choices[next]?.focus();
    }
  };
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!menu.hidden && !button.parentElement!.contains(event.target as Node))
        close();
    },
    { signal },
  );
  window.addEventListener(
    "resize",
    () => {
      if (!menu.hidden) place();
    },
    { signal },
  );
}
export function taskEditor(state: State, lang: Lang, id: string): string {
  const t = messages[lang],
    c = roomCopy[lang],
    task = state.tasks.find((x) => x.id === id);
  const configs = Object.fromEntries(
    activeRooms(state).flatMap((r) => {
      const cfg = task ? configFor(task, r.id) : undefined;
      return cfg ? [[r.id, cfg]] : [];
    }),
  );
  const base = Object.values(configs)[0] || defaultTaskConfig();
  return `<h2>${id ? t.editTask : c.private}</h2><form id="task-editor-form"><label>${t.taskName}<input name="taskName" maxlength="120" value="${esc(task?.name[lang] ?? "")}" required></label><fieldset class="group-settings"><legend>${c.group}</legend>${configFields(base, "bulk", lang)}${help(lang)}<button type="button" data-apply-group>${c.apply}</button><small class="apply-help">${c.replace}</small></fieldset><fieldset><legend>${c.selected}</legend>${activeRooms(
    state,
  )
    .map(
      (r) =>
        `<div class="compact-room"><label class="check"><input type="checkbox" name="taskRooms" value="${esc(r.id)}" ${configs[r.id] ? "checked" : ""}>${esc(r.name[lang])}</label><div data-room-config="${esc(r.id)}">${configs[r.id] ? roomConfig(configs[r.id], r.id, lang) : ""}</div></div>`,
    )
    .join(
      "",
    )}</fieldset><output id="catalog-points" class="preview-points"></output>${footer(lang, t.save)}</form>`;
}
function roomConfig(c: TaskConfig, id: string, lang: Lang) {
  return `<details><summary><span data-config-summary>${summary(c, lang)}</span><span>${roomCopy[lang].customize}</span></summary>${configFields(c, `room-${id}`, lang)}</details>`;
}
export function readConfig(form: HTMLFormElement, prefix: string): TaskConfig {
  const data = new FormData(form),
    frequency = Number(data.get(`${prefix}-frequencyDays`));
  return {
    minutes: Number(data.get(`${prefix}-minutes`)),
    difficulty: Number(data.get(`${prefix}-difficulty`)),
    factor: Number(data.get(`${prefix}-factor`)),
    frequencyDays: frequency === 0 ? null : frequency,
  };
}
export function readTaskInput(
  form: HTMLFormElement,
  id: string,
  language: Lang,
): TaskInput {
  const data = new FormData(form),
    roomIds = data.getAll("taskRooms").map(String),
    configs = Object.fromEntries(
      roomIds.map((rid) => [rid, readConfig(form, `room-${rid}`)]),
    );
  return {
    ...(id ? { id } : {}),
    language,
    name: String(data.get("taskName") ?? ""),
    roomIds,
    configs,
    ...(Object.values(configs)[0] || readConfig(form, "bulk")),
  };
}
export function bindConfigForm(
  form: HTMLFormElement,
  lang: Lang,
  types = false,
) {
  const cache: Record<string, TaskConfig> = {};
  const selection = types ? "templateTypes" : "taskRooms",
    container = types ? "data-type-config" : "data-room-config",
    prefix = types ? "type-" : "room-";
  // Rooms whose saved settings already match the group fields follow them live:
  // editing a group field updates them, so "Save" alone records the change.
  // Customized rooms keep their settings until "Apply to checked rooms".
  const custom = new Set<string>();
  const base = readConfig(form, "bulk");
  form.querySelectorAll<HTMLElement>(`[${container}]`).forEach((box) => {
    const id = box.getAttribute(container)!;
    if (
      box.querySelector("input") &&
      JSON.stringify(readConfig(form, prefix + id)) !== JSON.stringify(base)
    )
      custom.add(id);
  });
  const remember = () =>
    form.querySelectorAll<HTMLElement>(`[${container}]`).forEach((box) => {
      if (box.querySelector("input"))
        cache[box.getAttribute(container)!] = readConfig(
          form,
          prefix + box.getAttribute(container),
        );
    });
  const update = () => {
    form
      .querySelectorAll<HTMLInputElement>("input[type=range]")
      .forEach((slider) => {
        slider
          .closest("label")!
          .querySelector("[data-range-value]")!.textContent = slider.value;
      });
    let mins = 0,
      tenths = 0;
    form
      .querySelectorAll<HTMLInputElement>(`[name=${selection}]:checked`)
      .forEach((input) => {
        const box = form.querySelector(
          `[${container}="${CSS.escape(input.value)}"]`,
        )!;
        if (!box.querySelector("input")) return;
        const cfg = readConfig(form, prefix + input.value);
        mins += cfg.minutes;
        tenths += roomPointTenths(cfg.difficulty, cfg.minutes);
        box.querySelector("[data-config-summary]")!.textContent = summary(
          cfg,
          lang,
        );
      });
    const output = form.querySelector("output");
    if (output)
      output.textContent = `${mins} min · ${Math.round(tenths / 10)} ${messages[lang].points}`;
  };
  form.addEventListener("input", update);
  form.addEventListener("input", (event) => {
    const input = event.target as HTMLInputElement;
    if (!input.name) return;
    if (input.name.startsWith("bulk-")) {
      const cfg = readConfig(form, "bulk");
      form
        .querySelectorAll<HTMLInputElement>(`[name=${selection}]:checked`)
        .forEach((checkbox) => {
          if (custom.has(checkbox.value)) return;
          (["minutes", "difficulty", "factor"] as const).forEach((key) => {
            const field = form.querySelector<HTMLInputElement>(
              `[name=${prefix}${CSS.escape(checkbox.value)}-${key}]`,
            );
            if (field) field.value = String(cfg[key]);
          });
          const frequency = form.querySelector<HTMLInputElement>(
            `[name=${prefix}${CSS.escape(checkbox.value)}-frequencyDays]`,
          );
          if (frequency) frequency.value = String(cfg.frequencyDays ?? 0);
        });
      update();
    } else if (input.name.startsWith(prefix)) {
      const box = input.closest(`[${container}]`);
      if (box) custom.add(box.getAttribute(container)!);
    }
  });
  form.addEventListener(
    "invalid",
    (event) => {
      const input = event.target as HTMLElement;
      const detail = input.closest("details");
      if (detail) detail.open = true;
    },
    true,
  );
  form
    .querySelectorAll<HTMLInputElement>(`[name=${selection}]`)
    .forEach((input) =>
      input.addEventListener("change", () => {
        remember();
        const box = form.querySelector(
          `[${container}="${CSS.escape(input.value)}"]`,
        )!;
        box.innerHTML = input.checked
          ? roomConfigWithPrefix(
              cache[input.value] || readConfig(form, "bulk"),
              input.value,
              lang,
              prefix,
            )
          : "";
        if (!input.checked) custom.delete(input.value);
        else if (
          cache[input.value] &&
          JSON.stringify(cache[input.value]) !==
            JSON.stringify(readConfig(form, "bulk"))
        )
          custom.add(input.value);
        else custom.delete(input.value);
        update();
      }),
    );
  form.querySelector("[data-apply-group]")?.addEventListener("click", () => {
    if (
      ![...form.querySelectorAll<HTMLInputElement>("[name^=bulk-]")].every(
        (input) => input.reportValidity(),
      )
    )
      return;
    const cfg = readConfig(form, "bulk");
    form
      .querySelectorAll<HTMLInputElement>(`[name=${selection}]:checked`)
      .forEach((input) => {
        cache[input.value] = { ...cfg };
        custom.delete(input.value);
        form.querySelector(
          `[${container}="${CSS.escape(input.value)}"]`,
        )!.innerHTML = roomConfigWithPrefix(cfg, input.value, lang, prefix);
      });
    update();
  });
  update();
}
function roomConfigWithPrefix(
  c: TaskConfig,
  id: string,
  lang: Lang,
  prefix: string,
) {
  return `<details><summary><span data-config-summary>${summary(c, lang)}</span><span>${roomCopy[lang].customize}</span></summary>${configFields(c, prefix + id, lang)}</details>`;
}
export function templateEditor(
  lang: Lang,
  model?: TaskTemplate,
  types: RoomType[] = [],
) {
  const c = roomCopy[lang],
    base = Object.values(model?.presets || {})[0] || defaultTaskConfig();
  return `<h2>${model ? c.edit : c.newTemplate}</h2><form id="template-editor-form"><label>${c.frName}<input name="fr" maxlength="120" value="${esc(model?.name.fr || "")}"></label><label>${c.enName}<input name="en" maxlength="120" value="${esc(model?.name.en || "")}"></label><fieldset class="group-settings"><legend>${c.group}</legend>${configFields(base, "bulk", lang)}${help(lang)}<button type="button" data-apply-group>${c.apply}</button><small>${c.replace}</small></fieldset><fieldset><legend>${c.types}</legend>${types
    .filter((type) => type.active || !!model?.presets[type.type])
    .map(
      (r) =>
        `<div class="compact-room"><label class="check"><input type="checkbox" name="templateTypes" value="${r.type}" ${model?.presets[r.type] ? "checked" : ""}>${esc(r.name[lang])}</label><div data-type-config="${r.type}">${model?.presets[r.type] ? roomConfigWithPrefix(model.presets[r.type], r.type, lang, "type-") : ""}</div></div>`,
    )
    .join(
      "",
    )}</fieldset><label class="check"><input type="checkbox" name="published" ${model?.published ? "checked" : ""}>${c.published}</label><label class="check"><input type="checkbox" name="isDefault" ${model?.isDefault ? "checked" : ""}>${c.isDefault}</label>${footer(lang)}</form>`;
}
export function roomSuggestions(state: State, roomId: string, lang: Lang) {
  const c = roomCopy[lang],
    r = state.rooms.find((x) => x.id === roomId)!;
  const suggestions = suggestedRoomTasks(state, roomId, lang);
  if (!suggestions.length) return "";
  return `<h2>${c.suggestions} · ${esc(r.name[lang])}</h2><form id="room-suggestions-form">${suggestions.map((task) => `<label class="check"><input type="checkbox" name="suggestedTasks" value="${esc(task.id)}" checked>${esc(task.name[lang])}</label>`).join("")}${footer(lang, c.save)}</form>`;
}
