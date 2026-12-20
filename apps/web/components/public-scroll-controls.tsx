"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import "./public-scroll-controls.css";

/** Public presentation only: no catalogue, account or analytics state. */
export default function PublicScrollControls() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>(".public-header");
    const notice = document.querySelector<HTMLElement>(".client-demo-notice");
    const navigation = document.querySelector<HTMLElement>(".mobile-nav");
    const update = () => {
      setVisible(window.scrollY > 320);
      root.style.setProperty("--eg-public-header-height", `${header?.getBoundingClientRect().height ?? 0}px`);
      const clearance = Math.max(0, ...[notice, navigation].map(element => {
        if (!element || getComputedStyle(element).position !== "fixed") return 0;
        const rect = element.getBoundingClientRect();
        return rect.height > 0 && rect.top < innerHeight ? innerHeight - rect.top : 0;
      }));
      root.style.setProperty("--eg-public-bottom-clearance", `${clearance}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    for (const element of [header, notice, navigation]) if (element) observer.observe(element);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.style.removeProperty("--eg-public-header-height");
      root.style.removeProperty("--eg-public-bottom-clearance");
    };
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      className="public-back-to-top"
      aria-label="Back to top"
      title="Back to top"
      onClick={() => {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.querySelector<HTMLElement>(".public-header a[href]")?.focus({ preventScroll: true });
        window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
      }}
    >
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  );
}
