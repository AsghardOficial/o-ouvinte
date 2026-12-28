// O poder do trovao roxo: a luz chega na hora, o som vem andando. Relampago, tempestade, frente de som visivel, cidade que acorda e contagem.
import { THREE, W, H, lim, mix, passo, sai, molaSai, acaso, sorteio, TAU, PI } from './nucleo.js';
import * as F from './efeitos.js'; import * as T from './texturas.js';
export const ROXO = '#c04dff', CLARO = '#eac2ff', FUNDO = '#2a0a5a', BRASA = ['#5a14c8', '#c04dff', '#f3d2ff'];
/** relampago roxo com miolo branco */
export const raio = (galhos = 4) => F.raio(ROXO, galhos, FUNDO);
export const eletrico = (a, n = 5) => F.eletrico(a, n, ROXO, FUNDO);

/** relampagos caindo do ceu. lista = [{x, z, t, y, dur}]; cada um acende, pisca duas vezes e some. devolve quanto o ceu esta aceso (0..1) */
export function chuvaDeRaios(S, lista, { y = 17, larg = .16, marcas = true } = {}) {
  const N = 6, rs = Array.from({ length: N }, () => { const r = raio(5), q = F.clarao(ROXO, 2.2, 1), b = F.clarao('#ffffff', .7, 1), fa = F.faiscas(34, '#e6a8ff', 5, 3); S.cena.add(r, q, b, fa); return { r, q, b, fa }; });
  const ms = marcas ? lista.map((l, i) => { const m = F.racha(.9, '#1b0d24', i + 3, ROXO); m.position.set(l.x, .04, l.z); S.cena.add(m); return m; }) : [], fu = marcas ? lista.slice(0, 14).map((l, i) => { const f = F.fumaca(9, '#6a5a86', i + 2); f.position.set(l.x, .02, l.z); S.cena.add(f); return f; }) : [], luz = F.luzFx(S.cena, ROXO, 26);
  return (t, cam, k = 1) => {
    let aceso = 0, forte = null; const vivos = lista.map((l, i) => ({ l, i, v: t - l.t, d: l.dur || .30 })).filter(o => o.v >= 0 && o.v < Math.max(o.d, .6));
    rs.forEach((o, j) => { const p = vivos.find(z => z.i % N === j), on = !!p; o.r.visible = o.q.visible = o.b.visible = o.fa.visible = on; if (!on) return; const { l, v, d, i } = p, pi = v < d ? (v < .07 ? 1 : v < .10 ? .25 : v < .18 ? .9 : .55 * (1 - (v - .18) / Math.max(.01, d - .18))) : 0; if (pi > aceso) { aceso = pi; forte = l; } const al = l.y ?? 0; o.r.visible = pi > .03; if (o.r.visible) o.r.userData.anima([l.x + (acaso(i * 3 + 1) - .5) * 5, y, l.z - 1.5 * acaso(i + 8)], [l.x, al, l.z], cam, Math.floor(v * 24) / 24 + i, { larg: larg * (1.1 + pi * .7), f: 3.4 * pi * k, torto: .30, semente: i }); o.q.position.set(l.x, al + .5, l.z); o.q.userData.forca(1.0 * pi * k); o.b.position.set(l.x, al + .15, l.z); o.b.userData.forca(1.5 * pi * k); o.fa.position.set(l.x, al + .05, l.z); o.fa.userData.anima(v, 1.6); });
    ms.forEach((m, i) => { const v = t - lista[i].t; m.visible = v >= 0; if (v >= 0) m.userData.anima(sai(v / .12), .4 + 1.6 * Math.exp(-v * 2), t); }); fu.forEach((f, i) => f.userData.anima((t - lista[i].t) / 1.5, .5, .9, .34, .85));
    luz.userData.poe(forte ? forte.x : 0, 2.2, forte ? forte.z + .5 : 0, 60 * aceso * k); return aceso;
  };
}

