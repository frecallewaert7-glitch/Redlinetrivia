# Redline Trivia: handoff for a new chat

Read this first. It sums up the earlier chats, so a new chat can pick up the work where it stopped. Last updated: 8 December 2026 (chat 7: sharper Radar Trap map, smaller circles).

## Who and what
- The owner is a private person in Belgium. Keep their personal name off the site: the terms and privacy pages say "a private individual in Belgium".
- **Site:** redlinetrivia.com. It's a daily trivia race. Each "lap" has a limit, and you name something as close as possible under it. Going over "blows the engine".
- **Site layout (since 2 Dec 2026):** `index.html` is now a hub that lists the game modes (magnetic cards that lean toward the mouse, a midnight countdown).
  - **Brake Point** (`brakepoint.html`, URL /brakepoint) is the original Redline game, renamed. Same engine, same localStorage key `redline4:`, so players keep their streaks. Inside it: Daily Grand Prix (5 laps a day) and head-to-head challenge codes. Endurance was removed earlier.
  - **Staircase** (`staircase.html`, URL /staircase): see the Staircase section below.
  - **Red Flag** (`redflag.html`, URL /redflag): see the Red Flag section.
  - **Pit Board** (/pitboard), **Radar Trap** (/radar), **Time Trial** (/timetrial), **Pole Position** (/pole): see the last section.
  - Old challenge links (`redlinetrivia.com/#vs-CODE`) are redirected by a small script at the top of `index.html` to `/brakepoint#vs-CODE`. New share links use SITE_URL `https://redlinetrivia.com/brakepoint`.
  - `netlify.toml` maps every mode's pretty URL to its .html file.
- **Code:** GitHub repo `frecallewaert7-glitch/Redlinetrivia`, branch `main`. Push with `git -c push.negotiate=true push origin HEAD:main`.
- **Hosting:** Netlify free plan (about 15 credits per deploy). The domain is registered at one.com.
- **Owner's style:** writes casually in English and checks the questions every week.
- **Token budget:** start each new chat with "Read dev/HANDOFF.md in Redlinetrivia, then [task]". One job per chat, short replies.

## Hard rules
1. **Deploys cost Netlify credits** (about 15 each). The site launched on 7 Dec 2026 (deployed 6 Dec). Put `[skip netlify]` in routine commits and deploy only on purpose, when the owner wants changes live.
2. End commit messages with these attribution lines:
   ```
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   Claude-Session: <this chat's session link, as given in the chat's system reminder>
   ```
3. **Ask before downloading files** to the owner's computer. Say the file name, source and size.
4. The private schedule artifact stays private: never publish or share it.
5. Keep the privacy page accurate whenever tracking or features change.

## What a good question must be
- Answer lists must be **complete** (at least 95% of correct answers) and come from trustworthy sources: Wikipedia, Wikidata, UN, World Bank, IMF, the CIA Factbook, official bodies.
- Questions must be doable, creative, fun and naturally worded: no brackets, no awkward phrasing, no pointless restrictions such as "but at least…".
- Each day has 2 geography laps out of 5, and at least 1 country or capital question.
- Don't repeat reference events such as the Berlin Wall as anchors.
- The game shows the number of valid answers, for example "12 valid answers under 1990" or "before 1990", so players know blown answers aren't counted.
- Avoid limits that create near-ties. For whole-number counts, the limit should be a value that actually occurs.

## Three-level theme tree (owner's main request)
- **Theme**, for example sports, music or world. The engine calls this `group`. A theme appears at most once a day.
- **Sub-theme**, for example tennis, F1, bands, eurozone. The engine calls this `topic`. A sub-theme rests about 18 days (7 for geography).
- **Specific question:** one template. It rests about 60 days (30 for geography). When nothing has fully rested, the engine picks what has rested longest compared with its target.
- **Goal:** enough questions for 60–90 days without repeating a specific question. Broad geography such as countries and capitals may come back often, but with many different side branches, not always population or the equator.
- **Status after wave 5** (commits 6b0f006 and c82c039):
  - 213 live questions: 166 non-geography in 59 sub-themes, 47 geography in 38 sub-themes.
  - In a 90-day simulation a specific question returns after at least 4 weeks (median about 6 weeks). Geography returns after about 3 weeks. A sub-theme returns after at least 10 days.
- **Still needed:** about 100 more non-geography and about 50 more geography questions. Fill sub-themes that have only one question first: golf, TV, business, culture, YouTube, Instagram and similar.

