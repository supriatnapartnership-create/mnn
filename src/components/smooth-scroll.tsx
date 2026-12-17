"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";

export function SmoothScroll() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const media = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    let instance: Lenis | undefined;
    let generation = 0;
    const update = async () => {
      const current = ++generation;
      instance?.destroy();
      instance = undefined;
      if (!media.matches) return;
      const { default: Lenis } = await import("lenis");
      if (current === generation && media.matches) instance = new Lenis({ autoRaf: true, duration: 0.85, smoothWheel: true, syncTouch: false, anchors: true });
    };
    void update();
    media.addEventListener("change", update);
    return () => { generation++; media.removeEventListener("change", update); instance?.destroy(); };
  }, [pathname]);
  return null;
}
