// End-to-end verification against the local demo only. Fixtures and the test session are removed.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, unlinkSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";

const origin = "http://127.0.0.1:3000";
const env = Object.fromEntries(readFileSync(".env.local", "utf8").split(/\r?\n/).filter((line) => /^[A-Z_]+=/.test(line)).map((line) => { const i = line.indexOf("="); return [line.slice(0,i), line.slice(i+1).trim().replace(/^(["'])(.*)\1$/, "$2")]; }));
assert.equal(env.LOCAL_DEMO, "true", "Only run this verifier in the local demo.");
const db = new DatabaseSync(".local/mnn-catalog.sqlite");
const fixture = db.prepare("SELECT * FROM product_submissions WHERE contact_name=? AND json_extract(product_data,'$.title')=? AND status='pending' ORDER BY created_at DESC LIMIT 1").get("Pengujian Internal MNN", "[UJI] Produk Review MNN");
assert.ok(fixture, "Submit the internal test product in the registration UI first.");
const fixtures = [fixture];
let cookie = "";
const decode = (text) => text.replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
function actionForm(html, marker) {
  const body = [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)].map((match) => match[0]).find((form) => form.includes(`name="${marker}"`));
  assert.ok(body, `Action form with ${marker} must exist.`);
  const form = new FormData();
  for (const [input] of body.matchAll(/<input\b[^>]*>/g)) {
    const name = /\bname="([^"]*)"/.exec(input)?.[1];
    if (name && (/type="hidden"/.test(input) || name.startsWith("$ACTION"))) form.append(decode(name), decode(/\bvalue="([^"]*)"/.exec(input)?.[1] || ""));
  }
  return form;
}
const get = (url, admin = false) => fetch(origin + url, { headers: admin ? { cookie } : {}, redirect: "manual" });
const postAction = (url, form) => fetch(origin + url, { method: "POST", headers: { origin, cookie }, body: form, redirect: "manual" });
try {
  const input = JSON.parse(fixture.product_data);
  assert.equal((await get(input.images[0])).status, 401, "Pending photos must be private.");
  assert.equal((await get(`/products?${new URLSearchParams({q:input.title})}`)).status, 200);
  assert.equal(db.prepare("SELECT id FROM products WHERE id=?").get(fixture.id), undefined);
  const login = actionForm(await (await get("/admin/login")).text(), "email");
  login.set("email",env.LOCAL_ADMIN_EMAIL); login.set("password",env.LOCAL_ADMIN_PASSWORD);
  const signedIn = await postAction("/admin/login",login);
  assert.equal(signedIn.status,303,"Local admin sign-in must succeed.");
  cookie = signedIn.headers.getSetCookie().map((value) => value.split(";")[0]).find((value) => value.startsWith("mnn_local_session="));
  assert.ok(cookie, "The admin session cookie must be issued.");
  const overview = await (await get("/admin",true)).text();
  assert.ok(overview.includes("Review Produk") && !overview.includes("Sebaran per kategori") && !overview.includes("Publikasi Berita &amp; Wawasan"));
  const detailPath = `/admin/review-produk/${fixture.id}`;
  const reviewHtml = await (await get(detailPath,true)).text();
  assert.ok(reviewHtml.includes(input.title) && reviewHtml.includes("Keputusan review"));
  assert.equal((await get(input.images[0],true)).status,200);
  const approval = actionForm(reviewHtml,"review_note");
  approval.set("decision","approved"); approval.set("review_note","Pengujian internal alur persetujuan.");
  const approved = await postAction(detailPath,approval);
  assert.equal(approved.status,303);
  assert.ok(approved.headers.get("location").startsWith("/admin/produk?notice=approved"));
  const draft = db.prepare("SELECT * FROM products WHERE id=?").get(fixture.id);
  assert.equal(draft.status,"draft");
  assert.equal((await get(`/products/${draft.slug}`)).status,404,"An approved draft must not be public.");
  const editPath = `/admin/produk/${fixture.id}`;
  const editorHtml = await (await get(editPath,true)).text();
  const edit = actionForm(editorHtml,"images");
  for (const [key,value] of Object.entries(draft)) edit.set(key,typeof value === "number" && ["show_price","show_producer"].includes(key) ? String(Boolean(value)) : String(value ?? ""));
  edit.set("status","published"); edit.set("title","[UJI] Produk Review MNN Disunting");
  const published = await postAction(editPath,edit);
  assert.equal(published.status,303);
  assert.equal(db.prepare("SELECT status FROM products WHERE id=?").get(fixture.id).status,"published");
  assert.equal((await get(`/products/${draft.slug}`)).status,200);
  const form = new FormData();
  for (const [key,value] of Object.entries(input)) {
    if (["images","buyer_needs","id","created_at","slug"].includes(key)) continue;
    form.set(key,String(value));
  }
  form.set("title","[UJI] Produk Ditolak MNN"); form.set("contact_name","Pengujian Internal MNN"); form.set("contact_phone","081110000000"); form.set("contact_email","workflow@example.test"); form.set("consent","true"); form.append("photos",new Blob([readFileSync("public/products/produk-8-0.webp")],{type:"image/webp"}),"test.webp");
  const sent = await fetch(origin + "/api/product-submissions",{method:"POST",headers:{origin,"x-forwarded-for":"127.0.0.2"},body:form});
  assert.equal(sent.status,201);
  const submitted = await sent.json();
  const second = db.prepare("SELECT * FROM product_submissions WHERE id=?").get(submitted.id);
  assert.ok(second); fixtures.push(second);
  const rejectPath = `/admin/review-produk/${second.id}`;
  const reject = actionForm(await (await get(rejectPath,true)).text(),"review_note");
  reject.set("decision","rejected"); reject.set("review_note","Pengujian internal: foto belum sesuai kriteria kurasi.");
  assert.equal((await postAction(rejectPath,reject)).status,303);
  assert.equal(db.prepare("SELECT status FROM product_submissions WHERE id=?").get(second.id).status,"rejected");
  assert.equal(db.prepare("SELECT id FROM products WHERE id=?").get(second.id),undefined);
  console.log("PASS: public submission → private admin review → approval → editable draft → explicit publication; rejection creates no product; private photos and dashboard removal verified.");
} finally {
  for (const item of fixtures) {
    assert.equal(item.contact_name,"Pengujian Internal MNN");
    const data = JSON.parse(item.product_data);
    for (const url of data.images) {
      const name = url.split("/").at(-1);
      assert.match(name,/^[a-f0-9-]{36}\.webp$/);
      for (const base of [path.join(process.cwd(),".local/submissions",item.id),path.join(process.cwd(),".local/uploads")]) {
        const target = path.resolve(base,name);
        assert.ok(target.startsWith(path.resolve(process.cwd(),".local") + path.sep));
        try { unlinkSync(target); } catch (error) { if(error.code !== "ENOENT") throw error; }
      }
    }
    db.prepare("DELETE FROM product_submissions WHERE id=? AND contact_name=?").run(item.id,"Pengujian Internal MNN");
    db.prepare("DELETE FROM products WHERE id=? AND title LIKE '[UJI]%'").run(item.id);
  }
  if (cookie) db.prepare("DELETE FROM sessions WHERE token=?").run(createHash("sha256").update(cookie.split("=")[1]).digest("hex"));
  for (const identity of [`phone:${fixture.contact_phone}`,"ip:127.0.0.2"]) db.prepare("DELETE FROM submission_limits WHERE key=?").run(createHash("sha256").update(identity).digest("hex"));
  db.close();
}
