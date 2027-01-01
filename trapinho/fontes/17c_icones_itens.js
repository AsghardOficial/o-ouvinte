/* ============================================================================
   17c_icones_itens: o desenho de cada item no menu. A receita do item vira um
   desenho grande, com contorno na propria cor e sombra macia embaixo. Elementos
   ganham gota, chama, floco, monte, bloco ou nuvem, na cor do proprio material.
   ========================================================================== */
/* passa uma curva lisa pelos pontos; ponto repetido vira quina viva */
function curva(p, n = 6) {
  const r = [], L = p.length / 2, P = i => { i = ((i % L) + L) % L; return [p[i * 2], p[i * 2 + 1]]; };
  for (let i = 0; i < L; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t; for (const q of [0, 1]) r.push(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v)); } } return r;
}
const LISO = { chapado: true }, SOBRE = { chapado: true, sobre: true };
const tonsDe = (m, cor = 0) => { const c = [2, 5, 9, 14].map(k => ((cor ? pinte(COR[m * 16 + k], m, cor) : COR[m * 16 + k]) | 0xff000000) >>> 0), b = mix(c[1], c[2], 128), claro = ((b & 255) * .3 + ((b >> 8) & 255) * .59 + ((b >> 16) & 255) * .11), esc = claro < 60 ? 70 : 0; return [mix(b, 0xff140c10, 150), mix(b, 0xff140c10, 74), mix(b, 0xffffffff, esc * .3), mix(c[3], 0xffffffff, 70 + esc * .3), mix(c[3], 0xffffffff, 170)].map(v => paraHex(v >>> 0)); };

