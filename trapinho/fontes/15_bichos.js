/* ============================================================================
   15_bichos: brinquedos de corda. Cada um tem uma chave nas costas: quando a
   corda acaba, ele para. Pegue com a Mao para dar corda de novo.
   Todos os desenhos olham para a direita; d.l diz para que lado ele esta.
   ========================================================================== */
function viraCorpo(b) { // espelha o corpo sem tirar do lugar
  const { bw, bh } = b, q = bw - 2 * b.ox; for (const A of [b.pm, b.pc, b.pq, b.pv]) for (let y = 0; y < bh; y++) for (let a = y * bw, z = a + bw - 1; a < z; a++, z--) { const t = A[a]; A[a] = A[z]; A[z] = t; }
  b.pcVista = null; b.x += b.c * q; b.y += b.s * q; b.ox = bw - b.ox; b.monta();
}
const BIC = (id, f) => {
  const { nasce, passo } = f; return item(id, 'bicho', Object.assign({ tipo: 'treco', dura: 50, chave: [10, 4] }, f, {
    nasce(b) { const d = b.d; d.corda = 1; d.l = 1; d.n = ri(60); d.a0 = b.area; d.par = 0; d.vivo = true; if (nasce) nasce(b, d); },
    passo(b, dt) {
      const d = b.d; d.n++; if (b.agarrado) { if (d.corda < 1) { d.corda = Math.min(1, d.corda + .016); if (d.n % 5 === 0) som('tecla', b.x, .5, 1 + d.corda * .3); } } else d.corda = Math.max(0, d.corda - dt / f.dura);
      const v = d.corda > 0 && b.area > d.a0 * .6 && b.gelo < .7; if (v !== d.vivo) { d.vivo = v; som('corda', b.x, .5, v ? 1.2 : .6); if (!v && d.larga) d.larga(b, d); }
      const pr = v && !b.agarrado && f.empe !== 0; if (d.pr && !d.pr.viva) d.pr = null; if (pr && !d.pr) d.pr = new Prumo(b, { hz: 5, z: .9, tmax: b.I * 260 }); else if (!pr && d.pr) { tiraJunta(d.pr); d.pr = null; } if (v && (!b.agarrado || f.sempre)) passo(b, d, dt);
    },
  }));
};
const presa = (b, max = 900, f) => { let me = null, md = max * max; for (const o of bonecos) { if (f ? !f(o) : o.morto) continue; const c = o.corpo(); if (!c) continue; const q = dist2(c.x, c.y, b.x, b.y); if (q < md) { md = q; me = o; } } return me; };
const ptB = (b, x, y) => lugarSp(b, b.d.l > 0 ? x : b.bw - x, y);
function olha(b, d, l) { if (l === d.l || d.n - (d.tv || -99) < 16) return; d.tv = d.n; d.l = l; viraCorpo(b); }
function anda(b, d, vx, pulo = 130) { // rodinhas: empurra ate a velocidade; se travar, da um pulinho
  if (b.noChao || b.subm > .3) b.fx += b.m * lim((vx - b.vx) * 14, -1500, 1500); if (Math.abs(b.vx) < 9 && Math.abs(vx) > 16 && b.noChao) { if (++d.par > 26) { d.par = 0; b.vy -= pulo; b.vx += Math.sign(vx) * 40; } } else if (d.par > 0) d.par--;
}
function passeia(b, d, v) { if (d.pas === undefined) d.pas = d.l; const X = (b.x + d.pas * (b.raio + 5)) | 0, Y = b.y | 0; if (!dentro(X, Y) || TIPO[mat[Y * W + X]] === T_SOLIDO) d.pas = -d.pas; olha(b, d, d.pas); anda(b, d, d.pas * v); }
function pintaBichos() { // a chavinha que gira e as partes que se mexem
  for (const b of corpos) {
    const f = b.item; if (!f || f.cat !== 'bicho' || b.pedaco || b.morto || !b.d || b.d.corda === undefined || b.area < b.d.a0 * .6) continue; if (f.pinta) f.pinta(b, b.d); const c = f.chave; if (!c) continue;
    const p = ptB(b, c[0], c[1]), a = b.a - PI / 2 + (c[2] || 0) * b.d.l, ux = Math.cos(a), uy = Math.sin(a), k = Math.cos(b.d.vivo ? b.d.n * .2 : .5) * 3.4, x = p[0] + ux * 5, y = p[1] + uy * 5, C = hex('#e2a93a'), D = hex('#6b4410');
    risco(p[0], p[1], x, y, D, 256, 1); risco(p[0], p[1], x, y, C); for (const s of [-1, 1]) { disco(x - uy * k * s, y + ux * k * s, 2.6, D); disco(x - uy * k * s, y + ux * k * s, 1.7, s * k > 0 ? hex('#fdeba6') : C); pontoTela(x - uy * k * s, y + ux * k * s, D); }
  }
}

