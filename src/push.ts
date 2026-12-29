import {
  pushSubscriptionRemove,
  pushSubscriptionSave,
  pushSubscriptionsStatus,
  vapidPublicKey,
} from "./api.ts";

// Browser-side Web Push subscription management. The VAPID public key is a
// build-time public value (VITE_VAPID_PUBLIC_KEY); without it the push UI stays
// hidden, like any unconfigured channel. Subscribing stores the endpoint in
// Supabase through the push_subscription_save RPC; the presence of a row is
// the opt-in used by the dispatch worker.

export type PushState = {
  configured: boolean;
  supported: boolean;
  iosNeedsHomeScreen: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
  devices: number;
};

function iosDevice(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function standalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
}

export function pushSupport(): { configured: boolean; supported: boolean; iosNeedsHomeScreen: boolean; permission: NotificationPermission | "unsupported" } {
  const configured = Boolean(vapidPublicKey);
  const supported = typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  const iosNeedsHomeScreen = iosDevice() && !standalone();
  const permission = supported ? Notification.permission : "unsupported";
  return { configured, supported: supported && !iosNeedsHomeScreen, iosNeedsHomeScreen, permission };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) output[index] = raw.charCodeAt(index);
  return output;
}

function keyToBase64(key: ArrayBuffer | null): string {
  if (!key) throw new Error("missing_subscription_key");
  const bytes = new Uint8Array(key);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function registration(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register("/sw.js");
}

export async function currentPushSubscription(): Promise<PushSubscription | null> {
  if (!pushSupport().supported) return null;
  const reg = await registration();
  return reg.pushManager.getSubscription();
}

export async function pushStatus(): Promise<PushState> {
  const support = pushSupport();
  let subscribed = false;
  let devices = 0;
  if (support.configured && support.supported) {
    try {
      subscribed = Boolean(await currentPushSubscription());
    } catch {
      subscribed = false;
    }
    try {
      const status = await pushSubscriptionsStatus();
      devices = Number(status?.count) || 0;
    } catch {
      devices = 0;
    }
  }
  return { ...support, subscribed, devices };
}

export async function subscribePush(): Promise<void> {
  const support = pushSupport();
  if (!support.configured) throw new Error("push_not_configured");
  if (!support.supported) throw new Error("push_unsupported");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("push_permission_denied");
  const reg = await registration();
  const subscription = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
  });
  const p256dh = keyToBase64(subscription.getKey("p256dh"));
  const auth = keyToBase64(subscription.getKey("auth"));
  await pushSubscriptionSave(subscription.endpoint, p256dh, auth);
}

export async function unsubscribePush(): Promise<void> {
  const subscription = await currentPushSubscription();
  if (!subscription) return;
  await pushSubscriptionRemove(subscription.endpoint);
  await subscription.unsubscribe();
}
