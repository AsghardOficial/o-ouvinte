/* ============================================================================
   14a_salas: as salas irmas do laboratorio, cada uma com uma maquina: moedor,
   piscina, poco de lava, prensa, guincho, sala eletrica, tunel de vento,
   corredor de serras e camara de gravidade. O botao da parede liga e desliga.
   ========================================================================== */
const PERIGO = ['#e8b52c', '#1d1c22'];
function painelLab(q, x, y, seta) { chapaLab(q, x - 9, y - 12, 19, 24, '#5b6069'); caixaP(q, x - 5, y - 5, 11, 11, '#1d2027'); caixaP(q, x - 4, y - 4, 9, 9, '#353a44'); if (seta) for (let k = 0; k < 3; k++) caixaP(q, x - 2 + k, y + 8 - k, 5 - k * 2, 1, '#d8dce6'); }
function botaoLuz(x, y, cor) { disco(x, y, 3.4, hex('#14161c')); disco(x, y, 2.8, brilha(hex(cor))); pontoTela(x - 1, y - 1, 0x00ffffff); poeLuz(x, y, hex(cor), .22); }
const noBotao = (x, y, X, Y) => Math.abs(x - X) < 13 && Math.abs(y - Y) < 15;
/* contorno de um buraco do chao: pinta quem e PAREDE e encosta no vazio */
function beira(q, x0, y0, x1, y1, esp, cor) { for (let y = y0 - esp; y <= y1 + esp; y++) for (let x = x0 - esp; x <= x1 + esp; x++) { if (!dentro(x, y) || mat[y * W + x] !== PAREDE || x >= x0 && x <= x1 && y >= y0 && y <= y1) continue; const c = typeof cor === 'function' ? cor(x, y) : hex(cor); if (c !== null) pinta1(q, x, y, c); } }
const zebra = (x, y) => hex(((x + y) % 12 + 12) % 12 < 6 ? PERIGO[0] : PERIGO[1]);
const esmaga = (b, v) => { if (b.boneco && !b.solto) { b.boneco.perde(v, 'esmagado'); b.boneco.sente(.3, 'dor', 40); b.boneco.derruba(1.5); } };