/* ---------- tubarao de feltro ---------- */
const _tuba = ab => q => {
  q.poli([0, 3, 7, 6, 14, 11, 14, 14, 6, 19, 1, 21, 6, 12], 'jeans', X_PANO, { vert: [3.6, 1] }); q.poli([24, 7, 29, 0, 33, 7], 'jeans', X_PANO, { tom: .6 }); q.poli([12, 12, 20, 6, 35, 5, 46, 11, 42, 17, 26, 20, 12, 14], 'jeans', X_PANO, { vert: [3.8, 1.2] }); q.poli([20, 16, 34, 15, 45, 12.6, 41, 17.4, 26, 20.4], 'creme', X_PANO, { chapado: true, tom: 1 }); q.poli([27, 14, 21, 21, 32, 16], 'jeans', X_PANO, { tom: -1 });
  for (const x of [28, 31]) q.linha(x, 9, x - 1, 13, '#22345c', X_PANO); q.elip(37, 9, 2.1, 2.1, 'branco', X_BOTAO); q.ponto(37, 8.6, '#1b1016', X_BOTAO); q.linha(35, 6, 39, 7, '#22345c', X_PANO);
  if (ab) { q.poli([33, 14, 46, 9, 46, 13, 41, 18, 36, 17], ['#5a1420', '#5a1420', '#7a1c28', '#7a1c28', '#9c2a34'], 0, { sobre: true, chapado: true }); for (const [x, y] of [[36, 13], [39, 12], [42, 11], [38, 17], [41, 16]]) { q.linha(x, y, x, y + 1, '#ffffff', 0); } } else { q.linha(34, 15, 45, 12, '#22345c', X_PANO); for (const x of [36, 39, 42]) q.ponto(x, 14.6 - (x - 34) * .27, '#ffffff', X_PANO); }
};
const TUBAB = { w: 47, h: 22, des: _tuba(true) };
BIC('tubarao', {
  nome: 'Tubarão de feltro', dica: 'Pula até o boneco e morde. Na água, nada de verdade.', w: 47, h: 22, chave: [20, 6], dura: 60, corpo: { z: 6 }, des: _tuba(false),
  passo(b, d) {
    const o = presa(b), nado = b.subm > .35; if (d.desc > 0) d.desc--;
    if (d.mord > 0) { const j = d.j, a = j.a; d.mord--; if (!j.viva || a.morto || d.mord === 0) { tiraJunta(j); d.mord = 0; d.desc = 80; b.vx = -d.l * 90; b.vy = -110; b.pcVista = null; return; } b.w += Math.sin(d.n * .8) * 3.4; b.pcVista = d.mord % 12 < 6 ? (d.l > 0 ? spEsq(TUBAB) : spDir(TUBAB)).pc : null; if (d.mord % 12 === 0) { const p = ptB(b, 42, 13); fura(a, p[0], p[1], 1.8, d.l * 60, -30, { dano: 62 }); som('mordida', b.x, .8); if (a.boneco && !a.solto) { a.boneco.perde(1.8, 'mordida'); a.boneco.sente(.1, 'dor', 40); a.boneco.derruba(.5); } } return; }
    if (!o) { b.pcVista = null; if (nado) { b.fy -= b.m * GRAV * clima.g * .5; } passeia(b, d, nado ? 60 : 0); if (!nado && b.noChao && d.n % 70 === 0) { b.vx = d.pas * 70; b.vy = -110; } return; }
    const C = o.corpo(), dx = C.x - b.x, dy = C.y - b.y, D = Math.hypot(dx, dy); if (Math.abs(dx) > 8) olha(b, d, dx > 0 ? 1 : -1); const fome = D < 74 && !d.desc; b.pcVista = fome && d.n % 16 < 11 ? (d.l > 0 ? spEsq(TUBAB) : spDir(TUBAB)).pc : null; if (fome && d.n % 16 === 0) som('mordida', b.x, .25);
    if (nado) { const v = d.desc ? -70 : 150; b.fx += b.m * (dx / D * v - b.vx) * 7; b.fy += b.m * ((dy / D * v - b.vy) * 7 - GRAV * clima.g * .6); if (d.n % 20 === 0) som('gole', b.x, .3); if (d.pr) d.pr.alvo = lim(Math.atan2(dy, Math.abs(dx)), -.7, .7) * d.l + Math.sin(d.n * .3) * .12; } else { if (d.pr) d.pr.alvo = 0; if (b.noChao && d.n % 32 === 0) { b.vx = (dx > 0 ? 1 : -1) * rr(85, 135) * (d.desc ? -1 : 1); b.vy = -rr(110, D < 60 ? 215 : 160); som('pano', b.x, .4); } }
    if (fome) { const p = ptB(b, 43, 13), q = corpoNoPonto(p[0], p[1], 4, c => c.boneco === o && !c.solto); if (q) { d.alvo = q.b; d.j = new Pino(q.b, b, q.x, q.y, {}); d.j.rigida = 30; d.mord = 60; som('mordida', b.x, 1); o.susto = 120; o.diz('!', 40); } }
  },
});

