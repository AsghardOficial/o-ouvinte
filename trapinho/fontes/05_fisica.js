/* ============================================================================
   05_fisica: corpos rigidos. Boneco, itens e destrocos caem, giram, empilham,
   se prendem por juntas e batem uns nos outros e no mundo de quadradinhos.
   Metodo: passos pequenos (4 por quadro) com contatos e juntas "macios",
   que aguentam uma bigorna em cima de um boneco de pano sem explodir.
   ========================================================================== */
const corpos = [], juntas = [];
let _idCorpo = 0;
const VELMAX = 1100, SUB = 4;

/* pedaco convexo de um corpo */
class Forma {
  constructor(v) { // v: [x,y,x,y...] em sentido horario na tela, relativo ao centro de massa
    const n = this.n = v.length >> 1; this.lx = new Float32Array(n); this.ly = new Float32Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n);
    this.wx = new Float32Array(n); this.wy = new Float32Array(n); this.wnx = new Float32Array(n); this.wny = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.lx[i] = v[i * 2]; this.ly[i] = v[i * 2 + 1]; }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, ex = this.lx[j] - this.lx[i], ey = this.ly[j] - this.ly[i], l = Math.hypot(ex, ey) || 1; this.nx[i] = ey / l; this.ny[i] = -ex / l; }
    this.x0 = this.y0 = this.x1 = this.y1 = 0;
  }
  mover(b) {
    const c = b.c, s = b.s, X = b.x, Y = b.y; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < this.n; i++) {
      const lx = this.lx[i], ly = this.ly[i], x = X + c * lx - s * ly, y = Y + s * lx + c * ly; this.wx[i] = x; this.wy[i] = y; const nx = this.nx[i], ny = this.ny[i]; this.wnx[i] = c * nx - s * ny; this.wny[i] = s * nx + c * ny;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1;
  }
}

/* rigidez "macia": devolve [bias, massa, impulso] para uma frequencia e amortecimento */
function macio(hz, z, h, o) { if (hz <= 0) { o[0] = 0; o[1] = 1; o[2] = 0; return; } const w = TAU * hz, a1 = 2 * z + h * w, a2 = h * w * a1, a3 = 1 / (1 + a2); o[0] = w / a1; o[1] = a2 * a3; o[2] = a3; }
const MC = [0, 0, 0], MJ = [0, 0, 0], MT = [0, 0, 0];

/* ---------- pares que se tocam ---------- */
const pares = new Map();
let listaPares = [], marcaPar = 0;
const ponto = () => ({ x: 0, y: 0, rax: 0, ray: 0, rbx: 0, rby: 0, sep: 0, jn: 0, jt: 0, mn: 0, mt: 0, vn0: 0, id: -1 });
class Par {
  constructor(a, b, fa, fb) { this.a = a; this.b = b; this.fa = fa; this.fb = fb; this.n = 0; this.nx = 0; this.ny = 0; this.p = [ponto(), ponto()]; this.mu = 0; this.e = 0; this.marca = 0; this.tocava = false; this.forca = 0; this.vel = 0; this.px = 0; this.py = 0; this.desliga = 0; this.nova = 0; this.jx = 1e12; }
}
function podeColidir(a, b) {
  if (a.im + b.im === 0) return false;
  if (a.grupo && a.grupo === b.grupo) return false;
  if (a.fantasma || b.fantasma) return false;
  if (a.ignora && a.ignora.has(b.id) || b.ignora && b.ignora.has(a.id)) return false;
  return true;
}
function acharPares() {
  marcaPar++; const n = corpos.length;
  for (let i = 0; i < n; i++) { const b = corpos[i], m = 5 + (Math.abs(b.vx) + Math.abs(b.vy)) / 60; b.bx0 = b.x - b.raio - m; b.bx1 = b.x + b.raio + m; b.by0 = b.y - b.raio - m; b.by1 = b.y + b.raio + m; }
  for (let i = 0; i < n; i++) {
    const a = corpos[i];
    for (let j = i + 1; j < n; j++) {
      const b = corpos[j]; if (a.bx1 < b.bx0 || b.bx1 < a.bx0 || a.by1 < b.by0 || b.by1 < a.by0 || !podeColidir(a, b)) continue;
      for (let u = 0; u < a.formas.length; u++) for (let v = 0; v < b.formas.length; v++) {
        const k = ((a.id * 8 + u) * 1048576) + b.id * 8 + v; let p = pares.get(k); if (!p) { p = new Par(a, b, a.formas[u], b.formas[v]); if (a.idade < 2 || b.idade < 2) p.nova = 1; pares.set(k, p); }
        p.fa = a.formas[u]; p.fb = b.formas[v]; p.marca = marcaPar; p.forca = 0; p.vel = 0;
      }
    }
  }
  listaPares = []; for (const [k, p] of pares) if (p.marca !== marcaPar) pares.delete(k); else listaPares.push(p);
}

