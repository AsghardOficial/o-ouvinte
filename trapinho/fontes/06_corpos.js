/* ============================================================================
   06_corpos: cada corpo e feito de pixels com material proprio. Da para furar,
   cortar em dois, amassar, queimar pixel por pixel, molhar, congelar, derreter,
   corroer e dar choque. O corpo desloca a agua e boia ou afunda pelo peso real.
   ========================================================================== */
const PXD = new Float32Array(32), PXVIDA = new Float32Array(32), PXFLA = new Float32Array(32), PXIG = new Float32Array(32).fill(1e9), PXQ = new Uint16Array(32), PXAC = new Float32Array(32), PXEL = new Uint8Array(32), PXCD = new Float32Array(32), PXFUN = new Float32Array(32).fill(1e9), PXVIRA = new Uint8Array(32), PXFRA = new Uint8Array(32), PXCHUPA = new Float32Array(32), PXAT = new Float32Array(32), PXPU = new Float32Array(32), PXSOM = [];
let _npx = 1;
function px(f) { const i = _npx++; PXD[i] = f.d; PXVIDA[i] = f.vida || 20; PXFLA[i] = f.fla || 0; if (f.fla) PXIG[i] = f.ig || 240; PXQ[i] = f.q || 100; PXAC[i] = f.ac || 0; PXEL[i] = f.el ? 1 : 0; PXCD[i] = f.cd || .02; if (f.fun) PXFUN[i] = f.fun; PXVIRA[i] = f.vira || 0; PXFRA[i] = f.fra ? 1 : 0; PXCHUPA[i] = f.chupa || 0; PXAT[i] = f.at === undefined ? .7 : f.at; PXPU[i] = f.pu || 0; PXSOM[i] = f.som || 'pano'; return i; }
const X_PANO = px({ d: .42, vida: 34, fla: .3, ig: 235, q: 90, ac: .3, chupa: 1, at: .85, pu: .02, som: 'pano' }),
  X_RECHEIO = px({ d: .26, vida: 16, fla: .5, ig: 215, q: 40, ac: .4, chupa: 1, at: .9, som: 'pano' }),
  X_OSSO = px({ d: .7, vida: 70, fla: .05, ig: 300, q: 260, ac: .06, at: .6, som: 'madeira' }),
  X_MADEIRA = px({ d: .62, vida: 70, fla: .06, ig: 290, q: 260, ac: .08, at: .6, pu: .12, som: 'madeira' }),
  X_METAL = px({ d: 4.6, vida: 480, ac: .02, el: 1, cd: .3, fun: 1500, vira: METALIQ, at: .45, pu: .14, som: 'metal' }),
  X_BORRACHA = px({ d: 1.05, vida: 170, fla: .02, ig: 380, q: 360, ac: .02, at: 1.05, pu: .72, som: 'borracha' }),
  X_VIDRO = px({ d: 2.3, vida: 12, fra: 1, at: .35, pu: .1, som: 'vidro', vira: CACOS }),
  X_PEDRA = px({ d: 2.6, vida: 260, ac: .03, at: .8, pu: .05, som: 'pedra' }),
  X_PLAST = px({ d: .94, vida: 60, fla: .08, ig: 300, q: 150, ac: .03, at: .5, pu: .3, som: 'plastico' }),
  X_PAPEL = px({ d: .5, vida: 12, fla: .8, ig: 230, q: 26, ac: .5, chupa: .6, at: .6, som: 'pano' }),
  X_PALHA = px({ d: .24, vida: 16, fla: .95, ig: 210, q: 34, ac: .4, chupa: .4, at: .9, som: 'pano' }),
  X_NEVE = px({ d: .42, vida: 14, fun: 1.5, vira: AGUA, fra: 1, at: .4, som: 'neve' }),
  X_LOUCA = px({ d: 2, vida: 26, fra: 1, at: .4, pu: .08, som: 'vidro', vira: CACOS }),
  X_GELATINA = px({ d: 1.01, vida: 60, fun: 62, vira: MEL, ac: .2, at: .8, pu: .82, som: 'gosma' }),
  X_LINHA = px({ d: .36, vida: 12, fla: .8, ig: 215, q: 30, ac: .5, chupa: 1, at: .8, som: 'pano' }),
  X_CERA = px({ d: .9, vida: 34, fun: 58, vira: CERALIQ, fla: .04, ig: 260, q: 160, ac: .04, at: .5, som: 'plastico' }),
  X_GELO = px({ d: .92, vida: 24, fun: 1.5, vira: AGUA, fra: 1, at: .03, som: 'vidro' }),
  X_BALAO = px({ d: .05, vida: 2, fla: .6, ig: 160, q: 6, ac: .6, at: .5, pu: .6, som: 'balao' }),
  X_COURO = px({ d: .86, vida: 110, fla: .05, ig: 300, q: 200, ac: .1, chupa: .2, at: .9, pu: .2, som: 'pano' }),
  X_CARVAO = px({ d: .3, vida: 5, vira: CINZA, ac: .1, at: .8, som: 'pano' }),
  X_CHUMBO = px({ d: 8, vida: 900, el: 1, cd: .3, fun: 1500, vira: METALIQ, ac: .01, at: .6, pu: .03, som: 'metal' }),
  X_BOTAO = px({ d: 1.1, vida: 120, ac: .02, at: .5, pu: .3, som: 'plastico' }),
  X_GESSO = px({ d: 1.6, vida: 60, fra: 1, ac: .1, at: .8, som: 'pedra' }),
  X_PELE = px({ d: .7, vida: 34, fla: .24, ig: 240, q: 120, ac: .3, chupa: .3, at: .85, pu: .03, som: 'pano' }),
  X_MIOLO = px({ d: .74, vida: 18, fla: .1, ig: 260, q: 60, ac: .4, chupa: .2, at: .9, som: 'gosma' });

/* casca convexa de um retangulo do desenho; devolve [pontos, area, quantos pixels] */
function casca(pm, bw, x0, y0, x1, y1, maxV) {
  const pts = []; let cont = 0;
  for (let y = y0; y < y1; y++) { let a = -1, b = -1; for (let x = x0; x < x1; x++) if (pm[y * bw + x]) { if (a < 0) a = x; b = x; cont++; } if (a >= 0) pts.push([a, y], [b + 1, y], [a, y + 1], [b + 1, y + 1]); }
  if (!cont) return null; pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const vira = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), H1 = [];
  for (const p of pts) { while (H1.length > 1 && vira(H1[H1.length - 2], H1[H1.length - 1], p) <= 0) H1.pop(); H1.push(p); } const m = H1.length + 1;
  for (let i = pts.length - 2; i >= 0; i--) { const p = pts[i]; while (H1.length >= m && vira(H1[H1.length - 2], H1[H1.length - 1], p) <= 0) H1.pop(); H1.push(p); } H1.pop();
  while (H1.length > maxV) { let k = 0, me = 1e9; for (let i = 0; i < H1.length; i++) { const a = Math.abs(vira(H1[(i + H1.length - 1) % H1.length], H1[i], H1[(i + 1) % H1.length])); if (a < me) { me = a; k = i; } } H1.splice(k, 1); }
  let ar = 0; for (let i = 0; i < H1.length; i++) { const a = H1[i], b = H1[(i + 1) % H1.length]; ar += a[0] * b[1] - a[1] * b[0]; } return [H1, Math.abs(ar) / 2, cont];
}
/* divide um desenho concavo (martelo, cadeira) em poucos pedacos convexos */
function pedacos(pm, bw, x0, y0, x1, y1, nivel, maxV, saida) {
  const c = casca(pm, bw, x0, y0, x1, y1, maxV); if (!c) return;
  if (nivel > 0 && c[1] > c[2] * 1.32 && c[2] > 24) {
    let me = c[1] * .86, corte = null; const lx = x1 - x0, ly = y1 - y0;
    for (let k = 1; k < 8; k++) { const x = x0 + ((lx * k / 8) | 0); if (x > x0 && x < x1) { const a = casca(pm, bw, x0, y0, x, y1, maxV), b = casca(pm, bw, x, y0, x1, y1, maxV), t = (a ? a[1] : 0) + (b ? b[1] : 0); if (t < me) { me = t; corte = [0, x]; } } const y = y0 + ((ly * k / 8) | 0); if (y > y0 && y < y1) { const a = casca(pm, bw, x0, y0, x1, y, maxV), b = casca(pm, bw, x0, y, x1, y1, maxV), t = (a ? a[1] : 0) + (b ? b[1] : 0); if (t < me) { me = t; corte = [1, y]; } } }
    if (corte) { if (corte[0]) { pedacos(pm, bw, x0, y0, x1, corte[1], nivel - 1, maxV, saida); pedacos(pm, bw, x0, corte[1], x1, y1, nivel - 1, maxV, saida); } else { pedacos(pm, bw, x0, y0, corte[1], y1, nivel - 1, maxV, saida); pedacos(pm, bw, corte[1], y0, x1, y1, nivel - 1, maxV, saida); } return; }
  }
  if (c[1] > 1.5) saida.push(c[0]);
}