/* ---------- formas dos elementos (numa folha de 44 x 46) ---------- */
function icGota(q, r, det = '') {
  q.poli(curva([22, 0, 22, 0, 27, 10, 34, 20, 35.5, 28, 31, 35.5, 22, 38.5, 13, 35.5, 8.5, 28, 10, 20, 17, 10]), r, 1, LISO);
  q.poli(curva([21, 2, 16, 11, 10, 20, 8, 28, 12, 35, 17, 35, 15, 27, 18, 16, 22, 5]), r, 0, Object.assign({ tom: 1 }, SOBRE)); q.poli(curva([26, 7, 35, 19, 37, 29, 31, 37, 22, 40, 27, 33, 30, 26, 29, 17]), r, 0, Object.assign({ tom: -1 }, SOBRE));
  q.elip(16.4, 23.6, 2.9, 2.2, r, 0, { cor: '#ffffff', sobre: true, chapado: true }); q.ret(18, 24.6, 1.6, 1.2, r, 0, { cor: '#ffffff', sobre: true, chapado: true });
  q.ret(5, 42, 34, 2.4, r, 1, LISO); q.ret(7, 42, 14, 1, r, 0, Object.assign({ tom: 2 }, SOBRE)); q.ret(28, 43, 12, 1.6, r, 0, Object.assign({ tom: -1 }, SOBRE)); for (const [x, y, s] of [[5, 37.4, 1.8], [38, 36, 1.8], [34, 39, 1.4]]) q.ret(x, y, s, s, r, 1, Object.assign({ tom: 1 }, LISO));
  if (det.includes('b')) for (const [x, y, e] of [[24, 29, 2.4], [28.5, 23, 1.7], [22, 18, 1.5], [20.5, 33, 1.4]]) { q.elip(x, y, e, e, r, 0, Object.assign({ tom: 2 }, SOBRE)); q.elip(x + .3, y + .3, e * .5, e * .5, r, 0, SOBRE); } // bolhas
  if (det.includes('g')) for (const [x, y] of [[23, 21], [27, 27], [21, 30], [25, 33], [30, 22], [22, 13]]) q.ret(x, y, 1.8, 1.8, r, 0, { cor: '#ffffff', sobre: true, chapado: true });           // graos
  if (det.includes('f')) { q.poli(curva([25, 17, 25, 17, 28, 23, 30.4, 28, 27, 33, 22, 33, 19.4, 28, 21, 23.5]), ['#a82a14', '#e8501a', '#ff8a24', '#ffc044', '#fffbe0'], 0, SOBRE); q.poli(curva([25, 23, 27.4, 28, 25, 32, 22.6, 28.4]), r, 0, { cor: '#ffe27a', sobre: true, chapado: true }); } // pega fogo
  if (det.includes('!')) { q.ret(23, 16, 3.4, 11, r, 0, { cor: '#5a1220', sobre: true, chapado: true }); q.ret(23, 29.4, 3.4, 3.4, r, 0, { cor: '#5a1220', sobre: true, chapado: true }); } // perigo
  if (det.includes('a')) { q.linha(20, 31, 24, 28.6, '#a05ae0'); q.linha(24, 28.6, 27, 28, '#46cde0'); q.linha(27, 28, 31, 25, '#ffd24a'); }                                             // brilho de oleo
  if (det.includes('s')) for (const [x, y] of [[37, 9], [7, 12]]) icBrilho(q, x, y, 3.4, r[4]);
}
function icBrilho(q, x, y, l, cor) { q.ret(x - .6, y - l, 1.6, l * 2 + .6, [cor], 1, { chapado: true, cor }); q.ret(x - l, y - .6, l * 2 + .6, 1.6, [cor], 1, { chapado: true, cor }); }
function icChama(q, R) {
  q.poli(curva([22, 0, 22, 0, 26, 9, 31, 14.5, 34, 7, 34, 7, 38, 17, 41, 27, 37, 38, 28, 44.6, 16, 44.6, 7, 38, 3, 27, 6, 16, 9, 10, 9, 10, 13, 17, 18, 10]), R, 1, Object.assign({ tom: -1 }, LISO)); q.poli(curva([36, 8, 39, 18, 42, 28, 38, 39, 28, 46, 32, 38, 36, 28, 34, 17]), R, 0, Object.assign({ tom: -2 }, SOBRE));
  q.poli(curva([22, 10, 22, 10, 26, 19, 32, 17, 35, 26, 32, 36, 25, 41, 18, 41, 11, 36, 8, 27, 12, 18, 17, 20]), R, 0, SOBRE); q.poli(curva([22, 21, 22, 21, 26, 27, 30, 33, 26, 39, 18, 39, 14, 33, 18, 27]), R, 0, Object.assign({ tom: 1 }, SOBRE)); q.elip(22, 34.4, 3.4, 4, R, 0, Object.assign({ tom: 2 }, SOBRE));
  q.ret(7, 4.6, 2.4, 2.4, R, 1, LISO); q.ret(37, 1.4, 2.4, 2.4, R, 1, Object.assign({ tom: 1 }, LISO));
}
function icFloco(q) { const r = ['#1f5f94', '#3f9ad0', '#7cc8f0', '#b8e6ff', '#ffffff']; for (let k = 0; k < 6; k++) { const a = k * PI / 3 + PI / 2, c = Math.cos(a), s = Math.sin(a), P = (d, g) => [22 + Math.cos(a + g) * d, 23 + Math.sin(a + g) * d]; q.barra(22, 23, 22 + c * 21, 23 + s * 21, 1.9, 1.3, r, 1); for (const [d, l] of [[9, 8], [15, 6]]) for (const g of [-1, 1]) { const b = P(d, 0); q.barra(b[0], b[1], b[0] + Math.cos(a + g * .95) * l, b[1] + Math.sin(a + g * .95) * l, 1.3, 1, r, 1); } } q.elip(22, 23, 3, 3, r, 1); }
function icMonte(q, m, r, cor = 0) { const B = curva([22, 13, 28, 19, 35, 30, 42, 40, 44, 45, 44, 45, 0, 45, 0, 45, 2, 40, 9, 30, 16, 19]); q.poli(B, r, 1, LISO); const L = LUZ_R[m] > 0; q.muda((s, i, x, y) => { const u = x / s.w, v = y / s.h, t = (u * .9 + v * .45 - .62) * 9 + (ruido(x, y, 5) - .5) * 9, k = lim(Math.round(9 - t), 0, 15); let c = ((cor ? pinte(COR[m * 16 + k], m, cor) : COR[m * 16 + k]) | 0xff000000) >>> 0; if (u + v * .3 > .78) c = mix(c, 0xff140c10, 70); else if (u + v * .2 < .42) c = mix(c, 0xffffffff, 36); s.pc[i] = L ? brilha(c) : c; }); for (const [x, y] of [[20, 5], [25, 8], [17, 9.4], [23, 1]]) q.ret(x, y, 1.9, 1.9, r, 1, Object.assign({ tom: 1 }, LISO)); }
function icBloco(q, m) { // um cubo: frente com a textura do material, tampa clara e lado escuro
  const t = q.t, e = q.esc; for (let Y = 0, i = 0; Y < q.h; Y++) for (let X = 0; X < q.w; X++, i++) {
    const x = (X + .5 - t[4]) / e, y = (Y + .5 - t[5]) / e; let c; const tx = (a, b) => (COR[m * 16 + (tomDe(m, (a * .8 + 40) | 0, (b * .8 + 40) | 0) >> 4)] | 0xff000000) >>> 0, d = 9; if (x >= 3 && x < 33 && y >= 14 && y < 44) { c = tx(x, y); if (y < 15.2 || x < 4.2) c = mix(c, 0xffffffff, 90); else if (y > 42.6 || x > 31.8) c = mix(c, 0xff140c10, 100); }
    else if (y >= 14 - d && y < 14) { const k = 14 - y, a = x - k; if (a >= 3 && a < 33) { c = mix(tx(a, y * 2), 0xffffffff, 78); if (k > d - 1.2) c = mix(c, 0xffffffff, 80); } } if (c === undefined && x >= 33 && x < 33 + d) { const k = x - 33, b = y + k; if (b >= 14 && b < 44) { c = mix(tx(x * 2, b), 0xff140c10, 118); if (k > d - 1.2) c = mix(c, 0xffffffff, 30); } } if (c === undefined) continue; q.pm[i] = 1; q.pc[i] = c; }
}
function icNuvem(q, r) { for (const [x, y, k] of [[11, 29, 9.5], [33, 30, 10], [22, 31, 11], [16, 19, 9], [28, 18, 10], [22, 11, 7]]) q.elip(x, y, k, k * .94, r, 1); for (const [x, y, k] of [[15, 27, 4.6], [28, 20, 5], [27, 33, 4]]) for (let a = -2.6; a < 1.6; a += .1) q.ponto(x + Math.cos(a) * k, y + Math.sin(a) * k, r[1], 0); }
const RCHAMA = { [FOGO]: ['#7a1420', '#ea501c', '#ff9628', '#ffd24c', '#fff6cc'], [FOGOAZUL]: ['#1a1890', '#2054f0', '#2a94ff', '#54d4ff', '#d4fbff'], [PLASMA]: ['#5a1690', '#a836e8', '#e870ff', '#ffb8ff', '#ffffff'] };
const AMARELO = ['#8a4a10', '#d98a1c', '#ffc72e', '#ffe778', '#ffffff'];
const DETALHE = { e_gasolina: 'f', e_oleo: 'a', e_acido: 'bs', e_aguasal: 'g', e_nitro: '!', e_refri: 'b', e_sabao: 'bs', e_nitrogenio: 's', e_mercurio: 's', e_metaliq: 's', e_vinagre: 'b', e_gasosa: 'b', e_perox: 'bs', e_boricada: 's', e_sanitaria: '!', e_acetona: 'f', e_lumia: 's', e_neon: 's', e_slime: 's', e_geloquente: 's' };
function icElemento(q, f) {
  if (f.icElem) return f.icElem(q); const m = f.mat, t = TIPO[m]; if (f.id === 'frio') return icFloco(q); if (f.id === 'calor') { const r = ['#7a1a10', '#d23a18', '#ff7a2a', '#ffb84a', '#fff0c0']; q.elip(22, 23, 11, 11, r, 1); for (let k = 0; k < 8; k++) { const a = k * PI / 4; q.poli([22 + Math.cos(a - .24) * 13.4, 23 + Math.sin(a - .24) * 13.4, 22 + Math.cos(a) * 21.6, 23 + Math.sin(a) * 21.6, 22 + Math.cos(a + .24) * 13.4, 23 + Math.sin(a + .24) * 13.4], r, 1, Object.assign({ tom: k > 0 && k < 5 ? -.6 : .6 }, LISO)); } return; }
  if (m === FAISCA) { q.poli([28, 0, 9, 25, 19.6, 25, 13, 46, 37, 18, 25.4, 18, 34, 0], AMARELO, 1, LISO); q.poli([28, 0, 9, 25, 13, 25, 30, 2], AMARELO, 0, Object.assign({ tom: 2 }, SOBRE)); q.poli([34, 0, 25.4, 18, 28, 18, 36, 1], AMARELO, 0, Object.assign({ tom: -1 }, SOBRE)); q.poli([37, 18, 13, 46, 17, 36, 31, 18], AMARELO, 0, Object.assign({ tom: -1 }, SOBRE)); icBrilho(q, 7, 9, 3.4, '#ffe778'); icBrilho(q, 38, 36, 3, '#ffe778'); return; }
  if (RCHAMA[m]) return icChama(q, RCHAMA[m]); if (t === T_LIQ) return icGota(q, tonsDe(m, f.cor), DETALHE[f.id]); if (t === T_PO) return icMonte(q, m, tonsDe(m, f.cor), f.cor); if (t === T_GAS) return icNuvem(q, tonsDe(m)); return icBloco(q, m);
}

