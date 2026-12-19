import { scoreStatus, type Room } from "../domain.ts";
import { escapeHtml as esc } from "../html.ts";
import type { Lang } from "../i18n.ts";
import { cleanlinessCopy } from "./cleanliness-copy.ts";
import { houseMascot } from "./mascot.ts";
export function cleanlinessMeter(
  score: number | null,
  name: string,
  lang: Lang,
) {
  const state = scoreStatus(score),
    label = cleanlinessCopy[lang].states[state];
  if (score === null)
    return `<div class="unknown-rail" role="img" aria-label="${esc(name)} — ${label}"></div>`;
  const text = `${Math.round(score)} / 100 — ${label}`;
  return `<meter class="meter ${state}" min="0" max="100" value="${score}" aria-label="${esc(name)}" aria-valuetext="${text}">${text}</meter>`;
}
export function cleanlinessIndicator(score: number | null, name: string, lang: Lang) {
  const label = cleanlinessCopy[lang].states[scoreStatus(score)];
  return `<div class="cleanliness-indicator"><small>${score === null ? label : `${Math.round(score)} % · ${label}`}</small>${cleanlinessMeter(score,name,lang)}</div>`;
}
export function roomCleanliness(
  room: Pick<Room, "id" | "name" | "icon">,
  score: number | null,
  lang: Lang,
  options?: { expanded?: boolean; details?: string },
) {
  const c = cleanlinessCopy[lang],
    name =
      room.name[lang] ||
      (lang === "fr" ? "Traduction en attente" : "Awaiting translation"),
    expanded = options?.expanded ?? false,
    detailsId = `room-details-${room.id}`,
    disclosure = options
      ? `aria-expanded="${expanded}"${expanded ? ` aria-controls="${esc(detailsId)}"` : ""}`
      : "";
  return `<article class="cleanliness-room${options ? " is-expandable" : ""}${expanded ? " is-expanded" : ""}"><button type="button" class="room-toggle" data-room="${esc(room.id)}" ${disclosure} aria-label="${options ? (expanded ? c.collapse : c.expand) : c.open} : ${esc(name)}"><span class="cleanliness-icon" aria-hidden="true">${esc(room.icon)}</span><span class="cleanliness-room-content"><span class="cleanliness-room-name"><strong>${esc(name)}</strong><small>${score === null ? c.states.unknown : `${Math.round(score)} % · ${c.states[scoreStatus(score)]}`}</small></span>${cleanlinessMeter(score, name, lang)}</span></button>${expanded && options ? `<div class="room-details" id="${esc(detailsId)}">${options.details ?? ""}</div>` : ""}</article>`;
}
export function companion(
  score: number | null,
  known: number,
  total: number,
  lang: Lang,
) {
  const c = cleanlinessCopy[lang],
    status = c.states[scoreStatus(score)];
  return `<section class="card companion-card" aria-label="${c.title}"><div class="companion-layout"><div><h2>${c.title}</h2><span class="status ${scoreStatus(score)}">${status}</span><div class="cleanliness-score"><strong>${score === null ? "—" : Math.round(score)}</strong>${score === null ? "" : "<span>/ 100</span>"}</div>${score === null ? `<p>${c.unknownHelp}</p>` : ""}<p class="coverage">${c.coverage(known, total)}${known < total ? `<br><small>${c.partial}</small>` : ""}</p></div>${houseMascot(score, lang)}</div></section>`;
}
export function motionButton(lang: Lang, paused: boolean, reduced: boolean) {
  const c = cleanlinessCopy[lang],
    text = reduced ? c.reduced : paused ? c.resume : c.pause;
  return `<button type="button" class="motion-control" data-motion aria-pressed="${paused}" ${reduced ? "disabled" : ""} aria-label="${text}"><span aria-hidden="true">${paused ? "▷" : "Ⅱ"}</span><span>${text}</span></button>`;
}
