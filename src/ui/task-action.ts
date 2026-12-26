import { escapeHtml as esc } from "../html.ts";
import { messages, type Lang } from "../i18n.ts";
import { cleanlinessCopy } from "./cleanliness-copy.ts";

type TaskActionCardArgs = {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  due: boolean;
  lang: Lang;
  roomId?: string;
  // The task's own cleanliness: room cards pass 100 − the task need in that
  // room; the Tasks page passes the value of the most urgent configured room.
  cleanliness: number | null;
  points?: string;
};

export function taskActionCard({
  id,
  name,
  subtitle,
  icon,
  due,
  lang,
  roomId,
  cleanliness,
  points,
}: TaskActionCardArgs) {
  const status = messages[lang][due ? "needNow" : "needLater"];
  const value =
    cleanliness === null
      ? null
      : Math.max(0, Math.min(100, Math.round(cleanliness)));
  const percentage = value === null ? "—" : `${value} %`;
  const text = `${status} · ${percentage}`;
  const stateClass = due ? "is-due" : "is-planned";
  const accessible = [
    name,
    subtitle,
    status,
    `${cleanlinessCopy[lang].cleanliness} : ${percentage}`,
    points,
  ]
    .filter(Boolean)
    .join(" — ");
  return `<button type="button" class="task-card task-action-card ${stateClass}" data-task="${esc(id)}"${roomId ? ` data-from-room="${esc(roomId)}"` : ""} aria-label="${esc(accessible)}" title="${esc(accessible)}"><span class="task-icon" aria-hidden="true">${esc(icon)}</span><span class="task-card-body"><span class="task-copy"><strong>${esc(name)}</strong>${subtitle ? `<small>${esc(subtitle)}</small>` : ""}</span><span class="task-action ${stateClass}" aria-hidden="true">${esc(text)}</span></span>${points ? `<span class="points">${esc(points)}</span>` : ""}</button>`;
}