/* ---------- retrato do boneco: o corpo inteiro, com a mesma luz da cena ---------- */
function icBoneco(tipo, n) {
  const q = new Quadro(n, n), P = PARTES.slice().sort((a, b) => a[5] - b[5]), f = PELES[tipo], cx = n / 2, ch = (n + 60) / 2; for (const p of P) { const s = new Quadro(p[1], p[2]); f.des(s, p[0]); const x0 = Math.round(cx + p[3] - p[1] / 2), y0 = Math.round(ch + p[4] - p[2] / 2); for (let v = 0; v < s.h; v++) for (let u = 0; u < s.w; u++) { const X = x0 + u, Y = y0 + v, a = v * s.w + u, b = Y * n + X; if (s.pm[a] && X >= 0 && Y >= 0 && X < n && Y < n) { q.pm[b] = 1; q.pc[b] = s.pc[a] | 0xff000000; } } }
  const M = q.pm.slice(), g = (x, y) => x >= 0 && y >= 0 && x < n && y < n && M[y * n + x]; q.muda((s, i, x, y) => { let k = 0; if (!g(x - 1, y) || !g(x, y - 1)) k = 70; else if (!g(x - 2, y)) k = 36; if (!g(x + 1, y) || !g(x, y + 1)) k = -76; else if (!g(x + 2, y)) k = -40; if (k) s.pc[i] = mix(s.pc[i], k > 0 ? 0xffffffff : 0xff2c2220, Math.abs(k)); });
  const hx = Math.round(cx - 6), hy = Math.round(ch - 59), T = hex(tipo === 'lata' ? '#8fe2ff' : '#161214'), R = (x, y, w) => { for (let k = 0; k < w; k++) q.pc[(hy + y) * n + hx + x + k] = T; }; R(3, 6, 1); R(8, 6, 1); R(2, 4, 2); R(8, 4, 2); R(4, 9, 4); if (tipo !== 'lata') { R(3, 8, 1); R(8, 8, 1); }
  for (const s of [-1, 1]) for (let y = -41; y < -20; y++) { const X = Math.round(cx) + (s < 0 ? -4 : 3), i = Math.round(ch + y) * n + X; if (q.pm[i]) q.pc[i] = mix(q.pc[i], 0xff2c2220, 60); } return q;
}

