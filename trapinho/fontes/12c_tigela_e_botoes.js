/* ============================================================================
   12c_tigela_e_botoes: plaquinhas na cena. Dois toques ligam o fogao e a caixa
   de gelar; PEGAR levanta a tigela, e soltar em cima de um pote vira ela.
   ========================================================================== */
let _toqueB = { k: -1, q: -1e9 }, _potes = [], _potesQ = -99;
/* acha fogoes, caixas de gelar e tigelas da cena (para as plaquinhas e para o dedo) */
function achaPotes() {
  const L = [], foi = new Uint8Array(N); for (let i = W; i < N - W; i++) { const m = mat[i]; if (foi[i] || m !== FOGAO && m !== FREEZER && m !== LOUCA) continue; const tig = m === LOUCA; if (tig && !ehTigela(i)) continue; const fila = [i]; foi[i] = 1; const p = { m, i, n: 0, x0: W, x1: 0, y0: H, y1: 0, on: false }; while (fila.length) { const j = fila.pop(), x = j % W, y = j / W | 0; p.n++; if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y; if (!tig && vid[j] & 1) p.on = true; for (let k = 0; k < 8; k++) { const q = j + D8[k]; if (q > 0 && q < N && !foi[q] && mat[q] === m && (!tig || ehTigela(q))) { foi[q] = 1; fila.push(q); } } } if (p.n > 24) { p.cx = p.x0 + p.x1 >> 1; p.py = Math.min(H - 11, p.y1 + 4); L.push(p); } }
  _potes = L; _potesQ = cena.quadro; return L;
}
const naPlaca = (p, x, y) => Math.abs(x - p.cx) < 21 && y >= p.py - 3 && y < p.py + 13;
function acendePote(x, y) { // devolve true quando o toque foi no fogao ou na caixa de gelar: o pote todo e a plaquinha valem
  x |= 0; y |= 0; let p = null, me = 1e9; for (const q of achaPotes()) { if (q.m === LOUCA) continue; const d = naPlaca(q, x, y) ? 0 : Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.y0 - y, 0, y - q.y1)); if (d < me) { me = d; p = q; } } if (!p || me > 8) return false;
  if (me > 3 && dentro(x, y)) { const t = TIPO[mat[y * W + x]]; if (t !== T_SOLIDO && t !== T_VAZIO && t !== T_FOGO) return false; } // tocou na comida, nao no fogao
  const agora = performance.now(), k = p.m * 1e4 + p.cx, dois = _toqueB.k === k && agora - _toqueB.q < 1100; som('tecla', x, .8); if (!dois) { _toqueB = { k, q: agora }; return true; } _toqueB = { k: -1, q: -1e9 }; fotografa(); ligaPote(p.i, !p.on); achaPotes(); return true;
}
function placaT(x, y, s, c, pisca) { // plaquinha de botao escrita na cena
  const w = s.length * 4 + 5, x0 = Math.round(x - w / 2), f = pisca && cena.quadro % 16 < 8 ? c : hex('#171a28'), t = pisca && cena.quadro % 16 < 8 ? luzc('#10121c') : c; for (let v = 0; v < 11; v++) for (let u = 0; u < w; u++) { if ((u === 0 || u === w - 1) && (v === 0 || v === 10)) continue; pontoTela(x0 + u, y + v, u === 0 || v === 0 || u === w - 1 || v === 10 ? c : f); } escreve(x0 + 3, y + 3, s, t);
}
ouvir('sobreTela', () => {
  if (video.dominio) return; if (cena.quadro - _potesQ > 20 || cena.quadro < _potesQ) achaPotes(); const agora = performance.now();
  for (const p of _potes) { if (p.m === LOUCA) { placaT(p.cx, p.py, 'pegar', luzc('#ffd24a')); continue; } const um1 = _toqueB.k === p.m * 1e4 + p.cx && agora - _toqueB.q < 1100; placaT(p.cx, p.py, um1 ? 'mais 1x' : p.on ? 'desliga 2x' : p.m === FOGAO ? 'ligar 2x' : 'gelar 2x', luzc(um1 ? '#ffffff' : p.on ? '#6cf07c' : p.m === FOGAO ? '#ff9a4a' : '#7cd0ff'), um1); }
});
function ligaPote(a, on) { const m = mat[a], fila = [a], foi = new Set(fila); while (fila.length) { const i = fila.pop(); vid[i] = vid[i] & 2 | (on ? 1 : 0); acorda(i); chQuente[CHI[i]] = 3; for (let k = 0; k < 8; k++) { const j = i + D8[k]; if (j > 0 && j < N && mat[j] === m && !foi.has(j)) { foi.add(j); fila.push(j); } } } som(on ? m === FOGAO ? 'sopro' : 'bip' : 'solta', a % W, .6); }

