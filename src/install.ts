import { isAppInstalled, isIosDevice } from "./device.ts";

// Web app install capture. The browser fires `beforeinstallprompt` when the
// PWA criteria are met (manifest + service worker + HTTPS); we prevent the
// automatic mini-infobar and keep the event so the banners and the
// preferences block can trigger the native prompt on demand. iOS never fires
// it: instructions are shown instead.

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferredPrompt: InstallPromptEvent | null = null;
let listening = false;

export type InstallState = {
  installed: boolean;
  canPrompt: boolean;
  ios: boolean;
  installable: boolean;
};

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
    canPrompt,
    ios,
    installable: canPrompt || hasManualInstallPath(ios),
  };
}

// Triggers the native install prompt. Returns false when the browser did not
// offer one (iOS, unsupported, already handled): callers show instructions.
export async function promptInstall(): Promise<boolean> {
  const event = deferredPrompt;
  if (!event) return false;
  deferredPrompt = null;
  await event.prompt();
  return true;
}
