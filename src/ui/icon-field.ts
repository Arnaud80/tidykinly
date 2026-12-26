import { escapeHtml as esc } from "../html.ts";
import { messages, type Lang } from "../i18n.ts";
import { iconPicker, type IconKind } from "./icon-picker.ts";
import { itemIcon } from "./item-actions.ts";

/** The current icon and its inline picker, shared by all four editors. */
export function iconField(
  kind: IconKind,
  value: string,
  lang: Lang,
  itemName: string,
  editable: boolean,
  expanded = false,
): string {
  const c = messages[lang];
  const pickerId = "form-icon-picker";
  const label = `${editable ? c.editIcon : c.icon} : ${itemName}`;
  const control = itemIcon(value, label, editable
    ? { attribute: "data-icon-toggle", id: kind, expanded, controls: pickerId }
    : {});
  return `<div class="form-icon-editor">${control}<div class="form-icon-copy"><strong>${esc(c.icon)}</strong><small>${esc(editable ? c.iconHelp : c.iconReadonly)}</small></div></div>${editable ? `<div id="${pickerId}" class="form-icon-picker"${expanded ? "" : " hidden"}>${iconPicker(kind, value, lang)}</div>` : ""}`;
}

/** Only changed icons are sent for existing records; new records keep their default. */
export function iconValueChanged(form: HTMLFormElement, data: FormData): boolean {
  const initial = form.querySelector<HTMLElement>("[data-icon-picker]")?.dataset.initialValue;
  return data.has("icon") && String(data.get("icon")) !== (initial ?? "");
}
