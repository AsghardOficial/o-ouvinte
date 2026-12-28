// Personagem 2D recortado (estilo 2): corpo comprido, cabeca em bola pequena, contorno de tinta e luz de verdade.
// Cada parte e desenhada em DUAS telas ao mesmo tempo: a cor (com a tinta) e o relevo (para onde a superficie aponta + tipo de material).
// O shader usa o relevo para a luz do cenario, do fogo, do sol e do buraco negro baterem no corpo.
// Unidades em metros, y para cima, (0,0) entre os pes. giro 0 = frente, 1 = direita da tela, 2 = costas, -1 = esquerda.
import { THREE, H, ESC, lim, mix, passo, sorteio, acaso, TAU, PI } from './nucleo.js';
import { simbolo, COR_EL, memo, tela } from './texturas.js';

const hx = c => new THREE.Color(c), { sin, cos, abs, sign, hypot, atan2, min, max, sqrt } = Math;
export const TINTA = '#17102b';
const guardaTom = new Map();
/** clareia (k>0) ou escurece (k<0) uma cor css; escurecer puxa para o roxo */
export function tom(c, k) {
  const q = Math.round(k * 50) / 50, ch = c + '|' + q; let v = guardaTom.get(ch); if (v) return v;
  const a = hx(c); a.convertLinearToSRGB(); const b = q > 0 ? [1, .96, .86] : [.13, .07, .22], m = abs(q); v = `rgb(${[a.r, a.g, a.b].map((x, i) => Math.round(255 * mix(x, b[i], m))).join(',')})`; if (guardaTom.size > 4000) guardaTom.clear(); guardaTom.set(ch, v); return v;
}

export const BASE = {
  x: 0, y: 0, tronco: 0, giro: 0, estica: 1,
  cab: { giro: 0, incl: 0, sobe: 0, x: 0, y: 0 }, olho: 'normal', olhoD: null, olhar: [0, 0], boca: 'linha', abre: .5, sobr: { alt: 0, ang: 0 }, corado: 0, suor: 0,
  maoE: [-.215, -.505], maoD: [.215, -.505], dobraE: -1, dobraD: 1, tipoE: 'relax', tipoD: 'relax', angE: 0, angD: 0,
  peE: [-.088, 0], peD: [.088, 0], joelhoE: 1, joelhoD: 1, pontaE: 0, pontaD: 0, flutua: 0, vento: 0, poder: 0, senta: 0,
};
/** monta uma pose a partir da base (junta cab e sobr) */
export const pose = (...os) => os.reduce((a, o) => ({ ...a, ...o, cab: { ...a.cab, ...(o.cab || {}) }, sobr: { ...a.sobr, ...(o.sobr || {}) } }), BASE);

// ---------- medidas do corpo comprido (a cabeca cabe ~5,2 vezes na altura)
export const D = { quadril: .925, tronco: .48, ombro: .412, lomb: .150, braco: .300, ante: .290, coxa: .429, canela: .4195, r: .176, pescoco: .034, tornozelo: .070 };
function braco2(s, e, a, b, lado, S, forca) {
  let dx = e[0] - s[0], dy = e[1] - s[1], d = hypot(dx, dy) || 1e-4; const m = (a + b) * .9985; if (d > m) { dx *= m / d; dy *= m / d; d = m; e = [s[0] + dx, s[1] + dy]; } const ca = lim((a * a + d * d - b * b) / (2 * a * d), -1, 1), h = a * sqrt(max(0, 1 - ca * ca)), ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
  const k = passo(.22, .5, abs(S)), vx = mix(lado * .75, -sign(S || 1) * .8, k), f = lim((nx * vx - ny * .62) * 2.6, -1, 1), q = forca ?? f * (1.5 - .5 * f * f); return [[s[0] + ux * a * ca + nx * h * q, s[1] + uy * a * ca + ny * h * q], e];
}
function ik(s, e, a, b, dir) { let dx = e[0] - s[0], dy = e[1] - s[1], d = hypot(dx, dy) || 1e-4; const m = (a + b) * .9985; if (d > m) { dx *= m / d; dy *= m / d; d = m; e = [s[0] + dx, s[1] + dy]; } const k = lim((a * a + d * d - b * b) / (2 * a * d), -1, 1), A = atan2(dy, dx) + dir * Math.acos(k); return [[s[0] + cos(A) * a, s[1] + sin(A) * a], e]; }

// ---------- pincel duplo: pinta a cor e o relevo juntos
const cn = (x, y, m) => `rgb(${Math.round((x * .5 + .5) * 255)},${Math.round((y * .5 + .5) * 255)},${Math.round(m * 255)})`;
/** materiais (canal azul do relevo): pano, pele, cabelo brilhante, liso sem luz, aceso */
export const M = { pano: .12, pele: .45, cabelo: .70, cacho: .82, aceso: 1 };
const esferaN = mt => memo('esfN' + mt, () => { const N = 128, [c, g] = tela(N, N), d = g.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let x = (i + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1; const r = hypot(x, y); if (r > .985) { x *= .985 / r; y *= .985 / r; } const o = (j * N + i) * 4; d.data[o] = (x * .5 + .5) * 255; d.data[o + 1] = (y * .5 + .5) * 255; d.data[o + 2] = mt * 255; d.data[o + 3] = 255; } g.putImageData(d, 0, 0); return c; });
export class Pincel {
  constructor(g, n) { this.g = g; this.n = n; this.lw = .006; this.det = 0; this.m = [1, 0, 0, 1]; this.p = []; }
  guarda() { this.g.save(); this.n.save(); this.p.push(this.m); }
  volta() { this.g.restore(); this.n.restore(); this.m = this.p.pop(); }
  move(x, y) { this.g.translate(x, y); this.n.translate(x, y); }
  gira(a) { this.g.rotate(a); this.n.rotate(a); const [A, B, C, E] = this.m, c = cos(a), s = sin(a); this.m = [A * c + B * s, -A * s + B * c, C * c + E * s, -C * s + E * c]; }
  escala(x, y) { this.g.scale(x, y); this.n.scale(x, y); const [A, B, C, E] = this.m, a = sign(x) || 1, b = sign(y) || 1; this.m = [A * a, B * b, C * a, E * b]; }
  corta(c) { this.g.clip(c); this.n.clip(c); }
  dir(x, y) { const m = this.m; return [m[0] * x + m[1] * y, m[2] * x + m[3] * y]; }
  liso(mt, x = 0, y = 0) { const [a, b] = this.dir(x, y); return cn(a, b, mt); }
  /** relevo de cilindro ao longo de A-B com largura w; k = quao redondo; base = inclinacao extra */
  cil(A, B, w, mt, k = .92, bx = 0, by = 0) { const dx = B[0] - A[0], dy = B[1] - A[1], d = hypot(dx, dy) || 1e-4, px = -dy / d, py = dx / d, h = w / 2, q = this.n.createLinearGradient(A[0] - px * h, A[1] - py * h, A[0] + px * h, A[1] + py * h); for (let i = 0; i <= 8; i++) { const s = (i / 4 - 1); let x = px * s * k + bx, y = py * s * k + by; const r = hypot(x, y); if (r > .98) { x *= .98 / r; y *= .98 / r; } const [a, b] = this.dir(x, y); q.addColorStop(i / 8, cn(a, b, mt)); } return q; }
  tinta(c, k = 1, cor = TINTA) { const g = this.g; g.strokeStyle = cor; g.lineWidth = this.lw * 2 * k; g.stroke(c); }
  /** contorno + cor + relevo */
  peca(c, cor, rel, k = 1) { if (k > 0) this.tinta(c, k); this.g.fillStyle = cor; this.g.fill(c); if (rel) { this.n.fillStyle = rel; this.n.fill(c); } }
  risca(c, cor, w, rel) { this.g.strokeStyle = cor; this.g.lineWidth = w; this.g.stroke(c); if (rel) { this.n.strokeStyle = rel; this.n.lineWidth = w; this.n.stroke(c); } }
  /** relevo de esfera dentro do caminho c */
  esfera(c, x, y, rx, ry, mt) { const n = this.n, [A, B, C, E] = this.m; n.save(); if (c) n.clip(c); n.translate(x, y); n.transform(A, B, C, E, 0, 0); n.drawImage(esferaN(mt), -rx, -ry, rx * 2, ry * 2); n.restore(); }
  /** sombra pintada so por cima do que ja existe */
  sombra(c, a = .3, dx = 0, dy = 0, cor = '20,8,48') { const g = this.g; g.save(); g.globalCompositeOperation = 'source-atop'; g.translate(dx, dy); g.fillStyle = `rgba(${cor},${a})`; g.fill(c); g.restore(); }
}
// caminhos (todos no mesmo sentido, para a uniao nao abrir buraco)
const P2 = f => { const p = new Path2D(); f(p); return p; };
function quadr(p, A, B, a, b) { const dx = B[0] - A[0], dy = B[1] - A[1], d = hypot(dx, dy) || 1e-4, x = -dy / d / 2, y = dx / d / 2; p.moveTo(A[0] + x * a, A[1] + y * a); p.lineTo(B[0] + x * b, B[1] + y * b); p.lineTo(B[0] - x * b, B[1] - y * b); p.lineTo(A[0] - x * a, A[1] - y * a); p.closePath(); }
const circ = (p, x, y, r, r2 = r, a = 0) => { p.moveTo(x + cos(a) * r, y + sin(a) * r); p.ellipse(x, y, max(r, 0), max(r2, 0), a, 0, TAU, true); p.closePath(); };
const poli = (p, pts, fecha) => { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (fecha) p.closePath(); };
const caps = (p, A, B, a, b) => { quadr(p, A, B, a, b); circ(p, A[0], A[1], a / 2); circ(p, B[0], B[1], b / 2); };
const entre = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

// ---------- maos: esqueleto 3D pequeno (3 falanges por dedo), projetado e desenhado com tinta
const DEDOS = [[.083, .0292, [.036, .025, .019], .0110], [.088, .0098, [.040, .028, .020], .0114], [.084, -.0098, [.036, .026, .019], .0109], [.075, -.0282, [.028, .020, .017], .0098]], POL = [[.020, .027, .004], [.041, .032, .025], .0134];
/** d = [no, meio, ponta, abre] de cada dedo; p = [abre, fecha, dobra1, dobra2] do polegar; r = rolagem (0 = palma para nos, 180 = costas) */
export const MAOS = {
  relax: { d: [[20, 28, 14, 4], [25, 33, 17, 1], [30, 37, 19, -2], [34, 41, 21, -6]], p: [32, 26, 12, 12], r: 146 },
  aberta: { d: [[-4, 6, 4, 11], [-5, 5, 3, 2], [-4, 6, 4, -8], [-3, 8, 5, -19]], p: [60, 6, -4, -6], r: 6 },
  palma: { d: [[0, 4, 3, 3], [0, 4, 3, 1], [0, 4, 3, -2], [0, 6, 4, -5]], p: [44, 14, 4, 4], r: 0 },
  punho: { d: [[82, 98, 56, 2], [84, 100, 56, 0], [84, 100, 56, -1], [82, 98, 56, -3]], p: [26, 58, 40, 46], r: 16 },
  aponta: { d: [[2, 4, 3, 2], [82, 98, 56, 0], [84, 100, 56, -1], [82, 98, 56, -3]], p: [26, 56, 40, 46], r: 18 },
  peteleco: { d: [[54, 98, 40, 0], [12, 20, 12, 3], [16, 24, 14, -6], [18, 28, 16, -14]], p: [24, 44, 26, 30], r: 30 },
  segura: { d: [[40, 46, 26, 3], [42, 48, 28, 0], [44, 50, 28, -3], [46, 52, 30, -6]], p: [48, 40, 16, 18], r: 42 },
  garra: { d: [[-12, 54, 40, 13], [-10, 52, 38, 3], [-10, 54, 40, -8], [-8, 56, 42, -20]], p: [62, 18, 26, 30], r: 12 },
  joia: { d: [[84, 98, 56, 2], [84, 100, 56, 0], [84, 100, 56, -1], [82, 98, 56, -3]], p: [78, 4, -6, -8], r: 14 },
};
const nums = m => [...m.d.flat(), ...m.p, m.r], deNums = v => ({ d: [0, 1, 2, 3].map(i => v.slice(i * 4, i * 4 + 4)), p: v.slice(16, 20), r: v[20] });
/** desenha a mao com o punho em (0,0) e os dedos para +x. lado: -1 mao da esquerda da tela, 1 da direita */
export function mao(p, pele, ps, lado = 1, k = 1, unha = null) {
  const g = p.g, G = PI / 180, cr = cos(ps.r * G), sr = sin(ps.r * G), pj = (x, y, z) => [x * k, (y * cr - z * sr) * lado * k, (y * sr + z * cr) * k], lw0 = p.lw, det = p.det; p.lw = lw0 * .82;
  const cadeia = (b, ls, r, angs) => { let q = b.slice(); const pts = [pj(...q)], dz = []; angs.forEach(([al, ph], j) => { const l = ls[j]; q = [q[0] + cos(ph) * cos(al) * l, q[1] + cos(ph) * sin(al) * l, q[2] + sin(ph) * l]; pts.push(pj(...q)); const dn = [sin(ph) * cos(al), sin(ph) * sin(al), -cos(ph)]; dz.push(dn[1] * sr + dn[2] * cr); }); return { pts, dz, r: r * k, z: (pts[1][2] + pts[2][2] + pts[3][2]) / 3 }; };
  const fs = DEDOS.map(([x, y, l, r], i) => { const [a, b, c, ab] = ps.d[i]; return { ...cadeia([x, y, 0], l, r, [[ab * G, a * G], [ab * G, (a + b) * G], [ab * G, (a + b + c) * G]]), dobra: a }; });
  const [ab, op, f1, f2] = ps.p, th = { ...cadeia(POL[0], POL[1], POL[2], [[ab * G, op * G * .7], [(ab - f1) * G, op * G], [(ab - f1 - f2) * G, op * G]]), dobra: op > 40 ? 90 : 0, pol: 1 };
  const dedo = f => {
    const P = f.pts, gr = []; let a = 0; for (let j = 1; j < 3; j++) { const u = [P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]], v = [P[j + 1][0] - P[j][0], P[j + 1][1] - P[j][1]], q = (u[0] * v[0] + u[1] * v[1]) / ((hypot(...u) || 1e-5) * (hypot(...v) || 1e-5)); if (q < .1) { gr.push([a, j]); a = j; } } gr.push([a, 3]); if (P[3][2] < P[0][2] - .004) gr.reverse();
    for (const [i0, i1] of gr) { const w = j => f.r * 2 * (1 - .05 * j), c = P2(q => { for (let j = i0; j < i1; j++) quadr(q, P[j], P[j + 1], w(j), w(j + 1)); for (let j = i0; j <= i1; j++) circ(q, P[j][0], P[j][1], w(j) / 2); }); p.tinta(c); g.fillStyle = pele; g.fill(c); for (let j = i0; j < i1; j++) { const s = P2(q => caps(q, P[j], P[j + 1], w(j), w(j + 1))); p.n.fillStyle = p.cil(P[j], P[j + 1], w(j), M.pele, .9); p.n.fill(s); }
      if (i1 === 3 && f.dz[2] > .12) { const A = P[2], B = P[3], an = atan2(B[1] - A[1], B[0] - A[0]), q = entre(A, B, .74), e = lim(f.dz[2] * 1.1, .25, 1), l = min(hypot(B[0] - A[0], B[1] - A[1]) * .42 + f.r * .35, f.r * .98); const un = P2(z => circ(z, q[0], q[1], max(l, f.r * .4), f.r * .66 * e, an)); g.fillStyle = unha || tom(pele, .42); g.fill(un); g.strokeStyle = tom(pele, -.42); g.lineWidth = p.lw * .55; g.stroke(un); }
      if (det > .22) { g.strokeStyle = tom(pele, -.40); g.lineWidth = p.lw * .55; for (let j = max(i0, 1); j < i1; j++) if (f.dz[j] > .3 || f.dz[j - 1] > .3) { const A = P[j - 1], B = P[j + 1], d = hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / d * f.r * .5, ny = (B[0] - A[0]) / d * f.r * .5; g.beginPath(); g.moveTo(P[j][0] + nx, P[j][1] + ny); g.quadraticCurveTo(P[j][0] + (B[0] - A[0]) / d * f.r * .35, P[j][1] + (B[1] - A[1]) / d * f.r * .35, P[j][0] - nx, P[j][1] - ny); g.stroke(); } } }
  };
  const hw = (h, e) => hypot(h * cr, e * sr) * k, a0 = hw(.0255, .021), a1 = hw(.036, .020), a2 = hw(.0425, .015);
  const tb = pj(.030, .022, .004), palma = P2(q => { q.moveTo(-.012 * k, a0); q.bezierCurveTo(.012 * k, a0, .030 * k, a1, .052 * k, a1); q.quadraticCurveTo(.080 * k, a2, .092 * k, a2 * .74); q.quadraticCurveTo(.100 * k, 0, .092 * k, -a2 * .74); q.quadraticCurveTo(.080 * k, -a2, .052 * k, -a1); q.bezierCurveTo(.030 * k, -a1, .012 * k, -a0, -.012 * k, -a0); q.closePath(); });
  const frente = f => f.dobra > 45 && f.z > .004 * k, tras = f => f.dobra > 45 && !frente(f), todos = [...fs, th].sort((a, b) => a.z - b.z);
  todos.filter(tras).forEach(dedo); p.tinta(palma); const bt = P2(q => circ(q, tb[0], tb[1], .021 * k, .019 * k)); if (!tras(th)) p.tinta(bt); todos.filter(f => !frente(f) && !tras(f)).forEach(dedo);
  g.fillStyle = pele; g.fill(palma); g.fill(bt); p.n.fillStyle = p.cil([0, 0], [.1 * k, 0], a1 * 2.3, M.pele, .78); p.n.fill(palma); p.n.fill(bt);
  if (cr < -.35 && fs[1].dobra > 45) { g.strokeStyle = tom(pele, -.42); g.lineWidth = p.lw * .8; for (const f of fs) { g.beginPath(); g.arc(f.pts[0][0] - .008 * k, f.pts[0][1], f.r * .8, -1.1, 1.1); g.stroke(); } }
  if (cr > .4 && fs[1].dobra < 45 && det > .1) { g.strokeStyle = tom(pele, -.34); g.lineWidth = p.lw * .6; g.beginPath(); g.moveTo(.074 * k, .030 * lado * cr * k); g.quadraticCurveTo(.052 * k, .010 * lado * cr * k, .060 * k, -.030 * lado * cr * k); g.moveTo(.062 * k, .032 * lado * cr * k); g.quadraticCurveTo(.030 * k, .010 * lado * cr * k, .010 * k, .012 * lado * cr * k); g.stroke(); }
  todos.filter(frente).filter(f => !f.pol).forEach(dedo); if (frente(th)) { dedo(th); g.fillStyle = pele; const b2 = P2(q => circ(q, ...entre(th.pts[0], th.pts[1], .1), th.r * .86)); g.fill(b2); } p.lw = lw0;
}

