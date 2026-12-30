/* ============================================================================
   14a_laboratorio: a sala de teste e as salas irmas. Parede de placas azuis com
   faixa verde, lampadas com facho de luz, concreto no chao, no teto e nos lados.
   A sala inteira cabe na tela: 384 x 216 pixels. Tudo pintado aqui, na cor
   final (por isso a luz ambiente destes mapas e 1: so fogo e raio clareiam).
   ========================================================================== */
const LABW = 384, LABH = 216, LABF = 22;             // largura, altura e grossura do chao
const pinta1 = (q, x, y, c) => { if (x >= 0 && y >= 0 && x < q.w && y < q.h) { const i = y * q.w + x; q.pm[i] = 1; q.pc[i] = c; } };
const caixaP = (q, x, y, w, h, cor) => { const c = typeof cor === 'string' ? hex(cor) : cor; for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) pinta1(q, x + u, y + v, c); };
const vezes = (c, f) => { const r = (c & 255) * f, g = ((c >> 8) & 255) * f, b = ((c >> 16) & 255) * f; return (0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)) >>> 0; };
const ESCADA = [[8, 1], [32, .57], [60, .36], [90, .3], [120, .24], [148, .15], [216, .1]]; // forca do facho por altura
const forcaFacho = y => { for (let k = 1; k < ESCADA.length; k++) if (y <= ESCADA[k][0]) { const a = ESCADA[k - 1], b = ESCADA[k]; return lerp(a[1], b[1], lim((y - a[0]) / (b[0] - a[0]), 0, 1)); } return .1; };

