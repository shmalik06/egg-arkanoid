// Sound / Звук. SFX are synthesized (Web Audio). Music = playlist from js/playlist.js (assets/music/*.mp3);
// if the playlist is empty a simple generated tune is used instead.
const Sound = (() => {
  const KEY = 'eggArkanoid.muted';
  let vol = CFG.VOLUME_DEFAULT, ac = null, master, sfx, mus, noiseBuf, muted = false, timer = null, nextT = 0, step = 0, el = null, errors = 0, idx = -1, order = [];
  const playlist = (typeof PLAYLIST !== 'undefined' && Array.isArray(PLAYLIST)) ? PLAYLIST : [], trackListeners = [];
  const trackName = p => decodeURIComponent(p.split('/').pop()).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  function nextTrack() {
    if (!playlist.length) return;
    if (idx < 0 || idx >= order.length - 1) { // (re)shuffle the whole list
      order = playlist.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      idx = -1;
    }
    const path = playlist[order[++idx]];
    el.src = encodeURI(path); el.play().catch(() => {});
    trackListeners.forEach(f => f(trackName(path)));
  }
  try { muted = localStorage.getItem(KEY) === '1'; const v = parseFloat(localStorage.getItem('eggArkanoid.volume')); if (v >= 0 && v <= 1) vol = v; } catch (e) {}
  const masterGain = () => muted ? 0 : vol / 0.7;
  const listeners = [], lastPlay = {};
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function ensure() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
      ac = new A(); master = ac.createGain(); master.gain.value = masterGain(); master.connect(ac.destination);
      sfx = ac.createGain(); sfx.gain.value = 0.5; sfx.connect(master);
      mus = ac.createGain(); mus.gain.value = 0.14; mus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  function tone(f, t, d, type = 'sine', vol = 0.4, dest = sfx, slide = 1) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.03);
  }
  function noise(t, d, vol, freq) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(sfx); s.start(t); s.stop(t + d);
  }
  const arp = (notes, t, gap, type, vol) => notes.forEach((n, i) => tone(n, t + i * gap, 0.16, type, vol));

  // ---- звуковые эффекты (имя -> функция) ----
  const SFX = {
    launch: t => tone(400, t, 0.12, 'sine', 0.3, sfx, 2),
    paddle: t => tone(220, t, 0.09, 'triangle', 0.5, sfx, 1.6),
    wall:   t => tone(170, t, 0.05, 'sine', 0.22),
    hit:    t => tone(420, t, 0.07, 'square', 0.15, sfx, 0.7),
    break:  t => { noise(t, 0.16, 0.5, 2200); tone(520, t, 0.13, 'triangle', 0.35, sfx, 1.8); },
    bomb:   t => { noise(t, 0.7, 0.9, 500); tone(100, t, 0.5, 'sawtooth', 0.5, sfx, 0.3); },
    trap:   t => { tone(300, t, 0.35, 'sawtooth', 0.35, sfx, 0.4); tone(150, t + 0.12, 0.3, 'square', 0.25, sfx, 0.5); },
    bonus:  t => arp([523, 659, 784], t, 0.07, 'triangle', 0.35),
    gold:   t => arp([659, 784, 988, 1319, 1568], t, 0.08, 'sine', 0.4),
    lose:   t => { tone(392, t, 0.4, 'sawtooth', 0.3, sfx, 0.5); tone(196, t + 0.2, 0.5, 'sawtooth', 0.3, sfx, 0.5); },
    win:    t => arp([523, 659, 784, 1047, 1319], t, 0.1, 'triangle', 0.4),
    combo:  t => arp([392, 523, 659, 784], t, 0.05, 'square', 0.18),
    zap:    t => { tone(900, t, 0.25, 'sawtooth', 0.25, sfx, 0.25); noise(t, 0.2, 0.25, 3000); },
    descend:t => tone(260, t, 0.4, 'square', 0.25, sfx, 0.5),
    over:   t => arp([330, 262, 196, 131], t, 0.25, 'sawtooth', 0.3),
  };
  const MIN_GAP = { wall: 0.05, hit: 0.04, break: 0.03, paddle: 0.05 };

  // ---- фоновая музыка: Am – F – C – G, арпеджио + бас + пэд ----
  const CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], BPM = 84;
  function schedule() {
    while (nextT < ac.currentTime + 0.5) {
      const bar = Math.floor(step / 8) % 4, i = step % 8, ch = CH[bar];
      if (i === 0) { tone(hz(ch[0] - 24), nextT, 2.6, 'sine', 0.9, mus); ch.forEach(n => tone(hz(n), nextT, 2.6, 'triangle', 0.18, mus)); }
      if (Math.random() > 0.15) tone(hz(ch[[0, 1, 2, 1, 2, 1, 2, 1][i]] + (Math.random() < 0.2 ? 24 : 12)), nextT, 0.4, 'triangle', 0.35, mus);
      nextT += 30 / BPM * 2 / 2; step++; // восьмая нота
    }
  }

  const api = {
    play(name) {
      if (muted || !ensure() || !SFX[name]) return;
      const now = ac.currentTime, gap = MIN_GAP[name] || 0;
      if (lastPlay[name] && now - lastPlay[name] < gap) return; lastPlay[name] = now;
      SFX[name](now);
    },
    startMusic() {
      if (playlist.length) {
        if (!el) {
          el = new Audio(); el.volume = vol * CFG.MUSIC_LEVEL; el.muted = muted; el.preload = 'auto';
          el.addEventListener('ended', () => nextTrack());
          el.addEventListener('error', () => { if (++errors < playlist.length) nextTrack(); });
          nextTrack();
        } else if (el.paused) el.play().catch(() => {});
        return;
      }
      if (!ensure()) return;
      if (timer) return;
      nextT = ac.currentTime + 0.1; step = 0; timer = setInterval(schedule, 150); schedule();
    },
    next() { if (el) nextTrack(); },
    pause() { if (el) el.pause(); if (ac) ac.suspend(); },
    resume() { if (ac) ac.resume(); if (el && el.paused) el.play().catch(() => {}); },
    onTrack(f) { trackListeners.push(f); },
    toggle() {
      muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {}
      if (ac) master.gain.value = masterGain(); if (el) el.muted = muted;
      if (!muted) api.startMusic();
      listeners.forEach(f => f(muted));
    },
    isMuted: () => muted,
    getVolume: () => vol,
    setVolume(v) { vol = Math.max(0, Math.min(1, v)); try { localStorage.setItem('eggArkanoid.volume', vol); } catch (e) {} if (ac) master.gain.value = masterGain(); if (el) el.volume = vol * CFG.MUSIC_LEVEL; },
    isPlaying: () => playlist.length ? !!(el && !el.paused) : !!(ac && ac.state === 'running' && timer),
    onChange: f => listeners.push(f),
  };
  addEventListener('keydown', e => { if (e.target && e.target.type === 'text') return; if (e.code === 'KeyM') api.toggle(); if (e.code === 'KeyN') api.next(); });
  return api;
})();
