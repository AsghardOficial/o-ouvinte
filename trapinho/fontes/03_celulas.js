/* ============================================================================
   03_celulas: o mundo em quadradinhos. Cada um tem material, temperatura, tempo
   de vida, tom e velocidade de queda. Aqui a agua corre, a areia empilha, o oleo
   boia, o calor passa de um para o outro, o gelo derrete e a eletricidade corre.
   ========================================================================== */
let W = 480, H = 208, N = W * H;
let mat, tem, vid, tin, pig, vel, vis, corpoEm, eletT, eletP;       // por quadradinho
let CW, CH, NC, CHI, chAtivo, chProx, chQuente, chQAgora;      // blocos de 16x16: so o que mexe e calculado
let AW, AH, arX, arY, arP, arX2, arY2, arMuro;                 // ar: grade 4x4 com pressao e vento
let D4, D8;
let tique = 1;
const clima = { g: 1, vento: 0, temp: 22, ar: true };          // gravidade (1 = Terra), vento, temperatura do lugar, tem ar?
let GY = 0, QUEDA = 2;                                          // direcao e forca da queda dos quadradinhos

function novoMundo(w, h) {
  W = w; H = h; N = W * H;
  mat = new Uint8Array(N); tem = new Float32Array(N).fill(clima.temp); vid = new Uint16Array(N); tin = new Uint8Array(N); pig = new Uint32Array(N); vel = new Uint8Array(N); vis = new Uint8Array(N);
  corpoEm = new Int16Array(N); eletT = new Uint16Array(N); eletP = new Uint8Array(N);
  CW = Math.ceil(W / 16); CH = Math.ceil(H / 16); NC = CW * CH; CHI = new Uint16Array(N);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) CHI[i] = (y >> 4) * CW + (x >> 4);
  chAtivo = new Uint8Array(NC); chProx = new Uint8Array(NC).fill(3); chQuente = new Uint8Array(NC); chQAgora = new Uint8Array(NC);
  AW = Math.ceil(W / 4); AH = Math.ceil(H / 4); arX = new Float32Array(AW * AH); arY = new Float32Array(AW * AH); arP = new Float32Array(AW * AH); arX2 = new Float32Array(AW * AH); arY2 = new Float32Array(AW * AH); arMuro = new Uint8Array(AW * AH);
  D4 = new Int32Array([-W, 1, W, -1]); D8 = new Int32Array([-W - 1, -W, -W + 1, 1, W + 1, W, W - 1, -1]);
  filaE.length = 0;
}

/* ---------- mexer num quadradinho ---------- */
function acorda(i) { chProx[CHI[i]] = 3; }
function acordaArea(x0, y0, x1, y1) {
  const a = Math.max(0, x0 >> 4), b = Math.min(CW - 1, x1 >> 4), c = Math.max(0, y0 >> 4), d = Math.min(CH - 1, y1 >> 4);
  for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) chProx[y * CW + x] = 3;
}
function poe(i, m, t) {
  mat[i] = m; vid[i] = 0; vel[i] = 0; pig[i] = 0; tin[i] = tomDe(m, i % W, (i / W) | 0);
  const q = t !== undefined ? t : TINI[m] === TINI[m] ? TINI[m] : clima.temp; tem[i] = q;
  const c = CHI[i]; chProx[c] = 3; if (q > clima.temp + 1.5 || q < clima.temp - 1.5 || q >= QUENTE[m] || q <= FRIO[m]) chQuente[c] = 3;
  if (TIPO[m] === T_FOGO) vid[i] = 22 + ri(26); if (m === BRASA) vid[i] = 160 + ri(200);
}
function vira1(i, m) { if (!ACEITA[m] || !ACEITA[mat[i]]) pig[i] = 0; mat[i] = m; vid[i] = 0; tin[i] = tomDe(m, i % W, (i / W) | 0); acorda(i); }   // troca o material e guarda o calor e o corante
function tira(i) { mat[i] = VAZIO; pig[i] = 0; vid[i] = 0; vel[i] = 0; acorda(i); }
function esquenta(i, t) { tem[i] += t; chQuente[CHI[i]] = 3; }
const dentro = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1;
const livre = j => { const m = mat[j]; return (m === 0 || TIPO[m] >= T_GAS) && corpoEm[j] === 0; };
const firme = j => { const t = TIPO[mat[j]]; return t === T_SOLIDO || (t === T_PO && vel[j] < 6 && mat[j] !== ESPUMA && mat[j] !== FELPA); };

function troca(i, j) {
  let a = mat[i]; mat[i] = mat[j]; mat[j] = a; const t = tem[i]; tem[i] = tem[j]; tem[j] = t;
  a = vid[i]; vid[i] = vid[j]; vid[j] = a; a = tin[i]; tin[i] = tin[j]; tin[j] = a; a = pig[i]; pig[i] = pig[j]; pig[j] = a; a = vel[i]; vel[i] = vel[j]; vel[j] = a;
  const c = CHI[i], d = CHI[j]; chProx[c] = 3; chProx[d] = 3;
  if (chQuente[c] > chQuente[d]) chQuente[d] = chQuente[c]; else chQuente[c] = chQuente[d];
}

