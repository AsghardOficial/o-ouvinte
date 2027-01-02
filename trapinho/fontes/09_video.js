/* ============================================================================
   09_video: monta a imagem. Primeiro tudo e pintado pixel por pixel numa tela
   pequena (do tamanho do mundo). Depois a placa de video amplia sem borrar e
   poe a luz, o brilho, o calor tremendo e as ondas das explosoes.
   Se o aparelho nao tiver WebGL2, um modo simples desenha o mesmo jogo.
   ========================================================================== */
let tela = new Uint32Array(N), tela8 = new Uint8Array(tela.buffer), fundo = new Uint32Array(N).fill(0xff3a2c34);
let LW = 0, LH = 0, eR, eG, eB, eC, lR, lG, lB, lC, bR, bG, bB, luz8, opac;
const RUI = new Uint8Array(4096); for (let i = 0; i < 4096; i++) RUI[i] = nuvem((i & 63) / 6, (i >> 6) / 6, 21) * 150 + ruido(i & 63, i >> 6, 4) * 105;
const cam = { x: 240, y: 104, z: 2, tx: 240, ty: 104, tz: 2, larg: 0, alt: 0, dpr: 1, baixo: 0, cima: 0, esq: 0, dir: 0, segue: null };
const video = { gl: null, cx: null, canvas: null, modo: '', perdido: false, qual: 1, cinza: 0, tinta: [1, 1, 1], ambiente: [.5, .46, .52], lampadas: [], nLuz: 0, tempoGpu: 0 };
const efeitos = [];   // desenhos dos poderes e engenhocas: {t, dur, passo(dt), desenha()}

function novaTela() { // o mundo mudou de tamanho: refaz tudo que depende dele
  tela = new Uint32Array(N); tela8 = new Uint8Array(tela.buffer); fundo = new Uint32Array(N).fill(0xff3a2c34); camada = new Uint32Array(N); manchas = new Uint32Array(N); temMancha = false; pN = 0; ondas.length = luzes.length = efeitos.length = 0;
  LW = Math.ceil(W / 4); LH = Math.ceil(H / 4); const n = LW * LH, f = () => new Float32Array(n); eR = f(); eG = f(); eB = f(); eC = f(); lR = f(); lG = f(); lB = f(); lC = f(); bR = f(); bG = f(); bB = f(); opac = f(); luz8 = new Uint8Array(n * 4); video.refaz = true;
  cha = new Uint8Array(N); fon = new Uint8Array(N); caixaZ(chaC); caixaZ(gasC); GW = (W >> 1) + 1; GH = (H >> 1) + 1; const g = () => new Float32Array(GW * GH); gA = g(); gR = g(); gG = g(); gB = g(); sA = g(); sR = g(); sG = g(); sB = g(); _gt = g();
}

/* ---------- pincel direto na tela pequena ---------- */
const pontoTela = (x, y, c, a = 256) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; tela[i] = a >= 256 ? c : misturaLuz(tela[i], c, a); };
function misturaLuz(a, b, t) { const A = ((a >>> 24) * (256 - t) + (b >>> 24) * t) >> 8; return ((mix(a, b, t) & 0xffffff) | (A << 24)) >>> 0; } // mistura tambem o quanto brilha
function soma(x, y, c, a = 256) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x, t = tela[i], r = Math.min(255, (t & 255) + ((c & 255) * a >> 8)), g = Math.min(255, ((t >> 8) & 255) + (((c >> 8) & 255) * a >> 8)), b = Math.min(255, ((t >> 16) & 255) + (((c >> 16) & 255) * a >> 8)), A = Math.max(0, (t >>> 24) - a); tela[i] = ((A << 24) | (b << 16) | (g << 8) | r) >>> 0; }
function risco(x0, y0, x1, y1, c, a = 256, gordo = 0) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), y = lerp(y0, y1, k / n); pontoTela(x, y, c, a); if (gordo) { pontoTela(x + 1, y, c, a); pontoTela(x, y + 1, c, a); if (gordo > 1) { pontoTela(x - 1, y, c, a); pontoTela(x, y - 1, c, a); } } } }
function disco(x, y, r, c, a = 256, f) { for (let yy = -Math.ceil(r); yy <= r; yy++) for (let xx = -Math.ceil(r); xx <= r; xx++) { const d = Math.sqrt(xx * xx + yy * yy); if (d > r) continue; if (f) f(x + xx, y + yy, d / r); else pontoTela(x + xx, y + yy, c, a); } }
function anel(x, y, r, c, a = 256, esp = 1) { const n = Math.ceil(r * 6.6) + 4; for (let k = 0; k < n; k++) { const g = k / n * TAU; for (let e = 0; e < esp; e++) pontoTela(x + Math.cos(g) * (r - e), y + Math.sin(g) * (r - e), c, a); } }
function raioTela(x0, y0, x1, y1, c, gordo = 0, solto = 7) { // raio eletrico tremido
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, L / 7 | 0), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1); let px = x0, py = y0; for (let k = 1; k <= n; k++) { const s = k === n ? 0 : rs(solto), x = lerp(x0, x1, k / n) + nx * s, y = lerp(y0, y1, k / n) + ny * s; risco(px, py, x, y, c, 256, gordo); if (rnd() < .16 && gordo) risco(x, y, x + rs(16), y + rs(16), c, 170); px = x; py = y; }
}
/* letrinhas de 3x5 para baloes e placas dentro do mundo */
const LETRA = { A: '757 55', B: '656 56', '0': '75557', '1': '26227', '2': '71747', '3': '71717', '4': '55711', '5': '74717', '6': '74757', '7': '71122', '8': '75757', '9': '75717', '!': '22202', '?': '71202', ':': '02020', '.': '00002', '-': '00700', '+': '02720', '%': '51245', a: '75755', b: '65656', c: '34443', d: '65556', e: '74647', f: '74644', g: '34553', h: '55755', i: '72227', j: '11153', k: '55655', l: '44447', m: '57755', n: '65555', o: '75557', p: '65644', q: '75573', r: '65655', s: '34216', t: '72222', u: '55557', v: '55552', w: '55775', x: '55255', y: '55222', z: '71247', ' ': '00000', "'": '22000' };
function escreve(x, y, s, c, a = 256) { for (const ch of String(s).toLowerCase()) { const l = LETRA[ch] || LETRA['?']; for (let v = 0; v < 5; v++) { const b = +l[v] || 0; for (let u = 0; u < 3; u++) if (b & (4 >> u)) pontoTela(x + u, y + v, c, a); } x += 4; } }

