# Promo videos (Dec 2026, chat 6)
Vertical 1080×1920 promo videos made from real gameplay of the local site files.
- `rec.js <url> <outDir> <script> [dayOffset]`: records a phone-sized headless Chrome (405×720 at 2.667×), real taps with a visible touch dot, human-speed typing, clock moved forward `dayOffset` days (so videos show future days, not launch week). Writes `clip.mp4` + `marks.json` (named moments).
- `scripts/*.js`: one gameplay script per mode (Staircase day 48, Red Flag 24, Brake Point day 60 = offset 52, Radar 60, Pole 50, Pit Board 55, Time Trial / chess / sudoku 60).
  Record: `node dev/video/rec.js "file://$PWD/staircase.html" /tmp/v/stair dev/video/scripts/stair.js 48` (paths in compose.py expect /tmp/v/<name>).
- `compose.py [video ids]`: cuts the clips, adds the hook, captions (times in clip seconds, use marks.json), the redlinetrivia.com pill and an end card; renders overlays with `shoot.js`. Output: `/home/claude/vid/out/Redline Trivia N name.mp4` (adjust OUT/OV paths). No music on purpose; a silent audio track so platforms accept the upload.
- Result captions must start when the game reveals the result, never before.

## Frame-exact recorder (Dec 2026, chat 7): use this for smooth videos
The screencast recorder above can stutter (Chrome drops and repeats frames when busy). `vrec.mjs` cannot:
`vshim.js` puts every frame on a virtual clock (timers, rAF, Date, CSS animations and transitions, smooth scroll), and the
recorder moves it exactly 1/60 s per screenshot.
- `director.html`: the 1080×1920 frame. The real game pages run in phone iframes (405×600), with the caption bar,
  hook card, redlinetrivia.com pill and end card around them.
- `node dev/video/vrec.mjs dev/video/tiktok1.mjs /home/claude/vid/tt1 [stills]`: prep (off camera), then one mp4
  per scene in the out folder plus `list.txt`. `stills` saves only the frames marked with `still()` (about 15 s run).
  Full render ≈ 11 s per second of video. Then join with concat `-c copy` and add a silent AAC track.
- `tiktok1.mjs`: the 38 s TikTok promo (hook, all 9 games, end card).