/* parede de placas. op: cor, faixa (cor ou false), yf (altura da faixa), lamp (lista de x), vao (distancia das frestas), y0/y1 */
function paredeLab(q, op = {}) {
  const base = hex(op.cor || '#151f35'), L = op.lamp || [66, 192, 318], teto = op.teto === undefined ? 8 : op.teto, yf = op.yf || 148, y0 = op.y0 || 0, y1 = op.y1 || H, vao = op.vao || 46.5, fresta = hex(op.fresta || '#070a11'), faixa = op.faixa === false ? 0 : hex(op.faixa || '#1f3c40');
  for (let y = y0; y < y1; y++) { const fy = forcaFacho(y - teto + 8), larg = 12 + (y - teto) * .19, mole = 2.2 + (y - teto) * .05; for (let x = 0; x < W; x++) {
    let l = 1; for (const lx of L) { const d = Math.abs(x + .5 - lx); l += suave(1 - lim((d - larg + mole) / (mole * 2), 0, 1)) * fy * (1.08 - .4 * d / larg); } const lado = Math.min(x, W - 1 - x); if (lado < 44) l *= 1 - .2 * (1 - lado / 44);
    if (y > yf + 4) l *= lerp(.82, .7, (y - yf) / 46); else if (y > yf + 1) l *= .9; l *= 1 + (nuvem(x / 15, y / 11, 3) - .5) * .13; const n = Math.floor(l * 22 + BAYER[(y & 3) << 2 | (x & 3)]) / 22;
    const k = ((x - 6) % vao + vao) % vao; let c; if (k < 2) c = vezes(fresta, .9 + (n - 1) * .3); else if (faixa && y >= yf && y < yf + 2) c = vezes(faixa, (.93 + ((x + y) & 1) * .06) * (1 + (n - 1) * .55)); else c = vezes(base, k < 3 ? n * 1.2 : n); pinta1(q, x, y, c);
  } }
}
/* concreto em tudo que e PAREDE: chao claro em cima e escuro embaixo, lados e teto escuros com a quina clara */
const CAMADA = [179, 163, 144, 142, 141, 139, 137, 134, 132, 129, 127, 125, 123, 120, 117, 115, 113, 111, 109, 109, 110, 111];
function concretoLab(q, op = {}) {
  const cheio = (x, y) => x < 0 || y < 0 || x >= W || y >= H || mat[y * W + x] === PAREDE, tinta = op.tinta || [.97, 1, 1.045]; // o cinza puxa de leve para o azul
  for (let x = 0; x < W; x++) { let d = 99; for (let y = 0; y < H; y++) {
    if (mat[y * W + x] !== PAREDE) { d = -1; continue; } d++; const t = Math.abs(x - W / 2 - 4) / (W / 2), t2 = t * t, r = (nuvem(x / 2.6, y / 2.2, 7) - .5) * 9 + (ruido(x, y, 9) - .5) * 6; let v;
    if (d < 60 && d >= 0) v = CAMADA[Math.min(21, d)] * (1 - t2 * (.22 + .22 * Math.min(1, d / 21))) + r * .9; else { v = 47 - 7 * t2 + r * .8 + y * .06; if (!cheio(x, y + 1)) v = 74; else if (!cheio(x - 1, y) || !cheio(x + 1, y)) v = 78; }
    if (d < 60 && d > 2 && (!cheio(x - 1, y) || !cheio(x + 1, y))) v += 16; pinta1(q, x, y, rgb(v * tinta[0], v * tinta[1], v * tinta[2]));
  } }
}
/* ---------- objetos de parede ---------- */
function lampadaLab(q, x, y = 8, corda, w = 27) { const a = x - (w >> 1); caixaP(q, a - 1, y, w + 2, 1, '#34373b'); caixaP(q, a, y + 1, w, 2, 0x00faf6f2); caixaP(q, a, y + 2, 1, 1, 0x00c8c2bc); caixaP(q, a + w - 1, y + 2, 1, 1, 0x00c8c2bc); if (corda) for (let k = 0; k < 3; k++) caixaP(q, x + 6, y + 4 + k * 3, 1, 2, '#7d8494'); }
function relogioLab(q, x, y) { q.bits(x - 4, y - 4, ['..ccccc..', '.ccckccc.', 'ccccccccc', 'ccccccccc', 'ccccccccc', 'ccccccccc', 'ccccccccc', '.ccccccc.', '..ccccc..'].map(l => l.replace('k', 'c')), { c: '#d9dadc' }, 1); caixaP(q, x, y - 3, 1, 4, '#26282e'); caixaP(q, x, y, 3, 1, '#26282e'); }
function reguaLab(q, x, y0, y1) { const c = hex('#a9adb5'); for (let y = y0; y < y1; y++) pinta1(q, x, y, c); for (let y = y0 + 4, k = 0; y < y1 - 2; y += 5, k++) caixaP(q, x + 1, y, k & 1 ? 2 : 4, 1, c); }
function portaLab(q, x, y, w = 29, h = 62) { // x, y: canto de cima da esquerda
  const L = (a, b, k) => mix(hex(a), hex(b), lim(k, 0, 1) * 256 | 0); for (let v = 0; v < h; v++) { const k = v / h; for (let u = 0; u < w; u++) {
    let c; if (u === 0 || v === 0 && u < w - 1) c = L('#8c9098', '#74777e', k); else if (u === w - 1) c = L('#3f434b', '#30333a', k); else if (u === 1 || v === 1) c = L('#6a6e76', '#575b62', k); else if (u === w - 2) c = L('#585c63', '#44474d', k); else if (u === 2 || v === 2 || u === w - 3) c = L('#2d2f35', '#222428', k); else if (u === w - 4) c = L('#4f525a', '#3f4248', k); else c = L('#60646b', '#4a4d53', k); pinta1(q, x + u, y + v, c);
  } }
  for (const v of [8, 31, 47]) { caixaP(q, x + 2, y + v, 1, 2, '#7c8088'); caixaP(q, x + 2, y + v + 2, 1, 1, '#51555d'); } const a = x + 8, b = y + 9; caixaP(q, a, b, 13, 15, '#262a32'); caixaP(q, a + 1, b + 14, 12, 1, '#82868d'); caixaP(q, a + 12, b + 1, 1, 14, '#82868d');
  for (let v = 0; v < 13; v++) for (let u = 0; u < 11; u++) { const s = u + v, r = s >= 8 && s < 11 || s === 13; pinta1(q, a + 1 + u, b + 1 + v, r ? hex('#bccbd4') : hex((s & 1) ? '#8ea3b0' : '#8397a6')); }
  caixaP(q, x + 16, y + 32, 5, 1, '#b6babf'); caixaP(q, x + 16, y + 33, 5, 1, '#474a51'); caixaP(q, x + 21, y + 31, 2, 2, '#999da2'); caixaP(q, x + 21, y + 33, 2, 1, '#45484f'); caixaP(q, x + 3, y + h - 2, w - 6, 2, '#6d7178');
}
function placaSaida(q, x, y) { caixaP(q, x, y, 23, 9, '#0d1f16'); caixaP(q, x + 1, y + 1, 21, 7, '#1f7a42'); caixaP(q, x + 1, y + 1, 21, 1, '#35a35f'); escreveP(q, x + 3, y + 2, 'saida', 0x60d8ffe0); }
function escreveP(q, x, y, s, c, k = 1) { for (const ch of s) { const l = LETRA[ch] || LETRA[' ']; for (let v = 0; v < 5; v++) for (let u = 0; u < 3; u++) if ((+l[v] || 0) & (4 >> u)) caixaP(q, x + u * k, y + v * k, k, k, c); x += (ch === 'i' ? 4 : 4) * k; } }
/* listras de perigo: amarelo e preto na diagonal */
function listras(q, x, y, w, h, passo = 6, a = '#e8b52c', b = '#1d1c22') { const A = hex(a), B = hex(b); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { let c = ((x + u + y + v) % (passo * 2)) < passo ? A : B; if (v === 0) c = mix(c, 0xffffffff, 40); if (v === h - 1) c = mix(c, 0xff000000, 90); pinta1(q, x + u, y + v, c); } }
function chapaLab(q, x, y, w, h, cor = '#5b6069', parafusos = true) { const c = hex(cor); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { let f = 1.04 - .16 * v / h + (ruido(x + u, y + v, 5) - .5) * .05; if (v === 0 || u === 0) f = 1.34; else if (v === h - 1 || u === w - 1) f = .62; pinta1(q, x + u, y + v, vezes(c, f)); } if (parafusos && w > 9 && h > 9) for (const [a, b] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) { caixaP(q, x + a, y + b, 2, 2, vezes(c, .6)); pinta1(q, x + a, y + b, vezes(c, 1.5)); } }
function canoLab(q, x0, y0, x1, y1, r = 3, cor = '#6b727e') { const c = hex(cor), v = x0 === x1; for (let k = 0; k <= (v ? y1 - y0 : x1 - x0); k++) for (let u = -r; u <= r; u++) { const f = u < -r + 1 ? .55 : u < 0 ? 1.35 - Math.abs(u + r / 2) * .1 : 1.05 - u / r * .5; pinta1(q, v ? x0 + u : x0 + k, v ? y0 + k : y0 + u, vezes(c, f)); } }
function sala(op = {}) { bloco(0, 0, W - 1, H - 1, PAREDE); bloco(6, op.teto === undefined ? 8 : op.teto, W - 7, H - 1 - (op.chao || LABF), VAZIO); } // a caixa de concreto
const LABB = { w: LABW, h: LABH, pintado: true, ambiente: [1, 1, 1], nasce: [192], chaoLab: true, parede: [['#5d6067', '#6b6e75', '#797c83', '#868990'], 'pedra'] };
const mapaLab = (id, f) => mapa(id, Object.assign({}, LABB, f));

