import { h } from './dom.js';
import { topics, topicById } from './topics/index.js';
import { runPractice } from './practice.js';
import { renderResults } from './results.js';

const view = document.getElementById('view');
const title = document.getElementById('title');
let cleanup = null;

function home() {
  title.textContent = 'Mathe 5';
  view.append(h('div', { class: 'grid' },
    topics.map((t) => h('section', { class: 'card topic-card' },
      h('div', { class: 'icon' }, t.icon),
      h('h2', {}, t.title),
      h('p', {}, t.description),
      h('div', { class: 'row' },
        h('a', { class: 'btn secondary', href: `#/thema/${t.id}/entdecken` }, 'Entdecken'),
        h('a', { class: 'btn', href: `#/thema/${t.id}/ueben` }, 'Üben'),
      ),
    )),
    h('section', { class: 'card topic-card' },
      h('div', { class: 'icon' }, '📊'),
      h('h2', {}, 'Ergebnisse'),
      h('p', {}, 'Was schon gut klappt und was wir noch üben.'),
      h('div', { class: 'row' }, h('a', { class: 'btn secondary', href: '#/ergebnisse' }, 'Ansehen')),
    ),
  ));
}

function route() {
  cleanup?.();
  cleanup = null;
  view.replaceChildren();
  window.scrollTo(0, 0);
  const [page, id, mode] = location.hash.replace(/^#\/?/, '').split('/');
  if (!page) return home();
  if (page === 'ergebnisse') {
    title.textContent = 'Ergebnisse';
    return renderResults(view);
  }
  const t = page === 'thema' && topicById(id);
  if (t && mode === 'entdecken') {
    title.textContent = `${t.title} · Entdecken`;
    cleanup = t.explore(view) ?? null;
    return;
  }
  if (t && mode === 'ueben') {
    title.textContent = `${t.title} · Üben`;
    runPractice(view, t);
    return;
  }
  location.hash = '#/';
}

window.addEventListener('hashchange', route);
route();

// Ask Android not to evict the saved results when space runs low.
navigator.storage?.persist?.();

if ('serviceWorker' in navigator) {
  const banner = document.getElementById('update-banner');
  let updateRequested = false;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (sw) => {
      banner.hidden = false;
      document.getElementById('update-btn').onclick = () => {
        updateRequested = true;
        sw.postMessage('skipWaiting');
      };
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      sw.addEventListener('statechange', () => {
        if (sw.state === 'installed' && navigator.serviceWorker.controller) offer(sw);
      });
    });
  });
  // Reload only for a tapped update; the first install also fires controllerchange (clients.claim).
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!updateRequested) return;
    updateRequested = false;
    location.reload();
  });
}
