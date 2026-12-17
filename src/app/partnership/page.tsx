import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { PartnershipView } from "@/components/partnership-view";

export const metadata: Metadata = {
  title: "Kemitraan / Partnership",
  description:
    "Informasi peluang menjadi mitra pemasok UMKM, mitra distribusi, korporasi, dan jaringan bisnis PT Mitra Niaga Nusantara.",
};

export default function PartnershipPage() {
  return (
    <>
      <Header />
      <PartnershipView />
      <Footer />
    </>
  );
}
