export function requireLocalSupabase(value) {
  if (
    value !== "http://127.0.0.1:55321" &&
    value !== "http://localhost:55321"
  ) {
    throw new Error(
      "Refusing non-local Supabase target. Expected port 55321 on loopback.",
    );
  }
  return value;
}
