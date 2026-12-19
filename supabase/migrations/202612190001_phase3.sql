-- Private relational storage. Only the server service role may write derived data.
create table public.analyses (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(title) between 1 and 120),
  year integer not null check (year between 1900 and 2100),
  input_hash text not null,
  status text not null default 'ready' check (status in ('ready','analyzing','complete','unavailable')),
  error text,
  context_note text not null default '',
  model text,
  attempts integer not null default 0,
  job_key uuid,
  lease_until timestamptz,
  last_attempt_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(id,user_id)
);
create index analyses_owner_created on public.analyses(user_id,created_at desc);
create table public.uploaded_files (
  id text primary key, analysis_id uuid not null, user_id uuid not null, position integer not null, data jsonb not null,
  foreign key(analysis_id,user_id) references public.analyses(id,user_id) on delete cascade,
  unique(id,analysis_id,user_id)
);
create table public.source_records (
  id text primary key, file_id text not null, analysis_id uuid not null, user_id uuid not null, position integer not null, data jsonb not null,
  foreign key(file_id,analysis_id,user_id) references public.uploaded_files(id,analysis_id,user_id) on delete cascade
);
create index source_records_analysis on public.source_records(analysis_id,user_id);
create table public.aggregates (
  id text not null, analysis_id uuid not null, user_id uuid not null, data jsonb not null,
  primary key(analysis_id,id), foreign key(analysis_id,user_id) references public.analyses(id,user_id) on delete cascade
);
create table public.insights (
  id text not null, analysis_id uuid not null, user_id uuid not null, data jsonb not null,
  primary key(analysis_id,id), foreign key(analysis_id,user_id) references public.analyses(id,user_id) on delete cascade
);
create table public.analysis_requests (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  analysis_id uuid references public.analyses(id) on delete set null, created_at timestamptz not null default now()
);
create index analysis_requests_quota on public.analysis_requests(user_id,created_at);

alter table public.analyses enable row level security;
alter table public.uploaded_files enable row level security;
alter table public.source_records enable row level security;
alter table public.aggregates enable row level security;
alter table public.insights enable row level security;
alter table public.analysis_requests enable row level security;
create policy owner_read on public.analyses for select to authenticated using ((select auth.uid())=user_id);
create policy owner_read on public.uploaded_files for select to authenticated using ((select auth.uid())=user_id);
create policy owner_read on public.source_records for select to authenticated using ((select auth.uid())=user_id);
create policy owner_read on public.aggregates for select to authenticated using ((select auth.uid())=user_id);
create policy owner_read on public.insights for select to authenticated using ((select auth.uid())=user_id);
revoke all on public.analyses,public.uploaded_files,public.source_records,public.aggregates,public.insights,public.analysis_requests from anon,authenticated;
grant select on public.analyses,public.uploaded_files,public.source_records,public.aggregates,public.insights to authenticated;
grant all on public.analyses,public.uploaded_files,public.source_records,public.aggregates,public.insights,public.analysis_requests to service_role;

create function public.save_analysis(p_user uuid, p_snapshot jsonb, p_hash text) returns uuid
language plpgsql security invoker set search_path=public as $$
declare aid uuid := (p_snapshot->>'id')::uuid; existing public.analyses; f jsonb; r jsonb; n integer := 0; m integer;
begin
  perform pg_advisory_xact_lock(hashtext(aid::text));
  select * into existing from public.analyses where id=aid;
  if found then
    if existing.user_id<>p_user or existing.input_hash<>p_hash then raise exception 'Analysis request conflict'; end if;
    return aid;
  end if;
  insert into public.analyses(id,user_id,title,year,input_hash) values(aid,p_user,p_snapshot->>'title',(p_snapshot->>'year')::integer,p_hash);
  for f in select value from jsonb_array_elements(p_snapshot->'files') loop
    insert into public.uploaded_files values(f->>'id',aid,p_user,n,f-'records'); n:=n+1; m:=0;
    for r in select value from jsonb_array_elements(f->'records') loop
      insert into public.source_records values(r->>'id',f->>'id',aid,p_user,m,r); m:=m+1;
    end loop;
  end loop;
  for r in select value from jsonb_array_elements(p_snapshot->'data'->'aggregates') loop
    insert into public.aggregates values(r->>'id',aid,p_user,r);
  end loop;
  return aid;
end $$;

