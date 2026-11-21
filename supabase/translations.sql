-- Run after schema.sql. Only the server-side worker role can claim or finish jobs.
create table private.translation_usage (
 month date primary key,
 characters integer not null default 0 check (characters between 0 and 200000)
);
create table private.translation_jobs (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references private.households(id) on delete cascade,
 task_id text not null,
 source_language text not null check (source_language in ('fr','en')),
 target_language text not null check (target_language in ('fr','en')),
 source_text text not null,
 revision integer not null,
 status text not null default 'processing' check (status in ('processing','completed','failed','stale')),
 created_at timestamptz not null default now()
);
create index translation_jobs_lookup_idx on private.translation_jobs(household_id,task_id,target_language,created_at);
alter table private.translation_usage enable row level security;
alter table private.translation_jobs enable row level security;

create function private.claim_task_translation() returns jsonb language plpgsql security definer set search_path='' as $$
declare h private.households; task jsonb; source_lang text; target_lang text; source_text text; revision int; used int; job_id uuid;
 month_start date=date_trunc('month',now() at time zone 'UTC')::date;
begin
 perform pg_advisory_xact_lock(hashtextextended('tidykinly_translation_worker',0));
 insert into private.translation_usage(month) values(month_start) on conflict do nothing;
 select characters into used from private.translation_usage where month=month_start for update;
 for h in select * from private.households order by created_at,id for update loop
  for task in select value from jsonb_array_elements(h.state->'tasks') loop
   source_lang=coalesce(task->>'sourceLanguage',case when task->'name' ? 'fr' then 'fr' else 'en' end);
   source_text=task->'name'->>source_lang;
   revision=coalesce((task->>'revision')::int,1);
   if source_text is null or length(trim(source_text))=0 then continue; end if;
   foreach target_lang in array array['fr','en'] loop
    if target_lang=source_lang or coalesce(length(trim(task->'name'->>target_lang)),0)>0 then continue; end if;
    if exists(select 1 from private.translation_jobs j where j.household_id=h.id and j.task_id=task->>'id' and j.target_language=target_lang and j.status='processing' and j.created_at>now()-interval '30 minutes') then continue; end if;
    -- Reserve before calling Google. Failures and abandoned jobs are not refunded:
    -- the provider may have processed a request even when its response was lost.
    if used+char_length(source_text)>200000 then continue; end if;
    update private.translation_usage set characters=characters+char_length(source_text) where month=month_start;
    insert into private.translation_jobs(household_id,task_id,source_language,target_language,source_text,revision)
     values(h.id,task->>'id',source_lang,target_lang,source_text,revision) returning id into job_id;
    return jsonb_build_object('id',job_id,'sourceLanguage',source_lang,'targetLanguage',target_lang,'text',source_text);
   end loop;
  end loop;
 end loop;
 return null;
end $$;

create function private.finish_task_translation(job_id uuid,translated_text text) returns boolean language plpgsql security definer set search_path='' as $$
declare job private.translation_jobs; s jsonb; task jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended('tidykinly_translation_worker',0));
 select * into job from private.translation_jobs where id=job_id for update;
 if not found or job.status<>'processing' then return false; end if;
 if translated_text is null or length(trim(translated_text)) not between 1 and 120 then
  update private.translation_jobs set status='failed' where id=job_id; return false;
 end if;
 select state into s from private.households where id=job.household_id for update;
 select t into task from jsonb_array_elements(s->'tasks') t where t->>'id'=job.task_id;
 if task is null or coalesce((task->>'revision')::int,1)<>job.revision or
    coalesce(task->>'sourceLanguage',case when task->'name' ? 'fr' then 'fr' else 'en' end)<>job.source_language or
    task->'name'->>job.source_language is distinct from job.source_text or
    coalesce(length(trim(task->'name'->>job.target_language)),0)>0 then
  update private.translation_jobs set status='stale' where id=job_id; return false;
 end if;
 task=jsonb_set(task,array['name',job.target_language],to_jsonb(trim(translated_text)));
 s=jsonb_set(s,'{tasks}',(select jsonb_agg(case when t->>'id'=job.task_id then task else t end) from jsonb_array_elements(s->'tasks') t));
 update private.households set state=s where id=job.household_id;
 update private.translation_jobs set status='completed' where id=job_id;
 return true;
end $$;
revoke all on function private.claim_task_translation() from public;
revoke all on function private.finish_task_translation(uuid,text) from public;
grant usage on schema private to service_role;
grant execute on function private.claim_task_translation() to service_role;
grant execute on function private.finish_task_translation(uuid,text) to service_role;
create function public.claim_task_translation() returns jsonb language sql security invoker set search_path='' as $$ select private.claim_task_translation() $$;
create function public.finish_task_translation(job_id uuid,translated_text text) returns boolean language sql security invoker set search_path='' as $$ select private.finish_task_translation(job_id,translated_text) $$;
revoke all on function public.claim_task_translation() from public,anon,authenticated;
revoke all on function public.finish_task_translation(uuid,text) from public,anon,authenticated;
grant execute on function public.claim_task_translation() to service_role;
grant execute on function public.finish_task_translation(uuid,text) to service_role;