/* ---------- moedor ---------- */
const ROLO = r => ({ w: r * 2 + 2, h: r * 2 + 2, des(q) { const c = r + 1, n = 12; for (let k = 0; k < n; k++) { const a = k / n * TAU, e = .17, R = r - 5; q.poli([c + Math.cos(a - e) * R, c + Math.sin(a - e) * R, c + Math.cos(a + .05) * r, c + Math.sin(a + .05) * r, c + Math.cos(a + e) * R, c + Math.sin(a + e) * R], 'aco', X_METAL, { tom: .8 }); } q.elip(c, c, r - 4.4, r - 4.4, 'ferro', X_CHUMBO); q.elip(c, c, r - 8, r - 8, 'ferro', X_CHUMBO, { tom: -.8 }); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; q.elip(c + Math.cos(a) * (r - 11), c + Math.sin(a) * (r - 11), 1.6, 1.6, 'aco', X_METAL); } q.elip(c, c, 4, 4, 'aco', X_METAL); } });
function roloMapa(x, y, r, dir) {
  const b = peca(ROLO(r), x, y, { z: 4 }); return maquina({ b, v: 0, rolo: true, ruido: { motor: 0 }, passo(dt) {
    this.v += ((this.ligada ? 7 : 0) - this.v) * .04; leva(b, x, y, b.a + dir * this.v * dt); this.ruido.motor = this.v * .03; if (this.v < 1.5) return;
    for (let k = 0; k < 12; k++) { const a = -PI * rnd(), X = x + Math.cos(a) * (r + .5), Y = y + Math.sin(a) * (r + .5); if (!dentro(X | 0, Y | 0)) continue; const i = (Y | 0) * W + (X | 0), c = corpoEm[i]; if (c > 0) { const o = corpos[c - 1]; if (!o || o === b || o.blindado) continue; const tx = -Math.sin(a) * dir, ty = Math.cos(a) * dir; fura(o, X, Y, 1.8, tx * 60, ty * 60 + 40, { dano: 90 }); empurra(o, X, Y, tx * Math.min(o.m, 90) * 26, (ty + .5) * Math.min(o.m, 90) * 26); if (o.eletrico) fagulhas(X, Y, 2); if (rnd() < .1) som('racha', x, .6); if (o.boneco && !o.solto) { o.boneco.sente(.05, 'dor', 20); o.boneco.perde(.35, 'esmagado'); o.boneco.segurado = 3; } } else if (TIPO[mat[i]] === T_SOLIDO && DURO[mat[i]] < 1e8) tira(i); }
  } });
}
mapaLab('moedor', {
  num: 2, mini: { boneco: [17, 31], chao: 31, lamp: [13, 38, 62], frente(q, c) { q.r(27, c, 24, 9, '#14161c'); for (const x of [33, 45]) { q.e(x, c + 5, 5, 5, '#6b7280').e(x, c + 5, 3, 3, '#3c414c'); for (let k = 0; k < 8; k++) q.p(x + Math.round(Math.cos(k * .785) * 5.4), c + 5 + Math.round(Math.sin(k * .785) * 5.4), '#cdd3dd'); } q.l(20, c - 6, 27, c, '#8a8f99', 2).l(58, c - 6, 51, c, '#8a8f99', 2); for (let k = 0; k < 7; k += 2) { q.p(20 + k, c - 7 + k, '#f4c63a'); q.p(58 - k, c - 7 + k, '#f4c63a'); } } },
  nome: 'Moedor', dica: 'Dois rolos com pontas no meio do chão. O botão liga e desliga.', musica: 'lab', nasce: [58],
  monta() {
    sala({ chao: 52 }); bloco(144, 164, 240, 208, VAZIO); for (const s of [0, 1]) for (let k = 0; k <= 34; k++) for (let e = 0; e < 5; e++) { const x = s ? 239 + k : 144 - k, y = 164 - k * .72 + e; if (dentro(x, y | 0)) poe((y | 0) * W + x, PAREDE); }
    const R = [roloMapa(169, 180, 23, 1), roloMapa(215, 180, 23, -1)]; maquina({ bot: [[330, 118]], on: true, toca(x, y) { if (!noBotao(x, y, 330, 118)) return false; this.on = !this.on; for (const r of R) r.ligada = this.on; som('metal', x, .6); som('tecla', x, .8); return true; },
      passo() { if (this.on) for (const b of corpos) if (soltos(b) && b.x > 140 && b.x < 244 && b.y > 134 && b.y < 176) { b.fx += (192 - b.x) * b.m * 9; if (b.y > 150) b.fy += b.m * 260; } for (const b of corpos) if (b.y > 196 && soltos(b) && !b.agarrado && (b.pedaco || b.solto || b.area < 90) && rnd() < .02) { b.morto = true; poeira(b.x, b.y, 4, '#8a8690'); } }, desenha() { botaoLuz(330, 118, this.on ? '#5ce070' : '#e84a38'); } });
  },
  fundo(q) { paredeLab(q, { yf: 126 }); for (const x of [66, 192, 318]) lampadaLab(q, x); relogioLab(q, 122, 34); painelLab(q, 330, 118, true); caixaP(q, 144, 164, 97, 45, '#101218'); for (let x = 150; x < 240; x += 14) caixaP(q, x, 166, 2, 42, '#1b1e27'); concretoLab(q);
    for (const s of [0, 1]) for (let k = 0; k <= 34; k++) for (let e = 0; e < 5; e++) { const x = s ? 239 + k : 144 - k, y = (164 - k * .72 + e) | 0; pinta1(q, x, y, e < 2 ? zebra(s ? x : -x, y) : hex(e === 4 ? '#3c414b' : e === 2 ? '#9aa1ac' : '#6b717c')); } beira(q, 144, 164, 240, 208, 3, (x, y) => y < 164 ? null : hex(x < 143 || x > 241 ? '#5a606b' : '#8a919c')); },
});

