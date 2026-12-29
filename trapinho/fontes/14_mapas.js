/* ============================================================================
   14_mapas: os cenarios. Cada mapa tem um fundo pintado aqui mesmo (nada de
   imagem pronta), chao, moveis que quebram, maquinas que funcionam, luz propria
   e clima proprio (gravidade, vento, temperatura, chuva).
   ========================================================================== */
const MAPAS = [], MAPA = {};
function mapa(id, f) { f.id = id; MAPAS.push(f); MAPA[id] = f; }
let mapaAtual = null, tMapa = 0;

/* ---------- pecas de cenario (so desenho, atras de tudo) ---------- */
const pal = (...c) => c;
function papel(q, x0, y0, x1, y1, a, b, padrao) { // papel de parede: listras com um desenhinho bordado
  const A = hex(a), B = hex(b), C = mix(B, 0xffffffff, 46), D = mix(A, ESCURO, 40);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * q.w + x, l = x % 28; let c = l < 14 ? A : B; if (l === 0 || l === 14) c = D; c = mix(c, ESCURO, (nuvem(x / 34, y / 26, 3) * 40) | 0); if (ruido(x, y, 5) < .06) c = mix(c, 0xffffffff, 10); q.pm[i] = 1; q.pc[i] = c; }
  if (padrao) for (let y = y0 + 8, r = 0; y < y1 - 5; y += 15, r++) for (let x = x0 + 7 + (r & 1) * 14; x < x1 - 4; x += 28) for (let v = 0; v < padrao.length; v++) for (let u = 0; u < padrao[v].length; u++) if (padrao[v][u] !== '.') { const X = x + u - (padrao[v].length >> 1), Y = y + v; if (X >= x0 && X < x1 && Y < y1) q.pc[Y * q.w + X] = padrao[v][u] === 'a' ? C : mix(C, hex('#d98a6a'), 120); }
}
const BORDA_FLOR = ['.a.a.', 'aabaa', '.bab.', '..a..'], BORDA_X = ['a.a', '.a.', 'a.a'], BORDA_GOTA = ['.a.', 'aaa', 'aaa', '.a.'], BORDA_ESTRELA = ['..a..', '.aaa.', 'aabaa', '.aaa.', '..a..'];
function tabuasV(q, x0, y0, x1, y1, r, larg = 13) { const T = tons(r); for (let x = x0; x < x1; x++) { const k = ((x - x0) / larg) | 0, u = (x - x0) % larg; for (let y = y0; y < y1; y++) { let c = T[1 + ((ruido(k, 3, 7) * 1.7) | 0)]; if (u === 0) c = T[0]; else if (u === 1) c = mix(c, T[4], 60); if (ruido(x, y >> 3, k) < .16) c = mix(c, T[0], 80); const i = y * q.w + x; q.pm[i] = 1; q.pc[i] = c; } } }
function rodape(q, x0, y, x1, r) { q.ret(x0, y, x1 - x0, 4, r, 1, { vert: [4, 1] }); q.ret(x0, y + 4, x1 - x0, 1, r, 1, { tom: -2, chapado: true }); }
function janela(q, x, y, w, h, ceu, op = {}) {
  q.ret(x - 4, y - 4, w + 8, h + 8, op.madeira || 'madeira', 1, { vert: [3.4, 1.4] }); const a = hex(ceu[0]), b = hex(ceu[1]);
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const i = (y + v) * q.w + x + u, d = (v * 6 / h | 0) / 5; q.pc[i] = mix(a, b, (d * 256) | 0); }
  if (op.estrelas) for (let k = 0; k < op.estrelas; k++) { const u = (ruido(k, 1, 40) * w) | 0, v = (ruido(k, 2, 41) * h * .7) | 0; q.pc[(y + v) * q.w + x + u] = mix(hex(ceu[0]), 0xffffffff, 120 + (ruido(k, 4, 1) * 130 | 0)); }
  if (op.lua) { q.elip(x + w * op.lua[0], y + h * op.lua[1], op.lua[2], op.lua[2], 'creme', 1); q.elip(x + w * op.lua[0] + op.lua[2] * .5, y + h * op.lua[1] - op.lua[2] * .3, op.lua[2] * .8, op.lua[2] * .8, [ceu[0], ceu[0], ceu[0], ceu[0], ceu[0]], 1, { chapado: true }); }
  if (op.fora) op.fora(q, x, y, w, h);
  q.ret(x + w / 2 - 1.5, y, 3, h, op.madeira || 'madeira', 1, { horiz: [3.4, 1.4] }); q.ret(x, y + h * .45 - 1.5, w, 3, op.madeira || 'madeira', 1, { vert: [3.4, 1.4] }); q.ret(x - 7, y + h + 4, w + 14, 4, op.madeira || 'madeira', 1, { vert: [4, 1] });
  if (op.cortina) { const c = op.cortina; for (const s of [0, 1]) for (let v = -7; v < h + 2; v++) { const larg = 7 + Math.abs(v - h * .55) * .2 + (v > h * .55 ? 3 : 5); for (let u = 0; u < larg; u++) { const X = s ? x + w + 5 - u : x - 5 + u; if (X < 0 || X >= q.w || y + v < 0) continue; const T = tons(c), d = (u + (v > h * .55 ? 1 : 0)) % 4; q.pc[(y + v) * q.w + X] = T[d === 0 ? 1 : d === 1 ? 3 : 2]; } } q.ret(x - 12, y - 10, w + 24, 3, 'latao', 1); q.elip(x - 12, y - 8.5, 2.4, 2.4, 'latao', 1); q.elip(x + w + 12, y - 8.5, 2.4, 2.4, 'latao', 1); }
}
function prateleira(q, x, y, w, r = 'madeira') { q.ret(x, y, w, 3, r, 1, { vert: [4, 1.4] }); q.ret(x + 5, y + 3, 2, 5, r, 1, { tom: -1 }); q.ret(x + w - 7, y + 3, 2, 5, r, 1, { tom: -1 }); }
function carretel(q, x, y, c, h = 11) { q.ret(x, y - h, 9, 2, 'madeira', 1); q.ret(x, y - 2, 9, 2, 'madeira', 1, { tom: -1 }); q.ret(x + 1, y - h + 2, 7, h - 4, c, 1, { horiz: [3.6, .8] }); for (let v = 1; v < h - 4; v += 2) q.linha(x + 1, y - h + 2 + v, x + 7, y - h + 2 + v, tonsHex(c, 1), 1); }
const tonsHex = (r, k) => paraHex(tons(r)[k]);
function pote(q, x, y, cores, w = 11, h = 14) { q.ret(x, y - h, w, h, 'vidro', 1, { horiz: [3.2, 1.4] }); for (let v = 4; v < h - 1; v += 3) for (let u = 1; u < w - 2; u += 3) q.elip(x + u + 1.5, y - h + v + 1.6, 1.6, 1.5, cores[(u * 7 + v * 5) % cores.length], 1, { chapado: true }); q.ret(x - .5, y - h - 2.5, w + 1, 3, 'latao', 1, { vert: [4, 1] }); }
function livro(q, x, y, h, c, w = 4) { q.ret(x, y - h, w, h, c, 1, { horiz: [3, 1] }); q.ret(x, y - h + 2, w, 1, 'latao', 1, { chapado: true }); }
function moldura(q, x, y, w, h, r = 'latao') { q.ret(x, y, w, h, r, 1, { vert: [3.6, 1.2] }); q.ret(x + 2, y + 2, w - 4, h - 4, 'creme', 1, { chapado: true, tom: 0 }); }
function pendente(q, x, y, r, L) { // lampada de teto com cupula; entra na lista de luzes
  q.linha(x, 0, x, y - 9, '#1a1218', 1); q.poli([x - 3, y - 9, x + 3, y - 9, x + 10, y, x - 10, y], r, 1, { horiz: [3.6, 1] }); q.ret(x - 11, y, 22, 1.6, r, 1, { tom: 1 }); q.elip(x, y + 1.6, 3.4, 2.4, ['#fff2c0', '#fff2c0', '#fff6d0', '#fffbe6', '#ffffff'], 1, { brilha: true }); if (L) video.lampadas.push(Object.assign({ x, y: y + 4, r: 190, f: 1, cor: [1, .8, .52], cone: 1.25 }, L));
}
function relogioParede(q, x, y, r) { q.elip(x, y, r, r, 'madeira', 1); q.elip(x, y, r - 2, r - 2, 'creme', 1, { chapado: true, tom: 1 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; q.ponto(x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4), k % 3 ? '#a8946c' : '#4a2818', 1); } q.linha(x, y, x + r * .3, y + r * .28, '#2c1810', 1); q.linha(x, y, x - 1, y - r * .55, '#2c1810', 1); q.ponto(x, y, '#d14d3a', 1); }
function recua(q, cor, t) { const c = hex(cor); for (let i = 0; i < q.pc.length; i++) q.pc[i] = (q.pc[i] >>> 24) < 128 ? q.pc[i] : mix(q.pc[i], c, t); } // empurra o cenario para tras (menos contraste)
function pintaParede(cores, textura) { const c = cores.map(hex); for (let i = 0; i < 16; i++) COR[PAREDE * 16 + i] = c[Math.min(c.length - 1, (i * c.length / 16) | 0)]; MAT[PAREDE].textura = textura; CORB[PAREDE] = c[c.length >> 1]; }
TEXTURAS.assoalho = (x, y) => { const t = (y / 5) | 0, d = (t * 41) % 67, j = (x + d) % 58; return y % 5 === 0 ? 10 : j === 0 ? 20 : j === 1 ? 210 : 90 + ((ruido((x + d) >> 3, y, t) * 100) | 0); };
TEXTURAS.louca = (x, y) => lim(150 + nuvem(x / 16, y / 11, 8) * 90 + (ruido(x, y, 3) < .04 ? 40 : 0), 0, 255) | 0;
TEXTURAS.azulejo = (x, y) => { const u = x % 12, v = y % 12; return u === 0 || v === 0 ? 10 : u === 1 || v === 1 ? 250 : ((x / 12 | 0) + (y / 12 | 0)) & 1 ? 150 : 210; };
TEXTURAS.grama = (x, y) => (nuvem(x / 7, y / 7, 5) * 170 + ruido(x, y, 9) * 80) | 0;
TEXTURAS.chapa = (x, y) => { const u = x % 32, v = y % 12; return u === 0 || v === 0 ? 10 : u === 1 || v === 1 ? 240 : (u === 4 || u === 28) && (v === 4 || v === 8) ? 255 : 110 + ((ruido(x >> 3, y >> 1, 4) * 50) | 0); };

