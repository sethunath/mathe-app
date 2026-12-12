import { h, pick } from './dom.js';
import { addAttempt } from './db.js';

const ROUND = 10;
const PRAISE = ['Richtig! 🎉', 'Super! ⭐', 'Genau! 👍', 'Prima! 🌟'];

export function runPractice(view, topic) {
  let level = 0, i = 0, right = 0;

  function chooseLevel() {
    view.replaceChildren(h('section', { class: 'card' },
      h('h2', {}, 'Wähle eine Stufe'),
      topic.levels.map((L, idx) => h('button', {
        class: 'btn big', type: 'button',
        onclick: () => { level = idx; i = 0; right = 0; next(); },
      }, L.name)),
    ));
  }

  function next() {
    if (i >= ROUND) return summary();
    const task = topic.makeTask(level);
    const started = performance.now();
    const body = h('div', { class: 'task' });
    const feedback = h('div', { class: 'feedback' });
    view.replaceChildren(h('section', { class: 'card' },
      h('p', { class: 'progress' }, `${topic.levels[level].name} · Aufgabe ${i + 1} von ${ROUND}`),
      h('h2', { class: 'question' }, task.prompt),
      body,
      feedback,
    ));

    let answered = false;
    task.render(body, async (given) => {
      if (answered) return;
      answered = true;
      const res = task.check(given);
      if (res.ok) right++;
      i++;
      const weiter = h('button', { class: 'btn big', type: 'button', onclick: next },
        i >= ROUND ? 'Ergebnis anzeigen' : 'Weiter');
      feedback.replaceChildren(
        h('div', { class: `msg ${res.ok ? 'ok' : 'bad'}` },
          res.ok ? pick(PRAISE) : `Leider falsch. Richtig ist ${res.solution}.`),
        weiter,
      );
      weiter.focus();
      try {
        await addAttempt({
          ts: Date.now(),
          topic: topic.id,
          level,
          levelName: topic.levels[level].name,
          type: task.type,
          question: task.question,
          given: res.given,
          solution: res.solution,
          ok: res.ok,
          ms: Math.round(performance.now() - started),
        });
      } catch (err) {
        console.error('Ergebnis konnte nicht gespeichert werden', err);
      }
    });
  }

  function summary() {
    const stars = right === ROUND ? '🌟🌟🌟' : right >= ROUND * 0.7 ? '🌟🌟' : right >= ROUND * 0.4 ? '🌟' : '💪';
    view.replaceChildren(h('section', { class: 'card' },
      h('h2', {}, 'Geschafft!'),
      h('p', { class: 'score' }, `${right} von ${ROUND} richtig ${stars}`),
      h('button', { class: 'btn big', type: 'button', onclick: () => { i = 0; right = 0; next(); } }, 'Nochmal'),
      h('button', { class: 'btn big secondary', type: 'button', onclick: chooseLevel }, 'Andere Stufe'),
      h('a', { class: 'btn big secondary', href: '#/' }, 'Zur Startseite'),
    ));
  }

  chooseLevel();
}