let _aresta = 0;
function sepMax(A, B) {
  let melhor = -1e9; _aresta = 0;
  for (let i = 0; i < A.n; i++) { const nx = A.wnx[i], ny = A.wny[i], vx = A.wx[i], vy = A.wy[i]; let m = 1e9; for (let j = 0; j < B.n; j++) { const d = (B.wx[j] - vx) * nx + (B.wy[j] - vy) * ny; if (d < m) m = d; } if (m > melhor) { melhor = m; _aresta = i; if (m > .6) return m; } }
  return melhor;
}
function colide(P) {
  const fa = P.fa, fb = P.fb, p0 = P.p[0], p1 = P.p[1], ia = p0.id, ib = p1.id, na = P.n, j0 = p0.jn, t0 = p0.jt, j1 = p1.jn, t1 = p1.jt; P.n = 0;
  if (fa.x1 < fb.x0 - .6 || fb.x1 < fa.x0 - .6 || fa.y1 < fb.y0 - .6 || fb.y1 < fa.y0 - .6) return;
  const sa = sepMax(fa, fb), ea = _aresta; if (sa > .6) return; const sb = sepMax(fb, fa), eb = _aresta; if (sb > .6) return;
  let R, I, e, inv; if (sb > sa + .06) { R = fb; I = fa; e = eb; inv = true; } else { R = fa; I = fb; e = ea; inv = false; }
  const nx = R.wnx[e], ny = R.wny[e]; let q = 0, md = 1e9; for (let i = 0; i < I.n; i++) { const d = I.wnx[i] * nx + I.wny[i] * ny; if (d < md) { md = d; q = i; } }
  const q2 = (q + 1) % I.n, e2 = (e + 1) % R.n, r1x = R.wx[e], r1y = R.wy[e], r2x = R.wx[e2], r2y = R.wy[e2], tx = -ny, ty = nx;
  let ax = I.wx[q], ay = I.wy[q], bx = I.wx[q2], by = I.wy[q2];
  const o1 = r1x * tx + r1y * ty, o2 = r2x * tx + r2y * ty, lo = Math.min(o1, o2), hi = Math.max(o1, o2);
  let da = ax * tx + ay * ty, db = bx * tx + by * ty; if (Math.abs(db - da) < 1e-6) db = da + 1e-6;
  const corta = (d, l) => { const t = (l - da) / (db - da); return [ax + (bx - ax) * t, ay + (by - ay) * t]; };
  let A = [ax, ay], B = [bx, by]; if ((da < lo && db < lo) || (da > hi && db > hi)) return;
  if (da < lo) A = corta(da, lo); else if (da > hi) A = corta(da, hi); if (db < lo) B = corta(db, lo); else if (db > hi) B = corta(db, hi);
  P.nx = inv ? -nx : nx; P.ny = inv ? -ny : ny; const base = (inv ? 4096 : 0) + e * 64 + q;
  for (let k = 0; k < 2; k++) {
    const X = k ? B : A, s = (X[0] - r1x) * nx + (X[1] - r1y) * ny; if (s > .5) continue;
    const c = P.p[P.n++], id = base * 2 + k; c.sep = s; c.x = X[0] - nx * s * .5; c.y = X[1] - ny * s * .5; c.id = id; c.jn = 0; c.jt = 0;
    if (na > 0 && ia === id) { c.jn = j0; c.jt = t0; } else if (na > 1 && ib === id) { c.jn = j1; c.jt = t1; }
  }
}
/* uma coisa que nasce em cima de outra se separa devagar, sem dar um tranco */
function amacia(p, h) { let s = 1; for (let k = 0; k < p.n; k++) s = Math.min(s, p.p[k].sep); if (p.nova === 1) p.nova = s < -1.2 ? 2 : 0; else if (!p.n || s > -.35) p.nova = 0; p.jx = p.nova ? Math.min(p.a.m, p.b.m) * 700 * h : 1e12; }
function preparaPar(P) {
  const a = P.a, b = P.b, nx = P.nx, ny = P.ny, tx = -ny, ty = nx; let e = a.pula * b.pula > 0 ? Math.max(a.pula, b.pula) : 0; P.e = e; P.mu = Math.sqrt(a.atrito * b.atrito);
  for (let k = 0; k < P.n; k++) {
    const c = P.p[k]; c.rax = c.x - a.x; c.ray = c.y - a.y; c.rbx = c.x - b.x; c.rby = c.y - b.y;
    let ra = c.rax * ny - c.ray * nx, rb = c.rbx * ny - c.rby * nx; c.mn = 1 / (a.im + b.im + a.iI * ra * ra + b.iI * rb * rb); ra = c.rax * ty - c.ray * tx; rb = c.rbx * ty - c.rby * tx; c.mt = 1 / (a.im + b.im + a.iI * ra * ra + b.iI * rb * rb);
    c.vn0 = (b.vx - b.w * c.rby - a.vx + a.w * c.ray) * nx + (b.vy + b.w * c.rbx - a.vy - a.w * c.rax) * ny;
    if (!P.tocava && -c.vn0 > P.vel && P.nova < 2) { P.vel = -c.vn0; P.px = c.x; P.py = c.y; }
    if (c.jn || c.jt) { const ix = c.jn * nx + c.jt * tx, iy = c.jn * ny + c.jt * ty; a.vx -= a.im * ix; a.vy -= a.im * iy; a.w -= a.iI * (c.rax * iy - c.ray * ix); b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (c.rbx * iy - c.rby * ix); }
  }
}
function resolvePar(P, bias, ih) {
  const a = P.a, b = P.b, nx = P.nx, ny = P.ny, tx = -ny, ty = nx;
  for (let k = 0; k < P.n; k++) {
    const c = P.p[k]; let dvx = b.vx - b.w * c.rby - a.vx + a.w * c.ray, dvy = b.vy + b.w * c.rbx - a.vy - a.w * c.rax;
    let j = -c.mt * (dvx * tx + dvy * ty); const mx = P.mu * c.jn; let nt = c.jt + j; nt = nt > mx ? mx : nt < -mx ? -mx : nt; j = nt - c.jt; c.jt = nt; let ix = j * tx, iy = j * ty;
    a.vx -= a.im * ix; a.vy -= a.im * iy; a.w -= a.iI * (c.rax * iy - c.ray * ix); b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (c.rbx * iy - c.rby * ix);
    dvx = b.vx - b.w * c.rby - a.vx + a.w * c.ray; dvy = b.vy + b.w * c.rbx - a.vy - a.w * c.rax; const vn = dvx * nx + dvy * ny;
    let bi = 0, ms = 1, is = 0; const s = c.sep + .12; if (s > 0) bi = s * ih; else if (bias) { bi = Math.max(MC[0] * s, P.nova ? -26 : -150); ms = MC[1]; is = MC[2]; }
    j = -c.mn * ms * (vn + bi) - is * c.jn; let nn = c.jn + j; if (nn < 0) nn = 0; else if (nn > P.jx) nn = P.jx; j = nn - c.jn; c.jn = nn; ix = j * nx; iy = j * ny;
    a.vx -= a.im * ix; a.vy -= a.im * iy; a.w -= a.iI * (c.rax * iy - c.ray * ix); b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (c.rbx * iy - c.rby * ix);
  }
}
function quicaPar(P) {
  if (P.e <= 0) return; const a = P.a, b = P.b, nx = P.nx, ny = P.ny;
  for (let k = 0; k < P.n; k++) { const c = P.p[k]; if (c.vn0 > -34 || c.jn <= 0) continue; const vn = (b.vx - b.w * c.rby - a.vx + a.w * c.ray) * nx + (b.vy + b.w * c.rbx - a.vy - a.w * c.rax) * ny; let j = -c.mn * (vn + P.e * c.vn0); const nn = Math.max(0, c.jn + j); j = nn - c.jn; c.jn = nn; const ix = j * nx, iy = j * ny; a.vx -= a.im * ix; a.vy -= a.im * iy; a.w -= a.iI * (c.rax * iy - c.ray * ix); b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (c.rbx * iy - c.rby * ix); }
}