/* ---------- fogo ---------- */
function temAr(i) { for (let k = 0; k < 8; k++) { const n = mat[i + D8[k]]; if (n === VAZIO || TIPO[n] >= T_GAS) return true; } return false; }
function acende(i, forca) {
  const m = mat[i]; if (!FLAMA[m] || vid[i] || !clima.ar && m !== TERMITE && m !== POLVORA && m !== NITRO && m !== DINAMITE) return false;
  if (TIPO[m] === T_GAS) {
    if (m === HIDROG) { descobre('hidrogenio'); arP[(((i / W) | 0) >> 2) * AW + ((i % W) >> 2)] += 1.1; } else { descobre('gas'); arP[(((i / W) | 0) >> 2) * AW + ((i % W) >> 2)] += .5; }
    mat[i] = CHAMA[m]; vid[i] = 9 + ri(14); tem[i] = 1100; chQuente[CHI[i]] = 3; acorda(i); return true;
  }
  if (m !== POLVORA && m !== TERMITE && !EXPLODE[m] && !temAr(i)) return false; // sem ar nao pega fogo: queima de fora para dentro
  vid[i] = Math.max(2, QUEIMA[m] * (.7 + rnd() * .6)); tem[i] = Math.max(tem[i], 420); chQuente[CHI[i]] = 3; acorda(i);
  if (ACENDEU[m]) descobre(ACENDEU[m]); else if (m === GASOLINA) descobre('gasolina'); else if (m === POLVORA) descobre('polvora'); else if (m === TERMITE) descobre('termite'); else if (m === OLEO) descobre('oleofogo'); else if (m === ALCOOL) descobre('alcool');
  return true;
}
function arde(i, x, y, m) {
  const tp = TIPO[m]; acorda(i);
  if ((m === FERRO || m === MAGNESIO) && rnd() < .1) solta(P_FAISCA, x, y, rs(130), -rnd() * 170, hex(m === FERRO ? '#ffb040' : '#ffffff'), 18 + ri(24));
  if (EXPLODE[m]) { if (--vid[i] <= 1) { mat[i] = VAZIO; vid[i] = 0; detona(x, y, EXPLODE[m]); } return; }
  if (m === POLVORA) {
    if (--vid[i] <= 1) { mat[i] = FOGO; vid[i] = 8 + ri(16); tem[i] = 1300; arP[(y >> 2) * AW + (x >> 2)] += 1.6; if (rnd() < .1) solta(P_FAISCA, x, y, rs(150), -rnd() * 160, hex('#ffd27a'), 20 + ri(25)); }
    for (let k = 0; k < 8; k++) { const j = i + D8[k]; if (mat[j] === POLVORA && !vid[j] && rnd() < .5) { vid[j] = 2 + ri(4); acorda(j); } } return;
  }
  if (tp === T_LIQ && FLAMA[m] > .4) for (let k = 0; k < 2; k++) { const q = i + ri(11) - 5 + (ri(3) - 1) * W; if (FLAMA[mat[q]] > .4 && !vid[q]) acende(q); } // combustivel volatil: a chama corre pela superficie
  const j = i + D4[ri(4)], n = mat[j];
  if (n === VAZIO || n === OXIG) {
    if (rnd() < (tp === T_LIQ ? .24 : tp === T_PO ? .2 : .5)) { mat[j] = CHAMA[m]; vid[j] = n === OXIG ? 40 + ri(30) : 14 + ri(26); tem[j] = TINI[CHAMA[m]]; chQuente[CHI[j]] = 3; acorda(j); }
    vid[i]--;
  } else if (TIPO[n] === T_FOGO || n === FUMACA) vid[i]--;
  else if (FLAMA[n] && !vid[j]) { if (rnd() < FLAMA[n] * (tp === T_SOLIDO ? 1.6 : 1)) acende(j); }
  else if ((EAGUA[n] || n === ESPEL || n === ESPUMA || n === CO2 || n === BICARB || n === LAMA || n === NEVE) && m !== TERMITE && m !== SODIO) {
    if (tp === T_LIQ && EAGUA[n] && m !== ALCOOL && m !== ALCVERDE && m !== ACETONA) { // agua em oleo pegando fogo: respinga
      if (m === OLEO && rnd() < .12) { descobre('oleoagua'); vira1(j, VAPOR); tem[j] = 130; respinga(i, x, y, m); }
    } else { vid[i] = 0; tem[i] = Math.min(tem[i], 90); if (EAGUA[n]) { if (rnd() < .5) { mat[j] = VAPOR; tem[j] = 112; } descobre('apagar'); } return; }
  }
  else if (rnd() < .03 && m !== TERMITE && !temAr(i)) { vid[i] = 0; return; }
  if (tem[i] < (m === TERMITE ? 2500 : 560)) tem[i] += m === TERMITE ? 300 : 60; chQuente[CHI[i]] = 3;
  if (vid[i] <= 1) {
    if (m === TERMITE) { mat[i] = rnd() < .5 ? METALIQ : FOGO; vid[i] = mat[i] === FOGO ? 20 : 0; tem[i] = 2400; }
    else if (rnd() < RESTOP[m]) { vira1(i, m === MADEIRA && rnd() < .25 ? CARVAO : RESTO[m]); }
    else { mat[i] = rnd() < .4 ? FUMACA : VAZIO; vid[i] = 0; }
  } else if (FUMAR[m] && rnd() < FUMAR[m] * .3) { const u = i - W; if (mat[u] === VAZIO) { mat[u] = FUMACA; vid[u] = 0; acorda(u); } }
}
function respinga(i, x, y, m) { mat[i] = FOGO; vid[i] = 20; for (let k = 0; k < 2; k++) goteja(x, y - 1, rs(120), -60 - rnd() * 190, m, 420, pig[i]); arP[(y >> 2) * AW + (x >> 2)] += .8; }

function chamas(i, x, y, m) {
  const v = vid[i]; acorda(i); chQuente[CHI[i]] = 3;
  if (v <= 1 || !clima.ar && m === FOGO && rnd() < .3) { const fuma = m === FOGO && rnd() < .16; mat[i] = fuma ? FUMACA : VAZIO; vid[i] = 0; if (fuma) tem[i] = 200; return; }
  vid[i] = v - 1; tem[i] = Math.max(tem[i], TINI[m] * .92);
  for (let k = 0; k < 2; k++) {
    const j = i + D8[ri(8)], n = mat[j]; if (n === VAZIO || n === m) continue;
    if (POEIRA[n] && vel[j] && rnd() < .7) { let ar = 0; for (let e = 0; e < 8; e++) if (livre(j + D8[e])) ar++; if (ar > 3) { mat[j] = FOGO; vid[j] = 9 + ri(14); tem[j] = 1000; arP[(y >> 2) * AW + (x >> 2)] += .5; acorda(j); descobre('poeira'); continue; } } // po solto no ar queima de uma vez
    if (VERDEIA[n] && m === FOGO) { mat[i] = FOGOVERDE; vid[i] = 18 + ri(16); if (rnd() < .01) tira(j); descobre('chamaverde'); return; }
    if (FLAMA[n]) { if (!vid[j] && rnd() < FLAMA[n] * (m === FOGO ? 1 : 2.5)) acende(j); }
    else if (EAGUA[n] || n === LAMA) { mat[i] = VAPOR; vid[i] = 0; tem[i] = 108; esquenta(j, 14); descobre('apagar'); return; }
    else if (n === CO2 || n === ESPUMA || n === BICARB) { vid[i] = Math.min(vid[i], 2); if (n !== CO2 && rnd() < .05) vira1(j, CO2); descobre('co2'); }
    else if (n === OXIG) { mat[j] = FOGOAZUL; vid[j] = 18 + ri(20); tem[j] = 1700; acorda(j); descobre('oxigenio'); }
    else if (n === NEVE || n === GELO) esquenta(j, 26);
  }
  if (m === PLASMA) return;
  const a = (y >> 2) * AW + (x >> 2), vx = arX[a], vy = arY[a]; let dx = 0, dy = 0;
  if (GY && rnd() < .72) dy = GY > 0 ? -1 : 1; if (rnd() < .42) dx = rnd() < .5 ? -1 : 1;
  if (rnd() < Math.abs(vx)) dx = vx > 0 ? 1 : -1; if (rnd() < Math.abs(vy)) dy = vy > 0 ? 1 : -1;
  let j = i + dx + dy * W;
  if (j !== i) { let n = mat[j]; if (n === VAZIO || (TIPO[n] === T_GAS && !FLAMA[n])) { troca(i, j); vis[j] = tique; } else { j = i + dx; n = mat[j]; if (dx && n === VAZIO) { troca(i, j); vis[j] = tique; } } }
}

