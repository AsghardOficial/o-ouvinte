import { Ato } from '../roteiro.js';
export function teste(cen = 'lago') {
  const A = new Ato('teste', cen);
  A.poe('n', 0, -2.2, 0); A.poe('b', 0, 2.2, 0); A.pose('n', 0, 'guarda'); A.pose('b', 0, 'guarda'); A.pose('n', .8, 'guarda'); A.pose('b', .8, 'guarda');
  A.troca(1, 'n.corte1>bloqueioE n.corte2>esquivaD b.jab>bloqueioE b.direto>leva_alto! b.gancho>leva_altoE n.estocada>recuo n.giro>bloqueio! b.chute>leva_medio! n.corte3>leva_alto! b.palma>voa!!');
  if (cen === 'torre') { A.ev(2.4, 'toca', { p: 'b.peito', r: 9, f: 1 }); A.ev(4.8, 'calaSinos', { y0: -1, y1: 30, dur: .5 }); }
  if (cen === 'eclipse') { A.jamanta = [[0, -40, 10, -60, 16, 0], [2, -10, 14, -50, 16, 20], [4, 22, 12, -46, 16, -30], [6, 30, 18, -10, 16, -40], [9, 0, 22, 20, 16, 0]]; A.fx('jam', [0, 1]); A.fx('cimCeu', [3, 0], [4.5, 1]); A.fx('mar', [0, .3], [5, 1]); A.fx('abre', [5, 0], [6, 1]); }
  if (cen === 'tempestade') { A.ev(.45, 'trovao', { az: 20, f: 1 }); A.ev(2.55, 'trovao', { az: 60, f: 1 }); A.ev(4.55, 'trovao', { az: 230, f: 1 }); }
  if (cen === 'bambu') A.ev(3.6, 'corta', { x: 0, z: 0, r: 7.5, h: 1.3 });
  A.cam(0, { az: [20, -10], el: 8, d: 3.2, fov: 34 }); A.cam(2.2, { az: [-40, -20], el: 3, d: 2.6, fov: 38 }); A.cam(4.2, { az: [150, 170], el: 14, d: 3 });
  A.montarTempo(A.t + 2); return A;
}
