update public.presets as preset
set name = localized.name
from (values
  ('anime', 'Anime yomg‘iri'),
  ('matrix', 'Raqamli yomg‘ir'),
  ('portrait', 'Kinematik portret'),
  ('neon', 'Neon olami'),
  ('terminal', 'Klassik terminal'),
  ('glitch', 'Raqamli buzilish'),
  ('snow', 'Qor yog‘ishi'),
  ('cosmic', 'Kosmik harakat'),
  ('hologram', 'Gologramma'),
  ('wallpaper', 'Jonli fon')
) as localized(id, name)
where localized.id = preset.id;

create or replace function public.kreyx_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, username)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data->>'username'), 50), ''), 'Ijodkor'));
  return new;
end;
$$;