/* ---------- piscina ---------- */
mapaLab('piscina', {
  num: 2, mini: { boneco: [14, 27], chao: 27, piso: '#929196', frente(q, c) { q.r(33, c, 38, 11, '#a8dcf4').r(35, c, 34, 9, '#4897e4').r(35, c, 34, 1, '#8ed0ff'); q.r(27, c - 5, 16, 1, '#ffffff').r(27, c - 4, 16, 1, '#b8bece').r(29, c - 4, 2, 4, '#d9dce6'); } },
  nome: 'Piscina', dica: 'Pule do trampolim! O botão esvazia e enche a piscina.', musica: 'lab', nasce: [56],
  monta() {
    sala({ chao: 66 }); bloco(176, 150, 352, 200, VAZIO); enche2(176, 155, 352, 200, AGUA); peca({ w: 64, h: 5, des(q) { q.ret(0, 0, 64, 3, 'branco', X_BORRACHA, { vert: [4, 3] }); q.ret(0, 3, 64, 2, 'aco', X_BORRACHA); for (let x = 40; x < 62; x += 4) q.linha(x, 0, x + 2, 0, '#6aaee4'); } }, 176, 122, { pula: 1.15, z: 3 }); bloco(152, 125, 156, 149, METAL);
    maquina({ bot: [[118, 100]], cheia: true, toca(x, y) { if (!noBotao(x, y, 118, 100)) return false; this.cheia = !this.cheia; som('tecla', x, .8); som('agua', 260, .8); return true; }, passo() {
      if (cena.quadro % 3) return; if (!this.cheia) { for (let k = 0; k < 60; k++) { const i = (200 - ri(2)) * W + 176 + ri(177); if (TIPO[mat[i]] === T_LIQ) tira(i); } } else { let n = 0; for (let k = 0; k < 24; k++) { const m = mat[157 * W + 178 + ri(173)]; if (TIPO[m] === T_LIQ || TIPO[m] === T_SOLIDO) n++; } if (n < 12) for (let k = 0; k < 14; k++) { const i = (160 + ri(3)) * W + 343 + ri(9); if (mat[i] === VAZIO && corpoEm[i] <= 0) poe(i, AGUA); } }
    }, desenha() { botaoLuz(118, 100, this.cheia ? '#5cb8ff' : '#e84a38'); } });
  },
  fundo(q) { paredeLab(q, { yf: 116 }); for (const x of [66, 192, 318]) lampadaLab(q, x); painelLab(q, 118, 100, true); azulejos(q, 176, 150, 353, 201, '#2c5c94', '#326aa6', 9, '#6aaee4'); for (let y = 126; y < 149; y += 5) { caixaP(q, 143, y, 8, 1, '#c3c9d4'); } caixaP(q, 142, 122, 1, 28, '#c3c9d4'); caixaP(q, 151, 122, 1, 28, '#8a919c'); chapaLab(q, 340, 156, 13, 10, '#5b6069', false); concretoLab(q); beira(q, 176, 150, 352, 200, 4, (x, y) => (x + y) % 9 === 0 ? hex('#7fc0ea') : hex(y < 152 ? '#d4f0ff' : '#a8dcf4')); },
});

/* ---------- poco de lava ---------- */
const PLATLAVA = [[14, 104, 128], [150, 226, 152], [282, 368, 110]];
mapaLab('lava', {
  num: 1, luzLava: .16, mini: { boneco: [12, 23], chao: 34, piso: '#dc5014', borda: '#ffd23f', des(q, c) { for (let y = 12; y < c; y++) for (let x = 2; x < 74; x++) if ((x * 7 + y * 5) % 11 < (y - 10) / 4) q.p(x, y, '#5a2430'); }, frente(q, c) { q.r(3, 23, 17, 3, '#929196').r(3, 23, 17, 1, '#b4b3b9').r(9, 26, 4, 8, '#5d6067').r(30, 27, 15, 3, '#929196').r(30, 27, 15, 1, '#b4b3b9').r(35, 30, 4, 4, '#5d6067').r(56, 20, 17, 3, '#929196').r(56, 20, 17, 1, '#b4b3b9').r(62, 23, 4, 11, '#5d6067'); } },
  nome: 'Poço de lava', dica: 'Três plataformas em cima da lava. O botão faz a lava subir!', musica: 'lab', nasce: [58], nasceY: 126, amb: { fogo: .3 },
  monta() {
    sala({ chao: 8 }); for (const [a, b, y] of PLATLAVA) { bloco(a, y, b, y + 11, PAREDE); const c = (a + b) >> 1; bloco(c - 9, y + 12, c + 9, 207, PAREDE); } bloco(6, 186, 377, 207, LAVA); for (const [a, b, y] of PLATLAVA) { const c = (a + b) >> 1; bloco(c - 9, y + 12, c + 9, 207, PAREDE); }
    maquina({ nv: 186, sobe: 0, bot: [[190, 92]], toca(x, y) { if (!noBotao(x, y, 190, 92)) return false; this.sobe = this.sobe ? 0 : 900; som('tecla', x, .8); som('treme', 192, .8); return true; }, passo() {
      if (this.sobe) this.sobe--; const alvo = this.sobe ? 143 : 186; if (cena.quadro % 6 === 0) this.nv += Math.sign(alvo - this.nv); const nv = this.nv; if (this.sobe && nv > 144) tremer(.5);
      for (let k = 0; k < 90; k++) { const x = 7 + ri(370), y = nv + (k < 40 ? ri(3) : ri(207 - nv)), i = y * W + x, m = mat[i]; if (m === PAREDE) continue; if (m === LAVA) tem[i] = Math.max(tem[i], 1120); else if (m === PEDRA) poe(i, LAVA, 1160); else if (m === VAZIO && corpoEm[i] <= 0) poe(i, LAVA, 1160); } for (let k = 0; k < 120; k++) { const i = (nv - 1 - ri(4)) * W + 7 + ri(370); if (mat[i] === LAVA && !this.sobe) tira(i); }
      if (rnd() < .25) { const x = 8 + ri(368); if (mat[(nv + 1) * W + x] === LAVA) { solta(P_FAISCA, x, nv - 1, rs(30), -rr(50, 150), um(_fagulhas), 40); if (rnd() < .2) goteja(x, nv - 2, rs(50), -rr(60, 140), LAVA, 1100); } }
    }, desenha() { botaoLuz(190, 92, this.sobe ? '#ff7a2a' : '#5ce070'); } });
  },
  fundo(q) { paredeLab(q, { faixa: false }); for (let y = 40; y < H; y++) { const k = Math.pow((y - 40) / 176, 1.5) * 170, c = hex('#8a2a1c'); for (let x = 0; x < W; x++) { const i = y * q.w + x; q.pc[i] = mix(q.pc[i], c, k * (.86 + BAYER[(y & 3) << 2 | (x & 3)] * .28) | 0); } } for (const x of [66, 192, 318]) lampadaLab(q, x); painelLab(q, 190, 92, true); concretoLab(q); for (const [a, b, y] of PLATLAVA) { listras(q, a, y + 8, b - a + 1, 4, 6); } },
});

