/* ============================================================================
   12c_tigela_e_botoes: dois toques ligam o fogao e a caixa de gelar; e a Mao
   levanta a tigela com tudo dentro, leva e derrama em cima de outro pote.
   ========================================================================== */
let _toqueB = { m: 0, q: -1e9, x: 0, y: 0 }, _ensinou = false;
function acendePote(x, y) { // devolve true quando o toque foi no fogao ou na caixa de gelar
  x |= 0; y |= 0; let a = -1, me = 82; for (let v = -9; v <= 9; v++) for (let u = -7; u <= 7; u++) { const X = x + u, Y = y + v, d = u * u + v * v; if (d >= me || !dentro(X, Y)) continue; const i = Y * W + X; if (mat[i] === FOGAO || mat[i] === FREEZER) { me = d; a = i; } }
  if (a < 0) return false; if (me > 9 && TIPO[mat[y * W + x]] !== T_SOLIDO && TIPO[mat[y * W + x]] !== T_VAZIO && TIPO[mat[y * W + x]] !== T_FOGO) return false; // tocou na comida, nao no botao
  const m = mat[a], agora = performance.now(), B = _toqueB, dois = B.m === m && agora - B.q < 650 && Math.hypot(x - B.x, y - B.y) < 24; som('tecla', x, .6); if (!dois) { _toqueB = { m, q: agora, x, y }; if (!_ensinou) { _ensinou = true; aviso(m === FOGAO ? 'Fogão' : 'Caixa de gelar', 'Toque 2 vezes seguidas para ligar ou desligar.'); } return true; }
  _toqueB = { m: 0, q: -1e9, x: 0, y: 0 }; fotografa(); ligaPote(a, !(vid[a] & 1)); return true;
}
function ligaPote(a, on) { const m = mat[a], fila = [a], foi = new Set(fila); while (fila.length) { const i = fila.pop(); vid[i] = vid[i] & 2 | (on ? 1 : 0); acorda(i); chQuente[CHI[i]] = 3; for (let k = 0; k < 8; k++) { const j = i + D8[k]; if (j > 0 && j < N && mat[j] === m && !foi.has(j)) { foi.add(j); fila.push(j); } } } som(on ? m === FOGAO ? 'sopro' : 'bip' : 'solta', a % W, .6); }