// ---------- cabelos: mecha = [lonRaiz, latRaiz, lonPonta, latPonta, raioPonta, largura, tom, curva]
const MECHAS = {
  teo: (() => { const r = sorteio(12), m = []; for (let i = 0; i < 11; i++) { const a = 72 + i * 21.6 + r() * 7; m.push([a, 24 + r() * 12, a + (r() - .5) * 26, -2 + r() * 22, 1.20 + r() * .12, .088, i % 2, .5]); } for (let i = 0; i < 11; i++) { const a = i * 32.7 + r() * 14; m.push([a, 54, a + 16, 44 + r() * 16, 1.28 + r() * .20, .10, i % 3 ? 0 : 1, .4]); } for (let i = 0; i < 6; i++) { const a = i * 60 + 20; m.push([a, 72, a + 30, 74 + r() * 8, 1.36 + r() * .22, .10, 0, .5]); }
    m.push([-14, 78, 26, 86, 1.78, .055, 0, 1.1]); m.push([-54, 56, -70, 2, 1.07, .10, 1, -.4], [-34, 62, -55, 14, 1.07, .10, 0, -.5], [34, 62, 54, 8, 1.08, .11, 0, .5], [58, 56, 74, -4, 1.08, .09, 1, .4], [-10, 68, -30, 24, 1.07, .10, 0, -.6], [38, 60, 58, 16, 1.10, .07, 2, .6], [12, 68, 20, 27, 1.07, .085, 2, .5], [2, 70, -8, 18, 1.07, .055, 0, -.7]); return m; })(),
  dante: (() => { const r = sorteio(5), m = []; for (let i = 0; i < 13; i++) { const a = i * 27.7 + r() * 10; m.push([a, 46 + r() * 8, a * .92 + 14, 58 + r() * 12, 1.42 + r() * .26, .11, i % 2, .7]); } for (let i = 0; i < 9; i++) { const a = i * 40; m.push([a, 64, a + 22, 80, 1.62 + r() * .34, .115, i % 3 === 0 ? 2 : 0, .8]); } m.push([-32, 46, -12, 64, 1.44, .11, 0, .7], [-4, 44, 16, 68, 1.66, .125, 2, .8], [28, 46, 38, 60, 1.48, .11, 0, .6], [10, 50, 30, 78, 1.95, .10, 2, .9], [-18, 56, 4, 84, 2.02, .09, 0, .9]); return m; })(),
  zeca: (() => { const r = sorteio(8), m = []; for (let i = 0; i < 11; i++) { const a = i * 32.7 + 10; m.push([a, 42, a + 10, 30 + r() * 24, 1.40 + r() * .28, .10, i % 2, .15]); } for (let i = 0; i < 8; i++) { const a = i * 45; m.push([a, 64, a + 24, 70, 1.56 + r() * .30, .105, 0, .1]); } m.push([-24, 62, -48, 18, 1.09, .10, 0, .2], [8, 62, 4, 22, 1.08, .085, 1, .1], [36, 60, 58, 20, 1.09, .095, 0, .2]); return m; })(),
};

const IRIS = { gravidade: '#8a58ff', fogo: '#e0601c', gelo: '#3fb2d8', raio: '#d99a10', planta: '#3f9a4c', agua: '#3672d8', vento: '#6f93a6', terra: '#8a5a34', x: '#6d5a4a' };
function olho(p, c, P, t, tipo, s) {
  // desenhado no lado direito; s = -1 espelha (canto de fora sempre em +x)
  const g = p.g, lw = p.lw, pele = c.pele, K = TINTA, ox = lim(P.olhar[0], -1.4, 1.4) * s, oy = lim(P.olhar[1], -1.4, 1.4), co = c.iris || IRIS[c.elemento] || '#7a5238', w = .0305, L = max(lw * 1.35, .0052);
  const pisca = ['normal', 'preguica', 'bravo'].includes(tipo) && ((t * .31 + (c.semente || 0) * .37) % 1) > .965; g.lineCap = g.lineJoin = 'round';
  const cilio = (x, y, a, l) => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(a - .3) * l * .6, y + sin(a - .3) * l * .6, x + cos(a) * l, y + sin(a) * l); g.strokeStyle = K; g.lineWidth = L * .72; g.stroke(); };
  if (tipo === 'fechado' || pisca) { g.strokeStyle = K; g.lineWidth = L * 1.15; g.beginPath(); g.moveTo(-w * .92, .004); g.quadraticCurveTo(0, -.0185, w, .003); g.stroke(); cilio(w * .7, -.0045, -.7, .010); cilio(w * .3, -.0072, -1.0, .009); if (c.cilios) cilio(w * .98, .002, -.35, .012); g.strokeStyle = tom(pele, -.32); g.lineWidth = lw * .5; g.beginPath(); g.arc(0, -.008, .034, PI * .28, PI * .72); g.stroke(); return; }
  if (tipo === 'feliz') { g.strokeStyle = K; g.lineWidth = L * 1.25; g.beginPath(); g.moveTo(-w * .9, -.010); g.quadraticCurveTo(0, .030, w * .95, -.010); g.stroke(); if (c.cilios) cilio(w * .9, -.006, .1, .012); return; }
  if (tipo === 'apertado') { g.strokeStyle = K; g.lineWidth = L * 1.2; g.beginPath(); g.moveTo(w * .85, .020); g.lineTo(-w * .55, 0); g.lineTo(w * .85, -.020); g.stroke(); return; }
  if (tipo === 'poder') { const b = g.createRadialGradient(0, 0, .008, 0, 0, .07); b.addColorStop(0, 'rgba(150,90,255,.95)'); b.addColorStop(.45, 'rgba(120,60,255,.45)'); b.addColorStop(1, 'rgba(110,50,255,0)'); g.fillStyle = b; g.fillRect(-.07, -.07, .14, .14); }
  // abertura da palpebra
  const cfg = { normal: [.0245, .0165, 0], preguica: [.0085, .0165, .001], bravo: [.0150, .0150, -.012], susto: [.036, .031, 0], poder: [.031, .027, 0], triste: [.0195, .0165, .009] }[tipo] || [.0245, .0165, 0], [cima, baixo, inc] = cfg, W2 = tipo === 'susto' || tipo === 'poder' ? w * 1.08 : w, i0 = [-W2, -.002 + inc], i1 = [W2, .003 - inc * .5], cy = 2 * cima - (i0[1] + i1[1]) / 2, by = -2 * baixo - (i0[1] + i1[1]) / 2;
  const forma = P2(q => { if (tipo === 'susto' || tipo === 'poder') circ(q, 0, .002, W2, cima); else { q.moveTo(i0[0], i0[1]); q.bezierCurveTo(-W2 * .55, cy * .74 + inc, W2 * .45, cy * .80 - inc, i1[0], i1[1]); q.bezierCurveTo(W2 * .62, by * .72, -W2 * .55, by * .74, i0[0], i0[1]); q.closePath(); } });
  // palpebra (pele mais escura em volta)
  if (tipo !== 'susto' && tipo !== 'poder') { g.fillStyle = tom(pele, -.13); g.beginPath(); g.moveTo(i0[0] * 1.02, i0[1]); g.bezierCurveTo(-W2 * .6, .036, W2 * .6, .036, i1[0] * 1.04, i1[1]); g.bezierCurveTo(W2 * .45, cy * .80 - inc, -W2 * .55, cy * .74 + inc, i0[0], i0[1]); g.fill(); g.strokeStyle = tom(pele, -.42); g.lineWidth = lw * .55; g.beginPath(); g.moveTo(-W2 * .86, .013 + inc * .8); g.bezierCurveTo(-W2 * .4, .036, W2 * .5, .036, W2 * .98, .015); g.stroke(); }
  g.save(); g.fillStyle = tipo === 'poder' ? '#150a2e' : '#fffaf2'; g.fill(forma); g.clip(forma);
  { const rI = tipo === 'susto' ? .0150 : tipo === 'poder' ? .0225 : .0188, x = ox * .0105, y = oy * .0085 + (tipo === 'preguica' ? -.0045 : -.0005); g.beginPath(); circ(g, x, y, rI); g.fillStyle = tom(co, -.62); g.fill(); const q = g.createLinearGradient(0, y + rI, 0, y - rI); q.addColorStop(0, tom(co, -.50)); q.addColorStop(.55, co); q.addColorStop(1, tom(co, .42)); g.beginPath(); circ(g, x, y, rI * .86); g.fillStyle = q; g.fill();
    if (tipo === 'poder') { for (let i = 0; i < 3; i++) { g.strokeStyle = ['#e9deff', '#b18aff', '#fff'][i]; g.lineWidth = .0026; g.beginPath(); g.arc(x, y, rI * (.62 + i * .14), t * (7 - i * 2) + i * 2, t * (7 - i * 2) + i * 2 + 2.6); g.stroke(); } g.beginPath(); circ(g, x, y, rI * .50); g.fillStyle = '#04010c'; g.fill(); }
    else { g.strokeStyle = tom(co, .5); g.globalAlpha = .55; g.lineWidth = .0012; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1; g.moveTo(x + cos(a) * rI * .46, y + sin(a) * rI * .46); g.lineTo(x + cos(a) * rI * (.70 + (i % 3) * .05), y + sin(a) * rI * (.70 + (i % 3) * .05)); } g.stroke(); g.globalAlpha = 1; g.beginPath(); circ(g, x, y, rI * .42); g.fillStyle = '#0d0718'; g.fill(); }
    g.beginPath(); circ(g, x - .0062 * s, y + .0062, tipo === 'susto' ? .0040 : .0050, tipo === 'susto' ? .0044 : .0058); g.fillStyle = '#fff'; g.fill(); g.beginPath(); circ(g, x + .0058 * s, y - .0062, .0022); g.globalAlpha = .8; g.fill(); g.globalAlpha = 1;
    // sombra da palpebra sobre o olho
    g.strokeStyle = 'rgba(40,16,70,.42)'; g.lineWidth = .013; g.beginPath(); g.moveTo(i0[0], i0[1] + .002); g.bezierCurveTo(-W2 * .55, cy * .74 + inc, W2 * .45, cy * .80 - inc, i1[0], i1[1] + .002); if (tipo !== 'susto' && tipo !== 'poder') g.stroke(); } g.restore();
  if (tipo === 'susto' || tipo === 'poder') { g.strokeStyle = K; g.lineWidth = L * 1.05; g.stroke(forma); if (c.cilios) { cilio(W2 * .72, cima * .74, .75, .013); cilio(W2 * .98, cima * .28, .35, .012); } return; }
  g.strokeStyle = tom(pele, -.52); g.lineWidth = lw * .7; g.beginPath(); g.moveTo(-W2 * .5, by * .36); g.bezierCurveTo(-W2 * .1, by * .56, W2 * .5, by * .55, i1[0], i1[1]); g.stroke();
  // cilio de cima: grosso no canto de fora
  g.fillStyle = K; g.beginPath(); g.moveTo(i0[0] - .001, i0[1] - .001); g.bezierCurveTo(-W2 * .55, cy * .74 + inc + L * .9, W2 * .45, cy * .80 - inc + L * 1.7, i1[0] + .006, i1[1] + .0035); g.lineTo(i1[0] + .001, i1[1] - .002); g.bezierCurveTo(W2 * .45, cy * .80 - inc - L * .35, -W2 * .55, cy * .74 + inc - L * .3, i0[0], i0[1] - .001); g.fill(); if (c.cilios) { cilio(W2 * .80, cima * .45 + .003, .5, .012); cilio(W2 * 1.02, .005, .22, .013); }
}
const boca = (p, c, P, t, sn) => {
  const g = p.g, K = TINTA, b = P.boca, a = P.abre, s = sn < 0 ? -1 : 1, L = max(p.lw * 1.25, .0050), pele = c.pele; g.strokeStyle = K; g.lineWidth = L; g.lineCap = g.lineJoin = 'round';
  const aberta = (w, h, dente, lng = 1) => { const f = P2(q => { q.moveTo(-w, h * .32); q.bezierCurveTo(-w * .5, h * .95, w * .5, h * .95, w, h * .32); q.bezierCurveTo(w * .95, -h * 1.15, -w * .95, -h * 1.15, -w, h * .32); q.closePath(); }); g.fillStyle = '#3a0f22'; g.fill(f); g.save(); g.clip(f); if (lng) { g.fillStyle = '#e2566c'; g.beginPath(); circ(g, 0, -h * .92, w * .72, h * .55); g.fill(); } if (dente) { g.fillStyle = '#fffaf0'; g.fillRect(-w, h * .28, w * 2, h); } g.restore(); g.strokeStyle = K; g.lineWidth = L; g.stroke(f); };
  const lin = f => { g.beginPath(); f(); g.stroke(); };
  if (b === 'meio') { lin(() => { g.moveTo(-.026 * s, .000); g.quadraticCurveTo(.004 * s, -.0165, .030 * s, .010); }); g.lineWidth = L * .6; lin(() => { g.moveTo(.027 * s, .016); g.lineTo(.035 * s, .005); }); }
  else if (b === 'sorriso') { lin(() => { g.moveTo(-.027, .006); g.quadraticCurveTo(0, -.022, .027, .006); }); g.lineWidth = L * .6; lin(() => { g.moveTo(-.031, .009); g.lineTo(-.024, .004); g.moveTo(.031, .009); g.lineTo(.024, .004); }); }
  else if (b === 'triste') lin(() => { g.moveTo(-.024, -.010); g.quadraticCurveTo(0, .014, .024, -.010); });
  else if (b === 'o') aberta(.011 + .006 * a, .013 + .011 * a, 0, 0);
  else if (b === 'grito') aberta(.036, .026 + .022 * a, 1);
  else if (b === 'bocejo') aberta(.022 + .010 * a, .020 + .030 * a, 0);
  else if (b === 'fala') aberta(.021, .005 + .018 * a, 1);
  else if (b === 'riso') { const f = P2(q => { q.moveTo(-.038, .012); q.quadraticCurveTo(0, .004, .038, .012); q.bezierCurveTo(.030, -.042, -.030, -.042, -.038, .012); q.closePath(); }); g.fillStyle = '#3a0f22'; g.fill(f); g.save(); g.clip(f); g.fillStyle = '#e2566c'; g.beginPath(); circ(g, 0, -.034, .024, .015); g.fill(); g.fillStyle = '#fffaf0'; g.fillRect(-.04, -.002, .08, .02); g.restore(); g.strokeStyle = K; g.lineWidth = L; g.stroke(f); }
  else if (b === 'dentes') { const f = new Path2D(); f.roundRect(-.034, -.016, .068, .031, .010); g.fillStyle = '#fffaf0'; g.fill(f); g.stroke(f); g.lineWidth = L * .5; lin(() => { g.moveTo(-.033, -.001); g.lineTo(.033, -.001); for (const x of [-.017, 0, .017]) { g.moveTo(x, .014); g.lineTo(x, -.015); } }); }
  else if (b === 'onda') lin(() => { g.moveTo(-.032, 0); for (let i = 0; i <= 12; i++) g.lineTo(-.032 + i * .0053, sin(i * 1.05 + t * 9) * .0065); });
  else lin(() => { g.moveTo(-.019, 0); g.quadraticCurveTo(0, -.0015, .019, 0); });
  if (b !== 'linha' && b !== 'dentes' && p.det > .1) { g.strokeStyle = tom(pele, -.30); g.lineWidth = L * .5; const h = { grito: -.040, riso: -.036, bocejo: -.045, o: -.024 }[b] || -.020; lin(() => { g.moveTo(-.010, h); g.quadraticCurveTo(0, h - .004, .010, h); }); }
};

