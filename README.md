# Mathe 5

Installable web app (PWA) for Gymnasium Bayern, Jahrgangsstufe 5. Plain HTML/CSS/JS, no build step.

## Run locally

    python3 -m http.server 8765
    # open http://127.0.0.1:8765

## Release an update

1. Change files.
2. Bump `VERSION` in `sw.js` (without this, installed tablets keep the old version).
3. Push to the GitHub Pages branch. The tablet shows "Neue Inhalte – tippen zum Aktualisieren" on next open.

## Add a topic

1. Create `js/topics/<id>.js` exporting `{ id, title, icon, description, explore(view), levels, makeTask(levelIdx) }`
   (see `zahlenstrahl.js`; a task has `type, prompt, question, render(el, submit), check(given)`).
2. Import it in `js/topics/index.js`.
3. Add the file to `FILES` in `sw.js` and bump `VERSION`.

Results are stored on the device in IndexedDB (`mathe-app` / `attempts`); export/import on the Ergebnisse page.
