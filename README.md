# Redline Trivia

A daily trivia race: name something as close to the limit as you dare. Static site, no build step, hosted on Netlify.

- `index.html`, `js/` – the game (`engine.js` = questions and scoring, `ui.js` = interface, `data.js` = countries, US states, presidents, elements)
- `data/` – answer lists (Wikidata, checked against Wikipedia)
- `fonts/` – self-hosted fonts (SIL Open Font License)
- `terms.html`, `privacy.html` – legal pages
- `netlify.toml` – hosting settings

Every change pushed to `main` goes live automatically through Netlify.