function cabeca(p, c, P, t, bal, fase = 0) {
  const g = p.g, R = D.r, yaw = P.cab.giro * PI / 2, pit = P.cab.sobe * .5, pele = c.pele, cs = cos(yaw), sn = sin(yaw), cab = c.cabelo, fl = P.flutua, ms = MECHAS[cab.tipo], lw = p.lw;
  const pr = (lo, la, r = 1) => { const L = lo * PI / 180 + yaw, A = la * PI / 180, y0 = sin(A), z0 = cos(A) * cos(L); return [R * r * cos(A) * sin(L), R * r * (y0 * cos(pit) + z0 * sin(pit)), z0 * cos(pit) - y0 * sin(pit)]; };
  const hc = [cab.cor, tom(cab.cor, -.30), cab.mecha || tom(cab.cor, .20)], ink = tom(cab.cor, -.78);
  // --- mechas soltas
  const geoM = (m, i) => {
    const w = sin(t * 1.9 + i * 1.7) * fl, chama = cab.tipo === 'dante' ? (.35 + P.poder) * sin(t * 9 + i * 2.1) * .055 : 0, a = pr(m[0], m[1], .92), la = mix(m[3], max(m[3], 40 + (i * 37 % 40)), fl) + w * 7 + P.vento * 8, r = m[4] * (1 + fl * .24 + P.poder * .05) + w * .03 + chama, b = pr(m[2] + w * 9 - P.vento * 25, la, r), k0 = lim((m[4] - .98) * 2.4, .1, 1);
    b[0] += bal.x * k0; b[1] += bal.y * k0; const dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, h = m[5] / 2, k = (m[7] || 0) * (cs < 0 ? -1 : 1) * d * .34, c1 = [a[0] + dx * .55 - uy * k, a[1] + dy * .55 + ux * k];
    return { a, b, h, ux, uy, c1, tom: m[6], path: P2(q => { q.moveTo(a[0] - uy * h, a[1] + ux * h); q.quadraticCurveTo(c1[0] - uy * h * 1.15, c1[1] + ux * h * 1.15, b[0], b[1]); q.quadraticCurveTo(c1[0] + uy * h * .80, c1[1] - ux * h * .80, a[0] + uy * h, a[1] - ux * h); q.closePath(); }) };
  };
  const mechas = lista => { if (!lista.length) return; const G = lista.map(([m, i]) => geoM(m, i)); G.forEach(q => p.tinta(q.path)); G.forEach(q => { g.fillStyle = hc[q.tom]; g.fill(q.path); p.n.fillStyle = p.cil(q.a, q.b, q.h * 2.4, M.cabelo, .72, q.a[0] / R * .42, q.a[1] / R * .42); p.n.fill(q.path); p.tinta(q.path, .28, ink); if (q.tom !== 1) { g.strokeStyle = tom(hc[2], q.tom === 2 ? .45 : .12); g.globalAlpha = .8; g.lineWidth = max(lw * .8, .0035); g.beginPath(); g.moveTo(mix(q.a[0], q.c1[0], .35) - q.uy * q.h * .3, mix(q.a[1], q.c1[1], .35) + q.ux * q.h * .3); g.quadraticCurveTo(q.c1[0] - q.uy * q.h * .3, q.c1[1] + q.ux * q.h * .3, mix(q.c1[0], q.b[0], .72), mix(q.c1[1], q.b[1], .72)); g.stroke(); g.globalAlpha = 1; } }); return G; };
  const numer = ms ? ms.map((m, i) => [m, i]) : [], zM = m => pr(m[0], m[1])[2], tras = numer.filter(([m]) => zM(m) <= .02), fren = numer.filter(([m]) => zM(m) > .02);
  const sway = bal.x + sin(t * 2.1) * .008 + P.vento * .05;
  // --- cabelo atras da cabeca (fase 1 = so isso, desenhado antes do corpo)
  if (cab.tipo === 'longo' && cs > -.2 && fase !== 2) p.peca(P2(q => { q.moveTo(-R * 1.08, .05); q.bezierCurveTo(-R * 1.22, -.12, -R * 1.18 + sway, -.27, -R * .98 + sway, -.31); q.quadraticCurveTo(sway, -.33, R * .98 + sway, -.31); q.bezierCurveTo(R * 1.18 + sway, -.27, R * 1.22, -.12, R * 1.08, .05); q.closePath(); }), hc[1], p.cil([0, .1], [0, -.3], R * 2.4, M.cabelo, .85));
  const tufo = (x, y, r, sm = 0, cor = hc[0]) => { const n = 11, c2 = P2(q => { circ(q, x, y, r * .86); for (let i = 0; i < n; i++) { const a = i / n * TAU + sm; circ(q, x + cos(a) * r * .74, y + sin(a) * r * .74, r * (.30 + .04 * sin(i * 2.7 + sm))); } }); p.tinta(c2); g.fillStyle = cor; g.fill(c2); p.esfera(c2, x, y, r * 1.12, r * 1.12, M.cacho); g.save(); g.clip(c2); g.strokeStyle = tom(cor, -.34); g.lineWidth = max(lw * .7, .003); for (let i = 0; i < 13; i++) { const a = i * 2.4 + sm, q = r * sqrt((i + .5) / 13) * .92; g.beginPath(); g.arc(x + cos(a) * q, y + sin(a) * q, r * .15, a, a + 3.6); g.stroke(); } g.strokeStyle = tom(cor, .34); g.globalAlpha = .8; for (let i = 0; i < 7; i++) { const a = i * 2.4 + 1 + sm, q = r * sqrt((i + .5) / 7) * .7; g.beginPath(); g.arc(x + cos(a) * q - r * .08, y + sin(a) * q + r * .1, r * .11, .6, 2.6); g.stroke(); } g.globalAlpha = 1; g.restore(); };
  const puffs = frente => { for (const s of [-1, 1]) { const o = pr(68 * s, 50, 1.44); if ((o[2] > .05) !== frente) continue; o[0] += bal.x * .6; o[1] += bal.y * .6 + fl * .03; tufo(o[0], o[1], .108 + fl * .012, s + 2 + fl * sin(t * 2) * .1); const l = pr(66 * s, 46, 1.08); const an = P2(q => circ(q, mix(l[0], o[0], .12), mix(l[1], o[1], .12), .034, .018, atan2(o[1] - l[1], o[0] - l[0]) + PI / 2)); p.peca(an, cab.laco || '#1f9ac4', p.liso(M.pano), .8); } };
  const rabo = () => { const b = pr(180, 48, 1.02), s = -sign(sn || .001), k = max(cs > 0 ? .75 : .1, abs(sn)), vx = P.vento * .5 + fl * .1; const pts = [[b[0], b[1]], [b[0] + s * k * .13 - vx * .3, b[1] + .05 + fl * .1], [b[0] + s * k * .18 - vx * .8 + sway, b[1] - .15 + fl * .32 + abs(vx) * .3], [b[0] + s * k * .15 - vx * 1.25 + sway * 2, b[1] - .38 + fl * .65 + abs(vx) * .55]], B = t2 => { const u = 1 - t2; return [0, 1].map(i => u * u * u * pts[0][i] + 3 * u * u * t2 * pts[1][i] + 3 * u * t2 * t2 * pts[2][i] + t2 * t2 * t2 * pts[3][i]); }; const c2 = P2(q => { for (let i = 0; i < 9; i++) caps(q, B(i / 9), B((i + 1) / 9), .098 * (1 - abs(i / 9 - .35) * .8), .098 * (1 - abs((i + 1) / 9 - .35) * .8) * (i === 8 ? .3 : 1)); }); p.tinta(c2); g.fillStyle = hc[0]; g.fill(c2); p.n.fillStyle = p.cil(pts[0], pts[3], .13, M.cabelo, .8); p.n.fill(c2); g.save(); g.clip(c2); g.strokeStyle = hc[2]; g.lineWidth = .016; g.beginPath(); g.moveTo(...pts[0]); g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); g.stroke(); g.restore(); p.peca(P2(q => circ(q, pts[0][0], pts[0][1], .036)), cab.laco || '#f6edd2', p.liso(M.pano)); };
  if (cab.tipo === 'rabo' && cs > 0 && fase !== 2) rabo(); if (fase === 1) return; if (cab.tipo === 'puffs') puffs(false); if (cab.tipo === 'afro') tufo(0, .055, R * 1.42, 1.3);
  if (cab.tipo === 'coque') { const b = pr(180, 66, 1.22); tufo(b[0], b[1] + .03, .074, .4); }
  if (ms) mechas(tras);
  // --- orelhas de tras
  const orelha = (s, dentro) => { const o = pr(90 * s, -5, 1.0), e = P2(q => circ(q, o[0], o[1], .024 + .008 * abs(sn), .037)); p.peca(e, pele, p.liso(M.pele, s * .5 * abs(cs), 0)); if (dentro) { g.strokeStyle = tom(pele, -.42); g.lineWidth = lw * .7; g.beginPath(); g.arc(o[0] + .002, o[1] + .004, .017, .3, 4.4); g.stroke(); g.beginPath(); g.arc(o[0] - .003, o[1] - .008, .008, 2, 5.6); g.stroke(); } if (c.brinco && s > 0) { g.strokeStyle = '#f0ecff'; g.lineWidth = .005; g.beginPath(); g.arc(o[0] + s * .006, o[1] - .046, .012, 0, TAU); g.stroke(); } };
  const zO = s => pr(90 * s, -5)[2]; for (const s of [-1, 1]) if (zO(s) <= .32) orelha(s, false);
  // --- bola do rosto
  const face = P2(q => circ(q, 0, 0, R)); const nz = abs(sn) >= .86 && cs > -.35 ? (() => { const n = pr(0, -10, 1.0); return P2(z => circ(z, n[0] + sign(sn) * .001, n[1], .0175, .0155)); })() : null; p.tinta(face); if (nz) { p.tinta(nz); g.fillStyle = pele; g.fill(nz); p.n.fillStyle = p.liso(M.pele, sign(sn) * .55, .1); p.n.fill(nz); } { const q = g.createRadialGradient(-.03, .05, .02, 0, 0, R * 1.1); q.addColorStop(0, tom(pele, .10)); q.addColorStop(.6, pele); q.addColorStop(1, tom(pele, -.08)); g.fillStyle = q; } g.fill(face); p.esfera(face, 0, 0, R, R, M.pele);
  const ponto = (lo, la, f) => { const q = pr(lo, la); if (q[2] > .06) { const L = lo * PI / 180 + yaw; g.save(); g.translate(q[0], q[1]); g.scale(max(.30, cos(L)), 1); f(L); g.restore(); } };
  if (abs(yaw) < 2.3) {
    g.save(); g.clip(face);
    // bochechas
    for (const s of [-1, 1]) ponto(33 * s, -17, () => { const b = g.createRadialGradient(0, 0, 0, 0, 0, .040); b.addColorStop(0, `rgba(238,72,72,${.20 + P.corado * .5})`); b.addColorStop(.6, `rgba(238,72,72,${.12 + P.corado * .34})`); b.addColorStop(1, 'rgba(238,72,72,0)'); g.fillStyle = b; g.fillRect(-.05, -.05, .1, .1); if (P.corado > .45) { g.strokeStyle = 'rgba(205,50,60,.8)'; g.lineWidth = .0035; g.beginPath(); for (const x of [-.012, 0, .012]) { g.moveTo(x - .004, -.009); g.lineTo(x + .004, .009); } g.stroke(); } });
    if (c.sardas) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) ponto(s * (22 + i * 6), -11 - (i % 2) * 6, () => { g.fillStyle = tom(pele, -.36); g.beginPath(); circ(g, 0, 0, .0032); g.fill(); });
    if (c.bigode) { g.fillStyle = hc[0]; ponto(0, -17, () => { g.beginPath(); g.moveTo(0, .006); g.quadraticCurveTo(-.03, .014, -.045, -.010); g.quadraticCurveTo(-.02, -.004, 0, -.006); g.quadraticCurveTo(.02, -.004, .045, -.010); g.quadraticCurveTo(.03, .014, 0, .006); g.fill(); }); }
    // sombra do cabelo na testa
    if (ms || cab.franja) { g.save(); g.fillStyle = tom(pele, -.36); g.globalAlpha = .55; g.translate(.004, -.017); for (const [m, i] of fren) { const q = geoM(m, i); g.fill(q.path); } g.restore(); }
    // olhos e sobrancelhas
    for (const s of [-1, 1]) {
      const tipo = s > 0 && P.olhoD ? P.olhoD : P.olho; ponto(15.5 * s, 3, () => { g.scale(s * 1.12, 1.12); olho(p, c, P, t, tipo, s); });
      ponto(15.5 * s, 22 + P.sobr.alt * 13, () => { g.scale(s, 1); const a = P.sobr.ang * .021, e = c.sobrGrossa ? 1.35 : 1; g.fillStyle = tom(cab.sobr || cab.cor, -.45); g.beginPath(); g.moveTo(-.030, a - .005 * e); g.quadraticCurveTo(-.034, a + .003, -.029, a + .006 * e); g.quadraticCurveTo(.004, a * .2 + .013 * e + .002, .038, -a * .8 - .001); g.quadraticCurveTo(.004, a * .2 + .001, -.030, a - .005 * e); g.fill(); });
    }
    if (P.suor > .01) ponto(30, 24 - P.suor * 14, () => { g.scale(1, 1); g.fillStyle = '#bfe8ff'; g.strokeStyle = TINTA; g.lineWidth = lw * .7; g.beginPath(); g.moveTo(0, .022); g.bezierCurveTo(.004, .010, .012, .002, .010, -.006); g.bezierCurveTo(.008, -.016, -.008, -.016, -.010, -.006); g.bezierCurveTo(-.012, .002, -.004, .010, 0, .022); g.stroke(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); circ(g, -.003, -.005, .0025, .004); g.fill(); });
    // nariz
    { const k = sn, n = pr(0, -10, 1.0); if (n[2] > .05 && abs(k) < .86) { const s = k < -.05 ? -1 : 1; g.fillStyle = 'rgba(214,74,60,.20)'; g.beginPath(); circ(g, n[0], n[1] + .002, .016, .013); g.fill(); g.strokeStyle = tom(pele, -.50); g.lineWidth = max(lw * .95, .0040); g.beginPath(); g.moveTo(n[0] + s * .004, n[1] + .015); g.quadraticCurveTo(n[0] + s * .016, n[1] - .004, n[0] + s * .007, n[1] - .009); g.quadraticCurveTo(n[0] - s * .001, n[1] - .012, n[0] - s * .008, n[1] - .006); g.stroke(); } }
    ponto(0, -26, () => { g.scale(1.08, 1.08); boca(p, c, P, t, sn); });
    if (c.curativo) ponto(0, -7, () => { g.save(); g.rotate(-.14); g.fillStyle = '#f3dab4'; g.strokeStyle = TINTA; g.lineWidth = lw * .9; g.beginPath(); g.roundRect(-.034, -.0095, .068, .019, .009); g.stroke(); g.fill(); g.fillStyle = '#dfb98a'; g.fillRect(-.010, -.0090, .020, .018); g.fillStyle = '#b98f66'; for (const x of [-.024, -.018, .018, .024]) { g.beginPath(); circ(g, x, 0, .0014); g.fill(); } g.restore(); });
    g.restore();
  }
  // --- couro cabeludo: contorno do cabelo calculado na esfera (vale para frente, perfil e costas)
  let coroC = null; if (cab.tipo !== 'careca') {
    const linhaCab = lo => { const a = abs(((lo + 540) % 360) - 180), b = cab.testa ?? 36, cost = cab.costeleta ?? -10; if (a < 58) return b + (cab.franja ? sin(a * .25 + 1) * 5 : (1 - a / 58) * 7); if (a < 76) return mix(b, cost, (a - 58) / 18); if (a < 90) return cost; if (a < 106) return mix(cost, 10, (a - 90) / 16); return mix(10, -44, passo(106, 134, a)); };
    const e = 1.045, pts = []; for (let i = 0; i <= 48; i++) { const lo = -90 + i * 180 / 48 - yaw * 180 / PI; pts.push(pr(lo, linhaCab(lo), e)); }
    const f = pts[pts.length - 1], a0 = atan2(f[1], f[0]), a1 = atan2(pts[0][1], pts[0][0]), N = 44, dA = ((a1 - a0) % TAU + TAU) % TAU, cach = cab.tipo === 'cacheado';
    coroC = P2(q => { poli(q, pts); for (let i = 0; i <= N; i++) { const a = a0 + dA * i / N, o = cach ? 1.05 + abs(sin(i / N * PI * 7)) * .10 : cab.tipo === 'afro' ? 1.2 : 1 + (cab.topo || 0) * max(0, sin(a)); q.lineTo(cos(a) * R * e * o, sin(a) * R * e * o); } q.closePath(); });
    if (!ms) { g.save(); g.clip(face); g.globalAlpha = .5; g.fillStyle = tom(pele, -.36); g.translate(.003, -.014); g.fill(coroC); g.restore(); }
    const af = cab.tipo === 'afro'; if (af) p.risca(P2(q => poli(q, pts)), TINTA, lw * 2); else p.tinta(coroC); g.fillStyle = cab.raspado || hc[ms ? 1 : 0]; g.fill(coroC); if (af) p.esfera(coroC, 0, .055, R * 1.6, R * 1.6, M.cacho); else p.esfera(coroC, 0, 0, R * 1.2, R * 1.2, M.cabelo);
    if (!ms && !af) { g.save(); g.clip(coroC); g.strokeStyle = tom(hc[0], -.40); g.lineWidth = max(lw * .75, .003); for (let i = 0; i < 9; i++) { const lo = -84 + i * 21, a = pr(lo * .6, 82, 1.02), b = pr(lo * 1.06, 30, 1.05); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + sign(lo) * .018, (a[1] + b[1]) / 2 + .02, b[0], b[1]); g.stroke(); } g.strokeStyle = tom(hc[0], .36); g.globalAlpha = .75; g.lineWidth = .007; for (let i = 0; i < 4; i++) { const lo = -58 + i * 27, a = pr(lo * .8, 74, 1.02), b = pr(lo, 48, 1.04); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .012, b[0], b[1]); g.stroke(); } g.globalAlpha = 1; g.restore(); }
  }
  for (const s of [-1, 1]) if (zO(s) > .32) orelha(s, true);
  if (cab.tipo === 'longo') { if (cs <= -.2) p.peca(P2(q => { q.moveTo(-R * 1.08, .05); q.bezierCurveTo(-R * 1.22, -.14, -R * 1.12 + sway, -.29, -R * .8 + sway, -.32); q.lineTo(R * .8 + sway, -.32); q.bezierCurveTo(R * 1.12 + sway, -.29, R * 1.22, -.14, R * 1.08, .05); q.closePath(); }), hc[0], p.cil([0, .1], [0, -.3], R * 2.4, M.cacho, .85)); if (cs <= -.2) { const t2 = P2(q => circ(q, 0, .035, R * 1.03, R * .55)); g.fillStyle = hc[0]; g.fill(t2); p.esfera(t2, 0, 0, R * 1.2, R * 1.2, M.cabelo); } else for (const s of [-1, 1]) { const o = pr(80 * s, 20, 1.05); if (abs(yaw) < .6) { const c2 = P2(q => { caps(q, [o[0], o[1]], [o[0] + s * .012, o[1] - .13], .050, .046); caps(q, [o[0] + s * .012, o[1] - .13], [o[0] + sway, o[1] - .27], .046, .022); }); p.peca(c2, hc[0], p.cil([o[0], o[1]], [o[0], o[1] - .27], .05, M.cabelo)); } } }
  if (cab.tipo === 'trancas') for (const s of [-1, 1]) { if (s * sn > .4 && cs > -.3) continue; const o = pr(100 * s, 0, 1.05); for (let i = 5; i >= 0; i--) { const x = o[0] + s * .018 + sway * i * .3, y = o[1] - .03 - i * .042, q = P2(z => circ(z, x, y, .030 - i * .002, .027)); p.tinta(q); g.fillStyle = i % 2 ? hc[0] : tom(hc[0], .10); g.fill(q); p.esfera(q, x, y, .032, .029, M.cabelo); } p.peca(P2(q => circ(q, o[0] + s * .018 + sway * 2, o[1] - .29, .015, .018)), cab.laco || '#e8506a', p.liso(M.pano)); }
  if (ms) mechas(fren); if (cab.tipo === 'rabo') { if (cs <= 0) rabo(); mechas([[-20, 62, -62, 4, 1.08, .11, 0, -.4], [16, 64, 58, 16, 1.07, .10, 0, .4], [-52, 50, -74, -14, 1.08, .07, 1, -.3]].map((m, i) => [m, i + 3]).filter(([m]) => zM(m) > .02)); }
  if (cab.tipo === 'puffs') { puffs(true); mechas([[-60, 44, -78, 2, 1.06, .035, 2, -.8], [60, 44, 78, 0, 1.06, .035, 0, .8]].map((m, i) => [m, i]).filter(([m]) => zM(m) > .02)); }
  // --- acessorios
  const faixaC = (la, w, c1, cv = 4) => { const vis = []; for (let i = 0; i <= 26; i++) { const lo = -88 + i * 176 / 26 - yaw * 180 / PI; vis.push(pr(lo, la + cv * cos(lo * PI / 180), 1.075)); } const l = P2(q => poli(q, vis)); g.lineCap = 'butt'; p.risca(l, TINTA, w + lw * 2); p.risca(l, c1, w, p.liso(M.pano, 0, .25)); g.lineCap = 'round'; };
  if (cab.faixa) faixaC(33, .026, cab.faixa, 3);
  if (c.boina) { faixaC(30, .030, tom(c.boina, -.25), 5); const o = P2(q => { q.moveTo(-R * 1.05, .085); q.bezierCurveTo(-R * 1.15, R * 1.35, R * 1.15, R * 1.35, R * 1.05, .085); q.quadraticCurveTo(0, .13, -R * 1.05, .085); q.closePath(); }); p.peca(o, c.boina, p.cil([0, .05], [0, .3], R * 2.4, M.pano, .8, 0, .35)); if (abs(yaw) < 1.5) { const f = pr(0, 27, 1.05), b = P2(q => { q.moveTo(f[0] - .095, f[1] + .006); q.quadraticCurveTo(f[0] + sn * .05, f[1] - .050, f[0] + .095 + sn * .03, f[1] + .006); q.quadraticCurveTo(f[0], f[1] + .028, f[0] - .095, f[1] + .006); q.closePath(); }); p.peca(b, tom(c.boina, -.18), p.liso(M.pano, 0, .4)); } }
  if (c.mascara) {
    const v = '#7a4dff', vis = []; faixaC(56, .017, tom(v, -.30), 3); for (const s of [-1, 1]) { const q = pr(21 * s, 57, 1.10); if (q[2] < .02) continue; const L = 21 * s * PI / 180 + yaw, e = max(.35, cos(L)); vis.push([q, s, e]); }
    if (vis.length) { const lobo = P2(z => { for (const [q, s, e] of vis) circ(z, q[0], q[1] + .006, .054 * e, .037, -.12 * s); if (vis.length > 1) caps(z, [vis[0][0][0], vis[0][0][1] + .008], [vis[1][0][0], vis[1][0][1] + .008], .040, .040); }); p.tinta(lobo, 1.05); g.fillStyle = '#8a60ff'; g.fill(lobo); p.n.fillStyle = p.cil([-1, vis[0][0][1]], [1, vis[0][0][1]], .10, M.pano, .75, 0, .25); p.n.fill(lobo); g.save(); g.clip(lobo); g.fillStyle = 'rgba(255,255,255,.20)'; for (const [q, s, e] of vis) { g.beginPath(); circ(g, q[0] - .012 * e, q[1] + .026, .030 * e, .010, -.2); g.fill(); } g.restore();
      for (const [q, s, e] of vis) { g.save(); g.translate(q[0], q[1] + .009); g.scale(e, 1); g.strokeStyle = '#f4ecff'; g.lineWidth = max(lw * 1.1, .0052); g.beginPath(); g.moveTo(-.024, .002); g.quadraticCurveTo(0, -.018, .024, .002); g.stroke(); g.lineWidth *= .75; for (const k of [-.7, 0, .7]) { g.beginPath(); g.moveTo(sin(k) * .020, -.0085 + abs(k) * .004); g.lineTo(sin(k) * .030, -.0185 + abs(k) * .005); g.stroke(); } g.restore(); } }
  }
  if (c.faixa) { faixaC(32, .027, tom(c.faixa, -.12), 3); const vis = [-1, 1].map(s => [pr(17 * s, 36, 1.12), s, max(.34, cos(17 * s * PI / 180 + yaw))]).filter(v => v[0][2] > .02); for (const [q, s, e] of vis) { const o = P2(z => circ(z, q[0], q[1], .052 * e, .047)); p.peca(o, '#5a4636', p.liso(M.cabelo, 0, .2)); const i = P2(z => circ(z, q[0], q[1], .039 * e, .035)), gr = g.createLinearGradient(0, q[1] + .035, 0, q[1] - .035); gr.addColorStop(0, '#fff2a6'); gr.addColorStop(1, '#ff9a1f'); g.fillStyle = gr; g.fill(i); g.strokeStyle = TINTA; g.lineWidth = lw * .8; g.stroke(i); p.esfera(i, q[0], q[1], .039 * e, .035, M.cabelo); g.save(); g.clip(i); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(q[0] - .030 * e, q[1] + .004); g.lineTo(q[0] - .008 * e, q[1] + .034); g.lineTo(q[0] + .004 * e, q[1] + .034); g.lineTo(q[0] - .024 * e, q[1] - .010); g.fill(); g.restore(); } if (vis.length > 1) { const a = vis[0][0], b = vis[1][0]; p.peca(P2(q => caps(q, [a[0] + .048 * vis[0][2], a[1]], [b[0] - .048 * vis[1][2], b[1]], .012, .012)), '#5a4636', p.liso(M.pano), .8); } }
  if (c.oculos && abs(yaw) < 1.7) { for (const s of [-1, 1]) ponto(16 * s, 2, () => { g.fillStyle = 'rgba(235,245,255,.22)'; g.strokeStyle = c.oculos === true ? '#2a1a34' : c.oculos; g.lineWidth = .0085; g.beginPath(); circ(g, 0, 0, .044, .040); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .004; g.beginPath(); g.arc(0, 0, .034, 1.9, 2.7); g.stroke(); }); const a = pr(-2.5, 3), b = pr(2.5, 3); if (a[2] > 0 && b[2] > 0) { g.strokeStyle = c.oculos === true ? '#2a1a34' : c.oculos; g.lineWidth = .008; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } }
}

