import { isAppInstalled, isIosDevice } from "./device.ts";

// Web app install capture. The browser fires `beforeinstallprompt` when the
// PWA criteria are met (manifest + service worker + HTTPS); we prevent the
// automatic mini-infobar and keep the event so the banners and the
// preferences block can trigger the native prompt on demand. iOS never fires
// it: instructions and an explicit user confirmation are shown instead.

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: "accepted" | "dismissed" }> };
export type InstallConfirmation = "native" | "manual" | null;
export type InstallPromptOutcome = "accepted" | "dismissed" | "unavailable";

export const installConfirmationKey = "tidykinly.install.confirmation";

export type InstallState = {
  installed: boolean;
  confirmation: InstallConfirmation;
  canPrompt: boolean;
  ios: boolean;
  installable: boolean;
};

let deferredPrompt: InstallPromptEvent | null = null;
let listening = false;
let memoryConfirmation: InstallConfirmation = null;

function readConfirmation(): InstallConfirmation {
  if (memoryConfirmation) return memoryConfirmation;
  if (typeof localStorage === "undefined") return null;
  try {
    const value = localStorage.getItem(installConfirmationKey);
    if (value === "native" || value === "manual") memoryConfirmation = value;
  } catch {
    // Storage can be unavailable in hardened browsing contexts; the in-memory
    // confirmation still hides the proposal for the current page lifetime.
  }
  return memoryConfirmation;
}

function storeConfirmation(value: Exclude<InstallConfirmation, null>): void {
  memoryConfirmation = value;
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(installConfirmationKey, value);
  } catch {
    // Keep the in-memory confirmation when persistent storage is blocked.
  }
}

export function initInstallCapture(onChange: () => void): void {
  if (listening) return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    onChange();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    // Chromium notifies native installation even when the current tab does not
    // switch to standalone mode. Remember it so the proposal stays hidden
    // after a reload instead of reappearing in the ordinary browser tab.
    storeConfirmation("native");
    onChange();
  });
}

// Browsers with a manual install path: iOS (Share sheet), Chromium and Safari
// desktops (menu entry). Desktop Firefox has none and must not see the proposal.
function hasManualInstallPath(ios: boolean): boolean {
  if (ios) return true;
  const ua = navigator.userAgent;
  return !/Firefox|FxiOS/i.test(ua);
}

export function installState(): InstallState {
  const ios = isIosDevice();
  const canPrompt = deferredPrompt !== null;
  return {
    installed: isAppInstalled(),
    confirmation: readConfirmation(),
    canPrompt,
    ios,
    installable: canPrompt || hasManualInstallPath(ios),
  };
}

// iOS and other manual paths cannot notify the site when the home-screen
// shortcut is added. The explicit "It's installed" action records that user
// declaration per device; standalone mode remains independently detected.
export function confirmManualInstall(): void {
  storeConfirmation("manual");
}

// Explicit preferences reset for an accidental confirmation or a later
// uninstall. Standalone detection itself remains browser-controlled.
export function clearInstallConfirmation(): void {
  memoryConfirmation = null;
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(installConfirmationKey);
  } catch {
    // The in-memory reset still applies when persistent storage is blocked.
  }
}

// Triggers the native install prompt and returns the actual user outcome when
// the browser exposes userChoice. Acceptance is recorded immediately so a
// delayed or missing appinstalled event cannot turn it into a false dismissal.
export async function promptInstall(): Promise<InstallPromptOutcome> {
  const event = deferredPrompt;
  if (!event) return "unavailable";
  deferredPrompt = null;
  await event.prompt();
  if (!event.userChoice) return "dismissed";
  const { outcome } = await event.userChoice;
  if (outcome === "accepted") storeConfirmation("native");
  return outcome;
}
