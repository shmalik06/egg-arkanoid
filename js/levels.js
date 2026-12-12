// 100 levels = 39 shapes × 3 variants (solid / outline / lattice). Every level is unique and deterministic.
// Shape functions get physical-like coords: u in [-1.7, 1.7] (left→right), v in [-1, 1] (top→bottom).
// Add your own shape: push { name, f: (u, v) => boolean } or { name, art: ['#..#', ...] } into SHAPES.
// Hand-made levels: fill CUSTOM_LEVELS (see README).
const CUSTOM_LEVELS = {
  // 1: ['################', '#..G.........B.#'],   // '#' egg, 'G' gold, 'B' bomb, 'T' trap, 'R' reverse trap, '.' empty
};

const A = Math.abs, PI = Math.PI;
const SHAPES = [
  { name: 'Wall',        f: (u, v) => v < 0.35 },
  { name: 'Pyramid',     f: (u, v) => A(u) <= (v + 1) * 0.85 },
  { name: 'Funnel',      f: (u, v) => A(u) <= (1 - v) * 0.85 + 0.1 },
  { name: 'Circle',      f: (u, v) => u * u + v * v <= 1 },
  { name: 'Ring',        f: (u, v) => { const r = Math.hypot(u, v); return r <= 1 && r >= 0.5; } },
  { name: 'Diamond',     f: (u, v) => A(u) / 1.7 + A(v) <= 1 },
  { name: 'Heart',       f: (u, v) => { const x = u / 1.25, y = -v * 1.25 + 0.1; return Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y <= 0; } },
  { name: 'Star',        f: (u, v) => Math.hypot(u, v) <= 0.3 + 0.75 * A(Math.cos(2.5 * (Math.atan2(-v, u) - PI / 2))) },
  { name: 'Hourglass',   f: (u, v) => A(u) <= A(v) * 1.7 },
  { name: 'X',           f: (u, v) => A(A(u) / 1.7 - A(v)) <= 0.18 },
  { name: 'Plus',        f: (u, v) => A(u) <= 0.45 || A(v) <= 0.3 },
  { name: 'Waves',       f: (u, v) => A(v - Math.sin(u * 2.2) * 0.55) <= 0.38 },
  { name: 'Stripes',     f: (u, v) => (((u * 0.59 + v) * 3) % 1 + 1) % 1 < 0.55 },
  { name: 'Checker',     f: (u, v) => (Math.floor((u + 1.7) * 1.2) + Math.floor((v + 1) * 2.5)) % 2 === 0 },
  { name: 'Squares',     f: (u, v) => Math.floor(Math.max(A(u) / 1.7, A(v)) * 4.5) % 2 === 0 },
  { name: 'Spiral',      f: (u, v) => { const r = Math.hypot(u, v), a = Math.atan2(v, u) / (2 * PI); return r <= 1.05 && (((r * 2.2 - a) % 1) + 1) % 1 < 0.5; } },
  { name: 'Crown',       f: (u, v) => v > 0.25 || (v > -0.85 && v >= -0.85 + A(((u + 1.7) * 1.5 % 1) * 2 - 1) * 0.9) },
  { name: 'Arrow',       f: (u, v) => v < 0.1 ? A(u) <= (v + 1) * 0.75 : A(u) <= 0.4 },
  { name: 'Mushroom',    f: (u, v) => (v < 0.15 && u * u / 2.89 + (v + 0.1) * (v + 0.1) <= 0.85) || (A(u) <= 0.45 && v >= 0.1) },
  { name: 'Crescent',    f: (u, v) => u * u + v * v <= 1 && (u - 0.5) * (u - 0.5) + v * v > 0.6 },
  { name: 'Fish',        f: (u, v) => (u + 0.3) * (u + 0.3) / 1.4 + v * v / 0.45 <= 1 || (u > 0.9 && A(v) <= (u - 0.7) * 1.1) },
  { name: 'Butterfly',   f: (u, v) => (A(u) - 0.8) ** 2 / 0.5 + (v + 0.3) ** 2 / 0.35 <= 1 || (A(u) - 0.6) ** 2 / 0.3 + (v - 0.5) ** 2 / 0.18 <= 1 || A(u) <= 0.12 },
  { name: 'Flower',      f: (u, v) => Math.hypot(u, v) <= 0.35 + 0.65 * A(Math.cos(3 * Math.atan2(v, u))) },
  { name: 'Tree',        f: (u, v) => v < 0.6 ? A(u) <= ((v + 1) * 2.2 % 1) * 0.5 + (v + 1) * 0.35 : A(u) <= 0.22 },
  { name: 'House',       f: (u, v) => v >= -0.2 ? A(u) <= 1.1 : A(u) <= (v + 1) * 1.4 },
  { name: 'Castle',      f: (u, v) => (A(u) <= 1.5 && v >= -0.2) || (A(u) >= 0.9 && A(u) <= 1.5 && v >= -0.9 && (v > -0.6 || Math.floor((u + 2) * 3) % 2 === 0)) },
  { name: 'Rocket',      f: (u, v) => u * u / 0.25 + (v + 0.1) * (v + 0.1) / 0.85 <= 1 || (v > 0.1 && v < 0.85 && A(u) < 0.85 && A(u) > 0.3 && A(u) < (v - 0.1) * 1.4 + 0.35) },
  { name: 'Chevron',     f: (u, v) => A(v - (-A(u) * 0.55 + 0.35)) <= 0.3 },
  { name: 'Pac-Man',     f: (u, v) => u * u + v * v <= 1 && !(u > 0 && A(v) < u * 0.6) },
  { name: 'Smiley',      f: (u, v) => { const r = Math.hypot(u, v); return r <= 1 && !((A(u) - 0.4) ** 2 + (v + 0.3) ** 2 < 0.05) && !(r > 0.55 && r < 0.72 && v > 0.2); } },
  { name: 'Zigzag',      f: (u, v) => A(v - ((((u + 1.7) * 0.9) % 1) * 1.2 - 0.6)) <= 0.3 },
  { name: 'Bullseye',    f: (u, v) => { const r = Math.hypot(u, v); return r <= 1 && Math.floor(r * 5) % 2 === 0; } },
  { name: 'Frame',       f: (u, v) => Math.max(A(u) / 1.7, A(v)) >= 0.7 },
  { name: 'Sun',         f: (u, v) => { const r = Math.hypot(u, v); return r <= 0.5 || (r <= 1 && Math.cos(8 * Math.atan2(v, u)) > 0.3); } },
  { name: 'Wedge',       f: (u, v) => A(v) <= (u + 1.7) * 0.33 },
  { name: 'Dragon', art: [
    '#..............#', '##....####....##', '.###.######.###.', '..############..', '..##.######.##..', '..############..',
    '...##########...', '....########....', '....##.##.##....', '....#..##..#....', '.....#.##.#.....', '......#..#......'] },
  { name: 'Skull', art: [
    '....########....', '..############..', '.##############.', '.##############.', '.###..####..###.', '.###..####..###.',
    '.##############.', '..######.#####..', '...##########...', '....#.#..#.#....', '....#.#..#.#....', '....########....'] },
  { name: 'Invader', art: [
    '...#........#...', '....#......#....', '...##########...', '..###.####.###..', '.##############.', '.#.##########.#.',
    '.#.#........#.#.', '....##....##....'] },
  { name: 'Cat', art: [
    '.#............#.', '.##..........##.', '.###........###.', '.##############.', '.##############.', '.###..####..###.',
    '.##############.', '.######..######.', '..############..', '...##########...'] },
];

