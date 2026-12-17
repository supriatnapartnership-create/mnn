import { test, expect, type Page } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const env = Object.fromEntries(readFileSync(".env.local", "utf8").trim().split(/\r?\n/).map((line) => { const i = line.indexOf("="); return [line.slice(0, i), line.slice(i + 1)]; }));
const widths = [320, 390, 600, 768, 820, 1024, 1280, 1440, 1920];

async function noOverflow(page: Page) {
  const size = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: document.documentElement.clientWidth }));
  expect(size.content, `horizontal overflow at ${size.viewport}px`).toBeLessThanOrEqual(size.viewport);
}

async function login(page: Page) {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel("Email", { exact: true }).fill(env.LOCAL_ADMIN_EMAIL);
  await page.getByLabel("Kata sandi", { exact: true }).fill(env.LOCAL_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Masuk ke dashboard" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("catalog, details and login fit mobile, tablet and desktop without overflow", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  mkdirSync(".local/previews", { recursive: true });
  for (const width of widths) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Karya lokal");
    await noOverflow(page);
    const columns = await page.locator(".product-grid").first().evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(" ").length);
    expect(columns).toBe(width < 768 ? 2 : width < 1024 ? 3 : width < 1280 ? 4 : 5);
    await page.locator(".product-card-link").first().click();
    await expect(page.locator(".product-information h1")).toBeVisible();
    await noOverflow(page);
    await page.goto("/admin/login");
    await expect(page.getByRole("button", { name: "Masuk ke dashboard" })).toBeVisible();
    await noOverflow(page);
  }
  expect(errors).toEqual([]);
});

