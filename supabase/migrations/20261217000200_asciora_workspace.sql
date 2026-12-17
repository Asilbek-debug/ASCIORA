create table public.favorite_presets (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  preset_id text not null references public.presets(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, preset_id)
);
alter table public.favorite_presets enable row level security;
revoke all on public.favorite_presets from anon, authenticated;
grant select on public.favorite_presets to authenticated;
create policy favorite_preset_self on public.favorite_presets for select to authenticated
using (owner_id = (select auth.uid()) and (select public.member_active()));

create function public.set_favorite_preset(template text, enabled boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.take_rate('favorite', 45, 60);
  if enabled then
    insert into public.favorite_presets(owner_id, preset_id) values (auth.uid(), template) on conflict do nothing;
  else
    delete from public.favorite_presets where owner_id = auth.uid() and preset_id = template;
  end if;
end;
$$;
revoke execute on function public.set_favorite_preset(text, boolean) from public, anon, authenticated;
grant execute on function public.set_favorite_preset(text, boolean) to authenticated;

update public.presets set name = 'Matrix Rain' where id = 'matrix';
update public.presets set name = 'Living Wallpaper' where id = 'wallpaper';

create or replace function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'utc')::date;
declare month_start date := date_trunc('month', today)::date;
begin
  if not public.member_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'signups', (select count(*) from public.profiles where created_at >= (today::timestamp at time zone 'utc')),
    'active', (select count(*) from public.profiles where status = 'active' and last_active > now() - interval '30 days'),
    'daily_active', (select count(distinct s.owner_id) from public.daily_statistics s join public.profiles p on p.id = s.owner_id and p.status = 'active' where s.day = today),
    'monthly_active', (select count(distinct s.owner_id) from public.daily_statistics s join public.profiles p on p.id = s.owner_id and p.status = 'active' where s.day >= month_start),
    'projects', (select count(*) from public.projects where not deleting),
    'favorite_projects', (select count(*) from public.favorites f join public.projects p on p.id = f.project_id and not p.deleting),
    'versions', (select count(*) from public.project_versions v join public.projects p on p.id = v.project_id and not p.deleting),
    'exports', (select count(*) from public.export_events),
    'users_with_projects', (select count(distinct owner_id) from public.projects where not deleting),
    'today', (select count(*) from public.daily_statistics where day = today),
    'month', (select count(*) from public.daily_statistics where day >= month_start),
    'rating', public.rating_stats(),
    'presets', (select coalesce(jsonb_agg(to_jsonb(s) order by s.total desc, s.name), '[]'::jsonb) from (
      select p.name,
        (select count(*) from public.projects j where j.preset_id = p.id and not j.deleting) as total,
        (select count(*) from public.favorite_presets f where f.preset_id = p.id) as favorites,
        (select count(*) from public.export_events e where e.preset_id = p.id) as exports
      from public.presets p
    ) s)
  );
end;
$$;

drop function public.admin_users(text, text, integer);
create function public.admin_users(
  query text, account_status text, page_index integer,
  sort_field text default 'joined', sort_ascending boolean default false
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.member_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return (
    with users as (
      select p.id, p.username, u.email, p.created_at, p.last_active, p.status, p.role, r.score,
        (select count(*) from public.projects j where j.owner_id = p.id and not j.deleting) as projects
      from public.profiles p
      join auth.users u on u.id = p.id
      left join public.ratings r on r.owner_id = p.id
      where (account_status = '' or p.status = account_status)
        and (strpos(lower(p.username), lower(left(query,100))) > 0 or strpos(lower(u.email), lower(left(query,100))) > 0)
    ),
    ranked as (
      select *, row_number() over (
        order by
          case when sort_field = 'username' and sort_ascending then lower(username) end asc nulls last,
          case when sort_field = 'username' and not sort_ascending then lower(username) end desc nulls last,
          case when sort_field = 'projects' and sort_ascending then projects end asc nulls last,
          case when sort_field = 'projects' and not sort_ascending then projects end desc nulls last,
          case when sort_field = 'active' and sort_ascending then last_active end asc nulls last,
          case when sort_field = 'active' and not sort_ascending then last_active end desc nulls last,
          case when sort_field = 'rating' and sort_ascending then score end asc nulls last,
          case when sort_field = 'rating' and not sort_ascending then score end desc nulls last,
          case when sort_field = 'joined' and sort_ascending then created_at end asc,
          created_at desc, id
      ) as position
      from users
    )
    select coalesce(jsonb_agg(to_jsonb(r) - 'position' order by r.position), '[]'::jsonb)
    from (select * from ranked order by position limit 25 offset greatest(0, least(9999, page_index)) * 25) r
  );
end;
$$;
revoke execute on function public.admin_users(text,text,integer,text,boolean) from public, anon, authenticated;
grant execute on function public.admin_users(text,text,integer,text,boolean) to authenticated;
