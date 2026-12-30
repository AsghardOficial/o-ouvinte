/* ============================================================================
   07_arte: o atelie. Todo sprite e desenhado por formas (barras, poligonos,
   bolas) com 5 tons do escuro ao claro. A mesma receita gera o sprite do jogo
   e o icone da gaveta, sempre em pixel limpo.
   ========================================================================== */
const TONS = {
  boneco: ['#8c8d91', '#b9bac0', '#d7d9df', '#e9ebf0', '#f9fbff'], tabua: ['#6b4526', '#93643a', '#bd8a55', '#d6a874', '#f0cf9e'], chapa: ['#414a56', '#67727f', '#8f9cab', '#b4c0cc', '#e4edf4'], feno: ['#8a6820', '#b98f38', '#dfbd62', '#f0d587', '#fbedb8'], saco: ['#7a5a36', '#a07c50', '#c8a474', '#dcbd92', '#f0dab8'],
  pano: ['#a3764c', '#cda577', '#e9cea2', '#f7e8c9', '#fffaf0'], tomate: ['#6e1f24', '#9f302d', '#d14d3a', '#ea745c', '#f9ab90'], mostarda: ['#7a4a14', '#ad7320', '#dda036', '#f0c35c', '#fbe29a'], verdagua: ['#124843', '#1f6a60', '#2f9482', '#58b8a2', '#9cdcc8'],
  jeans: ['#22345c', '#314d80', '#466ea8', '#6f98cc', '#a9c8ea'], lilas: ['#40285e', '#5f4088', '#8562b0', '#ab8bd0', '#d5bfec'], madeira: ['#4a2818', '#6e3f24', '#98603a', '#bf8652', '#e2b57c'], nogueira: ['#2c1810', '#452818', '#653c25', '#875637', '#ab7850'],
  aco: ['#39434f', '#5f6e7c', '#8fa0ad', '#bfccd5', '#f4f9fb'], ferro: ['#1c2028', '#2e343f', '#474f5c', '#687280', '#98a3ae'], latao: ['#6b4410', '#9c6a1a', '#cf9a30', '#efc659', '#fdeba6'], cobre: ['#5e2614', '#8c3f20', '#bd6236', '#df8d5a', '#f8c296'],
  preto: ['#0e0b10', '#1d1820', '#2f2833', '#463d4b', '#6a5f70'], branco: ['#8e8a98', '#bab6c0', '#dedbe2', '#f3f1f5', '#ffffff'], rosa: ['#8a3158', '#b84a78', '#e0719c', '#f39dbd', '#fccfe0'], verde: ['#1f4a20', '#2f6e2e', '#4c9a40', '#7cc25f', '#b9e494'],
  laranja: ['#7c3210', '#b04e16', '#e27624', '#f59f48', '#fdcf8c'], azul: ['#123a66', '#1d5a98', '#2f84cc', '#62b0ea', '#b0dcfa'], vidro: ['#5a9aa0', '#86c2c2', '#b2e0dc', '#d6f4ee', '#ffffff'], gelo: ['#5f9cc4', '#8cc4e2', '#b8e2f4', '#dcf4fd', '#ffffff'],
  papelao: ['#6a4a2c', '#8e673f', '#b48a59', '#d0aa7a', '#e8cca2'], palha: ['#7e5c1c', '#a9822e', '#d3ab4a', '#ebcb74', '#f9e7ae'], pedra: ['#3a363f', '#57525c', '#77717b', '#99939b', '#c0bac0'], roxo: ['#2c1450', '#4c2484', '#7a40c0', '#a874e6', '#dab8fb'], creme: ['#a8946c', '#cdbb92', '#eadcb8', '#f8efd6', '#fffdf4'],
  brasa: ['#8a1a10', '#d23a12', '#ff7a1e', '#ffb84a', '#fff0c0'], neon: ['#1f7fd0', '#48b4ff', '#8fe2ff', '#d6f8ff', '#ffffff'], magia: ['#8a2cc8', '#c25af0', '#f09aff', '#ffd6ff', '#ffffff'],
};
const _tonsC = new Map(); const tons = n => { let t = _tonsC.get(n); if (!t) { t = (Array.isArray(n) ? n : TONS[n]).map(hex); _tonsC.set(n, t); } return t; };
const CONTORNO = hex('#1b1016');

