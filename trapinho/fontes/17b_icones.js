/* ============================================================================
   17b_icones: os desenhos da tela (botoes, abas, painel do boneco, faixa CAOS e
   miniaturas dos mapas). Tudo e pintado aqui, quadradinho por quadradinho.
   ========================================================================== */
class Pixels { // uma folhinha de pixels bem simples: cores inteiras, sem meio-termo
  constructor(w, h) { this.w = w; this.h = h; this.c = new Uint32Array(w * h); }
  p(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.c[y * this.w + x] = c ? (hex(c) | 0xff000000) >>> 0 : 0; return this; }
  r(x, y, w, h, c, q = 0) { for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const a = Math.min(u, w - 1 - u), b = Math.min(v, h - 1 - v); if (a + b >= q) this.p(x + u, y + v, c); } return this; } // q: quanto o canto e cortado
  e(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1) this.p(x, y, typeof c === 'function' ? c(u, v) : c); } return this; }
  l(ax, ay, bx, by, c, g = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 1.5)); for (let k = 0; k <= n; k++) for (let v = 0; v < g; v++) for (let u = 0; u < g; u++) this.p(lerp(ax, bx, k / n) - (g - 1) / 2 + u, lerp(ay, by, k / n) - (g - 1) / 2 + v, c); return this; }
  b(x, y, linhas, cores) { linhas.forEach((l, v) => { for (let u = 0; u < l.length; u++) if (cores[l[u]]) this.p(x + u, y + v, cores[l[u]]); }); return this; }
  vira() { const o = new Pixels(this.w, this.h); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) o.c[y * this.w + x] = this.c[y * this.w + this.w - 1 - x]; return o; }
  /* vira um <canvas> com contorno escuro e sombra; un: 'u', 'w' ou 'v' (tamanho do quadradinho na tela) */
  tela(un = 'u', k = 1, traco = '#110d18', sombra = .5) {
    const m = traco ? 1 : 0, s = sombra ? 1 : 0, w = this.w + m * 2 + s, h = this.h + m * 2 + s, c = document.createElement('canvas'), M = new Uint8Array(w * h); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), d = new Uint32Array(im.data.buffer);
    for (let v = 0; v < this.h; v++) for (let u = 0; u < this.w; u++) if (this.c[v * this.w + u]) for (let b = 0; b <= m * 2; b++) for (let a = 0; a <= m * 2; a++) M[(v + b) * w + u + a] = 1;
    if (s) for (let v = 0; v < h - 1; v++) for (let u = 0; u < w - 1; u++) if (M[v * w + u]) d[(v + 1) * w + u + 1] = ((sombra * 255) << 24) >>> 0; if (m) { const t = (hex(traco) | 0xff000000) >>> 0; for (let i = 0; i < d.length; i++) if (M[i]) d[i] = t; }
    for (let v = 0; v < this.h; v++) for (let u = 0; u < this.w; u++) { const q = this.c[v * this.w + u]; if (q) d[(v + m) * w + u + m] = q; } x.putImageData(im, 0, 0); return medida(c, w * k, h * k, un);
  }
}
const medida = (c, w, h, un = 'u') => { c.className = 'ic'; c.style.width = `calc(var(--${un})*${w})`; c.style.height = `calc(var(--${un})*${h})`; return c; };
const letras1 = (linhas, cores) => new Pixels(Math.max(...linhas.map(l => l.length)), linhas.length).b(0, 0, linhas, cores);
const OSSO = { w: '#eef1fa', s: '#a9aeca' }, VERM = { w: '#ef5366', s: '#a83f52' };