/* ---------- rato-bomba ---------- */
BIC('ratobomba', {
  nome: 'Rato-bomba', dica: 'Corre atrás do boneco e… já sabe.', w: 34, h: 20, chave: [4, 12, -1.2], dura: 30, corpo: { z: 6, atrito: .3 },
  des(q) { q.barra(4, 14, 0, 9, .6, .5, 'rosa', X_LINHA); q.elip(15, 13, 11, 5.6, 'aco', X_PLAST, { tom: -.4 }); q.poli([22, 9, 33, 14, 24, 18, 18, 17], 'aco', X_PLAST, { tom: -.2 }); q.elip(23, 7.6, 3.4, 3.8, 'aco', X_PLAST); q.elip(23, 7.8, 1.9, 2.2, 'rosa', X_PLAST, { chapado: true }); q.elip(33, 14, 1.4, 1.4, 'tomate', X_PLAST, { brilha: true }); q.ponto(28, 12, '#1b1016', X_PLAST); q.ponto(28, 11, '#ffffff', X_PLAST); q.elip(12, 6.6, 6, 6, 'preto', X_METAL); q.ponto(10, 4, '#ffffff', X_METAL); q.barra(14, 1.6, 17, .6, .5, .5, 'papelao', X_LINHA); for (const x of [8, 21]) { q.elip(x, 17.4, 2.6, 2.6, 'tomate', X_BORRACHA); q.ponto(x, 17, '#fbe29a', X_BORRACHA); } },
  passo(b, d) {
    if (d.fim) { d.fim--; if (d.fim % 7 === 0) som('bip', b.x, .7); b.vx += rs(16); const p = ptB(b, 17, 1); solta(P_FAISCA, p[0], p[1], rs(80), -rnd() * 90, _fagulhas[ri(3)], 10); luzeiro(p[0], p[1], hex('#ff5030'), .8, .05); if (d.fim <= 0) explodeItem(b, 22, 1.05); return; } if (b.nq > 2) { d.fim = 12; return; }
    const o = presa(b); if (!o) { passeia(b, d, 60); return; } const C = o.p.quadril && !o.p.quadril.morto ? o.p.quadril : o.corpo(), dx = C.x - b.x; if (Math.abs(dx) > 6) olha(b, d, dx > 0 ? 1 : -1); anda(b, d, (dx > 0 ? 1 : -1) * 150); if (d.n % 9 === 0) som('passo', b.x, .25, 1.3); if (Math.abs(dx) < 17 && Math.abs(C.y - b.y) < 44) { d.fim = 42; o.susto = 100; som('apito', b.x, .5, 1.3); }
  }, aoTiro(b) { b.d.fim = 3; }, aoExplodir(b, x, y, k) { if (k > .25) b.d.fim = 4 + ri(8); },
});