/* ---------- pos, liquidos e gases ---------- */
const VMAX = 104;
function cai(i, v, b) {   // desce varios quadradinhos de uma vez, ganhando velocidade
  let n = (v + ri(16)) >> 4; if (n < 1) { vel[i] = v; acorda(i); return i; }
  let j = b; while (--n > 0) { const q = j + GY; if (!livre(q)) break; j = q; }
  vel[i] = v; troca(i, j); vis[j] = tique; return j;
}
function po(i, x, y, m) {
  if (!GY) { if (rnd() < .05) flutua(i); return; }
  const b = i + GY; let v = vel[i] + QUEDA; if (v > VMAX) v = VMAX;
  const lento = LEVEV[m]; if (lento) { // leves: caem devagar e o vento leva
    if (v > lento) v = lento;
    const a = (y >> 2) * AW + (x >> 2), vx = arX[a], vy = arY[a];
    if (rnd() < Math.abs(vx) * 1.4 || (livre(b) && rnd() < .18)) { const s = Math.abs(vx) > .08 ? (vx > 0 ? 1 : -1) : rnd() < .5 ? 1 : -1, j = i + s; if (livre(j)) { troca(i, j); vis[j] = tique; return; } }
    if (vy < -.25 && rnd() < -vy) { const j = i - W; if (livre(j)) { troca(i, j); vis[j] = tique; return; } }
  }
  if (livre(b)) { cai(i, v, b); return; }
  const mb = mat[b], tb = TIPO[mb];
  if (tb === T_LIQ && !corpoEm[b]) {
    if (DENS[mb] < DENS[m]) { vel[i] = 6; if (rnd() < .5 * ESCORRE[mb] + .06) { troca(i, b); vis[b] = tique; } else acorda(i); return; }
    vel[i] = 0;
  }
  const u = i - GY, mu = mat[u];   // po leve dentro de liquido pesado sobe
  if (TIPO[mu] === T_LIQ && DENS[mu] > DENS[m] && rnd() < .4) { troca(i, u); vis[u] = tique; return; }
  if (mb === ESTEIRA_D || mb === ESTEIRA_E) { const s = mb === ESTEIRA_D ? 1 : -1; if (vid[b] === 0 && livre(i + s) && rnd() < .55) { troca(i, i + s); vis[i + s] = tique; return; } acorda(i); }
  if (v > 40 || rnd() < ESCORRE[m]) {
    const s = rnd() < .5 ? 1 : -1;
    for (let k = 0; k < 2; k++) {
      const d = k ? -s : s, l = i + d, q = l + GY, ql = livre(q);
      if (ql && livre(l)) { vel[i] = v >> 1; troca(i, q); vis[q] = tique; return; }
      if (TIPO[mat[q]] === T_LIQ && DENS[mat[q]] < DENS[m] && !corpoEm[q] && rnd() < .3) { troca(i, q); vis[q] = tique; return; }
    }
  } else if (ESCORRE[m] < .5) { if (livre(i + 1 + GY) || livre(i - 1 + GY)) acorda(i); }
  vel[i] = 0;
}
function flutua(i) { const j = i + D8[ri(8)]; if (livre(j)) { troca(i, j); vis[j] = tique; } }
function liquido(i, x, y, m) {
  if (!GY) { // sem peso: o liquido vira gotas soltas que se juntam
    if (rnd() < .22) { const j = i + D8[ri(8)]; if (livre(j)) { let viz = 0; for (let k = 0; k < 8; k++) if (TIPO[mat[j + D8[k]]] === T_LIQ) viz++; if (viz > 2 || rnd() < .06) { troca(i, j); vis[j] = tique; } } } acorda(i); return;
  }
  const b = i + GY; let v = vel[i] + QUEDA; if (v > VMAX) v = VMAX;
  if (livre(b)) { vid[i] = FLAMA[m] ? vid[i] : 0; cai(i, v, b); return; }
  if (m === NITRO && vel[i] > 46) { mat[i] = VAZIO; detona(x, y, EXPLODE[m]); descobre('nitro'); return; }
  const mb = mat[b], d = DENS[m]; vel[i] = 0;
  if (TIPO[mb] === T_LIQ && !corpoEm[b] && DENS[mb] < d && !seJunta(m, mb)) {
    if (rnd() < .55 * Math.min(ESCORRE[m], ESCORRE[mb]) + .02) { troca(i, b); vis[b] = tique; if (mb === OLEO && EAGUA[m]) descobre('oleo'); else if (m === MERCURIO) descobre('mercurio'); } else acorda(i); return;
  }
  if (ESCORRE[m] < 1 && rnd() > ESCORRE[m]) { acorda(i); return; }
  if (mb === ESTEIRA_D || mb === ESTEIRA_E) { const s = mb === ESTEIRA_D ? 1 : -1; if (vid[b] === 0 && livre(i + s)) { troca(i, i + s); vis[i + s] = tique; return; } }
  let s = tin[i] & 1 ? 1 : -1;
  if (livre(i + s) && livre(b + s)) { troca(i, b + s); vis[b + s] = tique; return; }
  if (livre(i - s) && livre(b - s)) { tin[i] ^= 1; troca(i, b - s); vis[b - s] = tique; return; }
  // corre de lado ate achar onde descer
  const cansado = !FLAMA[m] && vid[i] > 70; if (cansado) { if (rnd() < .02) vid[i] = 30; return; }
  let j = i, n = ESPALHA[m], achou = false;
  while (n-- > 0) { const q = j + s; if (!livre(q)) break; j = q; if (livre(q + GY)) { j = q + GY; achou = true; break; } }
  if (j !== i) { if (!FLAMA[m]) vid[i] = achou ? 0 : vid[i] + 1; troca(i, j); vis[j] = tique; return; }
  tin[i] ^= 1;
  if (!leve(i + s, d, m)) return; // do lado tem liquido mais leve: o pesado escorrega por baixo dele
  acorda(i); if (rnd() > ESCORRE[mat[i + s]] * .8) return;
  j = i; n = ESPALHA[m]; achou = false; while (n-- > 0) { const q = j + s; if (!leve(q, d, m)) break; j = q; if (leve(q + GY, d, m)) { j = q + GY; achou = true; break; } }
  if (achou || rnd() < .22) { if (mat[j] === OLEO && (m === AGUA || m === AGUASAL)) descobre('oleo'); troca(i, j); vis[j] = tique; }
}
const seJunta = (a, b) => MIS[a] && MIS[b] && Math.abs(DENS[a] - DENS[b]) < 111; // leite com agua se mistura; oleo nao
const leve = (j, d, de) => { const m = mat[j]; return TIPO[m] === T_LIQ && DENS[m] < d && !corpoEm[j] && !seJunta(de, m); };
function gasoso(i, x, y, m) {
  acorda(i);
  if (SOME[m] && rnd() < SOME[m]) { if (m === BOLHA && rnd() < .5) solta(P_BRILHO, x, y, 0, 0, COR[m * 16 + (tin[i] >> 4)], 8); mat[i] = VAZIO; return; }
  const a = (y >> 2) * AW + (x >> 2), vx = arX[a], vy = arY[a], sb = clima.ar ? SOBE[m] : -.3; let dx = 0, dy = 0;
  if (GY && rnd() < Math.abs(sb)) dy = (sb > 0) === (GY > 0) ? -1 : 1; else if (rnd() < .35) dy = rnd() < .5 ? -1 : 1;
  if (rnd() < .62) dx = rnd() < .5 ? -1 : 1;
  if (rnd() < Math.abs(vx)) dx = vx > 0 ? 1 : -1; if (rnd() < Math.abs(vy)) dy = vy > 0 ? 1 : -1;
  if (!dx && !dy) return;
  let j = i + dx + dy * W, n = mat[j];
  if (n === VAZIO || (TIPO[n] === T_GAS && n !== m && rnd() < .3)) { troca(i, j); vis[j] = tique; return; }
  if (TIPO[n] === T_LIQ && dy && (dy < 0) === (GY > 0) && !corpoEm[j]) { troca(i, j); vis[j] = tique; return; } // borbulha
  j = i + dx; if (dx && mat[j] === VAZIO) { troca(i, j); vis[j] = tique; return; }
  j = i + dy * W; if (dy && mat[j] === VAZIO) { troca(i, j); vis[j] = tique; }
}

