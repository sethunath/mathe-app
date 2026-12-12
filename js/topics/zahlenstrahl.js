import { h, fmt, parseNum, randInt, pick } from '../dom.js';
import { W, s, createSvg, toSvgX, niceSteps, drawTicks, drawMarker } from '../numberline.js';

// ---------- Entdecken ----------

const START = { c: 35, sc: 0.08 }; // shows about -5 … 75
const SC_MIN = 0.01;
const SC_MAX = 2e4;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function explore(view) {
  const H = 190, Y = 105;
  const svg = createSvg(H);
  const ticks = s('g');
  const marks = s('g');
  svg.append(ticks, marks);

  let { c, sc } = START; // c = value at the centre, sc = value per viewBox unit
  let marker = null;
  let step = 1;

  const xOf = (v) => W / 2 + (v - c) / sc;
  const vOf = (x) => c + (x - W / 2) * sc;

  const readout = h('p', { class: 'readout' });
  const stepInfo = h('p', { class: 'hint' });

  function render() {
    const from = vOf(0), to = vOf(W);
    const { major, minor } = niceSteps(to - from, 8);
    step = minor || major;
    drawTicks(ticks, { xOf, from, to, major, minor, y: Y, x1: W - 20 });
    marks.replaceChildren();
    if (marker != null) {
      const x = xOf(marker);
      if (x >= -20 && x <= W + 20) drawMarker(marks, x, Y, '', fmt(marker));
    }
    stepInfo.textContent = minor
      ? `Lange Striche: alle ${fmt(major)} · kurze Striche: alle ${fmt(minor)}`
      : `Striche: alle ${fmt(major)}`;
    readout.replaceChildren(marker == null
      ? 'Tippe auf den Zahlenstrahl, um eine Zahl zu markieren.'
      : h('span', {}, 'Markierte Zahl: ', h('strong', {}, fmt(marker))));
  }

  function zoomAt(x, factor) {
    const v = vOf(x);
    sc = clamp(sc * factor, SC_MIN, SC_MAX);
    c = v - (x - W / 2) * sc;
    render();
  }

  let anim = 0;
  function animateTo(target) {
    cancelAnimationFrame(anim);
    const from = c, t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 400);
      c = from + (target - from) * (1 - (1 - p) ** 3);
      render();
      if (p < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }

  // One finger drags, two fingers pinch, a short tap marks a number.
  const pts = new Map();
  let tap = null;
  svg.addEventListener('pointerdown', (e) => {
    svg.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, toSvgX(svg, e));
    tap = pts.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  });
  svg.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const x = toSvgX(svg, e);
    if (pts.size === 1) {
      c -= (x - pts.get(e.pointerId)) * sc;
    } else if (pts.size === 2) {
      const [a, b] = [...pts.keys()];
      const before = [pts.get(a), pts.get(b)];
      pts.set(e.pointerId, x);
      const after = [pts.get(a), pts.get(b)];
      const d0 = Math.abs(before[0] - before[1]), d1 = Math.abs(after[0] - after[1]);
      if (d0 > 5 && d1 > 5) {
        const v = vOf((before[0] + before[1]) / 2);
        sc = clamp(sc * d0 / d1, SC_MIN, SC_MAX);
        c = v - ((after[0] + after[1]) / 2 - W / 2) * sc;
      }
    }
    pts.set(e.pointerId, x);
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) tap = null;
    c = clamp(c, -1e9, 1e9);
    render();
  });
  const end = (e) => {
    if (!pts.has(e.pointerId)) return;
    if (tap && pts.size === 1 && performance.now() - tap.t < 500) {
      marker = Math.round(vOf(pts.get(e.pointerId)) / step) * step;
      render();
    }
    pts.delete(e.pointerId);
    tap = null;
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(toSvgX(svg, e), Math.exp(e.deltaY * 0.002));
  }, { passive: false });

  const goInput = h('input', { class: 'num', inputmode: 'numeric', placeholder: 'z. B. 3.450' });
  const go = () => {
    const n = parseNum(goInput.value);
    if (Number.isNaN(n)) return;
    marker = n;
    animateTo(n);
  };
  goInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });

  view.append(h('section', { class: 'card' },
    h('h2', {}, 'Der Zahlenstrahl'),
    h('p', { class: 'hint' }, 'Mit einem Finger verschieben, mit zwei Fingern zoomen.'),
    svg,
    readout,
    stepInfo,
    h('div', { class: 'row' },
      h('button', { class: 'btn secondary small', type: 'button', 'aria-label': 'Verkleinern', onclick: () => zoomAt(W / 2, 2) }, '−'),
      h('button', { class: 'btn secondary small', type: 'button', 'aria-label': 'Vergrößern', onclick: () => zoomAt(W / 2, 0.5) }, '+'),
      h('button', { class: 'btn secondary', type: 'button', onclick: () => { ({ c, sc } = START); marker = null; render(); } }, 'Zurück zur 0'),
      goInput,
      h('button', { class: 'btn', type: 'button', onclick: go }, 'Zeigen'),
    ),
  ));
  render();
  return () => cancelAnimationFrame(anim);
}

