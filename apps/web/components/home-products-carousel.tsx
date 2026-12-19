"use client";
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { productPageStops, productRotationAllowed, randomProductPage, shuffledProductIndexes } from "../lib/home-products-rotation";

export function HomeProductsCarousel({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const requestedPage = useRef<number | null>(null);
  const count = Children.count(children);
  const [order, setOrder] = useState<number[]>([]);
  const cards = Children.toArray(children);
  const [stops, setStops] = useState([0]);
  const [page, setPage] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReducedMotion(preference.matches);
    const visibility = () => setDocumentVisible(document.visibilityState === "visible");
    motion(); visibility();
    setOrder(shuffledProductIndexes(count));
    preference.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    const intersection = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.15), { threshold: 0.15 });
    intersection.observe(element);
    const layout = () => {
      const perPage = Number(getComputedStyle(element).getPropertyValue("--home-products-per-page")) || 1;
      const gap = parseFloat(getComputedStyle(element).columnGap) || 0;
      const step = (element.firstElementChild?.getBoundingClientRect().width || 0) + gap;
      const nextStops = productPageStops(count, perPage, step, element.scrollWidth - element.clientWidth);
      requestedPage.current = null;
      setStops(nextStops);
      setPage(nextStops.reduce((best, stop, index) => Math.abs(stop - element.scrollLeft) < Math.abs(nextStops[best] - element.scrollLeft) ? index : best, 0));
    };
    const resize = new ResizeObserver(layout);
    resize.observe(element); layout();
    return () => {
      preference.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
      intersection.disconnect(); resize.disconnect();
    };
  }, [count]);

  const goTo = useCallback((next: number) => {
    requestedPage.current = next;
    setPage(next);
    track.current?.scrollTo({ left: stops[next], behavior: reducedMotion ? "auto" : "smooth" });
  }, [stops, reducedMotion]);
  const rotating = productRotationAllowed({ enabled, reducedMotion, focused, hovered, inView, documentVisible, pages: stops.length });
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => goTo(randomProductPage(page, stops.length)), 6000);
    return () => window.clearInterval(timer);
  }, [rotating, page, stops.length, goTo]);

  return (
    <div className="home-products-carousel" role="region" aria-label="EasyGas products" aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => { requestedPage.current = null; setFocused(true); }}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
      <div id="home-products" ref={track} className="product-grid compact" role="group" aria-label="Product cards"
        onPointerDown={() => { requestedPage.current = null; }}
        onWheel={() => { requestedPage.current = null; }}
        onScroll={() => {
          const left = track.current?.scrollLeft || 0;
          if (requestedPage.current !== null && Math.abs(left - stops[requestedPage.current]) > 1) return;
          requestedPage.current = null;
          setPage(stops.reduce((best, stop, index) => Math.abs(stop - left) < Math.abs(stops[best] - left) ? index : best, 0));
        }}>
        {order.length === cards.length ? order.map(index => cards[index]) : cards}
      </div>
      <div className="home-products-controls">
        <span aria-live={enabled && !reducedMotion ? "off" : "polite"} aria-atomic="true">{page + 1} / {stops.length}</span>
        <div className="home-products-actions">
          <button type="button" className="button secondary small-button" aria-controls="home-products"
            disabled={stops.length < 2 || reducedMotion} onClick={() => setEnabled(!enabled)}
            aria-label={reducedMotion ? "Automatic product rotation disabled for reduced motion" : enabled ? "Pause automatic product rotation" : "Start automatic product rotation"}>
            {enabled && !reducedMotion ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {reducedMotion ? "Auto-rotate off" : enabled ? "Pause" : "Play"}
          </button>
          <button type="button" className="icon-button" aria-label="Previous products" aria-controls="home-products"
            disabled={stops.length < 2} onClick={() => goTo((page - 1 + stops.length) % stops.length)}><ArrowLeft size={18} aria-hidden="true" /></button>
          <button type="button" className="icon-button" aria-label="Next products" aria-controls="home-products"
            disabled={stops.length < 2} onClick={() => goTo((page + 1) % stops.length)}><ArrowRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}
