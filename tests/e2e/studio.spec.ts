import { expect, test } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";

type Engine = typeof import("./browser-engine").testEngine;
declare global { interface Window { EngineFixture: { testEngine: Engine }; } }

test("ASCIORA opens in Uzbek with a working preview, creator link and navigation", async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem("asciora-lang", "en"); });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "uz-Latn-UZ");
  await expect(page).toHaveTitle("ASCIORA — Belgilarga hayot bag‘ishlang.");
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "uz_UZ");
  await expect(page.getByRole("heading", { name: "Rasmlaringizga harakat bering." })).toBeVisible();
  const preview = page.locator(".hero-image canvas");
  await expect(preview).toBeVisible();
  await page.getByRole("button", { name: "To‘xtatib turish", exact: true }).click();
  await expect(page.getByRole("button", { name: "Ijro etish", exact: true })).toBeVisible();
  const ascii = await preview.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.getByRole("button", { name: "Qo‘llash Raqamli yomg‘ir", exact: true }).click();
  await expect.poll(() => preview.evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(ascii);
  await page.getByRole("button", { name: "Yorug‘ mavzuga o‘tish" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme","light");
  const header = page.locator(".global-header");
  const creator = header.getByRole("link", { name: /KREYX_7 YouTube kanali/ });
  await expect(creator).toHaveAttribute("href", "https://www.youtube.com/@KREYX_7YT");
  await expect(creator).toHaveAttribute("target", "_blank");
  await expect(creator).toContainText("@KREYX_7YT");
  await expect(header).toContainText("Belgilarga hayot bag‘ishlang.");
  await expect(header.getByRole("link", { name: "ASCIORA", exact: true })).toBeVisible();
  await expect(page.locator('link[rel="icon"][href="/brand/favicon.svg"]')).toHaveCount(1);
  expect((await page.request.get("/brand/favicon.svg")).ok()).toBe(true);
  expect((await page.request.get("/favicon.ico")).ok()).toBe(true);
  await page.locator("#features").scrollIntoViewIfNeeded();
  expect(Math.round((await header.boundingBox())!.y)).toBe(0);
  await page.getByRole("link", { name: "Boshlash", exact: true }).click();
  await expect(page).toHaveURL(/\/auth\?mode=signup$/);
  await expect(page.getByRole("heading", { name: "Ro‘yxatdan o‘tish" })).toBeVisible();
  await expect(page).toHaveTitle("Ro‘yxatdan o‘tish | ASCIORA");
  await expect(page.getByLabel("Parolni takrorlang")).toBeVisible();
  await expect(creator).toBeVisible();
  await page.goto("/privacy");
  await expect(page.locator("html")).toHaveAttribute("lang", "uz-Latn-UZ");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(creator).toBeVisible();
  await page.goto("/this-page-does-not-exist");
  await expect(page.getByRole("heading", { name: "Sahifa topilmadi" })).toBeVisible();
  await expect(creator).toBeVisible();
  await page.goto("/studio");
  await expect(page).toHaveURL(/\/auth$/);
  const dashboard = await page.request.get("/dashboard", { maxRedirects: 0 });
  expect(dashboard.headers()["x-robots-tag"]).toContain("noindex");
  const activity = await page.request.post("/api/workspace", {
    headers: { origin: new URL(page.url()).origin }, data: { op: "activity" },
  });
  expect(activity.status()).toBe(401);
  const crossOrigin = await page.request.post("/api/workspace", {
    headers: { origin: "https://different-origin.test" }, data: { op: "activity" },
  });
  expect(crossOrigin.status()).toBe(403);
  const callback = await page.request.get("/auth/callback", { maxRedirects: 0 });
  expect(callback.headers().location).toMatch(/^\/auth(?:\?error=link)?$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/auth$/);
});

test("public routes advertise their own canonical URLs and keep account routes out of indexing", async ({ page }) => {
  const publicRoutes = ["/", "/templates", "/privacy", "/terms", "/usage"];
  const failures: string[] = [];
  page.on("pageerror", error => failures.push(error.message));
  for (const route of publicRoutes) {
    await page.goto(route);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    const canonical = new URL((await page.locator('link[rel="canonical"]').getAttribute("href"))!);
    expect(canonical.pathname).toBe(route);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /[a-z]{4}/i);
  }
  const [sitemap, robots, missing] = await Promise.all([
    page.request.get("/sitemap.xml"), page.request.get("/robots.txt"), page.request.get("/missing-audit-route"),
  ]);
  for (const route of publicRoutes) expect(await sitemap.text()).toContain(`${route}</loc>`);
  expect(await robots.text()).toContain("Disallow: /studio");
  expect(missing.status()).toBe(404);
  await page.goto("/auth");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  expect(failures).toEqual([]);
});

