"use client";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "./theme-provider";
import type { EChartsCoreOption } from "echarts/core";

/** Resolve only style colour keys. Labels, series data and calculations remain untouched. */
export function resolveChartColours(value: any, read: (name: string) => string, key = ""): any {
  if (key === "data" || key === "dataset") return value;
  if (typeof value === "string" && /^(color|backgroundColor|borderColor|shadowColor)$/.test(key))
    return value.replace(/var\((--eg-[a-z0-9-]+)\)/g, (_all, name) => read(name));
  if (Array.isArray(value)) return value.map(item => resolveChartColours(item, read, key));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, resolveChartColours(item, read, name)]));
  return value;
}

/** Keep theme defaults when callers provide only trigger/formatter settings. */
export function themedChartTooltip(option: any, defaults: any): any {
  if (Array.isArray(option)) return option.map(item => themedChartTooltip(item, defaults));
  return { ...defaults, ...option, textStyle: { ...defaults.textStyle, ...option?.textStyle } };
}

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
      const render = () => chart.setOption(resolveChartColours({
        backgroundColor: "transparent", color: ["var(--eg-chart1)", "var(--eg-chart2)", "var(--eg-chart3)", "var(--eg-chart4)", "var(--eg-chart5)"],
        textStyle: { fontFamily: '"Plus Jakarta Sans", sans-serif', color: style.color, fontSize: 12 },
        ...option,
        tooltip: themedChartTooltip(option.tooltip, {
          backgroundColor: style.getPropertyValue("--popover").trim(),
          borderColor: style.getPropertyValue("--border").trim(), textStyle: { color: style.color },
        }),
        animation: !motion.matches,
      }, name => style.getPropertyValue(name).trim()), { notMerge: true });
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
