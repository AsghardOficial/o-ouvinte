/* ============================================================================
   04_particulas: gotas, faiscas, poeira, algodao voando, manchas, clarões e
   ondas de choque. Gota que pousa volta a ser quadradinho (nada some a toa).
   ========================================================================== */
const P_GOTA = 1, P_FAISCA = 2, P_DETRITO = 3, P_FELPA = 4, P_POEIRA = 5, P_BRILHO = 6, P_ESTRELA = 7;
const PMAX = 5200;
const pX = new Float32Array(PMAX), pY = new Float32Array(PMAX), pVX = new Float32Array(PMAX), pVY = new Float32Array(PMAX), pT = new Float32Array(PMAX), pK = new Uint8Array(PMAX), pM = new Uint8Array(PMAX), pC = new Uint32Array(PMAX), pG = new Uint32Array(PMAX), pV = new Int16Array(PMAX), pV0 = new Int16Array(PMAX);
let pN = 0;
const GRAV = 420;   // pixels por segundo ao quadrado (o Trapinho tem 64 pixels de altura)

function solta(k, x, y, vx, vy, cor, vida) {
  if (pN >= PMAX) { if (k !== P_GOTA) return -1; pN--; }
  const p = pN++; pK[p] = k; pX[p] = x + .5; pY[p] = y + .5; pVX[p] = vx; pVY[p] = vy; pC[p] = cor === undefined ? 0xffffffff : cor; pV[p] = pV0[p] = vida || 60; pM[p] = 0; pT[p] = clima.temp; return p;
}
function goteja(x, y, vx, vy, m, t, cor = 0) { const c = COR[m * 16 + ri(16)], p = solta(P_GOTA, x, y, vx, vy, cor ? pinte(c, m, cor) : c, 600); if (p >= 0) { pM[p] = m; pG[p] = cor; pT[p] = t !== undefined ? t : TINI[m] === TINI[m] ? TINI[m] : clima.temp; } return p; }
function esguicha(x, y, dx, dy, n, m, abre = .5) { for (let k = 0; k < n; k++) { const f = rr(.35, 1), a = Math.atan2(dy, dx) + rs(abre), v = Math.hypot(dx, dy) * f; goteja(x, y, Math.cos(a) * v, Math.sin(a) * v, m); } }
function estouraFelpa(x, y, n, vx = 0, vy = 0) { for (let k = 0; k < n; k++) solta(P_FELPA, x + rs(2), y + rs(2), vx * rr(.2, .8) + rs(70), vy * rr(.2, .8) + rs(60) - 30, um(_felpas), 130 + ri(140)); }
const _felpas = ['#ffffff', '#fbf3e2', '#efe4cf'].map(hex);

/* manchas: ficam no papel de parede e no chao ate limpar */
let manchas = new Uint32Array(N), temMancha = false;
function limpaManchas() { manchas.fill(0); temMancha = false; }
function mancha(x, y, cor, forca) {
  x |= 0; y |= 0; if (!dentro(x, y)) return; const i = y * W + x, a = manchas[i], fa = a >>> 24; temMancha = true;
  manchas[i] = ((Math.min(225, fa + forca) << 24) | ((fa ? mix(a, cor, 150) : cor) & 0xffffff)) >>> 0;
}
function borrao(x, y, r, cor, forca) { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const d = Math.sqrt(xx * xx + yy * yy) / (r + .3); if (d < 1 && rnd() < 1.1 - d * .8) mancha(x + xx, y + yy, cor, forca * (1 - d * .6)); } }

function tiraParticula(p) { const q = --pN; if (p === q) return; pX[p] = pX[q]; pY[p] = pY[q]; pVX[p] = pVX[q]; pVY[p] = pVY[q]; pT[p] = pT[q]; pK[p] = pK[q]; pM[p] = pM[q]; pC[p] = pC[q]; pG[p] = pG[q]; pV[p] = pV[q]; pV0[p] = pV0[q]; }

