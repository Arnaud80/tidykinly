import { createClient } from "@supabase/supabase-js";
import type { State } from "./domain.ts";
const env = (import.meta as unknown as { env: Record<string, string> }).env;
export const environment = env.VITE_APP_ENV || "development";
export const supabase =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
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