class Corpo {
  constructor(w, h, pm, pc, op = {}) {
    this.id = ++_idCorpo; this.bw = w; this.bh = h; this.pm = pm; this.pc = pc; this.pq = new Uint16Array(w * h); this.pv = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) this.pv[i] = PXVIDA[pm[i]];
    this.x = op.x || 0; this.y = op.y || 0; this.a = op.a || 0; this.c = Math.cos(this.a); this.s = Math.sin(this.a); this.vx = op.vx || 0; this.vy = op.vy || 0; this.w = op.w || 0; this.fx = this.fy = this.tq = 0;
    this.ox = w / 2; this.oy = h / 2; this.m = 1; this.im = 1; this.I = 1; this.iI = 1; this.formas = []; this.per = new Float32Array(0); this.pern = this.per; this.gn = this.per; this.gt = this.per; this.raio = 1; this.area = 0;
    this.grupo = op.grupo || 0; this.z = op.z || 0; this.fixo = !!op.fixo; this.peso = op.peso === undefined ? 1 : op.peso; this.verts = op.verts || 8; this.niveis = op.niveis === undefined ? 2 : op.niveis; this.semMundo = !!op.semMundo; this.fantasma = !!op.fantasma;
    this.temp = op.temp !== undefined ? op.temp : clima.temp; this.umid = 0; this.nq = 0; this.choq = 0; this.gelo = 0; this.juntas = []; this.sujo = false; this.morto = false; this.vida = op.vida || Infinity; this.item = op.item || null; this.boneco = null; this.ignora = null; this.atrFixo = op.atrito; this.pulaFixo = op.pula;
    this.batidaV = 0; this.batidaX = 0; this.batidaY = 0; this.batidaM = 0; this.batidaNX = 0; this.batidaNY = 0; this.jmax = 0; this.noChao = false; this.subm = 0; this.nivelAgua = 1e9; this.corAgua = 0; this.idade = 0; this.bx0 = this.bx1 = this.by0 = this.by1 = 0;
    this.monta(true); if (!op.fora) corpos.push(this);
  }
  /* recalcula massa, centro, giro e contorno a partir dos pixels que sobraram */
  monta(primeira) {
    const { bw, bh, pm } = this; let M = 0, sx = 0, sy = 0, n = 0, at = 0, pu = 0, el = 0, ch = 0; const um = 1 + this.umid * .95;
    for (let y = 0, i = 0; y < bh; y++) for (let x = 0; x < bw; x++, i++) { const p = pm[i]; if (!p) continue; const d = PXD[p] * (PXCHUPA[p] ? 1 + (um - 1) * PXCHUPA[p] : 1); M += d; sx += d * (x + .5); sy += d * (y + .5); at += PXAT[p]; pu += PXPU[p]; el += PXEL[p]; ch += PXCHUPA[p]; n++; }
    this.area = n; if (!n) { this.morto = true; this.formas = []; return; }
    const nx = sx / M, ny = sy / M, dx = nx - this.ox, dy = ny - this.oy;
    if (primeira) { if (!this._pos) { this._pos = 1; } } else { this.x += this.c * dx - this.s * dy; this.y += this.s * dx + this.c * dy; this.vx -= this.w * (this.s * dx + this.c * dy); this.vy += this.w * (this.c * dx - this.s * dy); }
    for (const j of this.juntas) { if (j.a === this && j.ax !== undefined) { j.ax -= dx; j.ay -= dy; } if (j.b === this) { j.bx -= dx; j.by -= dy; } }
    this.ox = nx; this.oy = ny; let I = 0; for (let y = 0, i = 0; y < bh; y++) for (let x = 0; x < bw; x++, i++) { const p = pm[i]; if (p) I += PXD[p] * (PXCHUPA[p] ? 1 + (um - 1) * PXCHUPA[p] : 1) * ((x + .5 - nx) * (x + .5 - nx) + (y + .5 - ny) * (y + .5 - ny) + .17); }
    this.m = M; this.I = I; this.im = this.fixo ? 0 : 1 / M; this.iI = this.fixo || this.semGiro ? 0 : 1 / I; this.atrito = this.atrFixo !== undefined ? this.atrFixo : at / n; this.pula = this.pulaFixo !== undefined ? this.pulaFixo : pu / n; this.eletrico = el > n * .3; this.chupa = ch / n;
    const L = []; pedacos(pm, bw, 0, 0, bw, bh, this.niveis, this.verts, L); this.formas = L.slice(0, 8).map(h => { const v = []; for (const p of h) v.push(p[0] - nx, p[1] - ny); return new Forma(v); });
    const pts = [], nor = []; let r = 0; const passo = n > 900 ? 6 : n > 300 ? 4.5 : 3.4;
    for (const f of this.formas) for (let i = 0; i < f.n; i++) { const j = (i + 1) % f.n, l = Math.hypot(f.lx[j] - f.lx[i], f.ly[j] - f.ly[i]), q = Math.max(1, Math.min(9, Math.round(l / passo))); r = Math.max(r, Math.hypot(f.lx[i], f.ly[i])); for (let k = 0; k < q && pts.length < 88; k++) { pts.push(lerp(f.lx[i], f.lx[j], k / q), lerp(f.ly[i], f.ly[j], k / q)); let ax = f.nx[i], ay = f.ny[i]; if (!k) { const h = (i + f.n - 1) % f.n; ax += f.nx[h]; ay += f.ny[h]; const g = Math.hypot(ax, ay) || 1; ax /= g; ay /= g; } nor.push(ax, ay); } }
    this.per = new Float32Array(pts); this.pern = new Float32Array(nor); this.gn = new Float32Array(pts.length >> 1); this.gt = new Float32Array(pts.length >> 1); this.raio = r + .5; for (const f of this.formas) f.mover(this);
    if (this.boneco || this.item) avisar('montou', this);
  }
}
function tiraCorpo(b) { b.morto = true; for (let k = b.juntas.length - 1; k >= 0; k--) tiraJunta(b.juntas[k]); const i = corpos.indexOf(b); if (i >= 0) corpos.splice(i, 1); avisar('corpoSaiu', b); }
/* cria um corpo com o desenho (sprite) pronto: {w,h,pm,pc} */
function corpoDe(sp, x, y, op = {}) { const b = new Corpo(sp.w, sp.h, sp.pm.slice(), sp.pc.slice(), Object.assign({ x, y }, op)); return b; }