/* ---------- prensa ---------- */
const PRENSA = { w: 132, h: 34, des(q) { q.ret(0, 0, 132, 27, 'pedra', X_CHUMBO, { vert: [3.4, 1.4] }); q.ret(0, 0, 132, 2, 'aco', X_CHUMBO, { tom: 1 }); for (const x of [5, 122]) for (const y of [5, 19]) q.elip(x + 2, y, 2, 2, 'aco', X_CHUMBO); q.ret(40, 7, 52, 12, 'ferro', X_CHUMBO, { tom: -.6 }); q.ret(0, 27, 132, 7, 'mostarda', X_CHUMBO, { chapado: true }); for (let x = -7; x < 132; x += 12) q.poli([x, 34, x + 6, 34, x + 13, 27, x + 7, 27], 'preto', X_CHUMBO, { chapado: true, sobre: true }); } };
mapaLab('prensa', {
  num: 3, mini: { boneco: [38, 34], frente(q) { q.r(29, 2, 2, 9, '#a9adb5').r(46, 2, 2, 9, '#a9adb5').r(24, 9, 29, 7, '#7d828c').r(24, 9, 29, 1, '#a9adb5').r(24, 16, 29, 2, '#f4c63a'); for (let x = 25; x < 52; x += 4) q.r(x, 16, 2, 2, '#1d1c22'); } },
  nome: 'Prensa', dica: 'Toque no botão para a prensa descer. Toque de novo para ela repetir sozinha.', musica: 'lab', nasce: [192],
  monta() {
    sala(); const p = peca(PRENSA, 192, 58, { z: 3 }), cima = 58, fundoY = H - LABF - 18 - 2; maquina({ f: 0, modo: 0, y: cima, v: 0, bot: [[60, 124]], toca(x, y) { if (!noBotao(x, y, 60, 124)) return false; this.modo = (this.modo + 1) % 3; if (this.modo === 1 || this.modo === 2 && !this.f) { this.f = this.f || 1; this.n = 0; } som('tecla', x, .8); return true; }, passo() {
      this.n = (this.n || 0) + 1; if (this.f === 1) { if (this.n % 10 === 1) som('bip', 192, .4); if (this.n > 34) { this.f = 2; this.v = 0; som('foguete', 192, .5); } }
      else if (this.f === 2) { this.v = Math.min(12, this.v + .9); this.y = Math.min(fundoY, this.y + this.v); for (const b of corpos) if (soltos(b) && Math.abs(b.x - 192) < 66 + b.raio * .5 && b.y > this.y && b.y - b.raio < this.y + 19) b.vy = Math.max(b.vy, this.v * 55); if (this.y >= fundoY) { this.f = 3; this.n = 0; tremer(8); som('bumzao', 192, .7); som('metal', 192, 1); onda(192, H - LABF, 110, .8, .4); for (let k = 0; k < 34; k++) solta(P_POEIRA, 192 + (rnd() < .5 ? -1 : 1) * rr(56, 70), H - LABF - 2, rs(220), -rnd() * 60, hex('#a9a6ac'), 40); const vi = new Set(); for (const b of corpos.slice()) if (soltos(b) && Math.abs(b.x - 192) < 64 && b.y > this.y) { for (let k = 0; k < 7; k++) fura(b, b.x + rs(b.raio), b.y + rs(b.raio), 2.2, rs(200), -60, { dano: 160 }); if (b.boneco && !vi.has(b.boneco)) { vi.add(b.boneco); esmaga(b, 90); } if (b.item && b.item.aoTiro) b.item.aoTiro(b, b.x, b.y); } } }
      else if (this.f === 3) { if (this.n > 50) this.f = 4; } else if (this.f === 4) { this.y -= 1.6; if (this.n % 16 === 0) som('corrente', 192, .3); if (this.y <= cima) { this.y = cima; this.f = 0; this.n = 0; } } else if (this.modo === 2 && this.n > 70) { this.f = 1; this.n = 0; } else if (this.modo === 1 && this.n > 2) this.modo = 0;
      leva(p, 192, this.y, 0);
    }, desenha() { for (const x of [152, 232]) for (let y = 8; y < p.y - 16; y++) for (let u = -3; u <= 3; u++) pontoTela(x + u, y, hex(u < -2 ? '#4a4f59' : u < 0 ? '#d4d9e2' : u < 2 ? '#a0a6b1' : '#6b717c')); botaoLuz(60, 124, this.modo === 2 ? '#e84a38' : this.f ? '#ffc23a' : '#5ce070'); } });
  },
  fundo(q) { paredeLab(q); for (const x of [66, 318]) lampadaLab(q, x); chapaLab(q, 140, 8, 104, 9, '#4d525c'); painelLab(q, 60, 124, true); portaLab(q, 340, 132); reguaLab(q, 112, 60, 194); concretoLab(q); listras(q, 126, H - LABF, 132, 4, 6); },
});

