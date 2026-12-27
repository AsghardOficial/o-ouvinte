// Ajudantes de direcao: camera unica, atores com a luz do cenario, buraco negro na tela, planos encadeados.
import { THREE, W, H, lim, mix, passo, naTela, camera, PI, onda1, acaso } from './nucleo.js';
import { Personagem, ELENCO, aluno, pose } from './personagem.js';
import * as F from './efeitos.js';
export const cam = new THREE.PerspectiveCamera(40, W / H, .05, 400);
/** cria o ator dentro do cenario ja com a luz dele. nome do elenco ou numero de figurante */
export function ator(S, quem, o = {}) { const c = typeof quem === 'number' ? aluno(quem) : quem.pele ? quem : ELENCO[quem]; const a = new Personagem({ ...c, ...(o.muda || {}) }, o); const L = { ...S.L, ...(o.luz || {}) }; a.luz({ ...L, ambF: (L.ambF ?? 1) * .80, luzF: (L.luzF ?? 1) * 1.34 }); if (S.cena.fog) a.luz({ nev: ['#' + S.cena.fog.color.getHexString(), S.cena.fog.density] }); S.cena.add(a.obj); if (o.pose) a.posa(o.pose, 0); if (o.em) a.em(...o.em); return a; }
/** lente gravitacional num ponto do mundo. raio em metros. nucleo 0 = so distorce */
export function lente(p, raio, o = {}) { const q = naTela(p, cam); const v = new THREE.Vector3(...(Array.isArray(p) ? p : [p.x, p.y, p.z])).applyMatrix4(cam.matrixWorldInverse); return { x: q[0], y: q[1], r: v.z < 0 ? Math.max(raio, 1e-4) * cam.projectionMatrix.elements[0] * .5 / -v.z : 0, f: 1, nucleo: 1, ...o }; }
export const vai = o => { camera(cam, o); return cam; };
export const tela2 = p => naTela(p, cam);
/** encadeia: cada plano vai ate o comeco do proximo */
export function sequencia(ls, fim) { ls.sort((a, b) => a[1] - b[1]); return ls.map(([id, ini, cria], i) => ({ id, ini, fim: ls[i + 1]?.[1] ?? fim, cria })); }
export const tempos = tempo => { const m = Object.fromEntries(tempo.falas.map(f => [f.id, f])); return (id, i = 0) => i === 'fim' ? m[id].fim : m[id].pedacos[i].ini; };
/** gente conversando: figurantes parados com respiro */
export function vivo(t, s) { return { y: 0, tronco: onda1(t * .8, s) * 1.5, cab: { incl: onda1(t * .7, s + 4) * 4 } }; }