/* ---------- contato com o mundo de quadradinhos ---------- */
const firmeXY = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? true : firme(y * W + x);
const _gc = []; let _ng = 0;
function contatosGrade(b) {
  const P = b.per, n = P.length >> 1, c = b.c, s = b.s; b.noChao = false;
  for (let k = 0; k < n; k++) {
    const lx = P[k * 2], ly = P[k * 2 + 1], rx = c * lx - s * ly, ry = s * lx + c * ly, px = b.x + rx, py = b.y + ry, cx = Math.floor(px), cy = Math.floor(py);
    if (!firmeXY(cx, cy)) { b.gn[k] = 0; b.gt[k] = 0; continue; }
    let gx = 0, gy = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (firmeXY(cx + dx, cy + dy)) { gx -= dx; gy -= dy; }
    let l = Math.hypot(gx, gy); if (l < 1.5) { gx = -rx; gy = -ry; l = Math.hypot(gx, gy) || 1; } let nx = gx / l, ny = gy / l;
    if (nx > -.12 && nx < .12) { nx = 0; ny = ny < 0 ? -1 : 1; } else if (ny > -.12 && ny < .12) { ny = 0; nx = nx < 0 ? -1 : 1; }
    let d = 0; // quanto falta para sair, na direcao da normal
    if (nx === 0) { d = ny < 0 ? py - cy : cy + 1 - py; let yy = cy + ny; while (d < 9 && firmeXY(cx, yy)) { d++; yy += ny; } }
    else if (ny === 0) { d = nx < 0 ? px - cx : cx + 1 - px; let xx = cx + nx; while (d < 9 && firmeXY(xx, cy)) { d++; xx += nx; } }
    else { while (d < 9 && firmeXY(Math.floor(px + nx * d), Math.floor(py + ny * d))) d += .34; }
    if (d >= 9) d = 3;
    const g = _gc[_ng] || (_gc[_ng] = { b: null, k: 0, nx: 0, ny: 0, rx: 0, ry: 0, sep: 0, mn: 0, mt: 0, mu: 0, vt: 0, e: 0, vn0: 0, m: 0, px: 0, py: 0 }); _ng++;
    const i = lim(cy, 0, H - 1) * W + lim(cx, 0, W - 1), m = mat[i]; g.b = b; g.k = k; g.nx = nx; g.ny = ny; g.rx = rx; g.ry = ry; g.sep = -d; g.m = m; g.px = px; g.py = py; g.mu = Math.sqrt(ATRITO[m] * b.atrito); if (m === GELO || m === ENCERADO) g.mu = .03; g.vt = m === ESTEIRA_D && !vid[i] ? 85 : m === ESTEIRA_E && !vid[i] ? -85 : 0; g.e = PULA[m] > 0 ? PULA[m] : b.pula * .85;
    const tx = -ny, ty = nx; let r = rx * ny - ry * nx; g.mn = 1 / (b.im + b.iI * r * r); r = rx * ty - ry * tx; g.mt = 1 / (b.im + b.iI * r * r);
    g.vn0 = (b.vx - b.w * ry) * nx + (b.vy + b.w * rx) * ny; if (ny < -.5) b.noChao = true;
    if (b.gn[k] === 0 && -g.vn0 > b.batidaV) { b.batidaV = -g.vn0; b.batidaX = px; b.batidaY = py; b.batidaM = m; b.batidaNX = nx; b.batidaNY = ny; }
    const jn = b.gn[k], jt = b.gt[k]; if (jn || jt) { const ix = jn * nx + jt * tx, iy = jn * ny + jt * ty; b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (rx * iy - ry * ix); }
  }
}
function resolveGrade(bias) {
  for (let q = 0; q < _ng; q++) {
    const g = _gc[q], b = g.b, k = g.k, nx = g.nx, ny = g.ny, tx = -ny, ty = nx, rx = g.rx, ry = g.ry;
    let vt = (b.vx - b.w * ry) * tx + (b.vy + b.w * rx) * ty; if (g.vt) vt -= g.vt * tx; let j = -g.mt * vt; const mx = g.mu * b.gn[k]; let nt = b.gt[k] + j; nt = nt > mx ? mx : nt < -mx ? -mx : nt; j = nt - b.gt[k]; b.gt[k] = nt; let ix = j * tx, iy = j * ty; b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (rx * iy - ry * ix);
    const vn = (b.vx - b.w * ry) * nx + (b.vy + b.w * rx) * ny; let bi = 0, ms = 1, is = 0; const s = g.sep + .15; if (s < 0 && bias) { bi = Math.max(MC[0] * s, -190); ms = MC[1]; is = MC[2]; }
    j = -g.mn * ms * (vn + bi) - is * b.gn[k]; let nn = b.gn[k] + j; if (nn < 0) nn = 0; j = nn - b.gn[k]; b.gn[k] = nn; ix = j * nx; iy = j * ny; b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (rx * iy - ry * ix);
  }
}
function quicaGrade() { for (let q = 0; q < _ng; q++) { const g = _gc[q], b = g.b, k = g.k; if (g.e <= 0 || g.vn0 > -34 || b.gn[k] <= 0) continue; const vn = (b.vx - b.w * g.ry) * g.nx + (b.vy + b.w * g.rx) * g.ny; let j = -g.mn * (vn + Math.max(g.vn0 * g.e, -620)); const nn = Math.max(0, b.gn[k] + j); j = nn - b.gn[k]; b.gn[k] = nn; const ix = j * g.nx, iy = j * g.ny; b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (g.rx * iy - g.ry * ix); } }