/* ---------- pintura do mundo ---------- */
const ESCURO = 0xff140c12;
/* ---------- labaredas e fumaca: campos macios que as celulas alimentam ---------- */
const caixaZ = c => { c.x0 = c.y0 = 1e9; c.x1 = c.y1 = -1; }, chaC = { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }, gasC = { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }, cabe1 = (c, x, y) => { if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y; };
let cha = new Uint8Array(0), fon = new Uint8Array(0), GW = 0, GH = 0, gA, gR, gG, gB, sA, sR, sG, sB, _gt, _chQ = 0, _chT = 0, _chA = 0; // cha: forca da chama; os 2 bits de baixo dizem a cor
const CORCHA = new Uint32Array(32); [['#5e1610', '#8e2210', '#c63c12', '#f06a1c', '#ff9a2e', '#ffc64c', '#ffe88a', '#fffbe2'], ['#101e5e', '#173a9c', '#245fd8', '#3f8ef6', '#6ab8ff', '#a2dcff', '#d8f4ff', '#ffffff'], ['#45145e', '#76249a', '#a83cd0', '#dc64f0', '#f796f6', '#ffbef4', '#ffe2fb', '#ffffff'], ['#0e4a1a', '#157a2a', '#20b03c', '#3fe05a', '#78f884', '#aeffb0', '#deffdc', '#ffffff']].forEach((l, k) => l.forEach((c, n) => { CORCHA[k * 8 + n] = brilha(hex(c)); }));
const COMECHA = new Uint8Array(256); COMECHA[FOGOAZUL] = 1; COMECHA[PLASMA] = 2; COMECHA[FOGOVERDE] = 3;
const corCel = i => { const m = mat[i], c = COR[m * 16 + (tin[i] >> 4)]; if (m === LOUCA && vid[i] === 8) return mix(0xffc86a30, c, 50); return pig[i] && ACEITA[m] ? pinte(c, m, pig[i]) : c; }, mesclaVe = (m, j) => { const n = mat[j]; return n !== m && MIS[n] && TIPO[n] === T_LIQ; };
const BAYER = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16)), VEU = new Float32Array(256).map((_, k) => 1 - Math.exp(-k / 64 * 2.3));
function fonte(i, v, t) { if (i < W || i >= N - W) return; if ((fon[i] & 252) < v) fon[i] = (v & 252) | t; cabe1(chaC, i % W, (i / W) | 0); }
function passoChama() {
  _chT += Math.min(3, (cena.tempo - _chA) * 60); if (cena.tempo < _chA) _chT = 1; _chA = cena.tempo; if (chaC.y1 < 0) return; let voltas = Math.min(2, Math.floor(_chT + .05)); _chT -= voltas; if (!voltas) return; const x0 = Math.max(2, chaC.x0 - 3), x1 = Math.min(W - 3, chaC.x1 + 3), y0 = Math.max(1, chaC.y0 - 3), y1 = Math.min(H - 2, chaC.y1 + 1), ve = clima.vento * 60;
  while (voltas--) {
    _chQ++; caixaZ(chaC); for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
      const f = fon[i]; let v = 0, t = 0; if (TIPO[mat[i]] !== T_SOLIDO) { const r = RUI[((y + (_chQ << 1)) & 63) << 6 | (x & 63)], j = i + W + (r < 66 - ve ? -1 : r > 190 - ve ? 1 : 0), c = cha[j]; t = c & 3; v = ((cha[j - 1] + c * 2 + cha[j + 1]) >> 2) - 3 - (r & 3) - (RUI[(((_chQ >> 1) + (y >> 2)) & 63) << 6 | (((x + (_chQ >> 3)) >> 1) & 63)] >> 4); }
      if ((f & 252) > v) { v = f; t = f & 3; } if (!voltas) fon[i] = 0; if (v > 8) { cha[i] = (v & 252) | t; cabe1(chaC, x, y); } else cha[i] = 0;
    }
  }
}
function pintaChama() {
  if (chaC.y1 < 0) return; for (let y = Math.max(0, chaC.y0); y <= chaC.y1; y++) for (let x = Math.max(0, chaC.x0), i = y * W + x; x <= chaC.x1; x++, i++) {
    const v = cha[i]; if (v < 26) continue; const n = Math.min(7, (v - 26) / 29 | 0), c = CORCHA[(v & 3) * 8 + n]; tela[i] = n < 1 ? misturaLuz(tela[i], c, 110) : corpoEm[i] > 0 ? misturaLuz(tela[i], c, n < 3 ? 80 : 150) : n < 2 ? misturaLuz(tela[i], c, 210) : c; if (n > 3 && !((x | y) & 1)) { const l = (y >> 2) * LW + (x >> 2), k = v & 3; brilhaEm(l, k === 1 ? FOGOAZUL : k === 3 ? FOGOVERDE : k ? PLASMA : FOGO, .1); eC[l] += .05; }
  }
}
function borraGas(a) { for (let y = 0; y < GH; y++) for (let x = 0, i = y * GW; x < GW; x++, i++) _gt[i] = (a[i] * 2 + (x ? a[i - 1] : 0) + (x < GW - 1 ? a[i + 1] : 0)) * .25; for (let i = 0, n = GW * GH; i < n; i++) a[i] = (_gt[i] * 2 + (i >= GW ? _gt[i - GW] : 0) + (i < n - GW ? _gt[i + GW] : 0)) * .25; }
function pintaGases() { // fumaca, vapor e gases: nuvem macia com pontilhado de pixel
  if (gasC.y1 < 0) return; for (const a of [gA, gR, gG, gB]) { borraGas(a); borraGas(a); } const n = GW * GH; let some = true; for (let i = 0; i < n; i++) { sA[i] += (gA[i] - sA[i]) * .22; sR[i] += (gR[i] - sR[i]) * .22; sG[i] += (gG[i] - sG[i]) * .22; sB[i] += (gB[i] - sB[i]) * .22; }
  let nx0 = 1e9, nx1 = -1, ny0 = 1e9, ny1 = -1; const X0 = Math.max(1, gasC.x0 - 8), X1 = Math.min(W - 2, gasC.x1 + 8), Y0 = Math.max(1, gasC.y0 - 8), Y1 = Math.min(H - 2, gasC.y1 + 8);
  for (let y = Y0; y <= Y1; y++) for (let x = X0, i = y * W + X0; x <= X1; x++, i++) {
    const d = BAYER[(y & 3) << 2 | (x & 3)], g = ((y + (d > .5 ? 1 : 0)) >> 1) * GW + ((x + (((d * 16) | 0) & 1)) >> 1), A = sA[g]; if (A < .012) continue; some = false; if (x < nx0) nx0 = x; if (x > nx1) nx1 = x; if (y < ny0) ny0 = y; ny1 = y; if (TIPO[mat[i]] === T_SOLIDO) continue;
    const a = Math.floor(VEU[Math.min(255, A * 64) | 0] * 9 + d) / 9; if (a <= 0) continue; const k = 1 / A, c = (0xff000000 | Math.min(255, sB[g] * k) << 16 | Math.min(255, sG[g] * k) << 8 | Math.min(255, sR[g] * k)) >>> 0; tela[i] = misturaLuz(tela[i], c, (a * 236) | 0);
  }
  for (const a of [gA, gR, gG, gB]) a.fill(0); if (some) { caixaZ(gasC); for (const a of [sA, sR, sG, sB]) a.fill(0); } else { gasC.x0 = nx0; gasC.x1 = nx1; gasC.y0 = ny0; gasC.y1 = ny1; }
}
function pintaMundo() {
  const FU = cena.fundoDom || fundo, q = cena.quadro, t1 = q >> 2, t2 = q >> 3, SO = 2 + 3 * W, fund = _fundoCol; if (fund.length !== W) { _fundoCol = new Uint8Array(W); return pintaMundo(); } fund.fill(0); eR.fill(0); eG.fill(0); eB.fill(0); eC.fill(0);
  preparaTraco(); const pintado = !!(mapaAtual && mapaAtual.pintado), risca = (a, k) => a > 0 && a !== k && _kz[a] > (k > 0 ? _kz[k] : 0) && (k <= 0 || _ku[a] !== _ku[k]);
  for (let y = 0, i = 0; y < H; y++) {
    const ll = (y >> 2) * LW, borda = y === 0 || y === H - 1;
    for (let x = 0; x < W; x++, i++) {
      const m = mat[i], k = corpoEm[i], t = TIPO[m]; let c;
      if (!borda && x && (risca(corpoEm[i - 1], k) || risca(corpoEm[i + 1], k) || risca(corpoEm[i - W], k) || risca(corpoEm[i + W], k)) && t !== T_FOGO) { tela[i] = t === T_LIQ && OPACO[m] < 250 && corpoEm[i] <= 0 ? mix(TRACO, CORB[m], 60) : TRACO; fund[x] = 0; continue; }
      if (k > 0) { // corpo
        c = camada[i]; fund[x] = 0;
        const A = c >>> 24; if (A < 200) { const l = ll + (x >> 2), f = (1 - A / 255) * .34; eR[l] += (c & 255) / 255 * f; eG[l] += ((c >> 8) & 255) / 255 * f; eB[l] += ((c >> 16) & 255) / 255 * f; }
        if (t === T_FOGO) { if (m === FAISCA) c = corFogo(i, m, x, y, q); else fonte(i, 150, COMECHA[m]); brilhaEm(ll + (x >> 2), m, .2); }
        else if (t === T_LIQ && OPACO[m] < 250) c = mix(c, pig[i] ? corCel(i) : CORB[m], 70);
        tela[i] = c; continue;
      }
      if (t === T_SOLIDO) {
        fund[x] = 0; if (pintado && m === PAREDE) c = FU[i]; // no laboratorio a parede ja vem pintada
        else {
          c = corCel(i); if (y && TIPO[mat[i - W]] !== T_SOLIDO) c = mix(c, 0xffffffff, 46); else if (y < H - 1 && TIPO[mat[i + W]] !== T_SOLIDO) c = mix(c, ESCURO, 90); if (x && TIPO[mat[i - 1]] !== T_SOLIDO) c = mix(c, 0xffffffff, 22); else if (x < W - 1 && TIPO[mat[i + 1]] !== T_SOLIDO) c = mix(c, ESCURO, 56);
          if (OPACO[m] < 250) c = mix(FU[i], c, OPACO[m]);
        }
        if (y > 3 && y < H - 1) { if (corpoEm[i - W] > 0) c = mix(c, ESCURO, 96); else if (corpoEm[i - W * 2] > 0) c = mix(c, ESCURO, 64); else if (corpoEm[i - W * 3] > 0) c = mix(c, ESCURO, 34); } const mt = temMancha && pintado ? manchas[i] : 0; if (mt) c = mix(c, mt, (mt >>> 24) * .8 | 0); // sombra de quem esta em cima, e as manchas
        if (m === FOGAO || m === FREEZER) { const on = vid[i] & 1; if (vid[i] & 2) { c = on ? 0xff6cf07c : 0xff4040c8; if (on) { eG[ll + (x >> 2)] += .1; } } else if (m === FREEZER) { if (!on) c = mix(c, ESCURO, 110); else { if (y % 3 === 0 && x % 9 > 1) c = mix(c, 0xffffffff, 90); eB[ll + (x >> 2)] += .035; eG[ll + (x >> 2)] += .02; } } else if (!on) c = mix(c, ESCURO, 60); }
        if (m === FOGAO && vid[i] & 1 && y && TIPO[mat[i - W]] !== T_SOLIDO && corpoEm[i - W] <= 0) { c = mix(c, hex('#ff7a1e'), 150); if (x % 5 !== 0) fonte(i - W, 150 + (RUI[((x >> 1) + q & 63) << 6 | (x & 63)] >> 2), 0); brilhaEm(ll + (x >> 2), FOGO, .09); }
        if (m === ESTEIRA_D || m === ESTEIRA_E) { if (!vid[i]) { const s = m === ESTEIRA_D ? -(q >> 1) : q >> 1; if (((x + s) & 7) < 2) c = mix(c, 0xffb0a8b8, 80); } }
        else if (vid[i] && FLAMA[m]) { c = ((q >> 1) + x + y * 3) % 5 < 2 ? COR_FOGO[30 + (RUI[((y - q) & 63) << 6 | (x & 63)] >> 3)] : mix(c, ESCURO, 130); brilhaEm(ll + (x >> 2), FOGO, .1); if (TIPO[mat[i - W]] !== T_SOLIDO) fonte(i - W, 216, COMECHA[CHAMA[m]]); else if (TIPO[mat[i - 1]] !== T_SOLIDO) fonte(i - 1, 150, 0); else if (TIPO[mat[i + 1]] !== T_SOLIDO) fonte(i + 1, 150, 0); }
        const T = tem[i]; if (T > 430) { const g = lim((T - 430) / 900, 0, 1); c = meiaLuz(mix(c, COR_BRASA[(g * 63) | 0], (70 + g * 186) | 0), 255 - ((g * 245) | 0)); const l = ll + (x >> 2); eR[l] += g * .12; eG[l] += g * .05; eB[l] += g * .012; eC[l] += g * .06; } else if (T < -18) c = mix(c, 0xfffff0dc, Math.min(110, -T) | 0);
        if (eletT[i] && ((tiqueE - eletT[i]) & 0xffff) < 9 && (i * 7 + q) % 3 === 0) { c = 0x00fff4d8; eB[ll + (x >> 2)] += .1; eG[ll + (x >> 2)] += .05; }
      } else {
        c = k < 0 ? camada[i] : FU[i]; if (k === 0 && !borda && x && (corpoEm[i - 1] < 0 || corpoEm[i + 1] < 0 || corpoEm[i - W] < 0 || corpoEm[i + W] < 0)) c = mix(c, ESCURO, 130); const mc = temMancha ? manchas[i] : 0; if (mc) c = mix(c, mc, mc >>> 24); // papel de parede com as manchas
        if (!pintado && i > SO && TIPO[mat[i - SO]] === T_SOLIDO) c = mix(c, ESCURO, 92);
        if (m === VAZIO) fund[x] = 0;
        else if (t === T_LIQ) {
          const acima = mat[i - W], sup = TIPO[acima] !== T_LIQ && corpoEm[i - W] <= 0; if (sup) fund[x] = 0; else if (fund[x] < 250) fund[x]++; const f = fund[x]; let l;
          if (m === LAVA) { const n = RUI[((y * 2 - t2) & 63) << 6 | ((x + (RUI[((y + t2) & 63) << 6 | (x & 63)] >> 4)) & 63)], g = lim((tem[i] - 680) / 520, 0, 1); l = COR_FOGO[lim(20 + g * 18 + (n >> 4) + (sup ? 12 : 0), 8, 60) | 0]; if (n < 60 && !sup) l = mix(l, 0x001a1040, 90); brilhaEm(ll + (x >> 2), m, .16 + g * .1); c = video.lavaCalma ? mix(l, sup ? 0xff3fd2ff : 0xff1450dc, sup ? 220 : 178) : l; }
          else {
            l = corCel(i); let op = OPACO[m]; if (MIS[m] && i < N - W) { if (mesclaVe(m, i + 1)) { l = mix(l, corCel(i + 1), 112); op = (op + OPACO[mat[i + 1]]) >> 1; } if (mesclaVe(m, i + W)) { l = mix(l, corCel(i + W), 90); op = (op + OPACO[mat[i + W]]) >> 1; } } if (pig[i] && ACEITA[m]) op = Math.max(op, (corPig(pig[i]) >>> 24) * .86 | 0); const onda = RUI[((y * 3 + t1) & 63) << 6 | ((x + t1) & 63)]; if (sup) l = mix(l, 0xffffffff, 96 + (onda >> 3)); else { l = mix(l, ESCURO, Math.min(92, f * 1.7) | 0); if (onda > 196) l = mix(l, 0xffffffff, 26); if (f === 1) l = mix(l, 0xffffffff, 34); }
            if (CINTILA[m] && (i * 31 + (q >> 2) * 7 + tin[i]) % 23 === 0) l = mix(l, brilha(COR[GLITTER * 16 + ((i * 7 + (q >> 3)) & 15)]), 220);
            c = op < 250 ? mix(c, l, Math.min(250, op + Math.min(56, f))) : l; if (l >>> 24 !== 255) c = meiaLuz(c, l >>> 24); if (LUZ_R[m] + LUZ_G[m] > 0) brilhaEm(ll + (x >> 2), m, .1); if (vid[i] && FLAMA[m]) { const k = COMECHA[CHAMA[m]]; c = k === 1 ? mix(c, 0x00ff9040, 140) : k === 3 ? mix(c, 0x0050e040, 150) : COR_FOGO[(26 + (onda >> 3)) & 63]; brilhaEm(ll + (x >> 2), CHAMA[m], .12); if (sup) fonte(i - W, 244, k); }
            if (eletT[i] && ((tiqueE - eletT[i]) & 0xffff) < 12 && (i * 13 + q) % 5 === 0) { c = 0x00fff6e0; eB[ll + (x >> 2)] += .06; eG[ll + (x >> 2)] += .03; }
          }
        } else if (t === T_PO) {
          fund[x] = 0; let l = m === BRASA ? COR_FOGO[(22 + ((RUI[((y + t1) & 63) << 6 | (x & 63)]) >> 3)) & 63] : corCel(i); if (m !== BRASA) { if (CINTILA[m] && (i * 13 + (q >> 2) * 5) % 11 === 0) l = 0xffffffff; if (TIPO[mat[i - W]] !== T_PO && TIPO[mat[i - W]] !== T_SOLIDO) l = mix(l, 0xffffffff, 40); if (vid[i] && FLAMA[m]) { l = COR_FOGO[(30 + (RUI[((y + q) & 63) << 6 | (x & 63)] >> 3)) & 63]; brilhaEm(ll + (x >> 2), m === TERMITE ? PLASMA : FOGO, .2); fonte(i - W, 226, COMECHA[CHAMA[m]]); } const T = tem[i]; if (T > 430) { const g = lim((T - 430) / 900, 0, 1); l = meiaLuz(mix(l, COR_BRASA[(g * 63) | 0], (60 + g * 196) | 0), 255 - ((g * 245) | 0)); eR[ll + (x >> 2)] += g * .1; eG[ll + (x >> 2)] += g * .04; } } else brilhaEm(ll + (x >> 2), m, .14);
          c = OPACO[m] < 250 ? mix(c, l, OPACO[m]) : l; if (l >>> 24 !== 255) c = meiaLuz(c, l >>> 24);
        } else if (t === T_GAS) { fund[x] = 0; const g = (y >> 1) * GW + (x >> 1), o = OPACO[m] / 255, k = COR[m * 16 + (tin[i] >> 4)]; gA[g] += o; gR[g] += (k & 255) * o; gG[g] += ((k >> 8) & 255) * o; gB[g] += ((k >> 16) & 255) * o; cabe1(gasC, x, y); }
        else { fund[x] = 0; if (m === FAISCA) { c = corFogo(i, m, x, y, q); brilhaEm(ll + (x >> 2), m, .5); } else { fonte(i, 96 + Math.min(116, vid[i] * 4), COMECHA[m]); brilhaEm(ll + (x >> 2), m, .16); } eC[ll + (x >> 2)] += .06; }
      }
      tela[i] = c;
    }
  }
}
let _fundoCol = new Uint8Array(0);
/* contorno: quem esta na frente risca 1 pixel preto em volta; as pecas do mesmo boneco nao se riscam entre si */
const TRACO = 0xff141111; let _ku = new Int32Array(300), _kz = new Float32Array(300), _kg = new Uint8Array(300);
function preparaTraco() {
  const n = corpos.length; if (_ku.length < n + 2) { _ku = new Int32Array(n * 2); _kz = new Float32Array(n * 2); _kg = new Uint8Array(n * 2); }
  for (let i = 0; i < n; i++) { const b = corpos[i], bo = b.boneco && !b.solto ? b.boneco : null; _ku[i + 1] = bo ? -bo.grupo : b.id; _kz[i + 1] = b.semTraco ? -1 : (b.z + 50) * 1000 + i + 1; _kg[i + 1] = b.boneco ? bo ? GRUPO[b.parte] || 1 : 1 : 0; }
}
/* luz do boneco: o corpo inteiro e uma peca so. A luz vem de cima, pela esquerda; a sombra cai embaixo e na direita (1, 2, 3 e 4 pixels da borda) */
const LUZE = [6, 15, 7, 1], LUZD = [-78, -33, -9, 0], LUZC = [31, 29, 14, 2], LUZB = [-109, -22, -2, 0], VINCO = -44, FRENTE = [0, 0, 9, 10, 1, 2]; let _lg = new Uint8Array(0), _ld = new Int16Array(0);
function luzUniao(g, D, w, h) {
  for (let y = 0; y < h; y++) { let k = 0, i = y * w; for (let x = 0; x < w; x++, i++) if (g[i]) { if (k < 4) D[i] += LUZE[k]; k++; } else k = 0; k = 0; i--; for (let x = 0; x < w; x++, i--) if (g[i]) { if (k < 4) D[i] += LUZD[k]; k++; } else k = 0; }
  for (let x = 0; x < w; x++) { let k = 0, i = x; for (let y = 0; y < h; y++, i += w) if (g[i]) { if (k < 4) D[i] += LUZC[k]; k++; } else k = 0; k = 0; i -= w; for (let y = 0; y < h; y++, i -= w) if (g[i]) { if (k < 4) D[i] += LUZB[k]; k++; } else k = 0; }
}
function comLuz(c, d) { const f = (lim(218 + d, 84, 253) * 1.1743) | 0, r = (c & 255) * f >> 8, g = ((c >> 8) & 255) * f >> 8, b = ((c >> 16) & 255) * f >> 8; return ((c & 0xff000000) | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)) >>> 0; }
const _caixas = new Map();
function pintaBonecos() {
  _caixas.clear(); for (const b of corpos) { if (!b.boneco || b.morto || b.escondido) continue; const u = b.solto ? b.id : -b.boneco.grupo, r = b.raio + 2; let c = _caixas.get(u); if (!c) _caixas.set(u, c = [1e9, 1e9, -1e9, -1e9, b.solto ? null : b.boneco]); c[0] = Math.min(c[0], b.x - r); c[1] = Math.min(c[1], b.y - r); c[2] = Math.max(c[2], b.x + r); c[3] = Math.max(c[3], b.y + r); }
  for (const [u, c] of _caixas) {
    const x0 = Math.max(0, c[0] | 0), y0 = Math.max(0, c[1] | 0), x1 = Math.min(W - 1, c[2] | 0), y1 = Math.min(H - 1, c[3] | 0), w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 2 || h < 2) continue; if (_lg.length < w * h) { _lg = new Uint8Array(w * h); _ld = new Int16Array(w * h); } const g = _lg.subarray(0, w * h), D = _ld.subarray(0, w * h); D.fill(0);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0, j = (y0 + y) * W + x0; x < w; x++, i++, j++) { const k = corpoEm[j]; g[i] = k > 0 && _ku[k] === u ? _kg[k] : 0; } luzUniao(g, D, w, h);
    if (c[4]) { // vinco onde um braco ou uma perna passa na frente do corpo, menos perto da junta
      const bo = c[4], e = bo.esc, J = [null, null, 'ombroE', 'ombroD', 'virilhaE', 'virilhaD'].map((n, q) => { const p = n && bo.j[n]; if (!p || !p.viva) return [1e6, 1e6, 0]; const m = paraMundo(p.a, p.ax, p.ay); return [m[0] - x0, m[1] - y0, (q < 4 ? 26 : 49) * e * e]; });
      for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) { const a = g[i]; if (a < 2) continue; let v = false; for (const q of [i - 1, i + 1, i - w, i + w]) { const b = g[q]; if (b && b !== a && FRENTE[b] < FRENTE[a]) { v = true; break; } } if (v && (x + .5 - J[a][0]) ** 2 + (y + .5 - J[a][1]) ** 2 > J[a][2]) D[i] = Math.min(D[i], 0) + VINCO; }
    }
    for (let y = 0, i = 0; y < h; y++) for (let x = 0, j = (y0 + y) * W + x0; x < w; x++, i++, j++) if (g[i] && D[i]) { const q = tela[j]; if (q >>> 24 > 200 && q !== TRACO) tela[j] = comLuz(q, D[i]); }
  }
}
const brilhaEm = (l, m, f) => { eR[l] += LUZ_R[m] * f; eG[l] += LUZ_G[m] * f; eB[l] += LUZ_B[m] * f; };
function corFogo(i, m, x, y, q) { const v = vid[i]; if (m === FAISCA) return q & 1 ? 0x00ffffff : 0x00ffe8a0; const n = RUI[((y + q) & 63) << 6 | (x & 63)] >> 4; let k = Math.min(63, v * 1.5 + n + 4) | 0; return m === FOGO ? COR_FOGO[k] : m === FOGOAZUL ? COR_AZUL[k] : COR_PLASMA[k]; }

