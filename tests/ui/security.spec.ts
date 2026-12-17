import { test, expect } from "@playwright/test";

test("untrusted parameters, forged sessions and injected scripts cannot gain access", async ({ page, context }) => {
  const violations: string[] = [];
  await page.exposeFunction("recordSecurityViolation", (directive: string) => violations.push(directive));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { recordSecurityViolation: (value: string) => void }).recordSecurityViolation(event.effectiveDirective);
    });
  });
  const response = await page.goto(`/?q=${encodeURIComponent("' OR 1=1; DROP TABLE products; --")}`);
  expect(response?.status()).toBe(200);
  const policy = response!.headers()["content-security-policy"];
  expect(policy).toContain("'nonce-");
  expect(policy).toContain("frame-ancestors 'none'");
  expect(response!.headers()["cache-control"]).toContain("no-store");
  await expect(page.locator(".product-card")).toHaveCount(0);
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.setAttribute("onclick", "window.injectedScriptRan = true");
    document.body.append(button);
    button.click();
    button.remove();
  });
  await expect.poll(() => violations.includes("script-src-attr")).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { injectedScriptRan?: boolean }).injectedScriptRan)).toBeUndefined();
  const another = await context.request.get("/");
  expect(another.headers()["content-security-policy"]).not.toBe(policy);
  await page.goto("/");
  await expect(page.locator(".product-card").first()).toBeVisible();
  await context.addCookies([{ name: "dekra_local_session", value: "a".repeat(64), url: "http://127.0.0.1:3000" }]);
  await page.goto("/admin/produk");
  await expect(page).toHaveURL(/\/admin\/login/);
  const upload = await context.request.post("/api/upload", { headers: { origin: "http://127.0.0.1:3000" }, multipart: { file: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not an image") } } });
  expect(upload.status()).toBe(401);
  expect((await context.request.get("/.env.local")).status()).toBe(404);
  expect((await context.request.get("/.local/catalog.sqlite")).status()).toBe(404);
  expect((await context.request.get("/api/media/..%2F..%2F.env.local")).status()).toBe(404);
});
