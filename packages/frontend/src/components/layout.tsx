"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function useTitle(title: string, subtitle?: string) {
  const [titleState, setTitleState] = useState(title);

  useEffect(() => {
    document.title = subtitle
      ? `${subtitle} | ${titleState}`
      : titleState;
  }, [titleState, subtitle]);

  return titleState;
}

export function useScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop =
        window.pageYOffset || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight -
        window.innerHeight;
      const scrollPct = Math.max(0, Math.min(100, (scrollTop / docHeight) * 100));
      setProgress(scrollPct);
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, []);

  return progress;
}

export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mql.matches);
    const listener = () => setReduced(mql.matches);
    window.addEventListener("change", listener);
    return () => window.removeEventListener("change", listener);
  }, []);

  return reduced;
}

export function cn(...classes: string[]) {
  return classes.filter(Boolean).join(" ");
}
