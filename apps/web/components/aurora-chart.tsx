"use client";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "./theme-provider";
import type { EChartsCoreOption } from "echarts/core";

/** The reference chart engine, supplied only with the caller's authorised data.
 * The server-rendered SVG and textual tables remain available while loading. */
export function AuroraChart({ option, label, children }: {
  option: EChartsCoreOption; label: string; children: React.ReactNode;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;
    setReady(false);
    void Promise.all([
      import("echarts/core"), import("echarts/charts"),
      import("echarts/components"), import("echarts/renderers"),
    ]).then(([core, charts, components, renderers]) => {
      if (disposed || !element.current) return;
      core.use([charts.LineChart, charts.PieChart, components.GridComponent,
        components.TooltipComponent, components.LegendComponent, renderers.CanvasRenderer]);
      const node = element.current;
      const style = getComputedStyle(node);
      const chart = core.init(node, undefined, { renderer: "canvas" });
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      const render = () => chart.setOption({
        backgroundColor: "transparent", color: ["#3385f0", "#a641fa", "#099f69", "#f68d2a", "#0da6d6"],
        textStyle: { fontFamily: '"Plus Jakarta Sans", sans-serif', color: style.color, fontSize: 12 },
        tooltip: { backgroundColor: style.getPropertyValue("--popover").trim(),
          borderColor: style.getPropertyValue("--border").trim(), textStyle: { color: style.color } },
        ...option, animation: !motion.matches,
      }, { notMerge: true });
      render();
      const observer = new ResizeObserver(() => chart.resize());
      observer.observe(node);
      motion.addEventListener("change", render);
      cleanup = () => { observer.disconnect(); motion.removeEventListener("change", render); chart.dispose(); };
      setReady(true);
    }).catch(() => { /* Retain the real-data SVG fallback if the chart chunk cannot load. */ });
    return () => { disposed = true; cleanup?.(); };
  }, [option, resolvedTheme]);
  return <div className={"aurora-chart " + (ready ? "is-ready" : "")}>
    <div ref={element} className="aurora-chart-canvas" aria-label={label} role="img" />
    <div className="aurora-chart-fallback">{children}</div>
  </div>;
}