/* ---------- juntas ---------- */
const MUNDO = { id: 0, x: 0, y: 0, a: 0, c: 1, s: 0, vx: 0, vy: 0, w: 0, im: 0, iI: 0, juntas: [] };
/* pino: prende dois corpos num ponto; pode ter limite de angulo e um "musculo" que puxa para um angulo alvo */
class Pino {
  constructor(a, b, x, y, op = {}) { // x,y no mundo
    this.a = a; this.b = b; const A = paraLocal(a, x, y), B = paraLocal(b, x, y); this.ax = A[0]; this.ay = A[1]; this.bx = B[0]; this.by = B[1]; this.ref = op.ref !== undefined ? op.ref : b.a - a.a;
    this.lo = op.lo === undefined ? -1e9 : op.lo; this.hi = op.hi === undefined ? 1e9 : op.hi; this.alvo = 0; this.hz = op.hz || 0; this.z = op.z === undefined ? 1 : op.z; this.tmax = op.tmax || 0; this.motor = op.motor; // motor: velocidade angular fixa
    this.jx = 0; this.jy = 0; this.jm = 0; this.jl = 0; this.jh = 0; this.forca = 0; this.quebra = op.quebra || Infinity; this.rigida = op.rigida || 60; this.nome = op.nome || ''; this.viva = true; entraJunta(this);
  }
  prep(h) {
    const a = this.a, b = this.b; const rax = this.rax = a.c * this.ax - a.s * this.ay, ray = this.ray = a.s * this.ax + a.c * this.ay, rbx = this.rbx = b.c * this.bx - b.s * this.by, rby = this.rby = b.s * this.bx + b.c * this.by;
    this.cx = b.x + rbx - a.x - rax; this.cy = b.y + rby - a.y - ray; const im = a.im + b.im, k11 = im + a.iI * ray * ray + b.iI * rby * rby, k12 = -a.iI * rax * ray - b.iI * rbx * rby, k22 = im + a.iI * rax * rax + b.iI * rbx * rbx, det = 1 / (k11 * k22 - k12 * k12 || 1); this.i11 = k22 * det; this.i12 = -k12 * det; this.i22 = k11 * det;
    this.ma = a.iI + b.iI > 0 ? 1 / (a.iI + b.iI) : 0; this.ang = b.a - a.a - this.ref; this.h = h; macio(this.rigida, 2, h, MT); this.sb = MT[0]; this.sm = MT[1]; this.si = MT[2];
    if (this.hz > 0) { macio(this.hz, this.z, h, MT); this.mb = MT[0]; this.mm = MT[1]; this.mi = MT[2]; } else this.jm = 0; if (this.motor === undefined && !this.hz) this.jm = 0;
    const jx = this.jx, jy = this.jy, jt = this.jm + this.jl - this.jh; a.vx -= a.im * jx; a.vy -= a.im * jy; a.w -= a.iI * (rax * jy - ray * jx + jt); b.vx += b.im * jx; b.vy += b.im * jy; b.w += b.iI * (rbx * jy - rby * jx + jt);
  }
  resolve(bias) {
    const a = this.a, b = this.b, h = this.h;
    if (this.motor !== undefined) { let j = -this.ma * (b.w - a.w - this.motor), n = lim(this.jm + j, -this.tmax * h, this.tmax * h); j = n - this.jm; this.jm = n; a.w -= a.iI * j; b.w += b.iI * j; }
    else if (this.hz > 0) { const C = this.ang - this.alvo; let j = -this.ma * this.mm * (b.w - a.w + this.mb * C) - this.mi * this.jm, n = lim(this.jm + j, -this.tmax * h, this.tmax * h); j = n - this.jm; this.jm = n; a.w -= a.iI * j; b.w += b.iI * j; }
    if (this.lo > -1e8) {
      let C = this.ang - this.lo, bi = 0, ms = 1, is = 0; if (C > 0) bi = C / h; else if (bias) { bi = this.sb * C; ms = this.sm; is = this.si; } let j = -this.ma * ms * (b.w - a.w + bi) - is * this.jl, n = Math.max(0, this.jl + j); j = n - this.jl; this.jl = n; a.w -= a.iI * j; b.w += b.iI * j;
      C = this.hi - this.ang; bi = 0; ms = 1; is = 0; if (C > 0) bi = C / h; else if (bias) { bi = this.sb * C; ms = this.sm; is = this.si; } j = -this.ma * ms * (a.w - b.w + bi) - is * this.jh; n = Math.max(0, this.jh + j); j = n - this.jh; this.jh = n; a.w += a.iI * j; b.w -= b.iI * j;
    }
    const dx = b.vx - b.w * this.rby - a.vx + a.w * this.ray + (bias ? this.sb * this.cx : 0), dy = b.vy + b.w * this.rbx - a.vy - a.w * this.rax + (bias ? this.sb * this.cy : 0), ms = bias ? this.sm : 1, is = bias ? this.si : 0;
    const ix = -ms * (this.i11 * dx + this.i12 * dy) - is * this.jx, iy = -ms * (this.i12 * dx + this.i22 * dy) - is * this.jy; this.jx += ix; this.jy += iy;
    a.vx -= a.im * ix; a.vy -= a.im * iy; a.w -= a.iI * (this.rax * iy - this.ray * ix); b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (this.rbx * iy - this.rby * ix);
  }
  fim() { const f = Math.hypot(this.jx, this.jy) / this.h; if (f > this.forca) this.forca = f; }
}
/* linha: corda (so puxa), mola ou vara entre dois pontos */
class Linha {
  constructor(a, ax, ay, b, bx, by, op = {}) {
    this.a = a; this.b = b; const A = paraLocal(a, ax, ay), B = paraLocal(b, bx, by); this.ax = A[0]; this.ay = A[1]; this.bx = B[0]; this.by = B[1]; this.comp = op.comp !== undefined ? op.comp : Math.hypot(bx - ax, by - ay); this.tipo = op.tipo || 'corda'; this.hz = op.hz || 0; this.z = op.z === undefined ? .5 : op.z; this.j = 0; this.forca = 0; this.quebra = op.quebra || Infinity; this.cor = op.cor; this.viva = true; this.nome = op.nome || ''; this.fmax = op.fmax || 1e12; entraJunta(this);
  }
  prep(h) {
    const a = this.a, b = this.b, rax = this.rax = a.c * this.ax - a.s * this.ay, ray = this.ray = a.s * this.ax + a.c * this.ay, rbx = this.rbx = b.c * this.bx - b.s * this.by, rby = this.rby = b.s * this.bx + b.c * this.by; let dx = b.x + rbx - a.x - rax, dy = b.y + rby - a.y - ray, l = Math.hypot(dx, dy); if (l < 1e-4) { dx = 0; dy = 1; l = 1e-4; } else { dx /= l; dy /= l; }
    this.nx = dx; this.ny = dy; this.C = l - this.comp; const ca = rax * dy - ray * dx, cb = rbx * dy - rby * dx, k = a.im + b.im + a.iI * ca * ca + b.iI * cb * cb; this.m = k > 0 ? 1 / k : 0; this.h = h; macio(this.hz || 50, this.hz ? this.z : 2, h, MT); this.sb = MT[0]; this.sm = MT[1]; this.si = MT[2]; if (this.tipo === 'corda' && this.C < 0) this.j = 0; this.aplica(this.j);
  }
  aplica(j) { const a = this.a, b = this.b, ix = j * this.nx, iy = j * this.ny; a.vx -= a.im * ix; a.vy -= a.im * iy; a.w -= a.iI * (this.rax * iy - this.ray * ix); b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (this.rbx * iy - this.rby * ix); }
  resolve(bias) {
    const a = this.a, b = this.b, vn = (b.vx - b.w * this.rby - a.vx + a.w * this.ray) * this.nx + (b.vy + b.w * this.rbx - a.vy - a.w * this.rax) * this.ny; let bi = 0, ms = 1, is = 0;
    if (this.tipo === 'corda' && this.C < 0) bi = this.C / this.h; else if (bias || this.hz) { bi = this.sb * this.C; ms = this.sm; is = this.si; }
    let j = -this.m * ms * (vn + bi) - is * this.j, n = this.j + j; const mx = this.fmax * this.h; if (this.tipo === 'corda' && n > 0) n = 0; if (n < -mx) n = -mx; else if (n > mx) n = mx; j = n - this.j; this.j = n; this.aplica(j);
  }
  fim() { const f = Math.abs(this.j) / this.h; if (f > this.forca) this.forca = f; }
}
/* puxao: leva um ponto do corpo ate um alvo (dedo, equilibrio, poder), com forca maxima */
class Puxao {
  constructor(b, x, y, op = {}) { this.a = MUNDO; this.b = b; const B = paraLocal(b, x, y); this.bx = B[0]; this.by = B[1]; this.tx = x; this.ty = y; this.hz = op.hz || 6; this.z = op.z === undefined ? .9 : op.z; this.fmax = op.fmax || 1e6; this.fx = op.fx === undefined ? 1 : op.fx; this.fy = op.fy === undefined ? 1 : op.fy; this.jx = 0; this.jy = 0; this.viva = true; this.forca = 0; this.quebra = Infinity; this.nome = op.nome || ''; entraJunta(this); }
  prep(h) {
    const b = this.b, rx = this.rx = b.c * this.bx - b.s * this.by, ry = this.ry = b.s * this.bx + b.c * this.by; this.cx = b.x + rx - this.tx; this.cy = b.y + ry - this.ty; const k11 = b.im + b.iI * ry * ry, k12 = -b.iI * rx * ry, k22 = b.im + b.iI * rx * rx, det = 1 / (k11 * k22 - k12 * k12 || 1); this.i11 = k22 * det; this.i12 = -k12 * det; this.i22 = k11 * det; this.h = h; macio(this.hz, this.z, h, MT); this.sb = MT[0]; this.sm = MT[1]; this.si = MT[2];
    b.vx += b.im * this.jx; b.vy += b.im * this.jy; b.w += b.iI * (rx * this.jy - ry * this.jx);
  }
  resolve() {
    const b = this.b, dx = (b.vx - b.w * this.ry + this.sb * this.cx) * this.fx, dy = (b.vy + b.w * this.rx + this.sb * this.cy) * this.fy; let nx = this.jx - this.sm * (this.i11 * dx + this.i12 * dy) - this.si * this.jx, ny = this.jy - this.sm * (this.i12 * dx + this.i22 * dy) - this.si * this.jy; if (!this.fx) nx = 0; if (!this.fy) ny = 0; const l = Math.hypot(nx, ny), mx = this.fmax * this.h; if (l > mx) { nx *= mx / l; ny *= mx / l; }
    const ix = nx - this.jx, iy = ny - this.jy; this.jx = nx; this.jy = ny; b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * (this.rx * iy - this.ry * ix);
  }
  fim() { const f = Math.hypot(this.jx, this.jy) / this.h; if (f > this.forca) this.forca = f; }
}
/* prumo: segura o angulo de um corpo em relacao ao mundo (deixa o tronco em pe) */
class Prumo {
  constructor(b, op = {}) { this.a = MUNDO; this.b = b; this.alvo = op.alvo || 0; this.hz = op.hz || 3; this.z = op.z === undefined ? 1 : op.z; this.tmax = op.tmax || 1e6; this.j = 0; this.viva = true; this.forca = 0; this.quebra = Infinity; this.nome = op.nome || ''; entraJunta(this); }
  prep(h) { const b = this.b; let d = b.a - this.alvo; d = Math.atan2(Math.sin(d), Math.cos(d)); this.C = d; this.h = h; macio(Math.max(.01, this.hz), this.z, h, MT); this.sb = MT[0]; this.sm = MT[1]; this.si = MT[2]; b.w += b.iI * this.j; }
  resolve() { const b = this.b; if (!b.iI) return; let j = -(this.sm / b.iI) * (b.w + this.sb * this.C) - this.si * this.j, n = lim(this.j + j, -this.tmax * this.h, this.tmax * this.h); j = n - this.j; this.j = n; b.w += b.iI * j; }
  fim() { }
}
function entraJunta(j) { juntas.push(j); if (j.a !== MUNDO) j.a.juntas.push(j); if (j.b !== MUNDO) j.b.juntas.push(j); }
function tiraJunta(j) { if (!j || !j.viva) return; j.viva = false; const k = juntas.indexOf(j); if (k >= 0) juntas.splice(k, 1); for (const b of [j.a, j.b]) { const q = b.juntas.indexOf(j); if (q >= 0) b.juntas.splice(q, 1); } if (j.aoSair) j.aoSair(j); }

