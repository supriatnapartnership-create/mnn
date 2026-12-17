"use client";

import { createContext, useContext, useState } from "react";
import type { Lang } from "@/lib/i18n";

type LanguageContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: "id",
  setLang: () => {},
});

export function LanguageProvider({ children, initialLang = "id" }: { children: React.ReactNode; initialLang?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  function setLang(next: Lang) {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("mnn:lang", next);
      document.cookie = `mnn_lang=${next}; path=/; max-age=31536000; samesite=lax`;
    } catch {
      /* Storage unavailable */
    }
  }

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  return useContext(LanguageContext);
}
