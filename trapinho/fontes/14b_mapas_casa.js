/* ============================================================================
   14b_mapas_casa: Lavanderia, Cozinha, Banheiro e Aquario.
   ========================================================================== */
/* ---------- a oficina ---------- */
mapa('oficina', {
  nome: 'Oficina', dica: 'Um ateliê com mesa de madeira e luz quente.', w: 480, h: 208, ambiente: [.74, .69, .74], nasce: [214],
  parede: [['#4a2c22', '#5c3829', '#6e4532', '#83553c'], 'assoalho'],
  fundo(q) {
    papel(q, 0, 0, W, 144, '#3a6268', '#437076', BORDA_FLOR); tabuasV(q, 0, 144, W, H, 'madeira', 15); rodape(q, 0, 141, W, 'madeira');
    janela(q, 54, 40, 58, 66, ['#1c2350', '#6a4a7c'], { estrelas: 26, lua: [.72, .25, 7], cortina: 'tomate', fora: (Q, x, y, w, h) => { for (let k = 0; k < 7; k++) { const u = x + k * 9 - 2, a = 12 + ((ruido(k, 2, 9) * 16) | 0); for (let v = 0; v < a; v++) for (let s = 0; s < 9; s++) if (u + s >= x && u + s < x + w) { const tel = v < 4 && Math.abs(s - 4) > v + 1; if (!tel) Q.pc[(y + h - a + v) * Q.w + u + s] = hex((s === 3 || s === 6) && v > 6 && v % 5 < 2 && ruido(k, v, s) < .6 ? '#f3c25a' : '#1d1a38'); } } } });
    // quadro de ferramentas
    q.ret(136, 46, 74, 50, 'papelao', 1, { vert: [2.6, 1.6] }); q.ret(136, 46, 74, 2, 'madeira', 1); q.ret(136, 94, 74, 2, 'madeira', 1, { tom: -1 }); for (let y = 52; y < 92; y += 6) for (let x = 141; x < 208; x += 6) q.ponto(x, y, '#6a4a2c', 1);
    q.barra(150, 56, 156, 80, 1.6, .8, 'aco', 1); q.barra(158, 56, 151, 80, 1.6, .8, 'aco', 1); q.elip(149, 55, 3.6, 3.6, 'tomate', 1); q.elip(159, 55, 3.6, 3.6, 'tomate', 1); q.elip(149, 55, 1.7, 1.7, 'papelao', 1); q.elip(159, 55, 1.7, 1.7, 'papelao', 1); // tesoura
    q.ret(170, 54, 5, 36, 'mostarda', 1, { horiz: [3.4, 1.6] }); for (let v = 56; v < 90; v += 3) q.linha(170, v, v % 2 ? 171 : 172, v, '#7a4a14', 1); // regua
    q.elip(191, 63, 8, 8, 'azul', 1); q.elip(191, 63, 4.6, 4.6, 'branco', 1); q.elip(191, 63, 1.6, 1.6, 'ferro', 1); q.ret(191, 69, 15, 3, 'mostarda', 1); // fita metrica
    q.barra(184, 80, 202, 86, .7, .7, 'aco', 1); q.elip(184, 80, 1.8, 1.8, 'tomate', 1); q.barra(186, 89, 203, 78, .7, .7, 'aco', 1); q.elip(203, 78, 1.8, 1.8, 'mostarda', 1);
    // prateleiras com linhas, botoes e bichinhos
    prateleira(q, 246, 58, 104); carretel(q, 250, 58, 'tomate'); carretel(q, 261, 58, 'mostarda', 14); carretel(q, 272, 58, 'verdagua'); pote(q, 286, 58, ['tomate', 'azul', 'mostarda', 'verde']); pote(q, 301, 58, ['lilas', 'rosa', 'creme'], 10, 12); livro(q, 318, 58, 16, 'azul'); livro(q, 322, 58, 14, 'tomate'); livro(q, 326, 58, 17, 'verde', 5); livro(q, 332, 58, 15, 'mostarda');
    prateleira(q, 262, 92, 88); q.elip(276, 83, 7, 8, 'lilas', 1); q.elip(271, 74, 2.6, 4, 'lilas', 1); q.elip(281, 74, 2.6, 4, 'lilas', 1); q.ponto(273, 81, '#1b1016', 1); q.ponto(278, 81, '#1b1016', 1); q.ponto(276, 84, '#fccfe0', 1); // coelho
    carretel(q, 292, 92, 'azul', 13); carretel(q, 302, 92, 'laranja'); carretel(q, 313, 92, 'rosa', 15); q.elip(332, 85, 7, 7, 'verdagua', 1); q.barra(325, 88, 339, 81, .6, .6, 'verdagua', 1, { tom: 1 }); q.barra(328, 79, 337, 90, .6, .6, 'verdagua', 1, { tom: 1 });
    relogioParede(q, 228, 34, 13); moldura(q, 366, 34, 34, 30); q.bits(374, 40, ['.aa.aa.', 'aaaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...'], { a: '#c9553f' }); escrevePapel(q, 372, 52, 'pano', '#5a3a2a');
    // manequim
    q.barra(432, 128, 432, 194, 1.5, 1.5, 'madeira', 1); q.barra(420, 195, 444, 195, 1.6, 1.6, 'madeira', 1); q.poli([420, 74, 444, 74, 450, 84, 445, 104, 451, 128, 413, 128, 419, 104, 414, 84], 'papelao', 1, { horiz: [3.8, .8] }); q.elip(432, 71, 5, 5, 'madeira', 1); for (let v = 78; v < 128; v += 3) q.ponto(432, v, '#7a5a38', 1); q.linha(414, 104, 450, 104, '#7a5a38', 1); q.ret(414, 82, 36, 3, 'tomate', 1);
    recua(q, '#2a1c34', 84); pendente(q, 170, 30, 'verdagua', { f: 1.3, r: 230 }); pendente(q, 356, 24, 'verdagua', { f: 1.3, r: 230 }); video.lampadas.push({ x: 84, y: 74, r: 120, f: .35, cor: [.45, .55, 1] });
  },
  monta() {
    moldeMundo(); const c = chaoY(); mesa(330, c - 40, 96, 39); bloco(4, c - 74, 46, c - 71, MADEIRA); bloco(4, c - 70, 6, c - 60, MADEIRA); bloco(20, c - 70, 22, c - 64, MADEIRA);
  },
});
/* agua que uma maquina poe e tira */
function enche(x0, y0, x1, y1, m, n, t) { for (let k = 0; k < n; k++) { const i = ((y0 + rnd() * (y1 - y0 + 1)) | 0) * W + ((x0 + rnd() * (x1 - x0 + 1)) | 0); if (mat[i] === VAZIO && corpoEm[i] <= 0) poe(i, m, t); } }
function contaEm(x0, y0, x1, y1, f) { let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (f(mat[y * W + x])) n++; return n; }
function escoa(x0, y0, x1, y1, n) { for (let y = y1; y >= y0 && n > 0; y--) for (let x = x0; x <= x1 && n > 0; x++) { const i = y * W + x, t = TIPO[mat[i]]; if (t === T_LIQ || t === T_GAS) { tira(i); n--; } } }

