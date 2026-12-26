import { escapeHtml as esc } from "../../src/html.ts";
import { iconPicker } from "../../src/ui/icon-picker.ts";

const copy = {
  fr: {
    badge: "Prototype · 1 proposition",
    language: "English",
    languageAria: "Switch to English",
    fiction: "Données fictives · aucune modification de l’application",
    title: "Des actions compactes, des icônes personnalisables",
    intro: "Les boutons texte deviennent des icônes à droite du nom dans les fiches du foyer et de l’administration. L’icône ouvre son sélecteur directement dans la fiche.",
    help: "Sur PC comme sur smartphone, le petit crayon reste visible. Sur PC, le survol ou le focus grise l’icône ; un clic ou un appui ouvre le sélecteur.",
    admin: "Administration du site",
    tasks: "Tâches du foyer",
    rooms: "Pièces",
    adminTasks: "Modèles de tâches",
    adminRooms: "Types de pièces",
    editTask: "Modifier la tâche",
    editRoom: "Modifier la pièce",
    editTemplate: "Modifier le modèle",
    editRoomType: "Modifier le type de pièce",
    deleteTask: "Supprimer la tâche",
    deleteRoom: "Supprimer la pièce",
    deleteTemplate: "Supprimer le modèle",
    editIcon: "Modifier l’icône",
    taskIcon: "Icône de la tâche",
    roomIcon: "Icône de la pièce",
    templateIcon: "Icône du modèle",
    roomTypeIcon: "Icône du type de pièce",
    iconHelp: "Choisissez un emoji ou saisissez une icône personnalisée.",
    taskName: "Nom de la tâche",
    roomName: "Nom de la pièce",
    templateName: "Nom du modèle",
    roomTypeName: "Nom du type de pièce",
    duration: "Durée (min)",
    type: "Type de pièce",
    hideRoomType: "Masquer le type",
    restoreRoomType: "Réactiver le type",
    active: "Actif",
    hidden: "Masqué",
    cancel: "Annuler",
    save: "Enregistrer",
    delete: "Supprimer",
    deleteTaskConfirm: "Supprimer cette tâche ? Son historique sera conservé.",
    deleteRoomConfirm: "Supprimer cette pièce ? Son historique sera conservé.",
    deleteTemplateConfirm: "Supprimer ce modèle ? Les copies déjà ajoutées aux foyers seront conservées.",
    saved: "Modifications fictives enregistrées. Rechargez la page pour réinitialiser.",
    deleted: "Suppression fictive confirmée. Rechargez la page pour réinitialiser.",
    toggled: "Visibilité fictive modifiée. Rechargez la page pour réinitialiser.",
  },
  en: {
    badge: "Prototype · 1 proposal",
    language: "Français",
    languageAria: "Passer au français",
    fiction: "Fictional data · no application changes",
    title: "Compact actions, customizable icons",
    intro: "Text buttons become icons to the right of the name in household and administration forms. The icon opens its picker directly inside the form.",
    help: "On desktop and smartphones, the small pencil stays visible. On desktop, hover or keyboard focus grays the icon; clicking or tapping opens the picker.",
    admin: "Site administration",
    tasks: "Household tasks",
    rooms: "Rooms",
    adminTasks: "Task templates",
    adminRooms: "Room types",
    editTask: "Edit task",
    editRoom: "Edit room",
    editTemplate: "Edit template",
    editRoomType: "Edit room type",
    deleteTask: "Delete task",
    deleteRoom: "Delete room",
    deleteTemplate: "Delete template",
    editIcon: "Edit icon",
    taskIcon: "Task icon",
    roomIcon: "Room icon",
    templateIcon: "Template icon",
    roomTypeIcon: "Room type icon",
    iconHelp: "Choose an emoji or enter a custom icon.",
    taskName: "Task name",
    roomName: "Room name",
    templateName: "Template name",
    roomTypeName: "Room type name",
    duration: "Duration (min)",
    type: "Room type",
    hideRoomType: "Hide type",
    restoreRoomType: "Restore type",
    active: "Active",
    hidden: "Hidden",
    cancel: "Cancel",
    save: "Save",
    delete: "Delete",
    deleteTaskConfirm: "Delete this task? Its history will be preserved.",
    deleteRoomConfirm: "Delete this room? Its history will be preserved.",
    deleteTemplateConfirm: "Delete this template? Copies already added to households will be preserved.",
    saved: "Fictional changes saved. Reload to reset.",
    deleted: "Fictional deletion confirmed. Reload to reset.",
    toggled: "Fictional visibility changed. Reload to reset.",
  },
};