// ---------- roupa: calca, sapato, tronco
function sapato(p, tipo, a, ang, S, s, co, esc) {
  const g = p.g, d = abs(S) > .3 ? sign(S) : s, L = mix(.150, .238, abs(S)); p.guarda(); p.move(a[0], a[1]); p.escala(d, 1); p.gira(ang); const c2 = esc ? tom(co, esc) : co, luzC = p.cil([-.07, -.02], [.2, -.02], .13, M.pano, .85, 0, .25);
  if (tipo === 'pe' || tipo === 'meia') { const f = P2(q => { q.moveTo(-.040, .050); q.lineTo(-.046, -.040); q.quadraticCurveTo(-.044, -.069, -.010, -.069); q.lineTo(L * .74, -.069); q.quadraticCurveTo(L * .98, -.058, L * .80, -.030); q.quadraticCurveTo(L * .5, -.010, .042, .050); q.closePath(); }); p.peca(f, c2, p.cil([-.07, -.02], [.2, -.02], .13, tipo === 'pe' ? M.pele : M.pano, .85, 0, .25)); if (tipo === 'pe') { g.strokeStyle = tom(c2, -.42); g.lineWidth = p.lw * .7; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(L * (.70 + i * .06), -.040 - i * .004); g.lineTo(L * (.74 + i * .06), -.060); g.stroke(); } } else { g.strokeStyle = tom(c2, -.25); g.lineWidth = p.lw * .8; g.beginPath(); g.moveTo(-.042, .026); g.lineTo(.050, .026); g.stroke(); } }
  else if (tipo === 'patins' || tipo === 'bota') { const f = P2(q => { q.moveTo(-.052, .115); q.lineTo(-.056, -.030); q.quadraticCurveTo(-.054, -.056, -.024, -.056); q.lineTo(L * .82, -.056); q.quadraticCurveTo(L * 1.02, -.046, L * .86, -.012); q.quadraticCurveTo(L * .6, .016, .058, .034); q.lineTo(.056, .115); q.closePath(); }); if (tipo === 'patins') { g.strokeStyle = TINTA; g.lineWidth = .014 + p.lw * 2; const lam = () => { g.beginPath(); g.moveTo(-.052, -.094); g.lineTo(L * .82, -.094); g.quadraticCurveTo(L * 1.0, -.092, L * 1.02, -.078); g.moveTo(-.015, -.055); g.lineTo(-.015, -.09); g.moveTo(L * .62, -.055); g.lineTo(L * .62, -.09); g.stroke(); }; lam(); g.strokeStyle = '#b9ecff'; g.lineWidth = .014; lam(); } p.peca(f, c2, luzC); const fel = P2(q => { for (let i = 0; i < 6; i++) circ(q, -.050 + i * .021, .114, .017); }); p.tinta(fel, .8); g.fillStyle = '#ffffff'; g.fill(fel); p.n.fillStyle = p.liso(M.pano, 0, .3); p.n.fill(fel); g.strokeStyle = tom(c2, -.40); g.lineWidth = p.lw * .8; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(.018, .080 - i * .028); g.lineTo(.050, .072 - i * .028); g.stroke(); } }
  else {
    const f = P2(q => { q.moveTo(-.050, .046); q.lineTo(-.058, -.026); q.quadraticCurveTo(-.060, -.069, -.030, -.069); q.lineTo(L * .82, -.069); q.quadraticCurveTo(L * 1.06, -.064, L * .93, -.026); q.quadraticCurveTo(L * .78, .002, L * .48, .010); q.quadraticCurveTo(.082, .022, .052, .048); q.closePath(); }); p.peca(f, c2, luzC); g.save(); g.clip(f);
    if (tipo === 'pantufa') { g.fillStyle = '#fbf6ff'; g.fillRect(-.07, -.075, L * 1.4, .020); g.restore(); g.save(); const gola = P2(q => { for (let i = 0; i < 6; i++) circ(q, -.050 + i * .021, .044, .018); }); p.tinta(gola, .8); g.fillStyle = '#fbf6ff'; g.fill(gola); for (const k of [0, 1]) { const o = P2(q => { circ(q, L * .56 - k * .030, .034, .013, .038, .55 + k * .25); }); p.peca(o, k ? tom(c2, -.18) : c2, p.liso(M.pano, 0, .3), .8); } g.fillStyle = TINTA; g.beginPath(); circ(g, L * .72, -.020, .0075, .009); g.fill(); g.fillStyle = '#ff9ac0'; g.beginPath(); circ(g, L * .93, -.030, .009, .007); g.fill(); g.restore(); }
    else { g.fillStyle = '#fffdf6'; g.fillRect(-.08, -.08, L * 1.5, .028); g.strokeStyle = TINTA; g.lineWidth = p.lw * .8; g.beginPath(); g.moveTo(-.08, -.052); g.lineTo(L * 1.2, -.050); g.stroke(); g.strokeStyle = tom(c2, -.35); g.beginPath(); g.arc(L * .92, -.056, .052, 1.5, 3.3); g.stroke(); g.restore(); g.strokeStyle = '#fffdf6'; g.lineWidth = max(p.lw, .005); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(.046 + i * .024, .030 - i * .009); g.lineTo(.062 + i * .024, .008 - i * .008); g.stroke(); } }
  }
  p.volta();
}
function lua(g, x, y, r, c = '#fff3cf') { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x + r * .42, y + r * .22, r * .82, 0, TAU, true); g.fill('evenodd'); g.beginPath(); circ(g, x + r * .95, y + r * .5, r * .13); circ(g, x + r * .7, y - r * .5, r * .09); g.fill(); }