/* cordas, linhas, molas e varas entre corpos */
function pintaLinhas() {
  for (const j of juntas) {
    if (!j.comp || !j.cor) continue; const A = j.a === MUNDO ? [j.ax, j.ay] : paraMundo(j.a, j.ax, j.ay), B = j.b === MUNDO ? [j.bx, j.by] : paraMundo(j.b, j.bx, j.by), L = Math.hypot(B[0] - A[0], B[1] - A[1]), folga = Math.max(0, j.comp - L);
    if (j.tipo === 'mola') { const n = Math.max(6, Math.min(40, j.comp / 3 | 0)) * 2, nx = -(B[1] - A[1]) / (L || 1), ny = (B[0] - A[0]) / (L || 1); let px = A[0], py = A[1]; for (let k = 1; k <= n; k++) { const s = k === n ? 0 : (k & 1 ? 1 : -1) * 2.6, x = lerp(A[0], B[0], k / n) + nx * s, y = lerp(A[1], B[1], k / n) + ny * s; risco(px, py, x, y, k & 1 ? j.cor : mix(j.cor, ESCURO, 90)); px = x; py = y; } }
    else if (j.tipo === 'vara') { risco(A[0], A[1] + 1, B[0], B[1] + 1, mix(j.cor, ESCURO, 110)); risco(A[0], A[1], B[0], B[1], j.cor); risco(A[0], A[1] - 1, B[0], B[1] - 1, mix(j.cor, 0xffffffff, 70)); }
    else { const sag = Math.sqrt(folga * Math.max(L, 6)) * .62 * Math.sign(clima.g || 1), n = Math.max(4, L / 3 | 0); let px = A[0], py = A[1]; for (let k = 1; k <= n; k++) { const t = k / n, x = lerp(A[0], B[0], t), y = lerp(A[1], B[1], t) + 4 * sag * t * (1 - t); risco(px, py, x, y, (k & 1) && !j.fina ? mix(j.cor, ESCURO, 60) : j.cor); if (!j.fina) pontoTela(x, y + 1, mix(j.cor, ESCURO, 120)); px = x; py = y; } }
  }
}
function pintaParticulas() {
  for (let p = 0; p < pN; p++) {
    const x = pX[p] | 0, y = pY[p] | 0; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue; const i = y * W + x, c = pC[p], k = pK[p], v = pV[p] / pV0[p], l = (y >> 2) * LW + (x >> 2);
    if (k === P_GOTA) { tela[i] = pT[p] > 480 ? COR_FOGO[40] : c; const s = Math.abs(pVX[p]) + Math.abs(pVY[p]); if (s > 120) { const n = i - Math.sign(pVX[p]) * (Math.abs(pVX[p]) > Math.abs(pVY[p]) ? 1 : 0) - Math.sign(pVY[p]) * (Math.abs(pVY[p]) >= Math.abs(pVX[p]) ? W : 0); tela[n] = mix(tela[n], c, 150); } if (pT[p] > 480 || LUZ_R[pM[p]] > .5) { eR[l] += .22; eG[l] += .1; } }
    else if (k === P_FAISCA) { const f = v > .5 ? 256 : 90 + v * 330; tela[i] = misturaLuz(tela[i], c, Math.min(256, f) | 0); pontoTela(pX[p] - pVX[p] * .012, pY[p] - pVY[p] * .012, c, (f * .6) | 0); eR[l] += (c & 255) / 255 * .12 * v; eG[l] += ((c >> 8) & 255) / 255 * .1 * v; eB[l] += ((c >> 16) & 255) / 255 * .1 * v; }
    else if (k === P_FELPA) { const a = v < .2 ? (v * 1280) | 0 : 256; tela[i] = mix(tela[i], c, a); tela[i + 1] = mix(tela[i + 1], c, a >> 1); tela[i + W] = mix(tela[i + W], mix(c, 0xffb0a090, 90), a >> 1); }
    else if (k === P_POEIRA) { const a = (v * 130) | 0; tela[i] = mix(tela[i], c, a); if (v > .4) { tela[i + 1] = mix(tela[i + 1], c, a >> 1); tela[i - W] = mix(tela[i - W], c, a >> 1); tela[i - 1] = mix(tela[i - 1], c, a >> 1); tela[i + W] = mix(tela[i + W], c, a >> 2); } }
    else if (k === P_BRILHO || k === P_ESTRELA) { const g = k === P_ESTRELA ? 1 : Math.sin(v * PI); tela[i] = misturaLuz(tela[i], c, Math.min(256, g * 300) | 0); if (g > .5 && (k === P_BRILHO || v > .4)) { const a = 130; tela[i - 1] = misturaLuz(tela[i - 1], c, a); tela[i + 1] = misturaLuz(tela[i + 1], c, a); tela[i - W] = misturaLuz(tela[i - W], c, a); tela[i + W] = misturaLuz(tela[i + W], c, a); } eR[l] += (c & 255) / 255 * .05 * g; eG[l] += ((c >> 8) & 255) / 255 * .05 * g; eB[l] += ((c >> 16) & 255) / 255 * .05 * g; }
    else tela[i] = c;
  }
}
/* balao de fala do boneco, com letrinha */
function pintaBaloes() { for (const bo of bonecos) { const b = bo.balao, C = bo.p.cabeca; if (!b || !C || C.morto) continue; const s = b.b, w = s.length * 4 + 3, k = Math.min(1, (b.t0 - b.t) / 6, b.t / 8), x = Math.round(C.x + 7 * bo.esc), y = Math.round(C.y - 16 * bo.esc - k * 3); if (k < .3) continue; const cr = 0xfffaf6f4, bo2 = TRACO; for (let v = -1; v < 10; v++) for (let u = -1; u < w + 1; u++) { const canto = (u < 0 || u >= w) && (v < 0 || v >= 9); if (canto) continue; pontoTela(x + u, y + v, u < 0 || v < 0 || u >= w || v >= 9 ? bo2 : cr); } pontoTela(x + 1, y + 9, cr); pontoTela(x, y + 10, bo2); pontoTela(x + 1, y + 10, bo2); pontoTela(x + 2, y + 9, cr); pontoTela(x + 3, y + 9, bo2); escreve(x + 2, y + 2, s, s === '!' ? 0xff3a3ad0 : 0xff40304a); } }

