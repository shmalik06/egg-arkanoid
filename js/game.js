// Game engine: physics, bonuses, drawing. / Игровой движок.
const Game = (() => {
  const cv = document.getElementById('game'), ctx = cv.getContext('2d');
  cv.width = CFG.W; cv.height = CFG.H;
  const byId = id => document.getElementById(id);
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; // phone / tablet
  let PY = CFG.PADDLE_Y, scale = 1;
  const R = CFG.BALL_R, PH = CFG.PADDLE_H, FRAME_MS = 16.67;
  const fs = (px, minCss = 14) => Math.round(Math.max(px, minCss / scale)); // keeps canvas text readable on small screens
  const img = s => { const i = new Image(); i.src = s; return i; };
  const eggImgs = EGGS.map((_, i) => img(`assets/eggs/egg${String(i + 1).padStart(2, '0')}.png`));
  const goldImg = img('assets/eggs/gold.png'), bgCache = {};
  const bgFor = n => bgCache[n] || (bgCache[n] = img(`assets/bg/${n}.jpg`));   // assets/bg/1.jpg … 100.jpg
  const stars = Array.from({ length: 45 }, () => ({ fx: Math.random(), fy: Math.random(), r: Math.random() * 1.2 + 0.3, p: Math.random() * 6, s: 0.3 + Math.random() }));
  const TIMED = ['fire', 'sticky', 'slow', 'fast', 'x2', 'rev', 'descend'];
  const FX_ICON = { fire: '🔥', sticky: '🧲', slow: '🐢', fast: '⚡', x2: '×2', rev: '⇄', descend: '⬇' };
  const keys = {};
  let S = null, last = 0, running = false, onOver = () => {};

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pw = () => CFG.PADDLE[S.size];
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const alive = k => !k.dead;

  function newGame() {
    S = { state: 'ready', level: 1, score: 0, lives: CFG.LIVES, size: 1, px: CFG.W / 2, balls: [], bricks: [], drops: [], parts: [], texts: [], fx: {}, banner: null, shake: 0, t: 0, idle: 0, descT: 0, paused: false };
    loadLevel(1);
  }

  function loadLevel(n) {
    const L = buildLevel(n); S.level = n; S.speed = L.speed; S.bricks = []; S.drops = []; S.size = 1; S.fx = { shield: false }; S.descT = 0;
    L.cells.forEach((row, r) => row.forEach((c, i) => {
      if (!c) return;
      const hp = c.t === 'egg' ? (c.guard ? 2 : EGGS[c.e].hp + (c.xhp || 0)) : 1;
      S.bricks.push({ r, c: i, t: c.t, e: c.e, guard: !!c.guard, hp, max: hp, x: CFG.X0 + i * CFG.CW + 3, y: CFG.Y0 + r * CFG.CH + 2, w: CFG.CW - 6, h: CFG.CH - 4, flash: 0 });
    }));
    bgFor(n); bgFor(n + 1);
    resetBall(); S.banner = { text: t('level', n), sub: L.name, t: 100 };
  }

  const resetBall = () => { S.balls = [{ x: S.px, y: PY - R - 1, vx: 0, vy: 0, stuck: true, off: 0 }]; S.state = 'ready'; };
  function launch() {
    if (S.state === 'ready') S.state = 'play';
    if (S.balls.some(b => b.stuck)) Sound.play('launch');
    S.balls.forEach(b => { if (b.stuck) { b.stuck = false; const a = (b.off / pw()) * 0.8; b.vx = Math.sin(a) * S.speed; b.vy = -Math.cos(a) * S.speed; } });
  }

  const eggsLeft = () => S.bricks.filter(b => alive(b) && (b.t === 'egg' || b.t === 'gold')).length;
  const say = (text, color = '#fff') => S.texts.push({ text, color, x: CFG.W / 2, y: Math.round(CFG.H * 0.4) + (S.texts.length % 4) * fs(34, 22), t: 80 });
  const burst = (x, y, color, n = 12) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 1 + Math.random() * 4; S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 28 + Math.random() * 22, color }); } };
  const cx = b => b.x + b.w / 2, cy = b => b.y + b.h / 2;

  // ---------- Capsule bonuses (caught by the paddle) ----------
  function applyBonus(id) {
    const B = BONUSES[id]; say(t('b_' + id), B.color); Sound.play(id === 'gold' ? 'gold' : 'bonus');
    if (id === 'gold') { S.size = 2; S.score += 1000; applyBonus(rnd(['multi', 'fire', 'x2', 'shield', 'sticky', 'life'])); return; }
    if (id === 'grow') S.size = Math.min(2, S.size + 1);
    else if (id === 'life') S.lives = Math.min(9, S.lives + 1);
    else if (id === 'shield') S.fx.shield = true;
    else if (id === 'multi') {
      const b = S.balls.find(x => !x.stuck) || S.balls[0];
      for (const a of [-0.45, 0.45]) { const c = Math.atan2(b.vy, b.vx) + a; S.balls.push({ x: b.x, y: b.y, vx: Math.cos(c) * S.speed, vy: Math.sin(c) * S.speed, stuck: false, off: 0 }); }
      if (b.stuck) launch();
    } else if (B.dur) { S.fx[id] = B.dur; if (id === 'slow') S.fx.fast = 0; if (id === 'fast') S.fx.slow = 0; }
  }

  // ---------- Egg destruction ----------
  function destroy(b, quiet) {
    if (b.dead) return; b.dead = true;
    if (b.t !== 'egg' && b.t !== 'gold') { burst(cx(b), cy(b), '#888', 8); return; }
    Sound.play('break');
    burst(cx(b), cy(b), b.t === 'gold' ? '#ffd54f' : EGGS[b.e].c);
    S.score += (b.t === 'gold' ? 0 : EGGS[b.e].pts + S.level * 2) * (S.fx.x2 > 0 ? 2 : 1);
    if (b.t === 'gold') { explodeAt(b, 2); applyBonus('gold'); S.shake = 22; return; }
    if (quiet) return;
    lineCombo(b);
    const id = EGGS[b.e].b, ch = EGGS[b.e].ch ?? CFG.DROP_CHANCE;
    if (Math.random() < ch) { if (BONUSES[id].kind === 'inst') instant(id, b); else S.drops.push({ x: cx(b), y: cy(b), id }); }
  }

  function lineCombo(b) { // 5+ same-colour eggs in a row/column blow up together
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const run = [b];
      for (const s of [1, -1]) { let r = b.r + dr * s, c = b.c + dc * s, k;
        while ((k = S.bricks.find(x => alive(x) && x.t === 'egg' && x.e === b.e && x.r === r && x.c === c))) { run.push(k); r += dr * s; c += dc * s; } }
      if (run.length >= CFG.LINE_MIN) { say(t('combo'), '#ffd54f'); Sound.play('combo'); S.score += run.length * 40; run.forEach(k => destroy(k, true)); }
    }
  }

  function explodeAt(o, rad) {
    const q = [[o, rad]]; Sound.play('bomb');
    while (q.length) {
      const [p, rd] = q.pop(); S.shake = Math.max(S.shake, 12);
      S.parts.push({ ring: true, x: cx(p), y: cy(p), life: 24, max: 24, rad: 40 + rd * 40 });
      burst(cx(p), cy(p), '#ffb74d', 18);
      for (const k of S.bricks) {
        if (k.dead || Math.abs(k.r - p.r) > rd || Math.abs(k.c - p.c) > rd) continue;
        if (k.t === 'bomb') { k.dead = true; q.push([k, 1]); } else destroy(k, true);
      }
    }
  }

  function instant(id, b) { // colour effects that trigger immediately
    const eggs = () => S.bricks.filter(k => alive(k) && k.t === 'egg');
    say(t('b_' + id), BONUSES[id].color); Sound.play(BONUSES[id].bad ? 'trap' : 'zap');
    if (id === 'bomb') explodeAt(b, 1);
    else if (id === 'colorclear') { const cols = [...new Set(eggs().map(k => k.e))]; if (cols.length) { const e = rnd(cols); eggs().filter(k => k.e === e).forEach(k => destroy(k, true)); } }
    else if (id === 'row') S.bricks.filter(k => alive(k) && k.r === b.r && k.t !== 'bomb').forEach(k => destroy(k, true));
    else if (id === 'column') S.bricks.filter(k => alive(k) && k.c === b.c && k.t !== 'bomb').forEach(k => destroy(k, true));
    else if (id === 'meteors') { const l = eggs(); for (let i = 0; i < 6 && l.length; i++) { const k = l.splice(Math.floor(Math.random() * l.length), 1)[0]; destroy(k, true); S.parts.push({ ring: true, x: cx(k), y: cy(k), life: 14, max: 14, rad: 30 }); } }
    else if (id === 'addeggs') {
      const e = rnd([...Array(16).keys()].filter(i => i !== b.e)), maxR = Math.max(...S.bricks.map(k => k.r), 3), free = [];
      for (let r = 0; r <= Math.min(maxR, CFG.MAXROW - 1); r++) for (let c = 0; c < CFG.COLS; c++) if (!S.bricks.some(k => alive(k) && k.r === r && k.c === c)) free.push([r, c]);
      for (let i = 0; i < 8 && free.length; i++) { const [r, c] = free.splice(Math.floor(Math.random() * free.length), 1)[0];
        S.bricks.push({ r, c, t: 'egg', e, guard: false, hp: EGGS[e].hp, max: EGGS[e].hp, x: CFG.X0 + c * CFG.CW + 3, y: CFG.Y0 + r * CFG.CH + 2, w: CFG.CW - 6, h: CFG.CH - 4, flash: 8 }); }
    }
    else if (id === 'descend') { S.fx.descend = CFG.DESCEND_TIME; S.descT = 0; }
  }

  function descendStep() {
    if (Math.max(...S.bricks.map(k => k.r)) >= CFG.MAXROW) return;
    S.bricks.forEach(k => { k.r++; k.y += CFG.CH; }); S.shake = 6; Sound.play('descend');
  }

  function hit(b) {
    S.idle = 0;
    if (b.t === 'trap') { destroy(b); S.size = 0; say(t('t_narrow'), '#ef5350'); Sound.play('trap'); S.shake = 8; }
    else if (b.t === 'trapR') { destroy(b); S.fx.rev = 6000; say(t('t_rev'), '#ce93d8'); Sound.play('trap'); S.shake = 8; }
    else if (b.t === 'bomb') { b.dead = true; explodeAt(b, 1); }
    else { b.hp--; b.flash = 6; if (b.hp <= 0) destroy(b); else { S.score += 10; Sound.play('hit'); } }
    S.bricks = S.bricks.filter(alive);
    if (eggsLeft() === 0 && S.state === 'play') levelDone();
  }

  function levelDone() {
    S.state = 'clear'; S.balls = []; S.drops = []; Sound.play('win');
    let sub = '';
    if (S.level % CFG.LIFE_EVERY === 0) { S.lives += CFG.LIFE_BONUS; sub = t('extraLives', CFG.LIFE_BONUS); }
    S.score += 300 + S.level * 10;
    S.banner = { text: S.level >= CFG.MAX_LEVEL ? t('victory') : t('cleared'), sub, t: 100, clear: true };
  }

  function loseBall() {
    S.lives--; S.drops = []; Sound.play(S.lives <= 0 ? 'over' : 'lose');
    if (S.lives <= 0) { S.state = 'over'; onOver({ score: S.score, level: S.level, win: false }); return; }
    S.size = 1; S.fx = { shield: false }; resetBall();
  }

  // ---------- Ball physics ----------
  function ballSpeed() {
    const f = (S.fx.slow > 0 ? 0.7 : 1) * (S.fx.fast > 0 ? 1.15 : 1) * (S.fx.shield ? 1.2 : 1);
    return Math.min(CFG.SPEED_CAP, S.speed * f);
  }
  function moveBall(b, dt) {
    const sp = ballSpeed(), cur = Math.hypot(b.vx, b.vy) || 1;
    b.vx *= sp / cur; b.vy *= sp / cur;
    const minVy = sp * 0.22; // anti-stall: never fly almost horizontally
    if (Math.abs(b.vy) < minVy) { b.vy = (b.vy < 0 ? -1 : 1) * minVy; b.vx = Math.sign(b.vx || 1) * Math.sqrt(sp * sp - minVy * minVy); }
    const n = Math.ceil(sp * dt / (R * 0.6));
    for (let i = 0; i < n; i++) {
      b.x += b.vx * dt / n; b.y += b.vy * dt / n;
      if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); Sound.play('wall'); } else if (b.x > CFG.W - R) { b.x = CFG.W - R; b.vx = -Math.abs(b.vx); Sound.play('wall'); }
      if (b.y < R + 8) { b.y = R + 8; b.vy = Math.abs(b.vy); Sound.play('wall'); }
      const x0 = S.px - pw() / 2;
      if (b.vy > 0 && b.y + R >= PY && b.y - R <= PY + PH && b.x >= x0 - R && b.x <= x0 + pw() + R) {
        const tt = clamp((b.x - x0) / pw(), 0, 1), a = (tt - 0.5) * 2 * 1.12, jit = S.idle > 900 ? (Math.random() - 0.5) * 0.5 : 0;
        b.vx = Math.sin(a + jit) * sp; b.vy = -Math.cos(a + jit) * sp; b.y = PY - R; Sound.play('paddle');
        if (S.fx.sticky > 0) { b.stuck = true; b.off = b.x - S.px; return; }
      }
      if (S.fx.shield && b.vy > 0 && b.y + R >= CFG.H - 8) { b.vy = -Math.abs(b.vy); S.fx.shield = false; Sound.play('wall'); }
      for (const k of S.bricks) {
        if (k.dead) continue;
        const px = clamp(b.x, k.x, k.x + k.w), py = clamp(b.y, k.y, k.y + k.h), dx = b.x - px, dy = b.y - py;
        if (dx * dx + dy * dy > R * R) continue;
        const fire = S.fx.fire > 0 && (k.t === 'egg' || k.t === 'gold');
        if (!fire) {
          if (dx === 0 && dy === 0) b.vy = -b.vy;
          else if (Math.abs(dx) > Math.abs(dy)) { b.vx = Math.abs(b.vx) * Math.sign(dx); b.x += Math.sign(dx) * (R - Math.abs(dx) + 0.5); }
          else { b.vy = Math.abs(b.vy) * Math.sign(dy); b.y += Math.sign(dy) * (R - Math.abs(dy) + 0.5); }
        }
        hit(k); if (!fire) break; if (S.state !== 'play') return;
      }
    }
  }

  function update(dt) {
    S.t += dt; S.idle += dt; const ms = dt * FRAME_MS;
    for (const s of stars) s.p += 0.03 * dt;
    if (S.banner && --S.banner.t <= 0) {
      if (S.banner.clear) { if (S.level >= CFG.MAX_LEVEL) { S.state = 'over'; onOver({ score: S.score, level: S.level, win: true }); } else loadLevel(S.level + 1); }
      S.banner = null;
    }
    if (S.paused || S.state === 'over') return;
    const half = pw() / 2, dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
    S.px = clamp(S.px + dir * (S.fx.rev > 0 ? -1 : 1) * CFG.PADDLE_SPEED * dt, half, CFG.W - half);
    for (const k of TIMED) if (S.fx[k] > 0) { S.fx[k] -= ms; if (k === 'sticky' && S.fx[k] <= 0) S.balls.forEach(b => b.stuck && launch()); }
    if (S.fx.descend > 0 && S.state === 'play') { S.descT += ms; if (S.descT >= CFG.DESCEND_EVERY) { S.descT = 0; descendStep(); } }
    for (const b of S.bricks) if (b.flash > 0) b.flash -= dt;
    if (S.state === 'play' || S.state === 'ready') {
      for (const b of S.balls) { if (b.stuck) { b.x = clamp(S.px + b.off, R, CFG.W - R); b.y = PY - R - 1; } else if (S.state === 'play') moveBall(b, dt); }
      if (S.state === 'play') { S.balls = S.balls.filter(b => b.y < CFG.H + 20); if (!S.balls.length) loseBall(); }
    }
    for (const d of S.drops) { d.y += 2.8 * dt; if (d.y > PY - 8 && d.y < PY + PH + 14 && Math.abs(d.x - S.px) < pw() / 2 + 12) { d.got = true; applyBonus(d.id); } }
    S.drops = S.drops.filter(d => !d.got && d.y < CFG.H + 20);
    for (const p of S.parts) { p.life -= dt; if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.12 * dt; } }
    S.parts = S.parts.filter(p => p.life > 0);
    for (const x of S.texts) { x.t -= dt; x.y -= 0.35 * dt; } S.texts = S.texts.filter(x => x.t > 0);
    if (S.shake > 0) S.shake -= dt;
  }

  // ---------- Drawing ----------
  function drawBg() {
    const im = bgFor(S.level);
    ctx.fillStyle = '#060a1a'; ctx.fillRect(0, 0, CFG.W, CFG.H);
    if (im.complete && im.naturalWidth) {
      const h = CFG.W * im.naturalHeight / im.naturalWidth, y = CFG.H - h; ctx.drawImage(im, 0, y, CFG.W, h);
      if (y > 0) { const g = ctx.createLinearGradient(0, y, 0, y + 160); g.addColorStop(0, '#060a1a'); g.addColorStop(1, 'rgba(6,10,26,0)'); ctx.fillStyle = g; ctx.fillRect(0, y, CFG.W, 160); }
    }
    ctx.fillStyle = '#fff';
    for (const s of stars) { ctx.globalAlpha = 0.15 + 0.5 * Math.abs(Math.sin(s.p * s.s * 3)); ctx.beginPath(); ctx.arc(s.fx * CFG.W, s.fy * CFG.H, s.r, 0, 6.3); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function drawSpiky(b, body, spike, glyph) {
    const x = cx(b), y = cy(b);
    ctx.save(); ctx.translate(x, y); ctx.rotate(S.t * 0.02); ctx.fillStyle = spike;
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(0, 19); ctx.lineTo(4, 10); ctx.fill(); }
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.3); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(glyph, x, y + 1);
  }
  function drawBrick(b) {
    const x = cx(b), y = cy(b);
    if (b.t === 'trap') return drawSpiky(b, '#212121', '#b71c1c', '☠');
    if (b.t === 'trapR') return drawSpiky(b, '#311b92', '#ab47bc', '⇄');
    if (b.t === 'bomb') {
      ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.arc(x, y + 2, 13, 0, 6.3); ctx.fill();
      ctx.fillStyle = Math.sin(S.t * 0.4) > 0 ? '#ff5252' : '#ffeb3b'; ctx.beginPath(); ctx.arc(x + 10, y - 12, 3.5, 0, 6.3); ctx.fill();
      ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💣', x, y + 2); return;
    }
    const im = b.t === 'gold' ? goldImg : eggImgs[b.e], h = b.h + 2, w = h * (im.naturalWidth ? im.naturalWidth / im.naturalHeight : 0.82);
    if (b.t === 'gold') { ctx.shadowColor = '#ffd54f'; ctx.shadowBlur = 14 + 6 * Math.sin(S.t * 0.15); }
    if (im.complete) ctx.drawImage(im, x - w / 2, b.y - 1, w, h);
    ctx.shadowBlur = 0;
    if (b.guard) { ctx.strokeStyle = '#ff1744'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, w / 2 + 1, h / 2 + 0.5, 0, 0, 6.3); ctx.stroke(); }
    if (b.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, 6.3); ctx.fill(); }
    if (b.max > 1) { ctx.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < b.hp; i++) { ctx.beginPath(); ctx.arc(x + (i - (b.hp - 1) / 2) * 7, b.y + b.h - 2, 2, 0, 6.3); ctx.fill(); } }
  }

  function draw() {
    ctx.save();
    if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    drawBg(); S.bricks.forEach(drawBrick);
    if (S.fx.shield) { ctx.fillStyle = '#90caf9'; ctx.shadowColor = '#90caf9'; ctx.shadowBlur = 12; ctx.fillRect(0, CFG.H - 8, CFG.W, 4); ctx.shadowBlur = 0; }
    const w = pw(), x = S.px - w / 2, g = ctx.createLinearGradient(0, PY, 0, PY + PH);
    g.addColorStop(0, S.fx.sticky > 0 ? '#f48fb1' : '#b3e5fc'); g.addColorStop(1, S.size === 0 ? '#c62828' : S.fx.rev > 0 ? '#7b1fa2' : '#1976d2');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, PY, w, PH, 8); ctx.fill();
    for (const d of S.drops) { const B = BONUSES[d.id]; ctx.fillStyle = B.color; ctx.shadowColor = B.color; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(d.x, d.y, 13, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#111'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(B.icon, d.x, d.y + 1); }
    for (const b of S.balls) { const f = S.fx.fire > 0; ctx.fillStyle = f ? '#ff7043' : '#fff'; ctx.shadowColor = f ? '#ff3d00' : '#9fd3ff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0; }
    for (const p of S.parts) {
      if (p.ring) { ctx.strokeStyle = `rgba(255,183,77,${p.life / p.max})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, (1 - p.life / p.max) * p.rad + 8, 0, 6.3); ctx.stroke(); }
      else { ctx.globalAlpha = Math.min(1, p.life / 25); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 4, 4); ctx.globalAlpha = 1; }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${fs(22, 15)}px sans-serif`;
    for (const x2 of S.texts) { ctx.globalAlpha = Math.min(1, x2.t / 30); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(x2.text, x2.x, x2.y); ctx.fillStyle = x2.color; ctx.fillText(x2.text, x2.x, x2.y); ctx.globalAlpha = 1; }
    ctx.restore();
    hud(); ctx.textBaseline = 'alphabetic';
    if (S.banner) { const by = Math.round(CFG.H * 0.45), f1 = fs(40), f2 = fs(20); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, by - f1 - 10, CFG.W, f1 + f2 + 44); ctx.fillStyle = '#ffd54f'; ctx.textAlign = 'center'; ctx.font = `bold ${f1}px sans-serif`; ctx.fillText(S.banner.text, CFG.W / 2, by + 8); ctx.fillStyle = '#fff'; ctx.font = `${f2}px sans-serif`; ctx.fillText(S.banner.sub || '', CFG.W / 2, by + f2 + 22); }
    if (S.state === 'ready' && !S.banner) { ctx.fillStyle = '#fff'; ctx.font = `${fs(18)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(t(coarse ? 'pressTouch' : 'press'), CFG.W / 2, PY - 50); }
    if (S.paused) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, CFG.W, CFG.H); ctx.fillStyle = '#fff'; ctx.font = `bold ${fs(42)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(t('paused'), CFG.W / 2, CFG.H / 2); }
  }

  // ---------- Top bar (HTML, outside the canvas) ----------
  const hudEl = { score: byId('h-score'), level: byId('h-level'), lives: byId('h-lives'), fx: byId('h-fx') }, hudCache = {};
  const setHud = (k, v) => { if (hudCache[k] !== v) { hudCache[k] = v; hudEl[k].textContent = v; } };
  function hud() {
    setHud('score', t('hudScore', S.score)); setHud('level', t('hudLevel', S.level, CFG.MAX_LEVEL)); setHud('lives', '❤'.repeat(Math.min(S.lives, 9)));
    const fx = TIMED.filter(k => S.fx[k] > 0).map(k => `${FX_ICON[k]} ${Math.ceil(S.fx[k] / 1000)}`); if (S.fx.shield) fx.push('🛡');
    setHud('fx', fx.join(' '));
  }

  // ---------- Adaptive layout: desktop 800×700; phones/tablets fill the whole screen ----------
  function layout() {
    const stage = byId('stage'), wrap = byId('wrap'), sw = stage.clientWidth || 800, sh = stage.clientHeight || 700;
    let W = 800, H = 700;
    if (coarse) { const A = sw / sh; if (A >= 8 / 7) W = Math.min(1100, Math.round(700 * A)); else H = Math.min(1500, Math.round(800 / A)); }
    scale = Math.min(sw / W, sh / H);
    wrap.style.width = Math.floor(W * scale) + 'px'; wrap.style.height = Math.floor(H * scale) + 'px';
    if (W === CFG.W && H === CFG.H) return;
    const dx = (W - CFG.COLS * CFG.CW) / 2 - CFG.X0, dy = H - 50 - CFG.PADDLE_Y;
    CFG.W = W; CFG.H = H; CFG.X0 += dx; CFG.PADDLE_Y = H - 50; PY = CFG.PADDLE_Y; cv.width = W; cv.height = H;
    if (S) { S.bricks.forEach(k => { k.x += dx; }); S.balls.forEach(k => { k.x += dx; k.y += dy; }); S.drops.forEach(k => { k.x += dx; k.y += dy; }); S.px = clamp(S.px + dx, pw() / 2, W - pw() / 2); }
    if (S && !running) draw();
  }

  function loop(ts) {
    if (!running) return;
    const dt = Math.min(ts - last, 33) / FRAME_MS; last = ts;
    update(dt); draw(); requestAnimationFrame(loop);
  }

  // ---------- Input ----------
  addEventListener('keydown', e => {
    if (!running || (e.target && e.target.type === 'text')) return;
    if (e.code === 'Space' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') keys[e.key] = true;
    if (e.code === 'Space' && S && !S.paused && S.state !== 'clear') launch();
    if ((e.code === 'KeyP' || e.key === 'Escape') && S) S.paused = !S.paused;
  });
  addEventListener('keyup', e => { keys[e.key] = false; });
  const pointerX = e => { const r = cv.getBoundingClientRect(); let x = (e.clientX - r.left) * CFG.W / r.width; if (S && S.fx.rev > 0) x = CFG.W - x; return x; };
  cv.addEventListener('pointermove', e => { if (running && S && !S.paused && S.state !== 'over') S.px = clamp(pointerX(e), pw() / 2, CFG.W - pw() / 2); });
  cv.addEventListener('pointerdown', () => { if (running && S && !S.paused && S.state !== 'clear' && S.state !== 'over') launch(); });

  layout();
  addEventListener('resize', layout);
  addEventListener('orientationchange', () => setTimeout(layout, 250));
  if (window.ResizeObserver) new ResizeObserver(layout).observe(byId('stage'));

  return {
    start() { newGame(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } },
    stop() { running = false; },
    onGameOver(f) { onOver = f; },
    draw() { if (S) draw(); },
    setPause(p) { if (S && S.state !== 'over') S.paused = p; },
    togglePause() { if (S && S.state !== 'over') S.paused = !S.paused; return S && S.paused; },
    // test hook: lets automated tests inspect state
    _state: () => S,
  };
})();
