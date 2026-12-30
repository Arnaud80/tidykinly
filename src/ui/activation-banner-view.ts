import { escapeHtml as esc } from "../html.ts";
import type { Lang } from "../i18n.ts";
import { activationText, type ActivationCopyKey } from "./activation-copy.ts";

export type ActivationBannerKind = "install" | "push";
export type ActivationBannerAction = "install" | "push" | "confirm-install";

export type ActivationBannerView = {
  lang: Lang;
  kind: ActivationBannerKind;
  labelKey: ActivationCopyKey;
  textKey: ActivationCopyKey;
  action: ActivationBannerAction;
  actionLabelKey: ActivationCopyKey;
  example?: boolean;
};

// Shared presentational renderer for the application and the administrator
// reference page. It has no DOM, storage, CSS or network dependency so the
// server-side reference can safely use the exact same markup.
export function activationBannerMarkup(view: ActivationBannerView): string {
  const t = (key: ActivationCopyKey) => activationText(view.lang, key);
  const example = view.example ? " data-example" : "";
  const primary = `<button type="button" class="activation-primary" data-activation-${view.action}${example}>${esc(t(view.actionLabelKey))}</button>`;
  const later = `<button type="button" class="activation-ghost activation-later" data-activation-snooze="${view.kind}"${example}>${esc(t("bannerLater"))}</button>`;
  const never = `<button type="button" class="activation-ghost activation-never" data-activation-dismiss="${view.kind}"${example}>${esc(t("bannerNever"))}</button>`;
  return `<div class="activation-banner" data-activation-banner="${view.kind}" role="region" aria-label="${esc(t(view.labelKey))}"><div class="activation-banner-inner"><p class="activation-banner-text">${esc(t(view.textKey))}</p><div class="activation-banner-actions">${primary}${later}${never}</div></div></div>`;
}