/** calcula as juntas da pose, em metros, no plano do personagem */
export function ossos(P, c, t = 0) {
  const yaw = P.giro * PI / 2, C = cos(yaw), S = sin(yaw), res = sin(t * 2.2 + (c.semente || 0)) * .005, Q = [P.x, D.quadril + (P.y < 0 ? P.y * 1.30 : P.y)], lean = -P.tronco * PI / 180, ct = cos(lean), st = sin(lean), T = (x, y) => [Q[0] + x * ct - y * st, Q[1] + x * st + y * ct], TH = D.tronco * P.estica, o = { yaw, C, S, res, Q, lean, T, TH };
  const base = T(0, TH + res); o.cab = [base[0] + P.cab.x + S * .012 - st * .02, base[1] + D.pescoco + D.r * (.96 + ((c.cabecao || 1) - 1) * .86) + P.cab.y];
  for (const l of ['E', 'D']) {
    const s = l === 'E' ? -1 : 1, m = P['mao' + l], om = T(s * D.lomb * abs(C) * (P.estica > 1 ? 1 : 1), D.ombro * P.estica + res), al = T(m[0] * 1.10, D.ombro + m[1] * (m[1] < 0 ? 1.145 : 1.03)), [k, w] = braco2(om, al, D.braco, D.ante, s, S, P['cot' + l]); o['ombro' + l] = om; o['cot' + l] = k; o['pulso' + l] = w; o['an' + l] = atan2(w[1] - k[1], w[0] - k[0]);
    const pe = P['pe' + l], h = T(s * .072 * abs(C), -.005), dir = (abs(S) > .3 ? (S > 0 ? 1 : -1) : s * .6) * P['joelho' + l], [j, a] = ik(h, [pe[0], pe[1] + D.tornozelo], D.coxa * (1 - .66 * P.senta), D.canela, sign(dir) || 1); o['quadril' + l] = h; o['joelho' + l] = j; o['torn' + l] = a; o['pe' + l] = pe;
  }
  return o;
}