/* ---------- pixel do corpo num ponto do mundo ---------- */
function pixelEm(b, x, y) { const dx = x - b.x, dy = y - b.y, u = Math.floor(b.c * dx + b.s * dy + b.ox), v = Math.floor(-b.s * dx + b.c * dy + b.oy); return u < 0 || v < 0 || u >= b.bw || v >= b.bh ? -1 : v * b.bw + u; }
function pixelPerto(b, x, y, r = 3) { let i = pixelEm(b, x, y); if (i >= 0 && b.pm[i]) return i; for (let k = 1; k <= r * 8; k++) { const a = k * 2.4, d = 1 + k / 8; i = pixelEm(b, x + Math.cos(a) * d, y + Math.sin(a) * d); if (i >= 0 && b.pm[i]) return i; } return -1; }
function lugarDoPixel(b, i) { const u = i % b.bw + .5 - b.ox, v = ((i / b.bw) | 0) + .5 - b.oy; return [b.x + b.c * u - b.s * v, b.y + b.s * u + b.c * v]; }

/* ---------- carimbo: marca onde cada corpo esta e desenha na camada ---------- */
let camada = new Uint32Array(N); const _desloca = []; let ordem = [];
const queimam = []; // onde ha pixel de corpo pegando fogo (vira labareda na tela)
function carimba() {
  corpoEm.fill(0); queimam.length = 0; _desloca.length = 0; ordem.length = 0; for (let i = 0; i < corpos.length; i++) ordem.push(i); ordem.sort((p, q) => corpos[p].z - corpos[q].z || p - q);
  for (const idx of ordem) {
    const b = corpos[idx]; if (b.escondido) continue; const { c, s, bw, bh, pm } = b, pc = b.pcVista || b.pc, X = b.x, Y = b.y, ox = b.ox, oy = b.oy;
    const ax = -ox, bx = bw - ox, ay = -oy, by = bh - oy; const ya = Math.min(s * ax + c * ay, s * bx + c * ay, s * ax + c * by, s * bx + c * by) + Y, yb = Math.max(s * ax + c * ay, s * bx + c * ay, s * ax + c * by, s * bx + c * by) + Y, xa = Math.min(c * ax - s * ay, c * bx - s * ay, c * ax - s * by, c * bx - s * by) + X, xb = Math.max(c * ax - s * ay, c * bx - s * ay, c * ax - s * by, c * bx - s * by) + X;
    const y0 = Math.max(1, Math.floor(ya)), y1 = Math.min(H - 2, Math.ceil(yb)), X0 = Math.max(1, Math.floor(xa)), X1 = Math.min(W - 2, Math.ceil(xb)); if (Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.w) * 8 > 3) acordaArea(X0 - 2, y0 - 2, X1 + 2, y1 + 2);
    const quente = b.temp > 480 && b.eletrico ? lim((b.temp - 480) / 1000, 0, 1) : 0, frio = b.gelo > .05 ? b.gelo : 0, molha = b.umid > .1 ? b.umid * 60 : 0, raioX = b.choq > 0 && (cena.quadro & 4), sombra = b.fantasma ? 0 : 1, tinge = quente || frio || molha || raioX || b.nivelAgua < yb || b.brilho;
    for (let y = y0; y <= y1; y++) {
      const dy = y + .5 - Y; let u0 = c * (X0 + .5 - X) + s * dy + ox, v0 = -s * (X0 + .5 - X) + c * dy + oy, lo = 0, hi = X1 - X0; // recorta a linha
      if (c > 1e-6) { lo = Math.max(lo, -u0 / c); hi = Math.min(hi, (bw - u0) / c); } else if (c < -1e-6) { lo = Math.max(lo, (bw - u0) / c); hi = Math.min(hi, -u0 / c); } else if (u0 < 0 || u0 >= bw) continue;
      if (s > 1e-6) { lo = Math.max(lo, (v0 - bh) / s); hi = Math.min(hi, v0 / s); } else if (s < -1e-6) { lo = Math.max(lo, v0 / s); hi = Math.min(hi, (v0 - bh) / s); } else if (v0 < 0 || v0 >= bh) continue;
      lo = Math.max(0, Math.floor(lo)); hi = Math.min(X1 - X0, Math.ceil(hi)); u0 += c * lo; v0 -= s * lo; let i = y * W + X0 + lo;
      for (let k = lo; k <= hi; k++, i++, u0 += c, v0 -= s) {
        const u = Math.floor(u0), v = Math.floor(v0); if (u < 0 || v < 0 || u >= bw || v >= bh) continue; const q = v * bw + u, p = pm[q]; if (!p) continue;
        let cor = pc[q];
        if (tinge) {
          if (raioX && b.boneco) cor = p === X_OSSO || p === X_METAL || b.di && b.di[q] === X_OSSO ? 0x00ffffff : 0x00301018; else {
            if (frio) cor = mix(cor, 0xfff8dcae, (frio * 170) | 0); if (molha) cor = mix(cor, 0xff4a3020, molha | 0); if (quente) cor = meiaLuz(mix(cor, COR_BRASA[(quente * 63) | 0], 60 + ((quente * 190) | 0)), 255 - ((quente * 235) | 0));
            if (y > b.nivelAgua && b.corAgua) cor = mix(cor, b.corAgua, 72); if (b.brilho) cor = meiaLuz(cor, 255 - b.brilho);
          }
        }
        if (b.pq[q]) { cor = ((cena.quadro >> 3) + q * 3) % 7 < 2 ? COR_FOGO[18 + ((q * 7 + (cena.quadro >> 1)) & 15)] : mix(cor, 0xff141a2a, 120); queimam.push(i); }
        camada[i] = cor; if (sombra) { corpoEm[i] = idx + 1; const m = mat[i]; if (m && !b.semMundo) { const t = TIPO[m]; if (t === T_LIQ || t === T_PO) _desloca.push(i); } } else if (!corpoEm[i]) corpoEm[i] = -1 - idx;
      }
    }
  }
}
/* o corpo entrou na agua ou na areia: o que estava ali tem que ir para algum lugar */
function deslocaCelulas() {
  for (let q = 0; q < _desloca.length; q++) {
    const i = _desloca[q], m = mat[i], t = TIPO[m]; if (t !== T_LIQ && t !== T_PO) continue; const id = corpoEm[i]; if (id <= 0) continue; const b = corpos[id - 1], x = i % W, y = (i / W) | 0, ve = velEm(b, x, y), v = Math.abs(ve[0]) + Math.abs(ve[1]); acorda(i);
    const s = x < b.x ? -1 : 1; let achou = -1;
    for (let lado = 0; lado < 2 && achou < 0; lado++) { const d = lado ? -s : s; let j = i, longe = m === LAVA ? ri(26) : 0, bom = -1; // a lava empurrada se espalha pela superficie (na agua isso atrapalha o empuxo)
      for (let k = 0; k < 60; k++) { j += d; if (TIPO[mat[j]] === T_SOLIDO) { if (bom < 0) break; j = bom; longe = 0; } else if (corpoEm[j] > 0) { if (bom < 0) { if (k > 34) break; continue; } j = bom; longe = 0; } else if (livre(j)) { achou = j; break; } if (TIPO[mat[j]] === T_LIQ || (t === T_PO && k < 10)) { bom = j; if (longe-- > 0) continue; let u = j, n = t === T_LIQ ? 90 : 12; while (n-- > 0 && u > W) { u -= W; if (livre(u)) { achou = u; break; } if (TIPO[mat[u]] === T_SOLIDO || corpoEm[u] > 0) break; } if (achou >= 0) break; } } }
    if (achou < 0) continue;
    if (v > 95 && rnd() < .5 && pN < PMAX - 200) { // entrou depressa: espirra a partir da superficie
      const ax = achou % W, ay = (achou / W) | 0, l = Math.hypot(ax - b.x, ay - b.y) || 1; goteja(ax, ay, ve[0] * .3 + (ax - b.x) / l * v * .4 + rs(26), -v * rr(.15, .55), m, tem[i], pig[i]); tira(i);
    } else { vel[i] = 0; troca(i, achou); }
  }
}

