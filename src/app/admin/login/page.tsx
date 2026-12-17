import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutGrid, LockKeyhole } from "lucide-react";
import { Brand } from "@/components/brand";
import { Ornament } from "@/components/ornament";
import { LoginForm } from "@/components/login-form";
import { isAdmin } from "@/lib/auth";
import { localMode } from "@/lib/config";

export const metadata = { title: "Masuk admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main id="main" className="login-page">
      <div className="login-art">
        <Brand />
        <div>
          <span className="login-eyebrow">
            <span />
            Portal Pengelola · PT Mitra Niaga Nusantara
          </span>
          <h1>
            <span className="login-line-1">Menghubungkan karya,</span>
            <span className="login-line-2">
              <em>ke pasar luas.</em>
            </span>
          </h1>
          <p>
            Ruang kendali untuk mengkurasi produk mitra UMKM, spesifikasi pengadaan, serta berita dan wawasan bisnis MNN.
          </p>
        </div>
        <Ornament className="login-ornament" />
        <div className="login-art-bottom">
          <span>PT Mitra Niaga Nusantara</span>
          <span>F&amp;B · Fashion · Kerajinan</span>
        </div>
      </div>
      <div className="login-panel">
        <Link className="back-link" href="/">
          <LayoutGrid size={16} />
          Kembali ke beranda
        </Link>
        <div className="login-box">
          <span className="login-lock">
            <LockKeyhole size={20} />
          </span>
          <h2>Selamat datang kembali.</h2>
          <p>Masuk untuk mengelola katalog dan publikasi MNN.</p>
          <LoginForm />
          {localMode && (
            <p className="local-mode-note">
              Mode lokal · akun admin tersedia di berkas <code>.env.local</code>.
            </p>
          )}
        </div>
        <small className="login-bottom">Akses khusus pengelola PT Mitra Niaga Nusantara.</small>
      </div>
    </main>
  );
}
