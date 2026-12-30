// Pure visibility rules for the two activation banners. Kept free of DOM and
// storage access so every combination is unit-testable; the component
// (src/ui/activation-banners.ts) feeds it real state and persistence flags.

export type BannerFlags = {
  dismissed: boolean;
  snoozed: boolean;
};

export type InstallBannerContext = {
  installed: boolean;
  confirmed: boolean;
  installable: boolean;
};

export type PushBannerContext = {
  live: boolean;
  configured: boolean;
  supported: boolean;
  permission: "default" | "granted" | "denied" | "unsupported";
  subscribed: boolean;
};

// Install banner: any device (desktop included), while the app is neither
// running installed nor confirmed installed (native event or explicit manual
// confirmation), the browser can actually install it (native prompt, iOS
// instructions, or a Chromium/Safari desktop menu) and the banner was neither
// dismissed permanently nor snoozed for the session. Browsers without any
// install path (e.g. desktop Firefox) never see the proposal.
export function installBannerVisible(context: InstallBannerContext, flags: BannerFlags): boolean {
  return !context.installed && !context.confirmed && context.installable && !flags.dismissed && !flags.snoozed;
}

// Push banner: connected account, push configured, browser able to subscribe
// (on iOS this already requires the home-screen install, so the install
// banner shows first there), permission not denied, device not subscribed,
// and no dismissal/snooze flag.
export function pushBannerVisible(context: PushBannerContext, flags: BannerFlags): boolean {
  return context.live
    && context.configured
    && context.supported
    && context.permission !== "denied"
    && context.permission !== "unsupported"
    && !context.subscribed
    && !flags.dismissed
    && !flags.snoozed;
}
