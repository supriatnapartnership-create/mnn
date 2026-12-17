import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import seedProducts from "@/data/products.json";
import seedNews from "@/data/news.json";
import { localMode } from "./config";
import type { Product } from "./product";
import type { NewsArticle } from "./news";
import { submissionDraft, type ProductSubmission } from "./submission";

let database: DatabaseSync;

export function db() {
  if (!localMode) throw new Error("Penyimpanan lokal hanya tersedia di development.");
  if (database) return database;
  mkdirSync(path.join(process.cwd(), ".local"), { recursive: true });
  database = new DatabaseSync(path.join(process.cwd(), ".local/mnn-catalog.sqlite"));
  database.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      brand TEXT NOT NULL,
      category TEXT NOT NULL,
      buyer_needs TEXT NOT NULL DEFAULT '[]',
      price INTEGER NOT NULL DEFAULT 0,
      show_price INTEGER NOT NULL DEFAULT 1,
      show_producer INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      description_en TEXT NOT NULL DEFAULT '',
      packaging TEXT NOT NULL DEFAULT '',
      dimensions TEXT NOT NULL DEFAULT '',
      moq TEXT NOT NULL DEFAULT '',
      whatsapp TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      images TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS news (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      title_en TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      excerpt TEXT NOT NULL DEFAULT '',
      excerpt_en TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '',
      content_en TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      published_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS product_submissions (
      id TEXT PRIMARY KEY, contact_name TEXT NOT NULL, contact_email TEXT NOT NULL, contact_phone TEXT NOT NULL,
      product_data TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),
      review_note TEXT NOT NULL DEFAULT '', product_id TEXT UNIQUE, created_at TEXT NOT NULL, reviewed_at TEXT
    );
    CREATE TABLE IF NOT EXISTS submission_limits (key TEXT PRIMARY KEY, window INTEGER NOT NULL, hits INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS initialization (done INTEGER PRIMARY KEY);`);
  if (!database.prepare("SELECT done FROM initialization").get()) {
    database.exec("BEGIN");
    try {
      for (const item of seedProducts) writeLocal(item as Product);
      for (const article of seedNews) writeLocalNews(article as NewsArticle);
      database.prepare("INSERT INTO initialization VALUES (1)").run();
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }
  return database;
}

export function writeLocal(product: Product) {
  db()
    .prepare(
      `INSERT INTO products (
        id, slug, title, title_en, brand, category, buyer_needs, price, show_price, show_producer,
        description, description_en, packaging, dimensions, moq, whatsapp, location, images, status, created_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET
        title=excluded.title,
        title_en=excluded.title_en,
        brand=excluded.brand,
        category=excluded.category,
        buyer_needs=excluded.buyer_needs,
        price=excluded.price,
        show_price=excluded.show_price,
        show_producer=excluded.show_producer,
        description=excluded.description,
        description_en=excluded.description_en,
        packaging=excluded.packaging,
        dimensions=excluded.dimensions,
        moq=excluded.moq,
        whatsapp=excluded.whatsapp,
        location=excluded.location,
        images=excluded.images,
        status=excluded.status`,
    )
    .run(
      product.id,
      product.slug,
      product.title,
      product.title_en || "",
      product.brand,
      product.category,
      JSON.stringify(product.buyer_needs || []),
      product.price || 0,
      product.show_price ? 1 : 0,
      product.show_producer ? 1 : 0,
      product.description,
      product.description_en || "",
      product.packaging || "",
      product.dimensions || "",
      product.moq || "",
      product.whatsapp || "",
      product.location || "",
      JSON.stringify(product.images || []),
      product.status,
      product.created_at,
    );
}

export function readLocal(includeDrafts = false): Product[] {
  const rows = includeDrafts
    ? db().prepare("SELECT * FROM products ORDER BY created_at DESC").all()
    : db().prepare("SELECT * FROM products WHERE status = ? ORDER BY created_at DESC").all("published");
  return rows.map((row) => ({
    ...(row as Record<string, unknown>),
    buyer_needs: JSON.parse(String(row.buyer_needs || "[]")),
    images: JSON.parse(String(row.images || "[]")),
    show_price: Boolean(row.show_price),
    show_producer: Boolean(row.show_producer),
  })) as Product[];
}

export function writeLocalNews(article: NewsArticle) {
  db()
    .prepare(
      `INSERT INTO news (
        id, slug, title, title_en, category, excerpt, excerpt_en, content, content_en, cover_image, status, published_at, created_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET
        title=excluded.title,
        title_en=excluded.title_en,
        category=excluded.category,
        excerpt=excluded.excerpt,
        excerpt_en=excluded.excerpt_en,
        content=excluded.content,
        content_en=excluded.content_en,
        cover_image=excluded.cover_image,
        status=excluded.status,
        published_at=excluded.published_at`,
    )
    .run(
      article.id,
      article.slug,
      article.title,
      article.title_en || "",
      article.category,
      article.excerpt || "",
      article.excerpt_en || "",
      article.content || "",
      article.content_en || "",
      article.cover_image || "",
      article.status,
      article.published_at,
      article.created_at,
    );
}

export function readLocalNews(includeDrafts = false): NewsArticle[] {
  const rows = includeDrafts
    ? db().prepare("SELECT * FROM news ORDER BY published_at DESC, created_at DESC").all()
    : db().prepare("SELECT * FROM news WHERE status = ? ORDER BY published_at DESC, created_at DESC").all("published");
  return rows.map((row) => ({ ...(row as Record<string, unknown>) })) as NewsArticle[];
}

export function writeLocalSubmission(submission: ProductSubmission) {
  db().prepare(`INSERT INTO product_submissions (id,contact_name,contact_email,contact_phone,product_data,status,review_note,product_id,created_at,reviewed_at)
    VALUES (?,?,?,?,?,'pending','',NULL,?,NULL)`).run(submission.id, submission.contact_name, submission.contact_email, submission.contact_phone, JSON.stringify(submission.product_data), submission.created_at);
}

export function readLocalSubmissions(): ProductSubmission[] {
  return db().prepare("SELECT * FROM product_submissions ORDER BY created_at DESC").all().map((row) => ({ ...row, product_data: JSON.parse(String(row.product_data)) })) as ProductSubmission[];
}

export function consumeLocalSubmissionLimit(key: string, maximum: number, now = Date.now()) {
  const window = Math.floor(now / 3600000);
  db().prepare("DELETE FROM submission_limits WHERE window < ?").run(window - 1);
  const row = db().prepare(`INSERT INTO submission_limits(key,window,hits) VALUES (?,?,1)
    ON CONFLICT(key) DO UPDATE SET window=excluded.window, hits=CASE WHEN submission_limits.window=excluded.window THEN submission_limits.hits+1 ELSE 1 END RETURNING hits`).get(key, window);
  return Number(row?.hits) <= maximum;
}

export function reviewLocalSubmission(id: string, decision: "approved" | "rejected", note: string, images: string[]) {
  const connection = db();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const submission = readLocalSubmissions().find((item) => item.id === id);
    if (!submission) throw new Error("Pengajuan tidak ditemukan.");
    if (submission.status === "approved" && decision === "approved") { connection.exec("COMMIT"); return submission.product_id; }
    if (submission.status !== "pending") throw new Error("Pengajuan ini sudah direview.");
    if (decision === "rejected" && note.trim().length < 10) throw new Error("Tuliskan alasan penolakan minimal 10 karakter.");
    if (decision === "approved" && !images.length) throw new Error("Foto produk belum tersedia.");
    const product = decision === "approved" ? submissionDraft(submission, images) : null;
    if (product) writeLocal(product);
    connection.prepare("UPDATE product_submissions SET status=?,review_note=?,product_id=?,reviewed_at=? WHERE id=? AND status='pending'").run(decision, note, product?.id || null, new Date().toISOString(), id);
    connection.exec("COMMIT");
    return product?.id || null;
  } catch (error) { connection.exec("ROLLBACK"); throw error; }
}
