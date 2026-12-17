import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";

const widths = [320, 375, 768, 1024, 1366, 1920];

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

async function setupWorkspace(page: Page) {
  await page.goto("/");
  const styles = await page.locator('link[rel="stylesheet"]').evaluateAll(links => links.map(link => (link as HTMLLinkElement).href));
  expect(styles.length).toBeGreaterThan(0);
  const result = await build({
    entryPoints: ["tests/e2e/workspace-fixture.tsx"],
    bundle: true, platform: "browser", format: "iife", jsx: "automatic", write: false, logLevel: "silent",
    define: {
      "process.env.NODE_ENV": '"production"',
      "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
      "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "undefined",
      "process.env.NEXT_PUBLIC_GOOGLE_AUTH": "undefined",
    },
    plugins: [{
      name: "fixture-navigation",
      setup(builder) {
        builder.onResolve({ filter: /^next\/(link|navigation)$/ }, args => ({ path: args.path, namespace: "fixture" }));
        builder.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path }) => path === "next/link"
          ? { loader: "jsx", resolveDir: process.cwd(), contents: "export default function Link(props) { return <a {...props}/>; }" }
          : { contents: "export const usePathname = () => location.pathname.replace('/__fixture', ''); export const useRouter = () => ({ push: url => location.assign(url), replace: url => location.replace(url), refresh() {} });" });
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
