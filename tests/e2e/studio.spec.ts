import { expect, test } from "@playwright/test";
import { build } from "esbuild";

type Engine = typeof import("./browser-engine").testEngine;
declare global { interface Window { EngineFixture: { testEngine: Engine }; } }

test("public studio renders ASCII, plays, compares, and requires sign-in to edit", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "ASCII Motion Studio" })).toBeVisible();
  const preview = page.locator(".stage canvas");
  await expect(preview).toBeVisible();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  const ascii = await preview.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect.poll(() => preview.evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(ascii);
  await page.getByRole("button", { name: "Switch theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme","light");
  await page.getByRole("link", { name: "New project" }).click();
  await expect(page).toHaveURL(/\/auth$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/studio");
  await expect(page).toHaveURL(/\/auth$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/auth$/);
});

test("ten preset previews work and the mobile layout fits", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".stage canvas")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Templates", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Templates", exact: true })).toBeVisible();
  const cards = page.locator(".preset-caption");
  await expect(cards).toHaveCount(10);
  const images = new Set<string>();
  for (const card of await cards.all()) {
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".template-visual canvas")).toBeVisible();
    const canvas = page.locator(".template-visual canvas");
    await canvas.scrollIntoViewIfNeeded();
    const value = await canvas.evaluate(async (c: HTMLCanvasElement) => {
      await new Promise(resolve => setTimeout(resolve, 115));
      return c.toDataURL();
    });
    images.add(value);
  }
  expect(images.size).toBe(10);
});

test("exports 1080p and true UHD PNG, encodes WebM animation, and handles URL failures", async ({ page }) => {
  const { outputFiles } = await build({
    entryPoints: ["tests/e2e/browser-engine.ts"], platform: "browser",
    format: "iife", globalName: "EngineFixture", bundle: true, write: false, logLevel: "silent",
  });
  await page.goto("/");
  await page.addScriptTag({ content: outputFiles[0].text });
  await page.route("https://kreyx-image.test/valid", route => route.fulfill({
    path: "public/media/astronaut.webp", contentType: "image/webp", headers: { "Access-Control-Allow-Origin": "*" },
  }));
  await page.route("https://kreyx-image.test/blocked", route => route.abort());
  const result = await page.evaluate(async () => {
    const engine = window.EngineFixture.testEngine;
    const image = await engine.fetchImage("https://kreyx-image.test/valid");
    const rejected = await engine.fetchImage("https://kreyx-image.test/blocked").then(() => "", e => e.message as string);
    const bitmap = await createImageBitmap(image);
    const canvas = document.createElement("canvas");
    canvas.width = 320; canvas.height = 180;
    const context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0, 320, 180); bitmap.close();
    const source = { pixels: context.getImageData(0, 0, 320, 180).data, width: 320, height: 180, ratio: 16 / 9 };
    const config = { ...engine.presetConfig("anime"), duration: 1, fps: 24 as const, size: 12 };
    const signal = new AbortController().signal;
    const progress = () => {};
    const sizes = [];
    const start = performance.now();
    for (const [quality, ratio] of [[1080,16/9],[2160,16/9],[2160,9/16]] as const) {
      const blob = await engine.encode({ source, config, format: "png", time: 0, signal, progress, ...engine.exportDimensions(quality, ratio) });
      const still = await createImageBitmap(blob);
      sizes.push([still.width, still.height, blob.type, blob.size]);
      still.close();
    }
    const stillMs = Math.round(performance.now() - start);
    const videos = [];
    const videoStart = performance.now();
    for (const { format, width, height } of [
      { format: "webm", width: 1920, height: 1080 },
      { format: "webm", width: 3840, height: 2160 },
      { format: "mp4", width: 1280, height: 720 },
    ] as const) {
      try {
        const blob = await engine.encode({ source, config, format, width, height, time: 0, signal, progress });
        const file = new engine.Input({ source: new engine.BlobSource(blob), formats: engine.ALL_FORMATS });
        const video = await file.getPrimaryVideoTrack();
        if (!video) throw new Error("Missing video track");
        const sink = new engine.CanvasSink(video, { width: 64 });
        const bytes = (frame: Awaited<ReturnType<typeof sink.getCanvas>>) => frame?.canvas.getContext("2d")?.getImageData(0, 0, 64, 36).data.join(",");
        const first = bytes(await sink.getCanvas(0));
        const later = bytes(await sink.getCanvas(.54));
        videos.push({ format, type: blob.type, width: await video.getDisplayWidth(), height: await video.getDisplayHeight(), duration: await file.computeDuration(), animated: !!first && !!later && first !== later });
        file.dispose();
      } catch (e) {
        if (width === 1920) throw e;
        videos.push({ format, error: e instanceof Error ? e.message : String(e) });
      }
    }
    const videoMs = Math.round(performance.now() - videoStart);
    const cancelled = new AbortController();
    cancelled.abort();
    const abort = await engine.encode({ source, config, format: "png", width: 1280, height: 720, time: 0, signal: cancelled.signal, progress }).then(() => "", e => e.name as string);
    return { sizes, videos, rejected, abort, stillMs, videoMs };
  });
  expect(result.rejected).toMatch(/CORS/);
  expect(result.abort).toBe("AbortError");
  expect(result.sizes.map(size => size.slice(0, 3))).toEqual([[1920,1080,"image/png"],[3840,2160,"image/png"],[2160,3840,"image/png"]]);
  expect(result.sizes.every(size => Number(size[3]) > 10000)).toBeTruthy();
  expect(result.videos[0]).toMatchObject({ type: "video/webm", width: 1920, height: 1080, animated: true });
  expect(result.videos[0].duration).toBeCloseTo(1, 2);
  if (result.videos[1].error) expect(result.videos[1].error).toContain("Suggested fallback");
  else expect(result.videos[1]).toMatchObject({ type: "video/webm", width: 3840, height: 2160, animated: true });
  if (result.videos[2].error) expect(result.videos[2].error).toMatch(/encoder|codec/i);
  else expect(result.videos[2]).toMatchObject({ type: "video/mp4", width: 1280, height: 720, animated: true });
  console.log(`Three PNG exports, including both UHD orientations: ${result.stillMs} ms.`);
  console.log(`Browser video results (${result.videoMs} ms): ${JSON.stringify(result.videos)}`);
});

