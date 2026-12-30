// The career: three levels, two jobs in each. Everything that changes when you are promoted is listed here, in the order it happens.
// n: how many slides he wants. s: his own slides, one of them at a time; the rest are things all clients ask for (see ASK). last: his own comes at the end.
// t: the line to type, a: the picture to draw (see ART in pitch.js) or the task to do (see tasks.js), bg, fg and k: paper, ink and pen.
// r: how hard the leprechauns push. cap: how many at once. pace: seconds between rushes, more or less. gap: seconds between arrivals.
// back: how long you stay short of one after soaking him. calm: how long it stays quiet when you have soaked them all. boss: when the Big Fella walks in
export const LEVELS = [
  { name: 'Junior', spot: 'The desk by the lift', hour: 0, notes: ['do what it says', 'ask nobody', 'smile'], file: '_v1.deck', jobs: [
    { who: 'The office kitchen', ask: 'They need a sign for the sink. Everybody starts somewhere.', r: { cap: 2, pace: 1.45, back: 6.5, calm: 7.5, gap: 5 }, n: 2, s: [{ bg: '#f4f1ea', fg: '#1b1b19', k: '#2b6db0', t: 'Wash your mug', a: 'mug' }, { bg: '#f6d9d2', fg: '#1b1b19', k: '#c2182f', t: 'We love you', a: 'heart' }, { bg: '#dff0ee', fg: '#12303c', k: '#b5521b', t: 'That was my yoghurt', a: 'face' }, { bg: '#e9e4f2', fg: '#1b1b19', k: '#5a3fa0', t: 'The fridge is watching', a: 'star' }] },
    { who: 'Rainbow Savings Bank', ask: 'Somebody senior forgot this one. It is yours now.', r: { cap: 2, pace: 1.3, back: 6, calm: 6.5, gap: 4.4 }, n: 2, s: [{ bg: '#f2ead6', fg: '#1b1b19', k: '#d9472a', t: 'Trust us, we have gold', a: 'coin' }, { bg: '#146b3a', fg: '#f2ead6', k: '#f0b429', t: 'We put a hat on it', a: 'hat' }, { bg: '#1d3f8a', fg: '#f2ead6', k: '#f0b429', t: 'Your money went up once', a: 'sales' }] }] },
  { name: 'Senior', spot: 'The desk by the window', hour: 1, promo: 'A desk by the window, with the whole river in it. Bigger clients too.', notes: ['smile', 'do not mention', 'the leprechauns'], file: '_FINAL_final_v31.deck', jobs: [
    { who: 'Liffey Bottled Water', ask: 'A whole campaign for water from the river. Three slides.', r: { cap: 3, pace: 1.15, back: 5, calm: 5.5, gap: 3.6 }, n: 3, s: [{ bg: '#0f5f8a', fg: '#eef6f4', k: '#ffc53d', t: 'It is wet and so are you', a: 'sales' }, { bg: '#f4c3cf', fg: '#1b1b19', k: '#c2182f', t: 'Now with less seagull', a: 'heart' }, { bg: '#dff0ee', fg: '#12303c', k: '#1273a8', t: 'May contain ducks', a: 'wave' }] },
    { who: 'Dublin Umbrellas', ask: 'They want to look optimistic. In Dublin.', r: { cap: 3, pace: 1.08, back: 4.8, calm: 5, gap: 3.3 }, n: 3, s: [{ bg: '#e6b43c', fg: '#1b1b19', k: '#1d3f8a', t: 'It might not rain', a: 'umbrella' }, { bg: '#cfe0e8', fg: '#12303c', k: '#1273a8', t: 'It is raining', a: 'wave' }, { bg: '#1d3f8a', fg: '#f2ead6', k: '#ff7a4d', t: 'We told you so', a: 'sales' }] }] },
  { name: 'Creative Director', spot: 'The corner office', hour: 2, promo: 'You get the corner office. The leprechauns come with it.', notes: ['say big idea', 'nod slowly', 'leave early'], file: '_the_big_idea.deck', jobs: [
    { who: 'Ireland', ask: 'The whole island is your client. Think big.', r: { cap: 3, pace: 1.05, back: 4.6, calm: 4.8, gap: 3.1 }, n: 3, s: [{ bg: '#146b3a', fg: '#f2ead6', k: '#f3d84c', t: 'Small island, big sky', a: 'star' }, { bg: '#dff0ee', fg: '#12303c', k: '#1273a8', t: 'Bring a second coat', a: 'umbrella' }, { bg: '#f2ead6', fg: '#1b1b19', k: '#2f9d57', t: 'They are real', a: 'hat' }] },
    { who: 'Big Fella Hats', ask: 'The biggest client you have. He may come in person.', r: { cap: 3, pace: 1, back: 4.5, calm: 4.5, gap: 3, boss: 20 }, n: 3, last: true, s: [{ bg: '#f7f4ec', fg: '#1b1b19', k: '#1d3f8a', t: 'Approved', a: 'sign' }, { bg: '#1b1b19', fg: '#f3d84c', k: '#ff6a3d', t: 'Approved, for now', a: 'sign' }, { bg: '#e9a23b', fg: '#1b1b19', k: '#7a1f12', t: 'Signed and regretted', a: 'sign' }] }] } ];
