// O que todas as partes usam: o Ravi em cada idade, a turma de abafador e as cores do trovao.
import { THREE, lim, mix, passo, sai, onda1, acaso, PI, TAU } from '/motor/nucleo.js';
import * as F from '/motor/efeitos.js'; import * as Q from '/motor/trovao.js'; import { ELENCO, aluno, pose } from '/motor/personagem.js'; import { ator, vivo } from '/motor/direcao.js';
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

/** chuva em riscos: caixa cx em volta do ponto pedido */
export function chuva(S, { n = 260, cx = [26, 22, 18], comp = .9, larg = .03, vel = 20, c = '#a9b4ff', f = .45, vento = .10, s = 1 } = {}) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(larg, comp), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: f, depthWrite: false, side: THREE.DoubleSide, fog: false }), n), o = new THREE.Object3D(); m.frustumCulled = false; S.cena.add(m);
  return (T, em, k = 1) => { m.visible = k > .01; m.material.opacity = f * k; const [X, Y, Z] = Array.isArray(em) ? em : [em.x, em.y, em.z]; for (let i = 0; i < n; i++) { const y = ((acaso(i * 3 + s) * cx[1] - T * vel * (.85 + acaso(i + 40) * .3)) % cx[1] + cx[1]) % cx[1]; o.position.set(X + (acaso(i * 5 + s) - .5) * cx[0] - (y - cx[1] / 2) * vento, Y + y - cx[1] / 2, Z + (acaso(i * 7 + s) - .5) * cx[2]); o.rotation.set(0, 0, -vento); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
}
const corA = new THREE.Color();
/** a rede eletrica da cidade: predio(i, p) diz quanto cada predio esta aceso (0..1); hosp, rua = hospital e postes; roxo pinta a luz */
export function rede(S) {
  const cz = S.hosp.userData.cruz.parent, vm = cz.children.find(x => x.material && !x.isSprite).material, vc = vm.color.clone(), pl = S.hosp.children.find(x => Math.abs(x.position.y - 9.95) < .01 && x.position.z > 3); Q.janelasDaCidade(S, 1e5, 0);
  return ({ predio = () => 1, hosp = 1, rua = 1, roxo = 0, T = 0, hospRoxo = roxo } = {}) => {
    S.predios.forEach((p, i) => { const k = predio(i, p), m = p.material; m.emissive.set('#ffffff'); if (roxo) m.emissive.lerp(corA.set(Q.ROXO), roxo * .75); m.emissiveIntensity = k * (1 + roxo * .7); m.color.set('#34315f').lerp(corA.set('#ffffff'), k); p.scale.set(1, 1, 1); });
    S.hosp.userData.vidros.forEach((v, i) => v.material.color.set('#ffd684').lerp(corA.set('#dc9cff'), hospRoxo).multiplyScalar(.05 + 1.75 * (typeof hosp === 'function' ? hosp(i) : hosp))); const h = typeof hosp === 'function' ? hosp(0) : hosp; vm.color.copy(vc).multiplyScalar(.12 + .88 * h); S.hosp.userData.cruz.userData.forca(.5 * h); pl.material.color.setScalar(.16 + 1.1 * h); S.postes.forEach((p, i) => p.userData.forca(typeof rua === 'function' ? rua(i) : rua)); };
}
/** letreiro da bateria do bebe. k = carga (0..1) */
export function bateria(g, k, txt, t, { y = .155, W = 1080, H = 1920 } = {}) {
  if (t < 0) return; const e = Math.min(1, t / .18), r = k < .35, pi = r ? .65 + .35 * Math.sin(t * 13) : 1, c = r ? '#ff4a5e' : k > .95 ? '#5affa0' : Q.ROXO; g.save(); g.globalAlpha = e; g.translate(W / 2, H * y); g.scale(1.25 - .25 * e, 1.25 - .25 * e); g.fillStyle = 'rgba(16,7,32,.80)'; g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 6; g.beginPath(); g.roundRect(-390, -92, 780, 184, 40); g.fill(); g.stroke();
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '900 46px Nunito'; g.fillStyle = '#efe2ff'; g.fillText('BATERIA DO BEBÊ', -86, -40); g.font = '900 84px Nunito'; g.fillStyle = c; g.globalAlpha = e * pi; g.fillText(txt, -86, 34); g.globalAlpha = e;
  g.lineWidth = 11; g.strokeStyle = '#f6efff'; g.beginPath(); g.roundRect(-350, -52, 210, 104, 20); g.stroke(); g.fillStyle = '#f6efff'; g.beginPath(); g.roundRect(-134, -22, 18, 44, 7); g.fill(); g.globalAlpha = e * pi; g.fillStyle = c; g.beginPath(); g.roundRect(-336, -38, Math.max(14, 182 * k), 76, 10); g.fill(); g.restore();
}
