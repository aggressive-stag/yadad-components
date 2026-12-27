import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { RefObject } from "react";
import { LABEL_CHAR_PX } from "./chart.js";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * The width of each x label as the browser would paint it, host CSS included.
 * A throwaway `<text>` with the labels' own `data-part` is measured before
 * paint and removed again, so the DOM only ever holds the drawn labels. A
 * drawn label that changes size (web font, theme or text size: none of them
 * resizes the chart) triggers another measurement. Where nothing can be
 * measured (SSR, jsdom, a hidden chart) the width is estimated from the
 * character count.
 */
export function useLabelWidths(
  svgRef: RefObject<SVGSVGElement | null>,
  labels: readonly string[],
  markPart: string,
  labelPart: string,
  chartReady: boolean,
  chartWidth: number,
): number[] {
  const key = JSON.stringify([labelPart, labels]);
  const [measured, setMeasured] = useState<{ key: string; widths: number[] } | null>(null);

  const measure = useCallback((): void => {
    const svg = svgRef.current;
    if (!svg) return;
    const [part, texts] = JSON.parse(key) as [string, string[]];
    const group = svg.ownerDocument.createElementNS(SVG_NS, "g");
    group.setAttribute("data-part", markPart);
    group.setAttribute("visibility", "hidden");
    const text = svg.ownerDocument.createElementNS(SVG_NS, "text");
    text.setAttribute("data-part", part);
    if (typeof text.getComputedTextLength !== "function") return;
    group.append(text);
    svg.append(group);
    const widths = texts.map((t) => {
      text.textContent = t;
      return text.getComputedTextLength();
    });
    group.remove();
    if (!widths.some((w) => w > 0)) return; // not rendered (display: none): keep what is known
    setMeasured((last) =>
      last?.key === key && last.widths.every((w, i) => w === widths[i]) ? last : { key, widths },
    );
  }, [svgRef, key, markPart]);

  useLayoutEffect(() => {
    if (chartReady) measure();
  }, [chartReady, measure]);

  // Re-attached when the drawn set may have changed. The last label is always
  // drawn, so a change of font is seen whatever else was thinned away.
  useEffect(() => {
    const svg = svgRef.current;
    if (!chartReady || !svg || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    for (const el of svg.querySelectorAll(`[data-part="${labelPart}"]`)) ro.observe(el);
    return () => ro.disconnect();
  }, [chartReady, measure, svgRef, labelPart, chartWidth, measured]);

  return measured?.key === key ? measured.widths : labels.map((l) => Array.from(l).length * LABEL_CHAR_PX);
}