/* ---------- luz: espalha pelos vaos e perde forca nas paredes ---------- */
function espalhaLuz(L, E, voltas) {
  const n = LW * LH; L.set(E); for (let v = 0; v < voltas; v++) {
    for (let y = 1; y < LH - 1; y++) { let i = y * LW + 1; for (let x = 1; x < LW - 1; x++, i++) { const o = opac[i], a = L[i - 1] * o, b = L[i - LW] * o, c = L[i - LW - 1] * o * .955, d = L[i - LW + 1] * o * .955; let m = L[i]; if (a > m) m = a; if (b > m) m = b; if (c > m) m = c; if (d > m) m = d; L[i] = m; } }
    for (let y = LH - 2; y > 0; y--) { let i = y * LW + LW - 2; for (let x = LW - 2; x > 0; x--, i--) { const o = opac[i], a = L[i + 1] * o, b = L[i + LW] * o, c = L[i + LW + 1] * o * .955, d = L[i + LW - 1] * o * .955; let m = L[i]; if (a > m) m = a; if (b > m) m = b; if (c > m) m = c; if (d > m) m = d; L[i] = m; } }
  }
  for (let i = LW + 1; i < n - LW - 1; i++) _tmpL[i] = (L[i] * 4 + (L[i - 1] + L[i + 1] + L[i - LW] + L[i + LW]) * 2 + L[i - LW - 1] + L[i - LW + 1] + L[i + LW - 1] + L[i + LW + 1]) / 16; L.set(_tmpL.subarray(0, n));
}
let _tmpL = new Float32Array(0);
function medeParedes() { for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = Math.min(H - 1, y * 4 + 1) * W + Math.min(W - 1, x * 4 + 1), a = mat[i], b = mat[Math.min(N - 1, i + W + 1)]; let s = 0; if (TIPO[a] === T_SOLIDO && OPACO[a] > 200) s++; if (TIPO[b] === T_SOLIDO && OPACO[b] > 200) s++; opac[y * LW + x] = s === 2 ? .7 : s ? .84 : TIPO[a] === T_PO ? .82 : .925; } }
function assaLampadas() { // luz fixa do mapa (lampadas e janelas), calculada uma vez
  if (_tmpL.length < LW * LH) _tmpL = new Float32Array(LW * LH); medeParedes(); const r = new Float32Array(LW * LH), g = r.slice(), b = r.slice();
  for (const l of video.lampadas) { const c = l.cor || [1, .8, .5]; for (let y = 1; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) { const dx = x * 4 + 2 - l.x, dy = y * 4 + 2 - l.y, d = Math.hypot(dx, dy * (l.achata || 1)); let f = l.f * Math.pow(Math.max(0, 1 - d / l.r), 1.7); if (l.cone) { const an = Math.abs(Math.atan2(dx, dy)); f *= suave(1 - lim((an - l.cone * .6) / (l.cone * .5), 0, 1)); } const i = y * LW + x; r[i] += c[0] * f; g[i] += c[1] * f; b[i] += c[2] * f; } }
  bR.set(r); bG.set(g); bB.set(b);
}
function passoLuz() {
  if (_tmpL.length < LW * LH) _tmpL = new Float32Array(LW * LH); if ((cena.quadro & 15) === 0 || video.refaz) medeParedes(); const n = LW * LH, am = video.ambiente, fl = lim(1.5 - (am[0] + am[1] + am[2]) / 3 * 1.1, .36, 1); // sala ja clara: o fogo so tinge
  for (const l of luzes) { const x = lim(l.x >> 2, 1, LW - 2), y = lim(l.y >> 2, 1, LH - 2), i = y * LW + x, f = l.forca * (1 - l.t / l.dur); eR[i] += l.r * f; eG[i] += l.g * f; eB[i] += l.b * f; }
  for (let i = 0; i < n; i++) { const a = eR[i], b = eG[i], c = eB[i], s = Math.max(a, b, c); if (s > .9) { const k = (.9 + (1 - Math.exp(-(s - .9) * .55)) * 1.12) / s; eR[i] = a * k; eG[i] = b * k; eB[i] = c * k; } if (eC[i] > 1) eC[i] = 1; }
  espalhaLuz(_vR && _vR.length === n ? _vR : (_vR = new Float32Array(n)), eR, 2); const vr = _vR; espalhaLuz(_vG && _vG.length === n ? _vG : (_vG = new Float32Array(n)), eG, 2); espalhaLuz(_vB && _vB.length === n ? _vB : (_vB = new Float32Array(n)), eB, 2);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    lR[i] += (vr[i] - lR[i]) * .5; lG[i] += (_vG[i] - lG[i]) * .5; lB[i] += (_vB[i] - lB[i]) * .5; const q = eC[i] > lC[i] ? .4 : .06; lC[i] += (eC[i] - lC[i]) * q;
    luz8[p] = Math.min(255, (am[0] + bR[i] + lR[i] * fl) * 110); luz8[p + 1] = Math.min(255, (am[1] + bG[i] + lG[i] * fl) * 110); luz8[p + 2] = Math.min(255, (am[2] + bB[i] + lB[i] * fl) * 110); luz8[p + 3] = Math.min(255, lC[i] * 255);
  }
}
let _vR = null, _vG = null, _vB = null;

