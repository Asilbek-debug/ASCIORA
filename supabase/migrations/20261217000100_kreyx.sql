create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 1 and 50),
  role text not null default 'member' check (role in ('member','admin')),
  status text not null default 'active' check (status in ('active','blocked','deleting')),
  created_at timestamptz not null default now(),
  last_active timestamptz
);
create table public.presets (id text primary key, name text not null);
insert into public.presets values
  ('anime','Anime Rain'),('matrix','Matrix'),('portrait','Cinematic Portrait'),
  ('neon','Cyberpunk Neon'),('terminal','Classic Terminal'),('glitch','Dark Glitch'),
  ('snow','Snowfall'),('cosmic','Cosmic Motion'),('hologram','Hologram'),('wallpaper','Soft Living Wallpaper');
create table public.projects (
  id uuid primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  config jsonb not null check (jsonb_typeof(config) = 'object' and octet_length(config::text) <= 24000),
  preset_id text not null references public.presets(id),
  source_path text,
  thumbnail_path text,
  revision integer not null default 1,
  deleting boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, owner_id)
);
create table public.project_versions (
  project_id uuid not null,
  owner_id uuid not null,
  revision integer not null,
  name text not null,
  config jsonb not null,
  source_path text,
  thumbnail_path text,
  created_at timestamptz not null default now(),
  primary key (project_id, revision),
  foreign key (project_id, owner_id) references public.projects(id, owner_id) on delete cascade
);
create table public.favorites (
  owner_id uuid not null,
  project_id uuid not null,
  created_at timestamptz not null default now(),
  primary key(owner_id, project_id),
  foreign key (project_id, owner_id) references public.projects(id, owner_id) on delete cascade
);
create table public.ratings (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  score smallint not null check (score between 1 and 5),
  updated_at timestamptz not null default now()
);
create table public.export_events (
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  preset_id text not null references public.presets(id),
  format text not null check (format in ('png','jpg','webm','mp4')),
  width integer not null check (width between 2 and 3840),
  height integer not null check (height between 2 and 3840),
  created_at timestamptz not null default now()
);
create table public.daily_statistics (
  day date not null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  primary key (day, owner_id)
);
create table public.rate_limits (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (owner_id, bucket)
);
create index profiles_created_at_idx on public.profiles(created_at);
create index profiles_last_active_idx on public.profiles(last_active);
create index projects_owner_updated_idx on public.projects(owner_id, updated_at desc);
create index projects_preset_idx on public.projects(preset_id);
create index project_versions_owner_idx on public.project_versions(owner_id);
create index daily_statistics_owner_idx on public.daily_statistics(owner_id);
create index export_events_owner_idx on public.export_events(owner_id);

create function public.member_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'active');
$$;
create function public.member_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'active' and role = 'admin');
$$;
create function public.kreyx_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, username)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'username'), 50), ''), 'Creator'));
  return new;
end;
$$;
create trigger kreyx_new_user after insert on auth.users for each row execute function public.kreyx_new_user();
insert into public.profiles(id, username)
select u.id, coalesce(nullif(left(trim(u.raw_user_meta_data->>'username'), 50), ''), 'Creator') from auth.users u
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.presets enable row level security;
alter table public.projects enable row level security;
alter table public.project_versions enable row level security;
alter table public.favorites enable row level security;
alter table public.ratings enable row level security;
alter table public.export_events enable row level security;
alter table public.daily_statistics enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.profiles, public.presets, public.projects, public.project_versions, public.favorites, public.ratings, public.export_events, public.daily_statistics, public.rate_limits from anon, authenticated;
grant select on public.profiles, public.presets, public.projects, public.project_versions, public.favorites, public.ratings, public.export_events, public.daily_statistics to authenticated;
create policy profile_self on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy available_presets on public.presets for select to authenticated using ((select public.member_active()));
create policy project_self on public.projects for select to authenticated using (owner_id = (select auth.uid()) and (select public.member_active()));
create policy project_version_self on public.project_versions for select to authenticated using (owner_id = (select auth.uid()) and (select public.member_active()));
create policy favorite_self on public.favorites for select to authenticated using (owner_id = (select auth.uid()) and (select public.member_active()));
create policy rating_self on public.ratings for select to authenticated using (owner_id = (select auth.uid()) and (select public.member_active()));
create policy export_self on public.export_events for select to authenticated using (owner_id = (select auth.uid()) and (select public.member_active()));
create policy activity_self on public.daily_statistics for select to authenticated using (owner_id = (select auth.uid()) and (select public.member_active()));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('project-images','project-images',false,16777216,array['image/jpeg','image/png','image/webp','image/avif']);
create policy assets_read on storage.objects for select to authenticated using (
  bucket_id = 'project-images' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.member_active())
);
create policy assets_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'project-images' and (select public.member_active())
  and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|avif)$')
  and not exists (select 1 from public.projects p where p.id::text = (storage.foldername(name))[2] and p.owner_id = (select auth.uid()) and p.deleting)
);
create policy assets_delete on storage.objects for delete to authenticated using (
  bucket_id = 'project-images' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.member_active())
  and not exists (select 1 from public.project_versions v where storage.objects.name in (v.source_path, v.thumbnail_path))
);

