import DOMPurify from "dompurify";

export interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
  index: number;
  fill: string;
}

export interface SvgTextInfo {
  index: number;
  text: string;
  fill: string;
}

export const STARTER_PROMETHEUS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <g id="layer-backdrop" data-layer-name="Obsidian Backdrop">
    <rect x="0" y="0" width="400" height="400" rx="24" fill="#0c0705" />
    <circle cx="200" cy="200" r="158" fill="#1a0704" stroke="#ff6c00" stroke-width="2" stroke-opacity="0.4" />
  </g>
  <g id="layer-orbits" data-layer-name="Orbital Rings">
    <circle cx="200" cy="200" r="126" fill="none" stroke="#ffcf06" stroke-width="2" stroke-dasharray="10 6" />
    <ellipse cx="200" cy="200" rx="145" ry="54" fill="none" stroke="#ff6c00" stroke-width="2" transform="rotate(-24 200 200)" />
  </g>
  <g id="layer-emblem" data-layer-name="Prometheus Crest">
    <polygon points="200,98 258,200 200,302 142,200" fill="#ff6c00" fill-opacity="0.22" stroke="#ffcf06" stroke-width="3" />
    <circle cx="200" cy="200" r="28" fill="#ffcf06" />
  </g>
  <g id="layer-typography" data-layer-name="Typography Overlay">
    <text x="200" y="346" text-anchor="middle" fill="#fffefe" font-family="serif" font-size="22" font-weight="bold" letter-spacing="4">PROMETHEUS</text>
    <text x="200" y="370" text-anchor="middle" fill="#ffcf06" font-family="sans-serif" font-size="11" letter-spacing="5">INFINITI-CITY</text>
  </g>
</svg>`;

export function sanitizeSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
  });
}

function parseSvgDocument(svgString: string): Document | null {
  const clean = sanitizeSvg(svgString);
  if (!clean.trim()) return null;
  const parser = new DOMParser();
  const doc = parser.parseFromString(clean, "image/svg+xml");
  if (doc.querySelector("parsererror")) return null;
  return doc;
}

export function extractSvgInspector(svgString: string): {
  layers: SvgLayerInfo[];
  texts: SvgTextInfo[];
} {
  const doc = parseSvgDocument(svgString);
  if (!doc) return { layers: [], texts: [] };
  const svg = doc.querySelector("svg");
  if (!svg) return { layers: [], texts: [] };

  const topGroups = Array.from(svg.children).filter(
    (el): el is SVGGElement => el.tagName.toLowerCase() === "g",
  );

  const layers: SvgLayerInfo[] = topGroups.map((g, index) => {
    const id = g.getAttribute("id") || `layer-${index + 1}`;
    const label = g.getAttribute("data-layer-name") || id;
    const display = g.getAttribute("display");
    const visibility = g.getAttribute("visibility");
    const visible = display !== "none" && visibility !== "hidden";
    const firstColored = g.querySelector("[fill]:not([fill='none']), [stroke]");
    const fill =
      firstColored?.getAttribute("fill") &&
      firstColored.getAttribute("fill") !== "none"
        ? firstColored.getAttribute("fill") || "#ff6c00"
        : firstColored?.getAttribute("stroke") || "#ffcf06";

    return { id, label, visible, index, fill };
  });

  const textEls = Array.from(svg.querySelectorAll("text"));
  const texts: SvgTextInfo[] = textEls.map((t, index) => ({
    index,
    text: t.textContent ?? "",
    fill: t.getAttribute("fill") || "#fffefe",
  }));

  return { layers, texts };
}

export function toggleSvgLayer(svgString: string, layerIndex: number): string {
  const doc = parseSvgDocument(svgString);
  const svg = doc?.querySelector("svg");
  if (!doc || !svg) return svgString;

  const topGroups = Array.from(svg.children).filter(
    (el) => el.tagName.toLowerCase() === "g",
  );
  const target = topGroups[layerIndex];
  if (!target) return svgString;

  const isHidden =
    target.getAttribute("display") === "none" ||
    target.getAttribute("visibility") === "hidden";

  if (isHidden) {
    target.removeAttribute("display");
    target.removeAttribute("visibility");
  } else {
    target.setAttribute("display", "none");
  }

  return sanitizeSvg(new XMLSerializer().serializeToString(svg));
}

export function reorderSvgLayer(
  svgString: string,
  layerIndex: number,
  direction: -1 | 1,
): string {
  const doc = parseSvgDocument(svgString);
  const svg = doc?.querySelector("svg");
  if (!doc || !svg) return svgString;

  const topGroups = Array.from(svg.children).filter(
    (el) => el.tagName.toLowerCase() === "g",
  );
  const nextIndex = layerIndex + direction;
  if (nextIndex < 0 || nextIndex >= topGroups.length) return svgString;

  const current = topGroups[layerIndex];
  const neighbor = topGroups[nextIndex];
  if (direction === -1) {
    svg.insertBefore(current, neighbor);
  } else {
    svg.insertBefore(neighbor, current);
  }

  return sanitizeSvg(new XMLSerializer().serializeToString(svg));
}

export function updateSvgText(
  svgString: string,
  textIndex: number,
  newValue: string,
  newColor?: string,
): string {
  const doc = parseSvgDocument(svgString);
  const svg = doc?.querySelector("svg");
  if (!doc || !svg) return svgString;

  const textEls = Array.from(svg.querySelectorAll("text"));
  const target = textEls[textIndex];
  if (!target) return svgString;

  target.textContent = newValue;
  if (newColor) {
    target.setAttribute("fill", newColor);
  }
  return sanitizeSvg(new XMLSerializer().serializeToString(svg));
}

export function restyleSvgLayer(
  svgString: string,
  layerIndex: number,
  color: string,
): string {
  const doc = parseSvgDocument(svgString);
  const svg = doc?.querySelector("svg");
  if (!doc || !svg) return svgString;

  const topGroups = Array.from(svg.children).filter(
    (el) => el.tagName.toLowerCase() === "g",
  );
  const target = topGroups[layerIndex];
  if (!target) return svgString;

  const shapes = target.querySelectorAll(
    "path, rect, circle, ellipse, polygon, polyline, line",
  );
  shapes.forEach((shape) => {
    const fill = shape.getAttribute("fill");
    const stroke = shape.getAttribute("stroke");
    if (fill && fill !== "none") {
      shape.setAttribute("fill", color);
    } else if (stroke && stroke !== "none") {
      shape.setAttribute("stroke", color);
    } else {
      shape.setAttribute("fill", color);
    }
  });

  return sanitizeSvg(new XMLSerializer().serializeToString(svg));
}
