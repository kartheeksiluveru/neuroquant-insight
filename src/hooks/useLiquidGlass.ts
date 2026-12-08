import { useEffect, useRef, type RefObject } from "react";

/*
 * Liquid Glass — refraction field port for React.
 *
 * The refraction field is transcribed from liquid-glass-js by Armagan Amcalar:
 * Copyright (c) 2025 Armagan Amcalar. Permission is hereby granted, free of
 * charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without
 * restriction, including without limitation the rights to use, copy, modify,
 * merge, publish, distribute, sublicense, and/or sell copies of the Software,
 * and to permit persons to whom the Software is furnished to do so, subject to
 * the following conditions: The above copyright notice and this permission
 * notice shall be included in all copies or substantial portions of the
 * Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
 * NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
 * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
 * OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
 * USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 * SVG-referenced backdrop filters are Chromium-only; other browsers retain the
 * stylesheet's blur fallback.
 */
type GlassConfig = {
  edgeIntensity: number;
  rimIntensity: number;
  baseIntensity: number;
  edgeDistance: number;
  rimDistance: number;
  baseDistance: number;
  cornerBoost: number;
  rippleEffect: number;
  blurRadius: number;
  warp: boolean;
};

type FilterEntry = { id: string; node: SVGFilterElement; refs: number };
const preset: GlassConfig = {
  edgeIntensity: 0.015,
  rimIntensity: 0.028,
  baseIntensity: 0.05,
  edgeDistance: 0.5,
  rimDistance: 1.7,
  baseDistance: 0.2,
  cornerBoost: 0.06,
  rippleEffect: 0.26,
  blurRadius: 2,
  warp: false,
};
const filters = new Map<string, FilterEntry>();
const svgNs = "http://www.w3.org/2000/svg";
const supersample = 2;
const maxMapEdge = 1400;
const blurStdPerRadius = 0.35;
let definitions: SVGSVGElement | null = null;
let nextFilterId = 0;

/** Attach to a single large glass surface, not repeated chips or table rows. */
export function useLiquidGlass<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !supportsRefraction() || typeof ResizeObserver === "undefined") return;

    let currentKey: string | null = null;
    let frame = 0;
    let resizeTimer: number | undefined;

    const release = () => {
      if (!currentKey) return;
      const key = currentKey;
      const entry = filters.get(key);
      currentKey = null;
      if (entry && --entry.refs <= 0) {
        filters.delete(key);
        entry.node.remove();
      }
    };

    const rebuild = () => {
      const width = Math.round(element.offsetWidth);
      const height = Math.round(element.offsetHeight);
      if (width < 2 || height < 2) return;
      const radiusValue = getComputedStyle(element).borderTopLeftRadius;
      const parsedRadius = parseFloat(radiusValue) || 0;
      const radius = Math.min(
        radiusValue.trim().endsWith("%") ? (parsedRadius / 100) * Math.min(width, height) : parsedRadius,
        Math.min(width, height) / 2,
      );
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const key = [width, height, radius, viewportWidth, viewportHeight, JSON.stringify(preset)].join("|");
      if (key === currentKey) return;

      release();
      const entry = acquireFilter(key, width, height, radius, viewportWidth, viewportHeight);
      if (!entry) return;
      currentKey = key;
      element.style.backdropFilter = `url(#${entry.id})`;
      element.style.setProperty("-webkit-backdrop-filter", `url(#${entry.id})`);
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(rebuild);
    };
    const onWindowResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(schedule, 180);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    window.addEventListener("resize", onWindowResize, { passive: true });
    schedule();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", onWindowResize);
      window.clearTimeout(resizeTimer);
      cancelAnimationFrame(frame);
      release();
      element.style.removeProperty("backdrop-filter");
      element.style.removeProperty("-webkit-backdrop-filter");
    };
  }, []);

  return ref;
}

function supportsRefraction() {
  const nav = navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } };
  const brands = nav.userAgentData?.brands;
  if (brands) return brands.some(({ brand }) => /Chromium|Google Chrome|Microsoft Edge/i.test(brand));
  return /Chrome\//.test(navigator.userAgent);
}

