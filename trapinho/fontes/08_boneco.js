/* ============================================================================
   08_boneco: o Trapinho e os primos dele. Um ragdoll "vivo": tem musculos que
   seguram as juntas, procura equilibrio, da passos, olha para voce, protege o
   rosto, foge do fogo, treme de frio, nada, desmaia e levanta sozinho.
   Medidas em pixels; o boneco em pe tem 65 de altura.
   ========================================================================== */
const bonecos = [];
const PARTES = [ // nome, largura, altura, centro (x, y a partir do chao), ordem de desenho
  ['coxaE', 7, 13, -3.6, -19.5, 1], ['canelaE', 9, 15, -4, -7.5, 2], ['coxaD', 7, 13, 3.6, -19.5, 1], ['canelaD', 9, 15, 4, -7.5, 2],
  ['quadril', 14, 10, 0, -28, 3], ['peito', 15, 15, 0, -38.5, 4], ['bracoE', 6, 13, -9, -38.5, 6], ['maoE', 7, 14, -9.6, -27, 7], ['bracoD', 6, 13, 9, -38.5, 6], ['maoD', 7, 14, 9.6, -27, 7], ['cabeca', 22, 24, 0, -56.5, 8]];
const JUNTAS = [ // nome, pai, filho, x, y, limites, forca do musculo, quanto aguenta antes de arrancar
  ['pescoco', 'peito', 'cabeca', 0, -46, -.7, .7, 1.1, 3.6], ['cintura', 'quadril', 'peito', 0, -32, -.75, .75, 2.4, 3.4],
  ['ombroE', 'peito', 'bracoE', -7.6, -43, -3.3, 3.3, .75, 1.9], ['cotoveloE', 'bracoE', 'maoE', -9.4, -33, -2.6, 2.6, .5, 1.7], ['ombroD', 'peito', 'bracoD', 7.6, -43, -3.3, 3.3, .75, 1.9], ['cotoveloD', 'bracoD', 'maoD', 9.4, -33, -2.6, 2.6, .5, 1.7],
  ['virilhaE', 'quadril', 'coxaE', -3.6, -24.5, -2.1, 2.1, 2.2, 2.4], ['joelhoE', 'coxaE', 'canelaE', -3.8, -13.5, -2.5, 2.5, 1.8, 2.1], ['virilhaD', 'quadril', 'coxaD', 3.6, -24.5, -2.1, 2.1, 2.2, 2.4], ['joelhoD', 'coxaD', 'canelaD', 3.8, -13.5, -2.5, 2.5, 1.8, 2.1]];
const PERNA1 = 11, PERNA2 = 12.6, BRACO1 = 10, BRACO2 = 11;