/* ---------- guincho ---------- */
const GANCHO = { w: 24, h: 30, des(q) { q.ret(5, 0, 14, 9, 'mostarda', X_CHUMBO, { vert: [3.6, 1.4] }); q.ret(5, 3, 14, 2, 'preto', X_CHUMBO, { chapado: true }); q.ret(10.5, 9, 3, 6, 'aco', X_CHUMBO); for (let a = -1.4; a < 3.5; a += .06) q.elip(12 + Math.cos(a) * 6.4, 20 + Math.sin(a) * 6.4, 1.9, 1.9, 'aco', X_CHUMBO); q.poli([4, 21, 8, 21, 5, 14], 'aco', X_CHUMBO); } };
mapaLab('guincho', {
  num: 2, mini: { boneco: [52, 34], frente(q) { q.r(2, 4, 72, 2, '#f4c63a').r(2, 6, 72, 1, '#9a6a10').r(22, 6, 7, 3, '#5d6067').r(25, 9, 1, 11, '#cdd3dd').r(23, 20, 5, 2, '#f4c63a').r(25, 22, 1, 2, '#cdd3dd').r(22, 24, 1, 2, '#cdd3dd').r(23, 26, 3, 1, '#cdd3dd').r(26, 24, 1, 2, '#cdd3dd'); } },
  nome: 'Guincho', dica: 'Toque no gancho para pegar ou soltar. O botão faz ele andar no trilho.', musica: 'lab', nasce: [250],
  monta() {
    sala(); const car = peca({ w: 34, h: 13, des(q) { q.ret(0, 3, 34, 10, 'ferro', X_CHUMBO, { vert: [4, 1.4] }); for (const x of [6, 28]) q.elip(x, 3.4, 3.4, 3.4, 'aco', X_CHUMBO); q.ret(12, 6, 10, 4, 'mostarda', X_CHUMBO); } }, 130, 27, { z: 3 }), g = movel(GANCHO, 130, 100, { z: 5 }); g.blindado = g.fantasma = true; cordaMapa(car, 130, 33, g, 130, 86, { comp: 54, cor: hex('#cdd3dd') });
    maquina({ car, g, x: 130, l: 1, v: 0, anda: true, j: null, bot: [[60, 124]], larga() { if (this.j) tiraJunta(this.j); this.j = null; }, toca(x, y) {
      if (noBotao(x, y, 60, 124)) { this.anda = !this.anda; som('tecla', x, .8); return true; } if (dist2(x, y, g.x, g.y) > 420) return false; if (this.j && this.j.viva) { this.larga(); som('metal', x, .6); return true; }
      let me = null, md = 3600; for (const b of corpos) { if (b === g || !soltos(b) || b.pedaco) continue; const d = dist2(b.x, b.y, g.x, g.y + 14); if (d < md) { md = d; me = b; } } if (!me) { som('erro', x, .4); return true; } if (me.boneco && !me.solto && me.boneco.tem('peito')) me = me.boneco.p.peito; mudaDeLugar(me, g.x, g.y + 20, 0, 0); this.j = pinoMapa(g, me, g.x, g.y + 14, {}); som('prende', x, .9); return true;
    }, passo() { if (this.j && (!this.j.viva || this.j.b.morto)) this.j = null; this.v = lerp(this.v, this.anda ? this.l * 1.1 : 0, .03); this.x += this.v; if (this.x > 340) this.l = -1; else if (this.x < 42) this.l = 1; leva(car, this.x, 27, 0); if (this.anda && cena.quadro % 40 === 0) som('corrente', this.x, .16); }, desenha() { botaoLuz(60, 124, this.anda ? '#5ce070' : '#e84a38'); } });
  },
  fundo(q) { paredeLab(q, { teto: 22 }); for (const x of [66, 192, 318]) lampadaLab(q, x, 22); caixaP(q, 6, 8, W - 12, 14, '#1b2030'); for (let x = 20; x < W - 10; x += 43) chapaLab(q, x, 8, 7, 9, '#5b6069', false); for (let x = 6; x < W - 6; x++) for (let y = 0; y < 7; y++) pinta1(q, x, 16 + y, hex(['#ffe07a', '#f4c63a', '#d9a526', '#8a5e10', '#d9a526', '#f4c63a', '#8a5e10'][y])); painelLab(q, 60, 124, true); portaLab(q, 340, 132); concretoLab(q); },
});