const kindCopy = {
  task: { title: "tasks", edit: "editTask", delete: "deleteTask", icon: "taskIcon", name: "taskName", confirm: "deleteTaskConfirm", picker: "task" },
  room: { title: "rooms", edit: "editRoom", delete: "deleteRoom", icon: "roomIcon", name: "roomName", confirm: "deleteRoomConfirm", picker: "room" },
  template: { title: "adminTasks", edit: "editTemplate", delete: "deleteTemplate", icon: "templateIcon", name: "templateName", confirm: "deleteTemplateConfirm", picker: "task" },
  roomType: { title: "adminRooms", edit: "editRoomType", icon: "roomTypeIcon", name: "roomTypeName", picker: "room" },
};
const pencil = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>`;
const trash = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>`;
const eye = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>`;
const eyeOff = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/><path d="m4 4 16 16"/></svg>`;
const initialItems = () => ({
  task: [
    { id: "vacuum", icon: "🧹", name: { fr: "Passer l’aspirateur", en: "Vacuum" }, meta: { fr: "Salon · 20 min · 30 pts", en: "Living room · 20 min · 30 pts" } },
    { id: "counter", icon: "🧽", name: { fr: "Nettoyer le plan de travail", en: "Clean the worktop" }, meta: { fr: "Cuisine · 10 min · 20 pts", en: "Kitchen · 10 min · 20 pts" } },
  ],
  room: [
    { id: "kitchen", icon: "🍲", name: { fr: "Cuisine", en: "Kitchen" }, meta: { fr: "Propreté : 48 %", en: "Cleanliness: 48%" } },
    { id: "living", icon: "🛋️", name: { fr: "Salon", en: "Living room" }, meta: { fr: "Propreté : 82 %", en: "Cleanliness: 82%" } },
  ],
  template: [
    { id: "vacuum-template", icon: "🧹", name: { fr: "Aspirateur", en: "Vacuuming" }, meta: { fr: "Publié · ajouté aux nouveaux foyers", en: "Published · added to new households" } },
    { id: "windows-template", icon: "🪟", name: { fr: "Nettoyer les vitres", en: "Clean windows" }, meta: { fr: "Brouillon", en: "Draft" } },
  ],
  roomType: [
    { id: "kitchen-type", icon: "🍲", name: { fr: "Cuisine", en: "Kitchen" }, active: true, required: false },
    { id: "custom-type", icon: "🏠", name: { fr: "Pièce personnalisée", en: "Custom room" }, active: true, required: true },
  ],
});
let items = initialItems();
let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "fr";
let editing = null;
let deleting = null;
let draftIcon = "";
const t = () => copy[lang];
const editorDialog = document.querySelector("#editor-dialog");
const deleteDialog = document.querySelector("#delete-dialog");
const notice = document.querySelector("#notice");

function itemName(kind, item) {
  return item.name[lang];
}

function customizeButton(kind, item, extra = "") {
  const label = `${t().editIcon} : ${itemName(kind, item)}`;
  return `<button type="button" class="customize-icon" data-customize-kind="${kind}" data-customize-id="${esc(item.id)}" aria-label="${esc(label)}" title="${esc(label)}" ${extra}><span class="icon-glyph" aria-hidden="true">${esc(item.icon)}</span><span class="icon-pencil" aria-hidden="true">${pencil}</span></button>`;
}

function actionButton(kind, item, action, disabled = false) {
  const edit = action === "edit";
  const label = `${t()[kindCopy[kind][action]]} : ${itemName(kind, item)}`;
  return `<button type="button" class="action-icon ${edit ? "edit" : "delete"}" data-${action}-kind="${kind}" data-${action}-id="${esc(item.id)}" aria-label="${esc(label)}" title="${esc(label)}" ${disabled ? "disabled" : ""}>${edit ? pencil : trash}</button>`;
}

