-- Refusals are visible to the author, with an optional reason. The 'status'
-- action accepts an optional 'reason' payload for rejections (280 characters
-- maximum), records the refusing member and a 'rejectedAt' timestamp, and a
-- new 'reject-seen' action lets the author acknowledge the in-app refusal
-- notices. Patch the installed action_v1 in place; fresh installations already
-- carry the new bodies from schema.sql.

do $body$
declare definition text;
begin
 if to_regprocedure('private.action_v1(text,jsonb)') is not null then
  definition=pg_get_functiondef('private.action_v1(text,jsonb)'::regprocedure);
  if position('reject-seen' in definition)=0 then
   definition=replace(definition,
    ' elsif action=''status'' then',
    ' elsif action=''reject-seen'' then'
    || chr(10)
    || '  -- The author acknowledges refused declarations; the member timestamp hides'
    || chr(10)
    || '  -- the in-app refusal notices until a newer refusal arrives.'
    || chr(10)
    || '  s=jsonb_set(s,''{members}'',(select jsonb_agg(case when x->>''id''=m.id::text then jsonb_set(x,''{rejectedSeenAt}'',to_jsonb(to_char(now() at time zone ''UTC'',''YYYY-MM-DD""T""HH24:MI:SS.MS""Z""''))) else x end) from jsonb_array_elements(s->''members'') x));'
    || chr(10)
    || ' elsif action=''status'' then');
   definition=replace(definition,
    's=jsonb_set(s,''{completions}'',(select jsonb_agg(case when c->>''id''=entry->>''id'' then jsonb_set(c,''{status}'',to_jsonb(target_status)) else c end) from jsonb_array_elements(s->''completions'') c));',
    'if target_status=''rejected'' then'
    || chr(10)
    || '   -- The refusal reason is optional; when present it is stored for the author.'
    || chr(10)
    || '   if (payload ? ''reason'' and jsonb_typeof(payload->''reason'') is distinct from ''string'')'
    || chr(10)
    || '    or ((payload->>''reason'') is not null and length(trim(payload->>''reason''))>280) then raise exception ''invalid_reason''; end if;'
    || chr(10)
    || '   s=jsonb_set(s,''{completions}'',(select jsonb_agg(case when c->>''id''=entry->>''id'' then c||jsonb_build_object(''status'',target_status,''rejectedReason'',nullif(trim(payload->>''reason''),''''),''rejectedAt'',to_char(now() at time zone ''UTC'',''YYYY-MM-DD""T""HH24:MI:SS.MS""Z""''),''rejectedById'',m.id::text) else c end) from jsonb_array_elements(s->''completions'') c));'
    || chr(10)
    || '  else'
    || chr(10)
    || '   s=jsonb_set(s,''{completions}'',(select jsonb_agg(case when c->>''id''=entry->>''id'' then jsonb_set(c,''{status}'',to_jsonb(target_status)) else c end) from jsonb_array_elements(s->''completions'') c));'
    || chr(10)
    || '  end if;');
  end if;
  execute definition;
 end if;
end
$body$;