/* ---------- 1. laboratorio ---------- */
mapaLab('lab', {
  num: 3, mini: {}, nome: 'Laboratório', dica: 'A sala de teste. Toque numa lâmpada para apagar.', musica: 'lab',
  luz: [1, 1, 1], X: [66, 192, 318],
  fundo(q) { const L = this.X.filter((x, k) => this.luz[k]); paredeLab(q, { lamp: L }); this.X.forEach((x, k) => { lampadaLab(q, x, 8, k === 1); if (!this.luz[k]) caixaP(q, x - 13, 9, 27, 2, '#4a4e58'); }); relogioLab(q, 122, 34); reguaLab(q, 162, 130, 194); placaSaida(q, 343, 121); portaLab(q, 340, 132); concretoLab(q); },
  monta() { sala(); this.luz = [1, 1, 1]; const M = this; maquina({ bot: [[192, 14]], toca(x, y) { // toque numa lampada: apaga ou acende
    if (y > 24) return false; const k = M.X.findIndex(a => Math.abs(a - x) < 18); if (k < 0) return false; M.luz[k] ^= 1; som('tecla', x, .8); const q = new Quadro(W, H), n = M.luz[0] + M.luz[1] + M.luz[2]; M.fundo(q); fundo.set(q.pc); for (let c = 0; c < 3; c++) video.ambiente[c] = [.4, .62, .82, 1][n]; return true; } }); },
});