function acquireFilter(
  key: string,
  width: number,
  height: number,
  radius: number,
  viewportWidth: number,
  viewportHeight: number,
): FilterEntry | null {
  const cached = filters.get(key);
  if (cached?.node.isConnected) {
    cached.refs++;
    return cached;
  }
  if (cached) filters.delete(key);

  const map = makeDisplacementMap(width, height, radius, viewportWidth, viewportHeight);
  if (!map) return null;
  const id = `liquid-glass-${nextFilterId++}`;
  const filter = document.createElementNS(svgNs, "filter");
  const margin = map.scale / 2 + 3 * preset.blurRadius * blurStdPerRadius;
  const marginX = (margin / width) * 100;
  const marginY = (margin / height) * 100;
  filter.setAttribute("id", id);
  filter.setAttribute("x", `${-marginX}%`);
  filter.setAttribute("y", `${-marginY}%`);
  filter.setAttribute("width", `${100 + 2 * marginX}%`);
  filter.setAttribute("height", `${100 + 2 * marginY}%`);
  filter.setAttribute("color-interpolation-filters", "sRGB");
  filter.dataset["key"] = key;

  const image = document.createElementNS(svgNs, "feImage");
  image.setAttribute("href", map.url);
  image.setAttribute("x", "0");
  image.setAttribute("y", "0");
  image.setAttribute("width", String(width));
  image.setAttribute("height", String(height));
  image.setAttribute("preserveAspectRatio", "none");
  image.setAttribute("result", "map");

  const displacement = document.createElementNS(svgNs, "feDisplacementMap");
  displacement.setAttribute("in", "SourceGraphic");
  displacement.setAttribute("in2", "map");
  displacement.setAttribute("scale", String(map.scale));
  displacement.setAttribute("xChannelSelector", "R");
  displacement.setAttribute("yChannelSelector", "G");
  displacement.setAttribute("result", "displaced");

  const blur = document.createElementNS(svgNs, "feGaussianBlur");
  blur.setAttribute("in", "displaced");
  blur.setAttribute("stdDeviation", String(preset.blurRadius * blurStdPerRadius));
  filter.append(image, displacement, blur);
  ensureDefinitions().querySelector("defs")?.append(filter);

  const entry = { id, node: filter, refs: 1 };
  filters.set(key, entry);
  return entry;
}

function ensureDefinitions() {
  if (!definitions?.isConnected) {
    definitions = document.createElementNS(svgNs, "svg");
    definitions.setAttribute("width", "0");
    definitions.setAttribute("height", "0");
    definitions.setAttribute("aria-hidden", "true");
    definitions.style.position = "fixed";
    definitions.append(document.createElementNS(svgNs, "defs"));
    document.body.append(definitions);
  }
  return definitions;
}

function makeDisplacementMap(
  width: number,
  height: number,
  radius: number,
  viewportWidth: number,
  viewportHeight: number,
) {
  const sampling = Math.max(0.25, Math.min(supersample, maxMapEdge / Math.max(width, height)));
  const mapWidth = Math.max(1, Math.round(width * sampling));
  const mapHeight = Math.max(1, Math.round(height * sampling));
  const scaledRadius = radius * sampling;
  const minDimension = Math.min(width, height);
  const dx = new Float32Array(mapWidth * mapHeight);
  const dy = new Float32Array(mapWidth * mapHeight);
  let maxAbs = 0;

  for (let py = 0; py < mapHeight; py++) {
    for (let px = 0; px < mapWidth; px++) {
      const cx = (px + 0.5) / mapWidth;
      const cy = (py + 0.5) / mapHeight;
      const tx = Math.abs(px + 0.5 - mapWidth / 2) - (mapWidth / 2 - scaledRadius);
      const ty = Math.abs(py + 0.5 - mapHeight / 2) - (mapHeight / 2 - scaledRadius);
      const outside = Math.hypot(Math.max(tx, 0), Math.max(ty, 0));
      const inside = Math.min(Math.max(tx, ty), 0);
      const distance = Math.max(-(outside + inside - scaledRadius), 0) / sampling;
      const edge = Math.exp(-distance * preset.edgeDistance);
      const rim = Math.exp(-distance * preset.rimDistance);
      const base = 1 - Math.exp(-distance * preset.baseDistance);
      const refraction = (preset.warp ? base * preset.baseIntensity : 0) + edge * preset.edgeIntensity + rim * preset.rimIntensity;
      let nx = cx - 0.5;
      let ny = cy - 0.5;
      const length = Math.hypot(nx, ny);
      if (length > 0) {
        nx /= length;
        ny /= length;
      }
      const cornerDistance = Math.max(Math.min(cx, 1 - cx), Math.min(cy, 1 - cy)) * minDimension;
      const corner = Math.exp(-cornerDistance * 0.3) * preset.cornerBoost;
      const ripple = Math.sin((distance / minDimension) * 25) * preset.rippleEffect * rim;
      const index = py * mapWidth + px;
      dx[index] = (nx * (refraction + corner) - ny * ripple) * viewportWidth;
      dy[index] = (ny * (refraction + corner) + nx * ripple) * viewportHeight;
      maxAbs = Math.max(maxAbs, Math.abs(dx[index]), Math.abs(dy[index]));
    }
  }

  const scale = Math.max(maxAbs * 2, 1e-4);
  const bias = scale * (128 / 255 - 0.5);
  const canvas = document.createElement("canvas");
  canvas.width = mapWidth;
  canvas.height = mapHeight;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const image = context.createImageData(mapWidth, mapHeight);
  for (let index = 0; index < mapWidth * mapHeight; index++) {
    image.data[index * 4] = clampByte(255 * (0.5 + ((dx[index] ?? 0) - bias) / scale));
    image.data[index * 4 + 1] = clampByte(255 * (0.5 + ((dy[index] ?? 0) - bias) / scale));
    image.data[index * 4 + 2] = 128;
    image.data[index * 4 + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return { url: canvas.toDataURL("image/png"), scale };
}

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)));
}