/* ---------- pecas do terreno ---------- */
function moldeMundo(chao = 12, lado = 4, teto = 4) { bloco(0, 0, W - 1, H - 1, PAREDE); bloco(lado, teto, W - 1 - lado, H - 1 - chao, VAZIO); }
const chaoY = () => H - 12;
function mesa(x, y, w, h, m = MADEIRA) { bloco(x, y, x + w, y + 3, m); bloco(x + 4, y + 4, x + 7, y + h, m); bloco(x + w - 7, y + 4, x + w - 4, y + h, m); }
function tanque(x, y, w, h, m = VIDRO, esp = 2) { bloco(x, y, x + esp, y + h, m); bloco(x + w - esp, y, x + w, y + h, m); bloco(x, y + h - esp, x + w, y + h, m); }

/* ---------- 1. a oficina ---------- */
mapa('oficina', {
  nome: 'Oficina', dica: 'A casa do Trapinho. Espaço livre, mesa de costura e luz quente.', w: 480, h: 208, ambiente: [.74, .69, .74], nasce: [214],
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
function escrevePapel(q, x, y, s, c) { for (const ch of s) { const l = LETRA[ch] || LETRA['?']; for (let v = 0; v < 5; v++) for (let u = 0; u < 3; u++) if (+l[v] & (4 >> u)) q.ponto(x + u, y + v, c, 1); x += 4; } }

/* ---------- abrir um mapa ---------- */
function abreMapa(id, op = {}) {
  const M = MAPA[id] || MAPAS[0]; mapaAtual = M; tMapa = cena.tempo; for (const k in Som.quer) Som.quer[k] = 0; while (corpos.length) tiraCorpo(corpos[corpos.length - 1]); juntas.length = 0; bonecos.length = 0; pares.clear(); filaBum.length = 0; video.lampadas.length = 0; video.tinta = [1, 1, 1]; maquinas.length = 0;
  portais.length = cravadas.length = efeitos.length = rastros.length = coracoes.length = filaDepois.length = 0; toques.clear(); video.buraco = null; cena.parado = 0; cena.clarao = cena.tremor = 0;
  const c = M.clima || {}; clima.g = c.g === undefined ? 1 : c.g; clima.vento = c.vento || 0; clima.temp = c.temp === undefined ? 22 : c.temp; clima.ar = c.ar === undefined ? true : c.ar;
  novoMundo(M.w || 480, M.h || 208); novaTela(); video.ambiente = (M.ambiente || [.6, .56, .6]).slice(); pintaParede(...(M.parede || [['#4a2c22', '#5c3829', '#6e4532', '#83553c'], 'assoalho']));
  M.monta(); const q = new Quadro(W, H); M.fundo(q); fundo.set(q.pc); assaLampadas(); mudaTemperatura(clima.temp); if (!op.vazio) for (const x of M.nasce || [W / 2]) new Boneco(x, M.nasceY || achaPiso(x, 40), op.boneco || 'trapinho', { esc: M.escala || 1 }); avisar('mapa', M);
}
const maquinas = []; // coisas do mapa que funcionam sozinhas: {passo(dt), desenha()}
function achaPiso(x, y) { x |= 0; for (let Y = y | 0; Y < H; Y++) if (TIPO[mat[Y * W + x]] === T_SOLIDO) return Y; return H - 12; }

/* ---------- maquinas: pecas chumbadas no mapa que se mexem sozinhas ---------- */
function peca(f, x, y, op) { const b = corpoDe(fazSprite(f), x, y, Object.assign({ fixo: true, semMundo: true, z: 2 }, op)); b.domapa = b.blindado = true; b.d = {}; return b; } // nada quebra nem move
function movel(f, x, y, op) { const b = corpoDe(fazSprite(f), x, y, Object.assign({ z: 2 }, op)); b.domapa = true; b.d = {}; return b; }                                                  // solto, mas e do mapa (Limpar nao tira)
const giraAte = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function leva(b, x, y, a) { b.vx = (x - b.x) * 60; b.vy = (y - b.y) * 60; if (a !== undefined) b.w = giraAte(b.a, a) * 60; } // leva a peca ate la neste quadro, empurrando quem estiver no caminho
function maquina(o) { o.t = 0; o.ligada = o.ligada !== false; maquinas.push(o); return o; }
function botaoMaquina(x, y, r, f) { return (X, Y) => { if (dist2(X, Y, x, y) > (r + 5) * (r + 5)) return false; som('tecla', x, .8); f(); return true; }; }
function tocaMaquina(x, y, mao) { for (const m of maquinas) if (m.toca && m.toca(x, y, mao)) return true; return false; } // mao: o toque foi com a ferramenta Mao
function mostraBotoes() { // nos primeiros segundos, um anel pisca em cada botao do mapa
  const t = cena.tempo - tMapa; if (t > 11 || t < .6) return; const a = t > 9.5 ? (11 - t) / 1.5 : 1; for (const m of maquinas) for (const [x, y] of m.bot || []) for (const d of [0, .5]) { const f = (t * .9 + d) % 1; anel(x, y, 5 + f * 9, 0x00ffffff, (1 - f) * 230 * a | 0); }
}
ouvir('ambiente', () => { const M = mapaAtual; if (!M) return; for (const k in Som.quer) if (k !== 'fogo') { let v = M.amb && M.amb[k] || 0; for (const m of maquinas) if (m.ruido && m.ruido[k] > v) v = m.ruido[k]; Som.quer[k] = tempo.vel === 0 ? 0 : v; } });
/* letras grandes pintadas na parede */
function letreiroP(q, x, y, s, c, k = 2, sombra) { for (const ch of s.toLowerCase()) { const l = LETRA[ch] || LETRA['?']; for (let v = 0; v < 5; v++) for (let u = 0; u < 3; u++) if ((+l[v] || 0) & (4 >> u)) { if (sombra) q.ret(x + u * k + 1, y + v * k + 1, k, k, [sombra, sombra, sombra, sombra, sombra], 1, { chapado: true }); q.ret(x + u * k, y + v * k, k, k, [c, c, c, c, c], 1, { chapado: true }); } x += 4 * k; } }
const larguraP = (s, k = 2) => s.length * 4 * k - k;
/* juntas que pertencem ao mapa (Limpar nao tira) */
function pinoMapa(a, b, x, y, op) { const j = new Pino(a, b, x, y, op); j.domapa = true; return j; }
function cordaMapa(a, ax, ay, b, bx, by, op) { const j = new Linha(a, ax, ay, b, bx, by, op); j.domapa = true; return j; }
function tijolosP(q, x0, y0, x1, y1, a, b, junta, lx = 14, ly = 7) { const A = hex(a), B = hex(b), J = hex(junta); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const l = ((y - y0) / ly) | 0, X = x + (l & 1) * (lx >> 1), u = X % lx, v = (y - y0) % ly, i = y * q.w + x; let c = mix(A, B, ruido((X / lx) | 0, l, 21) * 256 | 0); if (u === 0 || v === 0) c = J; else { if (v === 1) c = mix(c, 0xffffffff, 22); if (v === ly - 1) c = mix(c, ESCURO, 40); if (ruido(x, y, 6) < .1) c = mix(c, ESCURO, 26); } q.pm[i] = 1; q.pc[i] = c; } }
/* chao com desenho por profundidade: grama em cima, terra embaixo */
function relevo(f) { for (let x = 0; x < W; x++) for (let y = Math.max(0, f(x) | 0); y < H; y++) poe(y * W + x, PAREDE); }
function gramar(grossa = 4) { for (let x = 0; x < W; x++) { let d = 99; for (let y = 1; y < H; y++) { const i = y * W + x; if (mat[i] !== PAREDE) { d = 0; continue; } d++; const g = grossa + ((ruido(x, 7, 3) * 3) | 0); tin[i] = d <= g ? 136 + Math.min(119, (d === 1 ? 84 : 26) + ruido(x, y, 4) * 60) | 0 : lim(96 - (d - g) * 1.6 + ruido(x >> 1, y >> 1, 9) * 34, 0, 126) | 0; } } }
function luzinha(x, y, cor, acesa) { const c = hex(cor); disco(x, y, 1.6, acesa ? brilha(mix(c, 0xffffffff, 90)) : mix(c, ESCURO, 150)); if (acesa) poeLuz(x, y, c, .25); }
function levaTudo(L, dx, dy, vx, vy) { for (const b of L) { b.x += dx; b.y += dy; if (vx !== undefined) { b.vx = vx; b.vy = vy; } } }
function todosDe(b) { return b.boneco && !b.solto ? Object.values(b.boneco.p).filter(q => !q.morto && !q.solto && q.boneco === b.boneco) : [b]; }
function mudaDeLugar(b, x, y, vx, vy) { const L = todosDe(b), dx = x - b.x, dy = y - b.y; levaTudo(L, dx, dy, vx, vy); if (b.boneco && !b.solto) { const bo = b.boneco; bo.derruba(.4); bo.xAlvo += dx; for (const p of bo.pes) { p.x += dx; p.y += dy; } } for (const [k, p] of pares) if (L.includes(p.a) || L.includes(p.b)) pares.delete(k); }
/* desenho que se mexe no fundo (engrenagens, nuvens, peixes la longe) */
function noFundo(x, y, w, h, passo, cada, des) { x |= 0; y |= 0; return { t: 0, base: null, passo(dt) { this.t += dt; if (cena.quadro % cada) return; if (passo) passo(this); if (!this.base) { this.base = new Uint32Array(w * h); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (dentro(x + u, y + v)) this.base[v * w + u] = fundo[(y + v) * W + x + u]; } for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (dentro(x + u, y + v)) fundo[(y + v) * W + x + u] = this.base[v * w + u]; des(this, (X, Y, c, a = 256) => { X |= 0; Y |= 0; if (X >= x && Y >= y && X < x + w && Y < y + h && dentro(X, Y)) { const i = Y * W + X; fundo[i] = a >= 256 ? c : mix(fundo[i], c, a); } }); } }; }
function carimbaSp(poe, sp, cx, cy, a, cor, t) { const c = Math.cos(a), s = Math.sin(a), R = Math.hypot(sp.w, sp.h) / 2 + 1; for (let y = -R | 0; y <= R; y++) for (let x = -R | 0; x <= R; x++) { const u = Math.floor(c * x + s * y + sp.w / 2), v = Math.floor(-s * x + c * y + sp.h / 2); if (u >= 0 && v >= 0 && u < sp.w && v < sp.h && sp.pm[v * sp.w + u]) poe(cx + x, cy + y, t ? mix(sp.pc[v * sp.w + u], cor, t) : sp.pc[v * sp.w + u]); } }
function engrenagem(x, y, r, tom, vel, a0 = 0, escuro = 120) { const f = { id: '_eng' + r + tom, w: r * 2 + 8, h: r * 2 + 8, des(q) { const c = r + 4, n = Math.max(8, r * .7 | 0); for (let k = 0; k < n; k++) { const a = k / n * TAU; q.barra(c + Math.cos(a) * (r - 2), c + Math.sin(a) * (r - 2), c + Math.cos(a) * (r + 2.4), c + Math.sin(a) * (r + 2.4), 2.1, 1.5, tom, 1); } q.elip(c, c, r, r, tom, 1); q.elip(c, c, r * .72, r * .72, tom, 1, { tom: -1 }); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; q.barra(c, c, c + Math.cos(a) * r * .75, c + Math.sin(a) * r * .75, 2, 2, tom, 1); } q.elip(c, c, r * .24, r * .24, 'latao', 1); } }, sp = fazSprite(f), m = noFundo(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8, null, 3, (m, poe) => carimbaSp(poe, sp, x, y, a0 + m.t * vel, ESCURO, escuro)); maquinas.push(m); return m; }
function azulejos(q, x0, y0, x1, y1, a, b, n = 14, junta = '#ffffff') { const A = hex(a), B = hex(b), J = hex(junta); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const u = (x - x0) % n, v = (y - y0) % n, k = (((x - x0) / n | 0) + ((y - y0) / n | 0)) & 1, i = y * q.w + x; let c = k ? A : B; if (!u || !v) c = mix(c, J, 90); else if (u === 1 || v === 1) c = mix(c, 0xffffffff, 60); else if (u === n - 1 || v === n - 1) c = mix(c, ESCURO, 34); else if (u + v > n * .55 && u + v < n * .75) c = mix(c, 0xffffffff, 26); q.pm[i] = 1; q.pc[i] = c; } }
function ceuDe(q, cores, y0 = 0, y1 = H) { const L = cores.map(hex); for (let y = y0; y < y1; y++) { const t = (y - y0) / (y1 - y0) * (L.length - 1), k = Math.min(L.length - 2, t | 0); for (let x = 0; x < W; x++) { const d = t - k + (BAYER[(y & 3) << 2 | (x & 3)] - .5) * .16; q.pm[y * q.w + x] = 1; q.pc[y * q.w + x] = mix(L[k], L[k + 1], lim(Math.round(d * 10) / 10, 0, 1) * 256 | 0); } } }
function estrelas(q, n, y1, cor = '#ffffff') { for (let k = 0; k < n; k++) { const x = (ruido(k, 1, 71) * W) | 0, y = (Math.pow(ruido(k, 2, 72), 1.3) * y1) | 0, g = ruido(k, 3, 73); q.pc[y * q.w + x] = mix(q.pc[y * q.w + x], hex(cor), 110 + g * 146 | 0); if (g > .9 && x > 1 && x < W - 1 && y > 1) for (const d of [-1, 1, -W, W]) q.pc[y * q.w + x + d] = mix(q.pc[y * q.w + x + d], hex(cor), 90); } }
function montes(q, y, alt, larg, cor, s, base = H) { const C = Array.isArray(cor) ? cor.map(hex) : [hex(cor), hex(cor)]; for (let x = 0; x < W; x++) { const t = y - nuvem(x / larg, s, 2, s) * alt; for (let v = Math.max(0, t | 0); v < base; v++) q.pc[v * q.w + x] = v < t + 1.5 ? mix(C[0], 0xffffffff, 50) : mix(C[0], C[1], lim((v - t) / 60, 0, 1) * 256 | 0); } }
function nuvemP(q, x, y, r, cor = 'branco') { for (const [u, v, s] of [[0, 0, 1], [-1.1, .3, .7], [1.1, .25, .75], [-.5, -.45, .7], [.55, -.4, .62]]) q.elip(x + u * r, y + v * r, r * s, r * s * .72, cor, 1, { tom: 1 }); q.ret(x - r * 1.6, y + r * .42, r * 3.2, r * .3, cor, 1, { tom: 0 }); }
function arvore(q, x, y, h, copa = 'verde', r = 18) { q.barra(x, y, x, y - h, 3.4, 2.2, 'nogueira', 1); q.barra(x, y - h * .6, x + r * .5, y - h * .95, 1.6, 1.1, 'nogueira', 1); for (const [u, v, s] of [[-.7, -.1, .8], [.75, 0, .75], [0, -.65, .95], [0, .1, .9]]) q.elip(x + u * r, y - h - r * .3 + v * r, r * s, r * s * .86, copa, 1); }