/* ---------- 2. lavanderia: a maquina de lavar gigante ---------- */
mapa('lavanderia', {
  nome: 'Lavanderia', dica: 'A esteira leva tudo para dentro da máquina gigante. Toque no botão dela.', musica: 'corda', ambiente: [.8, .82, .87], nasce: [44], nasceY: 84,
  parede: [['#5a6f86', '#a8c0d0', '#dfe9ee', '#f6fafc'], 'azulejo'],
  fundo(q) {
    azulejos(q, 0, 0, W, 118, '#8fc4c6', '#a4d2d0', 14, '#d8f0ec'); azulejos(q, 0, 118, W, H, '#5e98a8', '#6aa6b2', 14, '#a8d4d8'); q.ret(0, 114, W, 5, 'tomate', 1, { vert: [3.6, 1.4] });
    janela(q, 372, 34, 54, 46, ['#7cc4f0', '#d8f0ff'], { madeira: 'branco', cortina: 'mostarda', fora: (Q, x, y, w, h) => { nuvemP(Q, x + 16, y + 13, 7); nuvemP(Q, x + 42, y + 20, 5); for (let u = 0; u < w; u++) for (let v = (h - 9 - nuvem(u / 13, 4, 3) * 8) | 0; v < h; v++) Q.pc[(y + v) * Q.w + x + u] = hex(v % 3 ? '#5aa04e' : '#6cb458'); } });
    // varal com roupas
    for (let x = 0; x < 350; x++) q.ponto(x, 22 + Math.sin(x / 350 * PI) * 9, '#e8dcc0', 1); const varal = (x, f) => { const y = 22 + Math.sin(x / 350 * PI) * 9; f(x, y); q.ret(x - 4, y - 2, 2, 5, 'madeira', 1); q.ret(x + 4, y - 2, 2, 5, 'madeira', 1); };
    for (const [x, c, d] of [[32, 'tomate', 0], [84, 'mostarda', 1], [136, 'lilas', 2], [186, 'jeans', 1], [240, 'rosa', 0], [292, 'verdagua', 2]]) varal(x, (X, Y) => { if (d === 0) { q.poli([X - 9, Y, X + 9, Y, X + 15, Y + 8, X + 9, Y + 11, X + 9, Y + 25, X - 9, Y + 25, X - 9, Y + 11, X - 15, Y + 8], c, 1, { horiz: [3.6, 1.2] }); q.ret(X - 3, Y, 6, 2, c, 1, { tom: -2 }); } else if (d === 1) { q.poli([X - 8, Y, X + 8, Y, X + 9, Y + 26, X + 1.5, Y + 26, X, Y + 9, X - 1.5, Y + 26, X - 9, Y + 26], c, 1, { horiz: [3.4, 1.2] }); } else { q.poli([X - 4, Y, X + 4, Y, X + 4, Y + 14, X + 11, Y + 19, X + 10, Y + 23, X - 4, Y + 22], c, 1, { horiz: [3.6, 1.4] }); q.ret(X - 4, Y + 2, 8, 2, 'branco', 1); } });
    // maquina pequena, cesto e prateleira
    q.ret(392, 134, 60, 62, 'branco', 1, { vert: [4, 1.6] }); q.ret(392, 134, 60, 11, 'aco', 1, { vert: [4, 2] }); q.elip(400, 140, 2.6, 2.6, 'tomate', 1); q.ret(410, 137, 20, 5, 'preto', 1, { chapado: true }); escrevePapel(q, 412, 137, '0:42', '#7cf0a0'); q.elip(422, 170, 19, 19, 'aco', 1); q.elip(422, 170, 15, 15, 'azul', 1); q.elip(424, 175, 11, 8, 'tomate', 1); q.elip(417, 171, 6, 6, 'mostarda', 1); q.elip(416, 163, 5, 3, 'branco', 1, { tom: 1 });
    prateleira(q, 366, 106, 92, 'branco'); for (const [x, c, h] of [[372, 'azul', 19], [387, 'laranja', 15], [401, 'verde', 21], [417, 'rosa', 14]]) { q.poli([x, 106, x + 11, 106, x + 11, 106 - h * .6, x + 7, 106 - h, x + 4, 106 - h, x, 106 - h * .6], c, 1, { horiz: [3.8, 1.2] }); q.ret(x + 2, 106 - h * .5, 7, 5, 'branco', 1); q.ret(x + 3.6, 103 - h, 4, 4, 'tomate', 1); }
    // corpo da maquina gigante
    q.ret(176, 72, 142, 124, 'branco', 1, { vert: [4, 1.4] }); q.ret(176, 72, 2, 124, 'branco', 1, { tom: 2 }); q.ret(314, 72, 4, 124, 'branco', 1, { tom: -2 }); q.elip(247, 143, 58, 58, 'aco', 1); q.elip(247, 143, 53, 53, 'ferro', 1); q.elip(247, 143, 49, 49, ['#10202c', '#16303e', '#1e4252', '#28586a', '#3a7080'], 1); for (let k = 0; k < 40; k++) { const a = ruido(k, 1, 9) * TAU, r = ruido(k, 2, 9) * 40; q.ponto(247 + Math.cos(a) * r, 143 + Math.sin(a) * r, '#0a1820', 1); }
    q.ret(180, 184, 26, 8, 'aco', 1); q.ret(288, 184, 26, 8, 'aco', 1); recua(q, '#6a8aa0', 26); video.lampadas.push({ x: 399, y: 58, r: 210, f: .7, cor: [1, .95, .8] }, { x: 150, y: 4, r: 260, f: .32, cor: [.9, .96, 1] }, { x: 330, y: 4, r: 200, f: .22, cor: [.9, .96, 1] });
  },
  monta() {
    moldeMundo(); const cx = 247, cy = 143, R = 48; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y), a = Math.atan2(y, x); if (d <= R && d > R - 3 && !(a < -PI / 2 + .62 && a > -PI / 2 - .62)) poe((cy + y) * W + cx + x, ENCERADO); }
    bloco(4, 84, 206, 88, ESTEIRA_D); bloco(30, 89, 33, 195, METAL); bloco(150, 89, 153, 195, METAL); bloco(290, 101, 340, 104, METAL); bloco(336, 105, 339, 195, METAL);
    for (let k = 0; k < 14; k++) bloco(204 + k, 88 + k, 206 + k, 91 + k, METAL); for (let k = 0; k < 14; k++) bloco(288 - k, 91 + k, 290 - k, 94 + k, METAL);
    const pa = { w: 30, h: 7, des(q) { q.ret(0, 1, 30, 5, 'azul', X_BORRACHA, { vert: [3.8, 1.2] }); for (let x = 3; x < 28; x += 5) q.ponto(x, 3, '#dceeff'); q.ret(26, 0, 4, 7, 'mostarda', X_BORRACHA); } }, eixo = peca({ w: 13, h: 13, des(q) { q.elip(6.5, 6.5, 6.4, 6.4, 'mostarda', X_METAL); q.elip(6.5, 6.5, 2.4, 2.4, 'ferro', X_METAL); } }, cx, cy, { z: 3 });
    maquina({
      a: 0, v: 0, fase: 0, tf: 0, dentro: 0, eixo, bot: [[300, 81]], ruido: { motor: 0 }, pas: [0, 1, 2].map(k => peca(pa, cx, cy - 20)), NOMES: ['pare', 'agua', 'lava', 'seca', 'gira'],
      toca: botaoMaquina(300, 81, 9, () => { const m = maquinas.find(q => q.pas); m.fase = m.fase ? 0 : 1; m.tf = 0; }),
      passo(dt) {
        this.tf++; if (this.fase === 0) { const c = bonecos.some(b => { const q = b.corpo(); return q && dist2(q.x, q.y, cx, cy) < 1700; }); this.dentro = c ? this.dentro + 1 : 0; if (this.dentro === 50) this.muda(1); } for (const b of bonecos) { const q = b.corpo(); if (q && dist2(q.x, q.y, cx, cy) < 2300) { b.protege = 5; if (this.fase === 4 && !b.morto) b.tonto = Math.max(b.tonto, 240); } } const f = this.fase, cheia = this.tf % 20 === 0 ? this.nag = contaEm(cx - 44, cy - 44, cx + 44, cy + 44, m => TIPO[m] === T_LIQ) : this.nag || 0; let alvo = 0; if (f === 1) { enche(cx - 4, cy - 40, cx + 4, cy - 34, AGUA, 14); if (this.tf % 40 === 0) enche(cx - 4, cy - 38, cx + 4, cy - 34, SABAO, 12); alvo = .9; if (cheia > 2100 || this.tf > 420) this.muda(2); } else if (f === 2) { alvo = Math.floor(this.tf / 150) & 1 ? -2.6 : 2.6; if (this.tf > 760) this.muda(3); } else if (f === 3) { escoa(cx - 40, cy + 20, cx + 40, cy + 45, 22); alvo = 1; if (cheia < 60 || this.tf > 420) this.muda(4); } else if (f === 4) { escoa(cx - 40, cy + 20, cx + 40, cy + 45, 20); alvo = 9; if (this.tf > 260) this.muda(0); }
        this.v += (alvo - this.v) * .03; this.a += this.v * dt; this.pas.forEach((p, k) => { const a = this.a + k * TAU / 3; leva(p, cx + Math.cos(a) * 20, cy + Math.sin(a) * 20, a); }); leva(this.eixo, cx, cy, this.a); this.ruido.motor = Math.min(.8, Math.abs(this.v) * .09); if (Math.abs(this.v) > 6 && this.tf % 7 === 0) tremer(.5);
      },
      muda(f) { if (f === 0 && this.fase === 4) for (const b of bonecos) { const c = b.corpo(); if (c && dist2(c.x, c.y, cx, cy) < 2200) descobre('lavado'); } this.fase = f; this.tf = 0; som(f ? 'bip' : 'fim', cx, .5); },
      desenha() { // vidro da porta e painel, por cima de tudo
        for (let k = 0; k < 90; k++) { const a = -2.5 + k * .011; for (const [r, t] of [[42, 60], [41, 44], [36, 26]]) misturaP(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0xffffffff, t); } const s = this.NOMES[this.fase]; for (let x = 0; x < 34; x++) for (let y = 0; y < 9; y++) pontoTela(214 + x, 77 + y, 0xff20180f); escreve(217, 79, s, 0x0090f0a0); luzinha(300, 81, this.fase ? '#5ce070' : '#e05040', true); anel(300, 81, 4, 0xff504038, 200);
      },
    });
  },
});
const misturaP = (x, y, c, a) => { x |= 0; y |= 0; if (dentro(x, y)) { const i = y * W + x; tela[i] = misturaLuz(tela[i], c, a); } };

