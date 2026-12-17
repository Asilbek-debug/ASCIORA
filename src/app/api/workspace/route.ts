import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { configSchema, presetIds } from "@/lib/config";
import { formats } from "@/lib/dimensions";
import { session, service } from "@/lib/supabase/server";
import { bucket } from "@/lib/supabase/env";
import type { Project } from "@/lib/projects";

const id = z.uuid();
const name = z.string().trim().min(1).max(100);
const asset = z.string().max(180).nullable();
const requestSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("save"), id, name, config: configSchema, revision: z.number().int().nonnegative(), source: asset, thumbnail: asset }),
  z.object({ op: z.literal("rename"), id, name }),
  z.object({ op: z.literal("favorite"), id, value: z.boolean() }),
  z.object({ op: z.literal("favorite-preset"), preset: z.enum(presetIds), value: z.boolean() }),
  z.object({ op: z.literal("delete"), id }),
  z.object({ op: z.literal("duplicate"), id, target: id }),
  z.object({ op: z.literal("username"), name: z.string().trim().min(1).max(50) }),
  z.object({ op: z.literal("rating"), score: z.number().int().min(1).max(5) }),
  z.object({ op: z.literal("admin-status"), id, blocked: z.boolean() }),
  z.object({ op: z.literal("activity") }),
  z.object({ op: z.literal("delete-account"), confirmation: z.literal("DELETE") }),
  z.object({ op: z.literal("export"), preset: z.enum(presetIds), format: z.enum(formats), width: z.number().int().min(2).max(3840), height: z.number().int().min(2).max(3840) }),
]);
const ok = (data: unknown = null) => NextResponse.json({ data });
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
type DbError = { code?: string; message: string };
function dbFail(error: DbError) {
  if (error.code === "40001") return fail("The project changed in another tab. Reopen it to continue.", 409);
  if (error.code === "42501") return fail("You do not have access to this operation.", 403);
  if (error.message.startsWith("Rate limit")) return fail("Too many requests. Try again shortly.", 429);
  if (error.message === "Project limit reached") return fail(error.message, 422);
  return fail("The operation could not be completed. Try again shortly.", 500);
}

async function emptyFolder(storage: ReturnType<typeof service>["storage"], folder: string) {
  const root = storage.from(bucket);
  for (;;) {
    const { data, error } = await root.list(folder, { limit: 100 });
    if (error) throw error;
    if (!data.length) return;
    const files = data.filter(item => item.id).map(item => folder + "/" + item.name);
    if (files.length) {
      const removed = await root.remove(files);
      if (removed.error) throw removed.error;
    }
    for (const item of data.filter(item => !item.id)) await emptyFolder(storage, folder + "/" + item.name);
  }
}

