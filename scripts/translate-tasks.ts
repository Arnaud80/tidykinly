import { createClient } from "@supabase/supabase-js";
import { translateText, type TranslationJob } from "./lib/translation.ts";

if (process.env.TRANSLATION_ENABLED !== "true") {
  console.log("Task translation is disabled. No provider requests were sent.");
  process.exit(0);
}
const { SUPABASE_URL, SUPABASE_SECRET_KEY, GOOGLE_TRANSLATE_API_KEY } =
  process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !GOOGLE_TRANSLATE_API_KEY)
  throw new Error("Missing server-side translation configuration");
const client = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
let completed = 0;
for (let i = 0; i < 100; i++) {
  const { data, error } = await client.rpc("claim_task_translation");
  if (error) throw new Error("Could not claim a translation job");
  if (!data) break;
  const job = data as TranslationJob;
  let translated: string;
  try {
    translated = await translateText(job, GOOGLE_TRANSLATE_API_KEY);
  } catch {
    await client.rpc("finish_task_translation", {
      job_id: job.id,
      translated_text: null,
    });
    // Stop rather than repeatedly consuming quota on a provider outage.
    throw new Error(
      "Translation provider failed. The task remains hidden in its target language.",
    );
  }
  const result = await client.rpc("finish_task_translation", {
    job_id: job.id,
    translated_text: translated,
  });
  if (result.error) throw new Error("Could not save a translation");
  if (result.data) completed++;
}
console.log(`Completed ${completed} task translations.`);