/* ---------- 3. cozinha: fogao de verdade, pia e cutelo ---------- */
mapa('cozinha', {
  nome: 'Cozinha', dica: 'Panela com água, frigideira com óleo, pia e um cutelo nervoso. Toque nos botões.', musica: 'oficina', ambiente: [.8, .74, .7], nasce: [170],
  parede: [['#6a4a3a', '#b88a68', '#e0b890', '#f4dcb8'], 'azulejo'],
  fundo(q) {
    papel(q, 0, 0, W, 86, '#e8b45e', '#efc274', BORDA_GOTA); azulejos(q, 0, 86, W, H, '#f2e6d2', '#e2cfb4', 10, '#ffffff'); q.ret(0, 83, W, 4, 'tomate', 1, { vert: [3.8, 1.2] });
    janela(q, 354, 24, 66, 46, ['#8ad0f4', '#e8f6e0'], { madeira: 'branco', cortina: 'tomate', fora: (Q, x, y, w, h) => { nuvemP(Q, x + 18, y + 11, 6); arvore(Q, x + 50, y + h, 16, 'verde', 11); for (let u = 0; u < w; u++) for (let v = (h - 8 - nuvem(u / 11, 9, 3) * 7) | 0; v < h; v++) Q.pc[(y + v) * Q.w + x + u] = hex(v & 1 ? '#6cb04c' : '#7cc05a'); } });
    // armarios e panelas penduradas
    for (const x of [16, 62, 108]) { q.ret(x, 18, 44, 46, 'verdagua', 1, { vert: [3.6, 1.8] }); q.ret(x + 3, 21, 38, 40, 'verdagua', 1, { tom: -1 }); q.ret(x + 5, 23, 34, 36, 'verdagua', 1, { vert: [3.8, 2] }); q.elip(x + 36, 44, 1.8, 1.8, 'latao', 1); } q.ret(14, 64, 140, 4, 'madeira', 1);
    q.barra(176, 34, 330, 34, 1.3, 1.3, 'ferro', 1); for (const [x, c, r] of [[192, 'cobre', 9], [222, 'ferro', 8], [250, 'cobre', 7], [312, 'tomate', 8]]) { q.linha(x, 34, x, 40, '#3a3038', 1); q.barra(x, 40, x, 48, 1.1, 1.1, c, 1); q.elip(x, 48 + r, r, r, c, 1); q.elip(x, 48 + r, r - 3, r - 3, c, 1, { tom: -1 }); } q.barra(280, 36, 276, 56, .9, .9, 'madeira', 1); q.elip(275, 60, 3.4, 5, 'aco', 1);
    // geladeira
    q.ret(432, 78, 42, 118, 'branco', 1, { vert: [4, 1.6] }); q.ret(432, 116, 42, 2, 'aco', 1); q.ret(438, 90, 2.6, 18, 'aco', 1); q.ret(438, 124, 2.6, 24, 'aco', 1); q.bits(452, 88, ['.aa.aa.', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...'], { a: '#d1483a' }); q.ret(456, 98, 12, 10, 'mostarda', 1, { chapado: true });
    // corpo do fogao (atras) e forno
    q.ret(196, 152, 120, 44, 'branco', 1, { vert: [3.8, 1.6] }); q.ret(196, 152, 120, 9, 'aco', 1, { vert: [4, 2] }); q.ret(212, 166, 88, 26, 'preto', 1, { vert: [2, 1] }); q.ret(216, 169, 80, 19, ['#3a1808', '#5a240c', '#7e3410', '#a04a18', '#c06a24'], 1, { vert: [1, 3] }); q.ret(214, 163, 84, 2, 'aco', 1);
    recua(q, '#a06a4a', 34); pendente(q, 172, 22, 'tomate', { f: 1, r: 200 }); pendente(q, 336, 20, 'tomate', { f: .9, r: 190 }); video.lampadas.push({ x: 387, y: 46, r: 130, f: .5, cor: [.9, 1, 1] });
  },
  monta() {
    moldeMundo(); bloco(196, 150, 316, 152, METAL); bloco(196, 153, 199, 195, METAL); bloco(313, 153, 316, 195, METAL);
    for (const [x, w] of [[214, 40], [268, 38]]) { bloco(x + 3, 144, x + 5, 149, METAL); bloco(x + w - 5, 144, x + w - 3, 149, METAL); } tanque(212, 118, 44, 26, METAL, 2); tanque(268, 134, 38, 10, METAL, 2); bloco(306, 135, 324, 137, MADEIRA);
    enche2(214, 124, 254, 141, AGUA); enche2(270, 136, 304, 141, OLEO);
    // pia: torneira e ralo com tampa
    bloco(340, 146, 424, 148, PEDRA); bloco(340, 149, 343, 195, MADEIRA); bloco(421, 149, 424, 195, MADEIRA); tanque(354, 146, 56, 26, METAL, 2); bloco(356, 146, 408, 169, VAZIO); bloco(380, 170, 384, 195, VAZIO); bloco(378, 172, 379, 195, METAL); bloco(385, 172, 386, 195, METAL); bloco(380, 170, 384, 172, VAZIO); bloco(380, 193, 384, 195, RALO); bloco(398, 118, 400, 145, METAL); bloco(380, 116, 400, 118, METAL); bloco(380, 119, 382, 121, METAL);
    mesa(20, 156, 116, 39); bloco(44, 152, 112, 155, MADEIRA);
    maquina({ // dois queimadores com chama azul
      liga: [true, false], bot: [[226, 157], [286, 157]], toca(x, y) { for (const k of [0, 1]) if (dist2(x, y, 226 + k * 60, 157) < 90) { this.liga[k] = !this.liga[k]; som('tecla', x, .8); som(this.liga[k] ? 'chamas' : 'sopro', x, .4); return true; } return false; },
      passo() { for (const k of [0, 1]) { if (!this.liga[k]) continue; const x0 = k ? 274 : 220, x1 = k ? 300 : 248, y1 = 143; for (let q = 0; q < 3; q++) { const i = 148 * W + ((x0 + rnd() * (x1 - x0)) | 0); if (mat[i] === VAZIO || mat[i] === FOGOAZUL) { poe(i, FOGOAZUL, 900); vid[i] = 9; } } for (let x = x0 - 4; x <= x1 + 4; x += 1 + ri(3)) { const i = (y1 - ri(2)) * W + x; esquenta(i, 9); } } },
      desenha() { for (const k of [0, 1]) { luzinha(226 + k * 60, 157, this.liga[k] ? '#5ab0ff' : '#e05040', this.liga[k]); anel(226 + k * 60, 157, 4, 0xff403830, 220); } },
    });
    maquina({ ligada: false, bot: [[399, 114]], toca(x, y) { if (dist2(x, y, 399, 114) > 130) return false; this.ligada = !this.ligada; som('tecla', x, .8); return true; }, passo() { if (this.ligada) { enche(380, 123, 382, 124, AGUA, 3, 18); if (cena.quadro % 40 === 0) som('agua', 381, .25); } }, desenha() { disco(399, 114, 3, hex(this.ligada ? '#5a9ae0' : '#c0504a')); pontoTela(398, 113, 0xffffffff); } });
    const lam = { w: 9, h: 46, des(q) { q.ret(2, 0, 5, 12, 'nogueira', X_CHUMBO, { horiz: [3.6, 1.4] }); q.ponto(4, 3, '#e8c878'); q.ponto(4, 8, '#e8c878'); q.poli([3, 12, 7, 12, 7, 40, 5, 46, 3, 40], 'aco', X_METAL, { horiz: [2, 4] }); } };
    maquina({ // cutelo automatico
      y: 92, bot: [[28, 150]], b: peca(lam, 78, 92, { z: 30 }), toca: botaoMaquina(28, 150, 7, () => { const m = maquinas.find(q => q.cut); m.ligada = !m.ligada; }), cut: true,
      passo() { this.t = (this.t + (this.ligada ? 1 : 0)) % 110; const t = this.t, y = t < 9 ? lerp(92, 129, (t / 9) * (t / 9)) : t < 22 ? 129 : lerp(129, 92, Math.min(1, (t - 22) / 40)); if (t < 10 && t > 1) for (const b of corpos.slice()) if (b !== this.b && !b.morto && !b.blindado && Math.abs(b.x - 78) < b.raio + 3 && b.y + b.raio > y && b.y - b.raio < y + 24) { cortaLinha(b, 78, y - 26, 78, y + 24, { forca: 260, vx: 0, vy: 60 }); } if (t === 9) { som('tesoura', 78, .8); som('toc', 78, .7); tremer(1); poeira(78, 151, 5); } leva(this.b, 78, y, 0); },
      desenha() { luzinha(28, 150, this.ligada ? '#5ce070' : '#e05040', true); for (let y = 58; y < this.b.y - 22; y++) { pontoTela(77, y, 0xff605850); pontoTela(78, y, 0xffa09890); } },
    });
  },
});
function enche2(x0, y0, x1, y1, m) { carimba(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (mat[i] === VAZIO && corpoEm[i] <= 0) poe(i, m); } } // enche em volta do que ja esta la

/* ---------- 4. banheiro: banheira, chuveiro e a descarga que engole tudo ---------- */
mapa('banheiro', {
  nome: 'Banheiro', dica: 'Puxe a descarga: ela engole o boneco e devolve pelo cano. Toque também no chuveiro.', musica: 'corda', ambiente: [.8, .76, .83], nasce: [226],
  parede: [['#6a5a86', '#c8b4d8', '#efe4f4', '#fbf6ff'], 'azulejo'],
  fundo(q) {
    papel(q, 0, 0, W, 74, '#f0a8b8', '#f6bcc8', BORDA_X); azulejos(q, 0, 74, W, H, '#fbe8ee', '#f2d2de', 12, '#ffffff'); for (let x = 0; x < W; x += 12) q.ret(x + 1, 75, 11, 8, (x / 12) & 1 ? 'lilas' : 'verdagua', 1, { vert: [3.6, 2] });
    janela(q, 40, 26, 44, 34, ['#9adcf8', '#e4f8ff'], { madeira: 'branco', fora: (Q, x, y) => { nuvemP(Q, x + 14, y + 12, 6); nuvemP(Q, x + 34, y + 20, 4); } });
    // espelho, pia e toalha
    q.elip(240, 58, 25, 30, 'latao', 1); q.elip(240, 58, 21, 26, ['#6a98b0', '#7cacc0', '#90c0d0', '#a8d4e0', '#c4e8f0'], 1); for (let k = 0; k < 7; k++) q.linha(226 + k, 68 - k, 239 + k, 42 - k, '#cfeef4', 1); for (let k = 0; k < 3; k++) q.linha(238 + k, 76 - k, 251 + k, 50 - k, '#cfeef4', 1); q.ret(210, 106, 60, 6, 'branco', 1, { vert: [4, 1.8] }); q.poli([214, 112, 266, 112, 254, 126, 226, 126], 'branco', 1, { vert: [3.6, 1.4] }); q.ret(234, 126, 12, 70, 'branco', 1, { horiz: [3.8, 1.6] }); q.barra(240, 105, 240, 98, 1.6, 1.6, 'latao', 1); q.barra(240, 98, 248, 100, 1.3, 1.3, 'latao', 1); q.ret(216, 98, 8, 8, 'verdagua', 1); q.barra(219, 98, 217, 88, .7, .7, 'tomate', 1); q.barra(221, 98, 224, 89, .7, .7, 'azul', 1);
    q.barra(290, 86, 334, 86, 1.3, 1.3, 'latao', 1); q.ret(296, 87, 32, 40, 'mostarda', 1, { horiz: [3.4, 1.4] }); for (const y of [112, 116, 121]) q.ret(296, y, 32, 2, 'tomate', 1, { tom: 1 });
    // caixa da descarga e cano
    q.ret(388, 74, 46, 32, 'branco', 1, { vert: [4, 1.4] }); q.ret(386, 71, 50, 5, 'branco', 1, { vert: [4, 2] }); q.barra(411, 106, 411, 150, 3, 3, 'branco', 1); q.barra(470, 10, 470, 190, 3.6, 3.6, 'cobre', 1); q.barra(470, 12, 330, 12, 3.6, 3.6, 'cobre', 1); q.barra(330, 12, 330, 20, 4.4, 4.4, 'cobre', 1);
    q.barra(140, 16, 140, 60, 1.6, 1.6, 'latao', 1); q.barra(140, 16, 100, 16, 1.6, 1.6, 'latao', 1); q.poli([92, 22, 108, 22, 104, 16, 96, 16], 'latao', 1); q.elip(140, 72, 4, 4, 'latao', 1); q.elip(152, 72, 4, 4, 'latao', 1);
    recua(q, '#a87a98', 26); video.lampadas.push({ x: 62, y: 42, r: 190, f: .34, cor: [.95, 1, 1] }, { x: 240, y: 4, r: 250, f: .42, cor: [1, .93, .84] }, { x: 410, y: 4, r: 200, f: .32, cor: [1, .93, .84] });
  },
  monta() {
    moldeMundo(); // banheira
    bloco(40, 148, 45, 188, LOUCA); bloco(170, 148, 175, 188, LOUCA); bloco(40, 184, 175, 188, LOUCA); bloco(36, 146, 46, 148, LOUCA); bloco(169, 146, 179, 148, LOUCA); bloco(52, 189, 58, 195, METAL); bloco(157, 189, 163, 195, METAL); movel(PATINHO, 110, 153); enche2(46, 160, 169, 183, AGUA);
    // vaso sanitario
    for (let k = 0; k < 20; k++) { bloco(380 + (k * k / 26 | 0), 160 + k, 385 + (k * k / 26 | 0), 160 + k, LOUCA); bloco(434 - (k * k / 26 | 0), 160 + k, 439 - (k * k / 26 | 0), 160 + k, LOUCA); } bloco(376, 156, 387, 159, LOUCA); bloco(432, 156, 443, 159, LOUCA); bloco(396, 180, 423, 183, LOUCA); bloco(398, 184, 421, 195, LOUCA); enche2(388, 168, 430, 179, AGUA);
    maquina({ // chuveiro
      ligada: false, bot: [[146, 72]], toca(x, y) { if (Math.min(dist2(x, y, 140, 72), dist2(x, y, 152, 72), dist2(x, y, 100, 19)) > 110) return false; this.ligada = !this.ligada; som('tecla', x, .8); return true; }, passo() { if (this.ligada) { for (let k = 0; k < 2; k++) goteja(94 + rnd() * 13, 24, rs(10), 90, AGUA, 38); if (cena.quadro % 30 === 0) som('agua', 100, .3); if (contaEm(46, 150, 169, 152, m => TIPO[m] === T_LIQ) > 40) escoa(46, 178, 169, 183, 8); } }, desenha() { luzinha(140, 72, '#e05040', this.ligada); luzinha(152, 72, '#4a90e0', this.ligada); },
    });
    maquina({ // descarga: rodamoinho, engole e cospe pelo cano
      fora: [], bot: [[398, 90]], toca(x, y) { if (x < 384 || x > 440 || y < 66 || y > 108) return false; if (this.t <= 0) { this.t = 260; som('mare', 410, .9); som('tecla', 410, .9); } return true; },
      passo() {
        if (this.t > 0) { this.t--; const f = this.t > 60 ? 1 : 0; if (f) { for (const b of corpos) { if (!b.im || b.agarrado) continue; const dx = 409 - b.x, dy = 172 - b.y, d = Math.hypot(dx, dy); if (d < 96) { const k = (1 - d / 100) * 2600; b.fx += (dx / d * k - dy / d * k * .35) * b.m; b.fy += (dy / d * k + dx / d * k * .2) * b.m; } if (d < 15 && !this.fora.some(q => q.b === b || b.boneco && !b.solto && q.b.boneco === b.boneco)) this.fora.push({ b, t: 26 }); } if (cena.quadro % 3 === 0) { enche(390, 158, 428, 160, AGUA, 6); escoa(396, 172, 422, 179, 7); } } else enche(390, 164, 428, 178, AGUA, 6); }
        for (const q of this.fora.slice()) if (--q.t <= 0) { this.fora.splice(this.fora.indexOf(q), 1); if (q.b.morto) continue; mudaDeLugar(q.b, 330, 46, rs(60), 120); if (q.b.boneco) { q.b.boneco.umido = 1; descobre('descarga'); } som('poc', 330, .9); som('mola', 330, .5); for (let k = 0; k < 26; k++) goteja(330 + rs(6), 26, rs(110), rnd() * 160, AGUA, 18); }
      },
      desenha() { const c = hex('#d8b050'); disco(396, 88, 3, c); risco(396, 88, this.t > 220 ? 392 : 404, this.t > 220 ? 97 : 90, c, 256, 1); if (this.t > 60) for (let k = 0; k < 40; k++) { const a = k * .5 + cena.quadro * .3, r = 4 + k * .5; misturaP(409 + Math.cos(a) * r, 168 + Math.sin(a) * r * .3, 0xffffffff, 130); } },
    });
  },
});
const PATINHO = { id: '_patinho', nome: 'Patinho', w: 26, h: 22, des(q) { q.elip(13, 15, 11, 6.4, 'mostarda', X_BORRACHA); q.poli([20, 12, 26, 8, 24, 16], 'mostarda', X_BORRACHA); q.elip(8, 7, 6, 6, 'mostarda', X_BORRACHA); q.poli([3, 7, -1, 9, 3, 10], 'laranja', X_BORRACHA); q.ponto(6, 6, '#1b1016'); q.elip(14, 14, 5, 3, 'mostarda', X_BORRACHA, { tom: -1 }); } };

/* ---------- 5. aquario gigante ---------- */
const PEIXES = [['laranja', 'branco'], ['azul', 'mostarda'], ['lilas', 'rosa'], ['mostarda', 'preto'], ['verdagua', 'creme']].map(([a, b], k) => ({ id: '_peixe' + k, nome: 'Peixinho', w: 22, h: 14, des(q) { q.poli([15, 7, 22, 1, 20, 7, 22, 13], a, X_BORRACHA); q.elip(9, 7, 8.6, 5.4, a, X_BORRACHA); q.poli([6, 2, 13, 0, 14, 3], a, X_BORRACHA, { tom: -1 }); q.ret(9, 2, 2.6, 10, b, X_BORRACHA, { sobre: true }); q.elip(4, 5.4, 1.5, 1.5, 'branco', X_BORRACHA, { chapado: true }); q.ponto(3, 5, '#1b1016'); q.elip(10, 9, 2.4, 1.6, b, X_BORRACHA); } }));
mapa('aquario', {
  nome: 'Aquário gigante', dica: 'O boneco nada, prende o fôlego e o gato fica de olho. Toque no baú.', musica: 'lua', ambiente: [.6, .72, .84], nasce: [96], nasceY: 71,
  parede: [['#4a6a9c', '#c86a7c', '#e0c060', '#5cb09c'], 'pedrinhas'], clima: { temp: 24 },
  fundo(q) {
    // a sala la fora, desfocada pelo vidro
    ceuDe(q, ['#6a4a5c', '#8a5a5c', '#a8745c', '#7a4e48']); q.ret(300, 20, 120, 84, 'madeira', 1, { vert: [2.4, 1] }); for (let y = 28; y < 100; y += 26) for (let x = 306; x < 414; x += 5) livro(q, x, y + 20, 13 + ruido(x, y, 3) * 7, ['tomate', 'azul', 'mostarda', 'verde', 'lilas'][(ruido(x, y, 8) * 5) | 0], 4); q.ret(24, 18, 78, 66, ['#ffe8b0', '#fff0c4', '#fff6da', '#fffbe8', '#ffffff'], 1, { vert: [2, 1] }); q.ret(61, 18, 4, 66, 'madeira', 1); q.ret(24, 48, 78, 4, 'madeira', 1); q.ret(20, 14, 86, 5, 'madeira', 1); q.ret(20, 84, 86, 5, 'madeira', 1); q.ret(130, 116, 150, 60, 'tomate', 1, { vert: [2.4, 1] }); q.ret(120, 100, 26, 80, 'tomate', 1); q.ret(262, 100, 26, 80, 'tomate', 1);
    recua(q, '#2c7aa0', 120); for (let y = 82; y < H; y++) for (let x = 0; x < W; x++) { const i = y * q.w + x, r = Math.sin(x * .021 + y * .034) + Math.sin(x * .05 - y * .02) * .6; q.pc[i] = mix(q.pc[i], hex('#1c5a86'), Math.min(150, 40 + (y - 82) * .9) | 0); if (r > .9) q.pc[i] = mix(q.pc[i], hex('#8adcf0'), Math.max(0, 46 - (y - 82) * .3) | 0); }
    // plantas do fundo
    for (const [x, h, c] of [[36, 74, 'verde'], [48, 58, 'verde'], [168, 86, 'verdagua'], [180, 60, 'verde'], [330, 90, 'verde'], [344, 66, 'verdagua'], [446, 80, 'verde']]) for (let v = 0; v < h; v++) { const u = Math.sin(v * .13 + x) * 4 * v / h; q.ret(x + u - 1.4, 194 - v, 3, 1, c, 1, { chapado: true, tom: (v >> 2) & 1 ? -1 : -2 }); if (v % 7 < 3) q.ret(x + u + ((v / 7 | 0) & 1 ? 1 : -5), 194 - v, 5, 1, c, 1, { chapado: true, tom: -1 }); }
    video.lampadas.push({ x: 240, y: 0, r: 330, f: .85, cor: [.75, .98, 1], achata: 1.1 }, { x: 60, y: 40, r: 170, f: .3, cor: [1, .9, .7] });
  },
  monta() {
    moldeMundo(14, 4, 2); bloco(4, 2, 6, H - 14, VIDRO); bloco(W - 7, 2, W - 5, H - 14, VIDRO); bloco(4, 2, W - 5, 26, VAZIO); const y0 = H - 15;
    for (let x = 7; x < W - 7; x++) { const h = 3 + (nuvem(x / 30, 2, 3) * 9 | 0); for (let v = 0; v < h; v++) poe((y0 - v) * W + x, PAREDE); }
    // castelo de pedra
    bloco(222, 128, 232, y0, PEDRA); bloco(262, 128, 272, y0, PEDRA); bloco(222, 122, 272, 134, PEDRA); for (const x of [220, 228, 236, 244, 252, 260, 268]) bloco(x, 117, x + 4, 122, PEDRA); bloco(240, 98, 254, 122, PEDRA); for (const x of [238, 245, 252]) bloco(x, 93, x + 3, 98, PEDRA); bloco(245, 104, 249, 111, VAZIO);
    { const j = new Prumo(movel(JANGADA, 96, 79), { hz: 1.4, z: .8, tmax: 5e5 }); j.domapa = true; }
    maquina({ // peixes de verdade: nadam, fogem e viram para o lado que vao
      L: PEIXES.map((f, k) => { const b = movel(f, 170 + k * 56, 108 + (k * 37) % 56, { z: 5 }); b.d.l = -1; b.d.r = k; return b; }), passo() { for (const b of this.L) { // nadam: a agua sustenta, o rabo empurra
        if (b.morto || b.pedaco) continue; const i = lim(b.y | 0, 1, H - 2) * W + lim(b.x | 0, 1, W - 2), agua = b.y > 80 && (TIPO[mat[i]] === T_LIQ || corpoEm[i] > 0); if (!agua) { if (cena.quadro % 30 === 0) { b.vy -= 90; b.vx += rs(80); b.w = rs(9); } continue; } const d = b.d, t = cena.tempo + d.r * 2.1; let vx = d.l * 26, vy = Math.sin(t * .8) * 9; if (b.x < 34) d.l = 1; else if (b.x > W - 34) d.l = -1; else if (rnd() < .002) d.l = -d.l; if (b.y < 102) vy += 26; else if (b.y > 166) vy -= 14; for (const q of toques.values()) if (dist2(q.x, q.y, b.x, b.y) < 1600) { d.l = b.x < q.x ? -1 : 1; vx = d.l * 90; } if (!b.agarrado) { b.vx += (vx - b.vx) * .06; b.vy += (vy - b.vy) * .06; b.w += (-b.a * 6 - b.w) * .2; } if ((d.vira || -1) !== d.l) { d.vira = d.l; viraCorpo(b); } } },
    });
    const tampa = { w: 34, h: 9, des(q) { q.poli([1, 9, 3, 2, 31, 2, 33, 9], 'nogueira', X_CHUMBO, { vert: [3.8, 1.4] }); q.ret(0, 7, 34, 2, 'latao', X_CHUMBO); q.ret(15, 4, 4, 5, 'latao', X_CHUMBO); } }; bloco(374, y0 - 26, 407, y0 - 12, MADEIRA); bloco(377, y0 - 26, 404, y0 - 15, VAZIO);
    maquina({ b: peca(tampa, 391, y0 - 31), bot: [[391, y0 - 24]], toca(x, y) { if (Math.abs(x - 391) > 22 || Math.abs(y - y0 + 24) > 18) return false; this.t = 1; return true; }, passo() { this.t++; const c = this.t % 620, ab = c < 30 ? c / 30 : c < 150 ? 1 : c < 180 ? 1 - (c - 150) / 30 : 0, a = -ab * .9, x = 391 - 17, y = y0 - 27; leva(this.b, x + Math.cos(a) * 17 + Math.sin(a) * 4, y + Math.sin(a) * 17 - Math.cos(a) * 4, a); if (ab > .5) { for (let k = 0; k < 3; k++) { const i = (y0 - 27 - ri(3)) * W + 380 + ri(22); if (TIPO[mat[i]] === T_LIQ) poe(i, OXIG); } if (this.t % 8 === 0) som('gole', 391, .3); if (this.t % 5 === 0) solta(P_BRILHO, 380 + rnd() * 22, y0 - 28, rs(10), -20, 0x0060d8ff, 40); for (const b of corpos) if (b.im && !b.fantasma && Math.abs(b.x - 391) < 20 && b.y < y0 - 20) b.fy -= b.m * 620 * lim(1 - (y0 - 20 - b.y) / 130, 0, 1); } } });
    maquina(GATO()); enche2(7, 82, W - 8, y0, AGUA);
  },
});
const JANGADA = { id: '_jangada', nome: 'Jangada', w: 88, h: 15, des(q) { for (let k = 0; k < 6; k++) { q.elip(8 + k * 14.4, 9, 6.6, 5.6, ['tomate', 'azul', 'mostarda'][k % 3], X_BALAO); } q.ret(0, 0, 88, 5, 'madeira', X_MADEIRA, { vert: [3.8, 1.2] }); for (let x = 7; x < 88; x += 15) q.ret(x, 0, 2, 6, 'palha', X_PANO); } };
TEXTURAS.pedrinhas = (x, y) => { const v = (y / 5) | 0, u = ((x + (v & 1) * 3) / 6) | 0, dx = (x + (v & 1) * 3) % 6, dy = y % 5; if (dx === 0 || dy === 0) return 20; return 30 + ((ruido(u, v, 3) * 4) | 0) * 64 + (dx < 3 && dy < 3 ? 30 : 0); };
function GATO() { // o gato que olha pelo vidro e segue o seu dedo
  const cx = 214, cy = 54, w = 150, h = 118, pelo = ['#8a4a20', '#b0622a', '#cc7a38', '#e0944c', '#f0b070'], sp = fazSprite({ id: '_gato', w, h, des(q) { q.poli([22, 40, 26, 2, 58, 24], pelo, 1); q.poli([128, 40, 124, 2, 92, 24], pelo, 1); q.poli([29, 32, 32, 12, 48, 24], 'rosa', 1); q.poli([121, 32, 118, 12, 102, 24], 'rosa', 1); q.elip(75, 66, 62, 50, pelo, 1); for (const s of [-1, 1]) for (const [u, v] of [[8, 20], [22, 23]]) q.barra(75 + s * u, v, 75 + s * u * .7, v + 14, 2.6, .8, 'nogueira', 1); for (const s of [-1, 1]) for (const v of [64, 76, 88]) q.barra(75 + s * 60, v, 75 + s * 46, v + 1, 2.2, .6, 'nogueira', 1); q.elip(75, 88, 26, 18, 'creme', 1); q.poli([68, 76, 82, 76, 75, 84], 'rosa', 1); q.barra(75, 84, 75, 90, .8, .8, 'nogueira', 1); q.barra(75, 90, 66, 95, .8, .8, 'nogueira', 1); q.barra(75, 90, 84, 95, .8, .8, 'nogueira', 1); } });
  const m = noFundo(cx - w / 2, cy - h / 2, w, h, null, 2, (m, poe) => { const c = m.t % 46, s = c < 12 ? 0 : c < 14 ? (c - 12) / 2 : c < 38 ? 1 : c < 40 ? 1 - (c - 38) / 2 : 0; if (s <= 0) return; if (s === 1) descobre('gato'); const Y = cy + (1 - s) * 120, longe = hex('#2c7aa0'); carimbaSp((x, y, q) => poe(x, y, mix(q, longe, 120), 225), sp, cx, Y, 0, 0, 0); const pisca = (m.t % 5) < .16; for (const l of [-1, 1]) { const ex = cx + l * 27, ey = Y + 1, ox = lim((foco.x - ex) * .06, -5, 5), oy = lim((foco.y - ey) * .05, -3, 3); for (let v = -12; v <= 12; v++) for (let u = -13; u <= 13; u++) { const d = u * u / 169 + v * v / 144; if (d > 1) continue; let q = d > .82 ? 0xff20303c : 0xff70e8c8; if (pisca) q = Math.abs(v) < 2 ? 0xff20303c : hex('#a86a34'); else if (Math.abs(u - ox) < 3.4 * Math.sqrt(Math.max(0, 1 - (v - oy) * (v - oy) / 90))) q = 0xff18100c; else if (u - ox > 2 && u - ox < 5 && v - oy < -3 && v - oy > -7) q = 0xffffffff; poe(ex + u, ey + v, mix(q, longe, 70), 235); } } }); return m;
}
