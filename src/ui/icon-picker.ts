import { escapeHtml as esc } from "../html.ts";
import { messages, type Lang } from "../i18n.ts";
import "./icon-picker.css";

export type IconKind = "room" | "task";
const choices: Record<IconKind, string[]> = {
  room: ["🍲", "🛋️", "🛏️", "🛁", "🚽", "🌱"],
  task: ["🧹", "🧽", "🪣", "🧺", "🪥", "🧴"],
};

export function iconPicker(kind: IconKind, value: string, lang: Lang) {
  const c = messages[lang];
  return `<div class="icon-picker" data-icon-picker data-initial-value="${esc(value)}"><div class="icon-picker-current" data-icon-current aria-hidden="true">${esc(value)}</div><div class="icon-picker-grid" role="group" aria-label="${esc(c.icon)}">${choices[kind].map((icon) => `<button type="button" data-icon-choice="${esc(icon)}" aria-pressed="${value === icon}" aria-label="${esc(icon)}">${esc(icon)}</button>`).join("")}</div><label for="icon-value">${esc(c.customIcon)}</label><input id="icon-value" name="icon" data-icon-input maxlength="16" value="${esc(value)}" autocomplete="off" required><p class="muted">${esc(c.iconHelp)}</p></div>`;
}
