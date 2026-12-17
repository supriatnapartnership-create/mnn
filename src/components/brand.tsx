import Link from "next/link";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link className={`brand ${compact ? "brand-compact" : ""}`} href="/" aria-label="PT Mitra Niaga Nusantara, beranda">
      <img src="/brand/logo.webp" alt="Logo PT Mitra Niaga Nusantara" width="46" height="46" />
      <span>
        <strong>
          Mitra Niaga<span className="brand-dot">.</span>
        </strong>
        <small>Nusantara</small>
      </span>
    </Link>
  );
}
