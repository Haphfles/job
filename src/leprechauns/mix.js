// What two paints really make. A screen adds light, paint takes it away, so averaging two hex colours gives the wrong answer (yellow and blue would be grey, and they are green).
// Each colour is turned into the smoothest paint that looks exactly like it: how much light it gives back at 36 wavelengths, from violet to red (Burns, 2017). The paints are mixed
// the way a paint shop predicts it, by how much each one absorbs and scatters (Kubelka and Munk, 1931), and what comes back is looked at in daylight (D65, CIE 1931 observer).
const N = 36, D65 = [49.98, 54.65, 82.75, 91.49, 93.43, 86.68, 104.87, 117.01, 117.81, 114.86, 115.92, 108.81, 109.35, 107.80, 104.79, 107.69, 104.41, 104.05, 100, 96.33, 95.79, 88.69, 90.01, 89.60, 87.70, 83.29, 83.70, 80.03, 80.21, 82.28, 78.28, 69.72, 71.61, 74.35, 61.60, 69.89];
// the eye, as sums of bell curves (Wyman, Sloan and Shirley, 2013)
const g = (l, m, a, b) => Math.exp(-.5 * ((l - m) / (l < m ? a : b)) ** 2), EYE = l => [1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8)];
const RGB = [[3.2404542, -1.5371385, -.4985314], [-.969266, 1.8760108, .041556], [.0556434, -.2040259, 1.0572252]], T = RGB.map(r => D65.map((d, i) => { const e = EYE(380 + i * 10); return d * (r[0] * e[0] + r[1] * e[1] + r[2] * e[2]); })); for (const r of T) { const s = r.reduce((a, b) => a + b); for (let i = 0; i < N; i++) r[i] /= s; } // white paper is white
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, srgb = v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055;
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), hex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const solve = (A, b) => { const n = b.length; for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (f) { for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; } } } for (let c = n - 1; c >= 0; c--) { for (let k = c + 1; k < n; k++) b[c] -= A[c][k] * b[k]; b[c] /= A[c][c]; } return b; };
// the smoothest curve between 0 and 1 that is this colour in daylight
export function paint(h) {
  const want = rgb(h).map(v => Math.max(.002, Math.min(.995, lin(v)))), z = new Array(N).fill(0), L = [0, 0, 0];
  for (let it = 0; it < 60; it++) {
    const A = Array.from({ length: N + 3 }, () => new Array(N + 3).fill(0)), F = new Array(N + 3).fill(0); for (let i = 0; i < N; i++) { const t = Math.tanh(z[i]), s = (1 - t * t) / 2, w = L[0] * T[0][i] + L[1] * T[1][i] + L[2] * T[2][i]; A[i][i] = (i && i < N - 1 ? 4 : 2) - 2 * t * s * w; if (i) A[i][i - 1] = -2; if (i < N - 1) A[i][i + 1] = -2; F[i] = (i && i < N - 1 ? 4 : 2) * z[i] - (i ? 2 * z[i - 1] : 0) - (i < N - 1 ? 2 * z[i + 1] : 0) + s * w; for (let k = 0; k < 3; k++) { A[i][N + k] = A[N + k][i] = T[k][i] * s; F[N + k] += T[k][i] * (t + 1) / 2; } }
    for (let k = 0; k < 3; k++) F[N + k] -= want[k]; const d = solve(A, F.map(v => -v)), m = Math.max(...d.slice(0, N).map(Math.abs)), q = Math.min(1, 1.5 / m); for (let i = 0; i < N; i++) z[i] += d[i] * q; for (let k = 0; k < 3; k++) L[k] += d[N + k] * q; if (m < 1e-8) break;
  }
  return z.map(v => (Math.tanh(v) + 1) / 2);
}
const seen = R => T.map(r => srgb(Math.max(0, r.reduce((s, t, i) => s + t * R[i], 0)))), KS = r => (1 - r) ** 2 / (2 * r);
// so much of the second paint in the first, from 0 to 1
export const blend = (A, B, t) => hex(seen(A.map((a, i) => { const k = KS(a) * (1 - t) + KS(B[i]) * t; return 1 + k - Math.sqrt(k * k + 2 * k); })));
export const ramp = (a, b, n = 33) => { const A = paint(a), B = paint(b); return Array.from({ length: n }, (_, i) => i ? i < n - 1 ? blend(A, B, i / (n - 1)) : b : a); };
