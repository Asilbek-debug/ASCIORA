# ASCIORA migratsiyalarini Supabase SQL Editor’da bajarish

Supabase boshqaruv panelida ASCIORA loyihasini tanlang va **SQL Editor → New query** bo‘limini oching. **Enable Data API** yoqilgan, yangi jadvallar uchun avtomatik API ruxsati o‘chirilgan va avtomatik RLS yoqilgan holda qolsin. SQL fayllarida jadvallar uchun RLS ham, ilova ishlatadigan ruxsatlar ham aniq ko‘rsatilgan. [Supabase Data API ruxsatlari](https://supabase.com/docs/guides/api/securing-your-api)

## 1. Hozirgi holatni tekshiring

Quyidagi so‘rov faqat mavjud obyektlarni ko‘rsatadi.

```sql
select current_user as sql_role,
  to_regclass('auth.users') as auth_ready,
  to_regclass('storage.objects') as storage_ready,
  to_regclass('public.profiles') as asciora_base,
  to_regclass('public.favorite_presets') as asciora_workspace,
  to_regprocedure('public.admin_users(text,text,integer,text,boolean)') as admin_rpc,
  to_regclass('supabase_migrations.schema_migrations') as migration_history;
```

Yangi loyihada `auth_ready` va `storage_ready` mavjud, `asciora_base`, `asciora_workspace` va `admin_rpc` esa `NULL` bo‘ladi. `public.profiles` mavjud bo‘lsa, birinchi faylni qayta bajarishdan oldin loyiha holatini aniqlang. `migration_history` mavjud bo‘lsa, tegishli yozuvlarni quyidagi so‘rov bilan ko‘ring.

```sql
select version
from supabase_migrations.schema_migrations
where version between '20261217000100' and '20261217000400'
order by version;
```

SQL Editor’da avval qo‘lda bajarilgan fayllar bu ro‘yxatda ko‘rinmasligi mumkin. Birinchi uchta fayl to‘liq qo‘llanganini bilsangiz, faqat to‘rtinchisini bajaring. Agar qaysi bosqich yakunlangani noma’lum bo‘lsa, mavjud jadvallarni va qo‘llangan o‘zgarishlarni aniqlab oling. `db push` ga keyin o‘tganda, tasdiqlangan qo‘lda bajarilgan migratsiyalar tarixini CLI orqali moslang. [Supabase migratsiya tarixi](https://supabase.com/docs/guides/deployment/database-migrations)

## 2. SQL fayllarni tartib bilan bajaring

| Tartib | Fayl | Natija |
| --- | --- | --- |
| 1 | [20261217000100_kreyx.sql](migrations/20261217000100_kreyx.sql) | Asosiy jadvallar, Auth profil triggeri, RLS, maxfiy Storage bucket va loyiha amallari yaratiladi. |
| 2 | [20261217000200_asciora_workspace.sql](migrations/20261217000200_asciora_workspace.sql) | Sevimli shablonlar jadvali va foydalanuvchilarni saralash funksiyasi qo‘shiladi. Ma’mur statistikasi kengayadi. |
| 3 | [20261217000300_uzbek_preset_labels.sql](migrations/20261217000300_uzbek_preset_labels.sql) | 10 ta tizim shabloni nomi va yangi profilning standart nomi o‘zbekchaga o‘tadi. |
| 4 | [20261217000400_asciora_api_privileges.sql](migrations/20261217000400_asciora_api_privileges.sql) | API ruxsatlari ilova ishlatadigan amallar bilan cheklanadi va loyiha o‘chirish uchun server ruxsati qo‘shiladi. |

Har bir fayl uchun SQL Editor’da **New query** oching. Birinchi qatorga `begin;`, undan keyin faylning to‘liq SQL matnini, oxiriga `commit;` qo‘ying. Butun so‘rovni **Run** tugmasi bilan bajaring. Muvaffaqiyatli yakunlangach keyingi faylga o‘ting. Xato chiqsa, keyingi faylga o‘tishdan oldin xato va baza holatini tekshiring. Birinchi ikki faylda obyektlar yaratiladi, shuning uchun ularni faqat tegishli bosqich hali o‘tilmagan bazada ishlating.

Storage siyosatlari `project-images` bucketida faol a’zoga o‘z papkasidan fayl o‘qish, nusxalash va yangi fayl yozishga ruxsat beradi. Tarixdagi versiyaga biriktirilgan fayl a’zo orqali o‘chirilmaydi. Ilovaning ma’muri ham foydalanuvchi fayllari siyosatiga bo‘ysunadi. Oldindan yaratilgan imzolangan havola muddati tugaguncha ishlashi mumkin. [Storage amallari va ruxsatlari](https://supabase.com/docs/guides/storage/security/permissions) · [Imzolangan havolalar](https://supabase.com/docs/guides/storage/security/access-control)

## 3. Natijani tekshiring

Quyidagi so‘rov ASCIORA’ning 10 ta jadvali va Storage obyekti jadvali uchun `rls_enabled = true` qaytarishi kerak.

```sql
select n.nspname as schema_name, c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where (n.nspname = 'public' and c.relname in (
  'profiles', 'presets', 'projects', 'project_versions', 'favorites',
  'favorite_presets', 'ratings', 'export_events', 'daily_statistics', 'rate_limits'
)) or (n.nspname = 'storage' and c.relname = 'objects')
order by 1, 2;

select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'project-images';

select policyname, roles, cmd
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
  and policyname in ('assets_read', 'assets_upload', 'assets_delete')
order by policyname;

select count(*) as preset_count,
       max(name) filter (where id = 'matrix') as matrix_label
from public.presets;
```

Bucket uchun `public = false`, hajm chegarasi `16777216` va to‘rtta rasm formati chiqishi kerak. Uchta Storage siyosati `authenticated` uchun `SELECT`, `INSERT` va `DELETE` amallarini ko‘rsatadi. Shablonlar soni `10`, `matrix_label` qiymati esa `Raqamli yomg‘ir` bo‘ladi.

```sql
select
  has_table_privilege('authenticated', 'public.projects', 'SELECT') as member_read,
  has_table_privilege('authenticated', 'public.projects', 'DELETE') as member_delete,
  has_table_privilege('anon', 'public.projects', 'SELECT') as guest_read,
  has_table_privilege('service_role', 'public.projects', 'DELETE') as service_delete,
  has_column_privilege('service_role', 'public.projects', 'id', 'SELECT') as service_filter_id,
  has_column_privilege('service_role', 'public.projects', 'owner_id', 'SELECT') as service_filter_owner,
  has_column_privilege('service_role', 'public.projects', 'deleting', 'SELECT') as service_filter_status,
  has_column_privilege('service_role', 'public.projects', 'config', 'SELECT') as service_read_config,
  has_function_privilege('anon', 'public.admin_overview()', 'EXECUTE') as guest_admin_rpc,
  has_function_privilege('authenticated', 'public.take_rate(text,integer,integer)', 'EXECUTE') as member_rate_helper;
```

`member_read`, `service_delete` va uchta `service_filter_*` natijasi `true` bo‘lishi kerak. Qolganlari `false`. Ma’mur RPC’lariga kirish sessiya orqali keladi va har bir RPC faol `admin` rolini alohida tekshiradi.

## 4. Zarur bo‘lsa, birinchi ma’murni belgilang

Hisobni yarating, elektron pochta manzilini tasdiqlang va **Authentication → Users** bo‘limidan shu hisobning UUID qiymatini oling. Quyidagi so‘rovdagi UUID o‘rniga o‘zingiz tekshirgan hisob UUID qiymatini kiriting. Natijada bitta `id, role` qatori qaytishi kerak.

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and u.id = '<tasdiqlangan-hisob-uuid>'::uuid
  and u.email_confirmed_at is not null
  and p.status = 'active'
returning p.id, p.role;
```

SQL Editor’ga Vercel muhit qiymatlari yoki maxfiy kalitlar kiritilmaydi. Ulangan ilovani sinaganda oddiy test hisobida loyiha yaratish, ochish, nusxalash va o‘chirishni, ma’mur hisobida esa ma’muriyat sahifasini tekshiring.
