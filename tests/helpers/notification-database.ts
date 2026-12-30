import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

export const owner = "11111111-1111-4111-8111-111111111111";
export const other = "22222222-2222-4222-8222-222222222222";

const schemaFiles = [
  "schema.sql", "translations.sql", "invitations.sql", "task-rooms.sql",
  "room-type-catalog.sql", "retire-house-illustrations.sql", "mascot-cleanup.sql",
  "account-profile.sql", "migrations/20261212120000_task_effort.sql",
  "migrations/20261212160000_validator_completion_corrections.sql",
  "migrations/20261213120000_multi_household_membership.sql",
  "migrations/20261213140000_refusal_reason_notification.sql",
  "migrations/20261226190000_task_config_security.sql",
  "migrations/20261212220000_declaration_comfort.sql",
  "migrations/20261219160000_household_admin_completion.sql",
  "household-managers.sql",
  "migrations/20261226105500_household_manager_task_save.sql",
  "migrations/20261226123000_task_icon_actions.sql",
  "migrations/20261226143000_single_character_icons.sql",
  "migrations/20261226190000_task_config_security.sql", "migrations/20261227190000_notifications_recap.sql",
  "migrations/20261227223000_notification_language_default.sql",
  "migrations/20261228000000_household_manager_legacy_flag_cleanup.sql",
  "migrations/20261229000000_notifications_push.sql",
];

// Shared PGlite bootstrap for the notification database suites. Keeping the
// schema order and role helpers in one place prevents the suites from drifting
// while leaving their assertions and fixture data independent.
export async function createNotificationDatabase() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}'::jsonb);
    insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
     ('${owner}','owner@example.test',now(),'{"language":"fr"}'),
     ('${other}','other@example.test',now(),'{"language":"en"}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
  for (const file of schemaFiles) await db.exec(await readFile(`supabase/${file}`, "utf8"));

  const identity = async (id: string) => db.exec(`reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`);
  const service = async () => db.exec("reset role");
  const query = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows;
  const householdAction = async (action: string, payload: unknown = {}) => (await query("select public.household_action($1,$2::jsonb) data", [action, JSON.stringify(payload)]))[0].data;

  return { db, identity, service, query, householdAction };
}