class Quadro {
  constructor(w, h) { this.w = w; this.h = h; this.pm = new Uint8Array(w * h); this.pc = new Uint32Array(w * h); this.t = [1, 0, 0, 1, 0, 0]; this.esc = 1; }
  p(x, y) { const t = this.t; return [t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]]; }
  _poe(masc, x0, y0, x1, y1, tom, r, mat, op) { // masc(x,y) no pixel; tom(x,y) de 0 a 4
    const { w, h } = this, T = tons(r); x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w - 1, Math.ceil(x1)); y1 = Math.min(h - 1, Math.ceil(y1)); const mw = x1 - x0 + 1, mh = y1 - y0 + 1; if (mw < 1 || mh < 1) return this; const M = new Uint8Array(mw * mh);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (masc(x + .5, y + .5)) M[(y - y0) * mw + x - x0] = 1; const g = (x, y) => x >= x0 && y >= y0 && x <= x1 && y <= y1 && M[(y - y0) * mw + x - x0];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * w + x; if (!M[(y - y0) * mw + x - x0] || (op.sobre && !this.pm[i])) continue; let k = tom ? tom(x + .5, y + .5) : 2; if (!op.chapado) { if (!tom) { if (!g(x, y - 1) || !g(x - 1, y)) k++; if (!g(x, y + 1) || !g(x + 1, y)) k--; } }
      if (op.ruido) k += (ruido(x, y, 11) - .5) * op.ruido; if (op.tom) k += op.tom; this.pc[i] = op.cor ? hex(op.cor) : T[lim(Math.round(k), 0, 4)]; if (op.brilha) this.pc[i] = brilha(this.pc[i]); if (mat || !op.sobre) this.pm[i] = mat || this.pm[i] || X_MADEIRA;
    }
    return this;
  }
  poli(pts, r, mat, op = {}) { // pts: [x,y,x,y...]
    const P = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < pts.length; i += 2) { const q = this.p(pts[i], pts[i + 1]); P.push(q); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const dentroP = (x, y) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
    let tom = null; if (op.esf) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 || 1, ry = (y1 - y0) / 2 || 1; tom = (x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry, z = Math.sqrt(Math.max(0, 1 - u * u - v * v)); return .7 + 3.3 * Math.max(0, -u * .45 - v * .6 + z * .62) + ((-u - v) > 1.05 ? .3 : 0); }; } else if (op.vert) tom = (x, y) => lerp(op.vert[0], op.vert[1], (y - y0) / (y1 - y0 || 1)); else if (op.horiz) tom = (x, y) => lerp(op.horiz[0], op.horiz[1], (x - x0) / (x1 - x0 || 1));
    return this._poe(dentroP, x0 - 1, y0 - 1, x1 + 1, y1 + 1, tom, r, mat, op);
  }
  ret(x, y, w, h, r, mat, op) { return this.poli([x, y, x + w, y, x + w, y + h, x, y + h], r, mat, op); }
  elip(cx, cy, rx, ry, r, mat, op = {}) { const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } return this.poli(p, r, mat, Object.assign({ esf: !op.chapado && !op.liso }, op)); }
  barra(ax, ay, bx, by, ra, rb, r, mat, op = {}) { // cilindro que pode afinar; a luz vem sempre de cima e da esquerda
    const A = this.p(ax, ay), B = this.p(bx, by), s = this.esc, r0 = Math.max(.52, ra * s), r1 = Math.max(.52, rb * s), dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1e-6, l = Math.sqrt(L); let nx = -dy / l, ny = dx / l; if (nx * -.55 + ny * -.83 < 0) { nx = -nx; ny = -ny; } const m = Math.max(r0, r1) + 1, reto = op.reto;
    const f = (x, y) => { let t = ((x - A[0]) * dx + (y - A[1]) * dy) / L; if (reto && (t < 0 || t > 1)) return 9; t = lim(t, 0, 1); return Math.hypot(x - A[0] - dx * t, y - A[1] - dy * t) / lerp(r0, r1, t); };
    return this._poe((x, y) => f(x, y) <= 1, Math.min(A[0], B[0]) - m, Math.min(A[1], B[1]) - m, Math.max(A[0], B[0]) + m, Math.max(A[1], B[1]) + m, (x, y) => { let t = lim(((x - A[0]) * dx + (y - A[1]) * dy) / L, 0, 1); const e = ((x - A[0] - dx * t) * nx + (y - A[1] - dy * t) * ny) / lerp(r0, r1, t); if (r0 < 1.3 && r1 < 1.3) return e > -.2 ? 3 : 2; return e > .72 ? 3 : e > .1 ? 3.6 : e > -.4 ? 2.2 : e > -.78 ? 1.2 : .4; }, r, mat, op);
  }
  linha(ax, ay, bx, by, cor, mat, op = {}) { // traco de 1 pixel (engrossa junto quando o desenho e ampliado)
    const A = this.p(ax, ay), B = this.p(bx, by), n = Math.max(1, Math.ceil(Math.max(Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])))), g = Math.max(1, Math.round(this.esc)), tr = op.tracejado ? op.tracejado * g : 0; const c = hex(cor); for (let k = 0; k <= n; k++) { if (tr && (k % tr) >= tr / 2) continue; for (let v = 0; v < g; v++) for (let u = 0; u < g; u++) { const x = Math.floor(lerp(A[0], B[0], k / n)) + u, y = Math.floor(lerp(A[1], B[1], k / n)) + v; if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue; const i = y * this.w + x; if (!mat && !this.pm[i]) continue; this.pc[i] = op.brilha ? brilha(c) : c; if (mat) this.pm[i] = mat; } } return this;
  }
  ponto(x, y, cor, mat, op) { return this.linha(x, y, x, y, cor, mat, op); }
  /* desenho em letras: cada letra e uma cor; '.' e vazio */
  bits(x, y, linhas, cores, mat) { const l = Array.isArray(linhas) ? linhas : linhas.split('/'); for (let v = 0; v < l.length; v++) for (let u = 0; u < l[v].length; u++) { const c = cores[l[v][u]]; if (!c) continue; const n = this.esc > 1.05 ? Math.ceil(this.esc * 1.6) : 1; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const q = this.p(x + u + (a + .5) / n, y + v + (b + .5) / n), X = q[0] | 0, Y = q[1] | 0; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const i = Y * this.w + X; if (!mat && !this.pm[i]) continue; this.pc[i] = hex(c); if (mat) this.pm[i] = mat; } } return this; }
  muda(f) { for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) if (this.pm[i]) f(this, i, x, y); return this; }
  apaga(x, y, w, h) { const t = this.t, d = t[0] * t[3] - t[1] * t[2]; for (let v = 0, i = 0; v < this.h; v++) for (let u = 0; u < this.w; u++, i++) { const a = u + .5 - t[4], b = v + .5 - t[5], X = (t[3] * a - t[2] * b) / d, Y = (t[0] * b - t[1] * a) / d; if (X >= x && Y >= y && X < x + w && Y < y + h) this.pm[i] = 0; } return this; }
}
/* sprite do jogo (tamanho real) */
function fazSprite(f) { if (f._sp) return f._sp; const q = new Quadro(f.w, f.h); f.des(q, false); return (f._sp = { w: q.w, h: q.h, pm: q.pm, pc: q.pc }); }
function espelha(sp) { const o = { w: sp.w, h: sp.h, pm: new Uint8Array(sp.pm.length), pc: new Uint32Array(sp.pc.length) }; for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) { const a = y * sp.w + x, b = y * sp.w + sp.w - 1 - x; o.pm[b] = sp.pm[a]; o.pc[b] = sp.pc[a]; } return o; }
function amplia(sp, k) { const w = Math.max(1, Math.round(sp.w * k)), h = Math.max(1, Math.round(sp.h * k)), o = { w, h, pm: new Uint8Array(w * h), pc: new Uint32Array(w * h) }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = Math.min(sp.h - 1, (y / k) | 0) * sp.w + Math.min(sp.w - 1, (x / k) | 0), b = y * w + x; o.pm[b] = sp.pm[a]; o.pc[b] = sp.pc[a]; } return o; }
/* icone n x n: a receita e girada e encaixada antes de virar pixel */
function pintaIcone(f, n = 34) {
  const q = new Quadro(n, n), g = f.giro === undefined ? (f.w > f.h * 2.1 ? -.72 : f.h > f.w * 2.3 ? .6 : 0) : f.giro, c = Math.cos(g), s = Math.sin(g), lw = Math.abs(c) * f.w + Math.abs(s) * f.h, lh = Math.abs(s) * f.w + Math.abs(c) * f.h; let e = Math.min((n - 3) / lw, (n - 3) / lh); if (e > 1) e = Math.min(e, f.grande || 1.9); q.esc = e; q.t = [c * e, s * e, -s * e, c * e, n / 2 - (c * f.w / 2 - s * f.h / 2) * e, n / 2 - (s * f.w / 2 + c * f.h / 2) * e]; f.des(q, true); return q;
}
function contorna(q, cor = CONTORNO) { const { w, h } = q, o = q.pc.slice(), m = q.pm.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (m[i]) continue; if ((x && m[i - 1]) || (x < w - 1 && m[i + 1]) || (y && m[i - w]) || (y < h - 1 && m[i + w])) { o[i] = cor; q.pm[i] = 255; } } q.pc = o; return q; }
function paraCanvas(q) { const c = document.createElement('canvas'); c.width = q.w; c.height = q.h; const x = c.getContext('2d'), im = x.createImageData(q.w, q.h), d = new Uint32Array(im.data.buffer); for (let i = 0; i < d.length; i++) d[i] = q.pm[i] ? (q.pc[i] | 0xff000000) >>> 0 : 0; x.putImageData(im, 0, 0); return c; }
