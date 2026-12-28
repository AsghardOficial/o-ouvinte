// O que todas as partes usam: o Ravi em cada idade, a turma de abafador e as cores do trovao.
import { THREE, lim, mix, passo, sai, onda1, acaso, PI, TAU } from '/motor/nucleo.js';
import * as F from '/motor/efeitos.js'; import { ELENCO, aluno, pose } from '/motor/personagem.js'; import { ator, vivo } from '/motor/direcao.js';
export const RAVI = ELENCO.ravi, SEM_FONE = { ...RAVI, fone: null };
export const BEBE = { ...SEM_FONE, altura: .34, cabecao: 1.75, roupa: { tipo: 'pijama', cor: '#fff2c8', manga: 'longa', punho: '#c04dff', calca: '#fff2c8', pes: 'meia', corPes: '#fff2c8' } };
export const MENINO = { ...SEM_FONE, altura: .62, cabecao: 1.38, roupa: { tipo: 'moletom', cor: '#f2b21e', punho: '#c98a1c', barra: '#c98a1c', calca: '#3a4f86', pes: 'tenis', corPes: '#d65cff' } };
const FONES = ['#e0483a', '#2f9ac4', '#f2b21e', '#4fae6a', '#f4efff', '#e86aa0', '#ff8a2a'];
export const comFone = n => ({ ...aluno(n), boina: null, fone: FONES[n % FONES.length], foneLuz: '#2a1838' });
export const varios = (S, n, f) => Array.from({ length: n }, (_, i) => { const x = f(i); S.cena.add(x); return x; });
/** clarao roxo na tela inteira: junta no pos. t desde o relampago */
export const lampejo = (t, f = 1) => { if (t < 0 || t > .55) return {}; const k = t < .05 ? 1 : t < .09 ? .25 : t < .15 ? .8 : .55 * Math.pow(1 - (t - .15) / .40, 2); return { clarao: [.80, .42, 1, k * f * .85], brilho: 1 + k * .4 }; };
/** quanto o relampago ilumina (0..1) no tempo t depois dele: pisca, apaga, acende e morre */
export const pisca = t => t < 0 || t > .6 ? 0 : t < .06 ? 1 : t < .10 ? .2 : t < .20 ? .95 : .7 * Math.pow(1 - (t - .20) / .40, 2);
export const boca = (T, f = 1) => (Math.sin(T * 17) * .5 + .5) * f;
/** ajusta o cenario para noite de tempestade */
export const noite = (S, k = .55, cor = '#8f86d8') => { S.sol.color.set(cor); S.sol0 = S.sol0 ?? S.sol.intensity; S.hemi0 = S.hemi0 ?? S.hemi.intensity; S.sol.intensity = S.sol0 * k; S.hemi.intensity = S.hemi0 * k * 1.1; };
/** a nuvem particular do Ravi: anda sempre meio metro acima da cabeca dele, com raiozinho e trovoada por dentro */
export function nuvenzinha(S, n = 15) {
  const nv = F.nuvens(n, '#8a78c0', { sombra: '#43307c', borda: '#1a0c34', s: 7, grossa: .05 }), rs = [0, 1].map(() => F.raio('#c04dff', 2, '#2a0a5a')), q = F.clarao('#c04dff', .9, 1); S.cena.add(nv, q, ...rs); const ps = Array.from({ length: n }, (_, i) => { const a = i / n * TAU * 2.4; return [Math.cos(a) * (.16 + acaso(i) * .30), Math.abs(Math.sin(i * 1.9)) * .16, Math.sin(a) * .16, .13 + acaso(i + 4) * .11]; });
  return { poe(x, y, z, T, cam, k = 1, bravo = 0) { nv.userData.poe(i => { const [a, b, c, r] = ps[i]; return [x + a * k * (1 + bravo * .5) + onda1(T * .6, i) * .02, y + b * k + Math.sin(T * 2 + i) * .012, z + c * k, r * k * (1 + bravo * .5), .17, i * 1.7, T * .1]; }, 1, bravo * .3); q.position.set(x, y, z - .1); const g = Math.floor(T * 8), on = acaso(g * 1.3) < .35 + bravo * .5; q.userData.forca(k * (on ? .55 : .15)); rs.forEach((r, i) => { r.visible = on && acaso(g + i * 3) < .7 && k > .3; if (r.visible) r.userData.anima([x + (acaso(g + i) - .5) * .5 * k, y - .02, z + .05], [x + (acaso(g + i + 5) - .5) * .7 * k, y - .26 * k, z + .08], cam, T, { larg: .020 * k, f: 2, torto: .5, semente: i }); }); } };
}
/** o Ravi com o abafador no lugar pedido */
export const ravi = (S, o = {}) => { const a = ator(S, 'ravi', o); a.fone = onde => { a.c.foneOnde = onde ? 'pescoco' : null; }; return a; };