/* boneco tem duas camadas: a de fora (pano, lata...) e o que tem dentro. Machucou, a de dentro aparece */
function abrePixel(b, i) { if (!b.di || !b.di[i] || !b.pm[i]) return; b.pm[i] = b.di[i]; b.pc[i] = b.dc[i]; b.pv[i] = PXVIDA[b.di[i]]; b.di[i] = 0; b.sujo2 = true; if (b.pq[i]) { b.pq[i] = 0; b.nq--; } }
/* ---------- soltar pixels ---------- */
function soltaPixel(b, i, vx, vy, modo) { // o pixel vira particula ou quadradinho
  const p = b.pm[i]; if (!p) return; const l = lugarDoPixel(b, i), x = l[0], y = l[1], cor = b.pc[i];
  if (b.di && b.di[i] && modo !== 'tudo' && modo !== 'some') { abrePixel(b, i); if (rnd() < .3) solta(P_DETRITO, x, y, vx * .6 + rs(60), vy * .6 - rnd() * 60, cor, 50 + ri(70)); return; }
  if (b.di) b.di[i] = 0; b.pm[i] = 0; if (b.pq[i]) { b.pq[i] = 0; b.nq--; } b.sujo = true;
  if (modo === 'some') return;
  if (p === X_MIOLO) { if (rnd() < .5) goteja(x, y, vx * .6 + rs(60), vy * .6 - rnd() * 70, TINTA); return; }
  if (p === X_RECHEIO || ((p === X_PANO || p === X_LINHA) && rnd() < .35)) { if (rnd() < .6) solta(P_FELPA, x, y, vx * .5 + rs(50), vy * .5 - rnd() * 50, p === X_RECHEIO ? um(_felpas) : cor, 100 + ri(120)); }
  else if (PXVIRA[p] && (PXFRA[p] || p === X_CARVAO) && rnd() < .55) goteja(x, y, vx + rs(60), vy - rnd() * 60, PXVIRA[p]);
  else if (rnd() < .7) solta(P_DETRITO, x, y, vx + rs(70), vy - rnd() * 80, cor, 80 + ri(120));
}
function fura(b, x, y, r, vx = 0, vy = 0, op = {}) { // arranca pixels num raio (mundo); peca de maquina (blindado) nao quebra
  if (b.blindado) return 0;
  const dx = x - b.x, dy = y - b.y, u = b.c * dx + b.s * dy + b.ox, v = -b.s * dx + b.c * dy + b.oy; let n = 0;
  for (let yy = Math.max(0, Math.floor(v - r)); yy <= Math.min(b.bh - 1, Math.ceil(v + r)); yy++) for (let xx = Math.max(0, Math.floor(u - r)); xx <= Math.min(b.bw - 1, Math.ceil(u + r)); xx++) {
    const i = yy * b.bw + xx, p = b.pm[i]; if (!p) continue; const d = Math.hypot(xx + .5 - u, yy + .5 - v); if (d > r + .3) continue;
    if (op.dano) { b.pv[i] -= op.dano * (1 - d / (r + 1) * .6); if (b.pv[i] > 0) { if (!op.limpo) b.pc[i] = mix(b.pc[i], 0xff241a3a, 26); continue; } }
    if (b.di && b.di[i] && !op.dano && d < r * .62) soltaPixel(b, i, vx, vy, 'tudo'); else soltaPixel(b, i, vx, vy, op.modo); n++;
  }
  if (n && b.boneco) b.boneco.feriu(b, x, y, n, vx, vy); return n;
}
function cortaLinha(b, x0, y0, x1, y1, op = {}) { // corte fino, em coordenadas do mundo
  if (b.blindado) return 0;
  const A = paraLocal(b, x0, y0), B = paraLocal(b, x1, y1); let u = A[0] + b.ox, v = A[1] + b.oy; const du = B[0] - A[0], dv = B[1] - A[1], L = Math.hypot(du, dv), n = Math.ceil(L * 2.6) || 1; let forca = op.forca === undefined ? 1e9 : op.forca, k = 0, pu = -9, pv = -9, primeiro = null;
  for (let q = 0; q <= n; q++) {
    const cu = Math.floor(u + du * q / n), cv = Math.floor(v + dv * q / n); if (cu === pu && cv === pv) continue; const l = [[cu, cv]]; if (pu > -9 && cu !== pu && cv !== pv) l.push([pu, cv]); pu = cu; pv = cv;
    for (const [a, c] of l) { if (a < 0 || c < 0 || a >= b.bw || c >= b.bh) continue; const i = c * b.bw + a, p = b.pm[i]; if (!p) continue; forca -= PXVIDA[p] * (b.gelo > .5 ? .3 : 1); if (forca < 0) { q = n + 1; break; } if (!primeiro) primeiro = lugarDoPixel(b, i); soltaPixel(b, i, op.vx || 0, op.vy || 0, rnd() < .5 ? 'some' : 'tudo'); if (b.di) { if (a) abrePixel(b, i - 1); if (a < b.bw - 1) abrePixel(b, i + 1); if (c) abrePixel(b, i - b.bw); if (c < b.bh - 1) abrePixel(b, i + b.bw); } k++; }
  }
  if (k) for (const j of b.juntas.slice()) { if (!j.folga) continue; const eA = j.a === b, jx = (eA ? j.ax : j.bx) - A[0], jy = (eA ? j.ay : j.by) - A[1], t = lim((jx * du + jy * dv) / (L * L || 1), 0, 1); if (Math.hypot(jx - du * t, jy - dv * t) < 2.7) { if (j.aoQuebrar) j.aoQuebrar(j); else tiraJunta(j); } }
  if (k) { if (b.boneco) b.boneco.feriu(b, primeiro[0], primeiro[1], k * 1.6, op.vx || 0, op.vy || 0, 'corte'); b.sujo = true; } return k;
}
/* quebra em cacos: cada pixel vai para o caco mais perto */
function estilhaca(b, x, y, n, forca = 120) {
  if (b.blindado) return;
  if (b.area < 14) { for (let i = 0; i < b.pm.length; i++) if (b.pm[i]) soltaPixel(b, i, b.vx, b.vy); b.morto = true; return; }
  const A = paraLocal(b, x, y), pts = [[A[0] + b.ox, A[1] + b.oy]]; while (pts.length < n) pts.push([rnd() * b.bw, rnd() * b.bh]); const rot = new Int16Array(b.pm.length).fill(-1);
  for (let v = 0, i = 0; v < b.bh; v++) for (let u = 0; u < b.bw; u++, i++) { if (!b.pm[i]) continue; let me = 1e9, k = 0, seg = 1e9; for (let q = 0; q < pts.length; q++) { const d = dist2(u, v, pts[q][0], pts[q][1]) + ruido(u, v, q) * 3; if (d < me) { seg = me; me = d; k = q; } else if (d < seg) seg = d; } rot[i] = k; if (Math.sqrt(seg) - Math.sqrt(me) < .45 && rnd() < .5) { rot[i] = -1; soltaPixel(b, i, b.vx, b.vy); } }
  const novos = reparte(b, rot, pts.length); for (const c of novos) { const dx = c.x - x, dy = c.y - y, l = Math.hypot(dx, dy) || 1; c.vx += dx / l * forca * rr(.4, 1); c.vy += dy / l * forca * rr(.4, 1) - 20; c.w += rs(9); }
}
/* junta os pixels por rotulo: o maior continua sendo o corpo, os outros viram corpos novos */
function reparte(b, rot, n) {
  const q = new Array(n).fill(0); for (let i = 0; i < rot.length; i++) if (rot[i] >= 0) q[rot[i]]++; let maior = 0; for (let k = 1; k < n; k++) if (q[k] > q[maior]) maior = k; const novos = [b];
  const antes = { ox: b.ox, oy: b.oy, x: b.x, y: b.y, c: b.c, s: b.s, vx: b.vx, vy: b.vy, w: b.w }, donos = new Map();
  for (let k = 0; k < n; k++) {
    if (k === maior || !q[k]) continue;
    if (q[k] < 7 || corpos.length > 210) { for (let i = 0; i < rot.length; i++) if (rot[i] === k) soltaPixel(b, i, b.vx, b.vy); continue; }
    let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (let v = 0, i = 0; v < b.bh; v++) for (let u = 0; u < b.bw; u++, i++) if (rot[i] === k) { if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, pm = new Uint8Array(w * h), pc = new Uint32Array(w * h), pq = new Uint16Array(w * h), pv = new Float32Array(w * h), di = b.di ? new Uint8Array(w * h) : null, dc = b.di ? new Uint32Array(w * h) : null, cara = b.pcVista && b.pcVista.length === b.pc.length ? b.pcVista : b.pc; let nq = 0;
    for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const i = (v + y0) * b.bw + u + x0; if (rot[i] !== k) continue; const d = v * w + u; pm[d] = b.pm[i]; pc[d] = cara[i]; if (di) { di[d] = b.di[i]; dc[d] = b.dc[i]; } pq[d] = b.pq[i]; pv[d] = b.pv[i]; if (pq[d]) { nq++; b.nq--; } b.pm[i] = 0; b.pq[i] = 0; }
    const f = new Corpo(w, h, pm, pc, { z: b.z, temp: b.temp, peso: b.peso, verts: b.verts, niveis: b.niveis }); f.pq = pq; f.pv = pv; f.nq = nq; if (di) { f.di = di; f.dc = dc; } f.umid = b.umid; f.gelo = b.gelo; f.a = b.a; f.c = b.c; f.s = b.s; f.pedaco = true; f.d = {}; f.grupo = 0;
    const lx = f.ox + x0 - antes.ox, ly = f.oy + y0 - antes.oy; f.x = antes.x + antes.c * lx - antes.s * ly; f.y = antes.y + antes.s * lx + antes.c * ly; f.vx = antes.vx - antes.w * (f.y - antes.y); f.vy = antes.vy + antes.w * (f.x - antes.x); f.w = antes.w; f.monta(); donos.set(k, { f, x0, y0 }); novos.push(f); if (b.boneco) b.boneco.partiu(b, f);
  }
  for (const j of b.juntas.slice()) { // cada junta fica com o pedaco onde estava presa
    const eA = j.a === b && j.ax !== undefined, u = (eA ? j.ax : j.bx) + antes.ox, v = (eA ? j.ay : j.by) + antes.oy; let me = 49, d = -1;
    for (let yy = Math.max(0, Math.floor(v) - 6); yy <= Math.min(b.bh - 1, Math.floor(v) + 6); yy++) for (let xx = Math.max(0, Math.floor(u) - 6); xx <= Math.min(b.bw - 1, Math.floor(u) + 6); xx++) { const r = rot[yy * b.bw + xx]; if (r < 0) continue; const e = dist2(xx + .5, yy + .5, u, v); if (e < me) { me = e; d = r; } }
    if (d < 0) { if (j.aoQuebrar) j.aoQuebrar(j); else tiraJunta(j); continue; } const o = donos.get(d); if (!o) continue;
    const k = b.juntas.indexOf(j); if (k >= 0) b.juntas.splice(k, 1); if (eA) { j.a = o.f; j.ax = u - o.x0 - o.f.ox; j.ay = v - o.y0 - o.f.oy; } else { j.b = o.f; j.bx = u - o.x0 - o.f.ox; j.by = v - o.y0 - o.f.oy; } o.f.juntas.push(j); if (j.ref !== undefined && j.nome) avisar('juntaMudou', j, o.f);
  }
  b.monta(); return novos;
}
const _rot = new Int16Array(40000), _pilha = new Int32Array(40000);
function separa(b) { // procura pedacos soltos depois de um estrago
  b.sujo = false; const { bw, bh, pm } = b, T = bw * bh, rot = _rot.subarray(0, T).fill(-1); let n = 0;
  for (let i = 0; i < T; i++) { if (!pm[i] || rot[i] >= 0) continue; let sp = 0; _pilha[sp++] = i; rot[i] = n; while (sp) { const k = _pilha[--sp], x = k % bw, y = (k / bw) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= bw || Y >= bh) continue; const j = Y * bw + X; if (pm[j] && rot[j] < 0) { rot[j] = n; _pilha[sp++] = j; } } } n++; }
  if (!n) { b.morto = true; return; } if (n === 1) { b.monta(); return; } reparte(b, rot.slice(), n);
}

