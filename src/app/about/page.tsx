import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { AboutView } from "@/components/about-view";

export const metadata: Metadata = {
  title: "Tentang Kami / About Us",
  description:
    "Profil, visi, misi, model bisnis perdagangan dan agregasi produk, serta nilai perusahaan PT Mitra Niaga Nusantara (MNN).",
};

export default function AboutPage() {
  return (
    <>
      <Header />
      <AboutView />
      <Footer />
    </>
  );
}