/* ---------- reacoes entre vizinhos ---------- */
const RX = new Uint16Array(65536), RXP = [0], RXF = [null];
function reacao(a, b, p, f) { RXP.push(p); RXF.push(f); for (const m of [].concat(a)) for (const n of [].concat(b)) RX[(m << 8) | n] = RXP.length - 1; }
const AGUAS = [AGUA, AGUASAL];
reacao(AGUA, SAL, .06, (i, j) => { vira1(i, AGUASAL); tira(j); descobre('salgada'); });
reacao(AGUAS, TERRA, .012, (i, j) => { vira1(j, LAMA); if (rnd() < .6) tira(i); descobre('lama'); });
reacao(AGUAS, CIMENTO, .1, (i, j) => { vira1(j, CIMOLE); if (rnd() < .5) tira(i); });
reacao([AGUA, AGUASAL, VINAGRE, REFRI], SODIO, .1, (i, j) => {
  const x = j % W, y = (j / W) | 0; descobre('sodio'); vira1(i, HIDROG); esquenta(j, 260); if (rnd() < .5) solta(P_FAISCA, x, y, rs(90), -rnd() * 150, hex('#ffe08a'), 16 + ri(20));
  if (rnd() < .16) { tira(j); detona(x, y, 7); }
});
reacao(VINAGRE, BICARB, .22, (i, j) => { const x = i % W, y = (i / W) | 0; descobre('vulcao'); vira1(i, ESPUMA); if (rnd() < .5) tira(j); else vira1(j, CO2); arP[(y >> 2) * AW + (x >> 2)] += .25; if (rnd() < .5) goteja(x, y - 1, rs(45), -50 - rnd() * 130, ESPUMA); });
reacao(REFRI, MENTA, .3, (i, j) => { const x = i % W, y = (i / W) | 0; descobre('menta'); tira(i); for (let k = 0; k < 3; k++) goteja(x, y - 2, rs(38), -190 - rnd() * 260, rnd() < .8 ? ESPUMA : REFRI); if (rnd() < .05) tira(j); gastaRefri(i); });
reacao(AGUAS, SABAO, .02, (i, j) => { const u = i - W; if (mat[u] === VAZIO || mat[j - W] === VAZIO) { const q = mat[u] === VAZIO ? u : j - W; poe(q, BOLHA); descobre('bolha'); if (rnd() < .08) tira(j); } });
reacao(SABAO, [OLEO, GASOLINA], .03, (i, j) => { vira1(j, ESPUMA); if (rnd() < .3) tira(i); descobre('gordura'); });
reacao(ACIDO, BICARB, .2, (i, j) => { vira1(i, AGUASAL); vira1(j, CO2); descobre('neutro'); });
reacao(AGUAS, PLANTA, .02, (i, j) => { if (cresce(j)) { tira(i); descobre('planta'); } });
reacao(AGUAS, SEMENTE, .02, (i, j) => { const b = j + W; if (mat[b] === TERRA || mat[b] === LAMA || mat[b] === AREIA) { vira1(j, PLANTA); vid[j] = 0; tira(i); descobre('planta'); } });
reacao(SAL, [GELO, NEVE], .02, (i, j) => { vira1(j, AGUASAL); tem[j] = Math.max(tem[j], -6); if (rnd() < .3) tira(i); descobre('salgelo'); });
reacao(AGUASAL, METAL, .0004, (i, j) => { vira1(j, FERRUGEM); descobre('ferrugem'); });
reacao(AGUAS, ESPONJA, .3, (i, j) => { if (vid[j] < 6) { vid[j]++; tira(i); descobre('esponja'); } });
reacao(AGUAS, GELOSECO, .05, (i, j) => { const u = i - W; if (mat[u] === VAZIO) poe(u, NEVOA); esquenta(j, 4); esquenta(i, -1.5); descobre('geloseco'); });
reacao(AGUA, TINTA, .003, (i, j) => { vira1(j, AGUA); });
reacao(AGUAS, FELPA, .05, (i, j) => { if (rnd() < .3) tira(i); vid[j] = 0; });
reacao([VINAGRE, ACIDO], LEITE, .06, (i, j) => { vira1(j, COALHO); if (rnd() < .4) vira1(i, AGUA); descobre('coalhada'); });
reacao(NITROG, [AGUA, AGUASAL, VINAGRE, REFRI, LEITE, TINTA, LAMA], .12, (i, j) => { esquenta(j, -40); descobre('nitrogenio'); });
reacao(OXIG, BRASA, .3, (i, j) => { vira1(i, FOGOAZUL); vid[i] = 24; });