create function public.take_rate(bucket_name text, max_hits integer, window_seconds integer) returns void
language plpgsql security definer set search_path = '' as $$
declare count_hits integer;
begin
  if not public.member_active() then raise exception 'Account access is restricted' using errcode = '42501'; end if;
  insert into public.rate_limits(owner_id, bucket, window_start)
  values (auth.uid(), bucket_name, now())
  on conflict (owner_id, bucket) do update set
    hits = case when public.rate_limits.window_start <= now() - make_interval(secs => window_seconds) then 1 else public.rate_limits.hits + 1 end,
    window_start = case when public.rate_limits.window_start <= now() - make_interval(secs => window_seconds) then now() else public.rate_limits.window_start end
  returning hits into count_hits;
  if count_hits > max_hits then raise exception 'Rate limit reached. Try again shortly.' using errcode = 'P0001'; end if;
end;
$$;

create function public.save_project(project_id uuid, expected integer, project_name text, settings jsonb, original text, thumb text)
returns public.projects
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); result public.projects; path text;
begin
  perform public.take_rate('project', 60, 60);
  foreach path in array array[original, thumb] loop
    if path is not null and (
      not starts_with(path, uid::text || '/' || project_id::text || '/') or
      not exists(select 1 from storage.objects o where o.bucket_id = 'project-images' and o.name = path)
    ) then raise exception 'Project asset is unavailable' using errcode = '42501'; end if;
  end loop;
  if expected = 0 then
    if (select count(*) from public.projects where owner_id = uid) >= 150 then raise exception 'Project limit reached'; end if;
    insert into public.projects(id, owner_id, name, config, preset_id, source_path, thumbnail_path)
    values (project_id, uid, trim(project_name), settings, settings->>'preset', original, thumb)
    on conflict (id) do nothing returning * into result;
  else
    update public.projects p set name = trim(project_name), config = settings, preset_id = settings->>'preset',
      source_path = original, thumbnail_path = thumb, revision = revision + 1, updated_at = now()
    where p.id = project_id and p.owner_id = uid and p.revision = expected and not p.deleting returning * into result;
  end if;
  if result.id is null then raise exception 'Project changed elsewhere. Reopen it and try again.' using errcode = '40001'; end if;
  insert into public.project_versions(project_id, owner_id, revision, name, config, source_path, thumbnail_path)
  values (result.id, uid, result.revision, result.name, result.config, result.source_path, result.thumbnail_path);
  return result;
end;
$$;