function pousa(p, i, solo) { // a gota vira quadradinho de novo
  const m = pM[p]; if (m === TINTA) { const x = i % W, y = (i / W) | 0; if (TIPO[mat[solo]] === T_SOLIDO) { mancha(solo % W, (solo / W) | 0, pC[p], 150); if (rnd() < .3) return; } if (rnd() < .25) return; }
  if (m === NITRO && Math.abs(pVX[p]) + Math.abs(pVY[p]) > 150) { detona(i % W, (i / W) | 0, EXPLODE[m]); return; }
  let j = i; for (let k = 0; k < 90; k++) { if (j < W) return; const n = mat[j]; if ((n === VAZIO || TIPO[n] >= T_GAS) && corpoEm[j] <= 0) { poe(j, m, pT[p]); if (pG[p]) pig[j] = pG[p]; if (FLAMA[m] && pT[p] > 400) acende(j); return; } if (TIPO[n] === T_SOLIDO) { if (k) return; } j -= W; }
}
let _acP = 0; // na camera lenta as particulas duram o mesmo tempo da cena
function passoParticulas(dt, v = 1) {
  _acP += v; const um1 = _acP > .999; if (um1) _acP -= 1;
  const g = GRAV * clima.g * dt, ar = clima.ar ? 1 : 0;
  for (let p = pN - 1; p >= 0; p--) {
    if (um1 && --pV[p] <= 0) { tiraParticula(p); continue; }
    const k = pK[p]; let vx = pVX[p], vy = pVY[p], x = pX[p], y = pY[p];
    if (!um1) { if (k === P_GOTA || k === P_DETRITO || k === P_FAISCA) vy += g; else if (k === P_FELPA) vy += g * .16; }
    else if (k === P_FELPA) { vy += g * .16; const a = ventoX(x, y), b = ventoY(x, y); vx += (a * 60 - vx) * .06 * ar + Math.sin(pV[p] * .13 + p) * 2.2; vy += (b * 60 - vy) * .06 * ar; }
    else if (k === P_POEIRA) { vx *= .93; vy = vy * .93 - 4 * dt * 10; }
    else if (k === P_BRILHO) { vx *= .97; vy *= .97; }
    else if (k === P_ESTRELA) { vx *= .9; vy *= .9; }
    else { vy += g; vx += ventoX(x, y) * 3 * ar; if (k === P_FAISCA) { vx *= .985; vy *= .985; } }
    pVX[p] = vx; pVY[p] = vy;
    const dx = vx * dt, dy = vy * dt; let n = Math.max(Math.abs(dx), Math.abs(dy)) | 0; if (n > 14) n = 14; n++;
    let morto = false, bx = x, by = y;
    for (let s = 1; s <= n; s++) {
      const nx = x + dx * s / n, ny = y + dy * s / n, cx = nx | 0, cy = ny | 0;
      if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1) { morto = true; break; }
      const i = cy * W + cx, m = mat[i], t = TIPO[m];
      if (k === P_GOTA) {
        if (corpoEm[i] && rnd() < .16 && manchaCorpo(corpoEm[i] - 1, nx, ny, pM[p], pC[p], vx, vy, pG[p])) { morto = true; break; }
        if (t === T_SOLIDO || t === T_PO || t === T_LIQ) { pousa(p, (by | 0) * W + (bx | 0), i); morto = true; break; }
        if (t === T_FOGO && FLAMA[pM[p]] > .2 && pT[p] < 400) { pT[p] = 500; pC[p] = COR_FOGO[44]; }
        if (pM[p] === TINTA && rnd() < .035) mancha(cx, cy, pC[p], 70 + ri(80));
      } else if (t === T_SOLIDO || (t === T_PO && k !== P_FAISCA)) {
        if (k === P_FAISCA) { if (FLAMA[m] > .3 && rnd() < .35) acende(i); if (rnd() < .4) { morto = true; break; } }
        else if (k === P_BRILHO || k === P_POEIRA || k === P_ESTRELA) { bx = nx; by = ny; continue; }
        const lado = firme((by | 0) * W + cx), baixo = firme(cy * W + (bx | 0)); // quica
        if (lado || !baixo) pVX[p] = -vx * .35; if (baixo || !lado) { pVY[p] = -vy * .32; pVX[p] *= .7; }
        if (Math.abs(pVX[p]) + Math.abs(pVY[p]) < 22) { pVX[p] = 0; pVY[p] = 0; } break;
      } else if (k === P_FAISCA && t === T_GAS && FLAMA[m]) { acende(i); }
      else if (k === P_FAISCA && t === T_LIQ) { if (FLAMA[m] > .3) acende(i); morto = true; break; }
      bx = nx; by = ny;
    }
    if (morto) { tiraParticula(p); continue; }
    pX[p] = bx; pY[p] = by;
  }
}