create function public.claim_analysis(p_user uuid,p_id uuid,p_job uuid) returns boolean
language plpgsql security invoker set search_path=public as $$
declare a public.analyses;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into a from public.analyses where id=p_id and user_id=p_user for update;
  if not found then return false; end if;
  if a.status='complete' or a.attempts>=3 or a.lease_until>now() or a.last_attempt_at>now()-interval '60 seconds' then return false; end if;
  delete from public.analysis_requests where user_id=p_user and created_at<now()-interval '24 hours';
  if (select count(*) from public.analysis_requests where user_id=p_user and created_at>now()-interval '1 hour')>=5 then return false; end if;
  update public.analyses set status='analyzing',error=null,attempts=attempts+1,job_key=p_job,lease_until=now()+interval '90 seconds',last_attempt_at=now(),updated_at=now() where id=p_id and user_id=p_user;
  insert into public.analysis_requests(user_id,analysis_id) values(p_user,p_id);
  return true;
end $$;

create function public.finish_analysis(p_user uuid,p_id uuid,p_job uuid,p_result jsonb,p_error text,p_model text) returns boolean
language plpgsql security invoker set search_path=public as $$
declare r jsonb;
begin
  perform 1 from public.analyses where id=p_id and user_id=p_user and job_key=p_job for update;
  if not found then return false; end if;
  if p_result is not null then
    delete from public.insights where analysis_id=p_id and user_id=p_user;
    for r in select value from jsonb_array_elements(p_result->'insights') loop
      insert into public.insights values(r->>'id',p_id,p_user,r);
    end loop;
  end if;
  update public.analyses set status=case when p_result is null then 'unavailable' else 'complete' end,error=p_error,context_note=coalesce(p_result->>'contextNote',''),model=p_model,lease_until=null,job_key=null,updated_at=now() where id=p_id and user_id=p_user;
  return true;
end $$;
revoke all on function public.save_analysis(uuid,jsonb,text),public.claim_analysis(uuid,uuid,uuid),public.finish_analysis(uuid,uuid,uuid,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.save_analysis(uuid,jsonb,text),public.claim_analysis(uuid,uuid,uuid),public.finish_analysis(uuid,uuid,uuid,jsonb,text,text) to service_role;

notify pgrst, 'reload schema';

-- Phase 4–5 workflow artifacts. Source records remain immutable; these tables
-- store user context, plans, and explicitly allowlisted public story snapshots.
create table public.analyst_messages (
  id uuid primary key, analysis_id uuid not null, user_id uuid not null,
  role text not null check (role in ('user','assistant')), content text not null check (length(content) between 1 and 6000),
  evidence_ids jsonb not null default '[]'::jsonb, evidence_level text not null default 'INSUFFICIENT', created_at timestamptz not null default now(),
  foreign key (analysis_id,user_id) references public.analyses(id,user_id) on delete cascade
);
create table public.user_corrections (
  id uuid primary key, analysis_id uuid not null, user_id uuid not null, insight_id text not null,
  content text not null check (length(content) between 1 and 3000), status text not null default 'pending' check (status in ('pending','accepted','rejected')), created_at timestamptz not null default now(),
  foreign key (analysis_id,user_id) references public.analyses(id,user_id) on delete cascade
);
create table public.next_year_plans (
  id uuid primary key, analysis_id uuid not null, user_id uuid not null, data jsonb not null, updated_at timestamptz not null default now(),
  foreign key (analysis_id,user_id) references public.analyses(id,user_id) on delete cascade, unique(analysis_id,user_id)
);
create table public.story_snapshots (
  id uuid primary key, analysis_id uuid not null, user_id uuid not null, data jsonb not null, token_hash text unique, revoked boolean not null default false, updated_at timestamptz not null default now(),
  foreign key (analysis_id,user_id) references public.analyses(id,user_id) on delete cascade
);
alter table public.analyst_messages enable row level security;
alter table public.user_corrections enable row level security;
alter table public.next_year_plans enable row level security;
alter table public.story_snapshots enable row level security;
create policy owner_read on public.analyst_messages for select to authenticated using ((select auth.uid())=user_id);
create policy owner_read on public.user_corrections for select to authenticated using ((select auth.uid())=user_id);
create policy owner_read on public.next_year_plans for select to authenticated using ((select auth.uid())=user_id);
create policy owner_read on public.story_snapshots for select to authenticated using ((select auth.uid())=user_id);
revoke all on public.analyst_messages,public.user_corrections,public.next_year_plans,public.story_snapshots from anon,authenticated;
grant select on public.analyst_messages,public.user_corrections,public.next_year_plans,public.story_snapshots to authenticated;
grant all on public.analyst_messages,public.user_corrections,public.next_year_plans,public.story_snapshots to service_role;
create index analyst_messages_analysis on public.analyst_messages(analysis_id,user_id,created_at);
create index corrections_analysis on public.user_corrections(analysis_id,user_id,created_at);
create index stories_token on public.story_snapshots(token_hash) where revoked=false;