/* ---------- a tigela na mao ---------- */
function placaTigela(x, y) { for (const p of achaPotes()) if (p.m === LOUCA && naPlaca(p, x, y)) return p; return null; }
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
function poteEmbaixo(x, y) { // tem um pote aberto logo abaixo? devolve o meio da boca e a altura da borda
  x |= 0; if (x < 2 || x > W - 3) return null; let Y = Math.max(1, y | 0); while (Y < H && TIPO[mat[Y * W + x]] !== T_SOLIDO) Y++; if (Y >= H || Y - y < 8) return null; const l = Y - 5, b = []; let top = l;
  for (const s of [-1, 1]) for (let u = 1; u < 62; u++) { const X = x + u * s; if (X < 1 || X > W - 2) break; const m = mat[l * W + X]; if (TIPO[m] === T_SOLIDO) { if (m === VIDRO || m === METAL || m === LOUCA) { b.push(X); let v = l, h = X; for (let k = 0; k < 90 && v > 2; k++) { if (TIPO[mat[(v - 1) * W + h]] === T_SOLIDO) v--; else if (TIPO[mat[(v - 1) * W + h + s]] === T_SOLIDO) { v--; h += s; } else if (TIPO[mat[(v - 1) * W + h - s]] === T_SOLIDO) { v--; h -= s; } else break; } top = Math.min(top, v); } break; } }
  return b.length === 2 ? { x: (b[0] + b[1]) / 2, y: top } : null;
}
function alvoPote(x, y) { for (const u of [0, 8, -8, 16, -16, 24, -24, 32, -32]) { const p = poteEmbaixo(x + u, y); if (p) return p; } return null; }
function poseDerrama(T, p) { const a = 1.15 * T.lado, c = Math.cos(a), s = Math.sin(a); return [p.x - (c * T.lado * T.r + s * T.h), Math.max(3, p.y - 7 - (s * T.lado * T.r - c * T.h))]; } // onde a tigela fica para a borda cair no meio do pote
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
function caiTigela(T) { // solta: desce ate encostar
  T.a = 0; let x = lim(T.cx, Math.ceil(T.r) + 7, W - 8 - Math.ceil(T.r)) | 0, y = T.cy | 0; for (let k = 0; k < H && bateTigela(T, x, y) && y > T.h + 2; k++) y--; T.cx = x; T.cy = y; let v = 0;
  efeitos.push({ t: 0, dur: 9, passo() { if (this.ok) return; v = Math.min(5, v + .25); for (let k = 0; k < Math.ceil(v); k++) { if (bateTigela(T, x, y + 1)) { this.ok = true; this.dur = 0; pousaTigela(T, x, y); achaPotes(); return; } y++; T.cy = y; } }, desenha() { if (!this.ok) pintaTigela(T); } });
}
function viraSozinha(T, p) { // largou em cima de um pote: vira, derrama tudo e volta para o lugar
  const L = T.lado = T.cx <= p.x ? 1 : -1, [px, py] = poseDerrama(T, p); let volta = 0;
  efeitos.push({ t: 0, dur: 14, passo() {
    if (this.ok) return; T.n++; if (T.den.length) { T.cx = lerp(T.cx, px, .13); T.cy = lerp(T.cy, py, .13); const perto = Math.hypot(T.cx - px, T.cy - py) < 5; if (perto) T.a += lim(L * 1.15 - T.a, -.045, .045); if (Math.abs(T.a) > .85) { const c = Math.cos(T.a), s = Math.sin(T.a); derramaTigela(T, T.cx + c * L * T.r + s * T.h, T.cy + s * L * T.r - c * T.h); } if (this.t < 9) return; }
    T.a += lim(-T.a, -.06, .06); if (++volta < 18) return; const ty = T.oy - 8; T.cx = lerp(T.cx, T.ox, .09); T.cy = lerp(T.cy, Math.min(ty, py + Math.abs(T.cx - T.ox) * .1), .12); if (Math.abs(T.cx - T.ox) < 1.5 && Math.abs(T.cy - ty) < 3 || this.t > 13) { this.ok = true; this.dur = 0; T.cx = T.ox; caiTigela(T); }
  }, desenha() { if (!this.ok) pintaTigela(T); } });
}
TIPOS.tigela = {
  desce(t) { let a = achaTigela(t.x, t.y); if (a < 0) { const p = placaTigela(t.x, t.y); if (p) a = p.i; } if (a < 0 || !ehTigela(a)) return; const T = t.d.T = levantaTigela(a); T.ox = T.cx; T.oy = T.cy; T.man = 0; t.d.dx = T.cx - t.x; t.d.dy = T.cy - t.y; _potesQ = -99; som('pega', t.x, .5); },
  segura(t) {
    const T = t.d.T, d = t.d; if (!T) return; T.n++; d.dx *= .85; d.dy *= .85; const anda = d.px === undefined ? 0 : Math.hypot(t.x - d.px, t.y - d.py); d.px = t.x; d.py = t.y; const p = T.alvo = T.den.length ? alvoPote(t.x, t.y + 4) : null; if (p && T.a === 0) T.lado = t.x <= p.x ? 1 : -1; d.n = p && (anda < 2.5 || T.a) ? (d.n || 0) + 1 : 0;
    const quer = Math.abs(T.man) > .05 ? lim(T.man, -2.6, 2.6) : d.n > 26 ? T.lado * 1.15 : 0; T.a += lim(quer - T.a, -.05, .05); if (Math.abs(T.a) < .01 && !quer) T.a = 0; const f = Math.min(1, Math.abs(T.a) / 1.15), L = Math.sign(T.a) || T.lado, c = Math.cos(T.a), s = Math.sin(T.a), bx = c * L * T.r + s * T.h, by = s * L * T.r - c * T.h, tx = p ? lerp(t.x, p.x, f) : t.x, ty = p ? Math.min(t.y, lerp(t.y, p.y - 9, f)) : t.y; // a borda que derrama vai para o meio do pote
    T.cx = lim(Math.round(tx + d.dx - bx * f), 2, W - 3); T.cy = lim(Math.round(ty + d.dy - (by + 2) * f), 2, H - 3); if (f > .7 && quer) derramaTigela(T, T.cx + bx, T.cy + by);
  },
  sobe(t) { const T = t.d.T; if (!T) return; const p = T.den.length && Math.hypot(T.cx - T.ox, T.cy - T.oy) > 14 && Math.abs(T.man) < .05 ? alvoPote(t.x, t.y + 4) : null; if (p) viraSozinha(T, p); else caiTigela(T); },
  desenha(t) { const T = t.d.T; if (!T) return; pintaTigela(T); if (T.alvo && T.a === 0) { placaT(lim(T.cx, 34, W - 34), Math.max(3, T.cy - T.h - 18), 'solte para virar', luzc('#ffd24a')); const p = T.alvo, v = cena.quadro % 30 / 4; for (let k = 0; k < 4; k++) risco(p.x - 4 + k, p.y - 14 + v + k, p.x + 4 - k, p.y - 14 + v + k, luzc('#ffd24a')); } },
};