/* ---------- da receita ao desenho pronto ---------- */
function icReceita(f, n) { // armas e ferramentas: cabo embaixo na esquerda, ponta em cima na direita
  const q = new Quadro(n, n), vira = f.giro === undefined && ['bate', 'corta', 'serra', 'tiro'].includes(f.tipo), g = f.giroIc !== undefined ? f.giroIc : vira ? (f.tipo === 'tiro' ? -.55 : -.76) : f.giro === undefined ? (f.w > f.h * 2.1 ? -.6 : f.h > f.w * 2.3 ? .6 : 0) : f.giro, c = Math.cos(g), s = Math.sin(g), lw = Math.abs(c) * f.w + Math.abs(s) * f.h, lh = Math.abs(s) * f.w + Math.abs(c) * f.h, m = vira ? 5 : 7; let e = Math.min((n - m) / lw, (n - m) / lh); if (!vira) e = Math.min(e, f.grande || 1.9); q.esc = e;
  q.t = vira ? [-c * e, -s * e, -s * e, c * e, n / 2 + (c * f.w / 2 + s * f.h / 2) * e, n / 2 + (s * f.w / 2 - c * f.h / 2) * e] : [c * e, s * e, -s * e, c * e, n / 2 - (c * f.w / 2 - s * f.h / 2) * e, n / 2 - (s * f.w / 2 + c * f.h / 2) * e]; f.des(q, true); return q;
}
function desenhaIcone(f, n) {
  let q; if (f.pele) q = icBoneco(f.pele, n); else if (f.cat === 'elem') { q = new Quadro(n, n); q.esc = Math.min((n - 5) / 44, (n - 5) / 46); q.t = [q.esc, 0, 0, q.esc, n / 2 - 22 * q.esc, n / 2 - 23 * q.esc]; icElemento(q, f); } else q = icReceita(f, n);
  return acabaIcone(q);
}
function acabaIcone(q) { // contorno escuro puxado da cor vizinha e sombra que cai para baixo e para a direita
  const { w, h, pm, pc } = q, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), d = new Uint32Array(im.data.buffer), S = Math.max(2, Math.round(w / 15)), T = (u, v) => u >= 0 && v >= 0 && u < w && v < h && pm[v * w + u];
  for (let v = 0, i = 0; v < h; v++) for (let u = 0; u < w; u++, i++) { if (pm[i]) { d[i] = (pc[i] | 0xff000000) >>> 0; continue; } const viz = T(u - 1, v) ? i - 1 : T(u, v - 1) ? i - w : T(u + 1, v) ? i + 1 : T(u, v + 1) ? i + w : -1; if (viz >= 0) { d[i] = mix((pc[viz] | 0xff000000) >>> 0, 0xff120a0c, viz < i ? 224 : 196); continue; } let s = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (T(u - S + a, v - S + b)) s++; if (s) d[i] = ((s / 9 * 150) << 24) >>> 0; }
  x.putImageData(im, 0, 0); return c;
}

