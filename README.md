# 🥚 Egg Arkanoid / Яичный арканоид

Browser arkanoid: 100 levels, 16 egg colours (each with its own bonus), bombs, traps, an armored golden egg, a different constellation background on every level, music playlist, EN/RU, top‑100 leaderboard.
Plain HTML/CSS/JS — no build step, no dependencies.

## Run / Запуск
Open `index.html` in a browser (or `python3 -m http.server` → http://localhost:8000).

## Publish on GitHub Pages
1. Create a repo and push all files (`git init && git add . && git commit -m "init" && git push`).
2. Settings → Pages → Source: `Deploy from a branch`, branch `main`, folder `/ (root)`.
3. Your game: `https://YOUR-NAME.github.io/REPO/`.
(The repo is ~50 MB, mostly music — fine for GitHub, but make sure you have the rights to the tracks you publish.)

## Controls
← → move · Space launch · P/Esc pause · M sound · N next track · volume slider and EN/RU button (bottom right) · mouse/touch also work. The controls are shown in the main menu (edit `c_*` texts in `js/i18n.js`).

## Screen & mobile
The top bar (pause, fullscreen, language, next track, mute, volume + score/level/lives) sits above the game. On phones and tablets the field adapts to the screen (portrait = taller field, landscape = wider field); on desktop it stays 800×700. Ball speed: 7 on level 1 → 9 on level 100 (`BASE_SPEED`, `MAX_SPEED` in `js/config.js`); the Fast‑ball bonus adds 15 %.

## Publishing an update without breaking players
Players keep their saved scores/settings (browser storage keys are unchanged). Because browsers cache files, **raise the `?v=N` number** on every `<script>`/`<link>` in `index.html` each time you publish (e.g. `?v=3` → `?v=4`) so everybody loads the new files together.

## Rules & bonuses
Every level has all 16 egg colours in a different figure (pyramid, circle, heart, dragon, skull…). Breaking an egg may trigger **its colour's bonus**:

| Egg # | Bonus | Type |
|---|---|---|
| 1 | Bomb (3×3 blast) | instant |
| 2 | Wider paddle | capsule |
| 3 | Multiball (+2 balls) | capsule |
| 4 | Colour wipe — all eggs of one colour vanish | instant |
| 5 | Slow ball (10 s) | capsule |
| 6 | Shield (bottom barrier, ball speeds up while it is active) | capsule |
| 7 | Sticky paddle (15 s) | capsule |
| 8 | Row blast | instant |
| 9 | Extra eggs of another colour (bad) | instant |
| 10 | Fast ball (10 s) | capsule |
| 11 | Eggs descend one row every 5 s for 20 s (bad) | instant |
| 12 | +1 life (rare) | capsule |
| 13 | Fireball (8 s) | capsule |
| 14 | Meteor shower (6 random eggs) | instant |
| 15 | Score ×2 (15 s) | capsule |
| 16 | Column blast | instant |

Also: **5+ same‑colour eggs in a straight line explode together** when one is broken. **Golden egg** (one per level, always in a new place): mega blast (5×5), large paddle, random strong bonus, +1000. From level 15 it is **armored by red eggs** that need 2 hits. **Traps** ☠ shrink the paddle; ⇄ reverses controls for 6 s. Bombs 💣 blast 3×3 and chain.
5 lives, +2 lives after every 10th level.

## Project structure
| Path | What |
|---|---|
| `js/config.js` | all numbers: speed, lives, grid, **EGGS** (hp/points/bonus/chance), **BONUSES** |
| `js/levels.js` | `SHAPES` (add figures), variants, colour patterns, `CUSTOM_LEVELS` |
| `js/game.js` | engine: physics, bonuses (`instant`, `applyBonus`), drawing |
| `js/i18n.js` | translations (English default, Russian) — add a language by adding a block |
| `js/audio.js`, `js/playlist.js` | sound effects (synthesized) + music player |
| `js/leaderboard.js`, `js/main.js`, `index.html`, `css/` | leaderboard and UI |
| `assets/eggs/` | egg images · `assets/bg/1.jpg … 100.jpg` — level backgrounds |
| `assets/music/` | music files · `tools/update_playlist.py` — rebuilds the playlist |

## Backgrounds
Level N uses `assets/bg/N.jpg` (800×800 works best, bottom edge stays visible). Replace the file to change it.

## Music: add / remove tracks
Drop `.mp3/.ogg/.m4a/.wav` files into `assets/music/` (or delete some), then run
`python3 tools/update_playlist.py` — it rewrites `js/playlist.js` (you can also edit that file by hand). Music starts as soon as the page opens (if the browser blocks autoplay, it starts on the first click/key press). Tracks play shuffled; **N** skips, **M** mutes. If the playlist is empty a simple generated tune plays.
Tip: ~80 kbps mp3 keeps the repository small (`ffmpeg -i in.wav -b:a 80k out.mp3`).

## Languages
Default is English; the EN/RU button switches and remembers the choice. Edit texts in `js/i18n.js`.

## Leaderboard
By default it is stored in the player's browser (localStorage) — GitHub Pages has no server. For a shared top‑100 set `REMOTE_LB: { url: 'https://your-server/leaderboard' }` in `js/config.js` (GET → array of `{name, score, level}`, POST → one new entry). Validate scores on the server.

## Ideas
New bonus: add to `BONUSES` + `EGGS[i].b` + `applyBonus`/`instant` · new figure: push into `SHAPES` · custom level: `CUSTOM_LEVELS`.