test("all ten Uzbek preset labels render correctly on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  await expect(page.locator(".hero-image canvas")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("main").getByRole("link", { name: "Tayyor shablonlar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tayyor shablonlar", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Menyuni ochish" }).click();
  await expect(page.getByRole("link", { name: "Boshqaruv paneli", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Menyuni yopish", exact: true }).last().click();
  const cards = page.locator(".preset-caption");
  await expect(cards).toHaveCount(10);
  await expect(cards.locator("strong")).toHaveText([
    "Anime yomg‘iri", "Raqamli yomg‘ir", "Kinematik portret", "Neon olami", "Klassik terminal",
    "Raqamli buzilish", "Qor yog‘ishi", "Kosmik harakat", "Gologramma", "Jonli fon",
  ]);
  for (const card of await cards.all()) {
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".template-visual canvas")).toBeVisible();
  }
});

test("Uzbek form validation and account-page titles work on mobile and desktop", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/auth");
    await expect(page).toHaveTitle("Tizimga kirish | ASCIORA");
    const email = page.getByLabel("Elektron pochta manzili");
    await expect.poll(() => email.evaluate((element: HTMLInputElement) => {
      element.reportValidity();
      return element.validationMessage;
    })).toBe("Bu maydonni to‘ldiring.");
    await email.fill("not-an-email");
    expect(await email.evaluate((element: HTMLInputElement) => {
      element.reportValidity();
      return element.validationMessage;
    })).toMatch(/^Elektron pochta manzilini to‘liq kiriting/);
    await email.fill("nom@misol.uz");
    expect(await email.evaluate((element: HTMLInputElement) => element.checkValidity())).toBe(true);
    await page.getByRole("link", { name: "Parolni unutdingizmi?" }).click();
    await expect(page).toHaveTitle("Parolni tiklash | ASCIORA");
    await expect(page.getByRole("heading", { name: "Parolni tiklash" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("exports PNG, JPG and animated WebM/MP4 files and handles URL failures", async ({ page }) => {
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
    const rejected = await engine.fetchImage("https://kreyx-image.test/blocked").then(() => "", error => engine.localError(error));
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
    for (const [format, quality, ratio] of [
      ["png",720,16/9],["png",1080,16/9],["png",1440,16/9],["png",2160,16/9],["png",2160,9/16],
      ["jpg",720,1],["jpg",1080,4/5],["jpg",1440,3/2],
    ] as const) {
      const blob = await engine.encode({ source, config, format, time: 0, signal, progress, ...engine.exportDimensions(quality, ratio) });
      const still = await createImageBitmap(blob);
      sizes.push([still.width, still.height, blob.type, blob.size]);
      still.close();
    }
    const stillMs = Math.round(performance.now() - start);
    const videos = [];
    const videoStart = performance.now();
    for (const { format, width, height, fps } of [
      { format: "webm", width: 1920, height: 1080, fps: 24 },
      { format: "webm", width: 2560, height: 1440, fps: 30 },
      { format: "webm", width: 3840, height: 2160, fps: 24 },
      { format: "webm", width: 2160, height: 3840, fps: 24 },
      { format: "webm", width: 1280, height: 720, fps: 60 },
      { format: "mp4", width: 1280, height: 720, fps: 30 },
    ] as const) {
      const started = performance.now();
      try {
        const blob = await engine.encode({ source, config: { ...config, fps }, format, width, height, time: 0, signal, progress });
        const file = new engine.Input({ source: new engine.BlobSource(blob), formats: engine.ALL_FORMATS });
        const video = await file.getPrimaryVideoTrack();
        if (!video) throw new Error("Missing video track");
        const sink = new engine.CanvasSink(video, { width: 64 });
        const bytes = (frame: Awaited<ReturnType<typeof sink.getCanvas>>) => frame?.canvas.getContext("2d")?.getImageData(0, 0, frame.canvas.width, frame.canvas.height).data.join(",");
        const first = bytes(await sink.getCanvas(0));
        const later = bytes(await sink.getCanvas(.54));
        const packets = await video.computePacketStats();
        videos.push({ format, fps, type: blob.type, width: await video.getDisplayWidth(), height: await video.getDisplayHeight(), duration: await file.computeDuration(),
          packetCount: packets.packetCount, animated: !!first && !!later && first !== later, ms: Math.round(performance.now() - started) });
        file.dispose();
      } catch (e) {
        if (width === 1920) throw e;
        videos.push({ format, error: e instanceof Error ? e.message : String(e) });
      }
    }
    const videoMs = Math.round(performance.now() - videoStart);
    const cancelled = new AbortController();
    let cancelledAfter = 0;
    const abort = await engine.encode({
      source, config, format: "webm", width: 1280, height: 720, time: 0, signal: cancelled.signal,
      progress(_, frames) { cancelledAfter = frames; if (frames === 2) cancelled.abort(); },
    }).then(() => "", e => e.name as string);
    return { sizes, videos, rejected, abort, cancelledAfter, stillMs, videoMs };
  });
  expect(result.rejected).toContain("Rasmni havola orqali olib bo‘lmadi.");
  expect(result.abort).toBe("AbortError");
  expect(result.cancelledAfter).toBe(2);
  expect(result.sizes.map(size => size.slice(0, 3))).toEqual([
    [1280,720,"image/png"],[1920,1080,"image/png"],[2560,1440,"image/png"],[3840,2160,"image/png"],[2160,3840,"image/png"],
    [720,720,"image/jpeg"],[1080,1350,"image/jpeg"],[2160,1440,"image/jpeg"],
  ]);
  expect(result.sizes.every(size => Number(size[3]) > 10000)).toBeTruthy();
  for (const [index, [width,height,fps]] of [[1920,1080,24],[2560,1440,30],[3840,2160,24],[2160,3840,24],[1280,720,60],[1280,720,30]].entries()) {
    const video = result.videos[index];
    if (index > 0 && video.error) expect(video.error).toMatch(/encoder|codec|Suggested fallback/i);
    else {
      expect(video).toMatchObject({ type: index === 5 ? "video/mp4" : "video/webm", width, height, packetCount: fps, animated: true });
      expect(video.duration).toBeCloseTo(1, 2);
    }
  }
  console.log(`Eight actual PNG/JPG exports: ${result.stillMs} ms.`);
  console.log(`Browser video results (${result.videoMs} ms): ${JSON.stringify(result.videos)}`);
});

test("decodes four real image formats and renders each motion with ASCII glyphs", async ({ page }) => {
  const { outputFiles } = await build({
    entryPoints: ["tests/e2e/browser-engine.ts"], platform: "browser",
    format: "iife", globalName: "EngineFixture", bundle: true, write: false, logLevel: "silent",
  });
  const photo = "public/media/astronaut.webp";
  const images = await Promise.all([
    sharp(photo).resize(1500, 900).jpeg().toBuffer(),
    sharp(photo).resize(300, 150).png().toBuffer(),
    sharp(photo).resize(512, 384).webp().toBuffer(),
    sharp(photo).resize(400, 600).avif().toBuffer(),
  ]);
  await page.goto("/favicon.ico");
  await page.addScriptTag({ content: outputFiles[0].text });
  const result = await page.evaluate(async fixtures => {
    const engine = window.EngineFixture.testEngine;
    // The standalone bundle uses the same fallback as browsers that reject workers.
    Object.defineProperty(window, "Worker", { value: class { constructor() { throw new Error("Worker unavailable"); } } });
    const decoded = await Promise.all(fixtures.map(async bytes => {
      const blob = await engine.validateImage(new Blob([Uint8Array.from(bytes)]));
      return { mime: blob.type, source: await engine.decodeImage(blob) };
    }));
    const sizes = decoded.map(({ mime, source }) => [mime, source.width, source.height]);
    const source = decoded[1].source;
    const canvas = document.createElement("canvas");
    const renderer = new engine.Renderer(canvas, source);
    const context = canvas.getContext("2d")!;
    const captured = new Set<string>();
    const originalFillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (str, x, y, maxWidth) {
      captured.add(str);
      return originalFillText.call(this, str, x, y, maxWidth);
    };
    const neutral = { ...engine.defaults, size: 9, camera: 0, parallax: 0, fog: 0, particles: 0, light: 0, morph: 0 };
    const frame = (config: typeof neutral, time: number) => {
      renderer.render(360, 180, config, time);
      return canvas.toDataURL();
    };
    const base = frame(neutral, 0);
    renderer.render(300, 150, neutral, 0, true);
    const raw = context.getImageData(0, 0, 300, 150).data;
    const originalMatches = raw.every((byte, index) => byte === source.pixels[index]);
    const originalColor = frame(neutral, 0) !== frame({ ...neutral, palette: "mono" }, 0);
    const densityAndSize = base !== frame({ ...neutral, density: 20 }, 0) && base !== frame({ ...neutral, size: 14 }, 0);
    const region = { x: .51, y: .47, rx: .36, ry: .36 };
    const effects = [
      { key: "blink", kind: "eyes" }, { key: "hair", kind: "hair" },
      { key: "breath", kind: "body" }, { key: "wind", kind: "body" },
      { key: "wind", kind: "foliage" }, { key: "foliage", kind: "foliage" }, { key: "flowers", kind: "foliage" },
      { key: "leaves" }, { key: "rain" }, { key: "snow" }, { key: "fog" },
      { key: "camera" }, { key: "parallax" }, { key: "glitch" }, { key: "digital" },
    ] as const;
    const changed = effects.map(effect => {
      const config = { ...neutral, [effect.key]: 100, masks: "kind" in effect ? [{ ...region, kind: effect.kind }] : [] };
      const times = effect.key === "glitch" ? Array.from({ length: 16 }, (_, i) => i / 11) : [1.794, 2.45];
      return [effect.key, times.some(time => frame(config, time) !== base)];
    });
    const presetFrames = engine.presetIds.map(preset => {
      const config = engine.presetConfig(preset);
      return [frame(config, 0), frame(config, 1.794)] as const;
    });
    const distinctPresets = new Set(presetFrames.map(([first]) => first)).size;
    const animatedPresets = presetFrames.filter(([first, later]) => first !== later).length;
    CanvasRenderingContext2D.prototype.fillText = originalFillText;
    renderer.dispose();
    return { sizes, originalMatches, originalColor, densityAndSize, chars: [...captured], changed, distinctPresets, animatedPresets };
  }, images.map(image => [...image]));
  expect(result.sizes).toEqual([["image/jpeg",1024,614], ["image/png",300,150], ["image/webp",512,384], ["image/avif",400,600]]);
  expect(result.originalMatches).toBe(true);
  expect(result.originalColor).toBe(true);
  expect(result.densityAndSize).toBe(true);
  expect(result.chars).toEqual(expect.arrayContaining(["0", "9", "a", "z"]));
  expect(result.changed.filter(([, changed]) => !changed)).toEqual([]);
  expect(result.distinctPresets).toBe(10);
  expect(result.animatedPresets).toBe(10);
});

test("signed-in users can import, autosave, reopen, rate and are denied admin access", async ({ page }) => {
  const email = process.env.ASCIORA_TEST_MEMBER_EMAIL ?? process.env.KREYX_TEST_MEMBER_EMAIL;
  const password = process.env.ASCIORA_TEST_MEMBER_PASSWORD ?? process.env.KREYX_TEST_MEMBER_PASSWORD;
  test.skip(!email || !password, "Set credentials for a disposable Supabase test member.");
  await page.goto("/auth");
  await page.getByLabel("Elektron pochta manzili").fill(email!);
  await page.getByLabel("Parol", { exact: true }).fill(password!);
  await page.getByRole("button", { name: "Tizimga kirish", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await page.getByRole("main").getByRole("link", { name: "Yangi loyiha", exact: true }).click();
  await expect(page).toHaveURL(/\/studio/);
  await page.getByLabel("Rasm faylini tanlash").setInputFiles("public/media/astronaut.webp");
  const name = "E2E artwork " + Date.now();
  await page.getByLabel("Loyiha nomi").fill(name);
  await page.getByRole("slider", { name: "Belgilar o‘lchami", exact: false }).fill("11");
  await page.getByRole("tab", { name: "Maskalar", exact: true }).click();
  await page.getByRole("combobox", { name: "Rasm qismini tanlash" }).selectOption("foliage");
  const canvas = page.locator(".stage canvas");
  await expect(canvas).toBeVisible();
  const bounds = (await canvas.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * .42, bounds.y + bounds.height * .55);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * .59, bounds.y + bounds.height * .56, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "O‘chirg‘ich", exact: true })).toBeEnabled();
  await page.getByRole("slider", { name: "Harakat kuchi", exact: false }).fill("70");
  await page.getByRole("tab", { name: "Belgilar", exact: true }).click();
  await expect(page.getByRole("status", { name: "" }).filter({ hasText: /^Saqlangan$/ })).toBeVisible({ timeout: 25000 });
  await page.getByRole("link", { name: "Mening loyihalarim", exact: true }).first().click();
  await page.getByRole("link", { name: "Ochish " + name }).click();
  await expect(page.getByLabel("Loyiha nomi")).toHaveValue(name);
  await expect(page.getByRole("slider", { name: "Belgilar o‘lchami", exact: false })).toHaveValue("11");
  await page.goto("/profile");
  await page.getByRole("button", { name: "4 yulduz berish" }).click();
  await expect(page.getByRole("button", { name: "4 yulduz berish" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Sahifa topilmadi" })).toBeVisible();
  await page.goto("/projects");
  const card = page.locator(".project-card").filter({ hasText: name });
  await card.getByRole("button", { name: "Loyiha menyusi" }).click();
  await card.getByRole("button", { name: "O‘chirish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "O‘chirish", exact: true }).click();
  await expect(card).toHaveCount(0);
});