create function public.set_favorite(project uuid, enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.take_rate('favorite', 45, 60);
  if not exists(select 1 from public.projects where id = project and owner_id = auth.uid() and not deleting) then
    raise exception 'Project not found' using errcode = '42501';
  end if;
  if enabled then
    insert into public.favorites(owner_id, project_id) values(auth.uid(), project) on conflict do nothing;
  else
    delete from public.favorites where owner_id = auth.uid() and project_id = project;
  end if;
end;
$$;

create function public.touch_activity() returns void
language plpgsql security definer set search_path = '' as $$
declare visited date := (now() at time zone 'utc')::date;
begin
  if not public.member_active() then return; end if;
  insert into public.daily_statistics(day, owner_id) values (visited, auth.uid()) on conflict do nothing;
  update public.profiles set last_active = now() where id = auth.uid() and (last_active is null or last_active < now() - interval '10 minutes');
end;
$$;
create function public.set_username(value text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.take_rate('profile', 12, 600);
  update public.profiles set username = trim(value) where id = auth.uid();
end;
$$;

create function public.rating_stats() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('average', coalesce(round(avg(score),2),0), 'total',count(*),
    'counts',array[count(*) filter (where score=1),count(*) filter (where score=2),count(*) filter (where score=3),count(*) filter (where score=4),count(*) filter (where score=5)])
  from public.ratings;
$$;
create function public.set_rating(value smallint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.take_rate('rating', 20, 600);
  insert into public.ratings(owner_id, score) values (auth.uid(), value)
  on conflict (owner_id) do update set score = excluded.score, updated_at = now();
  return public.rating_stats();
end;
$$;
create function public.record_export(template text, kind text, w integer, h integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.take_rate('export', 30, 60);
  insert into public.export_events(owner_id,preset_id,format,width,height) values(auth.uid(),template,kind,w,h);
end;
$$;

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'utc')::date;
begin
  if not public.member_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'signups', (select count(*) from public.profiles where created_at >= (today::timestamp at time zone 'utc')),
    'active', (select count(*) from public.profiles where status = 'active' and last_active > now() - interval '30 days'),
    'projects', (select count(*) from public.projects where not deleting),
    'exports', (select count(*) from public.export_events),
    'today', (select count(*) from public.daily_statistics where day = today),
    'month', (select count(*) from public.daily_statistics where day >= date_trunc('month',today)::date),
    'rating', public.rating_stats(),
    'presets', (select coalesce(jsonb_agg(to_jsonb(s) order by s.total desc, s.name), '[]'::jsonb) from (
      select p.name, count(j.id) as total from public.presets p left join public.projects j on j.preset_id = p.id and not j.deleting group by p.name
    ) s)
  );
end;
$$;
create function public.admin_users(query text, account_status text, page_index integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.member_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(s) order by s.created_at desc), '[]'::jsonb) from (
    select p.id, p.username, u.email, p.created_at, p.last_active, p.status, p.role, r.score,
      (select count(*) from public.projects j where j.owner_id = p.id and not j.deleting) as projects
    from public.profiles p join auth.users u on p.id = u.id left join public.ratings r on r.owner_id = p.id
    where (account_status = '' or p.status = account_status)
    and (strpos(lower(p.username), lower(left(query,100))) > 0 or strpos(lower(u.email), lower(left(query,100))) > 0)
    order by p.created_at desc, p.id limit 25 offset greatest(0, least(9999, page_index)) * 25
  ) s);
end;
$$;
create function public.admin_set_status(target uuid, blocked boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.member_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  perform public.take_rate('admin', 30, 60);
  update public.profiles set status = case when blocked then 'blocked' else 'active' end
  where id = target and role = 'member' and status <> 'deleting';
  if not found then raise exception 'This account cannot be modified' using errcode = '42501'; end if;
end;
$$;

create function public.begin_project_delete(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.take_rate('delete_project', 20, 60);
  update public.projects set deleting = true where id = target and owner_id = auth.uid();
  if not found then raise exception 'Project not found' using errcode = '42501'; end if;
end;
$$;

create function public.begin_account_delete() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set status = 'deleting' where id = auth.uid() and status in ('active','deleting');
  if not found then raise exception 'Account access is restricted' using errcode = '42501'; end if;
end;
$$;

revoke execute on function public.take_rate(text,integer,integer), public.kreyx_new_user() from public, anon, authenticated;
revoke execute on function public.member_active(), public.member_admin(), public.save_project(uuid,integer,text,jsonb,text,text),
  public.set_favorite(uuid,boolean), public.touch_activity(), public.set_username(text), public.rating_stats(), public.set_rating(smallint),
  public.record_export(text,text,integer,integer), public.admin_overview(), public.admin_users(text,text,integer),
  public.admin_set_status(uuid,boolean), public.begin_project_delete(uuid), public.begin_account_delete() from public, anon, authenticated;
grant execute on function public.member_active(), public.member_admin(), public.save_project(uuid,integer,text,jsonb,text,text),
  public.set_favorite(uuid,boolean), public.touch_activity(), public.set_username(text), public.rating_stats(), public.set_rating(smallint),
  public.record_export(text,text,integer,integer), public.admin_overview(), public.admin_users(text,text,integer),
  public.admin_set_status(uuid,boolean), public.begin_project_delete(uuid), public.begin_account_delete() to authenticated;