const FAIXAS_PPM = [90, 130, 185, 260, 360, 500, 690, 940, 1300, 1800];
export class Personagem {
  constructor(c, { caixa = [-1.08, -.16, 1.08, 2.20], sombra = true, fixo = 0 } = {}) {
    this.c = c; this.cx = caixa; this.fixo = fixo; this.ppm = 0; this.t = -99; this.bal = { x: 0, y: 0, vx: 0, vy: 0 }; this.mE = nums(MAOS.relax); this.mD = nums(MAOS.relax);
    const v2 = (a, b) => new THREE.Vector2(a, b), v4 = () => new THREE.Vector4(0, 0, .6, 0), K = c2 => ({ value: hx(c2) });
    this.un = { map: { value: null }, nor: { value: null }, amb: K('#fff'), luz: K('#fff'), dir: { value: v2(.5, .8) }, gz: { value: 0 }, tam: { value: v2(caixa[2] - caixa[0], caixa[3] - caixa[1]) }, org: { value: v2(caixa[0], caixa[1]) }, rim: { value: .5 }, corRim: K('#ffe2b0'), vol: { value: 1 }, pt: { value: v4() }, corPt: K('#7a4dff'), pt2: { value: v4() }, corPt2: K('#ff8a2a'), tinge: { value: new THREE.Vector4(0, 0, 0, 0) }, alfa: { value: 1 }, poder: { value: 0 }, sil: { value: 0 }, nev: { value: new THREE.Vector4(0, 0, 0, 0) }, zL: { value: .62 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.un, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, alphaTest: .5, vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: FS });
    const geo = new THREE.PlaneGeometry(caixa[2] - caixa[0], caixa[3] - caixa[1]); geo.translate((caixa[0] + caixa[2]) / 2, (caixa[1] + caixa[3]) / 2, 0);
    this.malha = new THREE.Mesh(geo, this.mat); this.malha.castShadow = sombra; this.malha.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: .5, side: THREE.DoubleSide });
    this.obj = new THREE.Group(); this.obj.add(this.malha); this.pos = {}; this.obj.userData.antes = (cam, seco) => this.antes(cam, seco); this.obj.userData.malha = this.malha; this.obj.userData.larga = () => { this.tex?.dispose(); this.txN?.dispose(); };
  }
  resolucao(ppm) {
    if (ppm === this.ppm) return; this.ppm = ppm; const [x0, y0, x1, y1] = this.cx, w = Math.round((x1 - x0) * ppm), h = Math.round((y1 - y0) * ppm); this.tex?.dispose(); this.txN?.dispose(); [this.tela, this.g] = tela(w, h); [this.telaN, this.n] = tela(w, h);
    const tx = c => { const q = new THREE.CanvasTexture(c); q.colorSpace = THREE.NoColorSpace; q.premultiplyAlpha = true; q.generateMipmaps = false; q.minFilter = THREE.LinearFilter; return q; }; this.tex = tx(this.tela); this.txN = tx(this.telaN); this.un.map.value = this.tex; this.un.nor.value = this.txN; this.mat.map = this.tex; const dm = this.malha.customDepthMaterial; dm.map = this.tex; this.sujo = true;
  }
  luz(L) { const u = this.un; if (L.amb) u.amb.value.set(L.amb).multiplyScalar(L.ambF ?? 1); if (L.luz) u.luz.value.set(L.luz).multiplyScalar(L.luzF ?? 1); if (L.dir) u.dir.value.set(L.dir[0], L.dir[1]); if (L.zL !== undefined) u.zL.value = L.zL; if (L.rim !== undefined) u.rim.value = L.rim; if (L.corRim) u.corRim.value.set(L.corRim); if (L.vol !== undefined) u.vol.value = L.vol; if (L.nev) { const k = hx(L.nev[0]); u.nev.value.set(k.r, k.g, k.b, L.nev[1]); } return this; }
  /** luz proxima (poder, lava): ponto em metros no plano do personagem */
  brilho(x, y, r, f, c = '#7a4dff') { this.un.pt.value.set(x, y, r, f); this.un.corPt.value.set(c); return this; }
  brilho2(x, y, r, f, c = '#ff8a2a') { this.un.pt2.value.set(x, y, r, f); this.un.corPt2.value.set(c); return this; }
  tinge(c, a) { const k = hx(c); this.un.tinge.value.set(k.r, k.g, k.b, a); return this; }
  em(x, y, z, ry = 0, rz = 0, e = 1) { this.obj.position.set(x, y, z); this.obj.rotation.set(0, ry, rz, 'YXZ'); this.obj.scale.setScalar(e); return this; }
  /** vira o plano para a camera (so no eixo vertical) */
  encara(cam, rz = 0) { this.obj.rotation.set(0, atan2(cam.position.x - this.obj.position.x, cam.position.z - this.obj.position.z), rz, 'YXZ'); return this; }
  /** ponto do corpo (depois de posar) no mundo */
  ponto(nome) { const p = this.pos[nome] || [0, 0]; this.obj.updateMatrixWorld(); return new THREE.Vector3(p[0], p[1], .012).applyMatrix4(this.obj.matrixWorld); }
  /** guarda a pose e calcula as juntas; o desenho acontece na hora de renderizar, na resolucao que a camera pede */
  posa(P, t = 0) {
    this.P = P; this.tp = t; const o = this.o = ossos(P, this.c, t), e = this.c.altura || 1, m = v => [v[0] * e, v[1] * e]; this.pos = { cabeca: m(o.cab), peito: m(o.T(0, D.ombro * .72)), quadril: m(o.Q), maoE: m([o.pulsoE[0] + cos(o.anE + P.angE * PI / 180) * .062, o.pulsoE[1] + sin(o.anE + P.angE * PI / 180) * .062]), maoD: m([o.pulsoD[0] + cos(o.anD + P.angD * PI / 180) * .062, o.pulsoD[1] + sin(o.anD + P.angD * PI / 180) * .062]) };
    for (const l of ['E', 'D']) for (const k of ['ombro', 'cot', 'pulso', 'quadril', 'joelho', 'torn', 'pe']) this.pos[k + l] = m(o[k + l]); this.un.poder.value = P.poder; this.sujo = true; if (this.fixo) { this.resolucao(this.fixo); this.pinta(); } return this;
  }
  /** chamado pelo renderizador: balanco do cabelo, dedos suaves, resolucao e desenho */
  antes(cam, seco) {
    if (!this.P) return; this.obj.updateWorldMatrix(true, false); const q = new THREE.Vector3(this.pos.cabeca[0], this.pos.cabeca[1], 0).applyMatrix4(this.obj.matrixWorld), dt = this.tp - this.t, liga = dt > 1e-5 && dt < .13, b = this.bal, P = this.P;
    const aE = nums(MAOS[P.tipoE] || MAOS.relax), aD = nums(MAOS[P.tipoD] || MAOS.relax); if (P.rolaE !== undefined) aE[20] = P.rolaE; if (P.rolaD !== undefined) aD[20] = P.rolaD;
    if (liga) { const v = q.clone().sub(this.hw).divideScalar(dt), inv = this.obj.getWorldQuaternion(new THREE.Quaternion()).invert(); v.applyQuaternion(inv); const ax = lim(-v.x * .055, -.13, .13), ay = lim(-v.y * .05, -.10, .12), n = Math.ceil(dt * 240), h = dt / n; for (let i = 0; i < n; i++) { b.vx += ((ax - b.x) * 190 - b.vx * 15) * h; b.vy += ((ay - b.y) * 190 - b.vy * 15) * h; b.x += b.vx * h; b.y += b.vy * h; } const k = 1 - Math.exp(-dt * 30); for (let i = 0; i < 21; i++) { this.mE[i] += (aE[i] - this.mE[i]) * k; this.mD[i] += (aD[i] - this.mD[i]) * k; } this.sujo = true; }
    else if (dt !== 0) { b.x = b.y = b.vx = b.vy = 0; this.mE = aE; this.mD = aD; this.sujo = true; }
    this.obj.userData.anda = liga ? q.clone().sub(this.hw) : null; this.t = this.tp; this.hw = q; if (seco || !this.obj.visible) return;
    if (cam) { const v = q.clone().applyMatrix4(cam.matrixWorldInverse), dist = max(-v.z, .25), e = this.obj.getWorldScale(new THREE.Vector3()).x, pxm = H * cam.projectionMatrix.elements[5] / 2 / dist * e; if (v.z > 1.2) return; this.mpp = 1 / pxm; const area = (this.cx[2] - this.cx[0]) * (this.cx[3] - this.cx[1]), teto = sqrt(4.4e6 / area), quer = pxm * ESC * 1.04; this.resolucao(FAIXAS_PPM.find(f => f >= quer * .93 && f <= teto) || FAIXAS_PPM.filter(f => f <= teto).pop()); }
    this.un.gz.value = -this.obj.rotation.z; if (this.sujo) this.pinta();
  }
  pinta() {
    const m = this.ppm, b = this.cx; for (const g of [this.g, this.n]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.tela.width, this.tela.height); g.setTransform(m, 0, 0, -m, -b[0] * m, b[3] * m); g.lineCap = g.lineJoin = 'round'; }
    const p = this.p || (this.p = new Pincel(this.g, this.n)); p.g = this.g; p.n = this.n; p.m = [1, 0, 0, 1]; p.p = []; const mpp = this.mpp || 1 / m; p.det = lim((.0021 - mpp) / .0016); p.lw = lim(mpp * mix(3.9, 6.0, p.det), .0029, .0092) / (this.c.altura || 1);
    this.desenha(p, this.P, this.tp); this.tex.needsUpdate = this.txN.needsUpdate = true; this.sujo = false;
  }
  desenha(p, P, t) {
    const c = this.c, g = p.g, o = this.o, esc = c.altura || 1, R = c.roupa, fx = COR_EL[c.elemento] || '#ffffff', { C, S, Q, T, TH, res, lean } = o, aC = abs(C), aS = abs(S), lw = p.lw, bal = this.bal; p.guarda(); p.escala(esc, esc);
    const ang = P2z => P2z * PI / 180, perto = S > .02 ? 'E' : S < -.02 ? 'D' : null, longe = perto === 'E' ? 'D' : 'E', lado = aS > .42, costas = C < -.1, cc = R.calca, pano = (co, k) => k ? tom(co, k) : co;
    // ---- pernas
    const perna = (l, fr, tinta = true) => {
      const h = o['quadril' + l], j = o['joelho' + l], a = o['torn' + l], ue = fr ? 0 : -.20, d = hypot(a[0] - j[0], a[1] - j[1]) || 1, ux = (a[0] - j[0]) / d, uy = (a[1] - j[1]) / d, fim = [a[0] - ux * .012, a[1] - uy * .012], w0 = R.saia ? .082 : .142, w1 = R.saia ? .072 : .120, w2 = R.saia ? .066 : .114; sapato(p, R.pes, a, ang(P['ponta' + l]), S, l === 'E' ? -1 : 1, R.corPes || '#f4f1ea', ue);
      const cam = P2(q => { quadr(q, h, j, w0, w1); quadr(q, j, fim, w1, w2); circ(q, j[0], j[1], w1 / 2); circ(q, h[0], h[1], w0 / 2); }); p.tinta(cam); return () => {
        g.fillStyle = pano(cc, ue); g.fill(cam); p.n.fillStyle = p.cil(h, j, w0, M.pano); p.n.fill(P2(q => { quadr(q, h, j, w0, w1); circ(q, h[0], h[1], w0 / 2); circ(q, j[0], j[1], w1 / 2); })); p.n.fillStyle = p.cil(j, fim, w1, M.pano); p.n.fill(P2(q => quadr(q, j, fim, w1, w2)));
        g.save(); g.clip(cam); if (R.listra) { g.strokeStyle = R.listra; g.globalAlpha = .6; g.lineWidth = .011; for (const x of [-.044, -.010, .026, .058]) { const nx = -uy, ny = ux; g.beginPath(); g.moveTo(h[0] + x, h[1]); g.lineTo(j[0] + nx * x, j[1] + ny * x); g.lineTo(fim[0] + nx * x, fim[1] + ny * x); g.stroke(); } g.globalAlpha = 1; }
        g.strokeStyle = tom(cc, -.42); g.lineWidth = lw * .75; const dob = abs(atan2(j[1] - h[1], j[0] - h[0]) - atan2(a[1] - j[1], a[0] - j[0])); if (dob > .35) for (const k of [-.022, .008, .036]) { g.beginPath(); g.moveTo(j[0] - .05, j[1] + k); g.quadraticCurveTo(j[0], j[1] + k * .4, j[0] + .045, j[1] + k * .8); g.stroke(); } const nx = -uy * w2 / 2, ny = ux * w2 / 2, b2 = [fim[0] - ux * .024, fim[1] - uy * .024]; g.beginPath(); g.moveTo(b2[0] - nx, b2[1] - ny); g.lineTo(b2[0] + nx, b2[1] + ny); g.stroke(); g.restore(); };
    };
    const hbq = .148 * aC + .098 * aS, pelve = P2(q => { const a = T(-hbq, .045), b = T(hbq, .045), d = T(hbq * .98, -.075), e = T(-hbq * .98, -.075); q.moveTo(...a); q.lineTo(...b); q.quadraticCurveTo(...T(hbq * 1.02, -.06), ...d); q.lineTo(...T(0, -.098 * (aC * .7 + .3))); q.lineTo(...e); q.quadraticCurveTo(...T(-hbq * 1.02, -.06), ...a); q.closePath(); });
    // ---- bracos
    const braco = (l, fr) => {
      const s = l === 'E' ? -1 : 1, O = o['ombro' + l], k = o['cot' + l], w = o['pulso' + l], an = o['an' + l], ue = fr ? 0 : -.17, pele = pano(c.pele, ue), co = pano(R.cor, ue), manga = R.manga || 'longa', ps = deNums(l === 'E' ? this.mE : this.mD), ld = s * (costas ? -1 : 1), nu = manga !== 'longa';
      const w0 = .118, w1 = .108, w2 = .102, maoF = () => { p.guarda(); p.move(w[0], w[1]); p.gira(an + ang(P['ang' + l])); mao(p, pele, ps, ld, 1.12, c.unha); p.volta(); };
      const pele1 = nu ? P2(q => { quadr(q, k, w, .076, .056); circ(q, k[0], k[1], .038); circ(q, w[0], w[1], .028); if (manga === 'curta') { quadr(q, O, k, .084, .076); } }) : null;
      const fimM = manga === 'dobrada' ? entre(k, w, .34) : manga === 'curta' ? entre(O, k, .66) : entre(k, w, .93), man = P2(q => { circ(q, O[0], O[1], w0 / 2); if (manga === 'curta') quadr(q, O, fimM, w0, w0 * 1.06); else { quadr(q, O, k, w0, w1); circ(q, k[0], k[1], w1 / 2); quadr(q, k, fimM, w1, w2); } });
      if (fr && !P.semSombraBraco) p.sombra(man, .24, -.010 * sign(this.un.dir.value.x || 1), -.020);
      if (nu) { p.tinta(pele1); g.fillStyle = pele; g.fill(pele1); p.n.fillStyle = p.cil(k, w, .076, M.pele); p.n.fill(pele1); if (manga === 'curta') { p.n.fillStyle = p.cil(O, k, .084, M.pele); p.n.fill(P2(q => quadr(q, O, k, .084, .076))); } maoF(); g.fillStyle = pele; const em = P2(q => circ(q, ...entre(k, w, .97), .0255)); g.fill(em); } else { const pu = P2(q => caps(q, entre(k, w, .84), w, .058, .056)); p.tinta(pu); g.fillStyle = pele; g.fill(pu); p.n.fillStyle = p.cil(k, w, .06, M.pele); p.n.fill(pu); maoF(); g.fillStyle = pele; g.fill(P2(q => circ(q, w[0], w[1], .0255))); }
      p.tinta(man); g.fillStyle = co; g.fill(man); p.n.fillStyle = p.cil(O, k, w0, M.pano); p.n.fill(man); if (manga !== 'curta') { p.n.fillStyle = p.cil(k, fimM, w1, M.pano); p.n.fill(P2(q => { quadr(q, k, fimM, w1, w2); circ(q, k[0], k[1], w1 / 2 * .9); })); }
      g.save(); g.clip(man); const dob = abs(((atan2(k[1] - O[1], k[0] - O[0]) - an + PI * 3) % TAU) - PI); if (dob > .5 && manga !== 'curta') { const bx = (O[0] + fimM[0]) / 2 - k[0], by = (O[1] + fimM[1]) / 2 - k[1], n = hypot(bx, by) || 1; g.strokeStyle = tom(R.cor, -.50); g.lineWidth = lw * .8; for (const q of [-.5, .1, .7]) { const c0 = cos(q), s0 = sin(q), ux = (bx * c0 - by * s0) / n, uy = (bx * s0 + by * c0) / n; g.beginPath(); g.moveTo(k[0] + ux * .050, k[1] + uy * .050); g.quadraticCurveTo(k[0] + ux * .026, k[1] + uy * .034, k[0] + ux * .002 - uy * .012, k[1] + uy * .002 + ux * .012); g.stroke(); } } g.restore();
      if (R.faixa !== false && manga !== 'curta') { const li = P2(q => poli(q, [entre(O, k, .10), k, entre(k, fimM, .96)])), co2 = tom(fx, ue + .22 * P.poder); if (P.poder > .02) { g.save(); g.shadowColor = fx; g.shadowBlur = 18 * P.poder; p.risca(li, co2, .017); g.restore(); } p.risca(li, co2, .0155, p.liso(P.poder > .05 ? M.aceso : M.pano)); }
      if (l === (costas ? 'E' : 'D') && R.escudo !== false && manga !== 'curta' && !(lado && l === longe)) { const q = entre(O, k, .34); g.save(); g.fillStyle = '#f7f1e4'; g.strokeStyle = TINTA; g.lineWidth = lw * .9; g.beginPath(); circ(g, q[0], q[1], .031); g.stroke(); g.fill(); g.fillStyle = tom(fx, -.22); g.beginPath(); circ(g, q[0], q[1], .0245); g.fill(); g.translate(q[0], q[1]); g.scale(.0195, -.0195); simbolo(g, c.elemento, '#fffaf0'); g.restore(); }
      { const e = manga === 'dobrada' ? .036 : .020, A = manga === 'curta' ? O : k, d = hypot(fimM[0] - A[0], fimM[1] - A[1]) || 1, ux = (fimM[0] - A[0]) / d, uy = (fimM[1] - A[1]) / d, wp = manga === 'curta' ? w0 * 1.07 : manga === 'dobrada' ? .124 : .108, a0 = [fimM[0] - ux * e, fimM[1] - uy * e], b0 = [fimM[0] + ux * (e * .5), fimM[1] + uy * (e * .5)], pu = P2(q => quadr(q, a0, b0, wp, wp)); p.peca(pu, pano(R.punho || (manga === 'dobrada' ? tom(R.cor, .20) : '#f1ead8'), ue), p.cil(a0, b0, wp, M.pano)); }
    };
    if (P.atras !== 'nada' && (lado || P.atrasLonge)) braco(longe, false);
    { const a = perna(longe, !lado); if (lado) { a(); } const b = perna(perto || 'D', true); p.tinta(pelve); if (!lado) { a(); } g.fillStyle = cc; g.fill(pelve); p.n.fillStyle = p.cil(T(0, -.1), T(0, .1), hbq * 2.05, M.pano); p.n.fill(pelve); b(); if (!lado) { g.strokeStyle = TINTA; g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(...T(0, -.03)); g.lineTo(...T(0, -.094)); g.stroke(); } }
    const cabF = fase => { if (P.semCabeca === 1) return; p.guarda(); p.move(o.cab[0], o.cab[1]); p.gira(lean * .35 - P.cab.incl * PI / 180); if (c.cabecao) p.escala(c.cabecao, c.cabecao); cabeca(p, c, P, t, bal, fase); p.volta(); }, solto = ['longo', 'rabo'].includes(c.cabelo.tipo) && cos(P.cab.giro * PI / 2) > 0;
    // ---- tronco (no espaco do quadril inclinado)
    if (solto) cabF(1);
    p.guarda(); p.move(Q[0], Q[1]); p.gira(lean); const sx = S >= 0 ? 1 : -1, hw = .170 * aC + .108 * aS, hb = .160 * aC + .110 * aS, y0 = -.050, y1 = TH + res, fc = S * .072, hem = lim(bal.x * .5 + P.vento * .05, -.06, .06), dentro = R.dentro || '#f1ead8';
    const corpo = (yb, k = 1) => P2(q => { q.moveTo(-hb * k, yb); q.bezierCurveTo(-hb * k, yb + .16, -hw * .955, y1 - .27, -hw, y1 - .090); q.quadraticCurveTo(-hw, y1 - .026, -hw * .60, y1 - .006); q.lineTo(-.036, y1 + .014); q.lineTo(.036, y1 + .014); q.lineTo(hw * .60, y1 - .006); q.quadraticCurveTo(hw, y1 - .026, hw, y1 - .090); q.bezierCurveTo(hw * .955, y1 - .27, hb * k, yb + .16, hb * k, yb); q.closePath(); });
    const relT = p.cil([0, y0], [0, y1], hw * 2.06, M.pano, .84, 0, .06); if (R.saia) { const sa = P2(q => { q.moveTo(-hb * .96, .03); q.lineTo(-hb * 1.34 + hem, -.42); q.quadraticCurveTo(hem, -.455, hb * 1.34 + hem, -.42); q.lineTo(hb * .96, .03); q.closePath(); }); p.peca(sa, R.saia, p.cil([0, -.4], [0, 0], hb * 2.6, M.pano, .85)); g.strokeStyle = tom(R.saia, -.40); g.lineWidth = lw * .8; for (const x of [-.62, -.12, .42]) { g.beginPath(); g.moveTo(hb * x, -.02); g.lineTo(hb * x * 1.42 + hem, -.42); g.stroke(); } }
    const gola = ['aberta', 'uniforme', 'prof'].includes(R.tipo || 'uniforme') && P.semCabeca !== 1; if (gola && !costas) p.peca(P2(q => { const w = .070 * aC + .040; q.moveTo(-w - .004, y1 - .02); q.quadraticCurveTo(-w * 1.02, y1 + .030, -w * .84, y1 + .050); q.quadraticCurveTo(0, y1 + .064, w * .84, y1 + .050); q.quadraticCurveTo(w * 1.02, y1 + .030, w + .004, y1 - .02); q.closePath(); }), tom(R.cor, -.34), p.liso(M.pano, 0, -.1));
    // pescoco
    if (P.semCabeca !== 1) { const a = [0, y1 - .03], h0 = [o.cab[0] - Q[0], o.cab[1] - Q[1]], cl = cos(-lean), sl = sin(-lean), b = [h0[0] * cl - h0[1] * sl, h0[0] * sl + h0[1] * cl], pe = P2(q => quadr(q, a, entre(a, b, .55), .078, .072)); p.tinta(pe); g.fillStyle = tom(c.pele, -.16); g.fill(pe); p.n.fillStyle = p.cil(a, b, .078, M.pele); p.n.fill(pe); }
    const co = R.cor, xf = v => fc + v * aC, naf = f => { g.save(); f(); g.restore(); };
    const tex = f => { p.guarda(); f(); p.volta(); };
    if (R.tipo === 'aberta' && !costas) {
      const cam = corpo(y0 + .020, .93); p.peca(cam, dentro, relT); tex(() => { p.corta(cam); g.strokeStyle = tom(dentro, -.32); g.lineWidth = .014; g.beginPath(); g.ellipse(xf(0), y1 + .010, .062 * aC + .02, .050, 0, PI, TAU); g.stroke(); g.fillStyle = tom(c.pele, -.10); g.beginPath(); g.ellipse(xf(0), y1 + .016, .054 * aC + .014, .040, 0, PI, TAU); g.fill(); lua(g, xf(0), y1 - .185, .036); g.font = '900 30px Nunito'; naf(() => { g.translate(xf(.034), y1 - .150); g.scale(aC * .00125, -.00125); g.fillStyle = '#fff3cf'; g.fillText('z', 0, 0); g.scale(.7, .7); g.fillText('z', 22, -20); }); g.strokeStyle = tom(dentro, -.30); g.lineWidth = lw * .7; g.beginPath(); g.moveTo(xf(-.05), y0 + .09); g.quadraticCurveTo(xf(-.01), y0 + .12, xf(.05), y0 + .08); g.moveTo(xf(-.04), y0 + .20); g.quadraticCurveTo(xf(0), y0 + .215, xf(.03), y0 + .20); g.stroke(); });
      for (const s of (sx > 0 ? [1, -1] : [-1, 1])) { // painel da jaqueta
        const L = [.034, .066, .082].map(v => lim(xf(s * v), -hw, hw)), fora = s * hw, larg = abs(fora - L[2]); if (larg < .008) continue; const cai = y0 - .034, bx = s * hb * 1.06 + hem, pa = P2(q => { q.moveTo(L[0], y1 + .012); q.lineTo(s * hw * .60, y1 - .006); q.quadraticCurveTo(fora, y1 - .026, fora, y1 - .090); q.bezierCurveTo(s * hw * .97, y1 - .27, bx, y0 + .16, bx, cai + .010); q.quadraticCurveTo(mix(bx, L[2], .5), cai - .010, L[2] + hem * .7, cai + .004); q.bezierCurveTo(L[2] + hem * .3, y0 + .16, L[1] + s * .010, y1 - .24, L[1], y1 - .11); q.quadraticCurveTo(L[1] - s * .010, y1 - .04, L[0], y1 + .012); q.closePath(); });
        naf(() => { g.globalCompositeOperation = 'source-atop'; g.translate(-s * .014, -.012); g.fillStyle = 'rgba(30,8,50,.26)'; g.fill(pa); }); p.tinta(pa); g.fillStyle = co; g.fill(pa); p.n.fillStyle = p.cil([0, y0], [0, y1], hw * 2.06, M.pano, .92, 0, .05); p.n.fill(pa);
        tex(() => { g.clip(pa); const bo = q => { q.moveTo(L[0], y1 + .012); q.quadraticCurveTo(L[1] - s * .010, y1 - .04, L[1], y1 - .11); q.bezierCurveTo(L[1] + s * .010, y1 - .24, L[2] + hem * .3, y0 + .16, L[2] + hem * .7, cai + .004); }; g.strokeStyle = '#eceafc'; g.lineWidth = .021; g.beginPath(); bo(g); g.stroke(); g.strokeStyle = TINTA; g.lineWidth = lw * 1.3; g.beginPath(); bo(g); g.stroke(); g.strokeStyle = tom(co, -.50); g.lineWidth = lw * .8; const px = mix(L[2], fora, .42); g.beginPath(); g.moveTo(px - s * .010, y0 + .115); g.lineTo(px + s * .034, y0 + .070); g.moveTo(fora - s * .006, y1 - .16); g.quadraticCurveTo(fora - s * .03, y1 - .19, fora - s * .045, y1 - .24); g.moveTo(bx - s * .004, y0 + .19); g.quadraticCurveTo(bx - s * .03, y0 + .165, bx - s * .05, y0 + .17); g.stroke(); });
      }
    } else {
      const yb = R.tipo === 'pijama' ? y0 - .012 : y0 - .020, cam = corpo(yb); p.peca(cam, co, relT); tex(() => {
        p.corta(cam); g.lineCap = 'butt'; if (R.tipo !== 'pijama') { g.fillStyle = R.barra || tom(co, .14); g.fillRect(-1, yb, 2, .036); g.strokeStyle = TINTA; g.lineWidth = lw; g.beginPath(); g.moveTo(-1, yb + .036); g.lineTo(1, yb + .036); g.stroke(); } else { g.strokeStyle = tom(co, -.28); g.lineWidth = lw * .8; g.beginPath(); g.moveTo(-1, yb + .022); g.lineTo(1, yb + .022); g.stroke(); } g.lineCap = 'round';
        g.strokeStyle = tom(co, -.50); g.lineWidth = lw * .8; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * hw * .97, y1 - .16); g.quadraticCurveTo(s * hw * .80, y1 - .19, s * hw * .70, y1 - .24); g.moveTo(s * hb * .98, y0 + .18); g.quadraticCurveTo(s * hb * .78, y0 + .155, s * hb * .66, y0 + .165); } g.stroke();
        if (!costas) {
          if (R.tipo === 'pijama') { g.strokeStyle = tom(co, -.30); g.lineWidth = .016; g.beginPath(); g.ellipse(xf(0), y1 + .012, .064 * aC + .02, .052, 0, PI, TAU); g.stroke(); g.fillStyle = tom(c.pele, -.10); g.beginPath(); g.ellipse(xf(0), y1 + .018, .055 * aC + .014, .042, 0, PI, TAU); g.fill(); naf(() => { g.translate(xf(0), y1 - .20); g.scale(max(aC, .1), 1); lua(g, 0, 0, .058); }); }
          else if (R.tipo === 'prof') { if (aC > .14) { g.fillStyle = '#f7efdc'; g.beginPath(); g.moveTo(xf(-.060), y1 + .02); g.lineTo(xf(0), y1 - .22); g.lineTo(xf(.060), y1 + .02); g.fill(); g.strokeStyle = TINTA; g.lineWidth = lw; g.beginPath(); g.moveTo(xf(-.060), y1 + .02); g.lineTo(xf(0), y1 - .22); g.lineTo(xf(.060), y1 + .02); g.moveTo(xf(0), y1 - .22); g.lineTo(xf(0), y0 - .02); g.stroke(); } g.fillStyle = '#f2c14e'; for (let i = 0; i < 4; i++) { g.beginPath(); circ(g, xf(.016), y1 - .255 - i * .062, .0085); g.fill(); } }
          else if (R.tipo === 'moletom') { g.strokeStyle = '#f7f1e4'; g.lineWidth = .026; g.beginPath(); g.ellipse(xf(0), y1 + .012, .070 * aC + .02, .056, 0, PI, TAU); g.stroke(); g.strokeStyle = TINTA; g.lineWidth = lw; g.beginPath(); g.ellipse(xf(0), y1 + .012, .083 * aC + .02, .069, 0, PI, TAU); g.stroke(); g.fillStyle = tom(c.pele, -.10); g.beginPath(); g.ellipse(xf(0), y1 + .018, .057 * aC + .012, .043, 0, PI, TAU); g.fill(); naf(() => { g.translate(xf(0), y1 - .21); g.scale(max(aC, .1) * .046, -.046); g.globalAlpha = .9; simbolo(g, c.elemento, '#f7f1e4'); }); }
          else { g.strokeStyle = '#eceafc'; g.lineWidth = .012; g.beginPath(); g.moveTo(xf(0), y1 + .02); g.lineTo(xf(0), y0 - .02); g.stroke(); g.strokeStyle = TINTA; g.lineWidth = lw * .9; g.beginPath(); g.moveTo(xf(0), y1 + .02); g.lineTo(xf(0), y0 - .02); g.stroke(); g.fillStyle = tom(fx, .04 + .2 * P.poder); g.beginPath(); g.moveTo(xf(-.19), y1 - .150); g.lineTo(xf(0), y1 - .215); g.lineTo(xf(.19), y1 - .150); g.lineTo(xf(.19), y1 - .118); g.lineTo(xf(0), y1 - .183); g.lineTo(xf(-.19), y1 - .118); g.closePath(); g.fill(); if (P.poder > .05) { p.n.fillStyle = p.liso(M.aceso); p.n.beginPath(); p.n.moveTo(xf(-.19), y1 - .150); p.n.lineTo(xf(0), y1 - .215); p.n.lineTo(xf(.19), y1 - .150); p.n.lineTo(xf(.19), y1 - .118); p.n.lineTo(xf(0), y1 - .183); p.n.lineTo(xf(-.19), y1 - .118); p.n.fill(); } g.fillStyle = '#d9d6ea'; g.fillRect(xf(-.007), y1 - .068, .014, .026); g.strokeStyle = tom(co, -.5); g.lineWidth = lw * .8; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(xf(s * .060), y0 + .120); g.lineTo(xf(s * .104), y0 + .070); } g.stroke(); }
        } else if (R.tipo !== 'pijama') { g.fillStyle = tom(co, -.12); g.beginPath(); g.ellipse(0, y1 - .01, .10 * aC, .075, 0, PI, TAU); g.fill(); if (R.escudo !== false) naf(() => { g.translate(0, y1 - .215); g.scale(max(aC, .1), 1); g.strokeStyle = TINTA; g.lineWidth = lw; g.fillStyle = tom(fx, -.12); g.beginPath(); circ(g, 0, 0, .062); g.fill(); g.stroke(); g.scale(.043, -.043); simbolo(g, c.elemento, '#fffaf0'); }); }
      });
    }
    // sombra da cabeca no peito
    { const h0 = [o.cab[0] - Q[0], o.cab[1] - Q[1]], cl = cos(-lean), sl = sin(-lean), b = [h0[0] * cl - h0[1] * sl, h0[0] * sl + h0[1] * cl]; if (P.semCabeca !== 1) p.sombra(P2(q => circ(q, b[0] - .012 * sign(this.un.dir.value.x || 1), b[1] - .062, D.r * .92)), .30); }
    // gola levantada: duas abas na frente (a parte de tras entra antes do pescoco)
    if (gola) { const gc = tom(co, R.tipo === 'prof' ? .06 : .10); if (costas) p.peca(P2(q => { const w = .082 * aC + .030; q.moveTo(-w - .012, y1 - .020); q.quadraticCurveTo(-w * 1.02, y1 + .030, -w * .86, y1 + .056); q.quadraticCurveTo(0, y1 + .040, w * .86, y1 + .056); q.quadraticCurveTo(w * 1.02, y1 + .030, w + .012, y1 - .020); q.quadraticCurveTo(0, y1 - .040, -w - .012, y1 - .020); q.closePath(); }), gc, p.liso(M.pano, 0, .2)); else for (const s of (sx > 0 ? [1, -1] : [-1, 1])) { const vis = lim(1 - max(0, -s * S) * 1.25); if (vis <= .12) continue; const X = v => xf(s * v) + s * aS * .012, ab = R.tipo === 'aberta' ? 1 : .55; p.peca(P2(q => { q.moveTo(X(.018 + .016 * ab), y1 - .020); q.quadraticCurveTo(X(.040), y1 + .020, X(.050), y1 + .054); q.quadraticCurveTo(X(.084), y1 + .052, X(.102), y1 + .030); q.quadraticCurveTo(X(.118), y1 + .006, X(.120), y1 - .018); q.lineTo(X(.082 + .012 * ab), y1 - .066); q.quadraticCurveTo(X(.044 + .012 * ab), y1 - .052, X(.018 + .016 * ab), y1 - .020); q.closePath(); }), gc, p.liso(M.pano, s * .42, .28)); } }
    p.volta();
    // ---- cabeca e bracos da frente
    if (P.bracoSobre) { cabF(solto ? 2 : 0); if (!lado) braco(longe, true); braco(perto || 'D', true); } else { if (!lado) braco(longe, true); braco(perto || 'D', true); cabF(solto ? 2 : 0); }
    p.volta();
  }
}

