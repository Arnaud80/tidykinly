export type InvitationErrorShape = {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
};

// postgrest-js returns parsed plain objects unless throwOnError() is enabled.
// Give invitation callers an Error without discarding PostgREST diagnostics.
export function normalizeInvitationError(
  error: InvitationErrorShape,
): Error & InvitationErrorShape {
  const normalized = Object.assign(new Error(), error);
  normalized.message = error.message || "invitation_failed";
  return normalized;
}