/* ---------- coordenadas ---------- */
function paraLocal(b, x, y) { const dx = x - b.x, dy = y - b.y; return [b.c * dx + b.s * dy, -b.s * dx + b.c * dy]; }
function paraMundo(b, lx, ly) { return [b.x + b.c * lx - b.s * ly, b.y + b.s * lx + b.c * ly]; }
const velEm = (b, x, y) => [b.vx - b.w * (y - b.y), b.vy + b.w * (x - b.x)];
function empurra(b, x, y, ix, iy) { if (!b.im) return; b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.iI * ((x - b.x) * iy - (y - b.y) * ix); b.dorme = 0; }

/* ---------- o passo ---------- */
function passoFisica(dt) {
  if (dt <= 0) return; const sub = Math.max(SUB, Math.ceil(dt * 60 * SUB)), h = dt / sub, ih = 1 / h, g = GRAV * clima.g;
  macio(Math.min(30, .25 / h), 10, h, MC); acharPares();
  for (const b of corpos) { b.batidaV = 0; b.jmax = 0; b.va = Math.abs(b.vx) + Math.abs(b.vy); } for (const j of juntas) j.forca = 0;
  const am = 1 / (1 + h * .12), aw = 1 / (1 + h * .6);
  for (let s = 0; s < sub; s++) {
    for (let i = 0; i < corpos.length; i++) {
      const b = corpos[i]; if (b.im) { b.vx = (b.vx + h * b.im * b.fx) * am; b.vy = (b.vy + h * (b.im * b.fy + g * b.peso)) * am; b.w = (b.w + h * b.iI * b.tq) * aw; const v = b.vx * b.vx + b.vy * b.vy; if (v > VELMAX * VELMAX) { const k = VELMAX / Math.sqrt(v); b.vx *= k; b.vy *= k; } if (b.w > 45) b.w = 45; else if (b.w < -45) b.w = -45; if (!(v < 1e12)) { b.vx = b.vy = b.w = 0; } }
      for (let f = 0; f < b.formas.length; f++) b.formas[f].mover(b);
    }
    for (let i = 0; i < listaPares.length; i++) { const p = listaPares[i]; if (p.desliga > 0) { p.n = 0; continue; } colide(p); if (p.nova) amacia(p, h); if (p.n) preparaPar(p); }
    _ng = 0; for (let i = 0; i < corpos.length; i++) { const b = corpos[i]; if (b.im && !b.semMundo) contatosGrade(b); }
    for (let i = 0; i < juntas.length; i++) juntas[i].prep(h);
    for (let it = 0; it < 3; it++) { for (let i = 0; i < juntas.length; i++) juntas[i].resolve(true); for (let i = 0; i < listaPares.length; i++) if (listaPares[i].n) resolvePar(listaPares[i], true, ih); resolveGrade(true); }
    for (let i = 0; i < corpos.length; i++) { const b = corpos[i]; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.c = Math.cos(b.a); b.s = Math.sin(b.a); }
    for (let i = 0; i < juntas.length; i++) juntas[i].resolve(false); for (let i = 0; i < listaPares.length; i++) if (listaPares[i].n) resolvePar(listaPares[i], false, ih); resolveGrade(false);
    for (let i = 0; i < listaPares.length; i++) { const p = listaPares[i]; if (p.n) quicaPar(p); } quicaGrade();
    for (let i = 0; i < listaPares.length; i++) { const p = listaPares[i]; let f = 0; for (let k = 0; k < p.n; k++) f += p.p[k].jn; f *= ih; if (f > p.forca) { p.forca = f; if (p.n) { p.cx = p.p[0].x; p.cy = p.p[0].y; } } p.tocava = p.n > 0; if (p.desliga > 0) p.desliga -= h; if (f > p.a.jmax) p.a.jmax = f; if (f > p.b.jmax) p.b.jmax = f; }
    for (let i = 0; i < juntas.length; i++) juntas[i].fim();
  }
  for (let i = 0; i < corpos.length; i++) { const b = corpos[i]; b.fx = b.fy = b.tq = 0; if (b.x < -200 || b.x > W + 200 || b.y < -400 || b.y > H + 200 || b.x !== b.x) { b.morto = true; } }
  for (let i = juntas.length - 1; i >= 0; i--) { // passou do limite: rompe (as do boneco precisam de um puxao de verdade, nao de um tranco so)
    const j = juntas[i]; if (!j) continue; if (j.forca <= j.quebra) { if (j.cansa) j.cansa *= .7; continue; }
    if (j.folga) { j.cansa = (j.cansa || 0) + j.forca / j.quebra; if (j.cansa < 3) continue; } if (j.aoQuebrar) j.aoQuebrar(j); else tiraJunta(j);
  }
}