/* ---------- sala eletrica ---------- */
mapaLab('eletrica', {
  num: 2, mini: { boneco: [38, 34], frente(q, c) { for (const x of [16, 60]) { q.r(x - 4, c - 3, 9, 3, '#5d6067').r(x - 1, c - 17, 3, 14, '#c8703a'); for (let y = c - 16; y < c - 3; y += 2) q.r(x - 2, y, 5, 1, '#8a4418'); q.e(x + .5, c - 19, 5, 3, '#cdd3dd'); } q.l(21, 14, 27, 11, '#bfe9ff').l(27, 11, 33, 17, '#ffffff').l(33, 17, 42, 12, '#bfe9ff').l(42, 12, 48, 17, '#ffffff').l(48, 17, 55, 14, '#bfe9ff'); } },
  nome: 'Sala elétrica', dica: 'Duas torres soltam raios em quem chega perto. O botão deixa mais forte.', musica: 'lab', nasce: [192],
  monta() {
    sala(); const T = [84, 300]; for (const x of T) { peca({ w: 38, h: 96, des(q) { q.ret(2, 84, 34, 12, 'ferro', X_CHUMBO, { vert: [4, 1.2] }); q.ret(13, 20, 12, 66, 'cobre', X_CHUMBO, { horiz: [3.8, .8] }); for (let y = 22; y < 84; y += 4) q.ret(11, y, 16, 2, 'cobre', X_CHUMBO, { horiz: [4, 1] }); q.elip(19, 12, 18, 9, 'aco', X_CHUMBO); q.elip(19, 12, 8, 3, 'ferro', X_CHUMBO); } }, x, H - LABF - 48, { z: 3 }); }
    maquina({ n: 0, forte: 1, bot: [[192, 92]], arco: [], toca(x, y) { if (!noBotao(x, y, 192, 92)) return false; this.forte = (this.forte + 1) % 3; som('tecla', x, .8); som('zap', x, .7); return true; }, passo() { this.n++; this.arco = this.arco.filter(a => --a[4] > 0); if (!this.forte) return; const cada = this.forte === 2 ? 14 : 46; if (this.n % cada) return; const y = H - LABF - 84; for (const x of T) { const R = this.forte === 2 ? 170 : 92, L = corposPerto(x, y, R, b => soltos(b) && (b.boneco || b.eletrico)); if (!L.length) { if (rnd() < .5) this.arco.push([x, y, x + rs(40), y - rr(10, 40), 6]); continue; } const b = um(L); this.arco.push([x, y, b.x, b.y, 9]); choqueCorpo(corpos.indexOf(b), this.forte === 2 ? 250 : 170); fagulhas(b.x, b.y, 5, '#bfe9ff', 160); som('zap', x, .6); empurra(b, b.x, b.y, Math.sign(b.x - x) * Math.min(b.m, 60) * 60, -Math.min(b.m, 60) * 40); } if (this.forte === 2 && rnd() < .5) { this.arco.push([T[0], y, T[1], y, 10]); som('trovao', 192, .3); for (const b of corposPerto(192, y, 100, c => soltos(c) && Math.abs(c.y - y) < 16 + c.raio)) choqueCorpo(corpos.indexOf(b), 250); } },
      desenha() { for (const a of this.arco) { raioTela(a[0], a[1], a[2], a[3], LAZUL, 1, 7); raioTela(a[0], a[1], a[2], a[3], LBRANCO, 0, 6); poeLuz(a[0], a[1], LCIANO, .9); poeLuz(a[2], a[3], LCIANO, .9); } botaoLuz(192, 92, ['#e84a38', '#5ce070', '#5cb8ff'][this.forte]); } });
  },
  fundo(q) { paredeLab(q, { lamp: [192], faixa: '#4a4420' }); lampadaLab(q, 192); for (const x of [84, 300]) { canoLab(q, x, 8, x, 60, 3); listras(q, x - 30, 124, 60, 4, 5); } painelLab(q, 192, 92, true); concretoLab(q); for (const x of [84, 300]) listras(q, x - 24, H - LABF, 48, 3, 5); },
});