/* ---------- a tigela na mao ---------- */
const ehTigela = i => mat[i] === LOUCA && (vid[i] === 7 || vid[i] === 8), FTIGELA = { id: '_tigela', nome: 'Tigela', tipo: 'tigela' };
function achaTigela(x, y) {
  x |= 0; y |= 0; let a = -1, me = 65; for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) { const d = u * u + v * v; if (d < me && dentro(x + u, y + v) && ehTigela((y + v) * W + x + u)) { me = d; a = (y + v) * W + x + u; } } if (a >= 0) return a;
  let e = -1, d = -1; for (let u = 1; u < 64; u++) { if (e < 0 && dentro(x - u, y) && ehTigela(y * W + x - u)) e = y * W + x - u; if (d < 0 && dentro(x + u, y) && ehTigela(y * W + x + u)) d = y * W + x + u; } return e >= 0 && d >= 0 ? e : -1;
}
function levantaTigela(a) { // tira da cena a louca e tudo que esta dentro
  const par = new Set([a]), fila = [a]; while (fila.length) { const i = fila.pop(); for (let k = 0; k < 8; k++) { const j = i + D8[k]; if (j > 0 && j < N && !par.has(j) && ehTigela(j)) { par.add(j); fila.push(j); } } }
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (const i of par) { const x = i % W, y = i / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } const den = [], serve = i => { const t = TIPO[mat[i]]; return !par.has(i) && mat[i] !== PAREDE && (t === T_PO || t === T_LIQ || t === T_SOLIDO); };
  for (let y = y0; y <= y1; y++) { let e = -1, d = -1; for (let x = x0; x <= x1; x++) if (par.has(y * W + x)) { if (e < 0) e = x; d = x; } for (let x = e + 1; x < d; x++) if (e >= 0 && serve(y * W + x)) den.push(y * W + x); }
  for (let x = x0 + 2; x < x1 - 1; x++) for (let y = y0 - 1; y > y0 - 22 && y > 1; y--) { const i = y * W + x; if (TIPO[mat[i]] !== T_PO && TIPO[mat[i]] !== T_LIQ) break; den.push(i); } // o montinho que passa da borda
  const cx = x0 + x1 >> 1, cy = y0 + y1 >> 1, guardaC = i => ({ u: i % W - cx, v: (i / W | 0) - cy, m: mat[i], t: tem[i], p: pig[i], d: vid[i], c: corCel(i) }), T = { par: [...par].map(guardaC), den: den.map(guardaC).sort((p, q) => p.v - q.v), cx, cy, r: (x1 - x0) / 2, h: (y1 - y0) / 2, a: 0, lado: 1, n: 0 }; T.total = T.den.length;
  for (const i of par) tira(i); for (const i of den) { tira(i); tem[i] = clima.temp; } return T;
}
function poteEmbaixo(x, y) { // tem um pote aberto logo abaixo do dedo?
  x |= 0; let Y = Math.max(1, y | 0); while (Y < H && TIPO[mat[Y * W + x]] !== T_SOLIDO) Y++; if (Y >= H || Y - y < 8) return false; const l = (Y - 5) * W; let ok = 0;
  for (const s of [-1, 1]) for (let u = 1; u < 62; u++) { const X = x + u * s; if (X < 1 || X > W - 2) break; const m = mat[l + X]; if (TIPO[m] === T_SOLIDO) { if (m === VIDRO || m === METAL || m === LOUCA) ok++; break; } } return ok === 2;
}
function bateTigela(T, x, y) { for (const q of T.par) { const X = x + q.u, Y = y + q.v; if (!dentro(X, Y)) return true; const i = Y * W + X; if (TIPO[mat[i]] === T_SOLIDO || corpoEm[i] > 0) return true; } return false; }
function pousaTigela(T, x, y) { // volta a ser quadradinhos; o que estava no lugar sobe
  const bota = q => { const X = x + q.u, Y = y + q.v; if (!dentro(X, Y)) return; let i = Y * W + X; const m = mat[i]; if (m !== VAZIO && TIPO[m] < T_GAS) { const s = TIPO[m] === T_SOLIDO ? -1 : topoDe(i); if (s > 0) { const t = tem[i], p = pig[i]; poe(s, m, t); pig[s] = p; } else if (TIPO[m] === T_SOLIDO) return; } poe(i, q.m, q.t); pig[i] = q.p; vid[i] = q.d; chQuente[CHI[i]] = 3; };
  for (const q of T.par) bota(q); for (const q of T.den) bota(q); som('prende', x, .6);
}
function derramaTigela(T, x, y) { // sai pela borda, de cima para baixo
  let n = Math.max(3, Math.ceil(T.total / 80)); for (let k = 0; k < 24 && n > 0 && T.den.length; k++) { const X = (x + (k % 5) - 2) | 0, Y = (y + 2 + (k / 5 | 0)) | 0; if (!dentro(X, Y)) continue; let i = Y * W + X; if (!livre(i)) continue; const q = T.den.shift(); if (TIPO[q.m] === T_SOLIDO) while (i + W < N && livre(i + W)) i += W; poe(i, q.m, q.t); pig[i] = q.p; vid[i] = q.d; chQuente[CHI[i]] = 3; n--; }
  if (T.n % 9 === 0) som('agua', x, .3);
}
function pintaTigela(T) {
  const c = Math.cos(T.a), s = Math.sin(T.a), R = Math.ceil(Math.hypot(T.r, T.h)) + 24, M = new Map(); for (const q of T.den) M.set(q.v * 512 + q.u, q.c); for (const q of T.par) M.set(q.v * 512 + q.u, q.c);
  for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const k = M.get(Math.round(-s * u + c * v) * 512 + Math.round(c * u + s * v)); if (k !== undefined) pontoTela(T.cx + u, T.cy + v, k); }
}
TIPOS.tigela = {
  desce(t) { const a = achaTigela(t.x, t.y); if (a < 0) return; const T = t.d.T = levantaTigela(a); t.d.dx = T.cx - t.x; t.d.dy = T.cy - t.y; som('pega', t.x, .5); },
  segura(t) {
    const T = t.d.T, d = t.d; if (!T) return; T.n++; d.dx *= .85; d.dy *= .85; const quieto = Math.hypot(t.x - (d.px || t.x), t.y - (d.py || t.y)) < 1.2; if (Math.abs(t.x - (d.px || t.x)) > .6 && T.a === 0) T.lado = t.x > d.px ? 1 : -1; d.px = t.x; d.py = t.y; const alvo = T.den.length && poteEmbaixo(t.x, t.y + 4); d.n = alvo && (quieto || T.a) ? (d.n || 0) + 1 : 0;
    const quer = d.n > 20 ? T.lado * 1.15 : 0; T.a += lim(quer - T.a, -.05, .05); if (Math.abs(T.a) < .01 && !quer) T.a = 0; const f = Math.abs(T.a) / 1.15, L = Math.sign(T.a) || T.lado, c = Math.cos(T.a), s = Math.sin(T.a), bx = c * L * T.r + s * T.h, by = s * L * T.r - c * T.h; // a borda que derrama vai para baixo do dedo
    T.cx = lim(Math.round(t.x + d.dx - bx * f), 2, W - 3); T.cy = lim(Math.round(t.y + d.dy - (by + 2) * f), 2, H - 3); if (f > .7 && quer) derramaTigela(T, T.cx + bx, T.cy + by);
  },
  sobe(t) {
    const T = t.d.T; if (!T) return; T.a = 0; let x = lim(T.cx, Math.ceil(T.r) + 7, W - 8 - Math.ceil(T.r)) | 0, y = T.cy | 0; for (let k = 0; k < H && bateTigela(T, x, y) && y > T.h + 2; k++) y--; T.cx = x; T.cy = y; let v = 0;
    efeitos.push({ t: 0, dur: 9, passo() { if (this.ok) return; v = Math.min(5, v + .25); for (let k = 0; k < Math.ceil(v); k++) { if (bateTigela(T, x, y + 1)) { this.ok = true; this.dur = 0; pousaTigela(T, x, y); return; } y++; T.cy = y; } }, desenha() { if (!this.ok) pintaTigela(T); } });
  },
  desenha(t) { if (t.d.T) pintaTigela(t.d.T); },
};
