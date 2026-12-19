import { escapeHtml as esc } from "../html.ts";
import { messages, type Lang } from "../i18n.ts";
import { cleanlinessCopy } from "./cleanliness-copy.ts";

type TaskActionButtonArgs = {
  id: string;
  name: string;
  due: boolean;
  need: number;
  lang: Lang;
  roomId?: string;
};

// Shared task action: the pill status and percentage are intentionally kept
// separate from the room cleanliness meter.
export function taskActionButton({
  id,
  name,
  due,
  need,
  lang,
  roomId,
}: TaskActionButtonArgs) {
  const status = messages[lang][due ? "due" : "done"];
  const value = Math.max(0, Math.min(100, Math.round(need)));
  const text = `${status} · ${value} %`;
  const accessible = `${name} — ${status} — ${cleanlinessCopy[lang].need} : ${value} %`;
  return `<button type="button" class="task-action ${due ? "is-due" : "is-done"}" data-task="${esc(id)}"${roomId ? ` data-from-room="${esc(roomId)}"` : ""} aria-label="${esc(accessible)}" title="${esc(accessible)}">${esc(text)}</button>`;
}
