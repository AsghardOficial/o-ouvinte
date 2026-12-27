// O CILINDRO DO CARRILHAO: uma caixa de musica gigante no alto da torre. Cada pino e uma nota; quando ele passa pelo martelo,
// o sino daquela trilha toca. O cenario desenha, o roteiro descobre a hora exata de cada nota pela mesma conta.
export const CIL = { y: 42.2, r: 1.9, l: 9.0, martelo: -1.31, zs: -2.95, ys: 45.95 };
export const ESC = [-12, -9, -7, -5, -2, 0, 3, 5, 7, 10, 12, 14, 15, 17, 19, 20, 22, 24, 26, 27, 29, 31];      // uma trilha por nota (em semitons)
export const xDe = (i) => -3.95 + i * 7.9 / (ESC.length - 1);
// melodia original: 32 tempos por volta. [tempo, nota]
const CANTO = [[0, 24], [2, 27], [3, 29], [4, 31], [6, 29], [7, 27], [8, 24], [10, 22], [11, 24], [12, 19], [15, 22], [16, 24], [18, 27], [19, 29], [20, 26], [22, 24], [23, 22], [24, 20], [26, 22], [27, 24], [28, 19], [30, 15], [31, 17]];
const BAIXO = [[0, 3, 7, 12, 15, 12, 7, 3], [-2, 3, 7, 10, 15, 10, 7, 3], [-5, 3, 7, 12, 14, 12, 7, 3], [-7, 0, 5, 12, 15, 12, 5, 0]].map(a => a.map(n => n === 0 ? 0 : n));
export const PINOS = []; for (const [k, n] of CANTO) PINOS.push({ k, n, f: 1 }); BAIXO.forEach((b, c) => b.forEach((n, i) => { const m = ESC.includes(n) ? n : n + 12; if (!PINOS.some(p => p.k === c * 8 + i && p.n === m)) PINOS.push({ k: c * 8 + i, n: m, f: .45 }); }));
for (const p of PINOS) { p.i = ESC.indexOf(p.n); p.a = CIL.martelo - p.k / 32 * 2 * Math.PI; }
// todas as notas entre t0 e t1, dado o angulo do cilindro em funcao do tempo
export function toques(ang, t0, t1) { const s = []; for (const p of PINOS) { const v = (t) => Math.floor((ang(t) + p.a - CIL.martelo) / (2 * Math.PI) + 1e-9); let a = v(t0); for (let t = t0 + .004; t < t1; t += .004) { const b = v(t); if (b > a) s.push({ t, i: p.i, n: p.n, f: p.f }); a = b; } } return s.sort((x, y) => x.t - y.t); }