/* ---------- fogo, agua, frio, acido e choque no corpo ---------- */
function acendePixel(b, i, facil) { if (i < 0 || b.pq[i] || b.blindado) return false; const p = b.pm[i]; if (!PXFLA[p] || b.umid > .45 || !clima.ar || (!facil && rnd() > PXFLA[p] * 1.6)) return false; b.pq[i] = PXQ[p] * rr(.6, 1.3); b.nq++; return true; }
function acendeCorpo(b, n = 6) { for (let k = 0; k < n; k++) acendePixel(b, ri(b.pm.length), true); }
function apagaCorpo(b) { b.pq.fill(0); b.nq = 0; }
function queimaCorpo(b) {
  const { bw, bh, pm, pq, pc } = b, apaga = b.umid > .5;
  for (let i = 0; i < pq.length; i++) {
    if (!pq[i]) continue; if (apaga) { pq[i] = 0; b.nq--; continue; }
    const x = i % bw, y = (i / bw) | 0; pq[i]--;
    if (rnd() < .11) { const X = x + ri(5) - 2, Y = y + ri(5) - 2; if (X >= 0 && Y >= 0 && X < bw && Y < bh) acendePixel(b, Y * bw + X); }
    if (rnd() < .05) { const l = lugarDoPixel(b, i), q = (l[1] | 0) * W + (l[0] | 0) - W * ri(3); if (q > W && q < N - W) { if (mat[q] === VAZIO) { mat[q] = FOGO; vid[q] = 10 + ri(18); tem[q] = 850; acorda(q); chQuente[CHI[q]] = 3; } else if (FLAMA[mat[q]] && rnd() < FLAMA[mat[q]]) acende(q); } }
    if (rnd() < .03) pc[i] = mix(pc[i], 0xff101218, 70);
    if (pq[i] < 1) {
      b.nq--; const p = pm[i]; if (b.di) b.di[i] = 0; if ((p === X_PANO || p === X_PELE) && rnd() < .5 || p === X_MADEIRA || p === X_OSSO || p === X_COURO || p === X_PLAST) { pm[i] = X_CARVAO; pc[i] = um(_queimado); b.pv[i] = 5; b.sujo2 = b.chamuscado = true; } else soltaPixel(b, i, 0, -20, rnd() < .7 ? 'some' : '');
      if (rnd() < .3 && b.boneco) b.boneco.perdeu(b, .25);
    }
  }
  b.temp = Math.max(b.temp, 130 + Math.min(500, b.nq * 4)); if (b.boneco) b.boneco.queimando(b);
}
const _queimado = ['#1d181f', '#28212a', '#342b35'].map(hex);
const RESISTE = new Float32Array(256).fill(3); RESISTE[OLEO] = 5; RESISTE[MEL] = 26; RESISTE[LAMA] = 20; RESISTE[LAVA] = 13; RESISTE[COLA] = 40; RESISTE[MERCURIO] = 6; RESISTE[CIMOLE] = 24; RESISTE[CHOCOLIQ] = 16; RESISTE[METALIQ] = 9; RESISTE[VIDROLIQ] = 18; for (let m = NMAT; m < NMAT2; m++) if (TIPO[m] === T_LIQ) RESISTE[m] = ESCORRE[m] >= 1 ? 3 : Math.min(46, 3 + 3.2 / (ESCORRE[m] + .03));
function ambiente(b, dt) {
  const P = b.per, NO = b.pern, n = P.length >> 1; if (!n) return; const parte = b.area / (b.nval || n), gv = GRAV * clima.g, mp = b.m / (b.nval || n); let molh = 0, soma = 0, nv = 0, lq = 0, topo = 1e9, cor = 0, fogo = 0; b.idade++;
  for (let k = 0; k < n; k++) {
    const lx = P[k * 2] + NO[k * 2] * 1.7, ly = P[k * 2 + 1] + NO[k * 2 + 1] * 1.7, x = b.x + b.c * lx - b.s * ly, y = b.y + b.s * lx + b.c * ly, cx = x | 0, cy = y | 0; if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1) { soma += b.temp; continue; }
    const i = cy * W + cx, m = mat[i], t = TIPO[m], T = tem[i]; soma += T; if (b.grupo) { const k2 = corpoEm[i]; if (k2 > 0) { const o = corpos[k2 - 1]; if (o && o !== b && o.grupo === b.grupo) continue; } } nv++; if (m === 0 && !clima.vento && T < 60 && T > -20) { continue; }
    const vx = b.vx - b.w * (y - b.y), vy = b.vy + b.w * (x - b.x);
    if (t === T_LIQ) {
      lq++; const dn = DENS[m] / 1000, F = dn * gv * parte; b.fy -= F; b.tq -= (x - b.x) * F; const corre = Math.abs(vx) + Math.abs(vy), kd = Math.min(m === OOBLECK ? corre > 90 ? 60 : 8 : RESISTE[m], .5 / dt) * mp * Math.min(3, .6 + dn * .5), fx = -vx * kd, fy = -vy * kd; b.fx += fx; b.fy += fy; b.tq += (x - b.x) * fy - (y - b.y) * fx; if (y < topo) { topo = y; cor = pig[i] ? pinte(CORB[m], m, pig[i]) : CORB[m]; }
      if (corre > 50 && rnd() < .12) { const q = i + D8[ri(8)] * 2; if (q > W && q < N - W) agita(q, 2); } if (m === OOBLECK && corre > 130) descobre('oobleckduro'); if (m === GELOQUENTE && rnd() < .01) { const q = i + D8[ri(8)] * 2; if (q > 0 && q < N && mat[q] === GELOQUENTE && !corpoEm[q]) cristaliza(q); }
      if (m !== OLEO && m !== GASOLINA && m !== MERCURIO && m !== LAVA && m !== METALIQ && m !== NITROG) molh++;
      if ((m === GASOLINA || m === OLEO || m === ALCOOL) && b.chupa > .3) b.encharcado = Math.min(1, (b.encharcado || 0) + .004);
      if (m === ACIDO && rnd() < .16) { const q = pixelPerto(b, x, y); if (q >= 0 && rnd() < PXAC[b.pm[q]]) { const f = fura(b, x - NO[k * 2] * 0, y, 1.2, 0, -10, {}); if (!f) soltaPixel(b, q, 0, 0, 'some'); if (rnd() < .25) tira(i); if (rnd() < .3) { const u = i - W; if (mat[u] === VAZIO) poe(u, FUMACA); } } }
      if (Math.abs(vx) + Math.abs(vy) > 140 && rnd() < .05) goteja(cx, cy - 1, vx * .4 + rs(40), -Math.abs(vy) * .4 - 30, m, T, pig[i]);
    }
    if (t === T_FOGO || m === LAVA || m === BRASA || m === METALIQ || T > 330) { fogo++; const ch = m === LAVA || m === METALIQ ? .9 : .32; if (rnd() < ch) { const q = pixelPerto(b, x, y); if (q >= 0) { if (acendePixel(b, q)) { if (b.boneco) descobre('fogopano'); } if (PXFUN[b.pm[q]] < 100) { derretePixel(b, q); } } } }
    else if (T > 60) { const q = rnd() < .1 ? pixelPerto(b, x, y) : -1; if (q >= 0 && PXFUN[b.pm[q]] < T) derretePixel(b, q); }
    if (m === CACOS && b.boneco && Math.abs(vx) + Math.abs(vy) > 60 && rnd() < .06) fura(b, x, y, .8, vx, vy, { dano: 40 });
    const ax = arX[(cy >> 2) * AW + (cx >> 2)], ay = arY[(cy >> 2) * AW + (cx >> 2)]; if (ax > .04 || ax < -.04 || ay > .04 || ay < -.04) { const fx = (ax * 190 - vx) * .3 * parte * Math.min(1, Math.abs(ax) * 3), fy = (ay * 190 - vy) * .3 * parte * Math.min(1, Math.abs(ay) * 3); b.fx += fx; b.fy += fy; b.tq += ((x - b.x) * fy - (y - b.y) * fx) * .3; }
    if (b.temp > 130) { if (T < b.temp) { tem[i] += (b.temp - T) * .08; chQuente[CHI[i]] = 3; } if (b.temp > 230 && FLAMA[m] && !vid[i] && rnd() < .2) acende(i); }
    if (b.choq > 0 && b.eletrico && ELET[m]) choque(i, 180);
  }
  b.nval = Math.max(nv, n * .3); b.subm = lq / b.nval; b.nivelAgua = lq ? topo : 1e9; b.corAgua = cor; b.noFogo = fogo / n;
  const Tm = soma / n, kc = (b.eletrico ? .012 : b.subm > .2 ? .02 : .006) * (b.isola || 1); if (!b.aquecido) b.temp += (Tm - b.temp) * kc * (Tm > 200 ? .5 : 1); else b.temp += (b.aquecido - b.temp) * .02;
  if (b.temp < -12) b.gelo = Math.min(1, b.gelo + .012); else if (b.gelo > 0 && b.temp > -4) b.gelo = Math.max(0, b.gelo - (b.temp > 30 ? .02 : .003));
  if (b.chupa > .1) { const u0 = b.umid; if (molh) { b.umid = Math.min(1, b.umid + .0035 * molh / n * 3); if (b.nq && rnd() < .5) { apagaCorpo(b); som('chiado', b.x, .5); if (b.boneco) descobre('apagar'); } } else if (b.umid > 0) { b.umid = Math.max(0, b.umid - (b.temp > 60 ? .006 : .0006)); if (b.umid > .25 && rnd() < b.umid * .12) { const k = ri(n), x = b.x + b.c * P[k * 2] - b.s * P[k * 2 + 1], y = b.y + b.s * P[k * 2] + b.c * P[k * 2 + 1]; if (y > b.y) goteja(x, y + 1, b.vx * .5, b.vy * .5 + 10, AGUA); } } if ((u0 * 6 | 0) !== (b.umid * 6 | 0)) b.monta(); }
  if (b.encharcado > .1 && b.noFogo > .02 && !b.nq) { acendeCorpo(b, 40); b.encharcado *= .5; descobre('ensopado'); }
  if (b.choq > 0) b.choq--;
  if (b.nq > 0) queimaCorpo(b); else if (b.chamuscado && rnd() < .5) { const i = ri(b.pm.length); if (b.pm[i] === X_CARVAO) soltaPixel(b, i, 0, 0); }
  if (b.temp > 1450 && b.eletrico && rnd() < .5) derretePixel(b, ri(b.pm.length)); else if (b.temp > 2 && b.temp < 100 && rnd() < (b.temp - 1) * .004 * b.area / 100) { const i = ri(b.pm.length); if (PXFUN[b.pm[i]] < b.temp) derretePixel(b, i); }
}
function derretePixel(b, i) { const p = b.pm[i]; if (!p || PXFUN[p] > 1e8) return; const x = i % b.bw, y = (i / b.bw) | 0; if (x && y && x < b.bw - 1 && y < b.bh - 1 && b.pm[i - 1] && b.pm[i + 1] && b.pm[i - b.bw] && b.pm[i + b.bw]) return; const l = lugarDoPixel(b, i); b.pm[i] = 0; if (b.di) b.di[i] = 0; b.sujo = true; if (rnd() < .8) goteja(l[0], l[1], rs(12), 5, PXVIRA[p]); if (b.boneco) b.boneco.perdeu(b, .3); }
function choqueCorpo(k, p) {
  if (k < 0) k = -k - 2; const b = corpos[k]; if (!b) return; const novo = b.choq <= 0; b.choq = Math.max(b.choq, 5); if (b.boneco) b.boneco.choque(b, p); else if (b.item && b.item.aoChoque) b.item.aoChoque(b, p);
  if (novo && b.eletrico) { const P = b.per, n = P.length >> 1; for (let q = 0; q < 5; q++) { const k2 = ri(n), x = b.x + b.c * P[k2 * 2] - b.s * P[k2 * 2 + 1], y = b.y + b.s * P[k2 * 2] + b.c * P[k2 * 2 + 1]; if (dentro(x | 0, y | 0)) choque((y | 0) * W + (x | 0), p * .9); } }
}
function manchaCorpo(k, x, y, m, cor, vx, vy, cg = 0) {
  if (k < 0) return false; const b = corpos[k]; if (!b) return false; const i = pixelEm(b, x, y); if (i < 0 || !b.pm[i]) return false; if (m === TINTA && b.boneco && b.boneco.agora < 4) return false;
  if (EAGUA[m]) { if (b.nq) { const r = 3; for (let q = 0; q < 24; q++) { const j = i + (ri(r * 2 + 1) - r) + (ri(r * 2 + 1) - r) * b.bw; if (j >= 0 && j < b.pq.length && b.pq[j]) { b.pq[j] = 0; b.nq--; } } if (rnd() < .3) { const q = (y | 0) * W + (x | 0); if (mat[q] === VAZIO) poe(q, VAPOR); } } b.umid = Math.min(1, b.umid + .003 * b.chupa); if (OPACO[m] < 180 && !cg) return rnd() < .4; b.pc[i] = mix(b.pc[i], cor, 120); return rnd() < .45; }
  if (m === ACIDO) { if (rnd() < PXAC[b.pm[i]]) fura(b, x, y, 1); return true; }
  if (m === GASOLINA || m === OLEO || m === ALCOOL || m === ALCVERDE || m === ACETONA) { b.encharcado = Math.min(1, (b.encharcado || 0) + .01); if (b.nq) acendePixel(b, i, true); }
  if (m === LAVA || m === METALIQ) { acendePixel(b, i, true); return false; } if (m === NITROG) { b.temp -= 3; return false; }
  b.pc[i] = mix(b.pc[i], cor, 170); return rnd() < .5;
}