/* ---------- colmeia de pano e abelhas de feltro ---------- */
const ABELHA = {
  id: '_abelha', cat: 'oculto', w: 10, h: 8, des(q) { q.elip(4.6, 5, 4.2, 2.9, 'mostarda', X_PANO); q.linha(3, 3, 3, 7, '#241c26', X_PANO); q.linha(6, 3, 6, 7, '#241c26', X_PANO); q.ponto(8, 4, '#1b1016', X_PANO); q.ponto(0, 5, '#39434f', X_PANO); },
  passo(b) {
    const d = b.d; d.n = (d.n || ri(99)) + 1; d.l = d.l || 1; if (d.dorme > 0) { d.dorme--; b.peso = 1; return; } b.peso = 0; if (d.n > 2600 || b.umid > .5 || b.gelo > .4) { b.peso = 1; b.some = b.some || 200; return; } const i = (b.y | 0) * W + (b.x | 0); if (dentro(b.x | 0, b.y | 0) && mat[i] === FUMACA) { if (++d.fum > 5) { d.dorme = 420; d.fum = 0; som('zum', b.x, .3, .7); descobre('abelha'); } } else if (!d.fum) d.fum = 0;
    const cas = d.casa && !d.casa.morto ? d.casa : null; let gx = cas ? cas.x : d.x0, gy = (cas ? cas.y : d.y0) - 26, v = 110; const o = d.brava > 0 || !cas ? presa(b, 400) : presa(b, 74); if (d.brava > 0) d.brava--; if (d.rec > 0) d.rec--; if (o && !d.rec) { const k = o.p.cabeca && !o.p.cabeca.morto ? o.p.cabeca : o.corpo(); gx = k.x; gy = k.y; v = 170; } else { gx += Math.cos(d.n * .06 + b.id) * 26; gy += Math.sin(d.n * .09 + b.id * 2) * 16; }
    const dx = gx - b.x, dy = gy - b.y, D = Math.hypot(dx, dy) || 1; b.fx += b.m * ((dx / D * v - b.vx) * 9 + Math.sin(d.n * .37 + b.id) * 700); b.fy += b.m * ((dy / D * v - b.vy) * 9 + Math.cos(d.n * .29 + b.id) * 700); b.w = 0; b.a = lerp(b.a, 0, .3); b.c = Math.cos(b.a); b.s = Math.sin(b.a); const l = b.vx > 12 ? 1 : b.vx < -12 ? -1 : d.l; if (l !== d.l && d.n % 8 === 0) { d.l = l; viraCorpo(b); }
    if (o && !d.rec && D < 26) { const q = corpoNoPonto(b.x, b.y, 7, c => c.boneco && !c.solto); if (q) { d.rec = 70 + ri(60); b.vx = -b.vx; b.vy = -90; const bo = q.b.boneco; bo.perde(.7, 'ferroada'); bo.sente(.1, 'dor', 30); bo.roxo(q.b, q.x, q.y, 1.6, .8); bo.susto = 90; som('agulha', b.x, .3); if (rnd() < .2) bo.derruba(.4); } } if (d.n % 40 === b.id % 40) som('zum', b.x, .22, 1 + rs(.2));
  }, pinta(b) { const s = b.d.n & 2 ? -4 : -1; if (b.d.dorme > 0) return; for (const u of [-1, 1.5]) { disco(b.x + u, b.y - 4 + s * .5, 1.6, 0xfffff4e8, 190); } },
};
ITEM._abelha = ABELHA;
function pintaAbelhas() { for (const b of corpos) if (b.item === ABELHA && !b.pedaco && b.d.n) ABELHA.pinta(b); }
BIC('colmeia', {
  nome: 'Colmeia de pano', dica: 'Mexeu com ela, elas ficam bravas. Fumaça acalma.', w: 28, h: 30, chave: null, dura: 1e9, empe: 0, corpo: { z: 5 }, des(q) { for (const [y, r] of [[4, 6], [9, 10], [14.5, 12.6], [20, 12.6], [25.5, 9.6]]) q.elip(14, y, r, 3.9, 'mostarda', X_PALHA, { tom: y > 18 ? -.6 : 0 }); q.elip(14, 18, 4, 4.4, 'preto', X_PALHA, { chapado: true, tom: -1 }); for (const [x, y] of [[4, 13], [23, 15], [7, 25], [20, 8], [11, 4]]) q.linha(x, y, x + 2, y, '#98611c', X_PALHA); },
  nasce(b, d) { d.b = 0; }, passo(b, d) { if (d.b < 7 && d.n % 16 === 0 && corpos.length < 175) { const p = lugarSp(b, 14, 18), a = poeItem(ABELHA, p[0] + rs(3), p[1], { peso: 0, z: 14, niveis: 0 }); a.d.casa = b; a.d.x0 = b.x; a.d.y0 = b.y; a.d.brava = d.brava > 0 ? 500 : 0; a.vy = -80; d.b++; } if (d.brava > 0) d.brava--; if (d.rep > 0) d.rep--; else { d.rep = 900; d.b = corpos.reduce((s, c) => s + (c.item === ABELHA && c.d.casa === b ? 1 : 0), 0); } if (b.nq && rnd() < .3) goteja(b.x + rs(8), b.y + 8, rs(20), 20, MEL); },
  bravas(b) { b.d.brava = 500; for (const c of corpos) if (c.item === ABELHA && c.d.casa === b) c.d.brava = 500; }, aoBater(b, quem, J, v) { if (v > 70) this.bravas(b); }, aoTiro(b) { this.bravas(b); for (let k = 0; k < 14; k++) goteja(b.x, b.y, rs(70), -rnd() * 60, MEL); }, aoExplodir(b) { this.bravas(b); },
});

