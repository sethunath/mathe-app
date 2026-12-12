import { fmt } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
export const W = 1000;

export function s(tag, attrs = {}, text) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text != null) el.textContent = text;
  return el;
}

export const createSvg = (height) => s('svg', { class: 'nl', viewBox: `0 0 ${W} ${height}` });

// Pointer position in viewBox units, so the math is independent of screen size.
export function toSvgX(svg, evt) {
  return new DOMPoint(evt.clientX, evt.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
}

// Picks tick spacing of 1/2/5 × 10^n so roughly `target` long ticks fit. Whole numbers only.
export function niceSteps(span, target) {
  const raw = span / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const lead = [1, 2, 5, 10].find((m) => m * p >= raw);
  const major = Math.max(1, lead * p);
  let minor = lead === 2 ? major / 2 : major / 5;
  if (minor < 1 || !Number.isInteger(minor)) minor = 0;
  return { major, minor };
}

export function drawTicks(g, { xOf, from, to, major, minor, y, x0 = 0, x1 = W, showLabel = () => true }) {
  g.replaceChildren(s('line', { class: 'axis', x1: x0, x2: x1, y1: y, y2: y }));
  g.append(s('path', { class: 'marker', d: `M${x1 + 14} ${y} l-18 -9 v18 z`, style: 'fill:var(--ink)' }));
  if (minor) {
    for (let v = Math.ceil(from / minor) * minor; v <= to; v += minor) {
      if (v % major === 0) continue;
      const x = xOf(v);
      g.append(s('line', { class: 'tick-minor', x1: x, x2: x, y1: y - 10, y2: y + 10 }));
    }
  }
  for (let v = Math.ceil(from / major) * major; v <= to; v += major) {
    const x = xOf(v);
    g.append(s('line', { class: 'tick-major', x1: x, x2: x, y1: y - 18, y2: y + 18 }));
    if (showLabel(v)) g.append(s('text', { class: v === 0 ? 'label zero' : 'label', x, y: y + 48 }, fmt(v)));
  }
}

export function drawMarker(g, x, y, cls = '', label = null) {
  g.append(s('path', { class: `marker ${cls}`, d: `M${x} ${y - 16} l-13 -24 h26 z` }));
  if (label != null) g.append(s('text', { class: `marker-label ${cls}`, x, y: y - 50 }, label));
}
