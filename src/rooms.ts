import { cleanlinessIndicator } from "./ui/cleanliness.ts";
import {
  activeRooms,
  roomScore,
  canConfigureTasks,
  canManageHousehold,
  type State,
  type RoomType,
  type Catalog,
} from "./domain.ts";
import { escapeHtml as esc } from "./html.ts";
import { roomCopy, type Lang } from "./task-copy.ts";
import { messages } from "./i18n.ts";
import { foldToggle } from "./ui/fold.ts";
import { iconField } from "./ui/icon-field.ts";
import { itemActionButton, itemIcon } from "./ui/item-actions.ts";
export function roomSettings(state: State, lang: Lang) {
  const t = roomCopy[lang],
    m = messages[lang],
    editable = canConfigureTasks(state),
    manager = canManageHousehold(state),
    rooms = activeRooms(state);
  return `<section class="card settings-card"><div class="catalog-heading"><h2>${t.rooms} · ${rooms.length}/20</h2>${editable ? `<button data-edit-room="" ${rooms.length >= 20 ? "disabled" : ""}>${t.addRoom}</button>` : ""}${foldToggle("fold-rooms", t.rooms)}</div><div id="fold-rooms" class="fold-body">${rooms.map((r) => {
    const name = r.name[lang] || t.rooms;
    const leading = itemIcon(r.icon, `${manager ? m.editIcon : t.icon} : ${name}`, manager ? { attribute: "data-edit-room-icon", id: r.id } : {});
    const actions = editable ? `<div class="catalog-actions item-actions">${itemActionButton("edit", `${t.edit} : ${name}`, "data-edit-room", r.id)}${itemActionButton("delete", `${t.archive} : ${name}`, "data-archive-room", r.id, rooms.length === 1)}</div>` : "";
    return `<div class="compact-room room-setting-row">${leading}<div class="room-setting-score"><span class="room-setting-name">${esc(name)}</span>${cleanlinessIndicator(roomScore(state, r.id), name, lang)}</div>${actions}</div>`;
  }).join("")}</div></section>`;
}
export function roomEditor(
  state: State,
  lang: Lang,
  id: string,
  types: RoomType[] = [],
  iconPickerOpen = false,
) {
  const t = roomCopy[lang],
    r = state.rooms.find((r) => r.id === id),
    manager = canManageHousehold(state);
  if (!types.length)
    return `<h2>${t.type}</h2><p role="alert">${t.loadError}</p><button data-refresh-catalog>${t.retry}</button>`;
  const available = types.filter((x) => x.active || x.type === r?.type),
    selectedType = r?.type || "bedroom",
    // A single editable name prefilled with the chosen room type's default.
    defaultName = (type: string) =>
      types.find((x) => x.type === type)?.name[lang] || "",
    initialName = r
      ? r.customName || (r.type === "custom" ? "" : defaultName(r.type ?? "custom"))
      : defaultName(selectedType),
    currentIcon = r?.icon || types.find((x) => x.type === selectedType)?.icon || "🏠";
  return `<h2>${t[id ? "edit" : "addRoom"]}</h2><form id="room-editor-form">${iconField("room", currentIcon, lang, initialName || t.roomName, manager, iconPickerOpen)}<label>${t.type}<select name="type">${available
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
  const t = roomCopy[lang], m = messages[lang];
  return `<section class="card settings-card" aria-labelledby="room-types-heading"><div class="catalog-heading"><h2 id="room-types-heading">${t.roomTypes}</h2><button data-edit-room-type="">${t.addRoomType}</button></div><p>${t.roomTypeHelp}</p>${(catalog.roomTypes || []).map((type) => {
    const name = type.name[lang];
    return `<article class="catalog-task">${itemIcon(type.icon, `${m.editIcon} : ${name}`, { attribute: "data-edit-room-type-icon", id: type.type })}<div class="catalog-item-copy"><h3>${esc(name)}</h3>${!type.active ? `<span class="tag">${t.hiddenType}</span>` : ""}${type.type === "custom" ? `<small>${t.customRequired}</small>` : ""}</div><div class="catalog-actions item-actions">${itemActionButton("edit", `${t.edit} : ${name}`, "data-edit-room-type", type.type)}${itemActionButton(type.active ? "hide" : "restore", `${type.active ? t.hideRoomType : t.restoreRoomType} : ${name}`, "data-toggle-room-type", type.type, type.type === "custom")}</div></article>`;
  }).join("")}</section>`;
}
export function roomTypeEditor(lang: Lang, type?: RoomType, iconPickerOpen = false) {
  const t = roomCopy[lang];
  return `<h2>${type ? t.edit : t.addRoomType}</h2><form id="room-type-editor-form">${iconField("room", type?.icon || "🏠", lang, type?.name[lang] || t.addRoomType, true, iconPickerOpen)}<label>${t.frName}<input name="fr" maxlength="80" value="${esc(type?.name.fr || "")}" required></label><label>${t.enName}<input name="en" maxlength="80" value="${esc(type?.name.en || "")}" required></label><p class="form-error" role="alert" data-editor-error></p><div class="dialog-actions"><button type="button" data-close>${t.cancel}</button><button class="primary" type="submit">${t.save}</button></div></form>`;
}