/* ---------- caixa-surpresa ---------- */
const LUVA = { w: 20, h: 16, des(q) { q.ret(0, 4, 6, 8, 'creme', X_BORRACHA); q.elip(12, 7.6, 7.6, 7.2, 'tomate', X_BORRACHA); q.barra(7, 11, 13, 13, 2.2, 1.9, 'tomate', X_BORRACHA); q.elip(11, 5, 2.2, 1.6, 'rosa', X_BORRACHA, { chapado: true, tom: 1 }); } };
BIC('surpresa', {
  nome: 'Caixa-surpresa', dica: 'Toca uma musiquinha… e POU!', w: 28, h: 27, chave: [28, 15, 1.57], dura: 60, corpo: { z: 5 }, des(q) { q.ret(0, 5, 28, 22, 'roxo', X_MADEIRA, { vert: [3.4, 1.2] }); for (let x = 0; x < 28; x += 8) q.ret(x, 5, 4, 22, 'mostarda', X_MADEIRA, { vert: [3.4, 1.4] }); q.ret(0, 1, 28, 5, 'tomate', X_MADEIRA, { vert: [3.8, 1.6] }); q.elip(14, 16.5, 7, 7, 'creme', X_MADEIRA, { chapado: true, tom: 1 }); q.bits(10, 13, ['.a....a.', 'aa....aa'.slice(0, 8), '........', 'a......a', '.aaaaaa.'], { a: '#8e3fae' }); },
  passo(b, d) {
    d.t = (d.t || 0) + 1; const N0 = 170; if (d.t < N0) { if (d.t % 17 === 1) { const m = [1, 1.12, 1.26, 1, 1.33, 1.26, 1.12, .94, 1, 1.26]; som('corda', b.x, .6, m[(d.t / 17 | 0) % 10] * .98); b.w += rs(.5); } if (d.t > N0 - 26) b.vx += rs(12); return; }
    if (d.t === N0) { const o = presa(b, 170), p = lugarSp(b, 14, 1), C = o && o.corpo(); let a = C ? Math.atan2(C.y - 12 - p[1], C.x - p[0]) : -PI / 2 + rs(.3); if (a > .1 && a < PI / 2) a = .1; else if (a >= PI / 2) a = -PI - .1; const ux = Math.cos(a), uy = Math.sin(a), ja = new Set([b]), jb = new Set(); d.x = 0; som('mola', b.x, 1); som('risada', b.x, .7); empurra(b, p[0], p[1], -ux * b.m * 60, -uy * b.m * 40); const sp = fazSprite(LUVA), dv = ux < 0 ? LUVA._v || (LUVA._v = viraV(sp)) : sp;
      efeito(1.3, { passo() { const q = this.t; this.L = 70 * (q < .1 ? q / .1 : q < .9 ? 1 + Math.sin((q - .1) * 34) * .16 * Math.exp(-(q - .1) * 5) : Math.max(0, 1 - (q - .9) / .4)); if (b.morto) { this.t = this.dur; return; } const e = lugarSp(b, 14, 1), X = e[0] + ux * this.L, Y = e[1] + uy * this.L; if (q < .2) for (const c of corposPerto(X, Y, 7, soltos)) { if (ja.has(c)) continue; ja.add(c); empurra(c, X, Y, ux * Math.min(c.m * 560, 190000), uy * Math.min(c.m * 560, 190000) - Math.min(c.m, 300) * 90); const bo = c.boneco; if (bo && !c.solto && !jb.has(bo)) { jb.add(bo); bo.perde(7, 'pancada'); bo.sente(.35, 'surpreso', 60); bo.derruba(1.6); bo.tonto = Math.max(bo.tonto, 150); bo.roxo(c, X, Y, 3, 1); } som('soco', X, .9); som('toim', X, .5); tremer(2.6); for (let k = 0; k < 8; k++) solta(P_ESTRELA, X, Y, rs(240), rs(240), LAMAR, 14); } }, desenha() { if (b.morto) return; const e = lugarSp(b, 14, 1), L = Math.max(0, this.L || 0); let ax = e[0], ay = e[1]; for (let k = 1; k <= 14; k++) { const s = k / 14 * L, z = (k & 1 ? 1 : -1) * 3.6 * (k < 14 ? 1 : 0), X = e[0] + ux * s - uy * z, Y = e[1] + uy * s + ux * z; risco(ax, ay, X, Y, hex('#39434f'), 256, 1); risco(ax, ay, X, Y, hex('#bfccd5')); ax = X; ay = Y; } desenhaSprite(dv, ax, ay, a, 3, ux < 0 ? 16 - 8 : 8); } }); }
    if (d.t > N0 + 90) d.t = 0;
  },
});

/* ---------- torre de alfinetes ---------- */
const CANOT = { w: 20, h: 9, des(q) { q.ret(5, 2, 15, 5, 'aco', X_METAL, { vert: [4, 1] }); q.elip(6, 4.5, 4.4, 4.2, 'latao', X_METAL); q.ret(18, 1, 2, 7, 'latao', X_METAL); } };
BIC('torre', {
  nome: 'Torre de alfinetes', dica: 'Mira sozinha e atira alfinetes sem parar.', w: 26, h: 30, chave: [3, 12, -1.3], dura: 40, corpo: { z: 5 }, des(q) { q.ret(1, 26, 24, 4, 'madeira', X_MADEIRA); q.ret(1, 13, 24, 4, 'madeira', X_MADEIRA); q.ret(4, 17, 18, 9, 'verdagua', X_LINHA, { horiz: [3.6, .8] }); for (let y = 18; y < 26; y += 2) q.linha(4, y, 21, y, '#1f6d68', X_LINHA); q.poli([5, 13, 7, 3, 13, 0, 19, 3, 21, 13], 'aco', X_METAL, { horiz: [3.8, 1] }); for (const [x, y] of [[9, 4], [13, 3], [17, 4], [8, 7], [18, 7]]) q.ponto(x, y, '#687280', X_METAL); q.elip(13, 9, 2.6, 2.6, 'tomate', X_PLAST, { brilha: true }); },
  passo(b, d) { const o = presa(b, 420), p = lugarSp(b, 13, 9); d.a = d.a === undefined ? 0 : d.a; if (d.co > 0) d.co *= .8; if (!o) { d.a = Math.sin(d.n * .02) * .7 + (Math.sin(d.n * .007) > 0 ? 0 : PI); return; } const K = d.n % 160 < 100 ? o.corpo() : o.p.cabeca && !o.p.cabeca.morto ? o.p.cabeca : o.corpo(), g = Math.atan2(K.y - p[1], K.x - p[0]); let q = g - d.a; q = Math.atan2(Math.sin(q), Math.cos(q)); d.a += lim(q, -.07, .07); if (Math.abs(q) < .09 && d.n % 24 === 0) { const ux = Math.cos(d.a), uy = Math.sin(d.a), X = p[0] + ux * 16, Y = p[1] + uy * 16; d.co = 4; som('agulha', b.x, .7); clarao(X, Y, '#fdeba6', .5); aviseiArma(b.x, b.y); tiroReto(X, Y, ux, uy, { dano: 34, r: .8, forca: 2400, vida: 1.8, max: 460, aoAcertar(c, x, y) { cravaAgulha(c, x + ux * 2, y + uy * 2, d.a); }, aoParede(x, y) { cravaAgulha(null, x + ux * 2, y + uy * 2, d.a); } }); } },
  pinta(b, d) { const p = lugarSp(b, 13, 9), a = d.a || 0, v = Math.cos(a) < 0; desenhaSprite(v ? CANOT._v || (CANOT._v = viraV(fazSprite(CANOT))) : fazSprite(CANOT), p[0] - Math.cos(a) * (d.co || 0), p[1] - Math.sin(a) * (d.co || 0), a, 6, 4.5); },
});

