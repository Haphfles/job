// JOB: sixty seconds to finish a deck, and a building full of people who would rather you did not. Six jobs, two to a level, and a new desk with every
// promotion. (The older game in the field, ?place=field, is five rounds of a water fight.) Being soaked in the office costs you seconds, not the round; running out of seconds costs you the round.
import { V3, clamp, INDOOR } from '../engine/core.js'; import { H } from '../world/world.js'; import { LEVELS, JOBS, Ladder, first, opening, reach } from './career.js';
const FIELD = [
  { n: 4, cap: 3, pace: 1.3, say: 'The troublemakers' }, { n: 7, cap: 4, pace: 1.15, say: 'They brought friends' }, { n: 10, cap: 5, pace: 1, say: 'Watch your back' }, { n: 13, cap: 6, pace: .85, say: 'The whole gang' }, { n: 9, cap: 5, pace: .8, boss: true, say: 'Here comes the Big Fella' } ];
const TIME = 60;
const ROUNDS = INDOOR ? JOBS.map(j => j.r) : FIELD, two = v => String(Math.floor(v)).padStart(2, '0'), clock = t => Math.floor(t / 60) + ':' + two(t % 60), BEST = INDOOR ? 'job-best' : 'leprechaun-war-best', R = () => Math.random() * 2 - 1;
const LOST = ['The client is in the lobby', 'They pitched without you', 'The client loved the leprechauns'], OUTS = ['Out of office', 'Mind the gap', 'Exit interview', 'Let go', 'Window of opportunity'];
export class Match {
  constructor(ctx, hud, reset) { this.c = ctx; this.hud = hud; this.reset = reset; this.i = 0; this.take = 1; this.takes = 0; this.done = 0; this.t = 0; this.time = 0; this.state = 'menu'; this.total = 0; this.left = TIME; this.best = null; try { this.best = +localStorage.getItem(BEST) || null; } catch { } const g = ctx.horde; g.party = true; g.cap = 3; g.quota = 4; g.born = 0; if (INDOOR) { this.i = first(opening()); this.ladder = new Ladder(l => this.pick(l)); } }
  get open() { return this.state === 'menu'; }
  get R() { return ROUNDS[this.i]; }
  get level() { return JOBS[this.i].level; }
  // a step on the start screen: show that desk, ready to start from its first job
  pick(l) { this.c.audio.start(); if (this.state !== 'menu' && l === this.level) return; const g = this.c.horde; this.clear(); this.state = 'menu'; this.i = first(l); this.take = 1; g.party = true; g.finale = false; g.cap = 3; g.quota = 4; this.settle(l); this.c.office.view(this.c.player); }
  // move in, with the light that goes with it
  settle(l) { const o = this.c.office; if (o.level === l) return; o.setLevel(l); this.c.setHour?.(o.pick(LEVELS[l].hour)); }
  // clear your desk: the room goes dark, and when it is light again you are somewhere else
  move(i) { const o = this.c.office, P = this.c.player; this.i = i; this.state = 'move'; this.t = 0; this.there = false; this.take = 1; o.pitch.up(P); const g = this.c.horde; g.cap = 0; g.party = g.finale = false; reach(this.level); this.c.audio.promote?.(); }
  begin() { if (this.state === 'menu') { this.takes = 1; this.time = this.total = this.spare = this.outs = 0; this.whole = !this.i; if (INDOOR) this.clear(); this.intro(true); } }
  again() { if (this.state === 'lost' && this.t > 1.2) { this.retry(); return; } if (this.state !== 'end' || this.t < 2) return; this.take = this.takes = 1; this.time = this.total = this.spare = this.outs = 0; this.whole = true; if (INDOOR) { this.move(0); return; } this.i = 0; this.clear(); this.c.horde.finale = false; this.intro(); }
  clear() { const g = this.c.horde; for (const e of g.L) if (e.on) { if (!e.dead) g.puff(e.pos); e.on = false; e.ent = null; e.mesh.visible = false; } g.born = 0; }
  intro(keep) {
    const g = this.c.horde, r = this.R, o = this.c.office; this.state = 'intro'; this.t = 0; this.done = 0; this.boss = null; this.fell = 9; this.outs ??= 0; this.c.audio.beep?.(); this.fill();
    if (o) { this.left = TIME; o.glass.mend(); o.pitch.round(this.i); o.pitch.take(this.c.player); this.c.player.bat = 0; g.party = g.finale = false; g.cap = 0; g.quota = undefined; g.pace = r.pace; g.back = r.back; g.calm = r.calm; g.gap = r.gap; g.timer = 5; g.pr?.fresh(this.i); return; }
    if (!keep) { g.born = 0; g.timer = .3; } g.party = true; g.cap = Math.min(r.cap, r.n); g.quota = r.n - (r.boss ? 1 : 0); g.pace = r.pace;
  }
  fill() { const w = this.c.wpn, P = this.c.player; if (w.rl < 0) w.ammo = w.cap; P.hp = 100; }
  soaked(e) { if (this.state !== 'play') return; this.done++; this.total++; if (!INDOOR) { this.done = Math.min(this.R.n, this.done); this.check(); } void e; }
  out() { this.outs = (this.outs || 0) + 1; this.fell = 0; }
  check() { if (this.state !== 'play') return; if (INDOOR ? this.c.office.pitch.done : this.done >= this.R.n) { this.state = 'won'; this.t = 0; if (!INDOOR) this.c.player.slow = .5; this.jingle(); if (this.i === ROUNDS.length - 1) this.fin = true; } }
  jingle(k = 1) { const a = this.c.audio; if (a.win) { a.win(k); return; } if (a.x) [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => a.tone(.12 + i * .11, .30, 523 * 2 ** (n / 12), 522 * 2 ** (n / 12), .05 * k, 'triangle')); }
  sad() { const a = this.c.audio; if (a.x) [7, 6, 5, 4].forEach((n, i) => a.tone(.1 + i * .26, i === 3 ? .8 : .24, 262 * 2 ** (n / 12), 258 * 2 ** (n / 12), .07, 'sawtooth')); }
  // soaked through. In the office you wring out your jumper and go back to your desk; in the field the round starts over
  down() { const P = this.c.player, g = this.c.horde; if (this.c.office) { P.dead = false; P.hp = 100; P.bat = -60; P.stun = -9; for (const e of g.L) if (e.on && !e.dead && !e.down && !e.ent && e.pos.distanceTo(P.pos) < 4) g.go(e, 'off', 2.2); g.next = 3; return; } this.take++; this.takes++; this.clear(); this.reset(); this.intro(); }
  retry() { this.take++; this.takes++; this.clear(); this.intro(); }
  end() { this.state = 'end'; this.t = 0; const g = this.c.horde; g.party = g.finale = true; g.born = 0; g.quota = 7; g.cap = 7; g.timer = 0; const s = INDOOR ? this.spare : this.time, better = (!INDOOR || this.whole) && (!this.best || (INDOOR ? s > this.best : s < this.best)); this.record = better; if (better) { this.best = s; try { localStorage.setItem(BEST, String(s)); } catch { } } this.jingle(1.3); }
  update(dt, P, live) {
    const g = this.c.horde, s = this.state, r = this.R, o = this.c.office, paused = !live && s !== 'menu' && !P.dead; if (!paused) this.t += dt; const t = this.t; this.fell = (this.fell ?? 9) + dt;
    if (s === 'intro' && live && (t > (o ? 2.6 : 3.2) || o && t > .5 && o.pitch.p > 0)) { this.state = 'play'; this.t = 0; if (o) { g.cap = r.cap; } else { g.party = false; g.turn(); } }
    else if (s === 'play' && live && o) { const was = this.left; this.left = Math.max(0, this.left - dt); this.time += dt; if (this.left < 10.05 && Math.ceil(was) !== Math.ceil(this.left)) this.c.audio.tick?.(Math.ceil(this.left)); if (r.boss && !this.boss && TIME - this.left > r.boss) { this.boss = g.bigFella(P); this.bossT = t; } this.check(); if (this.state === 'play' && this.left <= 0) { this.state = 'lost'; this.t = 0; this.sad(); o.pitch.up(P); g.cap = 0; g.mock?.(P); } }
    else if (s === 'play' && live) { if (!P.dead) this.time += dt; if (r.boss && !this.boss && this.done >= r.n - 1) { this.boss = g.bigFella(P); this.bossT = t; } }
    else if (s === 'won') { P.hp = 100; if (o && t < .1 && !this.paid) { this.paid = 1; this.spare = (this.spare || 0) + this.left; g.cap = 0; for (const e of g.L) if (e.on && !e.dead && !e.down && !e.ent) { g.go(e, 'flee', 3); g.speak(e, 'squeal', true); } } if (t > 3.2 && live) { this.paid = 0; if (this.fin) { this.fin = false; o?.pitch.up(P); this.end(); } else if (o && JOBS[this.i + 1].level > this.level) this.move(this.i + 1); else { this.i++; this.take = 1; if (o) this.clear(); this.intro(); } } }
    else if (s === 'move') { P.hp = 100; if (!this.there && t > .75) { this.there = true; this.clear(); this.settle(this.level); o.pitch.round(this.i); o.pitch.take(P); } if (this.there && t > 3.6 && live) this.intro(); }
    else if (s === 'lost') P.hp = 100;
    else if (s === 'end') { P.hp = 100; if (live && Math.random() < dt * 5 && t < 14) { const a = Math.random() * 6.28, d = 1.5 + Math.random() * 5, q = V3(P.pos.x + Math.cos(a) * d, 0, P.pos.z + Math.sin(a) * d); q.y = H(q.x, q.z) + (INDOOR ? 3.4 : 4.5); this.c.fx.solid(this.c.fx.coins, q, V3(R(), 0, R()), 1, 12); } }
    if (g.party) P.hp = 100; this.show(P);
  }
  show(P) {
    const S = this.state, t = this.t, r = this.R, w = this.c.wpn, o = this.c.office, pt = o?.pitch, m = {}; this.ladder?.show(this.level, S !== 'menu'); if (S === 'menu') { this.hud.show(m); return; } if (S === 'move') { const L = LEVELS[this.level]; m.dark = t < 3.3; m.card = L.name; m.under = L.promo || 'Back to the desk by the lift.'; this.hud.show(m); return; }
    if (S !== 'end') { m.wet = clamp(w.ammo); m.dry = clamp(P.hp / 100); m.dot = !(pt?.focus) && !P.dead; m.desk = !!pt?.focus; if (o) { m.clock = Math.ceil(this.left - 1e-3) + ''; m.low = this.left < 10 && S === 'play'; m.jobs = pt.p; m.of = pt.jobs; const J = JOBS[this.i]; m.who = `${LEVELS[J.level].name}, job ${J.k + 1} of ${J.of}`; } else { m.clock = `${this.done}/${r.n}`; m.who = `Soaked, round ${this.i + 1} of ${ROUNDS.length}`; } }
    if (S === 'intro') { if (t > .15) { if (o) { m.say = pt.who; m.sub = this.take > 1 ? 'One more go. You have 60 seconds.' : JOBS[this.i].ask + (this.i ? '' : ' You have 60 seconds.'); } else { m.say = r.say; m.sub = r.boss ? 'Soak his gang and he will show up' : `Soak all ${r.n}`; } } }
    else if (S === 'won') { m.say = o ? JOBS[this.i].k + 1 < JOBS[this.i].of ? 'Approved' : this.fin ? 'They love it' : 'You are promoted' : this.fin ? 'You won!' : 'Nice one!'; m.sub = o ? `${Math.ceil(this.left)} seconds to spare` : ''; }
    else if (S === 'lost') { m.say = 'Time’s up'; m.sub = LOST[(this.takes - 1) % LOST.length] + (t > 1.2 ? '. Press Enter to try again' : ''); }
    else if (S === 'end') { if (t > .8) { m.say = o ? 'You did the job' : 'The end'; m.sub = (o ? `${Math.round(this.spare)} seconds to spare, ${this.total} leprechauns soaked. ` : `Time ${clock(this.time)}. `) + (this.record ? 'Your best yet. ' : !this.best ? '' : `Your best is ${o ? Math.round(this.best) + ' seconds' : clock(this.best)}. `) + (t > 2 ? o ? 'Press Enter to start again as a junior' : 'Press Enter to play again' : ''); } }
    else if (P.dead) { m.say = 'Soaked!'; m.sub = o ? 'Wring out your jumper and get back to the desk' : ''; }
    else if (o && this.fell < 1.4) m.say = OUTS[(this.outs - 1) % OUTS.length]; else if (this.boss && t - this.bossT < 2.2) { m.say = 'The Big Fella'; m.sub = 'He takes a lot of water'; }
    if (S === 'play' && !P.dead) { if (w.rl >= 0 && w.rl < 1.6) m.tip = 'New bottle'; else if (w.ammo < .16 && !pt?.focus) m.tip = 'Press R for a new bottle'; else if (o && pt.mess > .4) m.tip = 'Somebody is rubbing out your deck!'; else if (o && !pt.on) m.tip = pt.near(P) ? 'Press E to sit down' : 'Get back to your desk'; else if (o && pt.focus && t < 7 && !this.i) m.tip = 'Move the mouse off the screen to look round and shoot'; }
    this.hud.show(m);
  }
}