/* ---------- tunel de vento ---------- */
mapaLab('tunel', {
  num: 1, mini: { boneco: [38, 34], frente(q, c) { q.r(66, 6, 8, 28, '#5d6067').r(68, 8, 4, 24, '#14161c').l(70, 9, 70, 31, '#cdd3dd'); for (const y of [12, 19, 26]) q.r(44, y, 18, 1, '#9fd4ff').r(50, y + 2, 9, 1, '#6aa0d4'); for (let y = 8; y < c; y += 4) q.r(2, y, 4, 2, '#cdd3dd').p(6, y, '#ffffff'); } },
  nome: 'Túnel de vento', dica: 'Ventilador gigante de um lado, espinhos do outro. O botão muda a força.', musica: 'lab', nasce: [230],
  monta() {
    sala(); for (let y = 24; y < H - LABF - 6; y += 12) peca({ w: 20, h: 10, des(q) { q.poli([0, 0, 20, 5, 0, 10], 'aco', X_METAL, { vert: [4, 1] }); } }, 16, y + 5, { z: 3 });
    const he = noFundo(338, 24, 40, 168, null, 1, (m, p) => { const v = M.v; m.a = (m.a || 0) + v * .32; for (let k = 0; k < 3; k++) { const s = Math.sin(m.a + k * TAU / 3), c = Math.cos(m.a + k * TAU / 3); for (let r = 6; r < 76; r++) for (let e = -5; e <= 5; e++) p(358 + e * Math.abs(c) + 0, 108 + s * r + e * .3, hex(c > 0 ? (e < 0 ? '#aab1bd' : '#7d8490') : '#4d525c')); } for (let r = -9; r <= 9; r++) for (let e = -8; e <= 8; e++) if (r * r + e * e < 80) p(358 + e, 108 + r, hex(r + e < -4 ? '#f05a54' : '#a01a24')); for (let y = 26; y < 190; y += 10) for (let x = 338; x < 378; x++) p(x, y, hex('#2a2e38')); });
    const M = maquina({ g: 1, v: .4, bot: [[192, 92]], ruido: { vento: 0 }, toca(x, y) { if (!noBotao(x, y, 192, 92)) return false; this.g = (this.g + 1) % 4; som('tecla', x, .8); som('vento', 300, .5 + this.g * .15); return true; }, passo() { this.v = lerp(this.v, [0, .4, .9, 1.8][this.g], .03); this.ruido.vento = this.v * .5; if (this.v < .05) return; for (const b of corpos) if (soltos(b)) { const F = this.v * 620 * lim((b.x + 40) / 220, .35, 1); b.fx -= b.m * Math.max(0, F + b.vx * 1.2); if (this.v > .7) { b.fy -= b.m * 40 * this.v; if (b.boneco && !b.solto) b.boneco.derruba(.3); } } for (let k = 0; k < 6; k++) sopra(330 - rnd() * 300, 24 + rnd() * 160, -this.v * 1.6, 0, 12); for (let k = 0; k < this.v * 3; k++) solta(P_BRILHO, 332, 26 + rnd() * 164, -this.v * 420, rs(8), hex('#9fd4ff'), 40);
      for (const b of corpos) if (soltos(b) && b.x < 30 + b.raio && b.vx < -40 && rnd() < .3) { const y = b.y + rs(b.raio), i = pixelPerto(b, 26, y, 3); if (i >= 0) { const l = lugarDoPixel(b, i); if (l[0] < 29) { fura(b, l[0], l[1], 1.5, 60, -30, { dano: 90 }); som('espeta', 20, .6); if (b.boneco && !b.solto) { b.boneco.perde(4, 'corte'); b.boneco.sente(.12, 'dor', 30); } } } } }, desenha() { botaoLuz(192, 92, ['#e84a38', '#5ce070', '#ffc23a', '#ff7a2a'][this.g]); } }); maquinas.push(he);
  },
  fundo(q) { paredeLab(q, { lamp: [66, 192] }); lampadaLab(q, 66); lampadaLab(q, 192); painelLab(q, 192, 92, true); chapaLab(q, 330, 16, 48, 178, '#5b6069'); caixaP(q, 336, 22, 42, 170, '#0e1016'); listras(q, 330, 16, 6, 178, 6); chapaLab(q, 6, 18, 5, 176, '#5b6069', false); concretoLab(q); },
});

