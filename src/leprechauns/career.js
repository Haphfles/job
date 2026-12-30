// The career: three levels, two jobs in each. Everything that changes when you are promoted is listed here, in the order it happens.
// t: the line to type, a: the picture to draw (see ART in pitch.js), bg, fg and k: paper, ink and pen.
// r: how hard the leprechauns push. cap: how many at once. pace: seconds between rushes, more or less. gap: seconds between arrivals.
// back: how long you stay short of one after soaking him. calm: how long it stays quiet when you have soaked them all. boss: when the Big Fella walks in
export const LEVELS = [
  { name: 'Junior', spot: 'The desk by the lift', hour: 0, notes: ['do what it says', 'ask nobody', 'smile'], file: '_v1.deck', jobs: [
    { who: 'The office kitchen', ask: 'They need a sign for the sink. Everybody starts somewhere.', r: { cap: 2, pace: 1.45, back: 6.5, calm: 7.5, gap: 5 }, s: [{ bg: '#f4f1ea', fg: '#1b1b19', k: '#2b6db0', t: 'Wash your mug', a: 'mug' }, { bg: '#f6d9d2', fg: '#1b1b19', k: '#c2182f', t: 'We love you', a: 'heart' }] },
    { who: 'Rainbow Savings Bank', ask: 'Somebody senior forgot this one. It is yours now.', r: { cap: 2, pace: 1.3, back: 6, calm: 6.5, gap: 4.4 }, s: [{ bg: '#f2ead6', fg: '#1b1b19', k: '#d9472a', t: 'Trust us, we have gold', a: 'coin' }, { bg: '#146b3a', fg: '#f2ead6', k: '#f0b429', t: 'We put a hat on it', a: 'hat' }] }] },
  { name: 'Senior', spot: 'The desk by the window', hour: 1, promo: 'A desk by the window, with the whole river in it. Bigger clients too.', notes: ['smile', 'do not mention', 'the leprechauns'], file: '_FINAL_final_v31.deck', jobs: [
    { who: 'Liffey Bottled Water', ask: 'A whole campaign for water from the river. Three slides.', r: { cap: 3, pace: 1.15, back: 5, calm: 5.5, gap: 3.6 }, s: [{ bg: '#0f5f8a', fg: '#eef6f4', k: '#ffc53d', t: 'It is wet and so are you', a: 'sales' }, { bg: '#f4c3cf', fg: '#1b1b19', k: '#c2182f', t: 'Now with less seagull', a: 'heart' }, { bg: '#dff0ee', fg: '#12303c', k: '#1273a8', t: 'May contain ducks', a: 'wave' }] },
    { who: 'Dublin Umbrellas', ask: 'They want to look optimistic. In Dublin.', r: { cap: 3, pace: 1.08, back: 4.8, calm: 5, gap: 3.3 }, s: [{ bg: '#e6b43c', fg: '#1b1b19', k: '#1d3f8a', t: 'It might not rain', a: 'umbrella' }, { bg: '#cfe0e8', fg: '#12303c', k: '#1273a8', t: 'It is raining', a: 'wave' }, { bg: '#1d3f8a', fg: '#f2ead6', k: '#ff7a4d', t: 'We told you so', a: 'sales' }] }] },
  { name: 'Creative Director', spot: 'The corner office', hour: 2, promo: 'You get the corner office. The leprechauns come with it.', notes: ['say big idea', 'nod slowly', 'leave early'], file: '_the_big_idea.deck', jobs: [
    { who: 'Ireland', ask: 'The whole island is your client. Think big.', r: { cap: 3, pace: 1.05, back: 4.6, calm: 4.8, gap: 3.1 }, s: [{ bg: '#146b3a', fg: '#f2ead6', k: '#f3d84c', t: 'Small island, big sky', a: 'star' }, { bg: '#dff0ee', fg: '#12303c', k: '#1273a8', t: 'Bring a second coat', a: 'umbrella' }, { bg: '#f2ead6', fg: '#1b1b19', k: '#2f9d57', t: 'They are real', a: 'hat' }] },
    { who: 'Big Fella Hats', ask: 'The biggest client you have. He may come in person.', r: { cap: 3, pace: 1, back: 4.5, calm: 4.5, gap: 3, boss: 20 }, s: [{ bg: '#1b1b19', fg: '#f3d84c', k: '#ff6a3d', t: 'Make the logo bigger', a: 'star' }, { bg: '#e9a23b', fg: '#1b1b19', k: '#7a1f12', t: 'No, bigger than that', a: 'face' }, { bg: '#f7f4ec', fg: '#1b1b19', k: '#1d3f8a', t: 'Approved', a: 'sign' }] }] } ];
export const JOBS = LEVELS.flatMap((L, l) => L.jobs.map((j, k) => ({ ...j, level: l, k, of: L.jobs.length })));
export const first = l => JOBS.findIndex(j => j.level === l);
const KEY = 'job-level', Q = new URLSearchParams(globalThis.location?.search || '');
// how far you have come, kept in this browser. ?level=2 or ?level=3 opens the door early
export const reached = () => { let n = 0; try { n = +localStorage.getItem(KEY) || 0; } catch { } return Math.min(LEVELS.length - 1, Math.max(n, (+Q.get('level') || 1) - 1)); };
export const reach = l => { try { if (l > (+localStorage.getItem(KEY) || 0)) localStorage.setItem(KEY, String(l)); } catch { } };
export const opening = () => Math.min(reached(), Q.has('level') ? Math.max(0, (+Q.get('level') || 1) - 1) : reached());
// the three steps on the start screen
export class Ladder {
  constructor(pick) { this.el = document.querySelector('#career'); this.go = document.querySelector('#go'); this.b = LEVELS.map((L, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b></b><span></span>'; b.firstChild.textContent = L.name; b.addEventListener('click', () => pick(i)); this.el?.append(b); return b; }); }
  show(at, playing) { const n = reached(), k = [at, playing, n].join(); if (k === this.k) return; this.k = k; this.b.forEach((b, i) => { b.disabled = i > n; b.setAttribute('aria-pressed', String(i === at)); b.lastChild.textContent = i > n ? 'Not promoted yet' : LEVELS[i].spot; }); document.querySelector('#menu')?.classList.toggle('mid', playing); if (this.go) this.go.textContent = playing ? 'Back to work' : 'Start work'; }
}
