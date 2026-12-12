// UI glue: menu, game over, leaderboard, language, sound buttons
const $ = id => document.getElementById(id);
const show = id => ['menu', 'over', 'board'].forEach(x => $(x).classList.toggle('hidden', x !== id));
let lastResult = null, started = false;

async function renderBoard(highlight) {
  const list = await LB.get(), body = $('lb-body'); body.innerHTML = '';
  if (!list.length) { body.innerHTML = `<tr><td colspan="4">${t('empty')}</td></tr>`; return; }
  list.forEach((e, i) => {
    const tr = document.createElement('tr'); if (highlight && e.date === highlight.date) tr.className = 'me';
    [i + 1, e.name, e.score, e.level].forEach(v => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
    body.appendChild(tr);
  });
}
const startGame = () => { show(null); Game.start(); };

Game.onGameOver(res => {
  lastResult = res;
  $('over-title').textContent = res.win ? t('overWin') : t('overTitle');
  $('over-score').textContent = t('overScore', res.score, res.level);
  $('nick').value = localStorage.getItem('eggArkanoid.nick') || '';
  show('over'); $('nick').focus();
});
$('btn-play').onclick = startGame;
$('lb-play').onclick = startGame;
$('btn-board').onclick = async () => { await renderBoard(); show('board'); };
$('btn-back').onclick = () => show('menu');
$('btn-skip').onclick = () => { Game.stop(); show('menu'); };
$('form-save').onsubmit = async e => {
  e.preventDefault();
  localStorage.setItem('eggArkanoid.nick', $('nick').value);
  const entry = await LB.add($('nick').value, lastResult.score, lastResult.level);
  Game.stop(); await renderBoard(entry); show('board');
};

// language
const syncLang = () => { $('btn-lang').textContent = LANG.toUpperCase(); };
$('btn-lang').onclick = () => { const k = Object.keys(I18N); setLang(k[(k.indexOf(LANG) + 1) % k.length]); syncLang(); $('btn-lang').blur(); };
applyLang(); syncLang();

// sound
const syncMute = m => { $('btn-mute').textContent = m ? '🔇' : '🔊'; };
syncMute(Sound.isMuted()); Sound.onChange(syncMute);
$('btn-mute').onclick = () => { Sound.toggle(); $('btn-mute').blur(); };
$('btn-next').onclick = () => { Sound.startMusic(); Sound.next(); $('btn-next').blur(); };
let npTimer; Sound.onTrack(name => { const el = $('now-playing'); el.textContent = '♪ ' + name; el.classList.add('show'); clearTimeout(npTimer); npTimer = setTimeout(() => el.classList.remove('show'), 5000); });
// volume slider (blur afterwards so the arrow keys keep moving the paddle)
const vol = $('vol'); vol.value = Math.round(Sound.getVolume() * 100);
vol.oninput = () => { Sound.setVolume(vol.value / 100); };
vol.onchange = vol.onpointerup = () => vol.blur();
// music starts right away; if the browser blocks autoplay it starts on the very first click / key / touch
const GESTURES = ['pointerdown', 'keydown', 'touchstart', 'click'];
const unlock = () => { Sound.startMusic(); setTimeout(() => { if (Sound.isPlaying()) GESTURES.forEach(ev => removeEventListener(ev, unlock)); }, 300); };
GESTURES.forEach(ev => addEventListener(ev, unlock));
Sound.startMusic();
Game.draw();
