import {
  activeRooms,
  canConfigureTasks,
  type State,
  type Label,
} from "./domain.ts";
import { escapeHtml as esc } from "./html.ts";
import { roomCopy, type Lang } from "./task-copy.ts";
export const roomTypes: { type: string; name: Label; icon: string }[] = [
  ["bedroom", "Chambre", "Bedroom", "🛏️"],
  ["kitchen", "Cuisine", "Kitchen", "🍲"],
  ["bathroom", "Salle de bain", "Bathroom", "🛁"],
  ["toilet", "Toilettes", "Toilet", "🚽"],
  ["living", "Salon", "Living room", "🛋️"],
  ["garage", "Garage", "Garage", "🚗"],
  ["garden", "Jardin", "Garden", "🌱"],
  ["cellar", "Cave", "Cellar", "📦"],
  ["pantry", "Cellier", "Pantry", "🥫"],
  ["laundry", "Laverie", "Laundry room", "🧺"],
  ["custom", "Pièce personnalisée", "Custom room", "🏠"],
].map(([type, fr, en, icon]) => ({ type, name: { fr, en }, icon }));
export function roomSettings(state: State, lang: Lang) {
  const t = roomCopy[lang],
    editable = canConfigureTasks(state),
    rooms = activeRooms(state);
  return `<section class="card settings-card"><div class="catalog-heading"><h2>${t.rooms} · ${rooms.length}/10</h2>${editable ? `<button data-edit-room="">${t.addRoom}</button>` : ""}</div>${rooms.map((r) => `<div class="compact-room room-setting-row"><span>${r.icon} ${esc(r.name[lang])}</span>${editable ? `<div class="catalog-actions"><button data-edit-room="${esc(r.id)}">${t.edit}</button><button data-archive-room="${esc(r.id)}" ${rooms.length === 1 ? "disabled" : ""}>${t.archive}</button></div>` : ""}</div>`).join("")}</section>`;
}
export function roomEditor(state: State, lang: Lang, id: string) {
  const t = roomCopy[lang],
    r = state.rooms.find((r) => r.id === id);
  return `<h2>${t[id ? "edit" : "addRoom"]}</h2><form id="room-editor-form"><label>${t.type}<select name="type">${roomTypes.map((x) => `<option value="${x.type}" ${x.type === (r?.type || "bedroom") ? "selected" : ""}>${esc(x.name[lang])}</option>`).join("")}</select></label><label>${t.roomName}<input name="customName" maxlength="80" value="${esc(r?.customName || (r?.type === "custom" ? r.name[lang] : "") || "")}"></label><p class="form-error" role="alert" data-editor-error></p><div class="dialog-actions"><button type="button" data-close>${t.cancel}</button><button class="primary" type="submit">${t.save}</button></div></form>`;
}
