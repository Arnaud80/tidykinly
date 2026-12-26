import { escapeHtml as esc } from "../html.ts";

export type ItemActionKind = "edit" | "delete" | "hide" | "restore";

const icons: Record<ItemActionKind, string> = {
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>`,
  delete: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>`,
  hide: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>`,
  restore: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/><path d="m4 4 16 16"/></svg>`,
};

/** A compact, labelled action used by household and administration lists. */
export function itemActionButton(
  kind: ItemActionKind,
  label: string,
  attribute: string,
  id: string,
  disabled = false,
): string {
  const className = kind === "edit" ? "edit" : kind === "delete" ? "delete" : "toggle";
  return `<button type="button" class="action-icon ${className}" ${attribute}="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}"${disabled ? " disabled" : ""}>${icons[kind]}</button>`;
}

/**
 * Render the leading item icon. A button is used only when the current user
 * may edit it; other members get a static, accessible image without a pencil.
 */
export function itemIcon(
  value: string,
  label: string,
  options: {
    attribute?: string;
    id?: string;
    expanded?: boolean;
    controls?: string;
    disabled?: boolean;
  } = {},
): string {
  const glyph = `<span class="icon-glyph" aria-hidden="true">${esc(value)}</span>`;
  if (!options.attribute)
    return `<span class="item-icon-static" role="img" aria-label="${esc(label)}">${glyph}</span>`;
  const expanded = options.expanded === undefined ? "" : ` aria-expanded="${options.expanded}"`;
  const controls = options.controls ? ` aria-controls="${esc(options.controls)}"` : "";
  return `<button type="button" class="customize-icon" ${options.attribute}="${esc(options.id ?? "")}" aria-label="${esc(label)}" title="${esc(label)}"${expanded}${controls}${options.disabled ? " disabled" : ""}>${glyph}<span class="icon-pencil" aria-hidden="true">${icons.edit}</span></button>`;
}
