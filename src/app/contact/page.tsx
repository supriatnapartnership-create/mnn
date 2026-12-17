import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ContactView } from "@/components/contact-view";

export const metadata: Metadata = {
  title: "Hubungi Kami / Contact Us",
  description: "Kontak bisnis, permintaan penawaran harga (Request Quotation), dan inquiry kemitraan PT Mitra Niaga Nusantara.",
};

export default function ContactPage() {
  return (
    <>
      <Header />
      <ContactView />
      <Footer />
    </>
  );
}
