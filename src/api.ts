import { createClient } from "@supabase/supabase-js";
import { normalizeInvitationError } from "./invitation-error.ts";
import { readRecoveryReturn } from "./password-recovery.ts";
import type { State } from "./domain.ts";
const env = (import.meta as unknown as { env: Record<string, string> }).env;
export const environment = env.VITE_APP_ENV || "development";
const targetAllowed =
  environment !== "preprod" ||
  env.VITE_SUPABASE_URL === "http://127.0.0.1:55321" ||
  env.VITE_SUPABASE_URL === "http://localhost:55321";
export const recoveryReturn = readRecoveryReturn(new URL(location.href));
export const supabase =
  targetAllowed && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
        auth: { detectSessionInUrl: !recoveryReturn.active },
      })
    : null;
// Recovery credentials stay in this client's memory and never replace the account session.
export const recoveryAuth = recoveryReturn.active && supabase
  ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "tidykinly.recovery" },
    }).auth
  : null;
export async function loadHousehold(): Promise<State | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("household_snapshot");
  if (error) throw error;
  return data as State | null;
}
export async function mutate(action: string, payload: unknown): Promise<State> {
  if (!supabase) throw new Error("not_configured");
  const { data, error } = await supabase.rpc("household_action", {
    action,
    payload,
  });
  if (error) throw error;
  return data as State;
}
// The server keeps the account's active household; switching re-selects it.
export async function switchHousehold(householdId: string): Promise<State> {
  if (!supabase) throw new Error("not_configured");
  const { data, error } = await supabase.rpc("household_switch", {
    hid: householdId,
  });
  if (error) throw error;
  return data as State;
}

export type Invitation = {
  id: string;
  kind: "email";
  email: string;
  expiresAt: string;
  revoked: boolean;
  accepted: boolean;
};
export async function invitationAction<T>(
  action: string,
  payload: unknown = {},
): Promise<T> {
  if (!supabase) throw new Error("not_configured");
  const { data, error } = await supabase.rpc("household_invitation", {
    action,
    payload,
  });
  if (error) throw normalizeInvitationError(error);
  if (data?.error) throw new Error(data.error);
  return data as T;
}
export async function sendInvitation(email: string, language: string) {
  const { data } = await supabase!.auth.getSession();
  if (!data.session) throw new Error("unauthenticated");
  const response = await fetch("/api/invitations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify({ email, language }),
  });
  if (!response.ok)
    throw new Error(
      response.status === 503 ? "mail_unavailable" : "mail_failed",
    );
}

export async function taskCatalogAction(
  action = "list",
  payload: unknown = {},
): Promise<import("./domain.ts").Catalog> {
  if (!supabase) throw new Error("not_configured");
  const { data, error } = await supabase.rpc("task_catalog", {
    action,
    payload,
  });
  if (error) throw error;
  return data;
}

export async function invitationRecipient(
  token: string,
): Promise<{ email: string; canConfirm: boolean }> {
  if (!supabase) return { email: "", canConfirm: false };
  const { data, error } = await supabase.rpc("household_invitation_recipient", {
    token,
  });
  if (error) throw error;
  return {
    email: typeof data?.email === "string" ? data.email : "",
    canConfirm: data?.canConfirm === true,
  };
}