function toggleButton(item) {
  const label = `${item.active ? t().hideRoomType : t().restoreRoomType} : ${itemName("roomType", item)}`;
  return `<button type="button" class="action-icon toggle" data-toggle-kind="roomType" data-toggle-id="${esc(item.id)}" aria-label="${esc(label)}" title="${esc(label)}" ${item.required ? "disabled" : ""}>${item.active ? eye : eyeOff}</button>`;
}

function settingsSection(kind) {
  const admin = kind === "template" || kind === "roomType";
  return `<section class="settings-section" aria-labelledby="${kind}-title">${admin ? `<p class="eyebrow">${esc(t().admin)}</p>` : ""}<h2 id="${kind}-title" tabindex="-1">${esc(t()[kindCopy[kind].title])}</h2><div class="settings-list">${items[kind].map((item) => {
    const meta = kind === "roomType" ? (item.active ? t().active : t().hidden) : item.meta[lang];
    const actions = kind === "roomType"
      ? `${actionButton(kind, item, "edit")}${toggleButton(item)}`
      : `${actionButton(kind, item, "edit")}${actionButton(kind, item, "delete", kind === "room" && items.room.length === 1)}`;
    return `<article class="settings-item">${customizeButton(kind, item)}<div class="item-copy"><h3>${esc(itemName(kind, item))}</h3><p>${esc(meta)}</p></div><div class="item-actions">${actions}</div></article>`;
  }).join("")}</div></section>`;
}

function render() {
  document.documentElement.lang = lang;
  document.querySelector("#prototype-badge").textContent = t().badge;
  document.querySelector("#language").textContent = t().language;
  document.querySelector("#language").setAttribute("aria-label", t().languageAria);
  document.querySelector("#fiction-label").textContent = t().fiction;
  document.querySelector("#page-title").textContent = t().title;
  document.querySelector("#intro").textContent = t().intro;
  document.querySelector("#prototype-help").textContent = t().help;
  document.querySelector("#settings-preview").innerHTML = ["task", "room", "template", "roomType"].map(settingsSection).join("");
}

function openEditor(kind, id, trigger, showPicker) {
  const item = items[kind].find((entry) => entry.id === id);
  if (!item) return;
  editing = { kind, id, trigger };
  draftIcon = item.icon;
  renderEditor(showPicker);
  if (!editorDialog.open) editorDialog.showModal();
  if (showPicker) editorDialog.querySelector("[data-icon-choice]")?.focus();
  else editorDialog.querySelector("[name=name]")?.focus();
}

function renderEditor(showPicker) {
  const { kind, id } = editing;
  const item = items[kind].find((entry) => entry.id === id);
  const config = kindCopy[kind];
  const details = kind === "task"
    ? `<label>${esc(t().duration)}<input name="duration" type="number" min="1" max="1440" value="20" required></label>`
    : kind === "room"
      ? `<label>${esc(t().type)}<select name="type"><option>${esc(itemName(kind, item))}</option></select></label>`
      : "";
  editorDialog.innerHTML = `<form id="editor-form"><h2 id="editor-title">${esc(t()[config.edit])}</h2><div class="form-icon-editor">${customizeButton(kind, item, `id="form-icon-toggle" aria-expanded="${showPicker}" aria-controls="form-icon-picker"`)}<div class="form-icon-copy"><strong>${esc(t()[config.icon])}</strong><small>${esc(t().iconHelp)}</small></div></div><div id="form-icon-picker" ${showPicker ? "" : "hidden"}>${iconPicker(config.picker, draftIcon, lang)}</div><label>${esc(t()[config.name])}<input name="name" maxlength="${kind === "task" || kind === "template" ? 120 : 80}" value="${esc(itemName(kind, item))}" required></label>${details}<div class="dialog-actions"><button type="button" data-close-editor>${esc(t().cancel)}</button><button class="primary" type="submit">${esc(t().save)}</button></div></form>`;
}

function closeEditor(returnFocus = true) {
  const trigger = editing?.trigger;
  editorDialog.close();
  editing = null;
  if (returnFocus) trigger?.focus();
}

