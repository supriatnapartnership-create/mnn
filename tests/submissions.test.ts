import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import seed from "../src/data/products.json";
import { productSchema, safeImagePath, type Product } from "../src/lib/product";
import { submissionSchema, submissionImageName, type ProductSubmission } from "../src/lib/submission";

function fixture(): ProductSubmission {
  const id = randomUUID();
  return { id, contact_name: "Produsen Pengujian", contact_email: "uji@example.test", contact_phone: "6281234567890", product_data: { ...seed[0], status: "draft", description: "Produk pengujian untuk memastikan alur review berfungsi.", images: [`/api/submission-media/${id}/${randomUUID()}.webp`] } as Product, status: "pending", review_note: "", product_id: null, created_at: new Date().toISOString(), reviewed_at: null };
}

test("public submissions require consent, a valid contact, photos and a draft status", () => {
  const value = fixture();
  const data = { ...value.product_data, contact_name: value.contact_name, contact_email: value.contact_email, contact_phone: value.contact_phone, consent: true };
  assert.equal(submissionSchema.safeParse(data).success, true);
  for (const bad of [{ consent: false }, { status: "published" }, { status: "approved" }, { images: [] }, { images: Array(5).fill("/products/produk-8-0.webp") }, { contact_phone: "javascript:08123456789" }, { description: "short" }]) {
    assert.equal(submissionSchema.safeParse({ ...data, ...bad }).success, false, JSON.stringify(bad));
  }
});

test("private photo references cannot become public product image references", () => {
  const value = fixture();
  const reference = value.product_data.images[0];
  assert.ok(submissionImageName(reference, value.id));
  assert.equal(safeImagePath(reference), false);
  for (const url of [reference.replace(value.id, randomUUID()), reference + "?x=1", reference + "#x", "/api/submission-media/../../.env.local", "https://evil.test" + reference]) assert.equal(submissionImageName(url, value.id), null);
});

test("pending, rejected and approved submissions stay private until an admin publishes the approved draft", async () => {
  const directory = mkdtempSync(path.join(tmpdir(), "mnn-submission-test-"));
  const originalCwd = process.cwd();
  const previous = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: "development", LOCAL_DEMO: "true" });
    delete process.env.VERCEL;
    process.chdir(directory);
    const { db, readLocal, readLocalSubmissions, writeLocalSubmission, reviewLocalSubmission, writeLocal, consumeLocalSubmissionLimit } = await import("../src/lib/local");
    const pending = fixture();
    pending.contact_name = "'); DROP TABLE products; --";
    const publicCount = readLocal().length;
    writeLocalSubmission(pending);
    assert.equal(readLocal().length, publicCount);
    assert.equal(readLocal(true).some((item) => item.id === pending.id), false);
    assert.equal(readLocalSubmissions().find((item) => item.id === pending.id)?.contact_name, pending.contact_name);
    assert.throws(() => reviewLocalSubmission(pending.id, "approved", "", []));
    assert.equal(readLocalSubmissions().find((item) => item.id === pending.id)?.status, "pending");
    const publicImage = `/api/media/${randomUUID()}.webp`;
    assert.equal(reviewLocalSubmission(pending.id, "approved", "Data lengkap.", [publicImage]), pending.id);
    assert.equal(readLocal().length, publicCount);
    const draft = readLocal(true).find((item) => item.id === pending.id)!;
    assert.equal(draft.status, "draft");
    assert.equal(safeImagePath(draft.images[0]), true);
    writeLocal({ ...draft, title: "Nama disunting admin" });
    reviewLocalSubmission(pending.id, "approved", "", [publicImage]);
    assert.equal(readLocal(true).filter((item) => item.id === pending.id).length, 1);
    assert.equal(readLocal(true).find((item) => item.id === pending.id)?.title, "Nama disunting admin");
    const published = { ...draft, status: "published" } as Product;
    assert.equal(productSchema.safeParse(published).success, true);
    writeLocal(published);
    assert.equal(readLocal().some((item) => item.id === pending.id), true);
    const rejected = fixture();
    writeLocalSubmission(rejected);
    assert.throws(() => reviewLocalSubmission(rejected.id, "rejected", "pendek", []));
    reviewLocalSubmission(rejected.id, "rejected", "Foto belum memperlihatkan produk dengan jelas.", []);
    assert.equal(readLocalSubmissions().find((item) => item.id === rejected.id)?.status, "rejected");
    assert.throws(() => reviewLocalSubmission(rejected.id, "approved", "", [publicImage]));
    assert.equal(readLocal(true).some((item) => item.id === rejected.id), false);
    assert.equal(consumeLocalSubmissionLimit("test-identity", 2, 3600000), true);
    assert.equal(consumeLocalSubmissionLimit("test-identity", 2, 3600000), true);
    assert.equal(consumeLocalSubmissionLimit("test-identity", 2, 3600000), false);
    assert.equal(consumeLocalSubmissionLimit("test-identity", 2, 7200000), true);
    db().close();
  } finally {
    process.chdir(originalCwd); process.env = previous;
    const target = path.resolve(directory);
    assert.ok(target.startsWith(path.resolve(tmpdir()) + path.sep) && path.basename(target).startsWith("mnn-submission-test-"));
    rmSync(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
