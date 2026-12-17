import { test } from "node:test";
import assert from "node:assert/strict";
import seed from "../src/data/products.json";
import seedNews from "../src/data/news.json";
import {
  MNN_WHATSAPP,
  filterProducts,
  normalizePhone,
  productSchema,
  safeImagePath,
  whatsappUrl,
  type Product,
} from "../src/lib/product";
import { newsSchema } from "../src/lib/news";
import { maxUploadBody, readUploadForm } from "../src/lib/upload";

test("WhatsApp normalizes Indonesian numbers and builds centralized MNN quotation links", () => {
  for (const input of ["0851 1136 3051", "+62 851-1136-3051", "6285111363051"]) {
    assert.equal(normalizePhone(input), MNN_WHATSAPP);
  }
  for (const input of ["javascript:081234567890", "081234567890&text=hijack", "123", "", "+15551234567"]) {
    assert.equal(normalizePhone(input), "");
  }
  const linkId = whatsappUrl(
    { whatsapp: "", title: "Kemeja Batik Linen Aruna", title_en: "Aruna Linen Batik Shirt", slug: "kemeja-aruna", moq: "20 pcs" },
    "https://mitraniaganusantara.co.id",
    "id",
  );
  const parsedId = new URL(linkId);
  assert.equal(parsedId.host, "wa.me");
  assert.equal(parsedId.pathname, `/${MNN_WHATSAPP}`);
  assert.match(parsedId.searchParams.get("text")!, /Kemeja Batik Linen Aruna/);

  const linkEn = whatsappUrl(
    { whatsapp: "", title: "Kemeja Batik Linen Aruna", title_en: "Aruna Linen Batik Shirt", slug: "kemeja-aruna", moq: "20 pcs" },
    "https://mitraniaganusantara.co.id",
    "en",
  );
  const parsedEn = new URL(linkEn);
  assert.match(parsedEn.searchParams.get("text")!, /Aruna Linen Batik Shirt/);
  assert.match(parsedEn.searchParams.get("text")!, /Request a quotation/i);
});

test("MNN product schema validates F&B, Fashion, Kerajinan and optional price/producer toggles", () => {
  const product = { ...seed[0], show_price: false, price: 0, show_producer: false };
  assert.equal(productSchema.safeParse(product).success, true);

  for (const patch of [
    { images: [] },
    { images: Array(5).fill("/products/produk-12-0.webp") },
    { title: "A".repeat(81) },
    { description: "A".repeat(1501) },
    { price: -1 },
    { price: "1 OR 1=1" },
    { category: "Kriya" },
    { description: "" },
  ]) {
    assert.equal(productSchema.safeParse({ ...product, ...patch }).success, false);
  }

  assert.equal(productSchema.safeParse({ ...product, category: "F&B" }).success, true);
  assert.equal(productSchema.safeParse({ ...product, category: "Kerajinan" }).success, true);
  assert.equal(productSchema.safeParse({ ...product, status: "draft", images: [], description: "" }).success, true);
});

test("MNN news schema validates bilingual articles", () => {
  assert.equal(newsSchema.safeParse(seedNews[0]).success, true);
  assert.equal(newsSchema.safeParse({ ...seedNews[0], category: "Invalid" }).success, false);
  assert.equal(newsSchema.safeParse({ ...seedNews[0], status: "published", content: "short" }).success, false);
});

test("image references accept local/mnn-products bucket and reject external or traversal URLs", () => {
  const origin = "https://example.supabase.co";
  assert.equal(safeImagePath("/products/produk-12-0.webp"), true);
  assert.equal(safeImagePath("/api/media/12345678-1234-1234-1234-123456789abc.webp"), true);
  const bucket = "/storage/v1/object/public/mnn-products/";
  assert.equal(safeImagePath(`${origin}${bucket}image.webp`, origin), true);
  for (const path of [
    "javascript:alert(1)",
    "//evil.test/image.webp",
    "/products/../../secret.webp",
    `${origin}.evil.test${bucket}x.webp`,
    `${origin}/storage/v1/object/public/products/x.webp`,
    `${origin}${bucket}x.svg`,
    `${origin}${bucket}x.webp#fragment`,
    `https://user:password@example.supabase.co${bucket}x.webp`,
  ]) {
    assert.equal(safeImagePath(path, origin), false);
  }
});

test("upload body limits apply to chunked requests without Content-Length", async () => {
  const form = new FormData();
  form.set("file", new File(["image bytes"], "sample.webp"));
  const request = new Request("http://localhost/api/upload", { method: "POST", body: form });
  assert.equal((await readUploadForm(request)).get("file") instanceof File, true);
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.enqueue(new Uint8Array(65536));
    },
    cancel() {
      cancelled = true;
    },
  });
  const chunked = new Request("http://localhost/api/upload", { method: "POST", body: stream, duplex: "half" } as RequestInit);
  assert.equal(chunked.headers.has("content-length"), false);
  await assert.rejects(readUploadForm(chunked), RangeError);
  assert.equal(cancelled, true);
  await assert.rejects(
    readUploadForm(new Request("http://localhost/api/upload", { method: "POST", headers: { "content-length": String(maxUploadBody + 1) }, body: "x" })),
    RangeError,
  );
});

test("actual SQLite writes bind SQL payloads as literal values for products and news", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const directory = mkdtempSync(path.join(tmpdir(), "mnn-security-"));
  const cwd = process.cwd();
  const previous = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: "development" });
    process.env.LOCAL_DEMO = "true";
    delete process.env.VERCEL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    process.chdir(directory);
    const { db, writeLocal, readLocal, readLocalNews } = await import("../src/lib/local");
    const payload = "'); DROP TABLE products; --";
    const product = { ...seed[0], title: payload, brand: payload } as Product;
    const count = readLocal(true).length;
    writeLocal(product);
    assert.equal(readLocal(true).length, count);
    assert.equal(readLocal(true).find((p) => p.id === product.id)?.title, payload);
    assert.ok(readLocalNews(true).length >= 4);
    assert.equal(db().prepare("SELECT token FROM sessions WHERE token = ? AND expires > ?").get("' OR 1=1 --", 0), undefined);
    db().close();
  } finally {
    process.chdir(cwd);
    process.env = previous;
    try {
      rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    } catch {
      /* Ignore transient Windows file lock on temp dir cleanup */
    }
  }
});

test("catalog filters support MNN categories, buyer needs, and ignore hidden producer names in search", () => {
  const products = seed as Product[];
  assert.ok(filterProducts(products, { category: "F&B" }).every((p) => p.category === "F&B"));
  assert.ok(filterProducts(products, { category: "Kerajinan" }).every((p) => p.category === "Kerajinan"));
  const horeca = filterProducts(products, { need: "HORECA" });
  assert.ok(horeca.length >= 1 && horeca.every((p) => p.buyer_needs.includes("HORECA")));
  assert.equal(filterProducts(products, { q: "' OR 1=1; --" }).length, 0);
  // Hidden producer ("Dapur Priangan" has show_producer: false) must not leak via brand search
  assert.equal(filterProducts(products, { q: "Dapur Priangan" }).length, 0);
  // Visible producer ("Dama Kara" has show_producer: true) can be searched
  assert.ok(filterProducts(products, { q: "Dama Kara" }).length >= 1);
});