/* explosao nos corpos: empurra, arranca pedacos e poe fogo; parede no caminho protege */
function visada(x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.max(Math.abs(dx), Math.abs(dy)) / 1.5 | 0); let f = 1; for (let k = 1; k < n; k++) { const x = (x0 + dx * k / n) | 0, y = (y0 + dy * k / n) | 0; if (!dentro(x, y)) return f; if (TIPO[mat[y * W + x]] === T_SOLIDO) { f *= .72; if (f < .08) return 0; } } return f; }
function explodeCorpos(x, y, r, forca, op) {
  const R = r * 2.7;
  for (const b of corpos.slice()) {
    if (b.fixo || b.morto) continue; const d0 = Math.hypot(b.x - x, b.y - y); if (d0 > R + b.raio) continue; const P = b.per, n = P.length >> 1; let mx = 0;
    const vis2 = visada(x, y, b.x, b.y); if (vis2 <= 0) continue;
    for (let k = 0; k < n; k++) { const px = b.x + b.c * P[k * 2] - b.s * P[k * 2 + 1], py = b.y + b.s * P[k * 2] + b.c * P[k * 2 + 1], dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1; if (d > R) continue; const f = (1 - d / R) * forca * vis2; if (f > mx) mx = f; const J = Math.min(b.m * 900 / n, f * f * 2300 * b.area / n * (r / 26) * Math.min(1, .35 + b.im * 26)) * (op.empurra === undefined ? 1 : op.empurra); empurra(b, px, py, dx / d * J * .55, dy / d * J * .55 - J * .12); }
    if (!op.semDano && d0 < r * 1.5 + b.raio) {
      for (let i = 0; i < b.pm.length; i++) { const p = b.pm[i]; if (!p) continue; const l = lugarDoPixel(b, i), d = Math.hypot(l[0] - x, l[1] - y), f = 1 - d / (r * 1.05); if (f <= 0) continue; const dn = f * forca * vis2 * 95 * (.4 + ruido(i % b.bw >> 1, (i / b.bw) >> 1, b.id) * 1.2); b.pv[i] -= dn; if (b.pv[i] <= 0) { const v = 260 * f * forca / (d + 4); soltaPixel(b, i, (l[0] - x) * v, (l[1] - y) * v - 40, b.di && b.pv[i] > -30 ? '' : rnd() < .4 ? 'some' : 'tudo'); } else { if (!op.frio) { b.pc[i] = mix(b.pc[i], 0xff141216, (f * 190) | 0); if (op.fogo !== 0 && rnd() < f * .12) acendePixel(b, i, true); } } }
    }
    if (op.frio) { b.temp -= 90 * mx; b.gelo = Math.min(1, b.gelo + mx * .9); }
    if (b.boneco) b.boneco.explosao(b, x, y, mx, r); if (b.item && b.item.aoExplodir) b.item.aoExplodir(b, x, y, mx);
  }
}

