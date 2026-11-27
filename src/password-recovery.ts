/** Recognize only recovery returns; never treat an ordinary account session as recovery. */
export function readRecoveryReturn(url: URL) {
  const fragment = new URLSearchParams(url.hash.slice(1));
  const active = url.searchParams.get("flow") === "recovery" || fragment.get("type") === "recovery";
  return {
    active,
    language: url.searchParams.get("lang") === "en" ? "en" as const : "fr" as const,
    accessToken: active ? fragment.get("access_token") || "" : "",
    refreshToken: active ? fragment.get("refresh_token") || "" : "",
    failed: active && (fragment.has("error") || fragment.has("error_code") || url.searchParams.has("error") || url.searchParams.has("error_code")),
  };
}

export function recoveryRedirect(origin: string, language: "fr" | "en") {
  const url = new URL("/", origin);
  url.searchParams.set("flow", "recovery");
  url.searchParams.set("lang", language);
  return url.href;
}

/** Remove credentials and untrusted errors while leaving unrelated navigation intact. */
export function cleanRecoveryReturn(url: URL) {
  for (const field of ["flow", "lang", "error", "error_code", "error_description", "error_uri"]) url.searchParams.delete(field);
  url.hash = "";
  return url.pathname + url.search;
}