/** a mesma luz serve para o elenco e para a plateia */
export const LUZ = `
vec3 ilumina(vec3 c,vec3 N,float mt,vec3 L,vec3 amb,vec3 luz,float rim,vec3 corRim,float pw){
 float pele=smoothstep(.29,.35,mt)*(1.-smoothstep(.55,.62,mt)),cab=smoothstep(.62,.68,mt)*(1.-smoothstep(.86,.92,mt)),emi=smoothstep(.93,.97,mt);
 float nl=dot(N,L),lg=mix(mix(.085,.05,cab),.40,pele),c0=mix(mix(.22,.30,cab),.20,pele);float k=smoothstep(c0-lg,c0+lg,nl);
 vec3 som=mix(vec3(.80,.74,1.06),vec3(1.10,.72,.74),pele);
 vec3 o=c*(amb*mix(som,vec3(1.),k)*(.90+.16*N.y)+luz*k);
 o+=c*vec3(.42,.07,.03)*pele*k*(1.-k)*1.5*luz;
 float sp=smoothstep(.25,.6,pow(max(dot(normalize(L+vec3(0.,.25,1.)),N),0.),34.))*step(.77,mt);float fx=N.y-.56-.055*sin(N.x*27.)-.04*sin(N.x*61.);sp+=smoothstep(.075,.045,abs(fx))*step(mt,.77)*smoothstep(.0,.30,nl)*.8;o+=(c*1.4+.05)*luz*sp*cab*.75;
 vec2 nx=normalize(N.xy+1e-4);float r=smoothstep(.50,.86,1.-N.z)*smoothstep(.35,.85,dot(nx,normalize(L.xy+1e-4)));o+=corRim*(luz*.7+amb*.12)*r*rim*(.35+c*.9);
  float mx=max(o.r,max(o.g,o.b));o*=min(1.,1.10/max(mx,.001));return mix(o,c*(1.25+pw*2.6),emi);}
vec3 pontual(vec3 c,vec3 N,vec2 q,vec4 p,vec3 cor){vec2 v=p.xy-q;float d2=dot(v,v);float g=p.w/(1.+d2/(p.z*p.z)*2.2+d2*d2/(p.z*p.z*p.z*p.z)*1.6);vec3 L=normalize(vec3(v,p.z*.42));float k=smoothstep(-.10,.55,dot(N,L));float r=smoothstep(.40,.85,1.-N.z)*smoothstep(.1,.8,dot(normalize(N.xy+1e-4),normalize(v+1e-4)));return cor*g*((c*1.05+.035)*k+r*(.45+c*.6)*1.15);}`;
const FS = `varying vec2 u;varying float d;uniform sampler2D map,nor;uniform vec3 amb,luz,corRim,corPt,corPt2;uniform vec2 dir,tam,org;uniform float rim,vol,alfa,gz,zL,poder,sil;uniform vec4 pt,pt2,tinge,nev;${LUZ}
float gr(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec4 s=texture2D(map,u);float a=s.a;if(a*alfa<.03)discard;vec3 c=pow(max(s.rgb/a,0.),vec3(2.2));vec4 m=texture2D(nor,u);vec3 q3=m.a>.25?m.rgb/m.a:vec3(.5,.5,.12);
vec3 N=vec3((q3.xy*2.-1.)*vol,0.);float n2=dot(N.xy,N.xy);if(n2>.96)N.xy*=sqrt(.96/n2);N.z=sqrt(max(.04,1.-dot(N.xy,N.xy)));
float cz=cos(gz),sz=sin(gz);vec2 dl=normalize(dir);dl=mat2(cz,sz,-sz,cz)*dl;vec3 L=normalize(vec3(dl,zL));
vec3 o=ilumina(c,N,q3.z,L,amb,luz,rim,corRim,poder);vec2 p=u*tam+org;
if(pt.w>.001)o+=pontual(c,N,p,pt,corPt);if(pt2.w>.001)o+=pontual(c,N,p,pt2,corPt2);
o*=.965+.07*gr(floor(p*240.));o=mix(o,nev.rgb,1.-exp(-d*nev.a));o=mix(o,tinge.rgb,tinge.a);gl_FragColor=vec4(o*a*alfa,a*alfa);}`;