/* ---------- pinguim de gelo ---------- */
BIC('pinguim', {
  nome: 'Pinguim de gelo', dica: 'Anda por cima da água congelando tudo e sopra frio.', w: 24, h: 29, chave: [3, 12, -1.2], dura: 60, corpo: { z: 6, atrito: .25, temp: -30 }, des(q) { q.elip(8, 27, 4, 2, 'laranja', X_PLAST); q.elip(16, 27, 4, 2, 'laranja', X_PLAST); q.elip(12, 17, 9.4, 10.6, 'preto', X_PLAST, { tom: .4 }); q.elip(14, 19, 6.4, 8, 'branco', X_PLAST, { chapado: true, tom: 1 }); q.elip(12, 7, 7, 6.6, 'preto', X_PLAST, { tom: .4 }); q.elip(15, 8, 4, 3.8, 'branco', X_PLAST, { chapado: true, tom: 1 }); q.poli([18, 7, 24, 9, 18, 11], 'laranja', X_PLAST); q.ponto(16, 7, '#1b1016', X_PLAST); q.ponto(16, 6, '#1b1016', X_PLAST); q.poli([4, 13, 1, 22, 6, 20], 'preto', X_PLAST, { tom: 1 }); q.ret(6, 12, 13, 2.4, 'tomate', X_PANO); q.poli([7, 14, 10, 14, 9, 20, 5, 19], 'tomate', X_PANO); },
  passo(b, d) {
    b.temp = Math.min(b.temp, -20); b.gelo = 0; const o = presa(b), p0 = lugarSp(b, 12, 29); for (let k = 0; k < 9; k++) { const X = (p0[0] + rs(11)) | 0, Y = (p0[1] + rnd() * 5 - 1) | 0; if (!dentro(X, Y)) continue; const i = Y * W + X; if (TIPO[mat[i]] === T_LIQ) esquenta(i, -90); else if (TIPO[mat[i]] === T_FOGO) { vira1(i, VAPOR); tem[i] = 30; } }
    if (b.subm > .15) b.fy -= b.m * GRAV * clima.g * 1.5; if (d.pr) d.pr.alvo = Math.sin(d.n * .22) * .16; if (d.so > 0) { d.so--; const p = ptB(b, 23, 9); if (d.so % 9 === 0) som('sopro', b.x, .6, 1.2); for (let r = 0; r < 4; r++) { const g = (d.l > 0 ? 0 : PI) + rs(.34) + (d.ga || 0), ux = Math.cos(g), uy = Math.sin(g); for (let D = 2; D < 62; D += 3) { const X = (p[0] + ux * D) | 0, Y = (p[1] + uy * D) | 0; if (!dentro(X, Y)) break; const i = Y * W + X, c = corpoEm[i], m = mat[i]; if (c > 0 && corpos[c - 1] !== b) { const e = corpos[c - 1]; if (e) { e.temp -= 1.6; e.gelo = Math.min(1, e.gelo + .006); apagaCorpo(e); } break; } if (TIPO[m] === T_FOGO) { vira1(i, VAPOR); tem[i] = 30; } else if (TIPO[m] === T_LIQ) { esquenta(i, -40); break; } else if (TIPO[m] === T_SOLIDO) break; } solta(P_BRILHO, p[0], p[1], ux * rr(120, 260), uy * rr(120, 260), rnd() < .5 ? LBRANCO : LCIANO, 20); } return; }
    if (!o) { passeia(b, d, 34); return; } const C = o.corpo(), dx = C.x - b.x; if (Math.abs(dx) > 6) olha(b, d, dx > 0 ? 1 : -1); if (Math.abs(dx) > 40) anda(b, d, d.l * 40); else { anda(b, d, 0); if (d.n % 150 < 2) { d.so = 70; d.ga = lim(Math.atan2(C.y - b.y + 4, Math.abs(dx)), -.7, .5) * d.l; o.susto = 60; } } if (d.n % 14 === 0 && b.noChao) som('neve', b.x, .25);
  },
});