## Owner's taste and decisions (from the 2 Dec 2026 chat). Read this before changing anything
- **How to work:** the owner has a small weekly usage budget. Be efficient: do exactly what was asked, test it (headless Chrome screenshots), show screenshots, keep replies short. Casual English is fine.
- **Testing:** the owner tries everything in the private preview artifact first (https://claude.ai/artifact/3r73CEEwMYPArgWuQZdmxS). After each change: copy `index.html`, `staircase.html`, `js/staircase.js` to a preview folder, point `/brakepoint` links to https://redlinetrivia.com/, `/staircase` to `staircase.html`, `/` to `index.html`, terms/privacy to the live site, set `REPLAY: true` in ST_CONFIG, then republish with publish_files (slug `170d7167-bb82-4225-a0c3-b62d0b688a3f`). Family members play it via the Play again button.
- **Branding:** the name stays Redline Trivia (redlinetrivia.com). The top-left logo is the REDLINE TRIVIA lettering only, with no symbol (the owner looked at 4 icon ideas and preferred none). The icon (favicon, Google result, home-screen icon) is "RL" (white R, red L, Lilita One as paths) on dark purple, chosen 8 Dec 2026; files favicon.svg/.ico, icon-192/512.png, apple-touch-icon.png. Share image og.png comes from dev/build/og.html.
- **Homepage:** a list of game modes with subtly magnetic cards (not overdone). Cards show only "5 questions a day" / "8 questions a day"; labels DAILY (Brake Point) and DAILY + NEW (Staircase). The look is playful but not childish or bubbly, and not sharp either: medium-rounded corners, flat shadows.
- **Brake Point:** the original game renamed ("Redline" became the site name). Leave it alone unless asked.
- **Staircase (the owner loves it):**
  - Timer: 30 s a step. Full 1,000 points within 5 s, then down to 300 at 30 s. A right answer that is typed but not submitted when time runs out still scores.
  - Likes lively animation: crouch/squash jumps with dust, steps that shake, split into chunks and fall with a red flash and screen shake, point pop-ups, flip-in letters, confetti.
  - Likes a detailed night scene: moon, drifting clouds, racing bunting, hills, a skyline with lit windows, twinkling stars and a shooting star. NO floodlights (the owner called them "UFOs"). It should never look "too simple".
  - The owner praised the questions; keep the same style (open questions, boxes filter the length, 2 hard steps a day).
- **Next ideas:** many more Staircase puzzles (60+), set the launch date, the weekly Brake Point freeze before deploying, new ads per mode, more modes later (see below), maybe a new favicon. Deploying waits for Netlify credits: keep `[skip netlify]`.

## Code map
- `brakepoint.html` (the Brake Point page; was `index.html`), `js/data.js` (country and capital data), `js/engine.js` (all logic and templates), `js/ui.js`. Data lives in `data/*.json`.
- **Row format:** `[name, aliases ('|'), value or [values], sitelinks, noteIdx, regions, lat, lon]` plus a notes list `c`.
- **Templates:**
  - `yearQ({...})` builds "released before YEAR" questions.
  - `numQ({...})` builds "fewer than X" questions.
  - Main options: `id, ds, group, topic, lead, verb, how, howA, note, qualNote, fmt, min, known, margin, regions, variants, redlines, anchors, w`.
- **Formats** are added with `U(key, formatter, tick)` in engine.js. Matching unit words go in the `UNIT` map in ui.js.
- **Sets in engine.js:** `LIVE` (live template ids), `GEO` (geography laps), `COUNTRYQ` (country or capital laps), `TOPIC` (sub-theme for older templates), and `WAVE3`/`WAVE5` (data file lists).
- **Daily schedule:**
  - `pickDay(n)` chooses the laps.
  - `PINNED` fixes days 1–2.
  - `FREEZE` fixes days 3–10 (template, limit and anchor are frozen).
  - Day 3 = 1 December 2026, so day n = 28 November + n.
  - Never change a day that is already frozen or live.
- **Weekly routine when the owner asks:**
  - Check the next 7 days and the 2 weeks before them for repeats and odd questions.
  - Freeze those days in `FREEZE`. `dev/tests/mkfreeze.js` generates the entries.
  - Make videos and captions if wanted.
- **Private schedule page:** a claude.ai artifact.
  - URL: https://claude.ai/artifact/4aX5pDMockrdaKHHKNBGzR (slug `1cf97fec-2ef6-4bbf-8ad6-4bc26af06f3e`).
  - Its `index.html` maps data to uploaded assets. All wave 5 data is one bundle asset, loaded through the custom loader keys `W5:*`.
  - Republish `js/engine.js` there after engine changes.

## Dev tools (in this `dev/` folder; they are not part of the site)
- **`dev/build/`:** data builders.
  - `b9.js` builds wave 5 from `dev/raw/wave5.js`, the hand-checked data with sources noted at the top of the file.
  - It writes `data/*.json` and `wave5.gen.js`. Those templates are pasted after the comment "wave 5 (Dec 2026)" in engine.js.
  - **Note:** the builders use absolute paths (`/home/claude/...`). Adjust the paths in a new workspace.
- **`dev/tests/`:**
  - `same.js`: days 1–2 must stay identical.
  - `cmp310.js`: days 1–10 must be unchanged against the previous commit.
  - `checks3.js`: geography and country-lap rules.
  - `fails.js`: every template must generate.
  - `deadrl.js <ids>`: limits that never produce a valid round.
  - `tree.js 90`: rest gaps for the theme tree.
  - `newq5.js`: preview the new questions' wording.
  - `res5.js`: spot-checks that short answers are recognised.
  - `stats.js`: counts of themes, sub-themes and questions.
- **Data gathering:** the old chat used the owner's built-in browser on wikidata.org to fetch Wikipedia tables and SPARQL results. The container's own network is blocked except for GitHub.

## Other context
- Video ads and 7 daily videos were made in 1080×1920 without music, so the owner adds their own. There is also a profile picture and a bio.
- Ko-fi/PayPal: the owner skipped it because PayPal couldn't verify them.
- Visit tracking: GoatCounter is on every page (site code `redline`, dashboard https://redline.goatcounter.com, added 6 Dec 2026). Privacy page section 5 describes it. Add the same script tag to any new page.
- Google Search Console is verified and the sitemap has been submitted.

## Staircase (built 2 December 2026, not deployed yet)
- **Files:** `staircase.html` (layout and CSS), `js/staircase.js` (game), `data/staircase.json` (puzzles), `dev/tests/stair.js` (data check: lengths, 8 steps, exactly 2 hard steps, no brackets, no repeated questions).
- **Before going live:** set `"start"` in `data/staircase.json` to the launch date (puzzle #1 = that day). It is `2026-12-05` now. After the last puzzle the list repeats, so keep adding puzzles: only 10 exist (#1–#10).
- **Preview any puzzle** without saving: `/staircase?preview=3`.
- **Data format:** `q` question, `a` every correct answer that fits (shown afterwards), `x` other accepted spellings (hidden), `hard: true` = two guesses, `src` = where the list was checked. Questions are open ("Name a continent.") and the box count does the filtering.
- **Scoring (owner's idea):** 30 seconds a step, up to 1,000 points: full 1,000 within 5 s, then down linearly to 300 at 30 s; hint or second guess halves it; wrong, "I don't know" or time-out = 0 and the step crumbles. Max 8,000. The clock pauses while a dialog is open and survives a reload. All 8 clean = Clean Climb badge + confetti. Share card: `🪜 Staircase #n · 5,940 pts` plus a row of 🟩🟨🟥.
- **Replay button:** `ST_CONFIG.REPLAY: true` shows Play again / Another staircase. Only on in the owner's private preview artifact (https://claude.ai/artifact/3r73CEEwMYPArgWuQZdmxS, a copy with links pointing to the live site), never on the real site.
- **Storage:** prefix `rlstair1:` (`p<n>` progress, `stats`, `today` read by the hub card, `seen`). The privacy page already lists it.
- **Visual check:** `dev/tests/ui/cdp.js` drives headless Chrome (`google-chrome` is installed in the workspace): serve the repo with `python3 -m http.server 8765`, then `node dev/tests/ui/cdp.js <url> <width> <height> <mobile 0/1> dev/tests/ui/climb.js`.
- **Still to do:** many more puzzles (aim for 60+ before launch), an archive of past staircases, new ads per mode, and the weekly Brake Point freeze before the next deploy (the live site still runs commit bfabc1a; days 1–10 are identical, later days will change when deployed).
- **Game:** 7–8 steps a day. Step k's answer has k characters, shown as empty boxes (digits allowed).
  - A right answer climbs a step.
  - A wrong answer breaks the step and the stickman jumps over the gap.
  - About 2 harder steps a day allow 2 guesses; a correct second guess earns half a point (suggested).
  - A perfect climb gives a badge. There's an emoji share card. Streaks are saved in localStorage.
  - New puzzle at midnight Belgian time.
- **Answers, as agreed with the owner:** each question may have several correct answers, at most about 10, and only the ones whose length fits the step count.
  - Example: "a country that has won the FIFA World Cup 2+ times" → Brazil 5, Germany 4, Italy 4, Argentina 3, France 2, Uruguay 2, Spain 2 (Spain won 2026).
  - 5 letters: Italy, Spain. 6 letters: Brazil, France. 7 letters: Germany, Uruguay. Argentina has 9 letters.
- **Answer checking:**
  - Check every list against a source.
  - Count only letters and digits as boxes; leave out spaces and punctuation.
  - Accept listed alternative names (Holland, USA…) only if they fit the length.
  - Don't use loose typo matching (Austria and Australia are one typo apart); offer the "reveal a letter" hint instead.
  - Recheck lists that can change before each week goes live.
- **Visuals:** 2D SVG/CSS, a stickman in a small racing helmet, animations under 1 second and skippable, a vertical layout on mobile.
- **Future modes** (Domino, Tiles, Alphaburn, Gridlock, Sweet Spot): Domino's crowd check and Sweet Spot need a server or paid AI checks, because the site is static now. Tiles, Gridlock and Alphaburn can run without a server.

## Owner's picks for the next modes (3 Dec 2026)
- **Red Flag** (owner's favourite): 5 rounds a day, each with 5 statements, one of them false: find the fake. Every correct round doubles your score (×2 streak multiplier); a wrong pick ends the multiplier. Static site, no server needed.
- **Qualifying Lap:** one big question with many answers (e.g. "Name EU countries"), 60 seconds, every right answer moves a car round a track map; the result is a lap time.
- Other ideas the owner saw and may revisit: Pit Stop (quick true/false), Overtake (which is bigger), Photo Finish (sharpening flag/outline), Championship season, Garage (stickman helmet unlocks), story-sized result card, day/night Staircase scene, Belgian edition.

## Red Flag (built 5 December 2026, not deployed yet)
- **Game:** 5 rounds a day, 3 statements each (2 true, 1 fake). Tap the fake. Points: 100 for the first right answer, doubling for every right answer in a row (100, 200, 400, 800, 1,600; max 3,100). A wrong pick or time-out resets the multiplier to ×1 but play goes on. All 5 = Clean Sweep badge + confetti.
- **Timer:** 20 s a round. The clock button in the header switches it off ("relaxed mode"; saved in `rlflag1:relaxed`; the share card then says "relaxed").
- **Look:** five F1-style start lights (green right, red wrong), multiplier box that bumps, cards dealt in, red FAKE stamp, red flash and shake on a wrong pick, "The truth:" line after each round, review list at the end. Hub card is purple with a waving flag.
- **Files:** `redflag.html`, `js/redflag.js`, `data/redflag.json`, check `dev/tests/redflag.js` (5 rounds, 2 true + fake + fix + src, no repeats, no category twice a day, no brackets, fits a phone), UI walkthrough `dev/tests/ui/flag.js`.
- **Data:** `start` = 2026-12-05, 27 days written (5–31 Dec). After the last day the list repeats, so add January before 1 January. Round format: `{c, t:[true, true], f, fix, src}`. The game shuffles the order per day/round (seeded), so write the fake anywhere. Rounds go easy to hard; the 31 Dec set is New Year themed. Written from well-established facts with a Wikipedia page per round; the owner reviews them.
- **Storage:** prefix `rlflag1:` (`p<n>`, `stats`, `today` read by the hub card, `seen`, `relaxed`). Privacy and terms pages updated. `?preview=3` plays day 3 without saving. `RF_CONFIG.REPLAY: true` shows Play again / Another day (preview artifact only).

- **Audience:** adults, not a kids' game. Don't write "family" or "kids" in texts (removed from Red Flag on 5 Dec).

## Pit Board, Radar Trap, Time Trial, Pole Position (built 5 December 2026, not deployed yet)
- **Shared code:** `css/kit.css` (look, accent via `--acc`) and `js/kit.js` (storage, Belgian-midnight day number, dialogs, confetti, stats, share, `?preview=N`, `*_CONFIG.REPLAY`). Each mode: `<mode>.html` (own scene CSS) + `js/<mode>.js`. Hub cards in `index.html` read `<prefix>today`.
- **Content is prebuilt:** `node dev/build/modes.js` writes `data/pitboard.json`, `radar.json`, `timetrial.json`, `pole.json`: 160 days from `START` = 2026-12-07 (to 15 May 2027), seeded, so reruns give the same days. Check with `node dev/tests/modes.js` (counts, no repeats, answers inside ranges, strictly biggest-first grids, no brackets). **Once a mode is live, don't rerun the builder without keeping past days** (no freeze code yet: copy the old days back in). Change `START` to the launch date before going live.
- **Sources:** the site's checked data files plus `dev/raw/modes_curated.js` (310 hand-checked historic events with a Wikipedia page each, 190 places with coordinates). Fame filters per data set (`TT` for Time Trial, `PBX`/`PBF` for Pit Board) keep obscure items out; company founding years are excluded (often ambiguous). Volatile numbers (followers, active careers) are only used in Pole Position with big gaps, never as exact Pit Board answers.
- **Pit Board** (orange, `rlpit1:`): 3 boards/day (years and quantities), 6 guesses, higher/lower + heat (distance as a share of the shown range). Hit window `tol`; points 1000/800/650/500/350/200, miss up to 150.
- **Radar Trap** (teal, `rlradar1:`): 5 targets/day (countries and US states with a size pad, capitals of countries over 25,000 km², big cities, landmarks, race tracks). Circle Wide 800 km/300, Medium 300/600, Tight 100/1,000 (was 1,400/700/300 until 8 Dec); near miss (within 2× radius) 100. Map `data/worldmap.json` (Natural Earth 50m simplified, equirectangular, lat 84 to −58; made with `dev/build/mkmap2.mjs`; centroids with `cent.mjs`/`states.mjs`, these need `npm i world-atlas us-atlas topojson-client topojson-simplify d3-geo` in a scratch folder). Pan/pinch/wheel zoom.
- **Time Trial** (blue, `rltime1:`): 6 events/day on a timeline with an era window; clock starts on the Start button, 60 s, survives reload, pauses in dialogs. Each event: up to 400 for closeness (0 at `tol` = max(5, span/6) years) + 100 for the right order.
- **Pole Position** (lime, `rlpole1:`): 3 grids/day of 5, biggest first, tap or drag onto a staggered F1 grid; 200 exact, 80 one box off; start-lights reveal.
- **Audit:** `dev/tests/modes_audit.mjs` (run from a scratch folder with `world-atlas topojson-client d3-geo` installed; it reads the repo's data by absolute path) checks that nothing repeats in 160 days (Pit Board subjects, Time Trial events, Radar places and spots within ~50 km, identical Pole grids) and that every Radar place lies inside the country it names. 5 Dec result: 0 repeats; the only geography flags are Hong Kong, Faroes, Melilla, Krakatoa and Bora Bora (separate or tiny shapes on the map, data correct).
- **Radar map and circles (8 Dec, chat 7):** owner found the map too rough and the circles too big (Tight covered most of Greece). Now Wide 800 km / Medium 300 km / Tight 100 km (points unchanged), map rebuilt from Natural Earth 1:10m with `dev/build/mkmap3.mjs` (one path per country, compact relative paths, ~566 KB, ~216 KB gzipped), zoom up to 40× (`ZMAX` in radar.js), dots stay the same size on screen at any zoom. `shapes.mjs` now uses the same 1:10m data. Fixed an old bug there: the country Georgia had the US state's outline (US states now only for targets asked as "X (US state)"). Full check 8 Dec: all 146 country/state targets have their marked centre inside the right outline, outline areas match; 800 targets in 160 days, 0 repeats; geography flags now only Hong Kong, Faroes, Krakatoa, Baikonur (separate or tiny shapes, data correct). Somalia (Somaliland separate) and Morocco (part of Western Sahara) follow Natural Earth, unchanged. Tool folder needs `world-atlas us-atlas topojson-client topojson-simplify d3-geo`. Private preview of 3 days (#101, #115, #128): https://claude.ai/artifact/3V4i5XomBwWqR3gi45aFUw (slug `141d635e-dcac-4e42-b0c1-e1f3f8e20654`; dayN.html sets `window.PREVIEW_DAY`, which only the preview's copy of kit.js reads).
- **Radar country scoring (5 Dec, chat 4b):** countries and US states score on their real outline (`data/radarshapes.json`, made by `dev/build/shapes.mjs` from the same simplified Natural Earth / US Atlas data as the map). Caught = trap centre inside or trap within its radius of the border; near miss = within twice the radius. **Rerun `shapes.mjs` whenever `modes.js` is rerun** (it reads the country targets from radar.json).
- **Scenes (chat 4b):** Pit Board has a pit lane with a crew stickman holding the board pole, garages, heat glow and sparks; Radar Trap has a radar bezel, corner brackets, live lat/lon HUD and a speed-camera flash on a catch; Time Trial has a grandstand, a car that drives along the road with the clock and one sector light per placed event; Pole Position has a grandstand, kerbs, a start gantry whose lights come on as the grid fills and top-down F1 cars.
- **Difficulty (6 Dec):** badge on every hub card and game page: Easy Red Flag; Medium Staircase, Pit Board, Radar Trap, Pole Position; Hard Brake Point, Time Trial (inline-styled `lvlchip` / `li.lvl`).
- **Plain wording (6 Dec):** owner found jargon confusing. Pit Board has no stickman or pit lane; it says Question 1 of 3, Guess 1, "Counts if within…", and the button says Guess. Progress rows are labelled (Questions / Places / Grids). Keep new UI text this plain.
- **Answer list for the owner (all 7 modes):** `node dev/tests/export_bp.js 8 168 /tmp/bp.json && node dev/tests/export_qa.js /tmp/bp.json qa.json`, then publish `qa.json` plus `dev/tests/qa_page.html` (as index.html) to the private artifact https://claude.ai/artifact/3nRB8NNfeSZ5N3L6ShhqvV (slug `1689a525-37b3-48bd-a598-89a1a6c8cafe`): Covers 6 Dec 2026 to 15 May 2027 by calendar date; notes mark where Staircase (10 puzzles) and Red Flag (27 days) start repeating. **Next content job: more Staircase puzzles and Red Flag days for January onwards.** Re-export and republish after any content change.
- **UI checks:** `node dev/tests/ui/cdp.js "file:///<repo>/<mode>.html?preview=1" 1100 900 0 dev/tests/ui/{pit,radar,time,pole}.js` (Chrome now runs with `--allow-file-access-from-files`, so no local server is needed). Screens go to /tmp/shots.
- **Still to do:** set launch dates, add the new pages to the private preview artifact if the owner wants to try them there, owner review of the content, deploy (still `[skip netlify]`).

## Content refresh, chess and sudoku (6 Dec 2026, chat 5)
- **Owner's top priority:** unique, correct, non-repeating content every day. Never ship a mode that repeats within its window.
- **Staircase:** `node dev/build/stairs.js 100` keeps the 10 hand-made puzzles and generates puzzles 11–100 (to 14 Mar 2027) from checked data and complete hand lists (capitals, country by capital/city/landmark, US states and postal codes, region capitals, elements, Pokédex, retired champions' title counts, famous creators, moons, Roman numerals, currency and airport codes, single-fact numbers, complete "name a…" lists). No question or entity twice; same text answer not within 12 days; ambiguous city names and multi-capital countries excluded. Pools left after day 100 are small at step 8: adding days needs new sources. Check: `node dev/tests/stair.js`.
- **Red Flag:** `node dev/build/redflag_gen.js 100` keeps days 1–27 and generates 28–100 from the modes.js pools (`module.exports` of modes.js): comparisons only with big gaps (fake = reversed), exact years (fake shifted 4–15 years), rounded figures (fake off 35%+). Comparison items can return after 14 days; exact facts never repeat. Check: `node dev/tests/redflag.js`.
- **Brake Point:** removed 5 junk category rows from `data/emmy.json` ("Best Dramatic Series – …"). Scan for similar junk if other odd answers are reported.
- **Daily chess** (`chess.html`, `js/chess.js`, gold, `rlchess1:`): mate in 2, `data/chess.json` from `dev/build/chessgen.js` (run from a folder with `chess.js@1` installed; several seeds in parallel) + `dev/build/chesspack.js`. Each day stores legal moves, key, Black's toughest reply and the mates, so the page has no engine. Check with `node dev/tests/puzzles.js` (replays every puzzle with chess.js). 170 puzzles from 7 Dec 2026 (to late May 2027). The UI test `dev/tests/ui/chess.js` plays the previewed day.
- **Daily sudoku** (`sudoku.html`, `js/sudoku.js`, pink, `rlsudoku1:`): `node dev/build/sudoku.js 160`, 28–29 givens, one solution, singles-only logic. Notes, undo, keyboard, clock.
- **Home page:** "Daily puzzles" pills (Chess, Sudoku) in the top-right corner with a ✓ when solved.
- **Answer page:** `export_qa.js` now also has Chess and Sudoku tabs.

### Launch (6 Dec 2026, chat 6)
- **Launch day 7 Dec 2026:** every mode's `start` is 2026-12-07 (Staircase and Red Flag #1 = 7 Dec, content to 16 Mar 2027). Red Flag days 25 and 27 were swapped so the New Year set stays on 31 Dec.
- **Brake Point frozen through day 17 (15 Dec).** New tool `dev/tests/addfreeze.js a b '{"day:lapIndex":{"t":tid,"R":limit}}'` appends days and never rewrites frozen ones (the old `mkfreeze.js` regenerates days 3–10: don't use it). Check with the frozen-lap test in the chat log or by comparing `export_bp.js` output. Day 11 lap 4 → Belgian provinces and day 13 lap 3 → Canadian provinces, to avoid US-state laps on four days out of six. An override's R must be a limit the template can produce, or the lap silently falls back.
- Brake Point fixes: Facebook ad removed from `ytvid`; the YouTube video question no longer says "30"; `RL.fmtVs` shows a value that rounds to the limit with enough decimals (Ireland 74.9 in a "fewer than 75" lap); artist album questions read "a studio album by X".
- **Promo videos:** 7 vertical videos made in chat 6 with `dev/video/` (see its README); posting captions are in that chat.

### Variety + correctness audit, all modes (6 Dec 2026, chat 6)
- **Owner's rule:** a kind of question (Pokédex, elements, Bond, stadium seats…) may come back about once a week, never (almost) every day. Broad geography a bit more often.
- **Audit:** `node dev/tests/variety.js /tmp/st.json` (make the file with `STAIR_TYPES=/tmp/st.json node dev/build/stairs.js 100`). Lists every theme per mode with min/median gap and flags fast returns.
- **Builders now pick the kind first, then the item, with rest days:**
  - Staircase (`stairs.js`): `FAM(type, q)` + `REST` (default 5, capitals/where-is 3, elements 12…); lists and years split into sub-families; a step that runs out takes the longest-rested kind (only that step). Days 83–100 needed that a few times.
  - Pit Board (`modes.js` `buildPit`): kind = data set + question, rests `PIT_REST` = 7 days; no longer takes Time Trial facts. Result: every kind min gap 7.
  - Time Trial (`buildTime`): kind rests `TT_REST` = 6 days; plain films/video games skip a day; general categories (history, born, sport…) are free; max 1 event per family (games, film, TV, leaders, books, music) a day. Mid-April onwards the pool runs low and gaps shrink to ~3.
  - Red Flag (`redflag_gen.js`): kinds (specs) rest `RF_REST` = 3 days, sentence patterns 1 day; rounds use chip groups (Geography / Sport / Pop culture / Nature & science / History & culture / Mixed bag). Generated days are still formula-based: **more hand-written rounds is the real fix**.
- **Fixes:** Slovakia World Cups 9 → 1 (it double-counted Czechoslovakia); Russo films' director note; Tetris left out of sales comparisons (counts every version); Mario Kart 8 / Deluxe → Mario Kart 8; Athens and Beijing metro years left out (ambiguous); metro labels ("Tokyo metro"); five extra Harry Potter characters, Pokémon Red and Blue (copy of Red and Green), Mein Kampf and dataset items already covered by a hand-written event left out of Time Trial; visitor-number comparisons need a 1.7× gap.
- **Checked:** chess replayed with chess.js (170 OK), sudoku unique solutions (160 OK), all 800 Staircase answers read through, all Pit Board boards and Time Trial events read through, Red Flag sample. Antonelli 2026 F1 title, Widow's Bay 2026 comedy Emmy and Czechia's 2026 World Cup place confirmed online.

### Staircase variety fix (6 Dec 2026, later)
- Only puzzles 1–2 (already played) are hand-made; 3–100 come from `dev/build/stairs.js`.
- New hand-checked bank `dev/raw/stair_facts.js` (~890 questions in ~45 families: car codes, web endings, Olympic codes, NATO alphabet, rivers, landmarks, Olympic hosts, flags, food, word origins, myths, history, film/TV/book characters, games, tech, abbreviations, counts…).
- Every family has a rest period (`REST` in stairs.js), e.g. element questions 12 days, Pokédex 6, US states 5, capitals 1. One family per puzzle (counts: 2), no answer twice in a puzzle, letter answers not again within 12 days.
- Result: chemical-symbol style questions on about 7 of 98 days, 560 different question templates. UI check: `dev/tests/ui/climbok.js` plays the previewed day with correct answers.

## Odometer (built 13 December 2026, chat 8, not deployed yet)
- **Endless** mode at `/odometer` (`odometer.html`, `js/odometer.js`, `data/odometer.json`, coral accent `#ff5e7e`, storage `rlodo1:`). Hub card in a new "Endless" section above the daily modes.
- **Game:** a word; guess how many times the average person says it in their whole life on a log gauge (10 to 1M), rolling odometer reveal. Points 1000/800/500/250/100 at ≤1.25/1.6/2.5/5/10×; combo (≤2.5×) up to ×3; >10× costs one of 3 engines. **More or less**: pairs 2.5–300× apart, one mistake ends the run. Optional age (facts) and **Twitch chat** (anonymous read-only IRC websocket; chat median vs streamer). Twitch is described in privacy.html section 6. Twitch can't be tested from the container or the preview artifact (CSP blocks websockets): test on the live site.
- **Data (v2, 13 Dec later):** 10,031 words, all word forms count (eat/ate/eating), sources may differ up to 3.5×, see `dev/build/odometer/README.md`. Geometric mean of SUBTLEX-US and wordfreq (word + plural) × 438M lifetime words; dropped when sources differ >3×; film/news-inflated themes (police, war, royalty, fantasy, hospital, crime) removed via `drop_final.txt`. Data is CC BY-SA 4.0 (credited in the help dialog). Check: `node dev/tests/odometer.js`; UI: `dev/tests/ui/odo.js`.
- Private preview: https://claude.ai/artifact/JzSkR4uicJNU5ZcX7KXzf1 (slug `91b09ec5-eb53-4739-a40a-89fc09744a30`; Google Fonts instead of local fonts, links point to the live site, no GoatCounter).
- No 'once every N days' fact (owner: made no sense for some words). Word order is crypto-random per player; recent 4,000 words are skipped.

## One Track (branch music-demo, deploy preview only)
- 20 scenes x 3 songs in js/onetrack.js (SCENES), v2: bangers picked first (owner's taste: Bowie, No Doubt, Pet Shop Boys, New Order, Imbruglia, Springsteen, Chris Rea, Katy Perry, Tame Impala), 3 of equal strength per round, every genre 70s-20s. Photos: Unsplash film/analog shots, short film-still captions. Each scene: photo id `p`, caption, songs {t,a,y,v=YouTube id,s=start second}. CLIP = 18 s.
- Start times: lrclib synced timestamps from the version whose length matches the YouTube video (official videos often have intros), never the lyrics text. Uncertain: No Scrubs (video 33 s longer than any lrclib version), Heart of Glass (7 s), Driving Home for Christmas (TopPop clip, 3 s).
- Films: 10 scenes or all 20, crypto-random, recently seen scenes go to the back (rlone1:recent). Song order shuffled per scene.
- Twitch chat votes A/B/C (1/2/3), same anonymous read-only IRC as Odometer. Streamer-safe mode loads no audio.
- Before monetizing: talk to a lawyer about the music; YouTube embeds are allowed, but the player must stay visible.
- UI test: node dev/tests/ui/cdp.js "file://$PWD/onetrack.html" 420 900 0 dev/tests/ui/ot.js

## Keep Three (was Keep Six; branch music-demo, keepsix.html, deploy preview only)
- Owner's idea: every year = 12 songs (one per month), keep 3 (KEEP in js/keepsix.js; was 6 until 14 Dec, owner asked for 3). The year is one board (Jan-Jun top row, Jul-Dec bottom; 3 columns on phones), played left to right; upcoming months are hidden "?". Keep/Pass buttons sit on the current tile. Forced keeps when spots left = months left. When the spots are full the year still plays on ("Too late" / "Missed") so you hear what you missed; Next ▶ or Skip to the end. One Rewind per year (⟲ on a passed tile). End screen counts how many keeps were number ones. Twitch chat votes keep/pass. File names stay keepsix.* so links keep working.
- Years live in data/keepsix.json ({v, years:[{y, p?, m:[12 × {t,a,v,s,k,c,pk}]}]}); k 'peak' = peaked that month at #pk on chart c ('US' Hot 100 or 'UK' Official Chart), k 'in' = in that chart's top 10 that month. Older keys (n1, uk, still, xmas...) still render through TAG. The intro has a picker: decade (decades without data show "soon"), length (1 year / 3 years / whole decade) and start year, remembered in localStorage rlsix1:pick. Years without their own photo use a decade photo (DEC_P in js/keepsix.js).
- Done: 1970-2009 (40 years, 480 songs). Still to do: 2010-2026. 80s/90s have no decade photos yet (DEC_P falls back to the 2000s photos).
- How songs are picked (14 Dec, owner: "pick the most popular one that month"): all US + UK top-10 runs from Wikipedia's "List of Billboard Hot 100 top-ten singles in Y" and "List of UK top-ten singles in Y" (entry date, peak date, weeks). Each song gets today's popularity from the Deezer search rank (what people still play). Per year a greedy pass picks for each month the most popular song that was in a top 10 that month (peaking that month counts fully, only being in it counts 0.8), each song once per year, none from the year before. Re-entries/reissues are skipped (a run 2+ years after the song's first run, titles with '88 / 1988 / remix). If the winner has no playable video, the next one is taken; 9 months still have a slightly more popular song without a usable video (She - Aznavour 1974, Barry White 1975-1, America 1975-2, Let's Groove 1982-1, Get Down on It 1982-5, Luka 1987-9).
- Video check rules (window.__okCh in the browser session): the channel must contain an artist word, or be a label channel; a VEVO/Topic channel of ANOTHER artist is rejected (that is how Mariah's I'll Be There got into 1970 before). Short names like U2 are matched by channel prefix. Never run two __check calls at once (one shared player; results get swapped).
- Old pipeline (before 14 Dec, kept for reference): a #1 of the month, with 'climb' fallback (the next month's #1). Chart pipeline (2003+): per month the US Hot 100 #1 that first hit #1 that month (k n1), a UK #1 that never topped the US (k uk; preferred in Feb/May/Aug/Nov for variety), or a US #1 carried over (k still). YouTube ids from Wikidata P1651, each checked in the IFrame player (no error, 90-720 s, title has the song name, channel is VEVO / " - Topic" / the artist / a label). Gaps filled by WebSearch on youtube.com. Start = first repeated-lyric block (chorus) from lrclib timestamps, shifted by the video's intro length. Re-releases of old songs (e.g. Elvis 2005) skipped by hand. Tags: n1, still, back, uk, xmas, out, alb, climb.
- YouTube ids: mostly "Provided to YouTube" Topic uploads found with WebSearch restricted to youtube.com, plus a few official videos; all checked in the IFrame player (title, channel, duration, error 150). Start times from lrclib synced timestamps of the version whose length matches the video (lyrics text never used). Instrumentals (Frankenstein, The Hustle, Kashmir) and Free Bird's solo picked by structure.
- Playback always starts from the player's own click (Start / Keep / Pass / Next), per YouTube's policy against autoplay without user action. Ads later: OK on the side of the page (the game is the page's own value), never on or over the player.
- UI test (needs http for the fetch): python3 -m http.server 8765 & node dev/tests/ui/cdp.js "http://localhost:8765/keepsix.html" 900 1000 0 dev/tests/ui/k6.js