// ---------- elenco
const J = '#26356f', CALCA = '#2b2c40';
export const ELENCO = {
  teo: { pele: '#e8ad78', iris: '#8a58ff', cabelo: { tipo: 'teo', cor: '#33275e', mecha: '#8a5cff', testa: 42 }, elemento: 'gravidade', mascara: true, semente: 1, roupa: { tipo: 'aberta', cor: J, dentro: '#f2b22e', calca: '#7d72b4', listra: '#c9bff2', pes: 'pantufa', corPes: '#8a5cff' } },
  teoPijama: { pele: '#e8ad78', iris: '#8a58ff', cabelo: { tipo: 'teo', cor: '#33275e', mecha: '#8a5cff', testa: 42 }, elemento: 'gravidade', mascara: true, semente: 1, roupa: { tipo: 'pijama', cor: '#f2b22e', manga: 'curta', punho: '#c98a1c', calca: '#7d72b4', listra: '#c9bff2', pes: 'meia', corPes: '#f6f0e2' } },
  dante: { pele: '#efae82', iris: '#e8641c', cabelo: { tipo: 'dante', cor: '#d93a14', mecha: '#ffa92e', raspado: '#6e1d12', testa: 40 }, elemento: 'fogo', sardas: true, curativo: true, sobrGrossa: true, semente: 3, altura: 1.07, roupa: { tipo: 'uniforme', cor: '#2c2244', manga: 'dobrada', punho: '#b3311a', barra: '#b3311a', calca: '#23202f', pes: 'tenis', corPes: '#c9341f' } },
  iris: { pele: '#8a5236', iris: '#4fc6ee', cilios: true, cabelo: { tipo: 'puffs', cor: '#86cdee', mecha: '#eafcff', sobr: '#4f93b4', laco: '#1f9ac4', faixa: '#1f8fc0', testa: 42 }, elemento: 'gelo', brinco: true, semente: 5, roupa: { tipo: 'uniforme', cor: '#2a5f86', punho: '#f4fbff', barra: '#f4fbff', calca: CALCA, pes: 'patins', corPes: '#f6fcff' } },
  zeca: { pele: '#c08150', iris: '#e8a818', cabelo: { tipo: 'zeca', cor: '#f0c02c', mecha: '#fff3a8', sobr: '#6e5010', testa: 40 }, elemento: 'raio', faixa: '#7a4a22', semente: 7, altura: .95, roupa: { tipo: 'uniforme', cor: J, punho: '#f2b81e', barra: '#f2b81e', calca: CALCA, pes: 'tenis', corPes: '#f7c51e' } },
  prof: { pele: '#e6b08a', iris: '#5a7a4a', cabelo: { tipo: 'coque', cor: '#a7a2b8', testa: 36, topo: .08 }, elemento: 'x', oculos: '#a3264a', cilios: true, semente: 9, roupa: { tipo: 'prof', cor: '#1f7a70', calca: '#4a3a58', saia: '#5c3257', pes: 'tenis', corPes: '#4a2c2c', faixa: false, escudo: false, punho: '#175c54' } },
  beto: { pele: '#74442a', iris: '#4a3020', cabelo: { tipo: 'afro', cor: '#2a1a22', testa: 34 }, elemento: 'terra', semente: 11, roupa: { tipo: 'pijama', cor: '#4a9c78', manga: 'curta', punho: '#35755a', calca: '#3b7562', pes: 'pe', corPes: '#74442a' } },
};
const PELES = ['#f3c49c', '#e2a878', '#c98a5a', '#a86a42', '#7a4a30', '#5c3826', '#eebd94'], CAB = ['#2c1a22', '#4a2a1e', '#7a4322', '#d49a32', '#17131f', '#b4481f', '#2a1f3a', '#7b3f92', '#c9c4d6', '#1f5a78'], TIPOS = ['curto', 'cacheado', 'afro', 'coque', 'longo', 'rabo', 'trancas', 'curto', 'cacheado', 'longo', 'puffs', 'careca'], ELS = ['fogo', 'gelo', 'raio', 'planta', 'agua', 'vento', 'terra'], PANOS = [J, J, J, '#a8322c', '#2f7d5a', '#d99a24', '#6a3f9a', '#ece4d4', '#2f6f9a', '#8a3a5e'];
/** aluno figurante sorteado pela semente */
export function aluno(s) { const r = sorteio(s + 100), k = a => a[Math.floor(r() * a.length)], tipo = k(TIPOS), cor = k(PANOS), el = k(ELS), bo = r() < .14 && !['afro', 'puffs'].includes(tipo) ? k(['#a8322c', '#1f6f9a', '#d99a24', '#2f7d5a']) : null; return { pele: k(PELES), iris: k(['#5a3a22', '#3a6a4a', '#2f5f8a', '#7a5226']), cabelo: { tipo, cor: k(CAB), testa: 32 + r() * 10, franja: r() < .5, topo: r() * .14, laco: k(['#e8506a', '#ffd23a', '#62d8f5']) }, boina: bo, elemento: el, oculos: r() < .16 ? k([true, '#8a2f3f', '#1f4f7a']) : false, sardas: r() < .2, cilios: r() < .4, semente: s, altura: .93 + r() * .13, roupa: { tipo: r() < .5 ? 'moletom' : 'uniforme', cor, manga: r() < .3 ? 'dobrada' : 'longa', calca: k([CALCA, CALCA, '#3a3f66', '#4a3a34', '#5a4a3a']), pes: 'tenis', corPes: k(['#f4f1ea', '#f4f1ea', '#c9341f', '#2f5fa0', '#3f8a68', '#e0a83c']) } }; }

// ---------- movimentos prontos
/** passada: fase em voltas, amp = tamanho do passo. dir = lado para onde anda */
export function andar(f, amp = .26, dir = 1, corre = 0) {
  const pe = q => { const a = (q % 1 + 1) % 1; const x = a < .5 ? mix(amp, -amp, a * 2) : mix(-amp, amp, (a - .5) * 2), y = a < .5 ? 0 : sin((a - .5) * TAU) * (.10 + corre * .24); return [x * dir * 1.12, y]; };
  const s = sin(f * TAU), b = cos(f * TAU * 2), c = corre;
  return { giro: dir * .8, cab: { giro: dir * .75, incl: dir * s * 1.5 * (1 - c) }, y: -.030 - c * .03 + b * (.012 + c * .022), tronco: dir * (3 + c * 15), peE: pe(f), peD: pe(f + .5), pontaE: pe(f)[1] * -240, pontaD: pe(f + .5)[1] * -240, maoE: [dir * (-s * (.20 + c * .15)) + dir * c * .06, -.46 + c * .17 + max(0, -s) * .07], maoD: [dir * (s * (.20 + c * .15)) + dir * c * .06, -.46 + c * .17 + max(0, s) * .07], dobraE: dir, dobraD: dir, tipoE: c ? 'punho' : 'relax', tipoD: c ? 'punho' : 'relax' };
}
export const SENTADO = dir => ({ giro: dir * .85, cab: { giro: dir * .7 }, y: -.35, peE: [dir * .40, 0], peD: [dir * .44, 0], maoE: [dir * .30, -.36], maoD: [dir * .32, -.34], dobraE: dir, dobraD: dir });
export const DEITADO = { giro: 0, maoE: [-.50, .10], maoD: [.50, .10], dobraE: 1, dobraD: -1, tipoE: 'aberta', tipoD: 'aberta', peE: [-.22, .03], peD: [.22, .03] };