function mulberry32(a) {
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const countOn = g => g.reduce((s, row) => s + row.filter(Boolean).length, 0);

function shapeGrid(sh) {
  const R = CFG.ROWS, C = CFG.COLS, g = [];
  for (let r = 0; r < R; r++) { g[r] = []; for (let c = 0; c < C; c++) {
    g[r][c] = sh.art ? sh.art[r]?.[c] === '#' : !!sh.f((((c + 0.5) / C) * 2 - 1) * 1.7, ((r + 0.5) / R) * 2 - 1);
  } }
  return g;
}
function hollow(g) { // keep a 2-egg-thick outline
  const R = g.length, C = g[0].length;
  return g.map((row, r) => row.map((on, c) => {
    if (!on) return false;
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || rr >= R || cc >= C || !g[rr][cc]) return true; }
    return false;
  }));
}
const lattice = g => g.map((row, r) => row.map((on, c) => on && (r + 2 * c) % 5 !== 0));

function buildLevel(n) {
  const R = CFG.ROWS, C = CFG.COLS, rng = mulberry32(n * 7919 + 13);
  const L = SHAPES.length, si = (n - 1) % L, vi = Math.min(2, Math.floor((n - 1) / L)), sh = SHAPES[si];
  let on = shapeGrid(sh), forced = null;
  if (vi === 1) on = hollow(on); else if (vi === 2) on = lattice(on);
  if (vi > 0 && (countOn(on) < 55 || countOn(on) === countOn(shapeGrid(sh)))) { // too sparse: try the other variant, then an upside-down solid shape
    const alt = vi === 1 ? lattice(shapeGrid(sh)) : hollow(shapeGrid(sh));
    on = countOn(alt) >= 55 ? alt : shapeGrid(sh).slice().reverse();
  }
  if (CUSTOM_LEVELS[n]) {
    forced = CUSTOM_LEVELS[n].map(s => [...s.padEnd(C, '.')]);
    on = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => (forced[r]?.[c] || '.') !== '.'));
  }
  // colours: all 16 egg types on every level, laid out in one of 6 colour patterns
  const pal = [...Array(16).keys()];
  for (let i = 15; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pal[i], pal[j]] = [pal[j], pal[i]]; }
  const mode = (n + Math.floor(rng() * 6)) % 6, a = rng() * 6, b = rng() * 6, d = rng() * 6;
  const colour = (r, c) => {
    const u = (((c + 0.5) / C) * 2 - 1) * 1.7, v = ((r + 0.5) / R) * 2 - 1;
    switch (mode) {
      case 0: return pal[(r * 3 + c) % 16];
      case 1: return pal[Math.floor(rng() * 16)];
      case 2: return pal[Math.floor(Math.hypot(u, v) * 9) % 16];
      case 3: return pal[c % 16];
      case 4: return pal[(r * 2 + (c >> 3)) % 16];
      default: return pal[Math.floor(((Math.sin(c * 0.9 + a) + Math.sin(r * 0.8 + b) + Math.sin((c + r) * 0.5 + d)) / 3 + 1) / 2 * 15.99)];
    }
  };
  const cells = [];
  for (let r = 0; r < R; r++) { cells[r] = []; for (let c = 0; c < C; c++)
    cells[r][c] = on[r][c] ? { t: 'egg', e: colour(r, c), xhp: n >= 30 && rng() < (n - 20) / 160 ? 1 : 0 } : null; }

  const filled = () => { const o = []; cells.forEach((row, r) => row.forEach((x, c) => x && x.t === 'egg' && !x.guard && o.push([r, c]))); return o; };
  const pick = (list) => list.splice(Math.floor(rng() * list.length), 1)[0];
  // golden egg: one per level at a different place; from level 15 it is armored by 2-hit red eggs
  const guard = n >= CFG.GUARD_FROM_LEVEL;
  let cand = filled().filter(([r, c]) => !guard || (r >= 1 && r <= R - 2 && c >= 1 && c <= C - 2));
  if (!cand.length) cand = filled();
  const [gr, gc] = pick(cand); cells[gr][gc] = { t: 'gold' };
  if (guard) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const rr = gr + dr, cc = gc + dc; if ((dr || dc) && rr >= 0 && rr < R && cc >= 0 && cc < C) cells[rr][cc] = { t: 'egg', e: CFG.GUARD_EGG, guard: true };
  }
  // bombs and traps
  const place = (cnt, t) => { const pool = filled(); for (let i = 0; i < cnt && pool.length > 12; i++) { const [r, c] = pick(pool); cells[r][c] = { t }; } };
  place(3 + Math.floor(n / 15), 'bomb');
  if (n >= 3) place(Math.min(7, 1 + Math.floor(n / 15)), 'trap');
  if (n >= 12) place(Math.min(5, 1 + Math.floor(n / 30)), 'trapR');
  if (forced) forced.forEach((row, r) => row.forEach((ch, c) => { const t = { G: 'gold', B: 'bomb', T: 'trap', R: 'trapR' }[ch]; if (t && r < R && c < C) cells[r][c] = { t }; }));
  return { n, name: sh.name, speed: Math.min(CFG.MAX_SPEED, CFG.BASE_SPEED + n * CFG.SPEED_PER_LEVEL), cells };
}
