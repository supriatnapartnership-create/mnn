import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ProductSubmissionForm } from "@/components/product-submission-form";

export const metadata: Metadata = { title: "Daftarkan Produk UMKM", description: "Ajukan produk UMKM Anda ke PT Mitra Niaga Nusantara. Lengkapi detail, foto, dan kontak usaha untuk ditinjau tim MNN." };

export default function RegisterProductPage() {
  return <><Header /><ProductSubmissionForm /><Footer /></>;
}
