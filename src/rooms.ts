import { cleanlinessIndicator } from "./ui/cleanliness.ts";
import {
  activeRooms,
  roomScore,
  canConfigureTasks,
  canAdministerHousehold,
  type State,
  type RoomType,
  type Catalog,
} from "./domain.ts";
import { escapeHtml as esc } from "./html.ts";
import { roomCopy, type Lang } from "./task-copy.ts";
import { foldToggle } from "./ui/fold.ts";
export function roomSettings(state: State, lang: Lang) {
  const t = roomCopy[lang],
    editable = canConfigureTasks(state),
    admin = canAdministerHousehold(state),
    rooms = activeRooms(state);
  return `<section class="card settings-card"><div class="catalog-heading"><h2>${t.rooms} · ${rooms.length}/20</h2>${editable ? `<button data-edit-room="" ${rooms.length >= 20 ? "disabled" : ""}>${t.addRoom}</button>` : ""}${foldToggle("fold-rooms", t.rooms)}</div><div id="fold-rooms" class="fold-body">${rooms.map((r) => `<div class="compact-room room-setting-row"><div class="room-setting-score"><span>${esc(r.icon)} ${esc(r.name[lang])}</span>${cleanlinessIndicator(roomScore(state, r.id), r.name[lang] || t.rooms, lang)}</div>${editable || admin ? `<div class="catalog-actions">${editable ? `<button data-edit-room="${esc(r.id)}">${t.edit}</button>` : ""}${admin ? `<button type="button" data-edit-room-icon="${esc(r.id)}" aria-label="${t.edit} — ${t.icon} : ${esc(r.name[lang])}">${t.icon}</button>` : ""}${editable ? `<button data-archive-room="${esc(r.id)}" ${rooms.length === 1 ? "disabled" : ""}>${t.archive}</button>` : ""}</div>` : ""}</div>`).join("")}</div></section>`;
}
export function roomEditor(
  state: State,
  lang: Lang,
  id: string,
  types: RoomType[] = [],
) {
  const t = roomCopy[lang],
    r = state.rooms.find((r) => r.id === id);
  if (!types.length)
    return `<h2>${t.type}</h2><p role="alert">${t.loadError}</p><button data-refresh-catalog>${t.retry}</button>`;
  const available = types.filter((x) => x.active || x.type === r?.type),
    selectedType = r?.type || "bedroom",
    // A single editable name prefilled with the chosen room type's default.
    defaultName = (type: string) =>
      types.find((x) => x.type === type)?.name[lang] || "",
    initialName = r
      ? r.customName || (r.type === "custom" ? "" : defaultName(r.type ?? "custom"))
      : defaultName(selectedType);
  return `<h2>${t[id ? "edit" : "addRoom"]}</h2><form id="room-editor-form"><label>${t.type}<select name="type">${available
    .map(
      (x) =>
        `<option value="${x.type}" data-name="${esc(x.name[lang])}" ${x.type === selectedType ? "selected" : ""}>${esc(x.name[lang])}${x.active ? "" : " · " + t.hiddenType}</option>`,
    )
    .join(
      "",
    )}</select></label><label>${t.roomName}<input name="customName" maxlength="80" value="${esc(initialName)}" ${selectedType === "custom" ? "required" : ""}></label><p class="form-error" role="alert" data-editor-error></p><div class="dialog-actions"><button type="button" data-close>${t.cancel}</button><button class="primary" type="submit">${t.save}</button></div></form>`;
}

export function roomTypeAdministration(catalog: Catalog, lang: Lang) {
  if (!catalog.isAdmin) return "";
  const t = roomCopy[lang];
  return `<section class="card settings-card" aria-labelledby="room-types-heading"><div class="catalog-heading"><h2 id="room-types-heading">${t.roomTypes}</h2><button data-edit-room-type="">${t.addRoomType}</button></div><p>${t.roomTypeHelp}</p>${(catalog.roomTypes || []).map((type) => `<article class="catalog-task"><div><h3>${esc(type.icon)} ${esc(type.name[lang])}</h3>${!type.active ? `<span class="tag">${t.hiddenType}</span>` : ""}${type.type === "custom" ? `<small>${t.customRequired}</small>` : ""}</div><div class="catalog-actions"><button data-edit-room-type="${esc(type.type)}" aria-label="${t.edit} : ${esc(type.name[lang])}">${t.edit}</button><button data-toggle-room-type="${esc(type.type)}" ${type.type === "custom" ? "disabled" : ""}>${type.active ? t.hideRoomType : t.restoreRoomType}</button></div></article>`).join("")}</section>`;
}
export function roomTypeEditor(lang: Lang, type?: RoomType) {
  const t = roomCopy[lang];
  return `<h2>${type ? t.edit : t.addRoomType}</h2><form id="room-type-editor-form"><label>${t.frName}<input name="fr" maxlength="80" value="${esc(type?.name.fr || "")}" required></label><label>${t.enName}<input name="en" maxlength="80" value="${esc(type?.name.en || "")}" required></label><label>${t.icon}<input name="icon" maxlength="16" value="${esc(type?.icon || "🏠")}" required></label><p class="form-error" role="alert" data-editor-error></p><div class="dialog-actions"><button type="button" data-close>${t.cancel}</button><button class="primary" type="submit">${t.save}</button></div></form>`;
}