/* ---------- desenhos dos botoes: cada um e uma funcao que devolve um <canvas> novo ---------- */
const FIG = {
  pausa: () => letras1([...Array(11).fill('wwww..wwww'), 'ssss..ssss'], OSSO).tela(),
  toca: () => letras1(['ww........', 'wwww......', 'wwwwww....', 'wwwwwwww..', 'wwwwwwwwww', 'wwwwwwwwww', 'wwwwwwwwss', 'wwwwwwss..', 'wwwwss....', 'wwss......', 'ss........'], OSSO).tela(),
  menu: () => letras1(['wwwwwwwwwwwww', 'sssssssssssss', '', '', 'wwwwwwwwwwwww', 'sssssssssssss', '', '', 'wwwwwwwwwwwww', 'sssssssssssss'], OSSO).tela(),
  desfaz: () => letras1(['....ww.........', '...www.........', '..wwwwwwwww....', '.wwwwwwwwwwww..', 'swwwwsssssswww.', '.sswww.....wwww', '...sww......www', '....ss......www', '............www', '...........wwws', '.....wwwwwwwws.', '.....wwwwwwws..', '.....sssssss...'], OSSO).tela(),
  _gira: () => letras1(['....wwwwww....', '..wwwwwwwwww..', '.wwwsssssswww.', '.wws......swww', '.www......swww', '.www.......www', '.www.......www', 'wwwwwws....www', 'swwwws.....sss', '.swws.........', '..ss..........'], OSSO),
  giraE: () => FIG._gira().tela(), giraD: () => FIG._gira().vira().tela(),
  menos: () => letras1(['wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'ssssssssssssss'], OSSO).tela(),
  mais: () => letras1([...Array(5).fill('.....wwww.....'), 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'wwwwwwwwwwwwww', 'ssssswwwwsssss', '.....wwww.....', '.....wwww.....', '.....wwww.....', '.....wwww.....', '.....ssss.....'], OSSO).tela(),
  reinicia: () => letras1(['......ww.....', '......wwww...', '...wwwwwwwww.', '..wwwwwwwwss.', '.wwwsswwss...', '.wws..ss.....', 'www..........', 'www.......www', 'www.......www', 'swww.....wwws', '.wwwwwwwwwww.', '.swwwwwwwwws.', '..sswwwwwss..', '....sssss....'], VERM).tela(),
  traco: () => letras1(['wwww'], OSSO).tela('u', 1, '', 1),
  listrinha: c => letras1(['wwwww', '', 'wwwww', '', 'wwwww'], { w: c }).tela('u', 1, '', 0),
  seta: c => letras1(['...ww', '..ww.', '.ww..', 'ww...', 'ww...', '.ww..', '..ww.', '...ww'], { w: c }).tela('w', 1, '', 1),
  lupa: () => letras1(['.www..', 'w...w.', 'w...w.', '.www..', '....w.', '.....w'], { w: '#51577a' }).tela('w', 1, '', 0),
  gente: () => { const q = new Pixels(32, 28), g = '#c3c8d6', G = '#dfe3ee', o = '#8e95ac', w = '#f8f9fd', s = '#a3aec4'; q.r(18, 0, 10, 10, o, 3).r(18, 0, 10, 9, g, 3).r(19, 0, 7, 2, G, 1).r(19, 12, 10, 1, G).r(18, 13, 12, 1, g).r(17, 14, 14, 2, g).r(16, 16, 16, 4, g).r(16, 19, 16, 1, o); q.r(4, 6, 12, 12, s, 3).r(4, 6, 11, 11, w, 3); q.r(5, 20, 10, 1, w).r(3, 21, 14, 1, w).r(1, 22, 18, 2, w).r(0, 24, 20, 3, w).r(0, 27, 20, 1, s).r(19, 23, 1, 4, s); return q.tela('u', .5); },
  luva: () => {
    const q = new Pixels(28, 28), w = '#f8f9fd', s = '#b7bfd2', t = '#8b94ac'; for (const [x, y, h] of [[7, 3, 14], [13, 0, 16], [19, 2, 14], [24, 6, 12]]) { q.r(x, y, 4, h, w, 1).r(x + 3, y + 1, 1, h - 3, s); } q.r(7, 12, 21, 10, w).r(27, 13, 1, 9, s).r(6, 14, 2, 7, w);
    q.r(0, 12, 5, 4, w, 1).r(1, 14, 6, 4, w).r(3, 17, 5, 3, w).r(5, 19, 4, 2, w).r(0, 15, 2, 1, s).r(2, 18, 2, 1, s).r(4, 20, 2, 1, s); for (const x of [11, 17, 23]) q.r(x, 14, 2, 4, s).p(x, 14, t); q.r(6, 21, 22, 1, s).r(6, 22, 22, 6, '#e4e8f2', 1).r(7, 27, 20, 1, s); for (let x = 7; x < 27; x += 4) q.r(x, 24, 2, 2, t); return q.tela('u', .5);
  },
  borracha: () => { const q = new Pixels(30, 16); q.r(0, 0, 12, 16, '#e4688a', 2).r(1, 0, 10, 3, '#ffb0c2', 1).r(1, 13, 10, 3, '#a83f62', 1).r(0, 11, 12, 2, '#c9507a'); q.r(12, 0, 18, 16, '#3a77e2', 1).r(12, 0, 17, 3, '#8fd6ff').r(12, 13, 18, 3, '#1c3f9c').r(12, 13, 17, 1, '#2a59c0').r(12, 0, 1, 16, '#1c3f9c').r(15, 4, 12, 8, '#f8f9fd', 1).r(18, 7, 2, 2, '#1c3f9c').r(21, 7, 4, 2, '#1c3f9c'); return q.tela('u', .5); },
  bau: () => { const q = new Pixels(25, 21), V = '#c9333d', C = '#ee6a70', E = '#8c2230', O = '#f0b93a', L = '#ffe07a', B = '#a56f1c'; q.r(0, 0, 25, 21, V, 3).r(2, 1, 21, 2, C, 1).r(0, 10, 25, 1, E).r(22, 4, 3, 13, E).r(1, 3, 2, 5, C); for (const x of [4, 18]) q.r(x, 0, 3, 21, O).r(x, 0, 1, 21, L).r(x + 2, 11, 1, 8, B); q.r(0, 7, 25, 3, O).r(0, 7, 25, 1, L).r(0, 9, 25, 1, B).r(0, 16, 25, 4, O, 0).r(0, 16, 25, 1, L).r(1, 19, 23, 1, B); q.r(8, 4, 9, 10, O, 3).r(9, 4, 6, 2, L, 1).r(9, 12, 7, 2, B, 1).r(11, 7, 3, 4, '#1a1420', 1).r(11, 9, 3, 3, '#1a1420'); return q.tela('u', .5); },
  brilho: () => { const q = new Pixels(18, 18); q.r(7, 0, 4, 18, '#c9cfe0', 1).r(0, 7, 18, 4, '#c9cfe0', 1).r(5, 5, 8, 8, '#c9cfe0', 2).r(7, 1, 3, 15, '#ffffff', 1).r(1, 7, 15, 3, '#ffffff', 1).r(6, 6, 5, 5, '#ffffff'); return q.tela('u', .5); },
  roda: () => { const q = new Pixels(22, 22); for (let y = 0; y < 22; y++) for (let x = 0; x < 22; x++) { const u = x - 10.5, v = y - 10.5, r = Math.hypot(u, v), a = Math.atan2(v, u), dente = Math.cos(a * 8) > .15; if (r < 5 || r > (dente ? 11 : 8.4)) continue; const l = lim((-u - v) / 20 + .5 + (r > 8 ? .06 : 0) - (r < 6 ? .25 : 0), 0, 1); q.p(x, y, ['#7d8396', '#969cae', '#b0b5c4', '#cdd1dc', '#e6e8ef', '#fbfcfe'][Math.min(5, l * 6 | 0)]); } return q.tela('u', .5); },
  /* pilula do canto */
  duvida: () => { const q = new Pixels(20, 20), w = '#ffffff'; for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const r = Math.hypot(x - 9.5, y - 9.5); if (r < 10 && r > 7.6) q.p(x, y, w); } return q.b(6, 4, ['.wwwwww.', 'ww....ww', 'ww....ww', '.....ww.', '...www..', '...ww...', '........', '...ww...', '...ww...'], { w }).tela('u', .5, '', 0); },
  livro: () => { const q = new Pixels(22, 20), w = '#ffffff'; q.r(0, 1, 22, 15, w, 2).r(2, 3, 8, 11, '', 0).r(12, 3, 8, 11, '', 0).r(8, 16, 6, 3, w).r(10, 18, 2, 2, w); for (const [x, y, l] of [[4, 5, 5], [4, 8, 5], [13, 5, 5], [13, 8, 5], [13, 11, 3]]) q.r(x, y, l, 1, w); return q.tela('u', .5, '', 0); },
  som: mudo => { const q = new Pixels(22, 20), w = '#ffffff'; q.r(0, 6, 5, 8, w).r(5, 5, 1, 10, w).r(6, 4, 1, 12, w).r(7, 3, 1, 14, w).r(8, 2, 2, 16, w); for (const [r, a] of [[4.6, .8], [8.6, .85]]) for (let k = -a; k <= a; k += .04) for (let g = 0; g < 1.8; g += .45) q.p(11 + Math.cos(k) * (r + g), 10 + Math.sin(k) * (r + g), w); if (mudo) q.l(1, 18, 20, 1, '#ff4a55', 2); return q.tela('u', .5, '', 0); },
  estrela: c => letras1(['...w...', '...w...', 'wwwwwww', '.wwwww.', '..www..', '.ww.ww.', '.w...w.'], { w: c || '#ffffff' }).tela('w', 1, '', 0),
};

/* ---------- letras da propria fonte do jogo, lidas em quadradinhos ---------- */
const _lidas = new Map();
function leLetras(texto, fonte = 'LabN') {
  const ch = fonte + texto; let S = _lidas.get(ch); if (S) return S; const c = document.createElement('canvas'); c.width = 260; c.height = 14; const x = c.getContext('2d', { willReadFrequently: true }); x.font = '8px ' + fonte; x.textBaseline = 'alphabetic'; x.fillStyle = '#000'; const w = Math.max(1, Math.ceil(x.measureText(texto).width) - 1); x.fillText(texto, 0, 11);
  const d = x.getImageData(0, 0, w, 14).data; S = { w, h: 14, p: new Uint8Array(w * 14) }; for (let i = 0; i < S.p.length; i++) S.p[i] = d[i * 4 + 3] > 120 ? 1 : 0; if (document.fonts && document.fonts.check('8px ' + fonte)) _lidas.set(ch, S); return S;
}
/* escreve letras grandes numa tela 2d: s = lado de cada quadradinho; cor(u, v) diz a cor */
function letrona(x, S, X, Y, s, cor, borda = 0, corB = '#110d1e') {
  if (borda) { x.fillStyle = corB; for (let v = 0; v < S.h; v++) for (let u = 0; u < S.w; u++) if (S.p[v * S.w + u]) x.fillRect(X + u * s - borda, Y + v * s - borda, s + borda * 2, s + borda * 2); }
  for (let v = 0; v < S.h; v++) for (let u = 0; u < S.w; u++) if (S.p[v * S.w + u]) { x.fillStyle = cor(u, v); x.fillRect(X + u * s, Y + v * s, s, s); }
}

/* ---------- a faixa colorida do CAOS: listras de arco-iris que andam devagar ---------- */
const ARCO = [['#a56eff', '#7038c4', '#472478'], ['#ff64c3', '#b82d8c', '#7a1f60'], ['#ff5a6e', '#bc2a55', '#7a1c44'], ['#ff963c', '#d0542f', '#843432'], ['#ffd248', '#d98c2a', '#8a5a24'], ['#6ee06e', '#22987a', '#1a5e50'], ['#46cdf0', '#2a7ccc', '#1f5088'], ['#5f7dff', '#4a40c8', '#322c84']];
const ARCOCLARO = ['#e2c4ff', '#ffbce6', '#ffb0a8', '#ffd690', '#fff2a8', '#d4ff9c', '#acffff', '#aac0ff'];
const listra = (x, y, t) => { const p = (x - y * .53 + t) / 5.4, k = ((Math.floor(p) % 8) + 8) % 8; return [k, p - Math.floor(p) > .82]; };
function pintaCaos(cv, t) {
  const w = 92, h = 26; if (cv.width !== w) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'), P = (a, b, l, c) => { x.fillStyle = c; x.fillRect(a, b, l, 1); }; x.clearRect(0, 0, w, h);
  x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(2, 3, 89, 23); x.fillRect(1, 2, 91, 22); x.fillStyle = '#110d1e'; x.fillRect(1, 0, 88, 23); x.fillRect(0, 1, 90, 21);
  for (let y = 1; y < 22; y++) for (let a = (y === 1 || y === 21 ? 2 : 1); a < (y === 1 || y === 21 ? 88 : 89); a++) { const [k, e] = listra(a, Math.min(y, 19), t); P(a, y, 1, y === 1 ? ARCOCLARO[k] : y > 19 ? ARCO[k][2] : y > 18 || e ? ARCO[k][1] : ARCO[k][0]); }
  // caixa-surpresa
  const q = new Pixels(14, 17); q.b(2, 0, ['.ww....ww.', 'w..w..w..w', 'w...ww...w', '.wwwwwwww.', '....ww....'], { w: '#f4f6ff' }).r(0, 5, 14, 12, '#ef4a9b').r(0, 5, 14, 1, '#ff9ed2').r(0, 5, 1, 12, '#ff9ed2').r(13, 5, 1, 12, '#a8246b').r(0, 16, 14, 1, '#a8246b').b(4, 7, ['..ww..', '..ww..', 'wwwwww', '.wwww.', '.wwww.', 'ww..ww', 'w....w'], { w: '#ffffff' });
  x.drawImage(q.tela('u', 1, '#110d1e', .35), 7, 1); const S = leLetras('CAOS'); x.fillStyle = '#110d1e'; x.fillRect(28, 3, S.w * 2 + 4, 18); letrona(x, S, 30, -3, 2, (u, v) => v > 8 ? '#ccd0ea' : v < 6 ? '#ffffff' : '#fafbff', 2);
}
/* a pilulinha azul do relogio */
function pintaRelogio(cv, texto, pronto) {
  const S = leLetras(texto), w = Math.max(28, S.w + 8), h = 12; if (cv._x === texto + pronto) return; cv._x = texto + pronto; cv.width = w; cv.height = h; medida(cv, w, h); const q = new Pixels(w, h), c = pronto ? '#ffd248' : '#46cdf0'; q.r(0, 0, w, h, '#110d1e', 3).r(1, 1, w - 2, h - 2, c, 3).r(3, 2, w - 6, h - 4, '#110d1e', 1); const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(q.tela('u', 1, '', 0), 0, 0); letrona(x, S, (w - S.w) >> 1, -2, 1, (u, v) => v > 8 ? '#ccd0ea' : '#ffffff'); cv.className = 'ic';
}

/* ---------- painel: corpo inteiro, uma peca para cada parte ---------- */
const PECAS = [['cabeca', 6, 0, 10, 10, 1, 1, 1, 1], ['peito', 5, 11, 12, 12, 1, 1, 0, 0], ['quadril', 6, 25, 10, 9, 0, 0, 1, 1], ['bracoE', 0, 11, 4, 12, 1, 0, 0, 0], ['bracoD', 18, 11, 4, 12, 0, 1, 0, 0], ['maoE', 0, 24, 4, 11, 0, 0, 1, 0], ['maoD', 18, 24, 4, 11, 0, 0, 0, 1], ['coxaE', 5, 35, 5, 11, 0, 0, 0, 0], ['coxaD', 12, 35, 5, 11, 0, 0, 0, 0], ['canelaE', 5, 47, 5, 13, 0, 0, 0, 0], ['canelaD', 12, 47, 5, 13, 0, 0, 0, 0]];
const CARINHA = { feliz: [[8, 3], [13, 3], [8, 5], [13, 5], [9, 6], [10, 6], [11, 6], [12, 6]], serio: [[8, 3], [13, 3], [9, 6], [10, 6], [11, 6], [12, 6]], dor: [[8, 3], [13, 3], [9, 5], [10, 5], [11, 5], [12, 5], [8, 6], [13, 6]], sono: [[7, 3], [8, 3], [13, 3], [14, 3], [10, 6], [11, 6]], fim: [[7, 2], [9, 2], [8, 3], [7, 4], [9, 4], [12, 2], [14, 2], [13, 3], [12, 4], [14, 4], [9, 7], [10, 7], [11, 7], [12, 7]] };
function pintaCorpo(cv, b) { // a cor conta o estado: branco inteiro, laranja e vermelho machucado, azul gelado, so a borda quando faltou
  let ch = ''; const L = PECAS.map(P => { const q = b && b.p[P[0]], tem = q && !q.morto && b.tem(P[0]); let c = '#2b3040'; if (tem) { const k = lim(q.area / (q.area0 || q.area), 0, 1); c = paraHex(mix(hex('#e0443e'), hex('#d5d8e3'), lim((k - .45) / .42, 0, 1) * 256)); if (q.osso) c = '#ff9a3c'; if (q.gelo > .45) c = '#8fd4ff'; if (b.queima > 0 && b.agora % 30 < 15) c = '#ff8a3c'; } ch += c; return c; });
  const cara = !b || !b.tem('cabeca') ? null : b.morto ? 'fim' : b.cons <= .3 ? 'sono' : b.dor > .45 || b.vida < 40 ? 'dor' : b.dor > .12 ? 'serio' : 'feliz'; ch += cara; if (cv._x === ch) return; cv._x = ch; const q = new Pixels(22, 60);
  PECAS.forEach((P, k) => { const [n, x, y, w, h, a, c, d, e] = P; q.r(x, y, w, h, L[k]); if (a) q.p(x, y, 0); if (c) q.p(x + w - 1, y, 0); if (d) q.p(x, y + h - 1, 0); if (e) q.p(x + w - 1, y + h - 1, 0); if (n === 'canelaE') q.p(x - 1, y + h - 1, L[k]); if (n === 'canelaD') q.p(x + w, y + h - 1, L[k]); }); if (cara) for (const [x, y] of CARINHA[cara]) q.p(x, y, '#3b3e52');
  cv.width = 22; cv.height = 60; cv.getContext('2d').drawImage(q.tela('u', .5, '', 0), 0, 0); medida(cv, 11, 30);
}
/* o monitor do coracao: um ponto que varre a tela e deixa um rastro que apaga */
const ondaCor = f => { f = ((f % 1) + 1) % 1; const g = (c, l, a) => a * Math.exp(-(f - c) * (f - c) / (l * l)); return g(.12, .035, .16) - g(.215, .012, .16) + g(.24, .011, 1) - g(.268, .013, .42) + g(.46, .055, .24); };
function pintaCoracao(cv, b, M) {
  const k = Math.max(1, Math.round((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--v')) || 1.33) * (window.devicePixelRatio || 1))), w = 42 * k, h = 13 * k; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; M.y = new Float32Array(w).fill(0); M.x = 0; }
  const x = cv.getContext('2d'), vivo = b && !b.morto, n = Math.max(1, Math.round(w / 150)); for (let q = 0; q < n; q++) { M.x = (M.x + 1) % w; M.f = (M.f || 0) + (vivo ? b.bat : 0) / 60 / 60 * 1.02 / n; const j = vivo ? ondaCor(M.f) : 0; M.y[M.x] = M.y[M.x] = j; }
  x.fillStyle = '#030507'; x.fillRect(0, 0, w, h); x.fillStyle = '#0a1513'; for (let u = k * 4.6; u < w; u += k * 4.6) x.fillRect(u | 0, 0, Math.max(1, k / 4), h); for (let v = k * 3.2; v < h; v += k * 6.4) x.fillRect(0, v | 0, w, Math.max(1, k / 4));
  const Y = i => h * .71 - M.y[i] * h * .56, falha = k * 3.4, cor = vivo ? [127, 232, 144] : [232, 90, 90]; x.lineJoin = 'round'; x.lineCap = 'round';
  for (const [lg, al] of [[k * 1.5, .2], [k * .72, 1]]) { x.lineWidth = lg; for (let i = 1; i < w; i++) { const id = (M.x - i + w) % w; if (id > w - falha || i === M.x + 1) continue; const c = (1 - id / w * .82); x.strokeStyle = `rgba(${cor[0]},${cor[1]},${cor[2]},${(al * c).toFixed(3)})`; x.beginPath(); x.moveTo(i - 1, Y(i - 1)); x.lineTo(i, Y(i)); x.stroke(); } }
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(M.x, Y(M.x), k * .95, 0, 7); x.fill();
}

/* ---------- miniatura de um mapa do laboratorio: sala azul, tres lampadas, chao cinza e o boneco ---------- */
function miniSala(op = {}) {
  const w = 76, h = 40, q = new Pixels(w, h), chao = op.chao || 34; q.r(0, 0, w, h, '#28292e').r(2, 2, w - 4, chao - 2, '#1e2c4a'); const L = op.lamp || [13, 38, 62];
  for (let y = 3; y < chao; y++) for (let x = 2; x < w - 2; x++) { let f = 0; L.forEach(l => { const a = 3 + (y - 3) * .19, d = Math.abs(x + .5 - l); if (d < a) f = Math.max(f, (1 - d / a * .55) * (1 - (y - 3) / chao * .72)); }); if (f > 0) q.p(x, y, paraHex(mix(hex('#1e2c4a'), hex('#34497d'), Math.round(f * 5) / 5 * 256))); }
  L.forEach((l, k) => q.r(l - 2, 2, 5, 1, k === 1 ? '#ffc98a' : '#eef1fa')); q.r(0, chao, w, h - chao, op.piso || '#929196').r(0, chao, w, 1, op.borda || '#b4b3b9'); if (op.des) op.des(q, chao);
  if (op.boneco !== null) { const [bx, by] = op.boneco || [38, chao]; q.r(bx - 1, by - 13, 3, 3, '#eef0f5').r(bx - 2, by - 9, 5, 2, '#eef0f5').r(bx - 1, by - 7, 3, 3, '#eef0f5').r(bx - 1, by - 4, 1, 4, '#eef0f5').r(bx + 1, by - 4, 1, 4, '#eef0f5'); } if (op.frente) op.frente(q, chao); return q.tela('w', 1, '', 0);
}