/* ---------- os bonecos: cada um de um material, com fisica diferente ---------- */
const PELES = {};
function pele(id, f) { f.id = id; PELES[id] = f; }
const costura = (q, x0, y0, x1, y1, cor = '#a3764c') => q.linha(x0, y0, x1, y1, cor, 0, { tracejado: 3 });
function formaParte(q, n, T, m, op = {}) { // silhueta comum a todos
  const e = n.endsWith('E'), t = p => (T[n] || T[n.slice(0, -1)] || T.todo), r = t();
  if (n.startsWith('coxa')) q.poli([.6, 1, 2, 0, 5, 0, 6.4, 1, 6.6, 12, 5.6, 13, 1.4, 13, .4, 12], r, m, { horiz: [3, 1] });
  else if (n.startsWith('canela')) { q.poli([2, 0, 7, 0, 7.6, 1, 7.4, 11, 1.6, 11, 1.4, 1], r, m, { horiz: [3, 1] }); q.poli(e ? [0, 12, 1.4, 10, 7.6, 10, 8, 12, 8, 15, 0, 15] : [1, 12, 1.4, 10, 7.6, 10, 9, 12, 9, 15, 1, 15], T.pe, m, { vert: [3, 1] }); }
  else if (n === 'quadril') q.poli([1, 0, 13, 0, 14, 3, 14, 8, 12.6, 10, 1.4, 10, 0, 8, 0, 3], r, m, { horiz: [3, 1] });
  else if (n === 'peito') q.poli([2.4, 0, 12.6, 0, 15, 2.4, 14.6, 6, 14, 15, 1, 15, .4, 6, 0, 2.4], r, m, { horiz: [3.2, 1.1] });
  else if (n.startsWith('braco')) q.poli([1.2, 0, 4.8, 0, 6, 1.4, 5.8, 12, 4.6, 13, 1.4, 13, .2, 12, 0, 1.4], r, m, { horiz: [3, 1] });
  else if (n.startsWith('mao')) { q.poli([1.2, 0, 5.8, 0, 6.2, 1, 6, 9, 1, 9, .8, 1], r, m, { horiz: [3, 1] }); q.poli([1, 8, 6, 8, 7, 9.4, 7, 12.4, 5.4, 14, 1.6, 14, 0, 12.4, 0, 9.4], T.luva, m, { esf: true }); }
  else if (n === 'cabeca' && !op.semCabeca) q.elip(11, 14.4, 10.4, 9.4, r, m);
}
pele('trapinho', {
  nome: 'Trapinho', frase: 'Boneco de pano. Encharca na água e pega fogo fácil.', px: X_PANO, dentro: X_RECHEIO, osso: X_OSSO, sangue: true, som: 'apito',
  des(q, n) {
    formaParte(q, n, { todo: 'pano', pe: n === 'canelaE' ? 'tomate' : 'mostarda', luva: 'pano', quadril: 'verdagua', coxa: 'verdagua', maoE: 'mostarda', bracoD: 'pano', canelaD: 'pano' }, X_PANO);
    if (n === 'peito') { q.bits(2, 3, ['.a.a.', 'abaca', 'abbba', '.aba.', '..a..'], { a: '#9f302d', b: '#ea745c', c: '#f9ab90' }); costura(q, 7.5, 1, 7.5, 14); q.ponto(11, 5, '#46301f'); q.ponto(11, 9, '#46301f'); }
    if (n === 'cabeca') { for (const [x, y, u, v] of [[7, 7, 2.4, 3.6], [8, 6, 4.8, 1.4], [10, 6, 8, .4], [12, 6, 12, .3], [14, 6, 16, 1.2], [15, 7, 19, 3.4]]) q.barra(x, y, u, v, 1.9, 1, 'tomate', X_LINHA); q.barra(6, 7.4, 16, 7.4, 1.5, 1.5, 'tomate', X_LINHA); costura(q, 19, 11, 19, 19); q.bits(2, 17, ['.aa', 'aaa'], { a: '#f2a98e' }); q.bits(16, 17, ['aa.', 'aaa'], { a: '#e39a80' }); }
    if (n === 'bracoD') for (let y = 2; y < 12; y += 3) q.ret(0, y, 6, 1.2, 'tomate', 0, { sobre: true });
    if (n === 'canelaE') { q.ret(3, 3, 4, 4, 'jeans', 0, { sobre: true }); costura(q, 2, 3, 2, 7, '#5b4632'); costura(q, 3, 2, 7, 2, '#5b4632'); }
    if (n === 'quadril') { costura(q, 1, 8, 13, 8, '#9cdcc8'); q.ret(9, 3, 3, 3, 'mostarda', 0, { sobre: true }); }
    if (n === 'maoE') for (let y = 1; y < 8; y += 2) for (let x = 1 + (y >> 1 & 1); x < 6; x += 2) q.ponto(x, y, '#fbe29a'); if (n === 'bracoE') costura(q, 1, 11, 5, 11); if (n === 'canelaD') costura(q, 2, 2, 7, 2);
  },
});
pele('toco', {
  nome: 'Toco', frase: 'Marionete de madeira. Boia, racha e vira carvão.', px: X_MADEIRA, dentro: X_MADEIRA, osso: X_MADEIRA, sangue: false, som: 'toc', corDentro: ['#e2b57c', '#d6a467'], resiste: 1.35,
  des(q, n) { formaParte(q, n, { todo: 'madeira', pe: 'nogueira', luva: 'madeira', quadril: 'tomate', coxa: 'madeira' }, X_MADEIRA); q.muda((s, i, x, y) => { if (s.pm[i] && ruido(x >> (n === 'cabeca' ? 2 : 0), y >> 2, 3) < .16) s.pc[i] = mix(s.pc[i], hex('#5a321c'), 90); }); if (n === 'cabeca') { q.barra(11, 6, 12, 2, .9, .8, 'verde', X_LINHA); q.elip(15.4, 2.2, 3.4, 1.8, 'verde', X_LINHA); q.elip(8, 3, 2.8, 1.5, 'verde', X_LINHA); } if (n === 'peito') { q.bits(5, 5, ['aaaaa', 'abbba', 'aaaaa'], { a: '#5a321c', b: '#dda036' }); } if (n === 'joelho') q.ponto(3, 0, '#4a2818'); },
});
pele('lata', {
  nome: 'Lata', frase: 'Robô de lata. Pesado, dá curto e enferruja na água.', px: X_METAL, dentro: X_METAL, osso: X_METAL, sangue: 'oleo', som: 'tim', corDentro: ['#474f5c', '#cf9a30', '#d14d3a', '#466ea8'], resiste: 2.4,
  des(q, n) {
    formaParte(q, n, { todo: 'aco', pe: 'ferro', luva: 'laranja', quadril: 'ferro', coxa: 'ferro', braco: 'ferro' }, X_METAL, { semCabeca: true });
    if (n === 'cabeca') { q.ret(1.6, 7, 19, 16.4, 'aco', X_METAL, { vert: [3.6, 1.2] }); q.ret(3, 9.4, 16, 11.4, 'preto', X_METAL, { chapado: true, tom: -1 }); q.barra(11, 7, 11, 3, .7, .6, 'ferro', X_METAL); q.elip(11, 2.2, 2.1, 2.1, 'tomate', X_METAL); q.ret(0, 12, 1.8, 6, 'laranja', X_METAL); q.ret(20.4, 12, 1.6, 6, 'laranja', X_METAL); }
    if (n === 'peito') { q.ret(3, 4, 9, 7, 'ferro', 0, { sobre: true }); q.ponto(4, 5, '#ea745c'); q.ponto(6, 5, '#f0c35c'); q.ponto(8, 5, '#7cc25f'); q.linha(4, 8, 10, 8, '#8fa0ad'); q.linha(4, 9, 8, 9, '#8fa0ad'); } for (const y of [1]) if (n !== 'cabeca') q.ponto(1, y, '#39434f');
  },
});
pele('gomo', {
  nome: 'Gomo', frase: 'Boneco de gelatina. Quica e derrete no calor.', px: X_GELATINA, dentro: X_GELATINA, osso: X_GELATINA, sangue: false, som: 'gosma', corDentro: ['#f39dbd', '#fccfe0'], resiste: 1.9, mole: true,
  des(q, n) { formaParte(q, n, { todo: 'rosa', pe: 'rosa', luva: 'rosa' }, X_GELATINA); q.muda((s, i, x, y) => { if (ruido(x, y, 5) < .05) s.pc[i] = hex('#fccfe0'); }); if (n === 'cabeca') { q.elip(5, 5.4, 3.7, 3.7, 'rosa', X_GELATINA); q.elip(17, 5.4, 3.7, 3.7, 'rosa', X_GELATINA); q.elip(5, 5.6, 1.6, 1.6, 'rosa', X_GELATINA, { tom: 1, chapado: true }); q.elip(17, 5.6, 1.6, 1.6, 'rosa', X_GELATINA, { tom: 1, chapado: true }); q.ret(6, 7.6, 4, 1.2, 'rosa', 0, { sobre: true, tom: 2 }); } if (n === 'peito') q.ret(3, 2, 2, 5, 'rosa', 0, { sobre: true, tom: 2 }); },
});
pele('palha', {
  nome: 'Espeto', frase: 'Espantalho de palha. Levinho, mas é só ver fogo que já era.', px: X_PALHA, dentro: X_PALHA, osso: X_MADEIRA, sangue: false, som: 'palha', corDentro: ['#ebcb74', '#d3ab4a', '#f9e7ae'], resiste: .85,
  des(q, n) {
    formaParte(q, n, { todo: 'palha', pe: 'nogueira', luva: 'palha', peito: 'tomate', braco: 'tomate', quadril: 'jeans', coxa: 'jeans', cabeca: 'papelao' }, X_PALHA); q.muda((s, i, x, y) => { const r = ruido(x, y >> 1, 4); if (n.startsWith('mao') || n.startsWith('canela')) { if (r < .3) s.pc[i] = hex('#a9822e'); else if (r > .8) s.pc[i] = hex('#f9e7ae'); } });
    if (n === 'peito' || n.startsWith('braco')) q.muda((s, i, x, y) => { if (x % 4 === 0 || y % 4 === 0) s.pc[i] = mix(s.pc[i], hex('#3a1414'), 90); }); if (n === 'cabeca') { q.poli([0, 9, 22, 9, 20.6, 7, 1.4, 7], 'palha', X_PALHA); q.poli([4.6, 7.6, 17.4, 7.6, 15, 1.4, 10, 0, 6.6, 2], 'palha', X_PALHA, { horiz: [3.6, 1] }); q.ret(5, 5.6, 12, 1.6, 'tomate', 0, { sobre: true }); q.barra(17, 7, 20, 3, .8, .5, 'azul', X_PALHA); }
  },
});
pele('floco', {
  nome: 'Floco', frase: 'Boneco de neve. Adora frio e derrete no calor.', px: X_NEVE, dentro: X_NEVE, osso: X_MADEIRA, sangue: false, som: 'neve', corDentro: ['#dcecf5', '#ffffff'], resiste: .9, tempBase: -6, isola: .12,
  des(q, n) { formaParte(q, n, { todo: 'gelo', pe: 'gelo', luva: 'tomate', braco: 'gelo' }, X_NEVE); q.muda((s, i, x, y) => { if (ruido(x, y, 6) < .1) s.pc[i] = 0xffffffff; }); if (n === 'cabeca') { q.ret(3.4, 6, 15, 1.8, 'preto', X_PANO); q.ret(6, 0, 10, 6.4, 'preto', X_PANO, { horiz: [3, 1] }); q.ret(6, 4, 10, 1.6, 'tomate', 0, { sobre: true }); } if (n === 'peito') { q.ret(0, 0, 15, 2.4, 'tomate', 0, { sobre: true }); q.ret(9, 2, 3, 6, 'tomate', 0, { sobre: true }); q.ponto(6, 6, '#2f2833'); q.ponto(6, 9, '#2f2833'); q.ponto(6, 12, '#2f2833'); } },
});
pele('louca', {
  nome: 'Louça', frase: 'Boneca de porcelana. Linda, dura e quebra em mil pedaços.', px: X_LOUCA, dentro: X_LOUCA, osso: X_LOUCA, sangue: false, som: 'vidro', corDentro: ['#bab6c0', '#8e8a98'], resiste: .8,
  des(q, n) { formaParte(q, n, { todo: 'branco', pe: 'azul', luva: 'branco', quadril: 'azul', peito: 'azul', coxa: 'branco' }, X_LOUCA); if (n === 'peito' || n === 'quadril') q.bits(3, 3, ['.a...a..', 'aba.aba.', '.a...a..', '...a....', '..aba...', '...a....'], { a: '#dcf4fd', b: '#f0c35c' }); if (n === 'cabeca') { q.elip(11, 7.4, 10, 6.6, 'nogueira', X_LINHA); q.elip(3, 12, 2.8, 6, 'nogueira', X_LINHA); q.elip(19, 12, 2.8, 6, 'nogueira', X_LINHA); q.elip(11, 15.6, 8.4, 8, 'branco', X_LOUCA); q.poli([3.6, 11, 5, 7.6, 17, 7.6, 18.4, 11, 14, 9.6, 11, 11, 8, 9.6], 'nogueira', X_LINHA); q.bits(4, 18, ['aa'], { a: '#fccfe0' }); q.bits(16, 18, ['aa'], { a: '#f39dbd' }); q.elip(16.6, 3.6, 2, 1.6, 'tomate', X_LINHA); q.elip(20, 3.4, 1.8, 1.7, 'tomate', X_LINHA); } },
});