/* ---------- corredor de serras ---------- */
mapaLab('serras', {
  num: 3, mini: { boneco: [12, 34], frente(q, c) { for (const [x, y] of [[29, c], [48, c], [66, c]]) { q.e(x, y, 6, 6, '#cdd3dd').e(x, y, 4, 4, '#8a919c').e(x, y, 1.6, 1.6, '#d8303a'); for (let k = 0; k < 9; k++) q.p(x + Math.round(Math.cos(k * .7) * 6.6), y + Math.round(Math.sin(k * .7) * 6.6), '#ffffff'); } q.r(0, c + 1, 76, 6, '#929196').r(20, c, 53, 1, '#f4c63a'); } },
  nome: 'Corredor de serras', dica: 'Três serras correm pelo chão. O botão liga e desliga.', musica: 'lab', nasce: [44],
  monta() {
    sala({ chao: 34 }); const y0 = H - 34; bloco(92, y0 + 5, 366, y0 + 14, VAZIO); for (let x = 92; x <= 366; x++) for (let y = y0; y < y0 + 5; y++) tira(y * W + x); bloco(92, y0 + 15, 366, y0 + 16, PAREDE); bloco(92, y0 + 3, 366, y0 + 4, METAL);
    const S = [[150, 1.1, 0], [230, -1.4, 2], [310, 1.8, 4]].map(([x, v, f]) => { const m = serraMapa(x, y0 + 5, 19), b = m.b; m.on = true; const cx = x, velho = m.passo; let t = f; m.cx = x; m.passo = function (dt) { if (this.on) t += dt * Math.abs(v); this.cx = cx + Math.sin(t) * 34; velho.call(this, dt); }; return m; });
    maquina({ on: true, bot: [[60, 118]], toca(x, y) { if (!noBotao(x, y, 60, 118)) return false; this.on = !this.on; for (const s of S) s.ligada = s.on = this.on; som('tecla', x, .8); som(this.on ? 'serra' : 'serrafim', x, .7); return true; }, desenha() { botaoLuz(60, 118, this.on ? '#e84a38' : '#5ce070'); } });
  },
  fundo(q) { paredeLab(q, { yf: 138 }); for (const x of [66, 192, 318]) lampadaLab(q, x); painelLab(q, 60, 118, true); relogioLab(q, 122, 34); concretoLab(q); const y0 = H - 34; caixaP(q, 92, y0, 275, 15, '#12141a'); listras(q, 86, y0, 6, 14, 5); listras(q, 367, y0, 6, 14, 5); },
});

/* ---------- camara de gravidade ---------- */
mapaLab('gravidade', {
  num: 3, mini: { boneco: [38, 25], frente(q, c) { q.r(4, c, 68, 1, '#b48cff').r(4, 3, 68, 1, '#b48cff').r(18, 14, 6, 6, '#c58a4a').r(18, 14, 6, 1, '#e8b878').r(54, 9, 5, 5, '#ef5a5a'); for (const x of [10, 30, 46, 66]) q.l(x, 30, x, 25, '#d0b0ff').p(x - 1, 26, '#d0b0ff').p(x + 1, 26, '#d0b0ff'); } },
  nome: 'Câmara de gravidade', dica: 'O botão muda: normal, flutuar e cair para cima.', musica: 'lua', nasce: [192],
  monta() {
    sala(); poeItem('caixote', 90, 170, {}); poeItem('praia', 290, 170, {}); maquina({ g: 0, bot: [[60, 124]], toca(x, y) { if (!noBotao(x, y, 60, 124)) return false; this.g = (this.g + 1) % 3; clima.g = [1, .02, -.7][this.g]; som('tecla', x, .8); som('lua', 192, .8, [1, 1.3, .7][this.g]); for (const b of corpos) { b.dorme = 0; if (this.g && soltos(b)) { b.vy -= 40; b.w += rs(1); } if (b.boneco && !b.solto) b.boneco.derruba(1); } return true; },
      passo() { if (this.g) { for (const b of bonecos) if (b.corpo()) b.derruba(.3); if (rnd() < .5) solta(P_BRILHO, 10 + rnd() * 364, this.g === 2 ? 192 : 20 + rnd() * 170, rs(4), this.g === 2 ? -90 : rs(8), hex('#b48cff'), 60); } }, desenha() { const c = luzc(['#5a4a90', '#b48cff', '#ff8ad8'][this.g]), a = this.g ? 200 + Math.sin(cena.tempo * 5) * 50 | 0 : 150; for (let x = 8; x < W - 8; x++) { pontoTela(x, H - LABF - 1, c, a); pontoTela(x, 8, c, a); } if (this.g) for (let x = 20; x < W; x += 24) { poeLuz(x, H - LABF - 3, c, .3); poeLuz(x, 10, c, .3); } botaoLuz(60, 124, ['#5ce070', '#b48cff', '#ff8ad8'][this.g]); } });
  },
  fundo(q) { paredeLab(q, { cor: '#1c1a38', faixa: '#3a2c5c' }); for (const x of [66, 192, 318]) lampadaLab(q, x); painelLab(q, 60, 124, true); reguaLab(q, 162, 20, 194); portaLab(q, 340, 132); concretoLab(q); },
});