/* ---------- desenhos das categorias (faixa da esquerda do menu) ---------- */
const CAPA = {
  obra: { id: '_obra', w: 44, h: 46, giro: 0, des(q) { const P = ['#3a3f4a', '#565d6b', '#7a8292', '#a4acba', '#dfe4ec']; for (const [x, y] of [[0, 26], [15, 26], [30, 26], [-7, 36], [8, 36], [23, 36], [38, 36]]) q.ret(Math.max(0, x), y, Math.min(13, x < 0 ? 6 : 44 - x), 8, P, 1, { vert: [3.6, 1.2] }); q.poli([4, 20, 19, 6, 27, 9, 29, 16, 22, 21], P, 1, { horiz: [4, 2] }); q.barra(27, 11, 33, 6, 1.2, 1.2, P, 1); q.barra(33, 7, 41, 1, 2.4, 2.8, 'madeira', 1); } },
  galaxia: { id: '_galaxia', w: 44, h: 44, giro: 0, des(q) { const R = ['#1a2f9a', '#2a5ce0', '#3f8cff', '#8cd0ff', '#ffffff'], t = q.t, e = q.esc; q.elip(22, 22, 21, 21, R, 1, LISO); q.muda((s, i, x, y) => { const u = (x + .5 - t[4]) / e - 22, v = (y + .5 - t[5]) / e - 22, r = Math.hypot(u, v), a = Math.atan2(v, u), k = Math.sin(a * 3 - r * .42) - (r - 10) * .045 + (r < 5 ? 1.6 : 0); s.pc[i] = hex(r > 19.6 ? (ruido(x, y, 3) < .5 ? R[3] : R[0]) : k > 1 ? R[4] : k > .4 ? R[3] : k > -.35 ? R[2] : R[1]); }); } },
  planeta: { id: '_planeta', w: 44, h: 44, giro: 0, des(q) { const R = ['#3a1470', '#6a2cc0', '#a050f0', '#d090ff', '#ffe0ff'], A = (de, ate, c, r) => { for (let a = de; a < ate; a += .03) { const g = 2.6 * Math.sin((a - de) / (ate - de) * PI) + .5; q.elip(22 + Math.cos(a) * r, 22 + Math.sin(a) * r, g, g, c, 1, LISO); } }; A(PI * .55, PI * 1.45, ['#ff4a5a', '#ff4a5a', '#ff4a5a', '#ff4a5a', '#ff4a5a'], 18); A(-PI * .45, PI * .45, ['#3f8cff', '#3f8cff', '#3f8cff', '#3f8cff', '#3f8cff'], 18); q.elip(22, 22, 12, 12, R, 1); q.elip(18, 17, 3.4, 2.8, R, 0, Object.assign({ tom: 2 }, SOBRE)); } },
  pocao: { id: '_pocao', w: 44, h: 46, giro: 0, des(q) { const V = ['#5a8090', '#8ab8c4', '#bfe4ea', '#e4fafa', '#ffffff'], G = ['#0f5a34', '#1f9a4c', '#3fdc74', '#9cffb0', '#eafff0']; q.ret(21, 5, 10, 14, V, 1, { horiz: [4, 1.4] }); q.ret(20, 0, 12, 6, 'madeira', 1); q.elip(26, 30, 16, 15.4, V, 1); q.elip(26, 30.6, 13.4, 12.6, G, 1); q.poli([10, 14, 42, 14, 42, 26, 10, 26], V, 0, Object.assign({ tom: 0 }, SOBRE)); q.ret(21, 5, 10, 14, V, 0, { horiz: [4, 1.4], sobre: true }); q.ret(13, 25, 26, 2, G, 0, Object.assign({ tom: 2 }, SOBRE)); q.elip(19, 33, 2, 3.4, G, 0, Object.assign({ tom: 2 }, SOBRE)); q.elip(29, 35, 1.8, 1.8, G, 0, Object.assign({ tom: 1 }, SOBRE)); q.ret(3, 6, 3.4, 11, G, 1, LISO); q.ret(-.8, 9.8, 11, 3.4, G, 1, LISO); } },
};
