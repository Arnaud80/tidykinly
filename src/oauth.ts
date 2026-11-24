export type AccountFlow = "signup" | "auth";
const key = "tidykinly.oauth-flow";

// Store only navigation intent. Invitations retain their existing explicit acceptance flow.
export function rememberOAuthFlow(storage: Storage, flow: AccountFlow) {
  storage.setItem(key, flow);
}

export function consumeOAuthReturn(url: URL, storage: Storage): AccountFlow | null {
  const fragment = new URLSearchParams(url.hash.slice(1));
  const failed = fragment.has("error") || fragment.has("error_code") ||
    url.searchParams.has("error") || url.searchParams.has("error_code");
  const flow = storage.getItem(key) === "signup" ? "signup" : "auth";
  storage.removeItem(key);
  if (!failed) return null;
  // Never render provider error descriptions or leave them in the address bar.
  for (const field of ["error", "error_code", "error_description", "error_uri"]) {
    fragment.delete(field);
    url.searchParams.delete(field);
  }
  url.hash = fragment.toString();
  return flow;
}