/* ---------- dinossauro que cospe fogo ---------- */
BIC('dino', {
  nome: 'Dino de corda', dica: 'Anda devagar, ruge e cospe fogo.', w: 44, h: 38, chave: [13, 15, -.5], dura: 60, corpo: { z: 6 }, des(q) { q.poli([0, 30, 10, 20, 17, 24, 14, 31, 4, 32], 'verde', X_PLAST); q.elip(18, 22, 10, 10.6, 'verde', X_PLAST); q.poli([18, 13, 27, 4, 33, 8, 27, 22], 'verde', X_PLAST, { horiz: [3.4, 1.4] }); q.elip(32, 7.6, 9, 6.2, 'verde', X_PLAST); q.poli([28, 9, 43, 7, 43, 11, 30, 14], 'verde', X_PLAST, { tom: .4 }); q.linha(31, 11, 43, 9.6, '#1f4a20', X_PLAST); for (const x of [34, 37, 40]) q.ponto(x, 10.4, '#ffffff', X_PLAST); q.elip(32, 5, 2, 2, 'branco', X_PLAST); q.ponto(32.6, 5, '#1b1016', X_PLAST); q.poli([17, 16, 26, 14, 25, 30, 17, 32], 'creme', X_PLAST, { chapado: true }); for (let y = 18; y < 31; y += 3) q.linha(18, y, 24, y, '#c2a06a', X_PLAST); for (const [x, y] of [[23, 3], [18, 8], [13, 12], [8, 18], [4, 25]]) q.poli([x - 2, y + 4, x - 1, y - 3, x + 4, y + 2], 'laranja', X_PLAST); q.ret(11, 30, 6, 8, 'verde', X_PLAST, { tom: -1 }); q.ret(20, 30, 6, 8, 'verde', X_PLAST); q.barra(25, 19, 30, 21, 1.4, 1.1, 'verde', X_PLAST); },
  passo(b, d) {
    const o = presa(b); if (d.pr) d.pr.alvo = Math.sin(d.n * .13) * .07; if (d.so > 0) { d.so--; anda(b, d, 0); const p = ptB(b, 44, 9); if (d.so < 60) { const a = (d.l > 0 ? 0 : PI) + (d.ga || 0), g = a + rs(.2); for (let k = 0; k < 2; k++) { const v = rr(150, 270), h = a + rs(.18); goteja(p[0], p[1], Math.cos(h) * v, Math.sin(h) * v - 20, GASOLINA, 700); } for (let D = 1; D < 24; D += 2) { const i = ((p[1] + Math.sin(g) * D) | 0) * W + ((p[0] + Math.cos(g) * D) | 0); if (i > W && i < N - W && mat[i] === VAZIO && corpoEm[i] <= 0) { mat[i] = FOGO; vid[i] = 8 + ri(14); tem[i] = 900; acorda(i); chQuente[CHI[i]] = 3; } } luzeiro(p[0], p[1], LLAR, 1, .05); if (d.so % 8 === 0) som('chamas', b.x, .5); } return; }
    if (!o) { passeia(b, d, 22); return; } const C = o.corpo(), dx = C.x - b.x; if (Math.abs(dx) > 8) olha(b, d, dx > 0 ? 1 : -1); anda(b, d, Math.abs(dx) > 62 ? d.l * 30 : 0); if (d.n % 24 === 0 && b.noChao && Math.abs(dx) > 62) { som('passo', b.x, .8, .8); tremer(.8); } if (Math.abs(dx) < 96 && d.n % 190 < 2) { d.so = 84; d.ga = lim(Math.atan2(C.y - b.y + 8, Math.abs(dx)), -.6, .5) * d.l; som('dragao', b.x, .6, 1.2); o.susto = 120; aviseiArma(b.x, b.y); }
  },
});