/** teto de nuvem de tempestade girando, com relampagos por dentro */
export function tempestade(S, { y = 15, r = 15, n = 46, z = -4, c = '#5b4a86', cs = '#2a1d4e', s = 5, tam = 3.6 } = {}) {
  const nv = F.nuvens(n, c, { sombra: cs, borda: '#150a2c', s, grossa: .03 }), cl = Array.from({ length: 5 }, () => { const q = F.clarao(ROXO, 6, 1); S.cena.add(q); return q; }), rd = sorteio(s), ps = Array.from({ length: n }, () => [rd() * TAU, Math.sqrt(rd()), rd(), rd()]); S.cena.add(nv);
  return { nv, anima(T, k = 1, flash = 0) { nv.visible = k > .01; const fl = Math.max(flash, 0); if (nv.visible) nv.userData.poe(i => { const [a, q, h, m] = ps[i], an = a + T * .10 * (1.4 - q), R = r * (.15 + .95 * q) * mix(1.9, 1, k); return [Math.cos(an) * R, y + h * 2.6 + (1 - q) * 1.2 + (1 - k) * 9, z + Math.sin(an) * R * .8, tam * (.7 + m * .75) * Math.min(1, k * 1.5), .16 + .05 * Math.sin(T + i), i * 1.7, T * .05 * (m - .5)]; }, 1, fl * .85); cl.forEach((q, i) => { const g = Math.floor(T * 7 + i * 13), on = acaso(g * 1.7 + i) > .74 ? acaso(g + i * 5) : 0; q.position.set((acaso(g + i) - .5) * r * 1.5, y + .4, z + (acaso(g * 3 + i) - .5) * r); q.userData.forca(k * (on * .55 + fl * .5)); }); } };
}

/** o som, visivel: parede redonda de ar que cresce (r em metros), com aneis de compressao atras dela e po no chao */
export function frenteDeSom(S, { n = 4, x = 0, y = 0, z = 0, cor = CLARO, po = true, sc = '#cdbbe6' } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); S.cena.add(g); const cs = Array.from({ length: 2 }, () => F.cupula(cor)), an = Array.from({ length: n }, () => { const a = F.anel(cor); a.rotation.x = -PI / 2; return a; }), nv = po ? F.nuvens(40, sc, { s: 9 }) : null; g.add(...cs, ...an); if (nv) g.add(nv);
  return { g, anima(T, r, f = 1, passoR = 1.1) { g.visible = f > .01 && r > .02; if (!g.visible) return; cs.forEach((c, i) => c.userData.anima(T, r * (1 - i * .10), f * (i ? .35 : .85))); an.forEach((a, i) => { const q = r - i * passoR; a.position.y = .06 + i * .01; a.visible = q > .05; if (a.visible) a.userData.anima(q, f * (1.7 - i * .32), .035 + .10 / (1 + q)); }); if (nv) nv.userData.poe(i => { const a = i / 40 * TAU + acaso(i) * .2, q = r * (.97 - acaso(i + 5) * .06); return [Math.cos(a) * q, .10 + acaso(i + 2) * .35, Math.sin(a) * q, Math.min(.75, .12 + r * .07) * (.6 + acaso(i + 9) * .7), .22 + acaso(i + 4) * .25, i * 1.3, a]; }, .85 * Math.min(1, f)); } };
}
/** trem de ondas que sai das maos ou do chao e anda numa direcao: aneis em pe, um atras do outro */
export function feixeDeSom(S, { n = 9, cor = CLARO } = {}) {
  const an = Array.from({ length: n }, () => { const a = F.anel(cor); S.cena.add(a); return a; });
  return { anima(t, de, para, { r0 = .3, r1 = 2.2, vel = 2.2, f = 1, dur = 9 } = {}) { const A = new THREE.Vector3(...de), B = new THREE.Vector3(...para), d = B.clone().sub(A); an.forEach((a, i) => { const k = ((t * vel - i) / n % 1 + 1) % 1, on = t > 0 && t * vel - i > 0 && t < dur; a.visible = on; if (!on) return; a.position.copy(A).addScaledVector(d, k); a.lookAt(B.x + d.x, B.y + d.y, B.z + d.z); a.userData.anima(mix(r0, r1, k), f * 1.5 * Math.sin(Math.min(1, k * 1.25) * PI) + .01, .05); }); } };
}

