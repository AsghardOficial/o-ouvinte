// O que todas as partes do Elevador usam: montar plano, camera curta, poses prontas, coisa na mao, letreiros.
import { THREE, lim, mix, passo, sai, molaSai, onda1, acaso, sorteio, PI, TAU, W, H } from '/motor/nucleo.js';
import * as C from '/motor/cenarios.js'; import { aluno, pose } from '/motor/personagem.js'; import { ator, vai } from '/motor/direcao.js';
const { sin, cos, abs, max, min, floor } = Math;
export const V = (x, y, z) => new THREE.Vector3(x, y, z), boca = (T, f = 1) => (sin(T * 17) * .5 + .5) * f, G = PI / 180, OURO = '#ffd48a';
/** monta um plano. f(t, T, D, k) devolve { c: camera, vira: [atores que olham a camera], foco: ponto nitido, pos, hud, sl: sem legenda, depois(cam) } */
export const monta = (S, f) => ({ cena: S.cena, quadro(t, T, D) { const r = f(t, T, D, t / D), c = vai({ t: T, fov: 45, ...r.c }); S.anima?.(T, c); for (const a of r.vira || []) a.encara(c, a.inclina || 0); r.depois?.(c); let pos = r.pos; if (r.foco) { const q = typeof r.foco === 'function' ? r.foco() : r.foco, z = V(...(Array.isArray(q) ? q : [q.x, q.y, q.z])).applyMatrix4(c.matrixWorldInverse); pos = { foca: .4, ...pos, foco: max(.1, -z.z) }; } return { cam: c, pos, hud: r.hud, semLegenda: r.sl }; } });
/** camera que vai de um ponto ao outro: cm(k, [p0, p1], [a0, a1], fov, [rola0, rola1], extra) */
export const cm = (k, p, a, fov = 45, r = [0, 0], o = {}) => { const m = (q, z) => q[1] ? q[0].map((v, i) => mix(v, q[1][i], z)) : q[0], z = o.suave === undefined ? sai(k, 1.5) : o.suave; delete o.suave; return { p: m(p, z), a: m(a, z), fov: Array.isArray(fov) ? mix(fov[0], fov[1], z) : fov, rola: mix(r[0], r[1], k), ...o }; };
export const loc = c => { c.updateMatrixWorld(true); return (x, y, z = 0) => c.localToWorld(V(x, y, z)).toArray(); };
/** ponto na casa de um elevador (anda junto com ela) */
export const na = e => e.userData.em;
const RUA = ['#d9603a', '#3a8f8a', '#8a5ac0', '#c8703a', '#c8486a', '#3f78c0', '#6a9a3a', '#b0503a'];
/** gente da cidade. sem fita amarela: essa e so da Rosa */
export const GENTE = i => { const a = aluno(i * 13 + 5); return { ...a, elemento: null, boina: null, cabelo: { ...a.cabelo, laco: ['#e8506a', '#62d8f5', '#fff1e0'][i % 3] }, altura: .98 + acaso(i * 3) * .16, roupa: { ...a.roupa, tipo: i % 3 === 1 ? 'prof' : 'moletom', cor: RUA[i % 8], saia: i % 3 === 1 && i % 2 ? RUA[(i + 3) % 8] : undefined, punho: RUA[(i + 5) % 8], barra: RUA[(i + 5) % 8], calca: ['#3a3f66', '#4a3a34', '#5a4a3a', '#2f3a4a'][i % 4], faixa: false, escudo: false } }; };
export const turma = (S, ls) => ls.map(([q, x, z, y = 0], i) => { const a = ator(S, typeof q === 'number' ? GENTE(q) : q); a.lug = [x, y, z]; a.i = i; a.em(x, y, z); return a; });
export const naMao = (o, a, lado = 'maoD', d = [0, 0, .03]) => { const h = a.ponto(lado), q = V(...d).applyQuaternion(a.obj.quaternion); o.position.set(h.x + q.x, h.y + q.y, h.z + q.z); return o; };
export const entreMaos = (o, a, { sobe = .12, frente = .07, vira = 0, inc = 0 } = {}) => { const e = a.ponto('maoE'), d = a.ponto('maoD'), q = V(0, sobe, frente).applyQuaternion(a.obj.quaternion); o.position.set((e.x + d.x) / 2 + q.x, (e.y + d.y) / 2 + q.y, (e.z + d.z) / 2 + q.z); o.rotation.set(inc, a.obj.rotation.y + vira, 0, 'YXZ'); return o; };
/** poses prontas; junte com pose(X.algo, {...}) */
export const X = {
  acena: T => ({ maoD: [.34, .34 + .03 * sin(T * 9)], tipoD: 'aberta', angD: 14 * sin(T * 11), bracoSobre: 1 }), braços: { maoE: [-.50, .42], maoD: [.50, .42], tipoE: 'aberta', tipoD: 'aberta' }, cintura: { maoE: [-.24, -.30], maoD: [.24, -.30], tipoE: 'punho', tipoD: 'punho', dobraE: -1, dobraD: 1 },
  segura: { maoE: [-.16, -.20], maoD: [.16, -.20], tipoE: 'segura', tipoD: 'segura', bracoSobre: 1 }, grita: { maoE: [-.15, .13], maoD: [.15, .13], tipoE: 'palma', tipoD: 'palma', bracoSobre: 1, boca: 'grito', abre: .9, olho: 'apertado' }, juntas: { maoE: [-.05, -.24], maoD: [.05, -.24], tipoE: 'segura', tipoD: 'segura', bracoSobre: 1 },
  peito: { maoE: [-.10, -.12], maoD: [.09, -.10], tipoE: 'palma', tipoD: 'palma', bracoSobre: 1 }, feliz: { olho: 'feliz', boca: 'riso', abre: .7, sobr: { alt: .4 } }, bravo: { olho: 'bravo', boca: 'dentes', sobr: { ang: -.9 } }, susto: { olho: 'susto', boca: 'o', abre: .6, sobr: { alt: .7, ang: .3 } }, triste: { olho: 'triste', boca: 'triste', sobr: { alt: .1, ang: .9 } }, calmo: { olho: 'normal', boca: 'sorriso', sobr: { alt: .1 } }, metido: { olho: 'preguica', boca: 'meio', sobr: { alt: .3, ang: -.3 }, cab: { sobe: .16, incl: -5 } },
};
/** palavra solta na tela que entra com mola e some */
export const grito = (g, txt, x, y, t, dura, tam = 150, cor = '#fff3a8', ang = -.06) => { if (t < 0 || t > dura) return; const e = molaSai(lim(t / .16), 2.6) * (1 - passo(dura - .12, dura, t)); g.save(); g.translate(x, y); g.rotate(ang); g.scale(e, e); g.font = `italic 900 ${tam}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = 'rgba(18,8,30,.95)'; g.strokeText(txt, 0, 0); g.fillStyle = cor; g.fillText(txt, 0, 0); g.restore(); };
/** etiqueta de altura: "▲ 1 METRO" com caixa de latao. x, y em pixels */
export const etiqueta = (g, txt, x, y, t, dura = 9, tam = 92, sobe = 1) => { if (t < 0 || t > dura) return; const e = molaSai(lim(t / .20), 2.2) * (1 - passo(dura - .14, dura, t)); g.save(); g.translate(x, y - (1 - lim(t / .2)) * -70 * sobe); g.scale(e, e); g.font = `900 ${tam}px Nunito`; const w = g.measureText(txt).width, s = tam * .52, L = w + s * 1.7 + tam * .9, a = tam * .78; g.beginPath(); g.roundRect(-L / 2, -a, L, a * 2, a * .55); g.fillStyle = 'rgba(24,10,36,.92)'; g.fill(); g.lineWidth = tam * .085; g.strokeStyle = '#e8b44a'; g.stroke(); g.fillStyle = sobe > 0 ? '#ffb52e' : '#7fd0ff'; const X0 = -L / 2 + tam * .45 + s / 2; g.save(); g.translate(X0, 0); g.scale(1, sobe); g.beginPath(); g.moveTo(0, -s * .72); g.lineTo(s * .62, 0); g.lineTo(s * .25, 0); g.lineTo(s * .25, s * .66); g.lineTo(-s * .25, s * .66); g.lineTo(-s * .25, 0); g.lineTo(-s * .62, 0); g.closePath(); g.fill(); g.restore(); g.fillStyle = '#fff6df'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(txt, X0 + s * .62 + tam * .28, tam * .05); g.restore(); };
/** solavanco da casa que sobe de repente: 0 -> 1 com passagem e volta */
export const pulo = (t, d = .28, f = .16) => t <= 0 ? 0 : t < d ? sai(t / d, 2) * (1 + f) - f * (t / d) ** 6 : 1 + f * .5 * Math.exp(-(t - d) * 9) * sin((t - d) * 32);
/** Sentado no banco ou na beira da casa */
export const SENTA = { y: -.40, peE: [-.10, .0], peD: [.10, .0], senta: .85, maoE: [-.10, -.36], maoD: [.10, -.36], bracoSobre: 1, tipoE: 'relax', tipoD: 'relax' };
/** gira a pessoa em volta do proprio meio (cambalhota): centro do corpo em x, y, z */
export const gira = (a, x, y, z, ang, h = .80) => { a.inclina = ang; a.em(x + sin(ang) * h, y - cos(ang) * h, z); return a; };
/** moita redonda */
export const moita = (e = 1, s = 1, cor = '#4f9a3f') => { const g = new THREE.Group(), m = C.lam(cor), r = sorteio(s); for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1, q = .30 + r() * .14 - u * u * .10; C.bola(g, q, m, u * .72, q * .72 + r() * .10, (r() - .5) * .34, [1, .92, .9]); } g.scale.setScalar(e); return g; };
/** cadeira simples de madeira, de frente para +z */
export const cadeira = (cor = '#c8824a') => { const g = new THREE.Group(), m = C.lam(cor); C.bloco(g, .46, .06, .44, m, 0, .46, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) C.bloco(g, .05, b < 0 ? .98 : .46, .05, m, a * .19, b < 0 ? .49 : .23, b * .18); for (const y of [.66, .84]) C.bloco(g, .40, .08, .035, m, 0, y, -.18); return g; };
/** fala escrita num balaozinho: usada pouco */
export const linhasVel = (g, f, y = .5, cor = '255,248,232') => { if (f < .01) return; g.save(); g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const q = H * (y - .28 + acaso(i * 3) * .56), l = W * (.10 + acaso(i * 7) * .28), x = acaso(i * 11 + floor(f * 40)) * W; g.globalAlpha = f * (.25 + acaso(i) * .45); g.strokeStyle = `rgb(${cor})`; g.lineWidth = 3 + acaso(i * 5) * 6; g.beginPath(); g.moveTo(x - l / 2, q); g.lineTo(x + l / 2, q); g.stroke(); } g.restore(); };
void onda1; void sorteio; void TAU; void W; void H; void C; void floor; void min; void cos; void abs;
export { pose };
