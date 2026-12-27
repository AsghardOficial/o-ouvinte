// CAPA — a tela inicial: os dois frente a frente no lago, respirando, antes do primeiro golpe. Fica depois dos 10 minutos do filme.
import { Ato } from '../roteiro.js';

export function capa() {
  const A = new Ato('capa', 'lago'), D = 240; A.passagem({ tipo: 'fade', dur: 1.6 }, null);
  A.poe('n', 0, -.72, .30, { f: 84 }); A.poe('b', 0, 1.62, -.25, { f: 264 }); A.pose('n', 0, 'duelo'); A.pose('b', 0, 'guarda2');
  A.fx('en_n', [0, .30]); A.fx('en_b', [0, .30]); A.fx('olhar_n', [0, [1.6, 1.75, -.25, 1]]); A.fx('olhar_b', [0, [-.7, 1.45, .30, 1]]); A.fx('vento', [0, [1.1, 0, .5]]);
  for (let t = 3; t < D; t += 9) { A.pose('n', t, t % 18 > 9 ? 'duelo' : 'guarda', 'io'); A.pose('b', t + 2.2, t % 18 > 9 ? 'cavalo' : 'guarda2', 'io'); }
  const M = { x: -.55, y: .52, z: 6.0, anda: 1 }, m = (a, b, k) => a + (b - a) * k;
  A.cam(0, { pos: (C, t) => C.set(M.x + Math.sin(t * .10) * .55 * M.anda, M.y + Math.sin(t * .07 + 1) * .14, M.z + Math.cos(t * .08) * .35), olha: [-1.75, 2.35, 0], fov: 43, foco: 'meio', ab: .035, mao: .35, zona: 2.4 });
  // tela deitada: lutadores a direita do titulo; tela em pe: os dois no meio, com o titulo em cima
  A.enquadra = (asp) => { const k = Math.max(0, Math.min(1, (1.5 - asp) / .8)), c = A.cams[0]; M.x = m(-.55, .40, k); M.y = m(.52, .80, k); M.z = m(6.0, 8.0, k); M.anda = m(1, .5, k); c.olha = [m(-1.75, .42, k), m(2.35, 2.15, k), 0]; c.fov = m(43, 62, k); };
  A.montarTempo(D); return A;
}