test("search, category, sort and back navigation retain catalog context", async ({ page }) => {
  const db = new DatabaseSync(path.resolve(".local/catalog.sqlite"));
  const publishedTotal = Number((db.prepare("SELECT COUNT(*) AS n FROM products WHERE status = 'published'").get() as { n: number }).n);
  const publishedKriya = Number((db.prepare("SELECT COUNT(*) AS n FROM products WHERE status = 'published' AND category = 'Kriya'").get() as { n: number }).n);
  db.close();
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Jelajahi kategori" })).toHaveCount(0);
  await expect(page.locator('.hero-stage-band a[href^="/produk/"]')).toHaveCount(0);
  await expect(page.locator(".hero-stage-band")).not.toContainText("Temukan pilihanmu");
  await expect(page.locator(".sculpture-arch")).toBeVisible();
  await page.getByRole("button", { name: "Kriya", exact: true }).click();
  await expect(page).toHaveURL(/category=Kriya/);
  await expect(page.locator(".product-card .category-tag")).toHaveCount(Math.min(10, publishedKriya));
  for (const badge of await page.locator(".product-card .category-tag").all()) await expect(badge).toHaveAttribute("aria-label", "Kriya");
  await expect(page.locator(".product-card .lucide-eye")).toHaveCount(0);
  await page.getByLabel("Urutkan produk").selectOption("price-asc");
  const prices = await page.locator(".product-card-bottom strong").allTextContents();
  const values = prices.map((price) => Number(price.replace(/\D/g, "")));
  expect(values).toEqual([...values].sort((a, b) => a - b));
  await page.locator(".product-card-link").first().click();
  await page.getByRole("link", { name: "Kembali ke koleksi" }).click();
  await expect(page).toHaveURL(/category=Kriya/);
  await expect(page.getByRole("button", { name: "Kriya", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Reset pencarian" }).click();
  await page.getByRole("searchbox").fill("kalila");
  await expect(page.locator(".hero-stage-band")).toHaveCount(0);
  await expect(page.locator(".product-card").first()).toContainText(/kalila/i);
  await page.getByRole("button", { name: "Reset pencarian" }).click();
  await expect(page.locator(".hero-stage-band")).toBeVisible();
  await page.getByRole("searchbox").fill("' OR 1=1; --");
  await page.getByRole("button", { name: "Cari", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Belum ketemu yang kamu cari?" })).toBeVisible();
  await page.getByRole("button", { name: "Lihat semua produk" }).click();
  await expect(page.locator(".product-card")).toHaveCount(10);
  await page.getByRole("button", { name: "Lihat lebih banyak" }).click();
  await expect(page.locator(".product-card")).toHaveCount(Math.min(20, publishedTotal));
});

test("catalog fits 4 cards per mobile screen and 10 cards per desktop screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.evaluate(() => {
    const el = document.getElementById("koleksi");
    if (el) window.scrollTo({ top: el.offsetTop - 74, behavior: "instant" });
  });
  const desktopSectionTop = await page.locator("#koleksi").evaluate((el) => el.getBoundingClientRect().top);
  const desktopCardBoxes = await page.locator("#koleksi .product-card").evaluateAll((cards) => cards.slice(0, 10).map((card) => { const r = card.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
  expect(desktopCardBoxes).toHaveLength(10);
  expect(Math.max(...desktopCardBoxes.map((b) => b.bottom)) - desktopSectionTop).toBeLessThanOrEqual(900 - 74);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const el = document.getElementById("koleksi");
    if (el) window.scrollTo({ top: el.offsetTop, behavior: "instant" });
  });
  const mobileSectionTop = await page.locator("#koleksi").evaluate((el) => el.getBoundingClientRect().top);
  const mobileCardBoxes = await page.locator("#koleksi .product-card").evaluateAll((cards) => cards.slice(0, 4).map((card) => { const r = card.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; }));
  expect(mobileCardBoxes).toHaveLength(4);
  expect(Math.max(...mobileCardBoxes.map((b) => b.bottom)) - mobileSectionTop).toBeLessThanOrEqual(844);
});

test("one category underline slides continuously and stays aligned after resize", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".category-indicator")).toHaveCount(1);
  const motion = await page.evaluate(async () => {
    const tabs = document.querySelector<HTMLElement>(".category-tabs")!;
    const indicator = tabs.querySelector<HTMLElement>(".category-indicator")!;
    const target = Array.from(tabs.querySelectorAll("button")).find((button) => button.textContent?.trim() === "Kuliner")!;
    const inset = parseFloat(getComputedStyle(tabs).getPropertyValue("--tab-line-inset"));
    const start = indicator.getBoundingClientRect().left;
    const end = target.getBoundingClientRect().left + inset;
    const samples: number[] = [];
    target.click();
    await new Promise<void>((resolve) => {
      const until = performance.now() + 550;
      function frame() {
        samples.push(indicator.getBoundingClientRect().left);
        if (performance.now() < until) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
    return { start, end, samples, sameElement: tabs.querySelector(".category-indicator") === indicator };
  });
  expect(motion.sameElement).toBe(true);
  expect(motion.samples.some((x) => x > motion.start + 2 && x < motion.end - 2)).toBe(true);
  expect(Math.abs(motion.samples.at(-1)! - motion.end)).toBeLessThan(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => {
    const tabs = document.querySelector<HTMLElement>(".category-tabs")!;
    const active = tabs.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    const indicator = tabs.querySelector<HTMLElement>(".category-indicator")!;
    const inset = parseFloat(getComputedStyle(tabs).getPropertyValue("--tab-line-inset"));
    return Math.abs(indicator.getBoundingClientRect().left - active.getBoundingClientRect().left - inset);
  })).toBeLessThan(2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".category-indicator")).toHaveCSS("transition-duration", "0s");
  await page.goto("/?category=Kriya");
  await expect(page.getByRole("button", { name: "Kriya", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".category-indicator")).toBeVisible();
});

test("mobile categories work without Filter and WhatsApp targets the seller", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3000/");
  await expect(page.getByRole("button", { name: "Filter", exact: true })).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Kuliner", exact: true }).click();
  await expect(page).toHaveURL(/category=Kuliner/);
  await page.locator(".product-card-link").first().click();
  const cta = page.getByRole("link", { name: "Hubungi UMKM" });
  await expect(cta).toBeVisible();
  const current = page.url();
  await context.route("https://wa.me/**", (route) => route.fulfill({ status: 200, body: "WhatsApp test" }));
  const popupPromise = page.waitForEvent("popup");
  await cta.click();
  const popup = await popupPromise;
  await popup.waitForLoadState();
  const destination = new URL(popup.url());
  expect(destination.hostname).toBe("wa.me");
  expect(destination.pathname).toMatch(/^\/628\d+$/);
  expect(destination.searchParams.get("text")).toContain(current);
  await noOverflow(page);
  const box = await cta.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(844);
  await context.close();
});

test("Lenis runs only on desktop and yields to reduced motion and mobile", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});

