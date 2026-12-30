import "./activation-banners.css";
import type { Lang } from "../i18n.ts";
import { activationText, type ActivationCopyKey } from "./activation-copy.ts";
import { installBannerVisible, pushBannerVisible, type BannerFlags } from "../activation-visibility.ts";
import { initInstallCapture, installState, promptInstall, type InstallState } from "../install.ts";
import { pushStatus, subscribePush, type PushState } from "../push.ts";

const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);

type BannerKind = "install" | "push";
const dismissedKey = (kind: BannerKind) => `tidykinly.banner.${kind}.dismissed`;
const snoozedKey = (kind: BannerKind) => `tidykinly.banner.${kind}.snoozed`;

export type ActivationHooks = {
  lang: () => Lang;
  live: () => boolean;
  render: () => void;
  notify: (message: string) => void;
};

// Two discreet, independent banners under the topbar (install + push), each
// with three choices: the action, "Later" (session snooze) and "Don't show
// again" (permanent per-device opt-out with a confirmation pointing to
// preferences). Visibility rules live in src/activation-visibility.ts; this
// class only feeds them real state and wires the interactions.
export class ActivationBanners {
  private push: PushState | null = null;
  private install: InstallState = { installed: false, canPrompt: false, ios: false, installable: false };
  private busy = false;

  constructor(private hooks: ActivationHooks) {
    this.install = installState();
    initInstallCapture(() => {
      this.install = installState();
      this.hooks.render();
    });
  }

  private c(key: ActivationCopyKey): string {
    return activationText(this.hooks.lang(), key);
  }

  private flags(kind: BannerKind): BannerFlags {
    return {
      dismissed: localStorage.getItem(dismissedKey(kind)) === "1",
      snoozed: sessionStorage.getItem(snoozedKey(kind)) === "1",
    };
  }

  async refresh(): Promise<void> {
    this.install = installState();
    if (!this.hooks.live()) {
      this.push = null;
      return;
    }
    try {
      this.push = await pushStatus();
    } catch {
      this.push = null;
    }
  }

  private installVisible(): boolean {
    return this.hooks.live()
      && installBannerVisible(
        { installed: this.install.installed, installable: this.install.installable },
        this.flags("install"),
      );
  }

  private pushVisible(): boolean {
    const push = this.push;
    if (!push || !this.hooks.live()) return false;
    return pushBannerVisible(
      {
        live: true,
        configured: push.configured,
        supported: push.supported,
        permission: push.permission,
        subscribed: push.subscribed,
      },
      this.flags("push"),
    );
  }

  banners(): string {
    if (!this.hooks.live()) return "";
    const parts: string[] = [];
    if (this.installVisible()) parts.push(this.installBanner());
    if (this.pushVisible()) parts.push(this.pushBanner());
    return parts.length ? `<div class="activation-banners">${parts.join("")}</div>` : "";
  }

  private installBanner(): string {
    const note = this.install.canPrompt
      ? ""
      : `<small class="activation-banner-note">${esc(this.c(this.install.ios ? "bannerInstallIos" : "bannerInstallBrowser"))}</small>`;
    const action = this.install.canPrompt
      ? `<button type="button" class="activation-primary" data-activation-install>${esc(this.c("bannerInstallAction"))}</button>`
      : "";
    return `<div class="activation-banner" data-activation-banner="install" role="region" aria-label="${esc(this.c("bannerInstallLabel"))}"><p class="activation-banner-text">${esc(this.c("bannerInstallText"))}${note}</p><div class="activation-banner-actions">${action}<button type="button" class="activation-ghost" data-activation-snooze="install">${esc(this.c("bannerLater"))}</button><button type="button" class="activation-ghost" data-activation-dismiss="install">${esc(this.c("bannerNever"))}</button></div></div>`;
  }

  private pushBanner(): string {
    return `<div class="activation-banner" data-activation-banner="push" role="region" aria-label="${esc(this.c("bannerPushLabel"))}"><p class="activation-banner-text">${esc(this.c("bannerPushText"))}</p><div class="activation-banner-actions"><button type="button" class="activation-primary" data-activation-push>${esc(this.c("bannerPushAction"))}</button><button type="button" class="activation-ghost" data-activation-snooze="push">${esc(this.c("bannerLater"))}</button><button type="button" class="activation-ghost" data-activation-dismiss="push">${esc(this.c("bannerNever"))}</button></div></div>`;
  }

  // Preferences fallback: rendered on the account page right after the
  // notification preferences card, so both actions remain reachable after a
  // permanent dismissal.
  installSection(): string {
    if (!this.hooks.live()) return "";
    const installed = this.install.installed;
    const note = !installed && !this.install.canPrompt
      ? `<p class="activation-banner-note">${esc(this.c(this.install.ios ? "bannerInstallIos" : "bannerInstallBrowser"))}</p>`
      : "";
    const button = !installed && this.install.canPrompt
      ? `<button type="button" class="activation-ghost activation-prefs-button" data-activation-install>${esc(this.c("prefsInstallButton"))}</button>`
      : "";
    return `<section class="card activation-prefs" aria-labelledby="activation-install-heading"><h2 id="activation-install-heading">${esc(this.c("prefsInstallTitle"))}</h2><p class="muted">${esc(this.c("prefsInstallHelp"))}</p><p class="activation-prefs-status">${esc(this.c(installed ? "prefsInstallStatusInstalled" : "prefsInstallStatusNot"))}</p>${note}${button}</section>`;
  }

  bind(): void {
    document.querySelectorAll<HTMLButtonElement>("[data-activation-install]").forEach((button) => {
      button.onclick = () => void this.runInstall();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-activation-push]").forEach((button) => {
      button.onclick = () => void this.runPush();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-activation-snooze]").forEach((button) => {
      button.onclick = () => {
        const kind: BannerKind = button.dataset.activationSnooze === "push" ? "push" : "install";
        sessionStorage.setItem(snoozedKey(kind), "1");
        this.hooks.render();
      };
    });
    document.querySelectorAll<HTMLButtonElement>("[data-activation-dismiss]").forEach((button) => {
      button.onclick = () => {
        const kind: BannerKind = button.dataset.activationDismiss === "push" ? "push" : "install";
        localStorage.setItem(dismissedKey(kind), "1");
        this.hooks.notify(this.c(kind === "push" ? "bannerPushConfirm" : "bannerInstallConfirm"));
      };
    });
  }

  private async runInstall(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const prompted = await promptInstall();
      this.install = installState();
      if (this.install.installed) {
        this.hooks.notify(this.c("bannerInstallDone"));
      } else if (prompted) {
        // The native prompt was dismissed: snooze for the session rather than nag.
        sessionStorage.setItem(snoozedKey("install"), "1");
      }
    } finally {
      this.busy = false;
      this.hooks.render();
    }
  }

  private async runPush(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await subscribePush();
      this.hooks.notify(this.c("bannerPushDone"));
    } catch {
      this.hooks.notify(this.c("bannerPushError"));
    } finally {
      this.busy = false;
      await this.refresh();
      this.hooks.render();
    }
  }
}