/** cidade: todas as janelas acesas (para trocar no predio quando o som passa) */
const janelas = () => T.memo('janelasAcesas', () => { const [c, g] = T.tela(256, 512), R = sorteio(77); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const x = i * 64 + 14, y = j * 64 + 12; g.fillStyle = ['#ffd873', '#ffb95a', '#fff0b8', '#ffe08a'][Math.floor(R() * 4)]; g.fillRect(x, y, 36, 38); g.fillStyle = '#17102b'; g.fillRect(x + 16, y, 4, 38); if (R() < .45) { g.fillStyle = '#2a1838'; g.beginPath(); g.arc(x + 10 + R() * 16, y + 24, 7, 0, TAU); g.fill(); g.fillRect(x + 6 + R() * 8, y + 29, 18, 9); } } const t = T.textura(c); return t; });
/** r = ate onde o som ja chegou (metros, a partir do hospital); -1 = todo mundo dormindo */
export function janelasDaCidade(S, r, T0 = 0, roxo = 0) {
  S.predios.forEach((p, i) => { const m = p.material; if (!m.userData.map0) m.userData.map0 = m.map; const d = Math.hypot(p.position.x, p.position.z), on = r > d, v = on ? r - d : 0; m.emissiveMap = on ? janelas() : m.userData.map0; if (m.emissiveMap !== m.userData.ult) { m.userData.ult = m.emissiveMap; m.needsUpdate = true; } m.emissive.set('#ffffff'); m.emissiveIntensity = on ? .95 + .7 * Math.exp(-v * .10) : .07; m.color.set(on ? '#ffffff' : '#8d8bc0'); if (roxo > 0) { m.emissive.lerp(new THREE.Color(ROXO), roxo * .8); m.emissiveIntensity += roxo * .6; } p.scale.set(1 + (on ? Math.sin(v * 1.1) * .03 * Math.exp(-v * .15) : 0), 1 + (on ? Math.sin(v * 1.3) * .05 * Math.exp(-v * .12) : 0), 1); });
}
/** luz das lanternas dos carros piscando (alarme) */
export function alarmes(S, t, f = 1) { S.carros.forEach((c, i) => { const [x, y, z, r] = c.userData.casa, on = f > 0 && Math.sin(t * 17 + i * 2) > 0; if (!c.userData.pisca) { c.userData.pisca = [-1, 1].map(s => { const q = F.clarao('#ffb020', 1.3, 1); q.position.set(s * .6, .75, 1.95); c.add(q); return q; }); } c.userData.pisca.forEach(q => q.userData.forca(on ? .9 * f : 0)); c.position.set(x, y + Math.abs(Math.sin(t * 15 + i)) * .10 * f * Math.exp(-t * .5), z); c.rotation.set(0, r, Math.sin(t * 19 + i) * .02 * f); }); }