function gastaRefri(i) { for (let k = 0; k < 8; k++) { const j = i + D8[k]; if (mat[j] === REFRI && rnd() < .5) { const x = j % W, y = (j / W) | 0; tira(j); goteja(x, y - 2, rs(30), -160 - rnd() * 280, ESPUMA); } } }
function cresce(i) {
  const s = ri(5), o = s < 2 ? -W : s === 2 ? -W - 1 : s === 3 ? -W + 1 : rnd() < .5 ? 1 : -1; let j = i;
  for (let k = 0; k < 14; k++) { const q = j + o; if (q < W || q >= N - W) return false; if (mat[q] === PLANTA) { j = q; continue; } if (mat[q] !== VAZIO || corpoEm[q]) return false; let viz = 0; for (let e = 0; e < 8; e++) if (mat[q + D8[e]] === PLANTA) viz++; if (viz > 3) return false; poe(q, PLANTA); if (rnd() < .06) { tin[q] = 255; vid[q] = 0; } return true; }
  return false;
}
function reage(i, m) {
  const j = i + D8[ri(8)], n = mat[j]; if (n === VAZIO) return false;
  if (pig[i] !== pig[j] && ACEITA[m] && ACEITA[n]) espalhaCor(i, j, m, n); if (n === m) return false;
  if (m === ACIDO && ACIDA[n] > 0) { acorda(i); if (rnd() < ACIDA[n]) { const metal = n === METAL || n === FERRUGEM; descobre(metal ? 'acidometal' : 'acido'); vira1(j, metal && rnd() < .5 ? HIDROG : rnd() < .12 ? FUMACA : VAZIO); if (rnd() < .28) { mat[i] = VAZIO; return true; } } return false; }
  if ((m === LAVA || m === METALIQ || m === VIDROLIQ) && FLAMA[n] && !vid[j]) { acorda(i); if (rnd() < .2 + FLAMA[n]) acende(j); return false; }
  const r = RX[(m << 8) | n]; if (!r) return MIS[m] && MIS[n] ? seMistura(i, j, m, n) : false; acorda(i);
  if (rnd() < RXP[r]) { RXF[r](i, j); return mat[i] !== m; } return MIS[m] && MIS[n] ? seMistura(i, j, m, n) : false;
}

/* solidos que fazem alguma coisa */
function solidoVivo(i, x, y, m) {
  if (m === TORNEIRA) {
    acorda(i); const j = i + D8[ri(8)], n = mat[j];
    if (!vid[i]) { if (n && TIPO[n] >= T_PO && TIPO[n] <= T_GAS) { vid[i] = n; pig[i] = pig[j]; } } else if (n === VAZIO && !corpoEm[j] && rnd() < .3) { poe(j, vid[i]); pig[j] = pig[i]; } return;
  }
  if (m === RALO) { for (let k = 0; k < 8; k++) { const j = i + D8[k], t = TIPO[mat[j]]; if (t > T_SOLIDO) { tira(j); } } acorda(i); return; }
  if (m === RESIST) { if (!vid[i]) { tem[i] = Math.min(640, tem[i] + 24); chQuente[CHI[i]] = 3; } return; }
  if (m === GELADA) { if (!vid[i]) { tem[i] = -70; chQuente[CHI[i]] = 3; } return; }
  if (m === ESPONJA && vid[i] && rnd() < .002) { const j = i + W; if (mat[j] === VAZIO) { poe(j, AGUA); vid[i]--; } return; }
  if (m === ESPONJA) return;
  if (m === FOGAO) { if (!(vid[i] & 1)) return; // ligado (vid 1): esquenta a si mesmo e o que estiver logo acima da chama
    acorda(i); chQuente[CHI[i]] = 3; if (tem[i] < 235) tem[i] = Math.min(235, tem[i] + 30); let j = i - W; if (mat[j] === FOGAO) return; for (let k = 0; k < 12 && j > W && (mat[j] === VAZIO || TIPO[mat[j]] >= T_GAS); k++) j -= W;
    if (j > W && mat[j] !== FOGAO && tem[j] < 235) { tem[j] = Math.min(235, tem[j] + 40); chQuente[CHI[j]] = 3; acorda(j); } return;
  }
  if (m === FREEZER) { if (!(vid[i] & 1)) return; acorda(i); if (tem[i] > -30) tem[i] = Math.max(-30, tem[i] - 20); chQuente[CHI[i]] = 3; let j = i - W; if (mat[j] === FREEZER) return; for (let k = 0; k < 4 && j > W && mat[j] === METAL; k++) j -= W; if (j > W && mat[j] !== VAZIO && tem[j] > -24) { tem[j] = Math.max(-24, tem[j] - 6); chQuente[CHI[j]] = 3; acorda(j); } return; }
  if (m === PENEIRA) { coa(i); return; }
  if (vid[i] && FLAMA[m]) arde(i, x, y, m);
}
const IDADE = []; // IDADE[material] = o que o tempo faz com ele (arquivo das misturas)
/* liquidos que endurecem, brasas que apagam, espuma que murcha... */
function tempoPassa(i, x, y, m) {
  if (m === CIMOLE) { acorda(i); if (rnd() < .002) { vira1(i, CONCRETO); descobre('concreto'); return true; } }
  else if (m === COLA) { acorda(i); if (rnd() < .0003 && temAr(i)) { vira1(i, CERA); return true; } }
  else if (m === ESPUMA) { acorda(i); if (rnd() < .0035) { if (rnd() < .06) vira1(i, AGUA); else tira(i); return true; } }
  else if (m === BRASA) {
    acorda(i); chQuente[CHI[i]] = 3; tem[i] = Math.max(tem[i], 640); const j = i + D8[ri(8)], n = mat[j];
    if (FLAMA[n] && !vid[j] && rnd() < FLAMA[n]) acende(j); else if (EAGUA[n]) { vira1(i, CARVAO); vira1(j, VAPOR); tem[j] = 112; tem[i] = 80; return true; } else if (n === VAZIO && rnd() < .012) { poe(j, FOGO); vid[j] = 8 + ri(12); }
    if (vid[i] <= 1) { vira1(i, CINZA); return true; } vid[i]--;
  } else if (m === TINTA) {
    if (rnd() < .0012 && livre(i - W) && TIPO[mat[i + W]] === T_SOLIDO) { mancha(x, y + 1, CORB[TINTA], 150); tira(i); return true; } // seca e vira mancha
  } else if (m === NITROG) { acorda(i); if (rnd() < .01) { const u = i - W; if (mat[u] === VAZIO) poe(u, NEVOA); } if (rnd() < .0012) { vira1(i, NEVOA); return true; } }
  else if (m === GELOSECO) { acorda(i); if (rnd() < .02) { const u = i + D4[ri(4)]; if (mat[u] === VAZIO) { poe(u, CO2); if (rnd() < .03) { tira(i); return true; } } } }
  else if (IDADE[m]) return IDADE[m](i, x, y);
  return false;
}

