import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import { presetConfig } from "../../src/lib/config";

const widths = [320, 375, 768, 1024, 1440, 1920];

async function fits(page: Page, context: string) {
  const issues = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside = [...document.querySelectorAll<HTMLElement>("main button, main a, dialog[open] button, dialog[open] a")]
      .filter(element => {
        const bounds = element.getBoundingClientRect();
        return bounds.width && (bounds.left < -1 || bounds.right > width + 1)
          && !element.closest(".table-scroll, .mobile-nav") && getComputedStyle(element).visibility !== "hidden";
      }).map(element => element.getAttribute("aria-label") ?? element.textContent?.trim());
    const overflow = document.documentElement.scrollWidth - width;
    return { overflow, outside, overflowing: overflow > 0 ? [...document.querySelectorAll("main *, header *")]
      .filter(element => element.getBoundingClientRect().right > width + 1 && !element.closest(".table-scroll, .mobile-nav"))
      .slice(0, 10).map(element => `${element.tagName}.${element.getAttribute("class") ?? ""}`) : [] };
  });
  expect(issues, context).toEqual({ overflow: 0, outside: [], overflowing: [] });
}

async function setupWorkspace(page: Page, enableSaves = false) {
  await page.goto("/");
  const styles = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => (link as HTMLLinkElement).href));
  expect(styles.length).toBeGreaterThan(0);
  const result = await build({
    entryPoints: ["tests/e2e/workspace-fixture.tsx"],
    bundle: true, platform: "browser", format: "iife", jsx: "automatic", write: false, logLevel: "silent",
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_SUPABASE_URL": enableSaves ? JSON.stringify(new URL(page.url()).origin) : "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": enableSaves ? '"asciora-fixture-key"' : "undefined",
      "process.env.NEXT_PUBLIC_GOOGLE_AUTH": "undefined",
    },
    plugins: [{
      name: "fixture-navigation",
      setup(builder) {
        builder.onResolve({ filter: /^next\/(link|navigation)$/ }, args => ({ path: args.path, namespace: "fixture" }));
        builder.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path }) => path === "next/link"
          ? { loader: "jsx", resolveDir: process.cwd(), contents: "export default function Link(props) { return <a {...props}/>; }" }
          : { contents: `
            export const usePathname = () => location.pathname.replace('/__fixture', '');
            export const useRouter = () => ({
              push(url) {
                if (location.pathname.endsWith('/studio') && url.startsWith('/studio?new=')) {
                  if (!window.dispatchEvent(new Event('fixture:before-navigate', { cancelable: true }))) return;
                  history.pushState(null, '', '/__fixture' + url);
                  window.dispatchEvent(new Event('fixture:navigate'));
                } else location.assign(url);
              },
              replace: url => location.replace(url), refresh() {}
            });
          ` });
      },
    }],
  });
  await page.route("**/__fixture.js", route => route.fulfill({ contentType: "text/javascript", body: result.outputFiles[0].text }));
  await page.route("**/__fixture/*", route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html lang="uz-Latn-UZ"><head><meta name="viewport" content="width=device-width, initial-scale=1">${styles.map(url => `<link rel="stylesheet" href="${url}">`).join("")}</head><body><div id="root"></div><script src="/__fixture.js"></script></body></html>`,
  }));
  await page.route("**/api/workspace", route => route.fulfill({ json: { data: null } }));
}

test("public pages and private UI components fit the six audit viewport widths", async ({ page }) => {
  test.setTimeout(180000);
  await setupWorkspace(page);
  const pages = [
    "/", "/templates", "/auth", "/auth?mode=signup", "/auth?mode=forgot", "/usage", "/privacy", "/terms", "/missing",
    ...["studio", "dashboard", "projects", "favorites", "profile", "settings", "admin", "templates"].map(view => "/__fixture/" + view),
  ];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator(".global-header").getByRole("link", { name: /KREYX_7 YouTube kanali/ })).toBeVisible();
      await expect(page.locator("main").first()).toBeVisible();
      await fits(page, `${width}px ${path}`);
      if (path === "/__fixture/studio") {
        await page.getByRole("button", { name: "Eksport qilish", exact: true }).click();
        await expect(page.getByRole("dialog", { name: "Asarni eksport qilish" })).toBeVisible();
        await fits(page, `${width}px eksport oynasi`);
      }
    }
  }
});

test("a canceled new-project navigation can be retried from either link", async ({ page }) => {
  await setupWorkspace(page);
  await page.goto("/__fixture/studio?new=1");
  const sidebar = page.getByRole("navigation", { name: "Asosiy menyu" }).getByRole("link", { name: "Yangi loyiha" });
  const editor = page.locator(".studio .page-heading").getByRole("link", { name: "Yangi loyiha" });
  await page.evaluate(() => window.addEventListener("fixture:before-navigate", event => event.preventDefault(), { once: true }));
  await sidebar.click();
  await expect(page).toHaveURL(/\/studio\?new=1$/);
  await editor.click();
  await expect(page).toHaveURL(/\/studio\?new=[\da-f-]{36}$/, { timeout: 2500 });
});

test("both new project links confirm dirty edits and open a fresh studio each time", async ({ page }) => {
  await setupWorkspace(page);
  await page.goto("/__fixture/studio?new=1");
  const name = page.getByLabel("Loyiha nomi");
  const sidebar = page.getByRole("navigation", { name: "Asosiy menyu" }).getByRole("link", { name: "Yangi loyiha" });
  const heading = page.locator(".studio .page-heading").getByRole("link", { name: "Yangi loyiha" });
  const dialog = page.getByRole("dialog", { name: "Saqlanmagan o‘zgarishlar" });
  for (const link of [sidebar, heading, sidebar]) {
    const previousUrl = page.url();
    await name.fill("Joriy qoralama");
    await link.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Bekor qilish" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(name).toHaveValue("Joriy qoralama");
    expect(page.url()).toBe(previousUrl);
    await link.click();
    await dialog.getByRole("button", { name: "Saqlamasdan o‘tish" }).click();
    await expect(name).toHaveValue("Nomsiz loyiha");
    await expect(page).toHaveURL(/\/studio\?new=[\da-f-]{36}$/);
    expect(page.url()).not.toBe(previousUrl);
    await expect(page.getByRole("button", { name: "Bekor qilish", exact: true })).toBeDisabled();
  }
  await page.setViewportSize({ width: 320, height: 844 });
  await name.fill("Telefonda tahrir");
  await page.locator(".topbar").getByRole("button", { name: "Menyuni ochish" }).click();
  await sidebar.click();
  await expect(dialog).toBeVisible();
  await fits(page, "320px yangi loyiha tasdiqlash oynasi");
  await dialog.getByRole("button", { name: "Saqlamasdan o‘tish" }).click();
  await expect(name).toHaveValue("Nomsiz loyiha");
});

test("new studios save separately and a finishing save does not move the new draft", async ({ page }) => {
  await setupWorkspace(page, true);
  await page.route("**/storage/v1/object/project-images/**", route => route.fulfill({ json: { Key: route.request().url() } }));
  const saves: { id: string; name: string; revision: number }[] = [];
  const deletes: object[] = [];
  let finishSecondSave!: () => void;
  const secondSave = new Promise<void>(resolve => { finishSecondSave = resolve; });
  await page.route("**/api/workspace", async route => {
    const command = route.request().postDataJSON();
    if (command.op === "delete") deletes.push(command);
    if (command.op !== "save") {
      await route.fulfill({ json: { data: null } });
      return;
    }
    saves.push({ id: command.id, revision: command.revision, name: command.name });
    if (saves.length === 2) await secondSave;
    await route.fulfill({ json: { data: { id: command.id, revision: command.revision + 1, name: command.name } } });
  });
  await page.goto("/__fixture/studio?id=audit-project");
  const name = page.getByLabel("Loyiha nomi");
  const save = page.getByRole("button", { name: "Saqlash", exact: true });
  const sidebar = page.getByRole("navigation", { name: "Asosiy menyu" }).getByRole("link", { name: "Yangi loyiha" });
  const heading = page.locator(".studio .page-heading").getByRole("link", { name: "Yangi loyiha" });
  const dialog = page.getByRole("dialog", { name: "Saqlanmagan o‘zgarishlar" });
  await expect(name).toHaveValue("Tungi manzara");
  await sidebar.click();
  await expect(dialog).toHaveCount(0);
  await expect(name).toHaveValue("Nomsiz loyiha");
  await name.fill("Birinchi yangi loyiha");
  await save.click();
  await expect(page.locator(".save-status")).toHaveText("Saqlangan");
  await expect(page).toHaveURL(/\/studio\?id=[\da-f-]{36}$/);
  await heading.click();
  await expect(name).toHaveValue("Nomsiz loyiha");
  await name.fill("Ikkinchi yangi loyiha");
  await save.click();
  await expect.poll(() => saves.length).toBe(2);
  try {
    await sidebar.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Saqlamasdan o‘tish" }).click();
    await expect(name).toHaveValue("Nomsiz loyiha");
    const newUrl = page.url();
    const secondResponse = page.waitForResponse(response => response.url().endsWith("/api/workspace") && response.request().postDataJSON()?.name === "Ikkinchi yangi loyiha");
    finishSecondSave();
    await secondResponse;
    await expect(page.locator(".stage canvas")).toBeVisible();
    expect(page.url()).toBe(newUrl);
  } finally {
    finishSecondSave();
  }
  expect(saves).toEqual([
    { id: expect.any(String), revision: 0, name: "Birinchi yangi loyiha" },
    { id: expect.any(String), revision: 0, name: "Ikkinchi yangi loyiha" },
  ]);
  expect(new Set(saves.map(save => save.id)).size).toBe(2);
  expect(saves.every(save => save.id !== "audit-project")).toBe(true);
  expect(deletes).toEqual([]);
  await page.goto("/__fixture/studio?id=audit-project");
  await expect(name).toHaveValue("Tungi manzara");
});

test("admin and account pages show template names and numeric dates", async ({ page }) => {
  await setupWorkspace(page);
  await page.goto("/__fixture/admin");
  const templates = page.locator("#template-statistics");
  await expect(templates.getByRole("cell", { name: "Anime yomg‘iri" })).toBeVisible();
  await expect(templates.getByRole("cell", { name: "Raqamli yomg‘ir" })).toBeVisible();
  await expect(templates.getByRole("cell", { name: "Maxsus portret" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "17.12.2026", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "17.12.2026, 15:00", exact: true })).toBeVisible();
  await page.goto("/__fixture/profile");
  await expect(page.getByText(/Ro‘yxatdan o‘tgan sana: 17\.12\.2026/)).toBeVisible();
  await page.goto("/__fixture/projects");
  await expect(page.locator(".project-caption").getByText(/17\.12\.2026/)).toBeVisible();
});

test("an existing project opens its original image when the sample image is unavailable", async ({ page }) => {
  await setupWorkspace(page, true);
  await page.route("**/media/astronaut.webp", route => route.abort());
  await page.route("**/fixture-saved-image.webp", route => route.fulfill({
    path: "public/media/astronaut.webp", contentType: "image/webp",
  }));
  await page.route("**/rest/v1/project_versions?**", route => route.fulfill({ json: [{
    name: "Oldingi manzara", config: presetConfig("anime"), source_path: "archive.webp",
    thumbnail_path: null, revision: 1, created_at: "2026-12-16T22:15:00Z",
  }] }));
  await page.route("**/storage/v1/object/sign/project-images/archive.webp", route => route.fulfill({
    json: { signedURL: "/object/fixture-saved-image.webp" },
  }));
  await page.route("**/storage/v1/object/project-images/**", route => route.fulfill({ json: { Key: route.request().url() } }));
  await page.route("**/api/workspace", route => {
    const command = route.request().postDataJSON();
    return route.fulfill({ json: { data: command.op === "save" ? { id: command.id, revision: 1 } : null } });
  });
  await page.goto("/__fixture/studio?id=audit-project&savedImage=1");
  await expect(page.getByLabel("Loyiha nomi")).toHaveValue("Tungi manzara");
  await expect(page.locator(".source-panel")).toContainText("saved-image.webp");
  await expect(page.locator(".stage canvas")).toBeVisible();
  await expect(page.getByRole("button", { name: "Eksport qilish" })).toBeEnabled();
  await page.getByRole("button", { name: "Yangi nom bilan saqlash" }).click();
  const copy = page.getByRole("dialog", { name: "Yangi nom bilan saqlash" });
  await copy.getByLabel("Nusxa nomi").fill("Saqlangan nusxa");
  const request = page.waitForRequest(item => item.url().endsWith("/api/workspace") && item.postDataJSON()?.op === "save");
  await copy.getByRole("button", { name: "Nusxani saqlash" }).click();
  expect((await request).postDataJSON()).toMatchObject({ name: "Saqlangan nusxa", revision: 0, id: expect.stringMatching(/^[\da-f-]{36}$/) });
  await expect(copy).toHaveCount(0);
  await expect(page.getByLabel("Loyiha nomi")).toHaveValue("Tungi manzara");
  await page.getByRole("button", { name: "Loyiha tarixi" }).click();
  const history = page.getByRole("dialog", { name: "Loyiha tarixi" });
  await expect(history).toContainText("17.12.2026, 03:15");
  await history.getByRole("button", { name: "Tiklash" }).click();
  await expect(page.getByLabel("Loyiha nomi")).toHaveValue("Oldingi manzara");
});

test("local profile, project and admin controls send their intended commands", async ({ page }) => {
  await setupWorkspace(page);
  const command = (op: string) => page.waitForRequest(request => request.url().endsWith("/api/workspace") && request.postDataJSON()?.op === op);
  await page.goto("/__fixture/profile");
  await page.getByLabel("Foydalanuvchi nomi").fill("Mahalliy sinovchi");
  const profile = command("username");
  await page.getByRole("button", { name: "Profilni saqlash" }).click();
  expect((await profile).postDataJSON()).toMatchObject({ name: "Mahalliy sinovchi" });
  await expect(page.getByRole("status").filter({ hasText: "Profil yangilandi" })).toBeVisible();
  await page.getByRole("link", { name: "Parolni tiklash" }).click();
  await expect(page.getByRole("heading", { name: "Parolni tiklash" })).toBeVisible();

  await page.goto("/__fixture/projects");
  const card = page.locator(".project-card");
  const menu = card.getByRole("button", { name: "Loyiha menyusi" });
  await page.getByLabel("Loyihalarni qidirish").fill("Mos kelmaydi");
  await expect(page.getByRole("heading", { name: "Mos loyiha topilmadi" })).toBeVisible();
  await page.getByLabel("Loyihalarni qidirish").clear();
  const favorite = command("favorite");
  await card.getByRole("button", { name: "Sevimlilardan olib tashlash" }).click();
  expect((await favorite).postDataJSON()).toMatchObject({ id: "audit-project", value: false });
  await menu.click();
  await card.getByRole("button", { name: "Nomini o‘zgartirish" }).click();
  const renameDialog = page.getByRole("dialog", { name: "Loyiha nomini o‘zgartirish" });
  await renameDialog.getByLabel("Loyiha nomi").fill("Yangi nom");
  const rename = command("rename");
  await renameDialog.getByRole("button", { name: "Saqlash" }).click();
  expect((await rename).postDataJSON()).toMatchObject({ id: "audit-project", name: "Yangi nom" });
  await expect(renameDialog).toHaveCount(0);
  await menu.click();
  const duplicate = command("duplicate");
  await card.getByRole("button", { name: "Nusxalash" }).click();
  expect((await duplicate).postDataJSON()).toMatchObject({ id: "audit-project", target: expect.stringMatching(/^[\da-f-]{36}$/) });
  await expect(card.getByRole("button", { name: "Nusxalash" })).toHaveCount(0);
  await menu.click();
  await card.getByRole("button", { name: "O‘chirish", exact: true }).click();
  const deletion = page.getByRole("dialog", { name: "Loyihani o‘chirish" });
  await deletion.getByRole("button", { name: "Bekor qilish" }).click();
  await expect(card).toBeVisible();

  await page.goto("/__fixture/admin");
  for (const [label, id, blocked] of [["Kirishni cheklash", "audit-owner", true], ["Kirishni tiklash", "audit-blocked", false]] as const) {
    const status = command("admin-status");
    await page.getByRole("button", { name: label }).click();
    expect((await status).postDataJSON()).toMatchObject({ id, blocked });
  }
  await page.route("**/admin?**", route => route.fulfill({ contentType: "text/html", body: "Local fixture" }));
  await page.getByLabel("Foydalanuvchi nomi yoki elektron pochta").fill("Sinovchi");
  await page.getByLabel("Hisob holati").selectOption("blocked");
  await page.getByLabel("Tartiblash mezoni").selectOption("projects");
  await page.getByRole("button", { name: "Qidirish" }).click();
  await expect(page).toHaveURL(/\/admin\?query=Sinovchi&filter=blocked&sort=projects&direction=desc#users$/);
});

test("studio imports a URL and restores inspector controls after custom glyphs", async ({ page }) => {
  await setupWorkspace(page);
  await page.route("https://asciora-fixture.invalid/image.webp", route => route.fulfill({
    path: "public/media/astronaut.webp", contentType: "image/webp", headers: { "Access-Control-Allow-Origin": "*" },
  }));
  await page.goto("/__fixture/studio");
  await page.getByRole("button", { name: "Havola orqali yuklash" }).click();
  await page.getByLabel("Rasm manzili").fill("https://asciora-fixture.invalid/image.webp");
  await page.getByRole("button", { name: "Yuklash", exact: true }).click();
  await expect(page.locator(".source-panel")).toContainText("image.webp");
  const inspector = page.locator(".inspector");
  const charset = inspector.getByLabel("Belgilar to‘plami");
  await charset.selectOption("custom");
  await inspector.getByRole("textbox", { name: "Maxsus belgilar" }).fill("@#");
  await expect(inspector.locator(".charset-preview")).toHaveText("@#");
  await inspector.getByLabel("Shrift").selectOption("Courier New");
  await inspector.getByRole("slider", { name: "Belgilar zichligi" }).fill("70");
  await inspector.getByRole("slider", { name: "Yorqinlik" }).fill("150");
  await inspector.getByLabel("Rang uslubi").selectOption("neon");
  await inspector.getByRole("button", { name: "Shablonning dastlabki sozlamalarini tiklash" }).click();
  await expect(charset).toHaveValue("lower");
  await expect(inspector.getByRole("textbox", { name: "Maxsus belgilar" })).toHaveCount(0);
  await expect(inspector.getByLabel("Shrift")).toHaveValue("Space Mono");
  await inspector.getByRole("tab", { name: "Kadr" }).click();
  await inspector.getByLabel("Tomonlar nisbati").selectOption("1:1");
  await expect.poll(() => page.locator(".stage canvas").evaluate((canvas: HTMLCanvasElement) => canvas.width / canvas.height)).toBe(1);
  const quality = inspector.getByLabel("Jonli natija sifati");
  await quality.selectOption("performance");
  await expect(quality).toHaveValue("performance");
  await quality.selectOption("quality");
  await expect(quality).toHaveValue("quality");
  await inspector.getByRole("tab", { name: "Harakat" }).click();
  const rain = inspector.getByRole("slider", { name: "Yomg‘ir kuchi" });
  await rain.fill("55");
  await expect(rain).toHaveValue("55");
});

test("studio imports images, edits glyphs and masks, and downloads an exported JPG", async ({ page }) => {
  await setupWorkspace(page);
  await page.goto("/__fixture/studio");
  page.setDefaultTimeout(8000);
  const view = page.locator(".stage canvas");
  await expect(view).toBeVisible();
  await page.getByRole("button", { name: "To‘xtatib turish", exact: true }).first().click();
  const readCanvas = () => view.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const image = await readFile("public/media/astronaut.webp");
  await page.getByLabel("Rasm faylini tanlash").setInputFiles({ name: "yuklangan.webp", mimeType: "image/webp", buffer: image });
  await expect(page.locator(".source-panel")).toContainText("yuklangan.webp");
  for (const method of ["drop", "paste"]) {
    await page.evaluate(async type => {
      const photo = await fetch("/media/astronaut.webp").then(response => response.blob());
      const transfer = new DataTransfer();
      transfer.items.add(new File([photo], type + ".webp", { type: photo.type }));
      if (type === "drop") document.querySelector(".viewport")!.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: transfer }));
      else window.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, clipboardData: transfer }));
    }, method);
    await expect(page.locator(".source-panel")).toContainText(method + ".webp");
  }
  const size = page.getByRole("slider", { name: "Belgilar o‘lchami", exact: false });
  const initialSize = await size.inputValue();
  const beforeEdit = await readCanvas();
  await size.fill("11");
  await expect.poll(readCanvas).not.toBe(beforeEdit);
  await page.getByRole("button", { name: "Bekor qilish", exact: true }).click();
  await expect(size).toHaveValue(initialSize);
  await page.getByRole("button", { name: "Qayta qo‘llash", exact: true }).click();
  await expect(size).toHaveValue("11");
  const glyphs = await readCanvas();
  const compare = page.getByRole("button", { name: "Oldin va keyin" });
  await compare.click();
  await expect.poll(readCanvas).not.toBe(glyphs);
  await compare.click();
  const timeline = page.getByRole("slider", { name: "Ijro o‘rni" });
  await timeline.fill("2");
  await expect(timeline).toHaveValue("2");
  await page.getByRole("button", { name: "Qayta boshlash" }).click();
  await expect(timeline).toHaveValue("0");
  await page.getByRole("button", { name: "To‘liq ekran", exact: true }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement || !!document.querySelector(".expanded-preview"))).toBe(true);
  await page.getByRole("button", { name: "To‘liq ekrandan chiqish" }).click();

  await page.getByRole("tab", { name: "Maskalar" }).click();
  await page.getByRole("combobox", { name: "Rasm qismini tanlash" }).selectOption("foliage");
  await view.scrollIntoViewIfNeeded();
  const bounds = (await view.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * .4, bounds.y + bounds.height * .5);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * .55, bounds.y + bounds.height * .55, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "O‘chirg‘ich", exact: true })).toBeEnabled();
  await page.getByRole("tab", { name: "Belgilar" }).click();

  await page.getByRole("button", { name: "Eksport qilish", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Asarni eksport qilish" });
  await dialog.getByRole("button", { name: "WebM" }).click();
  await dialog.getByRole("button", { name: "Faylni tayyorlash" }).click();
  await dialog.getByRole("button", { name: "Eksportni bekor qilish" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("Eksport bekor qilindi.");
  await expect(dialog.getByRole("link", { name: /Yuklab olish/ })).toHaveCount(0);
  await dialog.getByRole("button", { name: "JPG" }).click();
  await dialog.getByLabel("Tasvir o‘lchami").selectOption("720");
  await dialog.getByLabel("Tomonlar nisbati").selectOption("1:1");
  await dialog.getByRole("button", { name: "Faylni tayyorlash" }).click();
  const downloading = page.waitForEvent("download");
  await dialog.getByRole("link", { name: /Yuklab olish/ }).click();
  const saved = await downloading;
  expect(saved.suggestedFilename()).toMatch(/\.jpg$/);
  expect((await readFile((await saved.path())!)).subarray(0, 3)).toEqual(Buffer.from([255, 216, 255]));
});

test("all presets support editing, favorites and applying to the studio", async ({ page }) => {
  await setupWorkspace(page);
  await page.goto("/__fixture/templates");
  const cards = page.locator(".preset-card");
  for (const card of await cards.all()) {
    const caption = card.locator(".preset-caption");
    await caption.click();
    await expect(caption).toHaveAttribute("aria-pressed", "true");
    const speed = page.locator(".template-copy input[type=range]").first();
    await speed.fill("2");
    await expect(speed).toHaveValue("2");
    const favorite = card.getByRole("button", { name: /Sevimlilarga qo‘shish/ });
    const request = page.waitForRequest(r => r.url().endsWith("/api/workspace") && r.postDataJSON()?.op === "favorite-preset");
    await favorite.click();
    expect((await request).postDataJSON()).toMatchObject({ op: "favorite-preset", value: true });
    await expect(card.getByRole("button", { name: /Sevimlilardan olib tashlash/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Dastlabki sozlamalar" }).click();
    await expect(speed).not.toHaveValue("2");
  }
  await page.route("**/studio?preset=**", route => route.fulfill({ body: "Audit", contentType: "text/html" }));
  await page.getByRole("button", { name: "Studiyada qo‘llash" }).click();
  await expect(page).toHaveURL(/\/studio\?preset=wallpaper&speed=[\d.]+&density=\d+$/);
});
