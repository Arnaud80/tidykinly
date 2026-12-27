import { escapeHtml as esc } from "../html.ts";

// Fold toggle for settings sections: sections start collapsed and the expanded
// state itself is kept by the caller (bind applies it after each render so
// markup stays stateless).
export const foldToggle = (id: string, label: string) =>
  `<button type="button" class="fold-toggle" data-fold="${esc(id)}" aria-expanded="false" aria-controls="${esc(id)}" aria-label="${esc(label)}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>`;