/* ---------- o passo de todos os quadradinhos ---------- */
function passoCelulas() {
  tique = (tique + 1) & 255; if (!tique) tique = 1;
  const g = clima.g; GY = g > .06 ? W : g < -.06 ? -W : 0; QUEDA = Math.max(1, Math.round(2 * Math.min(2.4, Math.abs(g))));
  for (let c = 0, cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++, c++) { // blocos ativos: ele ou um vizinho mexeu
    let a = 0; for (let yy = cy ? -1 : 0; yy <= (cy < CH - 1 ? 1 : 0); yy++) for (let xx = cx ? -1 : 0; xx <= (cx < CW - 1 ? 1 : 0); xx++) a |= chProx[c + yy * CW + xx]; chAtivo[c] = a ? 1 : 0;
  }
  for (let c = 0; c < NC; c++) if (chProx[c]) chProx[c]--;
  const quarto = tique & 3;
  for (let yy = 1; yy < H - 1; yy++) {
    const y = GY >= 0 ? H - 1 - yy : yy, base = (y >> 4) * CW, dir = rnd() < .5, lin = y * W;
    for (let cc = 0; cc < CW; cc++) {
      const cx = dir ? cc : CW - 1 - cc; if (!chAtivo[base + cx]) continue;
      let x0 = Math.max(1, cx << 4), x1 = Math.min(W - 2, (cx << 4) + 15);
      for (let k = x1 - x0, x = dir ? x0 : x1, p = dir ? 1 : -1; k >= 0; k--, x += p) {
        const i = lin + x, m = mat[i]; if (m === 0 || vis[i] === tique) continue;
        const t = TIPO[m];
        if (t === T_SOLIDO) { if (VIVO[m] && ((x + y) & 3) === quarto) solidoVivo(i, x, y, m); continue; }
        if (t === T_FOGO) { if (m === FAISCA) { if (rnd() < .25) tira(i); else { acorda(i); choque(i + D8[ri(8)], 200); } } else chamas(i, x, y, m); continue; }
        if (corpoEm[i] && t <= T_LIQ) { acorda(i); continue; }
        if (VIVO[m]) {
          if (vid[i] && FLAMA[m]) { arde(i, x, y, m); if (mat[i] !== m) continue; }
          if (reage(i, m)) continue;
          if (tempoPassa(i, x, y, m)) continue;
        }
        if (t === T_LIQ) liquido(i, x, y, m); else if (t === T_PO) po(i, x, y, m); else gasoso(i, x, y, m);
      }
    }
  }
}

/* muda a temperatura do lugar: tudo passa a ser recalculado */
function mudaTemperatura(t) { clima.temp = t; chQuente.fill(6); chProx.fill(6); }

/* ---------- calor: passa entre vizinhos conforme o material ---------- */
const FLUXO = .34;
function passoCalor() {
  const amb = clima.temp;
  for (let c = 0, cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++, c++) {
    let a = 0; for (let yy = cy ? -1 : 0; yy <= (cy < CH - 1 ? 1 : 0); yy++) for (let xx = cx ? -1 : 0; xx <= (cx < CW - 1 ? 1 : 0); xx++) a |= chQuente[c + yy * CW + xx]; chQAgora[c] = a ? 1 : 0;
  }
  for (let c = 0, cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++, c++) {
    if (!chQAgora[c]) continue; let quente = false;
    const y1 = Math.min(H - 2, (cy << 4) + 15), x0 = Math.max(1, cx << 4), x1 = Math.min(W - 2, (cx << 4) + 15);
    for (let y = Math.max(1, cy << 4); y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
      const m = mat[i], km = COND[m], cm = CAP[m]; let t = tem[i], j = i + 1, d = t - tem[j];
      if (d > .4 || d < -.4) { const n = mat[j], kn = COND[n], cn = CAP[n], q = d * (km < kn ? km : kn) * FLUXO / (cm + cn); t -= q * cn; tem[j] += q * cm; }
      j = i + W; d = t - tem[j];
      if (d > .4 || d < -.4) { const n = mat[j], kn = COND[n], cn = CAP[n], q = d * (km < kn ? km : kn) * FLUXO / (cm + cn); t -= q * cn; tem[j] += q * cm; }
      if (m === 0) t += (amb - t) * .035; else t += (amb - t) * .0012;
      tem[i] = t;
      if (t > amb + 1.5 || t < amb - 1.5) quente = true;
      if (m && (t >= QUENTE[m] || t <= FRIO[m] || t >= IGNI[m] || t > 170 && (m === OLEO || m === VIDRO))) {
        quente = true;
        if (t >= QUENTE[m]) { if (TIPO[m] === T_LIQ && t > QUENTE[m] + 14) tem[i] = QUENTE[m] + 14; if (rnd() < MUDA[m]) esquentou(i, x, y, m); }
        else if (t <= FRIO[m]) { if (rnd() < MUDA[m]) esfriou(i, m); }
        if (t >= IGNI[m] && !vid[i] && rnd() < .3) acende(i);
        else if (m === OLEO && t > 170) aguaNoOleo(i, x, y);
        else if (m === VIDRO && t > 260) choqueTermico(i);
      }
    }
    if (quente) chQuente[c] = 3; else if (chQuente[c]) chQuente[c]--;
  }
}
function esquentou(i, x, y, m) {
  const n = QUENTEV[m];
  if (n === VAPOR) {
    if (m === AGUASAL && rnd() < .2) { vira1(i, SAL); descobre('evapora'); return; }
    if (FICA[m] && rnd() < FICAP[m]) { const r = FICA[m]; vira1(i, r); if (r === CRISAZUL) descobre('cristalazul'); return; } // a agua vai embora, o que estava dissolvido fica
    vira1(i, VAPOR); tem[i] = 114; arP[(y >> 2) * AW + (x >> 2)] += .12; const u = i - W; if (mat[u] === VAZIO && rnd() < .4) { mat[u] = VAPOR; vid[u] = 1; tin[u] = ri(256); tem[u] = 112; acorda(u); } descobre('ferve'); return;
  }
  if (m === GELO || m === NEVE) descobre('derrete'); else if (m === AREIA) descobre('vidro'); else if (m === METAL) descobre('fundir'); else if (m === CHOCOLATE) descobre('chocolate');
  if (MUDOU[m] && MUDOU[m](i, n)) return;
  vira1(i, n); if (n === LAVA || n === METALIQ || n === VIDROLIQ) tem[i] = Math.max(tem[i], QUENTE[m] + 40);
}
function esfriou(i, m) { const n = FRIOV[m]; if (m === VAPOR && vid[i]) { tira(i); return; } if (ESFRIA[m]) descobre(ESFRIA[m]); vira1(i, n); if (m === LAVA) descobre('lava'); else if (n === GELO) descobre('congela'); else if (n === AGUA) tem[i] = 60; }
function aguaNoOleo(i, x, y) { const j = i + D4[ri(4)], n = mat[j]; if ((EAGUA[n] || n === GELO || n === NEVE) && rnd() < .35) { descobre('oleoagua'); vira1(j, VAPOR); tem[j] = 130; goteja(x, y - 1, rs(110), -70 - rnd() * 170, OLEO, tem[i]); tira(i); arP[(y >> 2) * AW + (x >> 2)] += .7; } }
function choqueTermico(i) { const j = i + D4[ri(4)], n = mat[j]; if (EAGUA[n] && tem[j] < 60 || n === NEVE || n === NITROG) { vira1(i, CACOS); tem[i] = 60; descobre('choquetermico'); for (let k = 0; k < 8; k++) if (mat[i + D8[k]] === VIDRO && rnd() < .6) vira1(i + D8[k], CACOS); som('vidro', i % W, .5); } }

