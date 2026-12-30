// Shared device capability detection for the push channel (src/push.ts) and
// the app-install banners (src/install.ts). Kept DOM-light and side-effect
// free so visibility logic stays unit-testable.

export function isIosDevice(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
}

// True when the app runs installed (home-screen icon / desktop PWA window).
export function isAppInstalled(): boolean {
  return isStandalone();
}
