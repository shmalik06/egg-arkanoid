// ===== GAME SETTINGS / НАСТРОЙКИ ИГРЫ — edit here / меняйте здесь =====
const CFG = {
  W: 800, H: 700,
  COLS: 16, ROWS: 12, MAXROW: 13,          // egg grid / сетка яиц (MAXROW — нижний предел при опускании)
  CW: 46, CH: 36, X0: 32, Y0: 24,
  LIVES: 5, LIFE_EVERY: 10, LIFE_BONUS: 2, MAX_LEVEL: 100,
  PADDLE: [90, 140, 200],                  // narrow / medium / large
  PADDLE_H: 16, PADDLE_Y: 650, PADDLE_SPEED: 14,
  BALL_R: 7, BASE_SPEED: 7, SPEED_PER_LEVEL: 0.0202, MAX_SPEED: 9, SPEED_CAP: 11,   // 7 on level 1 → 9 on level 100
  DROP_CHANCE: 0.5,                        // default chance an egg triggers its bonus / шанс бонуса
  GUARD_FROM_LEVEL: 15, GUARD_EGG: 1,      // from this level gold egg is surrounded by armored (2-hit) red eggs
  LINE_MIN: 5,                             // N same-colour eggs in a line explode together
  DESCEND_EVERY: 5000, DESCEND_TIME: 20000,
  VOLUME_DEFAULT: 0.7,                     // default master volume (player can change it with the slider)
  MUSIC_LEVEL: 0.5,                        // music loudness relative to master
  LB_SIZE: 100,
  // Global leaderboard (optional, see README) / Общая таблица лидеров (см. README)
  REMOTE_LB: null,
};

// 16 egg colours. b = bonus id (see BONUSES), hp = hits to break, ch = bonus chance (default CFG.DROP_CHANCE)
const EGGS = [
  { hp: 1, pts: 100, b: 'bomb',       c: '#cfcfd6' },
  { hp: 1, pts: 100, b: 'grow',       c: '#b5532b' },
  { hp: 1, pts: 150, b: 'multi',      c: '#5a35b0' },
  { hp: 1, pts: 100, b: 'colorclear', c: '#d89a24', ch: 0.4 },
  { hp: 1, pts: 100, b: 'slow',       c: '#c8742f' },
  { hp: 1, pts: 120, b: 'shield',     c: '#a97fb5' },
  { hp: 1, pts: 150, b: 'sticky',     c: '#d0cfd8' },
  { hp: 1, pts: 100, b: 'row',        c: '#d6d3d8' },
  { hp: 1, pts: 100, b: 'addeggs',    c: '#d9cfa5', ch: 0.25 },
  { hp: 1, pts: 100, b: 'fast',       c: '#8aa6c0' },
  { hp: 2, pts: 180, b: 'descend',    c: '#2b57a6', ch: 0.25 },
  { hp: 2, pts: 200, b: 'life',       c: '#7a4a52', ch: 0.07 },
  { hp: 1, pts: 180, b: 'fire',       c: '#d8a028' },
  { hp: 2, pts: 250, b: 'meteors',    c: '#2f55a8' },
  { hp: 2, pts: 200, b: 'x2',         c: '#3b3560' },
  { hp: 3, pts: 250, b: 'column',     c: '#2f9a5a' },
];

// kind: 'cap' = falling capsule you catch, 'inst' = instant effect. dur in ms. bad = harmful.
const BONUSES = {
  bomb:       { icon: '💣', color: '#ff8a65', kind: 'inst' },
  grow:       { icon: '⬌', color: '#4fc3f7', kind: 'cap' },
  multi:      { icon: '✶', color: '#ba68c8', kind: 'cap' },
  colorclear: { icon: '🎨', color: '#ffd54f', kind: 'inst' },
  slow:       { icon: '🐢', color: '#81c784', kind: 'cap', dur: 10000 },
  shield:     { icon: '🛡', color: '#90caf9', kind: 'cap' },
  sticky:     { icon: '🧲', color: '#f06292', kind: 'cap', dur: 15000 },
  row:        { icon: '↔', color: '#ffee58', kind: 'inst' },
  addeggs:    { icon: '🥚', color: '#b0bec5', kind: 'inst', bad: true },
  fast:       { icon: '⚡', color: '#ffb74d', kind: 'cap', dur: 10000 },
  descend:    { icon: '⬇', color: '#ef5350', kind: 'inst', bad: true },
  life:       { icon: '❤', color: '#ef5350', kind: 'cap' },
  fire:       { icon: '🔥', color: '#ff7043', kind: 'cap', dur: 8000 },
  meteors:    { icon: '☄', color: '#ce93d8', kind: 'inst' },
  x2:         { icon: '×2', color: '#fff176', kind: 'cap', dur: 15000 },
  column:     { icon: '↕', color: '#80deea', kind: 'inst' },
  gold:       { icon: '👑', color: '#ffca28', kind: 'inst' },
};
