import "./activation-banners.css";
import type { Lang } from "../i18n.ts";
import { activationText, type ActivationCopyKey } from "./activation-copy.ts";
import { activationBannerMarkup } from "./activation-banner-view.ts";
import { installBannerVisible, pushBannerVisible, type BannerFlags } from "../activation-visibility.ts";
import { clearInstallConfirmation, confirmManualInstall, initInstallCapture, installState, promptInstall, type InstallState } from "../install.ts";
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

// Independent install and push banners before the app navigation, each with
// three choices: the action, "Later" (session snooze) and "Don't show again"
// (permanent per-device opt-out with a confirmation pointing to preferences).
// Manual install paths add an explicit "It's installed" confirmation because
// iOS does not notify the site when a home-screen shortcut is added.
export class ActivationBanners {
  private push: PushState | null = null;
  private install: InstallState = { installed: false, confirmation: null, canPrompt: false, ios: false, installable: false };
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
        {
          installed: this.install.installed,
          confirmed: this.install.confirmation !== null,
          installable: this.install.installable,
        },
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
    const manual = !this.install.canPrompt;
    const textKey = manual
      ? this.install.ios ? "bannerInstallIos" : "bannerInstallBrowser"
      : "bannerInstallText";
    return activationBannerMarkup({
      lang: this.hooks.lang(),
      kind: "install",
      labelKey: "bannerInstallLabel",
      textKey,
      action: manual ? "confirm-install" : "install",
      actionLabelKey: manual ? "bannerInstallConfirmedAction" : "bannerInstallAction",
    });
  }

  private pushBanner(): string {
    return activationBannerMarkup({
      lang: this.hooks.lang(),
      kind: "push",
      labelKey: "bannerPushLabel",
      textKey: "bannerPushText",
      action: "push",
      actionLabelKey: "bannerPushAction",
    });
  }

  // Preferences fallback: rendered on the account page right after the
  // notification preferences card, so both actions remain reachable after a
  // permanent dismissal. Manual paths offer the same explicit confirmation.
  installSection(): string {
    if (!this.hooks.live()) return "";
    const installed = this.install.installed;
    const confirmed = this.install.confirmation !== null;
    const done = installed || confirmed;
    const note = !done && !this.install.canPrompt
      ? `<p class="activation-banner-note">${esc(this.c(this.install.ios ? "bannerInstallIos" : "bannerInstallBrowser"))}</p>`
      : "";
    const action = done
      ? confirmed && !installed
        ? `<button type="button" class="activation-ghost activation-prefs-button" data-activation-reset-install>${esc(this.c("prefsInstallResetButton"))}</button>`
        : ""
      : this.install.canPrompt
        ? `<button type="button" class="activation-ghost activation-prefs-button" data-activation-install>${esc(this.c("prefsInstallButton"))}</button>`
        : `<button type="button" class="activation-ghost activation-prefs-button" data-activation-confirm-install>${esc(this.c("bannerInstallConfirmedAction"))}</button>`;
    const statusKey = installed
      ? "prefsInstallStatusInstalled"
      : confirmed ? "prefsInstallStatusConfirmed" : "prefsInstallStatusNot";
    return `<section class="card activation-prefs" aria-labelledby="activation-install-heading"><h2 id="activation-install-heading">${esc(this.c("prefsInstallTitle"))}</h2><p class="muted">${esc(this.c("prefsInstallHelp"))}</p><p class="activation-prefs-status">${esc(this.c(statusKey))}</p>${note}${action}</section>`;
  }

  bind(): void {
    document.querySelectorAll<HTMLButtonElement>("[data-activation-install]").forEach((button) => {
      button.onclick = () => void this.runInstall();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-activation-confirm-install]").forEach((button) => {
      button.onclick = () => this.runManualConfirm();
    });
    document.querySelectorAll<HTMLButtonElement>("[data-activation-reset-install]").forEach((button) => {
      button.onclick = () => this.runInstallReset();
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

  private runManualConfirm(): void {
    confirmManualInstall();
    this.install = installState();
    this.hooks.notify(this.c("bannerInstallConfirmed"));
  }

  private runInstallReset(): void {
    clearInstallConfirmation();
    localStorage.removeItem(dismissedKey("install"));
    sessionStorage.removeItem(snoozedKey("install"));
    this.install = installState();
    this.hooks.notify(this.c("bannerInstallReset"));
  }

  private async runInstall(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const outcome = await promptInstall();
      this.install = installState();
      if (this.install.installed || this.install.confirmation !== null || outcome === "accepted") {
        this.hooks.notify(this.c("bannerInstallDone"));
      } else if (outcome === "dismissed") {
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