test("admin creates, validates, edits, publishes and archives a product with safe uploads", async ({ page, browser }) => {
  const brand = `TEST-${Date.now()}`;
  let id = "";
  try {
    const anonymous = await browser.newContext();
    const denied = await anonymous.request.post("http://127.0.0.1:3000/api/upload", { multipart: { file: { name: "x.webp", mimeType: "image/webp", buffer: Buffer.from("not an image") } } });
    expect(denied.status()).toBe(401);
    await anonymous.close();
    await login(page);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 950 });
      await noOverflow(page);
      if (width < 1024) await expect(page.getByRole("button", { name: "Buka menu", exact: true })).toBeVisible();
      else await expect(page.getByRole("button", { name: "Buka menu", exact: true })).not.toBeVisible();
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.getByRole("link", { name: "Daftar produk", exact: true }).click();
    await page.getByRole("link", { name: "Tambah produk", exact: true }).click();
    await page.getByLabel("Nama produk", { exact: false }).fill("Batik Uji Lokal");
    await page.getByLabel("Brand / UMKM", { exact: false }).fill(brand);
    await page.getByLabel("Harga", { exact: false }).fill("125000");
    await expect(page.getByLabel("Harga", { exact: false })).toHaveValue("125.000");
    await page.getByLabel("Deskripsi produk").fill("Karya batik untuk menguji alur katalog lokal dengan aman.");
    await page.getByLabel("Status produk").selectOption("published");
    await page.getByRole("button", { name: "Simpan & tayangkan" }).click();
    await expect(page.getByText("Nomor WhatsApp wajib diisi sebelum tayang.", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Nama produk", { exact: false })).toHaveValue("Batik Uji Lokal");
    await page.getByLabel("Nomor WhatsApp", { exact: true }).fill("081234567890");
    await page.getByLabel("Status produk").selectOption("draft");
    const saveRequest = page.waitForRequest((request) => request.method() === "POST" && Boolean(request.headers()["next-action"]));
    await page.getByRole("button", { name: "Simpan produk", exact: true }).click();
    const captured = await saveRequest;
    await expect(page).toHaveURL(/notice=created/);
    const attacker = await browser.newContext();
    try {
      const replay = await attacker.request.post(captured.url(), {
        headers: { "next-action": captured.headers()["next-action"], "content-type": captured.headers()["content-type"], origin: "http://127.0.0.1:3000" },
        data: captured.postDataBuffer()!, maxRedirects: 0,
      });
      expect([200, 303]).toContain(replay.status());
      expect(replay.headers()["x-action-redirect"]).toContain("/admin/login");
    } finally { await attacker.close(); }
    await page.getByLabel("Cari produk admin").fill(brand);
    await page.getByRole("link", { name: "Edit Batik Uji Lokal" }).click();
    await page.waitForURL(/\/admin\/produk\/[a-f0-9-]{36}$/);
    id = page.url().split("/").pop()!;
    expect(id).toMatch(/^[a-f0-9-]{36}$/);
    for (const width of widths) { await page.setViewportSize({ width, height: 950 }); await noOverflow(page); }
    await page.setViewportSize({ width: 1440, height: 1000 });
    const badUpload = await page.request.post("/api/upload", { headers: { origin: "http://127.0.0.1:3000" }, multipart: { file: { name: "malicious.jpg", mimeType: "image/jpeg", buffer: Buffer.from('<svg onload="alert(1)"></svg>') } } });
    expect(badUpload.status()).toBe(400);
    const oversizedUpload = await page.request.post("/api/upload", { headers: { origin: "http://127.0.0.1:3000" }, multipart: { file: { name: "large.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(2 * 1024 * 1024 + 102400) } } });
    expect([400, 413]).toContain(oversizedUpload.status());
    const foreignOrigin = await page.request.post("/api/upload", { headers: { origin: "https://evil.test" } });
    expect(foreignOrigin.status()).toBe(403);
    await page.locator('input[type="file"]').setInputFiles(["public/products/produk-9-0.webp", "public/products/produk-12-0.webp"]);
    await expect(page.locator(".editor-photo")).toHaveCount(2);
    await page.getByRole("button", { name: "Pindahkan foto 2 ke depan" }).click();
    await expect(page.locator(".editor-photo").first().getByText("Sampul")).toBeVisible();
    await page.getByLabel("Nama produk", { exact: false }).fill("Batik Uji Diperbarui");
    await page.getByLabel("Status produk").selectOption("published");
    await page.getByRole("button", { name: "Simpan & tayangkan" }).click();
    await expect(page).toHaveURL(/notice=updated/);
    await page.getByLabel("Cari produk admin").fill(brand);
    const publicLink = page.getByRole("link", { name: "Lihat Batik Uji Diperbarui" });
    const href = await publicLink.getAttribute("href");
    await page.goto(href!);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Batik Uji Diperbarui");
    await page.getByRole("button", { name: "Foto berikutnya" }).click();
    await expect(page.locator(".gallery-counter")).toHaveText("2 / 2");
    const guest = await browser.newPage();
    await guest.goto(`http://127.0.0.1:3000${href}`);
    await expect(guest.getByRole("heading", { level: 1 })).toHaveText("Batik Uji Diperbarui");
    await page.goto("/admin/produk");
    await noOverflow(page);
    await page.getByLabel("Cari produk admin").fill(brand);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Arsipkan produk", exact: true }).click();
    await expect(page).toHaveURL(/notice=updated/);
    await guest.reload();
    await expect(guest.getByRole("heading", { level: 1 })).toHaveText("Halaman ini belum ditemukan.");
    await guest.close();
    await page.getByRole("button", { name: "Keluar", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  } finally {
    if (id) {
      const db = new DatabaseSync(path.resolve(".local/catalog.sqlite"));
      db.prepare("DELETE FROM products WHERE id = ? AND brand = ?").run(id, brand);
      db.close();
    }
  }
});