/** contagem grande no meio da tela: numero com aro que esvazia. t desde o comeco, passoS = segundos por numero */
export function contagem(g, t, { de = 3, passoS = 1, x = .5, y = .30, r = 150, cor = ROXO, rotulo } = {}) {
  const i = Math.floor(t / passoS), k = t / passoS - i; if (t < 0 || i >= de) return; const e = mix(1.55, 1, sai(lim(k / .18), 3)), a = lim(k / .06) * (1 - passo(.90, 1, k) * .6); g.save(); g.translate(W * x, H * y); g.globalAlpha = a; g.fillStyle = 'rgba(18,8,34,.62)'; g.beginPath(); g.arc(0, 0, r * 1.12, 0, TAU); g.fill(); g.lineWidth = r * .15; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(0, 0, r * .92, 0, TAU); g.stroke(); g.strokeStyle = cor; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * .92, -PI / 2, -PI / 2 + TAU * (1 - k)); g.stroke(); g.scale(e, e); g.font = `900 ${r * 1.25}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = r * .16; g.strokeStyle = 'rgba(18,8,30,.95)'; g.strokeText(String(de - i), 0, r * .07); g.fillStyle = '#fff'; g.fillText(String(de - i), 0, r * .07); g.restore();
  if (rotulo) { g.save(); g.font = `900 ${r * .30}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(18,8,30,.95)'; g.strokeText(rotulo, W * x, H * y + r * 1.45); g.fillStyle = CLARO; g.fillText(rotulo, W * x, H * y + r * 1.45); g.restore(); }
}
/** caixa de pesquisa digitando sozinha, com a resposta */
export function pesquisa(g, t, txt, resp, { y = .22 } = {}) {
  if (t < 0) return; const k = molaSai(lim(t / .22), 1.6), n = Math.floor(lim((t - .12) / .62) * txt.length), w = 900, h = 132; g.save(); g.translate(W / 2, H * y); g.scale(k, k); g.fillStyle = 'rgba(16,6,30,.45)'; g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 10, w, h, 66); g.fill(); g.fillStyle = '#fffdf8'; g.strokeStyle = '#17102b'; g.lineWidth = 9; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 66); g.fill(); g.stroke(); g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.arc(-w / 2 + 74, -6, 25, 0, TAU); g.moveTo(-w / 2 + 92, 14); g.lineTo(-w / 2 + 112, 34); g.stroke(); g.font = '800 58px Nunito'; g.textBaseline = 'middle'; g.fillStyle = '#2a1f4a'; g.fillText(txt.slice(0, n) + (Math.sin(t * 16) > 0 ? '|' : ''), -w / 2 + 142, 4);
  const q = molaSai(lim((t - .80) / .20), 2.2); if (q > 0) { g.translate(0, 142); g.scale(q, q); g.fillStyle = '#2fae5a'; g.strokeStyle = '#17102b'; g.lineWidth = 9; g.beginPath(); g.roundRect(-190, -52, 380, 104, 52); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 62px Nunito'; g.fillText(resp, 0, 4); } g.restore();
}
/** BUM desenhado, rachado e tremendo. p em uv */
export function bum(g, t, { txt = 'BUM!', x = .5, y = .42, tam = 330, cor = '#ffffff', cor2 = '#8a1fe0', dura = .8, ang = -.08 } = {}) {
  if (t < 0 || t > dura) return; const e = mix(1.45, 1, sai(lim(t / .10), 3)) * (1 + t * .10), a = 1 - passo(dura - .18, dura, t), j = Math.exp(-t * 5) * 26; g.save(); g.globalAlpha = a; g.translate(W * x + Math.sin(t * 90) * j, H * y + Math.cos(t * 77) * j); g.rotate(ang); g.scale(e, e); g.font = `italic 900 ${tam}px Nunito`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const w = g.measureText(txt).width; if (w > W * .92) g.scale(W * .92 / w, W * .92 / w); g.lineWidth = tam * .24; g.strokeStyle = '#150727'; g.strokeText(txt, 0, 0); g.lineWidth = tam * .13; g.strokeStyle = cor2; g.strokeText(txt, 0, 0); const q = g.createLinearGradient(0, -tam * .4, 0, tam * .4); q.addColorStop(0, '#ffffff'); q.addColorStop(.55, cor); q.addColorStop(1, '#e3a4ff'); g.fillStyle = q; g.fillText(txt, 0, 0); g.restore();
}