/* ---------- enfermeira de corda ---------- */
const inteiro = o => !o.morto && PARTES.every(P => o.tem(P[0]) && !o.p[P[0]].osso);
BIC('enfermeira', {
  nome: 'Enfermeira de corda', dica: 'Procura quem está machucado e costura, até quem já morreu.', w: 22, h: 33, chave: [3, 18, -1.3], dura: 80, corpo: { z: 6 }, des(q) { q.poli([5, 17, 16, 17, 20, 30, 1, 30], 'branco', X_PLAST, { horiz: [4, 1.6] }); q.ret(4, 29, 5, 4, 'tomate', X_PLAST); q.ret(12, 29, 5, 4, 'tomate', X_PLAST); q.elip(10.5, 10, 7.6, 7.2, 'pano', X_PANO); q.poli([3, 9, 4, 3, 17, 3, 18, 9, 14, 6, 8, 7], 'nogueira', X_LINHA); q.poli([4, 4, 6, 0, 16, 0, 18, 4], 'branco', X_PLAST, { tom: .6 }); q.bits(9, 1, ['.a.', 'aaa', '.a.'], { a: '#d14d3a' }); q.ponto(11, 10, '#1b1016', X_BOTAO); q.ponto(11, 9, '#1b1016', X_BOTAO); q.ponto(16, 10, '#1b1016', X_BOTAO); q.ponto(16, 9, '#1b1016', X_BOTAO); q.ponto(9, 12, '#f29ab8', X_PANO); q.linha(12, 13, 15, 13, '#8c4456', X_PANO); q.bits(8, 20, ['.aa.', 'aaaa', 'aaaa', '.aa.'].map(l => l), { a: '#ea745c' }); q.barra(15, 19, 20, 22, 1.6, 1.4, 'pano', X_PANO); },
  passo(b, d) {
    const o = presa(b, 900, k => k.vida < 97 || k.morto || k.feridas.length > 0 || !inteiro(k)); if (d.pr) d.pr.alvo = Math.sin(d.n * .2) * .05; if (!o) { const a = presa(b, 60); if (a && d.n % 240 === 0 && a.acordado) { coracao(b.x, b.y - 18); a.gesto = 'viva'; a.tGesto = 40; } passeia(b, d, a ? 0 : 26); d.c = 0; return; }
    const C = o.corpo(), dx = C.x - b.x; if (Math.abs(dx) > 5) olha(b, d, dx > 0 ? 1 : -1); if (Math.abs(dx) > 20 || Math.abs(C.y - b.y) > 60) { anda(b, d, d.l * 74, 190); if (d.n % 12 === 0 && b.noChao) som('passo', b.x, .25, 1.2); return; }
    anda(b, d, 0); d.c = (d.c || 0) + 1; if (d.c % 7 === 0) { som('agulha', b.x, .2, 1.3); if (!o.morto) { o.vida = Math.min(100, o.vida + 1.5); o.dor = Math.max(0, o.dor - .06); o.rech = Math.min(1, o.rech + .02); if (d.c % 21 === 0) o.feridas.pop(); o.cara = 'alivio'; o.tCara = 20; } } if (d.c % 30 === 0) { coracao(C.x + rs(8), C.y - 14); brilhos(C.x, C.y, 5); } if (d.c > (o.morto ? 130 : 210) && !inteiro(o)) { d.c = 0; o.costura(); som('cura', b.x, .9); }
  },
  pinta(b, d) { const p = ptB(b, 20, 22), k = d.c ? Math.sin(d.n * .7) * 3 : 0, l = d.l; risco(p[0], p[1], p[0] + l * (7 + k), p[1] - 5, hex('#bfccd5')); pontoTela(p[0] + l * (7 + k), p[1] - 5, 0xffffffff); },
});

/* ---------- aspirador faminto ---------- */
BIC('aspirador', {
  nome: 'Aspirador faminto', dica: 'Limpa o chão: engole líquidos, pós e pedacinhos.', w: 38, h: 22, chave: [10, 4], dura: 70, corpo: { z: 6, atrito: .3 }, des(q) { q.elip(15, 12, 13.4, 9.4, 'tomate', X_PLAST); q.ret(2, 12, 26, 3, 'creme', X_PLAST, { vert: [3.6, 1.4] }); q.poli([24, 10, 30, 13, 38, 16, 38, 21, 25, 20], 'preto', X_PLAST, { tom: 1 }); q.ret(35, 15, 3, 7, 'ferro', X_PLAST); q.elip(20, 8, 2.6, 2.8, 'branco', X_PLAST); q.ponto(21, 8, '#1b1016', X_PLAST); q.ponto(21, 7, '#1b1016', X_PLAST); q.linha(18, 4.6, 23, 5.6, '#4a1a20', X_PLAST); for (const x of [7, 21]) q.elip(x, 19.4, 2.8, 2.6, 'preto', X_BORRACHA); },
  nasce(b, d) { d.q = 0; }, passo(b, d) {
    if (d.es > 0) { d.es--; const p = ptB(b, 38, 18); if (d.es % 3 === 0) { for (let k = 0; k < 5; k++) goteja(p[0], p[1], d.l * rr(120, 260), -rr(20, 140), um([CONFETE, FELPA, CINZA])); } if (d.es === 24) { som('apito', b.x, .6, .7); b.vx = -d.l * 120; } return; } passeia(b, d, 44); if (d.n % 22 === 0) som('sopro', b.x, .3, .8); const p = ptB(b, 40, 18);
    for (let k = 0; k < 44; k++) { const u = rnd() * 17, X = (p[0] + d.l * u) | 0, Y = (p[1] + 3 - rnd() * (6 + u * .5)) | 0; if (!dentro(X, Y)) continue; const i = Y * W + X, m = mat[i], t = TIPO[m]; if (t !== T_LIQ && t !== T_PO && t !== T_GAS && t !== T_FOGO) continue; if (m === LAVA || m === BRASA || t === T_FOGO) { if (rnd() < .06) acendeCorpo(b, 1); } if (m === ACIDO && rnd() < .05) fura(b, p[0] - d.l * 3, p[1], 1.4, 0, 0, { dano: 30 }); solta(P_DETRITO, X, Y, (p[0] - X) * 9, (p[1] - Y) * 9, COR[m * 16 + 8], 7); tira(i); d.q++; }
    for (const c of corposPerto(p[0], p[1], 16, c => c !== b && c.area < 80 && soltos(c) && (c.pedaco || c.solto || c.bala || c.item === ABELHA))) { c.fx += (p[0] - c.x) * c.m * 90; c.fy += (p[1] - c.y) * c.m * 90; if (dist2(c.x, c.y, p[0], p[1]) < 90) { c.morto = true; d.q += c.area; som('pop', b.x, .5, .8); } } if (d.q > 1500) { d.q = 0; d.es = 60; b.w += d.l * -2; }
  },
});
