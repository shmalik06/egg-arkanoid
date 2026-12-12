// Translations. Default language: English. Add a language = add a block here + a button label in main.js.
const I18N = {
  en: {
    title: 'Egg Arkanoid', desc: 'Bounce the ball with your paddle and smash the eggs.<br>100 levels · 16 egg bonuses · bombs · traps · golden egg',
    hint: '← → move · Space launch · P pause · M sound · N next track',
    k_drag: 'Drag', k_tap: 'Tap', tipPause: 'Pause', tipFull: 'Fullscreen', rotate: '📱↻ Rotate your phone for a bigger game',
    k_or: 'or', k_mouse: 'Mouse', k_click: 'Click',
    c_title: 'Controls', c_move: 'Move paddle', c_launch: 'Launch ball', c_pause: 'Pause', c_sound: 'Sound on/off', c_next: 'Next track', c_touch: 'Mouse / touch', c_touchd: 'Drag to move · tap to launch', tipVol: 'Volume',
    pressTouch: 'Tap to launch the ball',
    play: 'Play', board: 'Leaderboard', overTitle: 'Game over', overWin: '🏆 You cleared all 100 levels!', overScore: 'Score: {0} · Level: {1}',
    nick: 'Your nickname', save: 'Save score', skip: 'Menu without saving', boardTitle: '🏆 Top 100 players',
    thPlayer: 'Player', thScore: 'Score', thLevel: 'Level', empty: 'Empty so far — be the first!', back: 'Menu',
    hudScore: 'Score: {0}', hudLevel: 'Level {0}/{1}', press: 'Press Space to launch the ball', paused: 'PAUSED',
    level: 'Level {0}', cleared: 'Level cleared!', victory: 'VICTORY!', extraLives: '+{0} lives!',
    t_narrow: 'Trap! Paddle shrunk', t_rev: 'Trap! Controls reversed', combo: 'Line combo!',
    tipMute: 'Sound on/off (M)', tipNext: 'Next track (N)', tipLang: 'Language',
    b_bomb: 'Bomb!', b_grow: 'Wider paddle', b_multi: 'Multiball!', b_colorclear: 'Colour wipe!', b_slow: 'Slow ball',
    b_shield: 'Shield! Ball speeds up', b_sticky: 'Sticky paddle', b_row: 'Row blast!', b_addeggs: 'Extra eggs!', b_fast: 'Fast ball',
    b_descend: 'Eggs are falling!', b_life: '+1 life!', b_fire: 'Fireball!', b_meteors: 'Meteor shower!', b_x2: 'Score ×2', b_column: 'Column blast!',
    b_gold: 'GOLDEN EGG! Mega blast',
  },
  ru: {
    title: 'Яичный арканоид', desc: 'Отбивайте шар платформой и разбивайте яйца.<br>100 уровней · 16 бонусов · бомбы · ловушки · золотое яйцо',
    hint: '← → — платформа · Пробел — запуск · P — пауза · M — звук · N — след. трек',
    k_drag: 'Палец', k_tap: 'Тап', tipPause: 'Пауза', tipFull: 'Во весь экран', rotate: '📱↻ Поверните телефон — игра будет крупнее',
    k_or: 'или', k_mouse: 'Мышь', k_click: 'Клик',
    c_title: 'Управление', c_move: 'Двигать платформу', c_launch: 'Запуск шара', c_pause: 'Пауза', c_sound: 'Звук вкл/выкл', c_next: 'Следующий трек', c_touch: 'Мышь / касание', c_touchd: 'Двигайте и нажмите для запуска', tipVol: 'Громкость',
    pressTouch: 'Нажмите, чтобы запустить шар',
    play: 'Играть', board: 'Таблица лидеров', overTitle: 'Игра окончена', overWin: '🏆 Вы прошли все 100 уровней!', overScore: 'Очки: {0} · Уровень: {1}',
    nick: 'Ваш никнейм', save: 'Записать результат', skip: 'В меню без записи', boardTitle: '🏆 Топ-100 игроков',
    thPlayer: 'Игрок', thScore: 'Очки', thLevel: 'Уровень', empty: 'Пока пусто — станьте первым!', back: 'В меню',
    hudScore: 'Очки: {0}', hudLevel: 'Уровень {0}/{1}', press: 'Пробел — запустить шар', paused: 'ПАУЗА',
    level: 'Уровень {0}', cleared: 'Уровень пройден!', victory: 'ПОБЕДА!', extraLives: '+{0} жизни!',
    t_narrow: 'Ловушка! Платформа сузилась', t_rev: 'Ловушка! Управление наоборот', combo: 'Комбо-линия!',
    tipMute: 'Звук вкл/выкл (M)', tipNext: 'Следующий трек (N)', tipLang: 'Язык',
    b_bomb: 'Бомба!', b_grow: 'Платформа шире', b_multi: 'Три шара!', b_colorclear: 'Исчезновение цвета!', b_slow: 'Замедление',
    b_shield: 'Щит! Шар быстрее', b_sticky: 'Липкая платформа', b_row: 'Взрыв ряда!', b_addeggs: 'Новые яйца!', b_fast: 'Ускорение шара',
    b_descend: 'Яйца опускаются!', b_life: '+1 жизнь!', b_fire: 'Огненный шар!', b_meteors: 'Метеоритный дождь!', b_x2: 'Очки ×2', b_column: 'Взрыв колонки!',
    b_gold: 'ЗОЛОТОЕ ЯЙЦО! Мега-взрыв',
  },
};
let LANG = 'en';
try { const s = localStorage.getItem('eggArkanoid.lang'); if (s && I18N[s]) LANG = s; } catch (e) {}
function t(key, ...args) {
  let s = (I18N[LANG] && I18N[LANG][key]) ?? I18N.en[key] ?? key;
  args.forEach((v, i) => { s = s.split('{' + i + '}').join(v); });
  return s;
}
function applyLang() {
  document.documentElement.lang = LANG; document.title = t('title');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
}
function setLang(l) { if (!I18N[l]) return; LANG = l; try { localStorage.setItem('eggArkanoid.lang', l); } catch (e) {} applyLang(); }