/* ---------- ondas de choque (distorcem a imagem) e luzes passageiras ---------- */
const ondas = [], luzes = [];
function onda(x, y, r, forca, dur = .45) { if (ondas.length > 5) ondas.shift(); ondas.push({ x, y, r, forca, t: 0, dur }); }
function luzeiro(x, y, cor, forca, dur) { if (luzes.length > 40) luzes.shift(); luzes.push({ x, y, r: (cor & 255) / 255, g: ((cor >> 8) & 255) / 255, b: ((cor >> 16) & 255) / 255, forca, t: 0, dur }); }
function passoOndas(dt) {
  for (let i = ondas.length - 1; i >= 0; i--) if ((ondas[i].t += dt) > ondas[i].dur) ondas.splice(i, 1);
  for (let i = luzes.length - 1; i >= 0; i--) if ((luzes[i].t += dt) > luzes[i].dur) luzes.splice(i, 1);
  cena.tremor *= .88; if (cena.tremor < .05) cena.tremor = 0; cena.clarao *= .84; if (cena.clarao < .01) cena.clarao = 0;
}

/* explosao completa: quadradinhos, corpos, luz, som e tremor */
function explode(x, y, r, forca = 1, op = {}) {
  explodeCelulas(x, y, r, forca, op); explodeCorpos(x, y, r, forca, op);
  const cor = op.cor || (op.frio ? hex('#9be4ff') : hex('#ffb84a'));
  onda(x, y, r * 2.6, Math.min(1.6, forca * r / 26), .25 + r / 110); luzeiro(x, y, cor, 2.4 * Math.min(2, r / 20), .22 + r / 90); tremer(Math.min(11, r * .22 * forca)); if (r > 22) clarear(Math.min(.55, r / 90), cor);
  if (!op.mudo) som(r < 11 ? 'estalo' : r > 40 ? 'bumzao' : 'bum', x, Math.min(1, .35 + r / 40));
  const n = Math.min(110, r * 2.4 * forca) | 0;
  for (let k = 0; k < n; k++) { const a = rnd() * TAU, v = rr(70, 460) * Math.min(1.4, r / 22); solta(P_FAISCA, x, y, Math.cos(a) * v, Math.sin(a) * v - 60, op.frio ? hex('#c8f2ff') : um(_fagulhas), 14 + ri(38)); }
  for (let k = 0; k < r * .7; k++) { const a = rnd() * TAU, v = rr(10, 90); solta(P_POEIRA, x + rs(r * .4), y + rs(r * .4), Math.cos(a) * v, Math.sin(a) * v - 14, op.frio ? hex('#dff6ff') : um(_fuligem), 40 + ri(70)); }
  avisar('explosao', x, y, r, forca);
}
const _fagulhas = ['#fff3c0', '#ffd46a', '#ff9a34', '#ff6420'].map(s => brilha(hex(s))), _fuligem = ['#4b4350', '#5d5463', '#77707c', '#3c3540'].map(hex);