test("signed-in users can import, autosave, reopen, rate and are denied admin access", async ({ page }) => {
  const email = process.env.KREYX_TEST_MEMBER_EMAIL, password = process.env.KREYX_TEST_MEMBER_PASSWORD;
  test.skip(!email || !password, "Set credentials for a disposable Supabase test member.");
  await page.goto("/auth");
  await page.getByLabel("Email address").fill(email!);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/studio/);
  await page.getByLabel("Choose image file").setInputFiles("public/media/astronaut.webp");
  const name = "E2E artwork " + Date.now();
  await page.getByLabel("Project name").fill(name);
  await page.getByRole("slider", { name: "Character size", exact: false }).fill("11");
  await expect(page.getByRole("status", { name: "" }).filter({ hasText: /^Saved$/ })).toBeVisible({ timeout: 25000 });
  await page.getByRole("link", { name: "My Projects", exact: true }).first().click();
  await page.getByRole("link", { name: "Open " + name }).click();
  await expect(page.getByLabel("Project name")).toHaveValue(name);
  await expect(page.getByRole("slider", { name: "Character size", exact: false })).toHaveValue("11");
  await page.goto("/profile");
  await page.getByRole("button", { name: "Rate 4 stars" }).click();
  await expect(page.getByRole("button", { name: "Rate 4 stars" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Page unavailable" })).toBeVisible();
  await page.goto("/projects");
  const card = page.locator(".project-card").filter({ hasText: name });
  await card.getByRole("button", { name: "Project actions" }).click();
  await card.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(card).toHaveCount(0);
});