function openDelete(kind, id, trigger) {
  const item = items[kind].find((entry) => entry.id === id);
  if (!item || !kindCopy[kind].delete) return;
  deleting = { kind, id, trigger };
  deleteDialog.innerHTML = `<form id="delete-form"><h2 id="delete-title">${esc(t()[kindCopy[kind].delete])}</h2><p>${esc(t()[kindCopy[kind].confirm])}</p><div class="dialog-actions"><button type="button" data-close-delete>${esc(t().cancel)}</button><button class="danger" type="submit">${esc(t().delete)}</button></div></form>`;
  if (!deleteDialog.open) deleteDialog.showModal();
  deleteDialog.querySelector("[data-close-delete]")?.focus();
}

function closeDelete(returnFocus = true) {
  const trigger = deleting?.trigger;
  deleteDialog.close();
  deleting = null;
  if (returnFocus) trigger?.focus();
}

document.querySelector("#language").addEventListener("click", () => {
  lang = lang === "fr" ? "en" : "fr";
  if (editorDialog.open) closeEditor(false);
  if (deleteDialog.open) closeDelete(false);
  notice.textContent = "";
  render();
});

document.querySelector("#settings-preview").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.customizeKind) openEditor(button.dataset.customizeKind, button.dataset.customizeId, button, true);
  else if (button.dataset.editKind) openEditor(button.dataset.editKind, button.dataset.editId, button, false);
  else if (button.dataset.deleteKind) openDelete(button.dataset.deleteKind, button.dataset.deleteId, button);
  else if (button.dataset.toggleKind) {
    const item = items[button.dataset.toggleKind].find((entry) => entry.id === button.dataset.toggleId);
    if (!item || item.required) return;
    item.active = !item.active;
    render();
    notice.textContent = t().toggled;
    document.querySelector(`[data-toggle-kind="roomType"][data-toggle-id="${item.id}"]`)?.focus();
  }
});

editorDialog.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "form-icon-toggle") {
    const panel = editorDialog.querySelector("#form-icon-picker");
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) panel.querySelector("[data-icon-choice]")?.focus();
  } else if (button.hasAttribute("data-close-editor")) closeEditor();
  else if (button.dataset.iconChoice) {
    draftIcon = button.dataset.iconChoice;
    editorDialog.querySelector(".icon-glyph").textContent = draftIcon;
    editorDialog.querySelector("[data-icon-current]").textContent = draftIcon;
    editorDialog.querySelector("[data-icon-input]").value = draftIcon;
    editorDialog.querySelectorAll("[data-icon-choice]").forEach((choice) => choice.setAttribute("aria-pressed", String(choice === button)));
  }
});

editorDialog.addEventListener("input", (event) => {
  if (!event.target.matches("[data-icon-input]")) return;
  draftIcon = event.target.value;
  editorDialog.querySelector(".icon-glyph").textContent = draftIcon;
  editorDialog.querySelector("[data-icon-current]").textContent = draftIcon;
  editorDialog.querySelectorAll("[data-icon-choice]").forEach((choice) => choice.setAttribute("aria-pressed", String(choice.dataset.iconChoice === draftIcon)));
});

editorDialog.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!editing) return;
  const { kind, id } = editing;
  const item = items[kind].find((entry) => entry.id === id);
  const data = new FormData(event.target);
  const name = String(data.get("name") || "").trim();
  const icon = String(data.get("icon") || draftIcon || "").trim();
  if (!name || !icon) return;
  item.name[lang] = name;
  item.icon = icon;
  closeEditor(false);
  render();
  notice.textContent = t().saved;
  document.querySelector(`[data-edit-kind="${kind}"][data-edit-id="${id}"]`)?.focus();
});

editorDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeEditor();
});

deleteDialog.addEventListener("click", (event) => {
  if (event.target.closest("[data-close-delete]")) closeDelete();
});

deleteDialog.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!deleting) return;
  const { kind, id } = deleting;
  items[kind] = items[kind].filter((item) => item.id !== id);
  closeDelete(false);
  render();
  notice.textContent = t().deleted;
  document.querySelector(`#${kind}-title`)?.focus();
});

deleteDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDelete();
});

render();
