"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "up",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: "up" | "mask" | "scale";
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.dataset.reveal = "visible";
      return;
    }

    el.dataset.reveal = "hidden";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            el.dataset.reveal = "visible";
            observer.disconnect();
          }
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px -2% 0px" },
    );

    observer.observe(el);
    const fallback = window.setTimeout(() => {
      el.dataset.reveal = "visible";
      observer.disconnect();
    }, 900);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  const variantClass = variant === "scale" ? "reveal-scale" : variant === "mask" ? "reveal-mask" : "";
  const style = delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined;

  return (
    <div ref={ref} style={style} className={`reveal ${variantClass} ${className}`.trim()}>
      {children}
    </div>
  );
}