/* ---------- rosto: olhos de botao e boca costurada ---------- */
const COR_OLHO = '#241a20', OLHO_A = ['.eee.', 'elleee'.slice(0, 5), 'eleee', 'eeeee', '.eee.'], OLHO_B = ['.ee.', 'elee', 'eeee', '.ee.'];
const ROSTOS = { // [olho esquerdo, olho direito, boca, sobrancelha]
  normal: ['b', 'b', ['a...a', '.aaa.'], 0], feliz: ['b', 'b', ['a.....a', '.aaaaa.', '..rrr..'], 1], medo: ['g', 'g', ['.aaa.', 'arrra', '.aaa.'], 3], dor: ['x>', 'x<', ['a.a.a.a', '.a.a.a.'], 2], tonto: ['t', 't', ['.aa..aa', 'a..aa..'], 0], ko: ['f', 'f', ['..aa..'], 0], morto: ['x', 'x', ['.aaaa.', 'a....a'], 0],
  bravo: ['b', 'b', ['.aaaaa.', 'a.....a'], 4], sono: ['f', 'f', ['.a.', 'ara', '.a.'], 0], surpreso: ['g', 'g', ['.aa.', 'arra', 'arra', '.aa.'], 3], frio: ['b', 'b', ['a.a.a.a', 'aaaaaaa', '.a.a.a.'], 3], quente: ['x>', 'x<', ['.aaaa.', 'arrrra', '.arra.', '..rr..'], 3], alivio: ['s', 's', ['a...a', '.aaa.'], 1], lingua: ['b', 's', ['aaaaaaa', '...rrr.', '....r..'], 1],
};
function desenhaRosto(b, bo) { // copia da cabeca com o rosto por cima; so em pano inteiro
  const { bw, bh, pm, pc } = b, v = b.pcVista && b.pcVista.length === pc.length ? b.pcVista : (b.pcVista = new Uint32Array(pc.length)); v.set(pc); const base = PELES[bo.pele].px, R = ROSTOS[bo.cara] || ROSTOS.normal, lata = bo.pele === 'lata';
  const cor = { e: lata ? '#8fe2ff' : COR_OLHO, l: lata ? '#ffffff' : '#cfc3b4', a: lata ? '#8fe2ff' : '#5a2a22', r: '#d14d3a' }, põe = (x, y, l) => { for (let j = 0; j < l.length; j++) for (let i = 0; i < l[j].length; i++) { const c = cor[l[j][i]]; if (!c) continue; const X = Math.round(x + i), Y = Math.round(y + j); if (X < 0 || Y < 0 || X >= bw || Y >= bh) continue; const k = Y * bw + X; if (pm[k] === base) v[k] = lata && l[j][i] !== 'r' ? brilha(hex(c)) : hex(c); } };
  const ox = Math.round(bo.olharX * 1.6), oy = Math.round(bo.olharY * 1.2), pisca = bo.pisca > 0, q = (cena.quadro >> 4) & 1;
  const olho = (t, x, dir) => { if (pisca && (t === 'b' || t === 'g')) t = 'f'; if (t === 'b') põe(x + ox, 11 + oy, dir ? OLHO_B : OLHO_A); else if (t === 'g') põe(x + ox, 10 + oy, ['.eee.', 'ellee', 'ellee', 'eeeee', '.eee.']); else if (t === 'x') põe(x, 11, ['e..e', '.ee.', '.ee.', 'e..e']); else if (t === 'x>') põe(x, 11, ['ee..', '..ee', 'ee..']); else if (t === 'x<') põe(x, 11, ['..ee', 'ee..', '..ee']); else if (t === 'f') põe(x, 13, ['eeee']); else if (t === 's') põe(x, 12, ['.ee.', 'e..e']); else if (t === 't') põe(x, 11, q ? ['eee.', '..ee', 'e.e.', '.ee.'] : ['.ee.', 'e.e.', 'ee..', '.eee']); };
  olho(R[0], 4, 0); olho(R[1], 14, 1); const b0 = R[2]; põe(11 - b0[0].length / 2 + ox * .6, 17 + oy * .5, b0);
  if (R[3] === 2 || R[3] === 4) { põe(4, 9, ['aa..', '..aa']); põe(14, 9, ['..aa', 'aa..']); } else if (R[3] === 3) { põe(4, 8, ['..aa', 'aa..']); põe(14, 8, ['aa..', '..aa']); }
}

