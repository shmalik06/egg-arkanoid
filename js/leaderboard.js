// Таблица лидеров: по умолчанию хранится в браузере (localStorage).
// Для общей таблицы на всех игроков укажите CFG.REMOTE_LB в config.js (см. README).
const LB = {
  KEY: 'eggArkanoid.leaderboard.v1',
  _local() { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; } },
  _norm(list) {
    return (Array.isArray(list) ? list : []).filter(x => x && typeof x.score === 'number')
      .sort((a, b) => b.score - a.score || b.level - a.level).slice(0, CFG.LB_SIZE);
  },
  async get() {
    if (CFG.REMOTE_LB) { try { const r = await fetch(CFG.REMOTE_LB.url); return this._norm(await r.json()); } catch (e) { console.warn('LB remote error', e); } }
    return this._norm(this._local());
  },
  async add(name, score, level) {
    const entry = { name: (name || 'Player').trim().slice(0, 14) || 'Player', score, level, date: Date.now() };
    const list = this._norm([...this._local(), entry]);
    try { localStorage.setItem(this.KEY, JSON.stringify(list)); } catch (e) {}
    if (CFG.REMOTE_LB) { try { await fetch(CFG.REMOTE_LB.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) }); } catch (e) { console.warn(e); } }
    return entry;
  },
  // подходит ли результат для попадания в топ
  async qualifies(score) { const l = await this.get(); return score > 0 && (l.length < CFG.LB_SIZE || score > l[l.length - 1].score); },
};
