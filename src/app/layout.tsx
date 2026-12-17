import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SmoothScroll } from "@/components/smooth-scroll";
import { LanguageProvider } from "@/components/language-provider";
import type { Lang } from "@/lib/i18n";
import "lenis/dist/lenis.css";
import "./globals.css";

export const dynamic = "force-dynamic";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PT Mitra Niaga Nusantara | Connecting Indonesian Products to Greater Markets",
    template: "%s | PT Mitra Niaga Nusantara",
  },
  description:
    "PT Mitra Niaga Nusantara (MNN) adalah perusahaan perdagangan dan agregasi produk yang menghubungkan produk UMKM Indonesia berkualitas dengan peluang pasar yang lebih luas.",
  icons: { icon: "/brand/logo.webp" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const savedLang = cookieStore.get("mnn_lang")?.value;
  const initialLang: Lang = savedLang === "en" ? "en" : "id";

  return (
    <html lang={initialLang} className={`${jakarta.variable} ${bricolage.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Lewati ke konten / Skip to content
        </a>
        <SmoothScroll />
        <LanguageProvider initialLang={initialLang}>
          {children}
        </LanguageProvider>
        {Boolean(process.env.VERCEL) && <Analytics />}
      </body>
    </html>
  );
}