class Boneco {
  constructor(x, chao, tipo = 'trapinho', op = {}) {
    this.pele = tipo; this.f = PELES[tipo]; this.p = {}; this.j = {}; this.grupo = 1000 + (++_idCorpo); this.agora = 0; this.esc = op.esc || 1; this.nome = this.f.nome;
    this.cons = 1; this.rech = 1; this.dor = 0; this.ar = 1; this.vida = 100; this.temp = this.f.tempBase !== undefined ? this.f.tempBase : 30; this.bat = 70; this.fase = rnd(); this.morto = false; this.causa = '';
    this.estado = 'pe'; this.tEst = 0; this.caido = 0; this.dir = 1; this.vel = 0; this.passo = 0; this.cara = 'normal'; this.tCara = 0; this.olharX = 0; this.olharY = 0; this.pisca = 0; this.gesto = null; this.tGesto = 0; this.susto = 0; this.feridas = []; this.tonto = 0; this.choqueT = 0; this.sono = 0; this.segurado = 0; this.queima = 0; this.balao = null; this.tedio = 0; this.preso = 0; this.poder = 0; this.protege = 0;
    this.monta(x, chao); bonecos.push(this);
  }
  sprite(n) { const k = this.pele + '|' + n + '|' + this.esc; let s = _spBon.get(k); if (!s) { const P = PARTES.find(q => q[0] === n), q = new Quadro(P[1], P[2]); this.f.des(q, n); s = { w: q.w, h: q.h, pm: q.pm, pc: q.pc }; s.di = new Uint8Array(s.pm.length); s.dc = new Uint32Array(s.pm.length); const cen = n === 'cabeca' ? 0 : n === 'peito' || n === 'quadril' ? 1.6 : 1.1, cd = (this.f.corDentro || ['#ffffff', '#f7efdf', '#ece0c8']).map(hex); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = y * s.w + x; if (!s.pm[i]) continue; const osso = Math.abs(x + .5 - s.w / 2) < cen; s.di[i] = osso ? this.f.osso : this.f.dentro; s.dc[i] = osso && this.f.osso !== this.f.dentro ? hex(ruido(x, y >> 1, 2) < .5 ? '#bf8652' : '#98603a') : cd[(ruido(x, y, 8) * cd.length) | 0]; } if (this.esc !== 1) { const a = amplia(s, this.esc), b = amplia({ w: s.w, h: s.h, pm: s.di, pc: s.dc }, this.esc); s = { w: a.w, h: a.h, pm: a.pm, pc: a.pc, di: b.pm, dc: b.pc }; } _spBon.set(k, s); } return s; }
  criaParte(P, x, chao) { const e = this.esc, s = this.sprite(P[0]), b = new Corpo(s.w, s.h, s.pm.slice(), s.pc.slice(), { grupo: this.grupo, z: 10 + P[5], temp: this.temp, niveis: 0, verts: 9 }); b.di = s.di.slice(); b.dc = s.dc.slice(); b.boneco = this; b.parte = P[0]; const cx = x + P[3] * e, cy = chao + P[4] * e; b.x = cx + b.ox - s.w / 2; b.y = cy + b.oy - s.h / 2; b.area0 = b.area; if (this.f.isola) b.isola = this.f.isola; b.monta(); return b; }
  monta(x, chao) {
    const e = this.esc; for (const P of PARTES) this.p[P[0]] = this.criaParte(P, x, chao); this.massa = 0; for (const n in this.p) this.massa += this.p[n].m;
    for (const J of JUNTAS) this.liga(J, x, chao); this.criaEquilibrio(); this.pes = [{ x: x - 4 * e, y: chao, t: -1 }, { x: x + 4 * e, y: chao, t: -1 }]; this.xAlvo = x; this.chao = chao;
  }
  liga(J, x, chao) { const e = this.esc, pes = this.massa * GRAV, j = new Pino(this.p[J[1]], this.p[J[2]], x + J[3] * e, chao + J[4] * e, { ref: 0, lo: J[5], hi: J[6], hz: 5, z: 1.1, tmax: pes * 9 * J[7] * e, quebra: pes * 9 * J[8] * (this.f.resiste || 1) / (mapaAtual && mapaAtual.macio || 1), nome: J[0] }); j.t0 = j.tmax; j.q0 = j.quebra; j.boneco = this; j.aoQuebrar = q => this.arranca(q); j.folga = 1; this.j[J[0]] = j; return j; }
  criaEquilibrio() { const q = this.p.quadril, pt = this.p.peito, pes = this.massa * GRAV; this.eq = new Puxao(q, q.x, q.y, { hz: 5, z: 1.1, fmax: 0, nome: 'eq' }); this.pr = new Prumo(pt, { hz: 4, z: 1.2, tmax: 0 }); this.pq = new Prumo(q, { hz: 4, z: 1.2, tmax: 0 }); this.pc = new Prumo(this.p.cabeca, { hz: 3, z: 1.2, tmax: 0 }); this.peso = pes; }
  get maciez() { return (mapaAtual && mapaAtual.macio || 1) * (this.protege > 0 ? .1 : 1); } // quanto da pancada chega nele (Pinball e maquina de lavar sao macios)
  get vivo() { return !this.morto; } get acordado() { return !this.morto && this.cons > .3; }
  tem(n) { const b = this.p[n]; return b && !b.morto && b.boneco === this && !b.solto; }
  junta(n) { const j = this.j[n]; return j && j.viva; }
  corpo() { return this.tem('peito') ? this.p.peito : this.tem('quadril') ? this.p.quadril : this.p.cabeca; }
  perna(l) { return this.junta('virilha' + l) && this.junta('joelho' + l) && this.tem('coxa' + l) && this.tem('canela' + l) && !this.p['coxa' + l].osso && !this.p['canela' + l].osso; }
  braco(l) { return this.junta('ombro' + l) && this.tem('braco' + l) && !this.p['braco' + l].osso; }

  /* ---------- o que machuca ---------- */
  perde(q, porque) { if (this.morto) return; if (this.protege > 0 && /pancada|queda|esmagado/.test(porque)) q = Math.min(q, Math.max(0, this.vida - 35)); this.vida -= q; if (this.vida <= 0) this.morre(porque); }
  morre(porque) { if (this.morto) return; this.morto = true; this.causa = porque || ''; this.cons = 0; this.cara = 'morto'; this.balao = null; som('fim', this.corpo().x, .7); avisar('morreu', this, porque); }
  sente(d, cara, t = 40) { if (this.morto) return; this.dor = Math.min(1, this.dor + d); if (cara) { this.cara = cara; this.tCara = t; } this.tedio = 0; this.sono = 0; if (d > .05 && this.acordado && rnd() < .8) this.grita(d); }
  grita(d) { if (this.agora - (this._gr || -99) < 14) return; this._gr = this.agora; som(this.f.som, this.corpo().x, Math.min(1, .35 + d * 1.6), 1 + rs(.12)); }
  diz(b, t = 70) { this.balao = { b, t, t0: t }; avisar('disse', this, b); }
  apanha(b, quem, x, y, nx, ny, J, v) {
    if (b.solto) return; if (quem && quem.boneco === this) return; J *= this.maciez; const R = (this.f.resiste || 1) * this.esc, dur = quem ? (quem.eletrico ? 1.25 : quem.pula > .5 ? .25 : quem.boneco ? .5 : 1) : .62, F = J * dur * (b.gelo > .6 ? 1.8 : 1) / R * (quem ? 1 : Math.max(1, v / 230) * (this.segurado > 0 ? .5 : 1)); if (F < 3000 || !quem && (this.estado === 'pe' || this.estado === 'levanta') && F < 16000) return; if (quem && quem.va < 80 && (this.estado === 'levanta' || this.estado === 'pe' && v < 230)) return; // ele mesmo esbarrou numa coisa parada
    const s = Math.min(3, Math.pow((F - 3000) / 16000, 1.2)), cab = b.parte === 'cabeca'; this.sente(s * .35, s > .12 ? 'dor' : null, 26 + s * 40); this.susto = Math.max(this.susto, 60); this.perde(s * (cab ? 7 : 5), quem ? 'pancada' : 'queda'); if (cab) { this.cons = Math.max(0, this.cons - s * .5); if (s > .5) this.tonto = Math.max(this.tonto, 90 + s * 120); }
    for (let k = 0; k < 3 + s * 7; k++) solta(P_ESTRELA, x, y, rs(150) + nx * 60, rs(150) + ny * 60, brilha(hex(um(['#fff0b0', '#ffffff', '#ffd46a']))), 8 + ri(10));
    if (s > .15) { this.derruba(s); this.roxo(b, x, y, 2 + s * 2, s); } if (this.protege > 0) return;
    const fr = PXFRA[this.f.px]; if (fr && F > 9000) { som(this.f.som, x, .9); fura(b, x, y, 1.6 + s * 2.4, nx * 60, ny * 60, { dano: 40 + s * 60 }); if (F > 21000 && b.area > 20) estilhaca(b, x, y, 4 + (s * 3 | 0), 90); return; } if (b.gelo > .75 && F > 9000) { descobre('quebragelo'); estilhaca(b, x, y, 5, 110); som('vidro', x, .9); this.sente(.5, 'dor'); return; }
    if (s > .55) { fura(b, x, y, .7 + s * .8, nx * 80, ny * 80, { dano: 18 + s * 20 }); if (rnd() < (s - .5) * .4 && !cab) this.quebraOsso(b); }
    if (F > 62000 && quem) { let me = null, md = 200; for (const n in this.j) { const j = this.j[n]; if (!j.viva || (j.a !== b && j.b !== b)) continue; const p = paraMundo(j.a, j.ax, j.ay), d = dist2(p[0], p[1], x, y); if (d < md) { md = d; me = j; } } if (me && rnd() < F / 160000) this.arranca(me); }
  }
  roxo(b, x, y, r, s) { const i0 = pixelPerto(b, x, y, 3); if (i0 < 0 || this.pele === 'lata') return; const ux = i0 % b.bw, uy = (i0 / b.bw) | 0; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) { const X = ux + u, Y = uy + v; if (X < 0 || Y < 0 || X >= b.bw || Y >= b.bh || Math.hypot(u, v) > r) continue; const i = Y * b.bw + X; if (b.pm[i]) b.pc[i] = mix(b.pc[i], hex(this.f.sangue ? '#8a4a7a' : '#4a3a3a'), 30 + s * 40); } }
  quebraOsso(b) { if (b.osso || b.parte === 'peito' || b.parte === 'quadril') return; b.osso = true; som('racha', b.x, .7); descobre('osso'); this.sente(.35, 'dor', 70); this.perde(5, 'pancada'); this.derruba(.5); }
  derruba(f) { if (this.estado === 'pe' || this.estado === 'levanta') { if (f > .3 || rnd() < f * 2) this.muda('caindo'); } this.caido = Math.max(this.caido, 40 + f * 110); }
  feriu(b, x, y, n, vx, vy, tipo) {
    b.perdeu = (b.perdeu || 0) + n; if (b.solto) return; const k = n / (this.f.resiste || 1); this.sente(Math.min(.6, .05 + k * .02), 'dor', 40); this.perde(k * (b.parte === 'cabeca' ? 1.1 : .5), tipo || 'corte'); this.rech = Math.max(0, this.rech - k * .0022); this.susto = 80;
    if (this.f.sangue) { const m = this.f.sangue === 'oleo' ? OLEO : TINTA; if (tinta.liga || m === OLEO) { const g = Math.min(10, 1 + n * .7) | 0; for (let q = 0; q < g; q++) goteja(x + rs(1.5), y + rs(1.5), vx * .35 + rs(75), vy * .35 - rnd() * 80, m); borrao(x + rs(5), y + rs(5), 1 + ri(2), CORB[TINTA], tinta.liga && m === TINTA ? 90 : 0); } estouraFelpa(x, y, Math.min(5, n * .4) | 0, vx * .2, vy * .2); if (this.feridas.length < 14) { const l = paraLocal(b, x, y); this.feridas.push({ b, x: l[0] + b.ox, y: l[1] + b.oy, q: Math.min(1, .1 + n * .035) }); } }
    if (tipo === 'corte') som('corte', x, .6);
  }
  perdeu(b, q) { b.perdeu = (b.perdeu || 0) + q; if (b.solto) return; this.perde(q * .32, 'fogo'); this.rech = Math.max(0, this.rech - q * .0009); }
  queimando(b) { if (b.solto) return; this.queima = 8; if (this.agora % 6 === 0) { this.sente(.03, 'quente', 20); this.perde(.12 * Math.min(4, b.nq / 14), 'fogo'); } this.susto = 60; }
  queimadura(b, x, y, q) { if (b.solto) return; this.sente(q * .12, 'quente', 26); this.perde(q * .3, 'fogo'); this.susto = 40; if (rnd() < .1) som('chiado', x, .3); }
  choque(b, p) {
    if (b.solto) { b.choq = 4; return; } const f = p / 255; if (this.choqueT <= 0) { som('zap', b.x, .5 + f * .4); this.diz('!', 30); } this.choqueT = Math.max(this.choqueT, 10 + f * 14); if (this.agora - (this._ch || -9) < 3) return; this._ch = this.agora; for (const n in this.p) if (this.tem(n)) this.p[n].choq = 6;
    const k = this.pele === 'lata' ? 2.2 : 1; this.sente(.05 * f * k, 'surpreso', 14); this.perde(1.1 * f * k * (1 + b.umid), 'choque'); this.cons = Math.max(0, this.cons - .014 * f * k); if (this.pele === 'lata' && rnd() < .3) solta(P_FAISCA, b.x, b.y, rs(200), -rnd() * 200, hex('#8fe2ff'), 20); if (rnd() < .04 * f) acendePixel(b, ri(b.pm.length));
  }
  explosao(b, x, y, f, r) { if (b.solto || f < .05) return; if (this._ex === cena.quadro) return; this._ex = cena.quadro; this.susto = 100; this.derruba(1.5); this.sente(f * .5, 'surpreso', 50); this.perde(f * f * r * .55 / (this.f.resiste || 1), 'explosao'); this.cons = Math.max(0, this.cons - f * .5); this.tonto = Math.max(this.tonto, f * 260); }
  esmaga(b, x, y, F, quem) { if (b.solto) return; if (quem && quem.boneco) return; F *= this.maciez; const lim2 = this.peso * 5.5 * (this.f.resiste || 1); if (F < lim2) return; const s = Math.min(2, (F - lim2) / (this.peso * 16)); this.sente(.02 + s * .04, 'dor', 20); this.perde(.18 + s * 1.2, 'esmagado'); if (this.protege > 0) return; if (rnd() < .06 + s * .3) fura(b, x + rs(3), y + rs(3), 1.2 + s, rs(80), -40, { dano: 20 + s * 40 }); if (rnd() < .01 + s * .05) this.quebraOsso(b); }
  arranca(j) { if (!j.viva) return; const p = paraMundo(j.a, j.ax, j.ay), n = j.nome; tiraJunta(j); som('rasga', p[0], .9); this.feriu(j.a, p[0], p[1], 9, rs(120), -80); this.sente(.7, 'dor', 90); this.perde(n === 'pescoco' ? 60 : n === 'cintura' ? 45 : 11, 'desmontado'); this.derruba(1); descobre(n === 'pescoco' ? 'cabeca' : 'membro'); this.marcaSoltos(); }
  partiu(b, novo) { novo.boneco = this; novo.parte = b.parte; novo.solto = true; novo.grupo = 0; novo.z = b.z; }
  marcaSoltos() { // quem ainda esta ligado ao peito (ou ao que sobrou) continua fazendo parte
    const raiz = this.p.peito && !this.p.peito.morto ? this.p.peito : this.p.quadril && !this.p.quadril.morto ? this.p.quadril : this.p.cabeca; if (!raiz) return; const v = new Set([raiz]), f = [raiz]; while (f.length) { const b = f.pop(); for (const j of b.juntas) { if (!j.boneco || !j.viva) continue; const o = j.a === b ? j.b : j.a; if (!v.has(o)) { v.add(o); f.push(o); } } }
    for (const n in this.p) { const b = this.p[n]; if (b.morto) continue; const s = !v.has(b); if (s && !b.solto) { b.solto = true; b.grupo = 0; if (n === 'cabeca') this.semCabeca = true; } }
  }

  /* ---------- cada quadro ---------- */
  passo1(dt) {
    if (this.protege > 0 !== !!this._pr) { this._pr = this.protege > 0; for (const n in this.j) this.j[n].quebra = this.j[n].q0 * (this._pr ? 7 : 1); } if (this.protege > 0) this.protege--;
    this.agora++; const f = this.f, C = this.p.cabeca, T = this.p.peito, Q = this.p.quadril;
    for (const n in this.p) { const b = this.p[n]; if (b.morto && !b._foi) { b._foi = true; b.solto = true; if (n === 'cabeca') this.semCabeca = true; if (n === 'peito') this.perde(100, 'desmontado'); else this.perde(8, 'desmontado'); this.marcaSoltos(); } }
    if (!this.morto) this.corpoVivo(dt); this.sangra(dt); if (this.choqueT > 0) this.choqueT--; if (this.tCara > 0) this.tCara--; if (this.queima > 0) this.queima--; if (this.tonto > 0) this.tonto--; if (this.susto > 0) this.susto--; if (this.balao && --this.balao.t <= 0) this.balao = null;
    if (this.tem('quadril') && this.tem('peito')) this.equilibra(dt); else this.solto1(); this.musculos(dt); this.expressao(); if (C && !C.morto) desenhaRosto(C, this);
  }
  corpoVivo(dt) {
    const C = this.p.cabeca, T = this.p.peito; let tq = 0, n = 0, frio = 0; for (const k in this.p) { const b = this.p[k]; if (b.solto || b.morto) continue; tq += b.temp; n++; frio += b.gelo; } this.temp = n ? tq / n : 20; this.gelo = n ? frio / n : 0; const f = this.f;
    if (this.semCabeca) { this.cons -= .01; if (this.cons <= 0) this.morre('cabeca'); } // ainda da uns passos sem cabeca
    else if (C.area < C.area0 * .5) this.morre('cabeca'); if (T.area < T.area0 * .34) this.morre('desmontado'); if (this.rech <= .1) this.morre('recheio');
    // folego: agua, espuma ou falta de ar no rosto
    let ab = 0, bom = clima.ar ? 1 : 0; if (this.tem('cabeca')) { for (let k = 0; k < 6; k++) { const x = (C.x + rs(11)) | 0, y = (C.y + rs(10)) | 0; if (!dentro(x, y)) continue; const m = mat[y * W + x], t = TIPO[m]; if (t === T_LIQ || t === T_PO) ab++; if (m === FUMACA || m === CO2 || m === GAS) ab += .5; if (m === SONO) { this.sono += .02; if (this.sono > 1) { this.cons = Math.max(0, this.cons - .012); this.cara = 'sono'; this.tCara = 30; } } } }
    const semAr = f.px === X_PANO || f.px === X_PALHA || f.px === X_GELATINA; if (C.subm > .55 || ab > 3 || !bom && !this.capacete) { this.ar = Math.max(0, this.ar - (semAr ? .0011 : .0006)); if (this.ar < .5 && this.agora % 24 === 0 && C.subm > .3) { const i = ((C.y - 8) | 0) * W + (C.x | 0); if (mat[i] && TIPO[mat[i]] === T_LIQ) vira1(i, CO2); } if (this.ar <= 0) { this.cons = Math.max(0, this.cons - .003); this.perde(.1, 'afogado'); } } else this.ar = Math.min(1, this.ar + .012);
    if (this.temp > 75 && f.px !== X_METAL) this.perde((this.temp - 75) * .0016, 'fogo'); if (this.temp < -8 && f.tempBase === undefined && f.px !== X_METAL) { this.perde(.025, 'frio'); if (this.gelo > .8) this.cons = Math.max(0, this.cons - .002); } if (this.gelo > .92 && this.vida < 30) this.morre('frio');
    this.dor = Math.max(0, this.dor - .0022); this.sono = Math.max(0, this.sono - .0015); const al = this.dor > .85 ? .25 : 1, teto = this.semCabeca ? 0 : Math.min(1, .3 + this.rech); if (this.sono < 1 && this.ar > .1 && this.gelo < .8) this.cons = Math.min(teto, this.cons + (this.cons < .3 ? .0011 : .003) * al);
    if (this.vida < 100 && this.dor < .2) this.vida = Math.min(100, this.vida + .006); this.bat = lerp(this.bat, this.cons < .3 ? 46 : 68 + this.dor * 60 + (this.susto > 0 ? 34 : 0) + (this.estado === 'pe' && this.vel ? 20 : 0), .02); this.fase += this.bat / 60 * dt; if (this.fase > 1) { this.fase -= 1; this.pulso = 1; } this.pulso = (this.pulso || 0) * .9;
  }
  sangra(dt) { if (!this.f.sangue || (!tinta.liga && this.f.sangue !== 'oleo')) { return; } const m = this.f.sangue === 'oleo' ? OLEO : TINTA; for (let k = this.feridas.length - 1; k >= 0; k--) { const w = this.feridas[k]; if (w.b.morto || w.q < .02) { this.feridas.splice(k, 1); continue; } if (rnd() < w.q * .42 * (this.morto ? .4 : 1) && this.rech > .02) { const p = paraMundo(w.b, w.x - w.b.ox, w.y - w.b.oy); goteja(p[0] - .5, p[1], w.b.vx * .4 + rs(20), w.b.vy * .4 + rs(12) + (this.pulso || 0) * -30, m); if (!w.b.solto) this.rech -= .0007; } w.q *= .9965; } }

  /* ---------- equilibrio e passos ---------- */
  muda(e) { if (this.estado === e) return; this.estado = e; this.tEst = 0; }
  achaChao(x, y) { x |= 0; for (let d = 0; d < 70 * this.esc; d++) { const Y = (y + d) | 0; if (!dentro(x, Y)) return y + d; const i = Y * W + x; if (firme(i)) { this.vPiso = vid[i] ? 0 : mat[i] === ESTEIRA_D ? 85 : mat[i] === ESTEIRA_E ? -85 : 0; return Y; } const k = corpoEm[i]; if (k > 0) { const b = corpos[k - 1]; if (b && b.boneco !== this && (b.m > this.massa * .3 || b.fixo) && Math.abs(b.vy) < 80) { this.vPiso = b.vx; return Y; } } } this.vPiso = 0; return 1e9; } // vPiso: o chao anda? (esteira, elevador, skate)
  equilibra(dt) {
    const Q = this.p.quadril, T = this.p.peito, C = this.p.cabeca, e = this.esc, G = clima.g; this.tEst++; const pe = this.perna('E'), pd = this.perna('D'), pernas = (pe ? 1 : 0) + (pd ? 1 : 0), agua = (Q.subm + T.subm) / 2; let fo = 0, prumo = 0, ch = this.achaChao(Q.x, Q.y), vp = this.vPiso; this.chao = ch; if (vp && (this.estado === 'pe' || this.estado === 'levanta')) { const d = vp * dt; this.xAlvo += d; for (const p of this.pes) { p.x += d; p.x0 += d; p.x1 += d; } } const alt = 28 * e, vivo = this.acordado && this.choqueT <= 0 && this.gelo < .75, mg = this.peso * Math.max(.25, Math.abs(G));
    if (this.segurado > 0) this.segurado--; const calmo = Math.abs(Q.vx) + Math.abs(Q.vy) + Math.abs(T.w) * 6 < 46;
    if (!vivo || G < .06 || pernas === 0 && this.estado !== 'chao') { if (this.estado !== 'chao') this.muda('chao'); }
    if (vivo && agua > .45) this.muda('nada'); else if (this.estado === 'nada') this.muda('caindo');
    const bola = this.bola = !!(mapaAtual && mapaAtual.mole) && vivo; if (bola) { if (this.estado !== 'chao' && this.estado !== 'nada') this.muda('chao'); this.tEst = 0; } // no pinball ele se encolhe e vira bolinha
    if (this.estado === 'pe') {
      const inc = Math.abs(Math.atan2(Math.sin(T.a), Math.cos(T.a))), hq = ch - Q.y; if (this.segurado > 0 || inc > 1 || hq > alt + 12 * e || hq < alt * .35 || Math.abs(Q.x - this.xAlvo) > 15 * e) { this.muda('caindo'); this.caido = Math.max(this.caido, 24); } else { fo = pernas === 2 ? 1 : .8; prumo = 1; this.anda(dt, ch, pernas); this.eq.ty = ch - alt + .7 * e + Math.sin(this.agora * .06) * .5 * e + (this.agachado || 0) * 9 * e + Math.abs(Math.sin(this.passo * PI)) * (this.vel ? -1.2 : 0); this.eq.tx = this.xAlvo; }
    } else if (this.estado === 'caindo') { prumo = .06; if (this.tEst > 8 && ch - Q.y < 34 * e && calmo) this.muda('chao'); if (this.tEst > 240) this.muda('chao'); }
    else if (this.estado === 'chao') { if (this.caido > 0) this.caido--; if (vivo && calmo && this.caido <= 0 && this.segurado <= 0 && this.tEst > 22 && G >= .06) { if (pernas) { this.muda('levanta'); this.lx = Q.x; this.ly = Q.y; this.xAlvo = Q.x; } else prumo = .12; } else if (vivo && !calmo) this.tEst = Math.min(this.tEst, 10); }
    else if (this.estado === 'levanta') { const t = this.tEst / 58; fo = Math.min(1, .35 + t); prumo = Math.min(1, t * 1.3); if (this.segurado > 0 || this.caido > 60) this.muda('caindo'); this.eq.tx = this.xAlvo; this.eq.ty = lerp(Math.min(this.ly, ch - 9 * e), ch - alt + .7 * e, suave(t)); for (let k = 0; k < 2; k++) { const p = this.pes[k]; p.t = -1; p.x = this.xAlvo + (k ? 4 : -4) * e; p.y = this.achaChao(p.x, Q.y - 4); if (p.y > 1e8) p.y = ch; } if (this.tEst > 62) { if (Math.abs(T.a) < .8 && Math.abs(Q.x - this.xAlvo) < 14 * e) this.muda('pe'); else { this.muda('chao'); this.caido = 40; } } if (ch > 1e8) this.muda('caindo'); }
    else if (this.estado === 'nada') { prumo = .5; const s = Math.sin(this.agora * .16); if (this.cons > .3) { Q.fy -= this.massa * GRAV * G * (.25 + .3 * Math.max(0, s)); T.fy -= this.massa * GRAV * G * .16; Q.fx += rs(1) * this.massa * 40; } }
    if (this.poder > 0) { this.poder--; fo = 1; prumo = 1; }
    const fm = this.gelo > .3 ? 1 - this.gelo * .7 : 1; this.eq.fmax = ch > 1e8 && this.estado !== 'levanta' ? 0 : mg * 2.3 * fo * fm; this.eq.hz = 5.5; const pt = this.peso * 26 * e; this.pr.tmax = pt * prumo * fm; this.pq.tmax = pt * prumo * fm; this.pc.tmax = this.acordado && this.tem('cabeca') ? pt * .22 * Math.max(prumo, .1) : 0; this.pr.alvo = lim(this.vel * .0022, -.2, .2) + (this.tonto > 0 ? Math.sin(this.agora * .07) * .14 : 0); this.pq.alvo = this.pr.alvo * .4; this.pc.alvo = (this.tonto > 0 ? Math.sin(this.agora * .07 + 1) * .3 : 0) + this.olharX * .07;
  }
  solto1() { this.eq.fmax = this.pr.tmax = this.pq.tmax = 0; this.pc.tmax = 0; this.estado = 'chao'; }
  anda(dt, ch, pernas) {
    const e = this.esc; let v = this.querIr(); this.vel += (v - this.vel) * .12; if (Math.abs(this.vel) < 1) this.vel = 0; if (this.vel) this.dir = this.vel > 0 ? 1 : -1; let nx = this.xAlvo + this.vel * dt; const Q = this.p.quadril;
    if (this.vel) { const f = nx + this.dir * 8 * e, a = this.achaChao(f, Q.y - 4 * e); if (a < Q.y + 10 * e) { nx = this.xAlvo; this.vel = 0; this.bateu = 40; } else if (a > ch + 26 * e && this.queima <= 0) { nx = this.xAlvo; this.vel = 0; this.bateu = 60; } } if (this.bateu > 0) this.bateu--;
    this.xAlvo = lerp(nx, Q.x, .02); const pw = Math.abs(this.vel), dur = lim(16 - pw * .09, 6, 16);
    for (let k = 0; k < 2; k++) { const p = this.pes[k]; if (p.t >= 0) { p.t += 1 / dur; const t = Math.min(1, p.t); p.x = lerp(p.x0, p.x1, suave(t)); p.y = lerp(p.y0, p.y1, t) - Math.sin(t * PI) * (4 + pw * .035) * e; if (p.t >= 1) { p.t = -1; p.y = p.y1; if (pw > 20) som('passo', p.x, .16); } this.passo = k + t; } }
    if (this.pes[0].t < 0 && this.pes[1].t < 0) { let me = 2.6 * e, qual = -1; for (let k = 0; k < 2; k++) { const l = k ? 'D' : 'E'; if (!this.perna(l)) continue; const id = this.xAlvo + (k ? 4 : -4) * e * (pw > 30 ? .55 : 1) + this.vel * .12, d = Math.abs(this.pes[k].x - id); if (d > me) { me = d; qual = k; } } if (qual >= 0) { const p = this.pes[qual], id = this.xAlvo + (qual ? 4 : -4) * e * (pw > 30 ? .55 : 1) + this.vel * .3; p.t = 0; p.x0 = p.x; p.y0 = p.y; p.x1 = id; const y = this.achaChao(id, Q.y - 2); p.y1 = Math.abs(y - ch) < 14 * e ? y : ch; } }
    for (const p of this.pes) if (p.t < 0) { const y = this.achaChao(p.x, Q.y); if (Math.abs(y - ch) < 14 * e) p.y = y; }
  }
  querIr() { // para onde ele quer andar agora
    if (this.preso > 0) { this.preso--; return 0; } if (this.queima > 0) { if (!this._foge || rnd() < .02 || this.bateu > 30) { this._foge = this.bateu > 30 ? -this.dir : rnd() < .5 ? 1 : -1; this.bateu = 0; } return this._foge * 120; } const d = this.p.peito;
    if (this.susto > 20 && ameaca.t > 0 && Math.abs(ameaca.x - d.x) < 62) return (d.x > ameaca.x ? 1 : -1) * 58; if (this.tonto > 0) return Math.sin(this.agora * .03) * 16; if (this.passeio > 0) { this.passeio--; if (this.bateu > 0) this.passeio = 0; return this._pas * 34; } if (this.tedio > 420 && rnd() < .004 && ajustes.passeia) { this.passeio = 50 + ri(110); this._pas = rnd() < .5 ? 1 : -1; } return 0;
  }

  /* ---------- musculos: cada junta procura um angulo ---------- */
  alvoPerna(l, k) {
    const Q = this.p.quadril, e = this.esc, jx = (k ? 3.6 : -3.6) * e, h = paraMundo(Q, jx - (Q.ox - 7 * e), 3.5 * e - (Q.oy - 5 * e)), p = this.pes[k]; let dx = p.x - h[0], dy = p.y - h[1]; const L1 = PERNA1 * e, L2 = PERNA2 * e; let D = Math.hypot(dx, dy); if (D > L1 + L2 - .15) { const f = (L1 + L2 - .15) / D; dx *= f; dy *= f; D = L1 + L2 - .15; } if (D < 4) D = 4; const fi = Math.atan2(-dx, dy), al = Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), jo = this.vel ? -this.dir : k ? -1 : 1, t1 = fi + jo * al, kx = -L1 * Math.sin(t1), ky = L1 * Math.cos(t1); return [t1, Math.atan2(-(dx - kx), dy - ky)];
  }
  alvoBraco(k, x, y) { // leva a mao ate um ponto do mundo
    const T = this.p.peito, e = this.esc, s = paraMundo(T, (k ? 7.6 : -7.6) * e - (T.ox - 7.5 * e), 3 * e - T.oy), L1 = BRACO1 * e, L2 = BRACO2 * e, dx = x - s[0], dy = y - s[1], D = lim(Math.hypot(dx, dy), 3, L1 + L2 - .2), fi = Math.atan2(-dx, dy), al = Math.acos(lim((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), t1 = fi + (k ? -1 : 1) * al, kx = -L1 * Math.sin(t1), ky = L1 * Math.cos(t1), m = D / (Math.hypot(dx, dy) || 1); return [t1, Math.atan2(-(dx * m - kx), dy * m - ky)];
  }
  musculos(dt) {
    const vivo = !this.morto && !this.semCabeca, ton = this.morto ? .006 : this.cons < .3 ? .02 : lim(.35 + this.cons * .75 - this.dor * .2, .1, 1), t = this.agora, e = this.esc, T = this.p.peito, Q = this.p.quadril; const g = this.gelo > .75;
    const poe2 = (n, a, f = 1, hz = 5) => { const j = this.j[n]; if (!j || !j.viva) return; if (g) { if (!j._gel) { j._gel = 1; j.alvo = j.ang || 0; } j.hz = 9; j.tmax = j.t0 * 1.6; return; } j._gel = 0; let d = a; d = Math.atan2(Math.sin(d), Math.cos(d)); const osso = (j.b.osso || j.a.osso && j.a !== T && j.a !== Q) ? .06 : 1; j.alvo += (d - j.alvo) * .4; j.hz = hz; j.tmax = j.t0 * ton * f * osso; };
    if (this.choqueT > 0 && !this.morto) { for (const n in this.j) { const j = this.j[n]; if (!j.viva) continue; j.alvo = rs(1) * (n[0] === 'c' && n[1] === 'i' || n[0] === 'p' ? .5 : 2.1); j.hz = 12; j.tmax = j.t0 * .9; } return; }
    if (!vivo || this.cons < .3) { for (const n in this.j) poe2(n, 0, .5, 1.5); return; }
    if (this.bola && this.estado === 'chao') { poe2('pescoco', .5, 1, 5); poe2('cintura', .35, 1, 5); for (let k = 0; k < 2; k++) { const l = k ? 'D' : 'E'; poe2('virilha' + l, -2.1, .9, 6); poe2('joelho' + l, 2.3, .9, 6); poe2('ombro' + l, -1.1, .8, 5); poe2('cotovelo' + l, -1.2, .8, 5); } return; }
    // cabeca e tronco
    poe2('pescoco', this.tonto ? Math.sin(t * .07) * .3 : this.olharX * .1, 1, 4); poe2('cintura', this.estado === 'nada' ? Math.sin(t * .16) * .2 : 0, 1, 5);
    const pernas = this.estado === 'pe' || this.estado === 'levanta'; for (let k = 0; k < 2; k++) { const l = k ? 'D' : 'E'; if (pernas && this.perna(l)) { const a = this.alvoPerna(l, k); poe2('virilha' + l, a[0] - Q.a, 1, 8); poe2('joelho' + l, a[1] - a[0], 1, 8); } else if (this.estado === 'nada') { const s = Math.sin(t * .2 + k * PI); poe2('virilha' + l, s * .6, .6); poe2('joelho' + l, .35 + s * .3, .6); } else if (this.estado === 'caindo' || this.segurado > 0) { const s = Math.sin(t * .23 + k * PI); poe2('virilha' + l, s * .7 * this.medoQueda(), .35, 4); poe2('joelho' + l, (k ? -1 : 1) * .5, .35, 4); } else { const s = this.caido > 0 ? 0 : Math.sin(t * .05 + k * 2) * .25; poe2('virilha' + l, (k ? -.25 : .25) + s, .2, 3); poe2('joelho' + l, (k ? .4 : -.4), .2, 3); } }
    for (let k = 0; k < 2; k++) { const l = k ? 'D' : 'E', a = this.poseBraco(k, l, t, T); poe2('ombro' + l, a[0] - T.a, a[2] || .8, a[3] || 4); poe2('cotovelo' + l, a[1] - a[0], a[2] || .8, a[3] || 4); }
  }
  medoQueda() { return Math.min(1, (Math.abs(this.p.quadril.vy) + Math.abs(this.p.quadril.vx)) / 120 + (this.segurado > 0 ? .4 : 0)); }
  poseBraco(k, l, t, T) { // angulos absolutos [braco, antebraco, forca, rapidez]
    const s = k ? -1 : 1, e = this.esc, C = this.p.cabeca, G = this.gesto;
    if (this.queima > 0) return [s * 2.4 + Math.sin(t * .5 + k * 2) * .6, s * 2.8 + Math.sin(t * .6 + k) * .8, 1, 7]; if (this.estado === 'nada') { const w = Math.sin(t * .16 + k * .6); return [s * (1.7 + w * .8), s * (1.2 + w * 1.1), .8, 5]; }
    if (this.estado === 'caindo' || (this.segurado > 0 && this.estado !== 'pe')) { const m = this.medoQueda(); return [s * (1.2 + Math.sin(t * .37 + k * 2) * .8) * m + s * .2, s * (1.6 + Math.sin(t * .43 + k) * .8) * m + s * .3, .5, 5]; }
    if (this.estado === 'chao') return [T.a + s * .5, T.a + s * .7, .14, 3];
    if (this.susto > 30 && ameaca.t > 0 && dist2(ameaca.x, ameaca.y, C.x, C.y) < 3600 && this.tem('cabeca')) return this.alvoBraco(k, C.x + lim((ameaca.x - C.x) * .3, -9, 9) + s * -2 + rs(1.4), C.y - 1 + k * 5).concat(1, 7);
    if (this.temp < 6 && this.f.tempBase === undefined) { const a = this.alvoBraco(k, T.x + s * 4 * e + rs(1), T.y + 1); return [a[0], a[1], .8, 8]; }
    const w = this.feridas.length ? this.feridas[this.feridas.length - 1] : null; if (w && w.q > .16 && !w.b.solto && (w.b === T || w.b === this.p.quadril || w.b === C) && !this.vel) { const p = paraMundo(w.b, w.x - w.b.ox, w.y - w.b.oy); if ((p[0] > T.x) === !!k) return this.alvoBraco(k, p[0], p[1]).concat(.9, 6); }
    if (G) { const q = this.tGesto; if (G === 'acena' && k) return [-2.7, -2.9 + Math.sin(t * .3) * .55, .9, 7]; if (G === 'coca' && k) return this.alvoBraco(k, C.x + 7 * e, C.y - 8 * e + Math.sin(t * .7) * 1.6).concat(.9, 8); if (G === 'viva') return [s * (2.7 + Math.sin(t * .4) * .2), s * 2.9, .9, 7]; if (G === 'cintura') return this.alvoBraco(k, T.x - s * 6.5 * e, T.y + 9 * e).concat(.8, 5); if (G === 'danca') return [s * (1.4 + Math.sin(t * .22 + k * PI) * .9), s * (2.2 + Math.sin(t * .22 + k * PI) * .7), .9, 7]; if (G === 'boceja') return this.alvoBraco(k, k ? C.x + 1 : C.x - 15 * e, k ? C.y + 6 * e : C.y - 12 * e).concat(.8, 4); }
    if (this.vel) { const w2 = Math.sin(this.passo * PI + (k ? PI : 0)) * lim(Math.abs(this.vel) / 60, .3, 1); return [w2 * .8 + s * .1, w2 * .8 - this.dir * .45, .8, 6]; }
    const r = Math.sin(t * .045 + k * .7) * .035; return [T.a * .5 + s * .13 + r, T.a * .5 + s * .05 + r - s * .1 * this.dor, .7, 3];
  }
  expressao() {
    if (this.pisca > 0) this.pisca--; else if (rnd() < .008) this.pisca = 7; const C = this.p.cabeca; if (!C || C.morto) return; const vx = lim((foco.x - C.x) / 70, -1, 1), vy = lim((foco.y - C.y) / 70, -1, 1); this.olharX += ((this.vel ? this.dir : vx) - this.olharX) * .09; this.olharY += (vy - this.olharY) * .09;
    if (this.morto) { this.cara = 'morto'; return; } if (this.tCara > 0) return; if (this.semCabeca) { this.cara = 'surpreso'; return; } if (this.cons < .3) { this.cara = this.sono > .6 ? 'sono' : 'ko'; if (this.sono > .6 && this.agora % 80 === 0) this.diz('z', 60); return; }
    if (this.gelo > .7 || this.temp < 4 && this.f.tempBase === undefined) this.cara = 'frio'; else if (this.queima > 0 || this.temp > 62) this.cara = 'quente'; else if (this.tonto > 0) this.cara = 'tonto'; else if (this.segurado > 0) this.cara = 'surpreso'; else if (this.susto > 20) this.cara = 'medo'; else if (this.dor > .4) this.cara = 'dor'; else if (this.gesto === 'viva' || this.gesto === 'danca' || this.gesto === 'acena') this.cara = 'feliz'; else if (this.gesto === 'boceja') this.cara = 'sono'; else this.cara = this.dor > .12 ? 'normal' : (this.agora % 900 < 260 ? 'feliz' : 'normal');
    this.tedio++; if (this.gesto) { if (--this.tGesto <= 0) this.gesto = null; } else if (this.estado === 'pe' && !this.vel && this.susto <= 0 && this.tedio > 160 && rnd() < .004) { this.gesto = um(['acena', 'coca', 'cintura', 'danca', 'viva', 'boceja', 'cintura']); this.tGesto = 80 + ri(90); if (this.gesto === 'acena') this.diz('oi', 70); }
  }

  /* ---------- costurar: volta a ficar inteiro ---------- */
  costura(total = true) {
    const T = this.corpo(); let x = lim(T && !T.morto ? T.x : this.xAlvo, 16, W - 16), y = T && !T.morto ? T.y : this.chao - 40; let ch = this.achaChao(x, Math.min(y, H - 20)); if (ch > H) ch = y + 40; for (const b of corpos.slice()) if (b.boneco === this) { b.boneco = null; b._foi = true; for (const q of b.juntas) q.aoQuebrar = null; tiraCorpo(b); }
    this.p = {}; this.j = {}; this.cons = 1; this.rech = 1; this.dor = 0; this.ar = 1; this.vida = 100; this.temp = this.f.tempBase !== undefined ? this.f.tempBase : 30; this.morto = false; this.semCabeca = false; this.feridas.length = 0; this.tonto = 0; this.choqueT = 0; this.queima = 0; this.susto = 0; this.sono = 0; this.caido = 0; this.estado = 'pe'; this.tEst = 0; this.gelo = 0; this.vel = 0; this.gesto = 'viva'; this.tGesto = 70; this.cara = 'feliz'; this.tCara = 60;
    this.monta(x, Math.min(ch, H - 4)); for (let k = 0; k < 26; k++) solta(P_BRILHO, x + rs(16), ch - rnd() * 66, rs(40), rs(40) - 20, brilha(hex(um(['#fbe29a', '#ffffff', '#9cdcc8', '#f9ab90']))), 24 + ri(30)); avisar('costurou', this);
  }
  some() { for (const b of corpos.slice()) if (b.boneco === this) tiraCorpo(b); const i = bonecos.indexOf(this); if (i >= 0) bonecos.splice(i, 1); }
}
const _spBon = new Map();
const tinta = { liga: true, cor: 'roxo' };
const foco = { x: 0, y: 0 };                    // para onde o boneco olha (o seu dedo)
const ameaca = { x: 0, y: 0, t: 0 };            // arma por perto: ele se protege
const ajustes = { passeia: true };
