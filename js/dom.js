export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

const nf = new Intl.NumberFormat('de-DE');
export const fmt = (n) => nf.format(n || 0); // `|| 0` turns -0 into 0

// Accepts "3460", "3.460", "3 460"; returns NaN for anything else.
export function parseNum(str) {
  const s = String(str).trim().replace(/[\s.]/g, '');
  return /^-?\d+$/.test(s) ? Number(s) : NaN;
}

export const randInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
