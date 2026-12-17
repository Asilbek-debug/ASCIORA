-- Only grant Data API access to the app's direct table queries.
revoke all on table public.profiles, public.presets, public.projects,
  public.project_versions, public.favorites, public.favorite_presets,
  public.ratings, public.export_events, public.daily_statistics, public.rate_limits
from public, anon, authenticated, service_role;

grant select on table public.profiles, public.projects, public.project_versions,
  public.favorites, public.favorite_presets, public.ratings to authenticated;

-- The deletion endpoint filters these columns and returns no project row.
grant delete on table public.projects to service_role;
grant select (id, owner_id, deleting) on table public.projects to service_role;

revoke all on sequence public.export_events_id_seq from public, anon, authenticated, service_role;

create or replace function public.rating_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.member_active() then
    raise exception 'Account access is restricted' using errcode = '42501';
  end if;

  return (select jsonb_build_object(
    'average', coalesce(round(avg(score), 2), 0),
    'total', count(*),
    'counts', array[count(*) filter (where score = 1), count(*) filter (where score = 2),
      count(*) filter (where score = 3), count(*) filter (where score = 4), count(*) filter (where score = 5)]
  ) from public.ratings);
end;
$$;

-- member_active() is called by RLS. The other helpers run inside definer functions or triggers.
revoke execute on function public.member_admin(), public.take_rate(text,integer,integer),
  public.kreyx_new_user() from public, anon, authenticated, service_role;

-- App RPCs use a signed-in user's JWT. Admin RPCs also verify the app role internally.
revoke execute on function public.member_active(), public.save_project(uuid,integer,text,jsonb,text,text),
  public.set_favorite(uuid,boolean), public.set_favorite_preset(text,boolean), public.touch_activity(),
  public.set_username(text), public.rating_stats(), public.set_rating(smallint),
  public.record_export(text,text,integer,integer), public.admin_overview(),
  public.admin_users(text,text,integer,text,boolean), public.admin_set_status(uuid,boolean),
  public.begin_project_delete(uuid), public.begin_account_delete() from public, anon, service_role;