export async function POST(request: NextRequest) {
  // Next.js can normalize the URL hostname to localhost on a local server.
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const origin = `${request.nextUrl.protocol}//${host}`;
  if (request.headers.get("origin") !== origin || !request.headers.get("content-type")?.startsWith("application/json")) return fail("Invalid origin or request type.", 403);
  const body = await readBody(request);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) return fail("Invalid request.", 400);
  const auth = await session();
  if (!auth) return fail("Sign in first.", 401);
  const cmd = parsed.data;
  const { db, user, profile } = auth;
  if (profile?.status !== "active" && !(cmd.op === "delete-account" && profile?.status === "deleting")) return fail("Account access is restricted.", 403);

  try {
    switch (cmd.op) {
      case "save": {
        const { data, error } = await db.rpc("save_project", { project_id: cmd.id, expected: cmd.revision, project_name: cmd.name, settings: cmd.config, original: cmd.source, thumb: cmd.thumbnail });
        return error ? dbFail(error) : ok(data);
      }
      case "rename":
      case "duplicate": {
        const { data, error } = await db.from("projects").select("*").eq("id", cmd.id).eq("deleting", false).maybeSingle<Project>();
        if (error || !data) return fail("Project not found.", 404);
        if (cmd.op === "rename") {
          const result = await db.rpc("save_project", { project_id: data.id, expected: data.revision, project_name: cmd.name, settings: data.config, original: data.source_path, thumb: data.thumbnail_path });
          return result.error ? dbFail(result.error) : ok(result.data);
        }
        const assets = db.storage.from(bucket);
        const newlyCopied: string[] = [];
        const copy = async (path: string | null) => {
          if (!path) return null;
          const destination = `${user.id}/${cmd.target}/${crypto.randomUUID()}.${path.split(".").at(-1)}`;
          const result = await assets.copy(path, destination);
          if (result.error) throw result.error;
          newlyCopied.push(destination);
          return destination;
        };
        try {
          const source = await copy(data.source_path);
          const thumbnail = await copy(data.thumbnail_path);
          const result = await db.rpc("save_project", { project_id: cmd.target, expected: 0, project_name: data.name.slice(0, 92) + " (nusxa)", settings: data.config, original: source, thumb: thumbnail });
          if (result.error && newlyCopied.length) await assets.remove(newlyCopied);
          return result.error ? dbFail(result.error) : ok(result.data);
        } catch (error) {
          if (newlyCopied.length) await assets.remove(newlyCopied);
          throw error;
        }
      }
      case "delete": {
        const admin = service();
        const { error } = await db.rpc("begin_project_delete", { target: cmd.id });
        if (error) return dbFail(error);
        await emptyFolder(admin.storage, `${user.id}/${cmd.id}`);
        const removed = await admin.from("projects").delete().eq("owner_id", user.id).eq("id", cmd.id).eq("deleting", true);
        return removed.error ? dbFail(removed.error) : ok();
      }
      case "delete-account": {
        const admin = service();
        const pending = await db.rpc("begin_account_delete");
        if (pending.error) return dbFail(pending.error);
        await emptyFolder(admin.storage, user.id);
        const removed = await admin.auth.admin.deleteUser(user.id);
        if (removed.error) return dbFail(removed.error);
        await db.auth.signOut({ scope: "local" });
        return ok();
      }
      case "favorite": {
        const result = await db.rpc("set_favorite", { project: cmd.id, enabled: cmd.value });
        return result.error ? dbFail(result.error) : ok();
      }
      case "favorite-preset": {
        const result = await db.rpc("set_favorite_preset", { template: cmd.preset, enabled: cmd.value });
        return result.error ? dbFail(result.error) : ok();
      }
      case "username": {
        const result = await db.rpc("set_username", { value: cmd.name });
        return result.error ? dbFail(result.error) : ok();
      }
      case "rating": {
        const result = await db.rpc("set_rating", { value: cmd.score });
        return result.error ? dbFail(result.error) : ok(result.data);
      }
      case "admin-status": {
        if (profile?.role !== "admin") return fail("Administrator access required.", 403);
        const result = await db.rpc("admin_set_status", { target: cmd.id, blocked: cmd.blocked });
        return result.error ? dbFail(result.error) : ok();
      }
      case "activity": {
        const result = await db.rpc("touch_activity");
        return result.error ? dbFail(result.error) : ok();
      }
      case "export": {
        const result = await db.rpc("record_export", { template: cmd.preset, kind: cmd.format, w: cmd.width, h: cmd.height });
        return result.error ? dbFail(result.error) : ok();
      }
    }
  } catch (error) {
    return error instanceof Error && error.message.includes("require server configuration") ? fail(error.message, 503) : fail("The operation could not be completed. Try again shortly.", 500);
  }
}

async function readBody(request: NextRequest): Promise<unknown> {
  const stream = request.body?.getReader();
  if (!stream) return null;
  const decoder = new TextDecoder();
  let length = 0, data = "";
  try {
    for (;;) {
      const { done, value } = await stream.read();
      if (done) break;
      length += value.length;
      if (length > 32768) return null;
      data += decoder.decode(value, { stream: true });
    }
    return JSON.parse(data + decoder.decode());
  } catch { return null; }
  finally { await stream.cancel().catch(() => {}); }
}