/* ---------- WebGL2 ---------- */
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uT,uL; uniform vec2 uR,uC,uW; uniform float uZ,uTempo,uClarao,uCinza,uQual; uniform vec3 uCorC,uTinta; uniform vec4 uO[6]; uniform vec4 uB; uniform vec3 uM; out vec4 o;
const vec3 FORA=vec3(.0314,.0353,.0510); // o preto em volta da sala
void main(){
  vec2 px=gl_FragCoord.xy; px.y=uR.y-px.y; vec2 p=(px-uR*.5)/uZ+uC; vec2 dir=vec2(0.);
  float brilhoOnda=0.;
  for(int i=0;i<6;i++){ vec4 w=uO[i]; if(w.w<=0.) continue; vec2 d=p-w.xy; float l=length(d),e=l-w.z,k=exp(-e*e*.02)*w.w; dir-=d/max(l,1.)*k*7.; brilhoOnda+=k*.16; }
  if(uB.w>0.){ vec2 d=p-uB.xy; float l=max(length(d),.5),R=uB.z; vec2 n=d/l; float k=smoothstep(R*6.,R,l)*uB.w; dir-=n*min(R*R*1.15/l,l)*k; float g=k*1.1*exp(-l/(R*2.2)); vec2 q=d+dir; dir+=vec2(q.x*cos(g)-q.y*sin(g),q.x*sin(g)+q.y*cos(g))-q; }
  vec2 lp=clamp(p,vec2(1.),uW-1.); float calor=texture(uL,lp/uW).a; if(calor>.02) dir+=vec2(sin(p.y*.55+uTempo*9.)+sin(p.y*.23-uTempo*6.),sin(p.x*.4+uTempo*7.)*.4)*calor*1.1;
  p+=dir;
  vec2 fd=max(-p,p-uW); vec3 cor;
  if(max(fd.x,fd.y)>0.){ cor=FORA; }
  else {
    vec2 b=floor(p),f=p-b; vec2 a=clamp(f*uZ,0.,.5)+clamp((f-1.)*uZ+.5,0.,.5); vec4 c=texture(uT,(b+a)/uW,-8.);
    vec2 cl=(b+.5)/uW; vec3 L=texture(uL,cl).rgb*2.318; float by=mod(b.x+b.y*2.,4.)*.25-.375; L+=by*.018;
    cor=c.rgb*mix(vec3(1.),L*uTinta,c.a);
    if(uQual>.5){ vec3 g=vec3(0.); for(int k=2;k<5;k++){ vec4 s=textureLod(uT,p/uW,float(k)); g+=s.rgb*(1.-s.a)*(k==2?.5:.42); } cor+=g*.62; }
    vec3 ex=max(L-1.05,0.); cor+=ex*vec3(.10,.075,.06);
    cor+=brilhoOnda*vec3(.6,.7,.8);
  }
  cor=mix(cor,uCorC,uClarao*.75); if(uCinza>0.){ float g=dot(cor,vec3(.3,.59,.11)); cor=mix(cor,vec3(g)*uM,uCinza); }
  o=vec4(cor,1.);
}`;
function ligaVideo(canvas) {
  video.canvas = canvas; let gl = null; try { gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
  if (gl && !video.forcaSimples) { try { montaGL(gl); video.modo = 'webgl'; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); video.perdido = true; }); canvas.addEventListener('webglcontextrestored', () => { video.perdido = false; montaGL(gl); video.refaz = true; }); return; } catch (e) { video.erro = String(e); gl = null; } }
  if (video.modo !== 'webgl') { let cv = canvas; if (!canvas.getContext('2d')) { cv = canvas.cloneNode(); canvas.replaceWith(cv); video.canvas = cv; } video.cx = cv.getContext('2d', { alpha: false }); video.modo = 'simples'; }
}
function montaGL(gl) {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('programa: ' + gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = u => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, u ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); return t; };
  video.t0 = tex(0); video.t1 = tex(1); video.u = {}; for (const n of ['uT', 'uL', 'uR', 'uC', 'uW', 'uZ', 'uTempo', 'uClarao', 'uCinza', 'uQual', 'uCorC', 'uTinta', 'uO', 'uB', 'uM']) video.u[n] = gl.getUniformLocation(pr, n); gl.uniform1i(video.u.uT, 0); gl.uniform1i(video.u.uL, 1); video.gl = gl; video.refaz = true;
}
const _ou = new Float32Array(24);
function mostra() { // manda a tela pequena para a placa de video
  const cv = video.canvas, sx = cena.tremor ? Math.round(rs(cena.tremor) * 2) / 2 : 0, sy = cena.tremor ? Math.round(rs(cena.tremor) * 2) / 2 : 0;
  if (video.modo === 'webgl') {
    if (video.perdido) return; const gl = video.gl, u = video.u, Z = cam.z * cam.dpr; gl.viewport(0, 0, cv.width, cv.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, video.t0); if (video.refaz) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, tela8); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, tela8); gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, video.t1); if (video.refaz) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LW, LH, 0, gl.RGBA, gl.UNSIGNED_BYTE, luz8); else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LW, LH, gl.RGBA, gl.UNSIGNED_BYTE, luz8); video.refaz = false;
    _ou.fill(0); ondas.forEach((w, k) => { const t = w.t / w.dur; _ou[k * 4] = w.x; _ou[k * 4 + 1] = w.y; _ou[k * 4 + 2] = w.r * suave(Math.sqrt(t)); _ou[k * 4 + 3] = w.forca * (1 - t); });
    const cc = cena.corClarao; gl.uniform2f(u.uR, cv.width, cv.height); gl.uniform2f(u.uC, cam.x + sx, cam.y + sy); gl.uniform2f(u.uW, W, H); gl.uniform1f(u.uZ, Z); gl.uniform1f(u.uTempo, cena.tempo % 600); gl.uniform1f(u.uClarao, cena.clarao); gl.uniform1f(u.uCinza, video.dominio ? 0 : video.cinza); gl.uniform1f(u.uQual, video.qual); gl.uniform3f(u.uCorC, (cc & 255) / 255, ((cc >> 8) & 255) / 255, ((cc >> 16) & 255) / 255); gl.uniform3fv(u.uTinta, video.tinta); gl.uniform3f(u.uM, .92, .98, 1.12); gl.uniform4fv(u.uO, _ou); const bn = video.buraco; gl.uniform4f(u.uB, bn ? bn.x : 0, bn ? bn.y : 0, bn ? bn.r : 1, bn ? bn.f : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); return;
  }
  // modo simples: aplica a luz aqui mesmo
  const cx = video.cx; if (!video.peq || video.peq.width !== W || video.peq.height !== H) { video.peq = document.createElement('canvas'); video.peq.width = W; video.peq.height = H; video.pcx = video.peq.getContext('2d'); video.im = video.pcx.createImageData(W, H); video.im32 = new Uint32Array(video.im.data.buffer); }
  const d = video.im32; for (let y = 0, i = 0; y < H; y++) { const l0 = (y >> 2) * LW; for (let x = 0; x < W; x++, i++) { const c = tela[i], A = c >>> 24, p = (l0 + (x >> 2)) * 4, k = 255 - A; let r = (c & 255) * (luz8[p] * A * .0091 + k) / 255, g = ((c >> 8) & 255) * (luz8[p + 1] * A * .0091 + k) / 255, b = ((c >> 16) & 255) * (luz8[p + 2] * A * .0091 + k) / 255; d[i] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r); } }
  video.pcx.putImageData(video.im, 0, 0); const Z = cam.z * cam.dpr; cx.imageSmoothingEnabled = false; cx.fillStyle = '#08090d'; cx.fillRect(0, 0, cv.width, cv.height); const X = Math.round(cv.width / 2 - (cam.x + sx) * Z), Y = Math.round(cv.height / 2 - (cam.y + sy) * Z); cx.drawImage(video.peq, X, Y, W * Z, H * Z); if (cena.clarao > .02) { cx.globalAlpha = cena.clarao * .7; cx.fillStyle = paraHex(cena.corClarao); cx.fillRect(0, 0, cv.width, cv.height); cx.globalAlpha = 1; }
}
function desenhaQuadro() { if (video.dominio) preparaDominio(); else cena.fundoDom = null; pintaMundo(); pintaBonecos(); for (const i of queimam) fonte(i, 176, 0); passoChama(); pintaLinhas(); pintaGases(); pintaChama(); for (const e of efeitos) if (e.desenha) e.desenha(e); pintaParticulas(); pintaBaloes(); avisar('sobreTela'); passoLuz(); mostra(); }

/* ---------- camera ---------- */
function mede() { const cv = video.canvas, r = cv.getBoundingClientRect(); cam.larg = Math.max(1, r.width || innerWidth); cam.alt = Math.max(1, r.height || innerHeight); cam.dpr = Math.min(video.qual > .5 ? 3 : 1.6, window.devicePixelRatio || 1); const w = Math.round(cam.larg * cam.dpr), h = Math.round(cam.alt * cam.dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
const zoomMin = () => Math.min((cam.larg - cam.esq - cam.dir) / W, (cam.alt - cam.baixo - cam.cima) / H);
function enquadra(ja) { // vista de abertura: a sala inteira; com o celular em pe, chega mais perto do boneco
  const L = cam.larg - cam.esq - cam.dir, A = cam.alt - cam.baixo - cam.cima, z = L < A ? Math.min(A / H, L / W * 2.1) : zoomMin(); cam.tz = z; cam.tx = W / 2; cam.ty = H / 2; const b = bonecos[0], C = b && b.corpo(); if (C && L / z < W * .95) cam.tx = C.x; prendeCam(); if (ja) { cam.x = cam.tx; cam.y = cam.ty; cam.z = cam.tz; }
}
function prendeCam() { // a gaveta e as barras cobrem parte da tela: o mundo cabe no que sobra
  cam.tz = lim(cam.tz, zoomMin(), 9); const z = cam.tz, mw = cam.larg / z / 2, mh = cam.alt / z / 2, m = 0, eixo = (v, a, b) => a >= b ? (a + b) / 2 : lim(v, a, b); // m: quanto da moldura pode aparecer
  cam.tx = eixo(cam.tx, mw - cam.esq / z - m, W - mw + cam.dir / z + m); cam.ty = eixo(cam.ty, mh - cam.cima / z - m, H - mh + cam.baixo / z);
}
function passoCamera(dt) { if (cam.segue) { const s = cam.segue(); if (s) { cam.tx = s[0]; cam.ty = s[1]; } } prendeCam(); const f = 1 - Math.pow(.0008, dt); cam.x += (cam.tx - cam.x) * f; cam.y += (cam.ty - cam.y) * f; cam.z += (cam.tz - cam.z) * f; }
const paraTela = (x, y) => [(x - cam.x) * cam.z + cam.larg / 2, (y - cam.y) * cam.z + cam.alt / 2], daTela = (x, y) => [(x - cam.larg / 2) / cam.z + cam.x, (y - cam.alt / 2) / cam.z + cam.y];
