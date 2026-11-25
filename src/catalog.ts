import {
  canConfigureTasks,
  availableTasks,
  type State,
  type Task,
  type TaskInput,
} from "./domain.ts";
import { messages, type Lang } from "./i18n.ts";
import { escapeHtml as esc } from "./html.ts";

export function taskCatalog(state: State, lang: Lang): string {
  const t = messages[lang],
    editable = canConfigureTasks(state);
  return `<section class="card settings-card" aria-labelledby="catalog-heading">
    <div class="catalog-heading"><h2 id="catalog-heading">${t.catalog}</h2>${editable ? `<button class="primary" data-edit-task="">＋ ${t.addTask}</button>` : ""}</div>
    ${!editable ? `<p class="muted">${t.catalogReadOnly}</p>` : ""}
    <div class="catalog-list">${
      availableTasks(state, lang)
        .map(
          (task) => `<article class="catalog-task">
      <div><h3>${esc(task.name[lang])}</h3><p class="catalog-rooms">${task.roomIds.map((id) => esc(state.rooms.find((room) => room.id === id)!.name[lang])).join(" · ")}</p>
      <dl class="task-properties"><div><dt>${t.difficulty}</dt><dd>${task.difficulty}</dd></div><div><dt>${t.referenceDuration}</dt><dd>${task.minutes} min</dd></div><div><dt>${t.cleanlinessFactor}</dt><dd>${task.factor}</dd></div><div><dt>${t.recurrence}</dt><dd>${task.frequencyDays === null ? t.oneOff : task.frequencyDays === 1 ? t.everyDay : t.everyDays.replace("{days}", String(task.frequencyDays))}</dd></div></dl></div>
      <div class="catalog-actions"><span class="points">${task.difficulty * task.minutes} pts</span>${editable ? `<button data-edit-task="${esc(task.id)}" aria-label="${t.editTask} : ${esc(task.name[lang])}">${t.editTask}</button>` : ""}</div>
    </article>`,
        )
        .join("") || `<p>${t.emptyCatalog}</p>`
    }</div>
  </section>`;
}

function ratingSlider(name: string, label: string, value: number, help?: string): string {
  return `<label class="rating-control"><span>${label} <span data-range-value aria-hidden="true">${value}</span></span><input type="range" aria-label="${esc(label)}" name="${name}" min="1" max="5" step="1" value="${value}" ${help ? `aria-describedby="${help}"` : ""}><span class="rating-scale" aria-hidden="true"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></span></label>`;
}

export function taskEditor(state: State, lang: Lang, id: string): string {
  const t = messages[lang];
  const task: Task = state.tasks.find((task) => task.id === id) ?? {
    id: "",
    name: { fr: "", en: "" },
    roomIds: state.rooms.slice(0, 1).map((room) => room.id),
    difficulty: 2,
    minutes: 15,
    frequencyDays: 7,
    factor: 3,
  };
  return `<h2>${id ? t.editTask : t.addTask}</h2><form id="task-editor-form">
    <label>${t.taskName}<input name="taskName" value="${esc(task.name[lang] ?? "")}" maxlength="120" required></label>
    <p class="muted">${t.translationHelp}</p>
    <fieldset><legend>${t.rooms}</legend>${state.rooms.map((room) => `<label class="check"><input type="checkbox" name="taskRooms" value="${esc(room.id)}" ${task.roomIds.includes(room.id) ? "checked" : ""}>${esc(room.name[lang])}</label>`).join("")}</fieldset>
    <div class="form-row">${ratingSlider("difficulty", t.difficulty, task.difficulty)}<label>${t.referenceDuration}<input type="number" name="referenceMinutes" value="${task.minutes}" min="1" max="1440" step="1" required></label></div>
    <div class="form-row"><div><label for="task-recurrence">${t.recurrence}</label><select id="task-recurrence" name="recurrence"><option value="recurring" ${task.frequencyDays !== null ? "selected" : ""}>${t.recurring}</option><option value="one-off" ${task.frequencyDays === null ? "selected" : ""}>${t.oneOff}</option></select></div><label id="frequency-field" ${task.frequencyDays === null ? "hidden" : ""}>${t.frequencyDays}<input name="frequencyDays" type="number" min="1" max="3650" step="1" value="${task.frequencyDays ?? 7}" ${task.frequencyDays === null ? "disabled" : "required"}></label></div>
    ${ratingSlider("factor", t.cleanlinessFactor, task.factor, "task-impact-help")}
    <p id="task-impact-help" class="muted">${t.cleanlinessImpactHelp}</p>
    <label for="catalog-points">${t.referencePoints}</label><output id="catalog-points" class="preview-points">${task.difficulty * task.minutes} ${t.points}</output>
    <p id="catalog-error" class="form-error" role="alert"></p>
    <div class="dialog-actions"><button type="button" data-close>${t.cancel}</button><button class="primary" type="submit">${t.save}</button></div>
  </form>`;
}

export function readTaskInput(
  form: HTMLFormElement,
  id: string,
  language: Lang,
): TaskInput {
  const data = new FormData(form);
  return {
    ...(id ? { id } : {}),
    language,
    name: String(data.get("taskName") ?? ""),
    roomIds: data.getAll("taskRooms").map(String),
    difficulty: Number(data.get("difficulty")),
    minutes: Number(data.get("referenceMinutes")),
    factor: Number(data.get("factor")),
    frequencyDays:
      data.get("recurrence") === "one-off"
        ? null
        : Number(data.get("frequencyDays")),
  };
}
