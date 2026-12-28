-- Retire the legacy household-admin flag without rewriting unchanged rows.
-- The preceding household-managers migration remains immutable; this incremental
-- cleanup preserves its behavior while making the intended scope explicit.
update private.memberships
set can_admin=false
where can_admin is distinct from false;
