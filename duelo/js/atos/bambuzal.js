// CAPITULO II — BAMBUZAL. Quem nao faz som caca; quem ouve tudo espera. (2:05 – 3:20)
import { Ato } from '../roteiro.js';
import { VARAS, ponta } from '../varas.js';

export function bambuzal() {
  const A = new Ato('bambuzal', 'bambu', { clones: ['c1', 'c2'] }); A.piso = 'passo_folha'; A.passagem({ tipo: 0, dur: .8 }, { tipo: 1, dur: 1.0 }); let t, c;
  A.texto(1.1, 3.6, { tipo: 'cap', n: 'II', txt: 'Bambuzal' }); A.texto(5.0, 3.3, { tipo: 'fala', txt: 'Quem caça pelo som teme quem não faz nenhum.' });
  A.fx('en_b', [0, .25]); A.fx('en_n', [0, .06], [6.7, .06], [6.9, .9]); A.fx('ventania', [0, .1], [6, .15], [8, .5], [14, .1]);
  // ---- entra na clareira
  A.poe('b', 0, 1.4, 8.4, { f: 185 }); A.anda('b', 0, 6.2, .3, .7, { passo: .82, anel: .5 }); A.pose('b', 6.9, 'guarda', 'io'); A.poe('n', 0, 2.5, -2.9, { y: 5.6, f: -40 }); A.pose('n', 0, 'poleiro');
  A.cam(0, { pos: [[-5.6, .95, 9.4], [-3.4, 1.05, 6.8]], olha: 'b', h: 1.15, fov: 40, ab: .16, mao: .6 });
  A.cam(3.1, { pos: [[3.9, 7.9, -5.2], [3.1, 7.1, -4.1]], olha: 'b', h: .9, fov: 46, rol: [9, 3], ab: .06, mao: .5 });
  A.cam(5.45, { alvo: 'n.cabeca', mundo: true, az: [-42, -30], el: [-10, -6], d: [1.7, 1.35], fov: 28, h: -.12, ab: .2 }); A.som(6.4, 'galho', { vol: .5 });
  // ---- o bote: tres sombras de uma vez
  A.fx('olhar_b', [5.6, [2.5, 5, -3, 0]], [6.5, [2.5, 5, -3, 1]], [7, [0, 1, 0, 0]]); A.pose('n', 6.75, 'salto', 'out'); A.voo('n', [[6.72, 2.5, 5.6, -2.9], [7.05, 1.7, 4.0, -1.1], [7.35, .55, 1.1, .1]]); A.pose('n', 7.1, 'mergulho', 'cr'); A.som(6.8, 'asas', { vol: .8 });
  A.cam(6.72, { pos: [[-1.6, .5, 3.6], [-1.9, .7, 3.8]], olha: 'meio', h: [2.2, .9], fov: 50, ab: .06 }); A.ev(7.36, 'jorro', { p: 'n.pe', par: 'folha', cor: [.42, .46, .16], n: 60, v: [1, 5], vida: [1, 2.4], tam: [.06, .11], grav: 2, arr: 2 });
  t = A.troca(7.12, 'n.corte1>leva_altoE!', { gira: 0 }); t = A.borrao('n', t + .16, -2.6, 3.4, { y: 0 });
  A.surge('c1', t - .05, 2.2, 2.3, { pose: 'guarda' }); A.surge('c2', t + .1, -1.3, -1.9, { pose: 'garras' });
  t = A.troca(t + .30, 'c1.corte2>bloqueioD c2.chute>leva_medio n.corte3>leva_alto c1.rasteira>leva_baixo c2.garra>leva_altoE n.voadora>cambaleia!!*0.18', { gira: 0, ritmo: 1.1 });
  A.planos([[0, { alvo: 'b', trava: true, az: [30, 62], el: 8, d: 3.6, fov: 40, h: 1.0, dt: .32 }], [2, { alvo: 'b', trava: true, az: [-70, -44], el: 3, d: 3.0, fov: 40, h: 1.0 }], [4, { alvo: 'b', trava: true, az: [160, 186], el: 16, d: 3.7, fov: 40, h: .9 }], [5, { az: [-14, 6], el: 1, d: 2.9, fov: 38, h: 1.1, dt: .3 }]]);
  A.fx('dano_b', [0, .05], [t - .01, .10], [t, .28]); const p1 = A.fig.n.pos; A.vai('n', t + .25, t + .85, p1.x * 2.2 - 1.4, p1.z * 2.2 + .6, { y: 0, arco: .7, e: 'lin' }); A.golpe('n', t + .22, 'mortal');
  // ---- joelho no chao, olhos fechados: ECO
  const b = A.fig.b.pos; A.pose('b', t + 1.0, 'ajoelhado', 'io'); A.pose('b', t + 2.3, 'ajoelhado', 'io', { c: { fecha: 1, raiva: 0 } }); A.cam(t + .75, { de: 'b', off: [[.75, 1.35, 1.75], [.45, 1.30, 1.25]], olha: 'b.cabeca', h: -.12, fov: 30, ab: .2 });
  for (const [q, a] of [['c1', 60], ['c2', 180], ['n', 300]]) { const g = a * Math.PI / 180, x = b.x + Math.cos(g) * 3.9, z = b.z + Math.sin(g) * 3.9; if (q !== 'n') { A.desfaz(q, t + .5, .3); A.surge(q, t + 1.7, x, z, { fumaca: false }); } else { A.vai('n', t + 1.0, t + 1.65, x, z, {}); } }
  A.fx('exposicao', [t + 1.0, 1], [t + 2.2, .42], [t + 2.9, .42], [t + 2.95, 1]); A.som(t + 1.2, 'coracao', { vol: .7 }); A.som(t + 2.1, 'coracao', { vol: .8 });
  const e = t + 2.62; c = A.golpe('b', e, 'badalada', { extra: { c: { fecha: 1, raiva: 0 } }, som: false }); A.texto(c + .05, 1.7, { tipo: 'golpe', txt: 'Eco', q: 'b' }); A.som(c, 'eco', { vol: 1 }); A.nota(c, 0, { vol: 1 });
  A.fx('sonar', [c - .03, 0], [c, 1], [c + 7.05, 1], [c + 7.06, 0]); A.sonar = [{ t: c, p: [b.x, 1.1, b.z], v: 7, vida: 3.6, f: 1.2 }, { t: c + 1.9, p: [b.x, 1.1, b.z], v: 7, vida: 3.6, f: 1.0 }, { t: c + 3.55, p: [b.x, 1.1, b.z], v: 7, vida: 3.2, f: 1.1 }, { t: c + 5.0, p: [b.x, 1.1, b.z], v: 7, vida: 3.2, f: 1.1 }]; A.ev(c, 'choque', { p: 'b.peito', f: 1, dur: 1.1, v: 1.6 }); for (const s of [1.9, 3.55, 5.0]) A.som(c + s, 'eco', { vol: .6 });
  A.cam(c - .06, { alvo: 'b', mundo: true, trava: true, az: [20, 52], el: [30, 22], d: [6.8, 7.6], fov: 48, h: .7, ab: .02 }); A.texto(c + 1.9, 2.6, { tipo: 'fala', txt: 'Três sombras. Um só coração.' });
  let k = c + .3; for (const [q, a] of [['c1', 60], ['c2', 180], ['n', 300]]) A.circula(q, k, k + 3.0, [b.x, b.z], 3.9, a, a + 200, { entra: true }); A.fx('en_n', [c, .9], [c + .1, 2.2], [c + 7, 2.2], [c + 7.6, .8]); for (let i = 0; i < 6; i++) A.som(c + .7 + i * .62, 'coracao', { vol: .9 });
  A.pose('b', c + 1.1, 'cavalo', 'io', { c: { fecha: 1, raiva: 0 } }); A.pose('b', c + 3.1, 'guarda', 'io', { c: { fecha: 1, raiva: 0 } }); A.cam(c + 2.15, { de: 'b', off: [[-.75, 1.7, 1.45], [-.35, 1.7, 1.35]], trava: true, olha: 'b.cabeca', h: -.06, fov: 32, ab: .03 });
  // sem olhar: um, dois... e o verdadeiro
  k = c + 3.45; A.cam(k - .1, { alvo: 'b', trava: true, az: [-24, 8], el: 6, d: 4.0, fov: 40, h: 1.05, ab: .02 });
  t = A.troca(k, 'c1.corte1>abaixa', { gira: 0 }); t = A.troca(t + .02, 'b.cotovelo>leva_alto!', { gira: 0, contra: 'c1' }); A.desfaz('c1', t + .02, .4); t = A.troca(t + .22, 'c2.estocada>esquivaE', { gira: 0 }); t = A.troca(t + .02, 'b.lateral>leva_medio!', { gira: 0, contra: 'c2' }); A.desfaz('c2', t + .02, .4); A.cam(t - .22, { alvo: 'b', trava: true, az: [70, 100], el: 4, d: 3.8, fov: 42, h: 1.0, ab: .02 });
  t = A.troca(t + .45, 'n.estocada>bloqueio!*0.14', { gira: 0 }); A.cam(t - .30, { az: [16, 4], el: 2, d: [2.6, 1.9], fov: 36, h: 1.2, ab: .02 }); const s0 = c + 7.05;
  // a cor volta com o golpe
  t = A.troca(Math.max(s0 - .26, t + .3), 'b.joelho>leva_medio! b.gancho>leva_altoE b.giratorio>capota!!*0.2', { gira: -10 }); A.planos([[0, { az: [-34, -20], el: 3, d: 2.6, fov: 36, dt: .02 }], [2, { az: [28, 8], el: 4, d: [2.8, 3.8], k: .55, fov: 40, dt: .34 }]]);
  // ---- perseguicao entre os troncos
  t = copas(A, t + .75); let n = A.fig.n.pos; t += .55; const D0 = Math.hypot(n.x, n.z) || 1, dx = n.x / D0, dz = n.z / D0, sx = -dz, sz = dx; A.pose('n', t - .05, 'guarda', 'io');
  A.voo('n', [[t + .1, n.x, 0, n.z], [t + .8, n.x + dx * 2.5 + sx * 2.5, 0, n.z + dz * 2.5 + sz * 2.5], [t + 1.6, dx * 3 + sx * 7.5, 1.5, dz * 3 + sz * 7.5], [t + 2.4, -dx * 3 + sx * 7, 0, -dz * 3 + sz * 7], [t + 3.0, -dx * 5.2 + sx * 2.4, 0, -dz * 5.2 + sz * 2.4], [t + 3.3, -dx * 4.6, 0, -dz * 4.6, 'op']]);
  { const E = A.fig.n; const p0 = { ...E.pos }; E.pos = p0; const R = E.R.slice(); A.corre('n', t + .1, t + 3.2, p0.x, p0.z); E.R = R; E.pos = p0; }
  const bb = A.fig.b.pos; A.voo('b', [[t + .35, bb.x, 0, bb.z], [t + 1.1, n.x + dx + sx * 1.6, 0, n.z + dz + sz * 1.6], [t + 2.0, dx * 2 + sx * 5.4, 0, dz * 2 + sz * 5.4], [t + 2.9, sx * 3.0, 0, sz * 3.0], [t + 3.5, sx * .4, 0, sz * .4, 'op']]); { const E = A.fig.b, p0 = { ...E.pos }, R = E.R.slice(); A.corre('b', t + .35, t + 3.4, p0.x, p0.z); E.R = R; E.pos = p0; }
  A.cam(t + .02, { de: 'n', off: [[1.7, .85, 2.3], [1.2, .75, 2.6]], olha: 'n', h: .95, fov: 52, ab: .10, mao: 1.3 }); A.cam(t + 1.35, { de: 'b', off: [[-.75, 1.8, -2.1], [-.6, 1.65, -1.9]], olha: 'n', h: .9, fov: 56, ab: .07, mao: 1.6 }); A.fx('ventania', [t, .1], [t + 1, .8], [t + 3.2, .6], [t + 3.7, .02]); A.som(t + .3, 'vento_forte', { vol: .6 }); A.som(t + 1.7, 'vento_forte', { vol: .6 });
  // ---- RISCO: uma linha so, e a floresta inteira cai
  t += 3.55; A.fig.n.livre = t; A.golpe('n', t, 'saca', { som: false }); A.cam(t - .22, { alvo: 'n.peito', az: [44, 30], el: 1, d: [2.2, 1.8], fov: 34, h: .16, ab: .16 }); A.fx('en_n', [t, .8], [t + .7, 1.9]); A.pose('b', t + .3, 'guarda', 'io'); A.texto(t + .35, 1.7, { tipo: 'golpe', txt: 'Risco', q: 'n' }); A.som(t, 'carga', { vol: .5, tom: 1.4 });
  c = A.golpe('n', t + .98, 'giro', { v: 1.25 }); A.cam(c - .40, { pos: [[-dx * 7.0 + sx * 1.9, 2.05, -dz * 7.0 + sz * 1.9], [-dx * 7.3 + sx * 2.1, 2.15, -dz * 7.3 + sz * 2.1]], olha: [0, 1.35, 0], fov: 54, ab: .04 });
  A.ev(c, 'pincelada', { q: 'n', p: 'n.peito', r: 7.5, l: .26, incl: 0, abre: 330, vida: .9, cresce: 14 }).ev(c, 'choque', { p: 'n.peito', f: 1.2, dur: .7, v: 2 }).ev(c, 'corta', { x: 0, z: 0, r: 10.5, h: 1.28, atraso: .012, espalha: 3.4 }); A.som(c, 'corte', { vol: 1, tom: .7 }); A.som(c, 'talho', { vol: 1, tom: .7 }); A.pulso(c, 'impacto', 1.5, .12, 'segura'); A.golpe('b', c - .16, 'abaixa');
  A.lento(c + .06, c + .62, .22, .05); A.som(c + .9, 'bambu_cai', { vol: 1 }); A.som(c + 1.5, 'bambu_cai', { vol: .9, tom: .85 });
  A.cam(c + .30, { pos: [[4.5, .55, 6.4], [3.4, .75, 5.6]], olha: [[0, 1.3, 0], [0, 3.0, 0]], fov: 58, ab: .03 });
  // ---- luta debaixo da chuva de troncos
  t = c + 1.05; A.fig.n.livre = t; A.fig.b.livre = t; A.lento(t + .2, t + 3.3, .52, .3);
  t = A.troca(t, 'b.investida>bloqueio! n.corte2>bloqueioD n.corte1>abaixa b.gancho>leva_altoE n.chute>bloqueioE b.machado>mortal! n.queda_corte>bloqueio b.palma>leva_medio! n.giro>abaixa b.direto>esquivaD n.garra>leva_alto', { gira: 24, ritmo: 1.18, centro: [0, 0] });
  A.planos([[0, { az: [12, -10], el: 2, d: 4.0, fov: 44, h: 1.3 }], [2, { az: [-60, -34], el: 6, d: 2.9, fov: 38 }], [4, { az: [36, 60], el: -2, d: 3.2, fov: 44, h: 1.35 }], [6, { az: [-20, 6], el: 18, d: 3.8, fov: 42 }], [8, { az: [140, 168], el: 4, d: 2.8, fov: 38 }], [10, { az: [-30, -44], el: 3, d: 2.4, fov: 36 }]]);
  for (let i = 0; i < 7; i++) { const a = i * 2.3; A.ev(c + 1.35 + i * .26, 'jorro', { p: [Math.cos(a) * 5.5, .1, Math.sin(a) * 5.5], par: 'po', cor: [.30, .30, .22], n: 14, v: [.6, 2.5], vida: [.6, 1.4], tam: [.5, 1.1], grav: -.3, arr: 2.5, meia: true, plano: .3 }).ev(c + 1.35 + i * .26, 'jorro', { p: [Math.cos(a) * 5.5, .2, Math.sin(a) * 5.5], par: 'folha', cor: [.42, .46, .16], n: 26, v: [1, 4], vida: [1.2, 2.6], tam: [.06, .11], grav: 2, arr: 2, meia: true }); }
  // ---- o circulo: ela escreve o mundo em volta dele
  t += .5; const B = { ...A.fig.b.pos }; A.vai('n', t, t + .55, B.x + 3.6, B.z, { arco: 1.1, e: 'lin' }); A.golpe('n', t, 'mortal'); A.pose('b', t + .5, 'guarda', 'io'); t += .75; const T = 2.7; A.circula('n', t, t + T, [B.x, B.z], 3.6, 0, 372, { extra: { b: [0, 0, 16], R: [.75, -.55, .30] } });
  for (let i = 0; i < 40; i++) { const g = i / 40 * 6.4915; A.ev(t + T * i / 40, 'marca', { p: [B.x + Math.cos(g) * 3.6, 0, B.z + Math.sin(g) * 3.6], r: .62 + .16 * Math.sin(i * 2.1), modo: 1, vida: 12 }); } A.ev(t, 'chama', { q: 'n', p: 'n.ponta', dur: T, taxa: 70, par: 'gota', cor: 'tinta', v: [.3, 1.6], vida: [.4, .9], tam: [.02, .06], grav: 8, adit: false }); A.som(t, 'pincel', { vol: 1 });
  A.cam(t - .72, { alvo: 'meio', az: [-10, 14], el: 6, d: 4.4, fov: 42, h: 1.0 }); A.cam(t + .15, { pos: [[B.x + .4, 6.2, B.z + 4.2], [B.x, 9.6, B.z + .6]], olha: [B.x, .2, B.z], fov: 52, rol: [0, 34], ab: .03, e: 'io' }); A.cam(t + 1.75, { alvo: 'b.cabeca', mundo: true, az: [-30, 40], el: 4, d: 2.0, fov: 38, h: -.1, ab: .14 });
  // fecha o circulo: o mundo vira papel
  t += T; A.fig.n.livre = t; c = A.golpe('n', t + .02, 'selo'); A.cam(t - .15, { alvo: 'n.peito', az: [48, 34], el: 0, d: [2.0, 1.55], fov: 34, h: .16, ab: .18 }); A.texto(t + .2, 2.0, { tipo: 'golpe', txt: 'Página em Branco', q: 'n' }); A.fx('en_n', [t, .8], [c, 2.4, 'in2']); A.som(c, 'papel', { vol: 1 }); A.som(c, 'tinta', { vol: 1 });
  A.ev(c, 'anel', { p: [B.x, .1, B.z], modo: 3, r: 9, vida: 1.6, i: 1.3, cor: 'violeta' }).ev(c, 'choque', { p: [B.x, .6, B.z], f: 1.1, dur: 1.1, v: 1.6 }); A.cam(c + .22, { pos: [[B.x + .3, 7.0, B.z + 5.8], [B.x, 11, B.z + 3]], olha: [B.x, .4, B.z], fov: 54, ab: .03 });
  A.fx('papel', [c + .2, 0], [c + 1.5, 1]); A.montarTempo(c + 1.75); return A;
}

