import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { localMode, supabaseConfigured } from "./config";
import { supabase } from "./supabase";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const sessionCookie = "mnn_local_session";

export async function isAdmin() {
  if (localMode) {
    const token = (await cookies()).get(sessionCookie)?.value;
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
    const { db } = await import("./local");
    return Boolean(db().prepare("SELECT token FROM sessions WHERE token = ? AND expires > ?").get(hash(token), Date.now()));
  }
  if (!supabaseConfigured) return false;
  const client = await supabase();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return false;
  const { data, error } = await client.from("mnn_admins").select("user_id").eq("user_id", user.id).maybeSingle();
  return !error && Boolean(data);
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function localLogin(email: string, password: string) {
  if (!localMode || !process.env.LOCAL_ADMIN_PASSWORD) return false;
  const samePassword = timingSafeEqual(Buffer.from(hash(password)), Buffer.from(hash(process.env.LOCAL_ADMIN_PASSWORD)));
  if (email !== process.env.LOCAL_ADMIN_EMAIL || !samePassword) return false;
  const { db } = await import("./local");
  const token = randomBytes(32).toString("hex");
  db().prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
  db().prepare("INSERT INTO sessions VALUES (?, ?)").run(hash(token), Date.now() + 28800000);
  (await cookies()).set(sessionCookie, token, { httpOnly: true, sameSite: "strict", secure: false, path: "/", maxAge: 28800 });
  return true;
}

export async function endSession() {
  if (localMode) {
    const jar = await cookies();
    const token = jar.get(sessionCookie)?.value;
    if (token) {
      const { db } = await import("./local");
      db().prepare("DELETE FROM sessions WHERE token = ?").run(hash(token));
    }
    jar.delete(sessionCookie);
  } else if (supabaseConfigured) await (await supabase()).auth.signOut({ scope: "local" });
}
