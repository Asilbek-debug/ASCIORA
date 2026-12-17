import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();
const owner = "de37aa4f-1912-4f74-b28a-4b33cc15ad40";
const stranger = "de37aa4f-1912-4f74-b28a-4b33cc15ad41";
const admin = "de37aa4f-1912-4f74-b28a-4b33cc15ad42";
const project = "de37aa4f-1912-4f74-b28a-4b33cc15ad45";
const photo = `${owner}/${project}/de37aa4f-1912-4f74-b28a-4b33cc15ad46.webp`;
async function identity(id: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id ?? ""]);
  if (id) await db.exec("set role authenticated");
}
beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    create function storage.foldername(name text) returns text[] language sql immutable as $$
      select string_to_array(name,'/')
    $$;
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to authenticated;
    grant select, insert, delete on storage.objects to authenticated;
  `);
  await db.exec(await readFile("supabase/migrations/20261217000100_kreyx.sql", "utf8"));
  await db.exec(await readFile("supabase/migrations/20261217000200_asciora_workspace.sql", "utf8"));
  await db.exec(await readFile("supabase/migrations/20261217000300_uzbek_preset_labels.sql", "utf8"));
  for (const id of [owner, stranger, admin]) await db.query("insert into auth.users values($1,$2,'{}')", [id, id + "@example.test"]);
  await db.query("update public.profiles set role = 'admin' where id = $1", [admin]);
});
afterAll(() => db.close());

describe("migration in PostgreSQL", () => {
  it("isolates Storage, saves versions atomically and checks expected revisions", async () => {
    await identity(owner);
    const config = JSON.stringify({ preset: "cosmic" });
    const create = "select (public.save_project($1,$2,$3,$4,$5,null)).revision";
    await db.query("insert into storage.objects(bucket_id,name) values('project-images',$1)", [photo]);
    expect((await db.query(create, [project, 0, "Orbital", config, photo])).rows).toEqual([{ revision: 1 }]);
    expect((await db.query(create, [project, 1, "Nebula", config, photo])).rows).toEqual([{ revision: 2 }]);
    await expect(db.query(create, [project, 1, "stale", config, photo])).rejects.toMatchObject({ code: "40001" });
    await db.query("select public.set_favorite($1,true)", [project]);
    expect((await db.query("select revision from public.project_versions order by revision")).rows).toEqual([{ revision: 1 }, { revision: 2 }]);
    expect((await db.query("delete from storage.objects where name=$1 returning name", [photo])).rows).toHaveLength(0);
    await identity(stranger);
    expect((await db.query("select id from public.projects")).rows).toHaveLength(0);
    expect((await db.query("select name from storage.objects")).rows).toHaveLength(0);
    await expect(db.query("select public.set_favorite($1,true)", [project])).rejects.toMatchObject({ code: "42501" });
    expect((await db.query("select revision from public.project_versions")).rows).toHaveLength(0);
  });
  it("upserts ratings and counts one signed-in visit per day", async () => {
    await identity(owner);
    await db.query("select public.set_rating(2::smallint)");
    await db.query("select public.set_rating(5::smallint)");
    await db.query("select public.touch_activity()");
    await db.query("select public.touch_activity()");
    expect((await db.query("select day from public.daily_statistics")).rows).toHaveLength(1);
    await identity(stranger);
    const result = await db.query("select public.set_rating(3::smallint) as rating");
    expect(result.rows).toEqual([{ rating: { average: 4, counts: [0,0,1,0,1], total: 2 } }]);
  });
  it("enforces the per-account rating limit", async () => {
    await identity(stranger);
    for (let i = 0; i < 19; i++) await db.query("select public.set_rating(3::smallint)");
    await expect(db.query("select public.set_rating(4::smallint)")).rejects.toThrow("Rate limit");
  });
  it("isolates saved templates by account and supports removing favorites", async () => {
    await identity(owner);
    await db.query("select public.set_favorite_preset('hologram',true)");
    await db.query("select public.set_favorite_preset('hologram',true)");
    expect((await db.query("select preset_id from public.favorite_presets")).rows).toEqual([{ preset_id: "hologram" }]);
    await identity(stranger);
    expect((await db.query("select preset_id from public.favorite_presets")).rows).toHaveLength(0);
    await db.query("select public.set_favorite_preset('hologram',false)");
    await identity(owner);
    expect((await db.query("select preset_id from public.favorite_presets")).rows).toHaveLength(1);
    await db.query("select public.set_favorite_preset('hologram',false)");
    expect((await db.query("select preset_id from public.favorite_presets")).rows).toHaveLength(0);
  });
  it("server-side admin RPCs reject members and blocked accounts lose access", async () => {
    await identity(owner);
    await expect(db.query("select public.admin_overview()")).rejects.toMatchObject({ code: "42501" });
    await expect(db.query("update public.profiles set role='admin'")).rejects.toMatchObject({ code: "42501" });
    await db.query("select public.record_export('cosmic','webm',3840,2160)");
    await identity(admin);
    const overview = await db.query<{ value: unknown }>("select public.admin_overview() as value");
    expect(overview.rows[0].value).toMatchObject({
      projects: 1, users: 3, exports: 1, today: 1, month: 1, rating: { total: 2, average: 4 },
      presets: expect.arrayContaining([expect.objectContaining({ name: "Kosmik harakat", exports: 1 })]),
    });
    expect((await db.query("select public.admin_users('','',0) is not null as ok")).rows).toEqual([{ ok: true }]);
    const sorted = await db.query<{ users: { id: string }[] }>("select public.admin_users('','',0,'projects',false) as users");
    expect(sorted.rows[0].users[0].id).toBe(owner);
    const active = await db.query<{ stats: { daily_active: number; monthly_active: number } }>("select public.admin_overview() as stats");
    expect(active.rows[0].stats).toMatchObject({ daily_active: 1, monthly_active: 1 });
    expect((await db.query("select source_path from public.projects")).rows).toHaveLength(0);
    await db.query("select public.admin_set_status($1,true)", [owner]);
    const filtered = await db.query<{ users: { id: string }[] }>("select public.admin_users($1,'blocked',0) as users", [owner.toUpperCase()]);
    expect(filtered.rows[0].users.map(user => user.id)).toEqual([owner]);
    await identity(owner);
    expect((await db.query("select id from public.projects")).rows).toHaveLength(0);
    await expect(db.query("select public.set_username('Blocked')")).rejects.toMatchObject({ code: "42501" });
    await identity(admin);
    await db.query("select public.admin_set_status($1,false)", [owner]);
    await identity(owner);
    expect((await db.query("select id from public.projects")).rows).toHaveLength(1);
  });
});
