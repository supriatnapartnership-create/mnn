"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardCheck, Compass, LayoutDashboard, LayoutGrid, LogOut, Menu, Newspaper, Package, X } from "lucide-react";
import { Brand } from "./brand";
import { logoutAction } from "@/app/admin/actions";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  return (
    <div className="admin-app">
      {open && <button className="sidebar-backdrop" onClick={() => setOpen(false)} aria-label="Tutup menu" />}
      <aside className={`admin-sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand">
          <Brand compact />
          <button className="icon-button sidebar-close" aria-label="Tutup menu" onClick={() => setOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <nav aria-label="Navigasi admin">
          <span className="sidebar-label">Menu utama</span>
          <Link href="/admin" className={pathname === "/admin" ? "active" : ""} onClick={() => setOpen(false)}>
            <LayoutDashboard size={18} />
            Overview
          </Link>
          <Link href="/admin/review-produk" className={pathname.startsWith("/admin/review-produk") ? "active" : ""} onClick={() => setOpen(false)}>
            <ClipboardCheck size={18} />
            Review Produk
          </Link>
          <Link href="/admin/produk" className={pathname.startsWith("/admin/produk") ? "active" : ""} onClick={() => setOpen(false)}>
            <Package size={18} />
            Daftar Produk
          </Link>
          <Link href="/admin/news" className={pathname.startsWith("/admin/news") ? "active" : ""} onClick={() => setOpen(false)}>
            <Newspaper size={18} />
            Berita &amp; Wawasan
          </Link>
        </nav>
        <div className="sidebar-note">
          <Compass size={22} />
          <p>
            Connecting Indonesia,
            <br />
            <em>to greater markets.</em>
          </p>
        </div>
        <div className="sidebar-bottom">
          <Link href="/products" target="_blank">
            Lihat katalog <LayoutGrid size={16} />
          </Link>
          <form action={logoutAction}>
            <button type="submit">
              <LogOut size={16} />
              Keluar
            </button>
          </form>
        </div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <button
            className="icon-button sidebar-toggle"
            aria-label="Buka menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Menu size={23} />
          </button>
        </header>
        <main id="main" className="admin-content">
          {children}
        </main>
      </div>
    </div>
  );
}