// ---- por cima da floresta: os dois sobem aos saltos e lutam nas pontas de bambus que vergam. Devolve o instante em que voltam ao chao.
function copas(A, t) {
  const n0 = { ...A.fig.n.pos }, b0 = { ...A.fig.b.pos }, on = { n: 1, b: 0 }, espada = { lamina: 1, R: [.44, -.30, .30], Re: [.2, .5, .8], Rf: 1 }, val = (i, s) => A.tr['vara' + i].val(s), tip = (i, s) => ponta(i, val(i, s));
  const balanca = (i, s, de, para, amp, per = .34, q = 4) => { A.fx('vara' + i, [s, de]); for (let k = 0; k < q; k++) { const w = amp * Math.exp(-.75 * k) * (k % 2 ? -1 : 1); A.fx('vara' + i, [s + per * (k + 1), [para[0] + w * Math.sign(para[0] || 1), para[1]], k ? 'io' : 'out2']); } A.fx('vara' + i, [s + per * (q + 1), para]); };
  const segue = (q, a, b) => { for (let s = a; s < b + .001; s += .07) { const p = tip(on[q], s); A.fig[q].passo(s, p[0], p[2], { y: p[1] - .06, f: 'op', e: 'cr' }); } const p = tip(on[q], b); A.fig[q].pos = { x: p[0], y: p[1] - .06, z: p[2] }; };
  const folhas = (s, p, n = 26) => A.ev(s, 'jorro', { p, par: 'folha', cor: [.42, .50, .16], n, v: [.6, 3], vida: [1.2, 2.8], tam: [.06, .11], grav: 1.6, arr: 2, raio: .5 });
  for (const i of [0, 1, 2, 3]) A.fx('vara' + i, [0, [.03, .02]], [t, [-.02, .03]]);
  // ---- sobem em ziguezague, chutando os troncos
  const sobe = (q, s, i, j, dt, i0) => {
    const F = A.fig[q], c = [0, 0]; let ant = [i0.x, 0, i0.z]; const lado = [i, j, i]; A.corta(q, s); A.pose(q, s + .02, q === 'n' ? 'poleiro' : 'cavalo', 'io'); A.pose(q, s + .14, 'salto', 'out'); A.vai(q, s + .10, s + .12, i0.x, i0.z, { y: 0 }); let u = s + .12;
    lado.forEach((v, k) => { const V = VARAS[v], y = 3.1 * (k + 1), d = Math.hypot(V.x, V.z), px = V.x * (1 - .42 / d), pz = V.z * (1 - .42 / d); A.vai(q, u, u + dt, px, pz, { y, arco: .35, e: 'lin', f: 'mov', f0: 'mov' }); A.pose(q, u + dt * .55, 'salto', 'io'); A.pose(q, u + dt, 'tuck', 'io'); u += dt; A.som(u, 'galho', { vol: .5, tom: (q === 'n' ? 1.2 : .8) + k * .08 }); A.som(u, 'salto', { vol: .4 }); folhas(u, [px, y, pz], 14); A.fx('vara' + v, [u - .02, [-.02, .02]], [u + .14, [V.x / d * .16, V.z / d * .16], 'out'], [u + .40, [-V.x / d * .07, -V.z / d * .07]], [u + .66, [0, 0]]); });
    A.pose(q, u + dt * .5, 'salto', 'io', q === 'n' ? { asa: .8 } : undefined); return u + dt * 1.15;
  };
  const e = [Math.sign(VARAS[0].x), Math.sign(VARAS[1].x)], ln = sobe('n', t + .10, 1, 3, .36, n0), lb = sobe('b', t + .42, 0, 2, .42, b0);
  // pousam nas pontas: o bambu cede e devolve
  const R = 2.75, s0 = lb + R; for (const [q, l] of [['n', ln], ['b', lb]]) { const i = on[q], s = e[i]; balanca(i, l, [s * .02, 0], [s * .20, .04], q === 'n' ? .26 : .40, .36, 5); const p = tip(i, l); A.vai(q, A.fig[q].R.at(-1).t + .001, l, p[0], p[2], { y: p[1] - .06, arco: .9, e: 'lin', f: 'op' }); A.pose(q, l + .04, q === 'n' ? 'poleiro' : 'garca', 'out', q === 'n' ? { ...espada, h: [0, -.74, -.05] } : { h: [0, -.24, 0] }); A.pose(q, l + .45, q === 'n' ? 'poleiro' : 'garca', 'io', q === 'n' ? { ...espada, asa: .5 } : undefined); A.som(l, 'galho', { vol: .8, tom: q === 'n' ? 1.1 : .7 }); folhas(l, p, 40); }
  A.pose('n', s0 - .5, 'poleiro', 'io', espada); A.pose('b', s0 - .5, 'garca', 'io');
  // ---- balancam um contra o outro, tres vezes
  const P = 1.30, enc = [s0 + P * .5, s0 + P * 1.5, s0 + P * 2.5]; for (const i of [0, 1]) { const s = e[i]; A.fx('vara' + i, [s0 - .35, [s * .20, .04]], [s0, [s * .14, .04]], [enc[0], [-s * .96, 0]], [s0 + P, [s * .22, .06]], [enc[1], [-s * .98, 0]], [s0 + P * 2, [s * .30, .02]], [enc[2], [-s * .99, 0]], [enc[2] + .10, [-s * .97, 0]], [enc[2] + .62, [s * 1.30, .05], 'out2'], [enc[2] + .82, [s * 1.36, .05]]); }
  const pes = { n: { pL: [.15, 0, .10, 24, 30], pR: [.15, 0, -.04, 30, 34], h: [0, -.46, -.03] }, b: { pL: [.08, 0, .12, 0, 22], pR: [.08, 0, -.10, 14, 30], h: [0, -.24, 0] } }, fim = enc[2] + .80; segue('n', ln + .02, fim); segue('b', lb + .02, fim);
  let c = A.troca(enc[0] - .26, 'n.corte1>bloqueioE^1.2 b.direto>esquivaD^1.2', { parado: true, pes }); c = A.troca(enc[1] - .34, 'b.lateral>abaixa^1.2 n.corte2>bloqueioD^1.25 b.jab>bloqueioE^1.3', { parado: true, pes }); c = A.troca(enc[2] - .30, 'b.palma>bloqueio!!*0.12', { parado: true, pes });
  for (const s of enc) { folhas(s, [0, 12.2, -1.3], 30); A.som(s - .3, 'vento_forte', { vol: .6 }); A.som(s + .5, 'vento', { vol: .5 }); } A.ev(c, 'anel', { p: [0, 12.6, -1.3], n: [1, .1, 0], modo: 2, r: 3.2, vida: .9, nos: [6, 5], i: 1.3 }).ev(c, 'esfera', { p: [0, 12.6, -1.3], r: 3.4, vida: .6, i: .8 });
  A.fx('ventania', [t, .1], [lb, .35], [s0, .30], [c + .1, 1.1, 'out'], [c + 1.6, .3]);
  // ---- o bambu vira arco: Breu e a flecha
  const L = fim, ap = L + .62, k = L + 1.12; { const a = tip(1, L); A.fx('vara1', [L + .16, [-e[1] * .75, 0], 'in2'], [L + .42, [e[1] * .30, 0]], [L + .68, [-e[1] * .16, 0]], [L + .94, [0, .03]]); A.pose('n', L + .04, 'mergulho', 'out', { asa: 0 }); A.voo('n', [[L + .01, a[0], a[1], a[2]], [L + .16, 1.6, 13.4, -1.5], [ap - .12, .5, 16.6, -2.4, 0], [ap + .10, .1, 16.9, -2.2, 0]], { f: 'op' }); A.pose('n', ap - .20, 'planar', 'io', { asa: 1 }); A.pose('n', ap + .12, 'planar', 'io', { asa: 1 }); A.pose('n', ap + .28, 'mergulho', 'in', { lamina: 1 }); A.som(L + .10, 'vento_forte', { vol: 1, tom: 1.2 }); A.som(L + .06, 'galho', { vol: 1 }); A.som(ap - .1, 'asas', { vol: .9 }); }
  A.fx('vara0', [L + .55, [-e[0] * .52, .02], 'io'], [k, [-e[0] * .44, 0]], [k + .20, [e[0] * .55, 0], 'out'], [k + .5, [-e[0] * .22, 0]], [k + .8, [0, 0]]); segue('b', L + .01, k); A.corta('b', L); A.pose('b', L + .25, 'garca', 'io'); A.pose('b', ap + .15, 'garca', 'io', { n: [-22, 0, 0] });
  const pb = tip(0, k); A.fig.n.livre = k - .3; A.golpe('n', k - .30, 'queda_corte'); A.vai('n', ap + .101, k, pb[0] + 1.0, pb[2] - .1, { y: pb[1] + .25, e: 'in', f: 'op' }); A._ar = true; A._reacao('b', k - .12, k, 'bloqueio', { tipo: 'bloq' }); A._ar = false; A.impacto(k, 'n', 'b', 'queda_corte', 'bloqueio', 2); folhas(k, pb, 60);
  // ---- despencam trocando golpes entre os troncos
  A.fig.n.livre = k + .14; A.fig.b.livre = k + .20; const q0 = k + .02, dur = 1.55, alt = (_, s) => Math.max(.35, (pb[1] + .1) - 4.95 * Math.max(0, s - q0) ** 2 * .96); const cc = A.troca(q0 + .16, 'n.corte2>bloqueioE^1.3 b.gancho>leva_alto^1.35 n.chute>leva_medio^1.35 b.direto>esquivaD^1.4 n.corte1>bloqueio!^1.4', { ar: true, alt, gira: 30, centro: [0, 0] });
  const lim = q0 + dur; for (const q of ['n', 'b']) { const F = A.fig[q]; F.R = F.R.filter(r => r.t < lim - .10); }
  for (const [q, y0] of [['n', pb[1] + .25], ['b', pb[1] - .06]]) A.fig[q].quedas = [{ a: k + .02, b: lim, fn: s => y0 * (1 - ((s - k - .02) / (lim - k - .02)) ** 2) }];
  A.lento(q0 + .08, lim - .30, .46, .12);
  // chao
  const pn = A.fig.n.R.at(-1), pB = A.fig.b.R.at(-1); for (const [q, z] of [['n', n0], ['b', b0]]) { const r = A.fig[q].R.at(-1); A.fig[q].pos = { x: r.x, y: r.y, z: r.z }; A.corta(q, lim - .22); A.pose(q, lim - .12, q === 'n' ? 'queda' : 'salto', 'io'); A.vai(q, r.t + .001, lim, r.x + (z.x - r.x) * .45, r.z + (z.z - r.z) * .45, { y: 0, e: 'lin', f: 'op' }); A.fig[q].livre = lim - .05; A.golpe(q, lim - .06, 'pousa'); A.vai(q, lim + .001, lim + .55, z.x, z.z, { y: 0, e: 'out', f: 'op' }); A.pose(q, lim + .75, 'guarda', 'io'); A.ev(lim, 'pouso', { q, f: 1.5 }).ev(lim, 'jorro', { p: q + '.pe', par: 'folha', cor: [.42, .46, .16], n: 70, v: [1, 6], vida: [1, 2.6], tam: [.06, .11], grav: 2, arr: 2, meia: true }); A.som(lim, 'pouso_forte', { vol: 1 }); } A.pulso(lim, 'tremor', .5, .5);
  // ---- cameras
  const entre = (h) => (out, u) => { A.fig.n.raizEm(u, out); const { x, y, z } = out; A.fig.b.raizEm(u, out); return out.set((x + out.x) / 2, (y + out.y) / 2 + h, (z + out.z) / 2); };
  A.fx('copa', [0, 0], [ln + .13, 0], [ln + .14, 1], [k + .15, 1], [k + .16, 0]); A.texto(lb + .25, 2.9, { tipo: 'fala', txt: 'Lá em cima, até a floresta prende a respiração.' });
  A.cam(t - .02, { alvo: 'n', mundo: true, az: [-62, -34], el: [-4, -24], d: [3.2, 4.2], h: [1.0, .8], fov: 52, ab: .07, mao: .9 }); A.cam(t + .98, { alvo: 'b', mundo: true, az: [60, 30], el: [-18, -26], d: [3.8, 4.4], h: 1.0, fov: 52, ab: .07, mao: .9 });
  A.cam(ln + .14, { pos: [[.9, 12.9, 9.8], [0, 13.3, 8.3]], olha: [[0, 13.7, -2], [0, 13.6, -2]], fov: [50, 46], ab: .02, foco: [0, 13, -1.3], mao: .4, e: 'io' }); A.cam(lb + 1.35, { alvo: 'n', mundo: true, az: [16, 7], el: [-8, -11], d: [3.4, 3.0], h: .95, fov: 38, ab: .07, mao: .4 }); A.cam(lb + 2.10, { alvo: 'b', mundo: true, az: [-20, -9], el: [-8, -11], d: [3.8, 3.3], h: 1.15, fov: 38, ab: .07, mao: .4 });
  A.cam(s0 + .02, { pos: [[-.5, 11.9, 8.4], [.3, 12.1, 7.4]], olha: [0, 13.25, -1.3], fov: 47, ab: .02, foco: [0, 13, -1.3], mao: .4 }); A.cam(enc[0] + .44, { alvo: 'n', mundo: true, az: [-18, -52], el: [-7, -2], d: [3.5, 3.1], h: 1.0, fov: 48, ab: .05, mao: .7 }); A.cam(enc[1] - .36, { pos: [[3.0, 16.0, 2.9], [2.3, 15.7, 2.5]], olha: [0, 12.9, -1.3], fov: 50, ab: .04, foco: [0, 13, -1.3], mao: .6 });
  A.cam(enc[1] + .44, { alvo: 'b', mundo: true, az: [22, 54], el: [-9, -2], d: [3.8, 3.4], h: 1.15, fov: 48, ab: .05, mao: .7 }); A.cam(enc[2] - .52, { pos: [[1.1, 12.0, 4.9], [.3, 12.2, 3.5]], olha: [0, 13.1, -1.3], fov: 48, ab: .04, foco: [0, 13, -1.3], mao: .5 });
  A.cam(c + .16, { alvo: 'n', mundo: true, az: [-66, -30], el: [16, 6], d: [4.4, 3.4], h: .8, fov: 52, ab: .04, mao: .7 }); A.cam(L - .04, { alvo: 'n', mundo: true, az: [12, -4], el: [-20, -16], d: [4.0, 4.8], h: .6, fov: 54, ab: .04, mao: .8 });
  A.lento(ap - .22, ap + .14, .20, .1); A.cam(ap - .30, { alvo: [.25, 17.5, -2.3], mundo: true, az: [1.5, -1], el: -12.1, d: [9.4, 8.6], fov: 25, ab: .02, mao: .2 }); A.cam(k - .26, { alvo: 'b', mundo: true, trava: true, az: [40, 24], el: [8, 0], d: [4.2, 3.6], h: 1.7, fov: 48, ab: .05, mao: .7 });
  A.cam(k + .16, { alvo: entre(1.0), mundo: true, az: [30, 128], el: [12, -10], d: [3.4, 3.0], fov: 52, ab: .05, mao: .9, e: 'lin' }); A.cam(lim - .10, { alvo: 'meio', mundo: true, az: [-10, 8], el: [6, 9], d: [2.6, 3.6], h: .9, fov: 50, ab: .05 });
  A.fig.n.livre = A.fig.b.livre = lim + .7; return lim + .55;
}