/* linha de visao que acha a primeira coisa no caminho: corpo, solido ou nada */
function mira(x0, y0, dx, dy, max, op = {}) {
  let ant = null; for (let d = op.de || 0; d < max; d++) { const x = x0 + dx * d, y = y0 + dy * d, cx = x | 0, cy = y | 0; if (!dentro(cx, cy)) return { x, y, d, tipo: 'fim', m: 0, ant }; const i = cy * W + cx, k = corpoEm[i]; if (k > 0) { const b = corpos[k - 1]; if (b && !b.morto && b !== op.menos && !(op.ignora && op.ignora(b))) return { x, y, d, tipo: 'corpo', b, i, ant }; } const t = TIPO[mat[i]]; if (t === T_SOLIDO || (t === T_PO && !op.po)) return { x, y, d, tipo: 'mundo', m: mat[i], i, ant }; ant = i; } return { x: x0 + dx * max, y: y0 + dy * max, d: max, tipo: 'nada', ant };
}
function corpoNoPonto(x, y, r = 0, filtro) { // acha o corpo embaixo do dedo (com folga)
  let me = null, md = 1e9; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const X = (x + xx) | 0, Y = (y + yy) | 0; if (!dentro(X, Y)) continue; let k = corpoEm[Y * W + X]; if (!k) continue; if (k < 0) k = -k; const b = corpos[k - 1]; if (!b || (filtro && !filtro(b))) continue; const d = xx * xx + yy * yy; if (d < md) { md = d; me = { b, x: X + .5, y: Y + .5 }; } } return me;
}

