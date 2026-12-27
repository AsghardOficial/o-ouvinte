// PROLOGO — a noite, o sino e os dois que esperam. (0:00 – 0:55)
import { Ato } from '../roteiro.js';

export function prologo() {
  const A = new Ato('prologo', 'lago'), Y = 30.29, Z = -38; A.passagem({ tipo: 'fade', dur: 2.8 }, null);
  // a gota
  A.gotas = [{ t: 3.74, x: 0, z: 0, h: 3.1, r: .052 }]; A.lento(3.05, 3.70, .30, .10);
  A.ev(3.74, 'onda', { p: [0, 0, 0], f: 1.8 }).ev(3.74, 'coroa', { p: [0, 0, 0], r: .34, h: .55, vida: .8, tinta: 1 }).ev(4.05, 'onda', { p: [0, 0, 0], f: 1.1 }).som(3.74, 'gota', { vol: .9 });
  A.fx('mancha0', [3.74, [0, 0, .05, 1]], [9.5, [0, 0, 4.4, 1], 'out'], [14, [0, 0, 5.2, 0]]);
  A.texto(.9, 4.6, { tipo: 'fala', txt: 'A cada cem anos, a noite pode escolher não acabar.' });
  A.texto(6.4, 5.4, { tipo: 'titulo', txt: 'O Silêncio e o Sino' });
  A.texto(12.4, 3.9, { tipo: 'fala', txt: 'Basta que o sino não toque antes do sol.' });
  A.cam(0, { pos: [[.34, .86, 3.1], [.04, .52, 1.75]], olha: [[0, 1.10, 0], [0, .60, 0]], fov: [38, 41], foco: [0, .5, 0], mao: .2, ab: .10, e: 'io' });
  A.cam(5.35, { pos: [[0, .20, 12], [0, .5, 15], [0, 1.6, 20]], olha: [[0, .8, -38], [0, 5, -38], [0, 12, -38]], fov: [30, 40], ab: .05, foco: [0, 12, -38], mao: .25, e: 'io' });
  A.cam(12.0, { pos: [[-12, 5.5, -23], [-6, 10.5, -26]], olha: [[0, 16, -38], [0, 18, -38]], fov: [46, 42], ab: .05, foco: [0, 16, -38], mao: .4 });
  A.ev(12.2, 'balanco', { f: .012 }); A.som(13, 'corda', { vol: .3 });
  // Breu, sentado no arco
  A.poe('n', 0, 1.3, Z + 2.2, { y: Y, f: 12 }); A.pose('n', 0, 'poleiro', 'io', { c: { fecha: 1, raiva: 0 } }); A.pose('n', 21.35, 'poleiro', 'io', { c: { fecha: 1, raiva: 0 } }); A.pose('n', 21.6, 'poleiro', 'out', { c: { fecha: 0, raiva: .4 } }); A.pose('n', 35.8, 'poleiro', 'io', { c: { fecha: 0, raiva: .5 } });
  A.fx('vento', [0, [1.2, .2, .8]], [36, [1.6, .2, 1.0]], [42, [.3, 0, .2]]); A.fx('en_n', [21.3, .03], [21.7, 1.1, 'out'], [23.4, .35], [44, .35], [45.2, .8], [48, .5]);
  A.cam(16.2, { pos: [[7.5, 21.5, -21], [3.4, 28.6, -26.5]], olha: [[.8, 25.5, -38], [1.3, 31.4, -36]], fov: [40, 33], ab: .05, foco: 'n', mao: .35, e: 'io' });
  A.cam(20.4, { alvo: 'n.cabeca', mundo: true, az: [34, 20], el: [3, 0], d: [1.75, 1.25], fov: 27, h: -.17, lado: .22, ab: .22, mao: .35, e: 'out2' });
  A.texto(18.1, 2.6, { tipo: 'fala', txt: 'Esta noite, ela escolheu.' }); A.som(21.45, 'olhos', { vol: .7 }); A.texto(21.9, 2.7, { tipo: 'nome', txt: 'Breu', sub: 'guarda o silêncio', lado: 'd' });
  // Bronze chega andando sobre a agua: cada passo, uma nota
  A.fx('vis_b', [0, 0], [23.9, 0], [23.91, 1]); A.poe('b', 0, 3.0, 13.6, { f: 180 }); A.pose('b', 24, 'parado');
  A.anda('b', 24.0, 35.4, 2.9, .4, { passo: .78, som: 'passo_agua', anel: 1.0 });
  const tema = [0, 7, 5, 3, 0, 7, 10, 7, 12, 10, 7, 5, 3, 5, 0, 0, 0]; for (let i = 1; i <= 17; i++) A.nota(24 + 11.4 / 17 * i, tema[i - 1], { vol: .42 + .02 * i });
  A.fx('en_b', [24, .10], [35, .30], [46.6, .4], [46.85, 1.5, 'out'], [49, .5]);
  A.cam(24.55, { de: 'b', off: [[.80, .20, 1.5], [.95, .24, .9]], olha: 'b', h: .28, fov: 30, ab: .20, mao: .4, yaw: 180 });
  A.cam(27.9, { de: 'b', off: [[-.60, 1.45, -2.3], [-.50, 1.75, -3.6]], olha: [[0, 9, -38], [0, 13.5, -38]], fov: [44, 50], ab: .04, foco: [0, 14, -38], mao: .5, yaw: 180 });
  A.cam(31.5, { de: 'b', off: [[.75, 1.78, 2.9], [.35, 1.86, 1.75]], olha: 'b.cabeca', h: -.12, fov: 29, lado: .22, ab: .2, mao: .4, yaw: 180 });
  A.texto(32.0, 2.7, { tipo: 'nome', txt: 'Bronze', sub: 'guarda o toque', lado: 'e' });
  A.pose('b', 36.2, 'parado', 'io', { c: { fecha: .15 } }); A.pose('b', 42.2, 'parado', 'io'); A.fig.b.passo(42.25, A.fig.b.pos.x, A.fig.b.pos.z, { f: 180, e: 'lin' }); A.fig.b.passo(42.92, A.fig.b.pos.x, A.fig.b.pos.z, { f: 'op', e: 'io' }); A.pose('b', 42.58, 'parado', 'io'); A.pose('b', 42.95, 'parado', 'io');      // Breu pousou: Bronze se vira para ele
  A.fx('olhar_b', [0, [0, 0, 0, 0]], [34.8, [0, 8, -38, 0]], [35.8, [0, 30, -38, 1]], [40.5, [0, 12, -10, 1]], [42, [0, 1, 0, 0]]);
  // Breu se levanta, salta e desce planando, sem um ruido
  A.cam(35.3, { pos: [[-5.2, .35, 6.2], [-5.8, .55, 7.4]], olha: [[2.4, 2.2, -6], [2.4, 14.5, -38]], fov: [50, 56], ab: .05, foco: [0, 20, -38], mao: .4, e: 'io' });
  A.golpe('n', 36.3, 'abre_asas'); A.pose('n', 37.9, 'bloqueioBaixo'); A.pose('n', 38.15, 'salto', 'out'); A.som(36.5, 'asas', { vol: .7 });
  A.voo('n', [[37.95, 1.3, Y, Z + 2.2, 12], [38.35, .9, Y + 1.5, Z + 5.4], [39.3, -4.4, 23.0, -24], [40.35, -9.0, 9.6, -9.5], [41.25, -7.0, 2.0, 0], [42.15, -2.7, 0, .4, 'op']]);
  A.pose('n', 38.6, 'mergulho', 'cr', { asa: 1 }); A.pose('n', 39.3, 'planar', 'cr'); A.pose('n', 41.1, 'planar', 'cr'); A.pose('n', 41.75, 'salto', 'cr', { asa: .8 }); A.golpe('n', 42.02, 'pousa', { v: .7 }); A.pose('n', 43.4, 'parado', 'io');
  A.cam(37.75, { alvo: 'n', mundo: true, az: [38, 8], el: [-14, -4], d: [3.6, 6.4], fov: 42, h: .9, ab: .10, mao: .6 });
  A.cam(39.05, { de: 'b', off: [[.62, 1.22, -1.9], [.75, 1.5, -1.7]], olha: 'n', h: .7, fov: 46, ab: .08, foco: 'n', mao: .6, yaw: 215 });
  A.cam(41.2, { pos: [[-5.0, .20, 2.9], [-4.7, .24, 2.7]], olha: 'n', h: [.8, .55], fov: 40, ab: .16, mao: .4 }); A.lento(41.75, 42.7, .45, .3);
  A.cam(43.0, { pos: [[0, 1.05, 9.8], [0, 1.25, 8.7]], olha: [0, 3.55, -12], fov: 46, ab: .05, foco: [0, 1, 0], mao: .3 });
  A.texto(43.2, 3.0, { tipo: 'fala', txt: 'Faltam dez minutos para o amanhecer.' });
  // as armas
  A.golpe('n', 45.1, 'saca'); A.som(45.35, 'saca', { vol: .8 }); A.cam(45.05, { alvo: 'n.peito', az: [42, 28], el: 3, d: [2.1, 1.85], fov: 32, h: .16, ab: .2 }); A.pose('n', 46.4, 'guarda', 'io');
  A.ev(45.45, 'jorro', { p: 'n.ponta', par: 'gota', cor: 'tinta', n: 24, v: [1, 4], vida: [.4, .9], tam: [.02, .05] });
  const c = A.golpe('b', 46.35, 'badalada'); A.cam(46.25, { alvo: 'b.peito', az: [-38, -24], el: 2, d: 2.15, fov: 33, h: .12, ab: .2 }); A.som(c, 'sino', { vol: .9 });
  A.ev(c, 'anel', { p: 'b.frente', n: 'b.frente', modo: 2, r: 2.4, vida: 1.1, nos: [5, 3], i: 1 }).ev(c, 'onda', { p: 'b.pe', f: 1.8 }).ev(c + .1, 'onda', { p: 'b.pe', f: 1.2 }).ev(c, 'choque', { p: 'b.frente', f: .8, dur: .8 }).ev(c, 'luz', { p: 'b.frente', i: 30, dur: .7 }).ev(c + .8, 'balanco', { f: .02 }); A.pulso(c, 'tremor', .25, .5); A.pose('b', 47.9, 'guarda', 'io');
  // olhar, olhar, e o primeiro passo
  A.cam(47.45, { alvo: 'n.cabeca', az: 50, el: 0, d: [1.35, 1.2], fov: 24, ab: .24, lado: .15, h: -.05 }); A.cam(48.25, { alvo: 'b.cabeca', az: -50, el: 1, d: [1.55, 1.4], fov: 26, ab: .24, lado: -.15, h: -.05 });
  // uma petala desce no meio dos dois. Quando ela tocar a agua...
  const pz = 51.55; A.petala = { t: pz, x: 0, z: 2.5, h: 1.3, dur: 2.7, r: .21 }; A.cam(49.05, { pos: [[0, .17, 7.6], [0, .13, 6.9]], olha: [[0, 1.12, -8], [0, .86, -8]], fov: 34, foco: [0, .5, 2.5], ab: .14, mao: .15 }); A.som(49.2, 'coracao', { vol: .7 }); A.som(50.3, 'coracao', { vol: .9 }); A.fx('en_b', [51, .5], [pz + .3, 1.2]);
  A.ev(pz, 'onda', { p: [0, 0, 2.5], f: .6 }).som(pz, 'gota', { vol: .45, tom: 1.6 }); A.nota(pz, 12, { vol: .4 });
  A.cam(pz + .26, { alvo: 'meio', az: [-5, 3], el: 1.5, d: [4.4, 2.6], k: .5, fov: 38, h: .95, ab: .08 });
  A.corre('n', pz + .28, pz + 1.0, -.75, .2, { e: 'in2' }); A.corre('b', pz + .32, pz + 1.0, .75, .2, { e: 'in2' }); A.fx('linhas', [pz + .4, 0], [pz + .95, .5]);
  A.montarTempo(pz + .99); return A;
}
