import { h } from './dom.js';
import { allAttempts, clearAttempts, importAttempts } from './db.js';
import { topicById } from './topics/index.js';

const when = (ts) => new Date(ts).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
const pct = (a, b) => `${Math.round(100 * a / b)} %`;

export async function renderResults(view) {
  const all = (await allAttempts()).sort((a, b) => b.ts - a.ts);

  const groups = new Map();
  for (const a of all) {
    const key = `${a.topic}|${a.level}`;
    const g = groups.get(key) ?? { topic: a.topic, level: a.level, levelName: a.levelName, n: 0, ok: 0, last: 0 };
    g.n++;
    if (a.ok) g.ok++;
    g.last = Math.max(g.last, a.ts);
    groups.set(key, g);
  }
  const rows = [...groups.values()].sort((a, b) => a.topic.localeCompare(b.topic) || a.level - b.level);

  const overview = h('section', { class: 'card' }, h('h2', {}, 'Übersicht'),
    rows.length === 0
      ? h('p', { class: 'empty' }, 'Noch keine Aufgaben gelöst.')
      : h('table', {},
        h('tr', {}, ['Thema', 'Stufe', 'Aufgaben', 'Richtig', 'Zuletzt'].map((t) => h('th', {}, t))),
        rows.map((g) => h('tr', {},
          h('td', {}, topicById(g.topic)?.title ?? g.topic),
          h('td', {}, g.levelName),
          h('td', {}, g.n),
          h('td', { class: g.ok / g.n >= 0.7 ? 'ok' : 'bad' }, `${g.ok} (${pct(g.ok, g.n)})`),
          h('td', {}, when(g.last)),
        ))));

  const recent = all.slice(0, 30);
  const history = h('section', { class: 'card' }, h('h2', {}, 'Letzte Aufgaben'),
    recent.length === 0
      ? h('p', { class: 'empty' }, '–')
      : h('table', {},
        h('tr', {}, ['Wann', 'Aufgabe', 'Antwort', 'Lösung', ''].map((t) => h('th', {}, t))),
        recent.map((a) => h('tr', {},
          h('td', {}, when(a.ts)),
          h('td', {}, a.question),
          h('td', {}, a.given),
          h('td', {}, a.solution),
          h('td', { class: a.ok ? 'ok' : 'bad' }, a.ok ? '✓' : '✗'),
        ))));

  const exportBtn = h('button', { class: 'btn secondary', type: 'button', onclick: () => {
    const blob = new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `mathe-ergebnisse-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
  } }, 'Exportieren');

  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files[0];
    if (!f) return;
    try {
      const list = JSON.parse(await f.text());
      if (!Array.isArray(list)) throw new Error('keine Liste');
      await importAttempts(list);
      view.replaceChildren();
      renderResults(view);
    } catch (err) {
      status.textContent = `Import fehlgeschlagen: ${err.message}`;
    }
  });
  const importBtn = h('button', { class: 'btn secondary', type: 'button', onclick: () => file.click() }, 'Importieren');

  // Two taps instead of confirm(), so a stray tap can't wipe the history.
  let armed = false;
  const delBtn = h('button', { class: 'btn danger', type: 'button', onclick: async () => {
    if (!armed) { armed = true; delBtn.textContent = 'Wirklich alles löschen?'; return; }
    await clearAttempts();
    view.replaceChildren();
    renderResults(view);
  } }, 'Alle Ergebnisse löschen');

  const status = h('p', { class: 'input-error' });

  view.replaceChildren(overview, history,
    h('section', { class: 'card' }, h('h2', {}, 'Sichern'),
      h('p', { class: 'hint' }, 'Die Ergebnisse sind nur auf diesem Gerät gespeichert. Exportieren erstellt eine Sicherungsdatei.'),
      h('div', { class: 'row' }, exportBtn, importBtn, delBtn), file, status));
}