/* ---------- pancadas entre corpos e com o mundo ---------- */
const batidasRecentes = new Map();
function passoBatidas() {
  for (const p of listaPares) {
    if (!p.n && !p.vel) continue; const a = p.a, b = p.b;
    if (p.n && (a.temp > 110 || b.temp > 110)) encostaQuente(a, b, p);
    if (p.n && a.choq > 2 && b.choq <= 0 && a.eletrico) choqueCorpo(corpos.indexOf(b), 160); else if (p.n && b.choq > 2 && a.choq <= 0 && b.eletrico) choqueCorpo(corpos.indexOf(a), 160);
    const me = 1 / (a.im + b.im || 1); if (p.vel > 46) { const J = me * p.vel; pancada(a, b, p.px, p.py, p.nx, p.ny, J, p.vel); pancada(b, a, p.px, p.py, -p.nx, -p.ny, J, p.vel); somBatida(a, b, p.px, J, p.vel); }
    if (p.forca > 1.5e6) { if (a.boneco) a.boneco.esmaga(a, p.cx, p.cy, p.forca, b); if (b.boneco) b.boneco.esmaga(b, p.cx, p.cy, p.forca, a); }
  }
  for (let i = 0; i < corpos.length; i++) {
    const b = corpos[i]; if (b.batidaV < 60 || !b.im) continue; const J = b.m * b.batidaV; pancada(b, null, b.batidaX, b.batidaY, b.batidaNX, b.batidaNY, J, b.batidaV); somBatida(b, null, b.batidaX, J, b.batidaV);
    if (b.batidaV > 150 && b.m > 90 && b.batidaNY < -.4) { const n = Math.min(10, J / 26000 | 0) + 1; for (let k = 0; k < n; k++) solta(P_POEIRA, b.batidaX + rs(b.raio * .7), b.batidaY - 1, rs(70), -rnd() * 26, hex('#b59a80'), 24 + ri(26)); }
    if (J > 260000) { tremer(Math.min(6, J / 260000)); quebraMundo(b.batidaX, b.batidaY, J); }
  }
}
function quebraMundo(x, y, J) { const f = J / 9000; for (let yy = -5; yy <= 5; yy++) for (let xx = -6; xx <= 6; xx++) { const X = (x + xx) | 0, Y = (y + yy) | 0; if (!dentro(X, Y)) continue; const i = Y * W + X, m = mat[i]; if (TIPO[m] !== T_SOLIDO || DURO[m] >= 1e8 || DURO[m] * (1 + (xx * xx + yy * yy) * .12) > f) continue; if (m === VIDRO || m === GELO) vira1(i, m === VIDRO ? CACOS : GELO); if (m === VIDRO) continue; if (rnd() < .5) solta(P_DETRITO, X, Y, rs(90), -rnd() * 120, COR[m * 16 + (tin[i] >> 4)], 70 + ri(60)); tira(i); } }
function encostaQuente(a, b, p) {
  if (a.temp < b.temp) { const t = a; a = b; b = t; } const d = a.temp - b.temp; if (d < 10) return; if (a.eletrico || b.eletrico) { b.temp += d * .004 * Math.min(2, a.m / b.m); if (!a.aquecido) a.temp -= d * .003 * Math.min(2, b.m / a.m); }
  if (a.temp > 120 && rnd() < .5) { const x = p.p[0].x + rs(3), y = p.p[0].y + rs(3), q = pixelPerto(b, x, y, 4); if (q < 0) return; const m = b.pm[q]; if (PXFLA[m]) { b.pc[q] = mix(b.pc[q], 0xff16243a, 34); if (a.temp > PXIG[m] && rnd() < .05) { acendePixel(b, q, true); if (a.aquecido) descobre('ferro'); } if (rnd() < .1) { const l = lugarDoPixel(b, q), i = (l[1] - 2 | 0) * W + (l[0] | 0); if (i > W && mat[i] === VAZIO) poe(i, rnd() < .5 ? VAPOR : FUMACA); } } else if (PXFUN[m] < a.temp) derretePixel(b, q); if (b.boneco) b.boneco.queimadura(b, x, y, .3); }
}
/* alvo leva pancada de quem; J = massa efetiva x velocidade */
function pancada(alvo, quem, x, y, nx, ny, J, v) {
  if (alvo.item && alvo.item.aoBater) alvo.item.aoBater(alvo, quem, J, v, x, y);
  if (quem && quem.cortando > 0) return;
  if (alvo.boneco) { alvo.boneco.apanha(alvo, quem, x, y, nx, ny, J, v); return; }
  if (alvo.fixo) return; const p = alvo.pm[pixelPerto(alvo, x, y, 4)] || 0; if (!p) return;
  const duro = quem ? (quem.eletrico ? 1.3 : quem.pula > .5 ? .3 : 1) : 1, dano = J * duro / 700;
  if (PXFRA[p]) { if (J * duro > 2600 + alvo.area * 9) { som(PXSOM[p], x, .8); estilhaca(alvo, x, y, 3 + Math.min(9, alvo.area / 60 | 0), Math.min(170, v * .5)); if (alvo.item && alvo.item.aoQuebrar) alvo.item.aoQuebrar(alvo, x, y); } return; }
  if (alvo.gelo > .7 && J > 5000) { estilhaca(alvo, x, y, 6, 120); som('vidro', x, .7); return; }
  if (dano > PXVIDA[p] * .55) { const r = Math.min(5, 1 + dano / PXVIDA[p]); fura(alvo, x, y, r, nx * v * .4, ny * v * .4, { dano: dano * .8 }); if (p === X_MADEIRA && dano > PXVIDA[p] * 3.4 && alvo.area > 60) { estilhaca(alvo, x, y, 3 + ri(3), 90); som('racha', x, .8); if (alvo.item && alvo.item.aoQuebrar) alvo.item.aoQuebrar(alvo, x, y); } }
}
function somBatida(a, b, x, J, v) {
  const agora = cena.quadro, ch = b ? a.id * 4096 + b.id : a.id; if (agora - (batidasRecentes.get(ch) || -99) < 7) return; batidasRecentes.set(ch, agora); if (batidasRecentes.size > 400) batidasRecentes.clear(); const vol = lim(Math.sqrt(J) / 260, 0, 1) * lim(v / 260, .2, 1); if (vol < .05) return;
  som(somDe(a), x, vol, a.m); if (b && somDe(b) !== somDe(a)) som(somDe(b), x, vol * .8, b.m);
}
function somDe(b) { if (b._som && b._som.a === b.area) return b._som.s; const c = {}; let me = 0, s = 'pano'; for (let i = 0; i < b.pm.length; i += 3) { const p = b.pm[i]; if (p) { const k = PXSOM[p]; c[k] = (c[k] || 0) + 1; if (c[k] > me) { me = c[k]; s = k; } } } b._som = { a: b.area, s }; return s; }

/* fim do quadro: tira os mortos, separa os cortados e faxina destrocos velhos */
function passoCorpos(dt) {
  for (let i = 0; i < corpos.length; i++) if (!corpos[i].fixo || corpos[i].sente) ambiente(corpos[i], dt);
  passoBatidas();
  for (let i = corpos.length - 1; i >= 0; i--) { const b = corpos[i]; if (!b) continue; if (b.sujo && !b.morto) separa(b); else if (b.sujo2) { b.sujo2 = false; if (rnd() < .2) b.monta(); } }
  for (let i = corpos.length - 1; i >= 0; i--) if (corpos[i] && corpos[i].morto) tiraCorpo(corpos[i]);
  if (corpos.length > 170) for (let i = 0; i < corpos.length; i++) { const b = corpos[i]; if (b.pedaco && !b.boneco && b.area < 60 && b.idade > 240) { b.morto = true; break; } }
}