// ---------- Üben ----------

const range10 = (unit) => Array.from({ length: 10 }, (_, k) => k * unit);

const levels = [
  { name: 'Stufe 1 · bis 100', major: 10, minor: 2, starts: [0] },
  { name: 'Stufe 2 · bis 10.000', major: 100, minor: 20, starts: range10(1000) },
  { name: 'Stufe 3 · bis 1 Million', major: 10000, minor: 2000, starts: range10(100000) },
  { name: 'Stufe 4 · Millionen', major: 100000, minor: 20000, starts: range10(1000000) },
];

const X0 = 60, X1 = 940, Y = 110, H = 180;

// A fixed line from `start` to start + 10 long steps, labelled only at both ends and the middle.
function staticLine(L, start) {
  const end = start + 10 * L.major;
  const svg = createSvg(H);
  const ticks = s('g');
  const marks = s('g');
  svg.append(ticks, marks);
  const xOf = (v) => X0 + (v - start) / (end - start) * (X1 - X0);
  const vOf = (x) => start + (x - X0) / (X1 - X0) * (end - start);
  drawTicks(ticks, {
    xOf, from: start, to: end, major: L.major, minor: L.minor, y: Y, x0: X0 - 30, x1: X1 + 30,
    showLabel: (v) => v === start || v === end || v === start + 5 * L.major,
  });
  return { svg, marks, xOf, vOf, end };
}

function makeTask(levelIdx) {
  const L = levels[levelIdx];
  const start = pick(L.starts);
  const n = 10 * L.major / L.minor;
  let k;
  do k = randInt(1, n - 1); while (k === n / 2); // not on a labelled tick
  const value = start + k * L.minor;
  const line = staticLine(L, start);
  const range = `${fmt(start)}–${fmt(line.end)}`;
  return pick([readTask, placeTask])(L, start, value, line, range);
}

function readTask(L, start, value, line, range) {
  let input, btn;
  drawMarker(line.marks, line.xOf(value), Y);
  return {
    type: 'ablesen',
    prompt: 'Welche Zahl ist markiert?',
    question: `Ablesen auf ${range}`,
    render(el, submit) {
      input = h('input', { class: 'num', inputmode: 'numeric', autocomplete: 'off' });
      const err = h('p', { class: 'input-error' });
      const send = () => {
        const v = parseNum(input.value);
        if (Number.isNaN(v)) { err.textContent = 'Bitte gib eine Zahl ein.'; return; }
        err.textContent = '';
        submit(v);
      };
      // preventDefault: otherwise the same Enter press also "clicks" the Weiter button that gets focus.
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } });
      btn = h('button', { class: 'btn', type: 'button', onclick: send }, 'Prüfen');
      el.append(line.svg, h('div', { class: 'row' }, input, btn), err);
      input.focus();
    },
    check(given) {
      input.disabled = btn.disabled = true;
      const ok = given === value;
      line.marks.replaceChildren();
      drawMarker(line.marks, line.xOf(value), Y, ok ? 'ok' : 'bad', fmt(value));
      return { ok, given: fmt(given), solution: fmt(value) };
    },
  };
}

function placeTask(L, start, value, line, range) {
  let placed = null, locked = false, btn;
  const show = () => {
    line.marks.replaceChildren();
    if (placed != null) drawMarker(line.marks, line.xOf(placed), Y);
  };
  const place = (e) => {
    if (locked) return;
    const v = Math.round(line.vOf(toSvgX(line.svg, e)) / L.minor) * L.minor;
    placed = Math.min(line.end, Math.max(start, v));
    btn.disabled = false;
    show();
  };
  return {
    type: 'eintragen',
    prompt: `Markiere ${fmt(value)} auf dem Zahlenstrahl.`,
    question: `${fmt(value)} eintragen auf ${range}`,
    render(el, submit) {
      let down = false;
      line.svg.addEventListener('pointerdown', (e) => { down = true; line.svg.setPointerCapture(e.pointerId); place(e); });
      line.svg.addEventListener('pointermove', (e) => { if (down) place(e); });
      line.svg.addEventListener('pointerup', () => { down = false; });
      line.svg.addEventListener('pointercancel', () => { down = false; });
      btn = h('button', { class: 'btn', type: 'button', disabled: true, onclick: () => submit(placed) }, 'Prüfen');
      el.append(line.svg, h('p', { class: 'hint' }, 'Tippe auf den Zahlenstrahl. Du kannst die Markierung verschieben.'), btn);
    },
    check(given) {
      locked = true;
      btn.disabled = true;
      const ok = given === value;
      line.marks.replaceChildren();
      if (!ok) drawMarker(line.marks, line.xOf(given), Y, 'bad', fmt(given));
      drawMarker(line.marks, line.xOf(value), Y, 'ok', fmt(value));
      return { ok, given: fmt(given), solution: fmt(value) };
    },
  };
}

export default {
  id: 'zahlenstrahl',
  title: 'Zahlenstrahl',
  icon: '📏',
  description: 'Zahlen ablesen und eintragen – bis in die Millionen.',
  explore,
  levels,
  makeTask,
};