/* ---------- eletricidade: corre por metal, agua (melhor ainda com sal) e recheio ---------- */
let filaE = [];
let tiqueE = 100;
function choque(i, p) {
  if (i < W || i >= N - W) return;
  const m = mat[i];
  if (corpoEm[i]) choqueCorpo(corpoEm[i] - 1, p);
  if (ELET[m] > 0 && ((tiqueE - eletT[i]) & 0xffff) > 16) { eletT[i] = tiqueE; eletP[i] = p; filaE.push(i); if (EAGUA[m]) descobre('choqueagua'); }
  else if (FLAMA[m] > .3 && !vid[i]) acende(i);
}
function passoEletrico() {
  tiqueE = (tiqueE + 1) & 0xffff;
  for (let onda = 0; onda < 9 && filaE.length; onda++) {
    const f = filaE; filaE = [];
    for (let q = 0; q < f.length; q++) {
      const i = f[q], m = mat[i], p = eletP[i] * ELET[m]; acorda(i); if (p < 8 || i < W || i >= N - W) continue;
      if (ELET[m] < 1 && rnd() < .0015) { if (m === SOLCOBRE) { vira1(i, COBREPO); descobre('galvaniza'); } else if (TIPO[m] === T_LIQ && EAGUA[m]) { vira1(i, HIDROG); descobre('eletrolise'); } }
      for (let k = 0; k < 8; k++) {
        const j = i + D8[k], n = mat[j];
        if (corpoEm[j]) choqueCorpo(corpoEm[j] - 1, p);
        if (ELET[n] > 0) { if (((tiqueE - eletT[j]) & 0xffff) > 16) { eletT[j] = tiqueE; eletP[j] = p; filaE.push(j); } }
        else if (FLAMA[n] > .3 && !vid[j] && rnd() < .3) acende(j);
      }
    }
  }
  if (filaE.length > 30000) filaE.length = 0;
}

/* ---------- ar: pressao e vento numa grade mais larga ---------- */
let _abrigo = new Float32Array(0);
function passoAr() {
  const vento = clima.vento, amb = clima.temp; if (_abrigo.length !== AW) _abrigo = new Float32Array(AW);
  for (let y = 1; y < AH - 1; y++) for (let x = 1, a = y * AW + 1; x < AW - 1; x++, a++) {
    const cx = Math.min(W - 2, (x << 2) + ri(4)), cy = Math.min(H - 2, (y << 2) + ri(4)), c = cy * W + cx;
    arMuro[a] = TIPO[mat[c]] === T_SOLIDO ? 1 : 0;
    arP[a] = arP[a] * .985 + (arX[a - 1] - arX[a] + arY[a - AW] - arY[a]) * .32;
    const dt = tem[c] - amb; if (dt > 25 && GY) arY[a] -= Math.min(.05, dt * .00005) * (GY > 0 ? 1 : -1);
  }
  for (let y = 1; y < AH - 1; y++) {
   if (vento) { let f = 1; for (let k = 1; k < AW - 1; k++) { const x = vento > 0 ? k : AW - 1 - k; f = arMuro[y * AW + x] ? 0 : Math.min(1, f + .012); _abrigo[x] = f; } } // atras de um muro quase nao venta
   for (let x = 1, a = y * AW + 1; x < AW - 1; x++, a++) {
    if (arMuro[a]) { arX2[a] = arY2[a] = 0; continue; }
    let vx = arX[a] * .955 + (arP[a] - arP[a + 1]) * .4, vy = arY[a] * .955 + (arP[a] - arP[a + AW]) * .4;
    vx += (arX[a - 1] + arX[a + 1] + arX[a - AW] + arX[a + AW] - 4 * arX[a]) * .06; vy += (arY[a - 1] + arY[a + 1] + arY[a - AW] + arY[a + AW] - 4 * arY[a]) * .06;
    if (vento) vx += (vento * _abrigo[x] - vx) * .03;
    if (arMuro[a + 1] && vx > 0 || arMuro[a - 1] && vx < 0) vx *= .2; if (arMuro[a + AW] && vy > 0 || arMuro[a - AW] && vy < 0) vy *= .2;
    arX2[a] = vx > 3 ? 3 : vx < -3 ? -3 : vx; arY2[a] = vy > 3 ? 3 : vy < -3 ? -3 : vy;
   }
  }
  let t = arX; arX = arX2; arX2 = t; t = arY; arY = arY2; arY2 = t;
}
function sopra(x, y, vx, vy, r) { // vento feito por ventilador, poder, explosao
  const ax = x >> 2, ay = y >> 2, ar = Math.max(1, r >> 2);
  for (let yy = -ar; yy <= ar; yy++) for (let xx = -ar; xx <= ar; xx++) { const X = ax + xx, Y = ay + yy; if (X < 1 || Y < 1 || X >= AW - 1 || Y >= AH - 1 || xx * xx + yy * yy > ar * ar) continue; const a = Y * AW + X; if (arMuro[a]) continue; arX[a] += (vx - arX[a]) * .35; arY[a] += (vy - arY[a]) * .35; }
}
const ventoX = (x, y) => arX[lim(y >> 2, 0, AH - 1) * AW + lim(x >> 2, 0, AW - 1)], ventoY = (x, y) => arY[lim(y >> 2, 0, AH - 1) * AW + lim(x >> 2, 0, AW - 1)];