// What clients say to everybody. Each is a task (tasks.js, jokes.js) with a few ways of putting it, and every client gets one or two of them besides a slide of his own.
// mix: two ideas, their names and their colours. Change the colours and the blender works out the rest. easy: fit for a first day
const ASK = {
  logo: { easy: 1, v: [{ bg: '#f2ead6', fg: '#1b1b19', k: '#d9472a', t: 'Make the logo bigger', logo: 'bank' }, { bg: '#e9a23b', fg: '#1b1b19', k: '#7a1f12', t: 'No, bigger than that', a: 'mega', logo: 'hat' }, { bg: '#1b1b19', fg: '#f3d84c', k: '#ff6a3d', t: 'Make the logo bigger', logo: 'hat' }] },
  monster: { easy: 1, v: [{ bg: '#f4c3cf', fg: '#1b1b19', k: '#c2182f', t: 'Half duck, half seagull', mix: [{ n: 'Duck', c: '#ffc53d' }, { n: 'Seagull', c: '#7fa3bd' }] }, { bg: '#e4ecd8', fg: '#1b1b19', k: '#2f7d4a', t: 'Can we have both', mix: [{ n: 'Classic', c: '#c98f52' }, { n: 'Modern', c: '#8f7fe0' }] }, { bg: '#20343d', fg: '#eef6f4', k: '#ff7a4d', t: 'Serious but fun', mix: [{ n: 'Fun', c: '#f2559a' }, { n: 'Serious', c: '#9aa7b0' }] }] },
  blender: { v: [{ bg: '#cfe0e8', fg: '#12303c', k: '#1273a8', t: 'Sunny and raining', mix: [{ n: 'Sunny', c: '#ff8a3d' }, { n: 'Rainy', c: '#4a90d9' }] }, { bg: '#f4f1ea', fg: '#1b1b19', k: '#2f7d4a', t: 'Bold but also quiet', mix: [{ n: 'Bold', c: '#ff5a4a' }, { n: 'Quiet', c: '#4fb58c' }] }, { bg: '#f6e3b8', fg: '#1b1b19', k: '#7a2f8a', t: 'Everyone gets a say', mix: [{ n: 'Sales', c: '#e94f8a' }, { n: 'Legal', c: '#7ac943' }] }] },
  pop: { easy: 1, v: [{ bg: '#ffd23f', fg: '#1b1b19', k: '#d7263d', t: 'Make it pop' }, { bg: '#d9ecf7', fg: '#12303c', k: '#f0592b', t: 'It needs more pop' }] },
  call: { v: [{ bg: '#eef1f5', fg: '#1b1b19', k: '#2b6db0', t: 'Can you see my screen' }, { bg: '#f4f1ea', fg: '#1b1b19', k: '#2f7d4a', t: 'This could be an email' }] },
  final: { v: [{ bg: '#e7ecef', fg: '#1b1b19', k: '#2b6db0', t: 'This one is final' }, { bg: '#f6d9d2', fg: '#1b1b19', k: '#c2182f', t: 'Final, really final' }] },
  blue: { v: [{ bg: '#f7f4ec', fg: '#1b1b19', k: '#1d3f8a', t: 'Can we try it in blue' }, { bg: '#1c2430', fg: '#eef1f5', k: '#5b9bf0', t: 'Blue, but bluer' }] },
  thread: { easy: 1, v: [{ bg: '#f4f1ea', fg: '#1b1b19', k: '#d9472a', t: 'Just a small change' }, { bg: '#dff0ee', fg: '#12303c', k: '#1273a8', t: 'One tiny tweak' }] },
  box: { easy: 1, v: [{ bg: '#cfe6dc', fg: '#1b1b19', k: '#b5521b', t: 'Think outside the box' }, { bg: '#2b2350', fg: '#f2ead6', k: '#ffc53d', t: 'Bring a big idea' }] } };
export const JOBS = LEVELS.flatMap((L, l) => L.jobs.map((j, k) => ({ ...j, level: l, k, of: L.jobs.length })));
// Deal the slides for a job. The requests come out of a bag that is only filled again when it is empty, and the bag is remembered in this browser: nobody gets the same one twice until
// they have had them all, whether they lose, win or come back tomorrow. The ways of putting it, and the client's own slides, take turns
const mixed = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let M = null; const memory = () => { if (M) return M; try { M = JSON.parse(localStorage.getItem('job-deal')); } catch { } if (!M || !Array.isArray(M.bag) || !M.turn) M = { bag: [], turn: {}, last: [] }; M.bag = M.bag.filter(k => ASK[k]); M.last ||= []; return M; };
export function deal(i) {
  const m = memory(), J = JOBS[i], turn = (k, L) => { const n = m.turn[k] = (m.turn[k] ?? Math.floor(Math.random() * L.length) - 1) + 1; return L[n % L.length]; }, own = turn('client' + i, J.s), got = [], N = J.n - 1;
  for (let c = 0; c < N; c++) { const fits = k => !got.some(g => g.k === k) && (i || ASK[k].easy); let k = m.bag.find(fits); if (!k) { const more = mixed(Object.keys(ASK).filter(k => !m.bag.includes(k))), old = k => m.last.slice(-3).includes(k); m.bag.push(...more.filter(k => !old(k)), ...more.filter(old)); k = m.bag.find(fits); } m.bag.splice(m.bag.indexOf(k), 1); m.last = [...m.last, k].slice(-4); got.push({ k, s: { a: k, ...turn(k, ASK[k].v) } }); }
  try { localStorage.setItem('job-deal', JSON.stringify(m)); } catch { } const L = got.map(g => g.s); L.splice(J.last ? N : i ? Math.floor(Math.random() * (N + 1)) : 0, 0, own); return L;
}
export const ASKS = ASK;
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
