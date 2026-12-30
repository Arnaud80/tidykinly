#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  copyFileSync,
  chmodSync,
} from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { requireLocalSupabase } from "./local-target.mjs";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cli = resolve(root, "node_modules/.bin/supabase");
const action = process.argv[2] ?? "start";
const network = "tidykinly-local-loopback";
function ensureNetwork() {
  const inspect = spawnSync("docker", ["network", "inspect", network], {
    encoding: "utf8",
  });
  if (inspect.status !== 0) {
    const created = spawnSync(
      "docker",
      [
        "network",
        "create",
        "--driver",
        "bridge",
        "--opt",
        "com.docker.network.bridge.host_binding_ipv4=127.0.0.1",
        network,
      ],
      { encoding: "utf8" },
    );
    if (created.status !== 0)
      throw new Error("Could not create the local loopback Docker network.");
  } else if (
    JSON.parse(inspect.stdout)[0].Options?.[
      "com.docker.network.bridge.host_binding_ipv4"
    ] !== "127.0.0.1"
  ) {
    throw new Error(
      "Unexpected Docker network binding; refusing to expose local services.",
    );
  }
}
function run(args, capture = false) {
  const result = spawnSync(
    cli,
    ["--workdir", root, "--network-id", network, ...args],
    {
      encoding: "utf8",
      stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
      maxBuffer: 16 * 1024 * 1024,
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`Local Supabase ${args[0]} failed (${result.status}).`);
  return result.stdout;
}
function applyLocalTaskRoomSchema() {
  // The local stack disables historical migration replay. Apply the idempotent
  // feature snapshot to existing volumes as well as freshly seeded databases.
  const result = spawnSync('docker', ['exec', '-i', 'supabase_db_tidykinly-local',
    'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'], {
    input: 'begin;\n' + [
      'task-rooms.sql', 'room-type-catalog.sql', 'retire-house-illustrations.sql',
      'mascot-cleanup.sql', 'account-profile.sql',
      'migrations/20261212120000_task_effort.sql',
      'migrations/20261212160000_validator_completion_corrections.sql',
      'migrations/20261213120000_multi_household_membership.sql',
      'migrations/20261213140000_refusal_reason_notification.sql',
      // Repair before the historical declaration backfill reads archived state.
      'migrations/20261226190000_task_config_security.sql',
      'migrations/20261212220000_declaration_comfort.sql',
      'migrations/20261219160000_household_admin_completion.sql',
      'household-managers.sql',
      'migrations/20261226105500_household_manager_task_save.sql',
      'migrations/20261226123000_task_icon_actions.sql',
      'migrations/20261226143000_single_character_icons.sql',
      // Reapply after every historical function-body replacement.
      'migrations/20261226190000_task_config_security.sql',
    ].map(file => readFileSync(resolve(root, 'supabase', file), 'utf8')).join('\n') + '\ncommit;\n',
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error('Could not upgrade the local task/room schema: ' + result.stderr);
}
function applyLocalNotificationsSchema() {
  // Run after fixtures as well as on existing volumes so the creation backfill
  // covers every local household. The module and its trigger are idempotent.
  const files = [
    'migrations/20261227190000_notifications_recap.sql',
    'migrations/20261227223000_notification_language_default.sql',
    'migrations/20261228000000_household_manager_legacy_flag_cleanup.sql',
    'migrations/20261229000000_notifications_push.sql',
  ];
  const sql = files.map(file => readFileSync(resolve(root, 'supabase', file), 'utf8')).join('\n');
  const result = spawnSync('docker', ['exec', '-i', 'supabase_db_tidykinly-local',
    'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'], {
    input: 'begin;\n' + sql + '\ncommit;\n',
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error('Could not upgrade the local notifications schema: ' + result.stderr);
}
function seedFixtures() {
  const result = spawnSync(process.execPath, ["--experimental-strip-types", resolve(root, "scripts/preprod-seed.ts")], { cwd: root, stdio: "inherit" });
  if (result.status !== 0) throw new Error("Could not populate local preproduction fixtures.");
}
function configure() {
  // Never print status: it includes the local service-role key.
  const values = Object.fromEntries(
    run(["status", "-o", "env"], true)
      .split("\n")
      .flatMap((line) => {
        const match = line.match(/^([A-Z_]+)="(.*)"$/);
        return match ? [[match[1], match[2]]] : [];
      }),
  );
  const url = requireLocalSupabase(values.API_URL);
  if (!values.ANON_KEY || !values.SERVICE_ROLE_KEY)
    throw new Error("Missing local Supabase keys.");
  const file = resolve(root, ".env.local"),
    backup = resolve(root, ".env.before-local-preprod");
  const old = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (old && !existsSync(backup)) {
    copyFileSync(file, backup);
    chmodSync(backup, 0o600);
  }
  const replacements = {
    VITE_SUPABASE_URL: url,
    VITE_SUPABASE_PUBLISHABLE_KEY: values.ANON_KEY,
    VITE_APP_ENV: "preprod",
    SUPABASE_URL: url,
    SUPABASE_SECRET_KEY: values.SERVICE_ROLE_KEY,
    TRANSLATION_ENABLED: "false",
    GOOGLE_TRANSLATE_API_KEY: "",
  };
  const lines = old.split("\n").filter((line) => {
    const assignment = line.trimStart().replace(/^export\s+/, "");
    const key = assignment.split("=", 1)[0].trim();
    return !Object.hasOwn(replacements, key);
  });
  writeFileSync(
    file,
    lines.join("\n").trimEnd() +
      "\n\n# Local preproduction generated by npm run preprod:start.\n" +
      Object.entries(replacements)
        .map(([key, value]) => `${key}=${value}`)
        .join("\n") +
      "\n",
    { mode: 0o600 },
  );
  chmodSync(file, 0o600);
  console.log(
    "Local preproduction ready. App: http://127.0.0.1:5173; Studio: http://127.0.0.1:55323; Auth mail: http://127.0.0.1:55324.",
  );
  console.log(
    "Data persists in project-specific Docker volumes. Translation API calls are disabled. Start the app with sh scripts/dev.sh.",
  );
}
try {
  if (action === "start") {
    ensureNetwork();
    run(["start"], true);
    configure();
    applyLocalTaskRoomSchema();
    seedFixtures();
    applyLocalNotificationsSchema();
  } else if (action === "env") configure();
  else if (action === "stop") run(["stop"]);
  else if (action === "reset") {
    if (
      process.argv.length !== 4 ||
      process.argv[3] !== "--confirm-local-reset"
    )
      throw new Error(
        "Reset deletes LOCAL data only. Pass --confirm-local-reset explicitly.",
      );
    run(["db", "reset", "--yes"]);
    configure();
    applyLocalTaskRoomSchema();
    seedFixtures();
    applyLocalNotificationsSchema();
  } else throw new Error("Expected start, stop, env, or reset.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