/* ---------- desenhar com material ---------- */
function pinta(x0, y0, r, m, chance = 1, apaga = false, cor = 0) {
  x0 |= 0; y0 |= 0; const r2 = (r + .4) * (r + .4); let n = 0;
  for (let y = Math.max(1, Math.floor(y0 - r)); y <= Math.min(H - 2, Math.ceil(y0 + r)); y++) for (let x = Math.max(1, Math.floor(x0 - r)); x <= Math.min(W - 2, Math.ceil(x0 + r)); x++) {
    if ((x - x0) * (x - x0) + (y - y0) * (y - y0) > r2) continue; const i = y * W + x, a = mat[i];
    if (apaga) { if (a && DURO[a] < 1e8) { tira(i); tem[i] = clima.temp; n++; } continue; }
    if (rnd() > chance) continue;
    if (a === VAZIO || (TIPO[a] >= T_GAS && TIPO[m] < T_GAS)) { if (corpoEm[i] && TIPO[m] !== T_FOGO && TIPO[m] !== T_GAS) continue; poe(i, m); if (cor) pig[i] = cor; n++; }
    else if (m === CORANTE && cor && ACEITA[a] && a !== CORANTE) { pig[i] = maisPig(pig[i], cor, .2); acorda(i); n++; } // corante pingado dentro do pote
    else if (TIPO[a] === T_LIQ && a !== m && (TIPO[m] === T_PO || TIPO[m] === T_LIQ) && !corpoEm[i] && rnd() < .08) { const q = topoDe(i); if (q > 0) { poe(q, m); if (cor) pig[q] = cor; n++; } } // dedo dentro do liquido: cai por cima
    else if (TIPO[m] === T_FOGO) { if (FLAMA[a] && !vid[i]) acende(i); else if (ELET[a] && m === FAISCA) choque(i, 230); }
  }
  return n;
}
function bloco(x0, y0, x1, y1, m, cor = 0) { for (let y = Math.max(0, y0 | 0); y <= Math.min(H - 1, y1 | 0); y++) for (let x = Math.max(0, x0 | 0); x <= Math.min(W - 1, x1 | 0); x++) { poe(y * W + x, m); if (cor) pig[y * W + x] = cor; } }
function conta(m) { let n = 0; for (let i = 0; i < N; i++) if (mat[i] === m) n++; return n; }

/* explosao: raios saem do centro e perdem forca no que atravessam (parede protege) */
function explodeCelulas(x0, y0, r, forca, op) {
  const raios = Math.ceil(TAU * r * 1.15), quente = op.frio ? -160 : op.calor === undefined ? 700 : op.calor, m1 = 6.4 * r * forca;
  for (let k = 0; k < raios; k++) {
    const an = k / raios * TAU, cx = Math.cos(an), cy = Math.sin(an); let e = m1 * (.75 + rnd() * .5), ant = -1;
    for (let d = 0; d < r && e > 0; d += .8) {
      const x = (x0 + cx * d) | 0, y = (y0 + cy * d) | 0; if (!dentro(x, y)) break; const i = y * W + x; if (i === ant) continue; ant = i;
      const m = mat[i], t = TIPO[m], f = 1 - d / r; acorda(i); chQuente[CHI[i]] = 3;
      if (m === VAZIO || t >= T_GAS) { if (FLAMA[m]) acende(i); else if (op.fogo !== 0 && rnd() < f * .5 * (op.fogo || 1)) { mat[i] = op.chama || FOGO; vid[i] = 6 + ri(24 * f + 8); tem[i] = 1000; } else if (rnd() < .05) { mat[i] = op.frio ? NEVOA : FUMACA; vid[i] = 0; tin[i] = ri(256); } e -= .25; continue; }
      if (DURO[m] >= 1e8) { mancha(x, y, hex('#1c1418'), 90 * f); break; }
      if (EXPLODE[m]) { if (!vid[i]) vid[i] = 2 + ri(5); e -= 2; continue; }
      if (FLAMA[m] > .2 && !op.frio && rnd() < .7) { if (!vid[i]) acende(i); e -= DURO[m] * .6 + .5; if (t !== T_SOLIDO) continue; }
      tem[i] += quente * f * .5; e -= DURO[m] + .8; if (e <= 0) { if (t === T_SOLIDO) tin[i] = tin[i] >> 1; break; }
      if (t === T_SOLIDO) { if (m === VIDRO) { mat[i] = CACOS; } else mat[i] = VAZIO; if (rnd() < .5) solta(P_DETRITO, x, y, cx * rr(60, 300) * f * forca, cy * rr(60, 300) * f * forca - 40, COR[m * 16 + (tin[i] >> 4)], 60 + ri(90)); vid[i] = 0; }
      else if (f > .12) { goteja(x, y, cx * rr(90, 420) * f * forca + rs(30), cy * rr(90, 420) * f * forca - 50, m, tem[i], pig[i]); mat[i] = VAZIO; vid[i] = 0; }
    }
  }
  arP[lim((y0 | 0) >> 2, 1, AH - 2) * AW + lim((x0 | 0) >> 2, 1, AW - 2)] += 9 * forca;
}
/* explosoes pedidas por material: juntam as vizinhas para uma poca nao virar mil explosoes */
const filaBum = [];
function detona(x, y, r) { for (const b of filaBum) if (dist2(b.x, b.y, x, y) < 90) { b.r = Math.min(46, Math.sqrt(b.r * b.r + r * r * .22)); return; } filaBum.push({ x, y, r }); }
function passoBum() { if (!filaBum.length) return; const l = filaBum.splice(0, 4); for (const b of l) explode(b.x, b.y, b.r, .7 + b.r / 40); }
