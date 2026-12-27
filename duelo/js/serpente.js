// A SERPENTE-PINCEL: a fera que Breu desenha no ceu de papel. Primeiro e so um traco chato; quando o olho e pintado, ganha
// corpo. O roteiro e o cenario usam a mesma conta (Serpe), entao os lutadores conseguem correr nas costas dela.
import * as THREE from './lib/three.js';
import { G } from './ruido.js';
import { criarMalha } from './modelo.js';
import { matRuido } from './cenarios/util.js';

export const COMP = 27;                                  // comprimento do corpo, em metros
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), pr = (x) => x < 0 ? 0 : x > 1 ? 1 : x, liso = (a, b, x) => { x = pr((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mis = (a, b, k) => a + (b - a) * k;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), CIMA = V(0, 1, 0);

export class Serpe {
  // pts: pontos do caminho; ato: de onde vem as trilhas serpS (metros andados), serpOnda, serpRola, serpVida, serpBojo [u, forca]
  constructor(ato, pts) {
    this.ato = ato; const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), n = (pts.length - 1) * 26; this.P = Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n)); this.A = [0]; for (let i = 1; i <= n; i++) this.A.push(this.A[i - 1] + this.P[i].distanceTo(this.P[i - 1])); this.total = this.A[n];
    this.marcos = pts.map((_, i) => this.A[i * 26]);      // quantos metros ate cada ponto
  }
  v(k, t, d = 0) { const r = this.ato.tr[k]; return r ? r.val(t) : d; }
  em(s, o) { const A = this.A, P = this.P, n = A.length - 1; if (s <= 0) return o.copy(P[0]); if (s >= A[n]) return o.copy(P[n]); let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= s) a = m; else b = m; } return o.lerpVectors(P[a], P[b], (s - A[a]) / (A[b] - A[a])); }
  centro(t, u, o) {
    const S = this.v('serpS', t) - u, on = this.v('serpOnda', t, 0); this.em(S, o); if (!on) return o;
    this.em(S + .4, a3); this.em(S - .4, a4); a3.sub(a4); const h = Math.hypot(a3.x, a3.z) || 1, k = on * liso(-1, 9, u), w = Math.sin(u * .60 - t * 5.4) * k * .85; o.x += a3.z / h * w; o.z -= a3.x / h * w; o.y += Math.sin(u * .47 - t * 4.1 + 1) * k * .30; return o;
  }
  // moldura: c centro, T para a frente, U para cima, X para a esquerda dela
  quadro(t, u, q = { c: V(), T: V(), U: V(), X: V() }) {
    this.centro(t, u, q.c); this.centro(t, u - .3, a1); this.centro(t, u + .3, a2); q.T.subVectors(a1, a2); if (q.T.lengthSq() < 1e-8) { this.em(.6, a1); this.em(0, a2); q.T.subVectors(a1, a2); } q.T.normalize();
    q.X.crossVectors(CIMA, q.T); if (q.X.lengthSq() < 1e-4) q.X.set(1, 0, 0); q.X.normalize(); q.U.crossVectors(q.T, q.X); const r = this.v('serpRola', t - Math.max(0, u) * .035, 0) * Math.PI / 180;
    if (r) { const c = Math.cos(r), s = Math.sin(r); a1.copy(q.X); q.X.multiplyScalar(c).addScaledVector(q.U, s); q.U.multiplyScalar(c).addScaledVector(a1, -s); } return q;
  }
  // cabeca: segue o caminho e pode virar para um ponto (trilha serpMira [x,y,z,quanto])
  cabeca(t) { const q = this.quadro(t, 0), m = this.v('serpMira', t, 0); if (m && m[3] > 0) { a1.set(m[0], m[1], m[2]).sub(q.c).normalize(); q.T.lerp(a1, m[3]).normalize(); q.X.crossVectors(q.U, q.T).normalize(); q.U.crossVectors(q.T, q.X); } return q; }
  olho(t, lado, o = V()) { const q = this.cabeca(t); return o.copy(q.c).addScaledVector(q.X, .74 * lado).addScaledVector(q.U, .24).addScaledVector(q.T, 1.06); }
  raio(u) { const x = u / COMP; if (x >= 1) return 0; return (mis(.60, .86, liso(0, .15, x)) * (1 - .90 * liso(.24, .90, x)) + .24 * Math.exp(-(((x - .955) / .020) ** 2))) * Math.sqrt(1 - liso(.955, 1, x)); }
  // ponto em cima das costas (ou da cabeca, com u negativo)
  dorso(t, u, alt = 0, lado = 0) { const q = u < .4 ? this.cabeca(t) : this.quadro(t, u), h = u < .4 ? mis(.46, .30, pr((-u - .9) / 1.1)) : this.raio(u) * .90; q.c.addScaledVector(q.U, h + alt).addScaledVector(q.X, lado); if (u < 0) q.c.addScaledVector(q.T, -u); return q; }
}

const INK = 'uniform float uRacha, uLuzU, uLuz, uSolta, uCru, uCruC;';
const RACHA = `float cz = texture(uR3, W * .42).r * .6 + texture(uR3, W * 1.3 + .4).g * .4, ra = 1. - smoothstep(.0, .030, abs(cz - .5)); brilho += vec3(3.4, 1.5, .28) * (ra * uRacha * 1.6);
  if (uSolta > 0. && texture(uR3, W * .55 + .2).r * .7 + texture(uR3, W * 1.9).b * .3 < uSolta * .95) discard;`;

export class Fera {
  constructor(modelo, leve) {
    this.g = new THREE.Group(); this.NS = leve ? 190 : 330; this.NR = leve ? 12 : 20; const NS = this.NS, NR = this.NR, u = this.u = { uRacha: { value: 0 }, uLuzU: { value: 0 }, uLuz: { value: 0 }, uSolta: { value: 0 }, uCru: { value: 0 }, uCruC: { value: 0 } };
    this.U = Array.from({ length: NS + 1 }, (_, i) => { const x = i / NS; return COMP * (x * .75 + .25 * x * x); }); this.Q = this.U.map(() => ({ c: V(), T: V(), U: V(), X: V() }));
    const grade = (n, m, mat, som) => { const g = new THREE.BufferGeometry(), N = (n + 1) * (m + 1), I = []; for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * s), s)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(I); for (const k of ['position', 'normal']) g.attributes[k].usage = THREE.DynamicDrawUsage; const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.castShadow = som; o.receiveShadow = true; this.g.add(o); return o; };
    // pele: tinta escura com fios de papel aparecendo (pincel seco), barriga clara em placas e um risco de vermelhao no flanco
    const pele = matRuido({ cor: '#120d1b', asp: .46, chave: 'serpele', side: THREE.DoubleSide, u, decl: INK, frag: `float v = abs(vU.y * 2. - 1.), s = texture(uR2, vec2(vU.x * .055, vU.y * 3.1)).g * .62 + texture(uR2, vec2(vU.x * .16 + .3, vU.y * 7.7)).g * .38; float dv = fwidth(vU.x);
      base = mix(base, vec3(.60, .55, .70), smoothstep(.60, .74, s) * .80 * smoothstep(.0, .25, v) * (1. - uCru)); asp = mix(.72, 1., uCru); base *= 1. - .9 * uCru; float ba = smoothstep(.24, .10, v) * (1. - uCru); float pl = smoothstep(.10, .20, abs(fract(vU.x * 2.6) - .5) + dv); base = mix(base, vec3(.80, .74, .70) * mix(.10, 1., pl), ba);
      base = mix(base, vec3(.62, .035, .020), (1. - smoothstep(.018, .034, abs(v - .36 + .03 * sin(vU.x * 1.3)))) * (1. - uCru)); inc = gr(vec3(vU.x * .8, vU.y * 5., .3)) * .22; ${RACHA} float bo = exp(-pow((vU.x - uLuzU) / 1.35, 2.)) * uLuz; brilho += vec3(3.2, 1.35, .22) * bo * (.18 + 1.3 * ra + .5 * smoothstep(.45, .7, s));` });
    const nad = matRuido({ cor: '#0d0915', asp: .5, chave: 'sernad', side: THREE.DoubleSide, u, decl: INK, frag: `float s = texture(uR2, vec2(vU.x * .33 + vU.y * .10, vU.y * .30)).g; base = mix(base, vec3(.62, .040, .025), smoothstep(.62, 1., vU.y) * .85); base = mix(base, vec3(.55, .50, .66), smoothstep(.60, .74, s) * .5); asp = .8; float ner = linha(fract(vU.x * 3.) - .5, .035); base *= 1. - ner * .55; ${RACHA}` });
    this.corpo = grade(NS, NR, pele, true); this.crista = grade(NS, 3, nad, false); this.saia = [1, -1].map(() => grade(NS, 4, nad, false));
    for (const [o, m, f] of [[this.corpo, NR, j => j / NR], [this.crista, 3, j => j / 3], [this.saia[0], 4, j => j / 4], [this.saia[1], 4, j => j / 4]]) { const uv = o.geometry.attributes.uv; for (let i = 0; i <= NS; i++) for (let j = 0; j <= m; j++) uv.setXY(i * (m + 1) + j, this.U[i], f(j)); }
    // cabeca esculpida
    const mc = matRuido({ cor: '#ffffff', asp: .45, chave: 'sercab', u, declV: 'attribute vec4 aCor; attribute vec4 aMat; varying vec4 vCor; varying float vTi;', vert: 'vCor = aCor; vTi = aMat.x;', decl: INK + 'varying vec4 vCor; varying float vTi;', frag: `base = pow(vCor.rgb, vec3(2.2)) * mix(.22, 1., vCor.a); asp = vTi > 2.5 ? .3 : .42; inc = gr(W * 1.7) * .10 * step(vTi, 1.5); base = mix(base, vec3(.010, .007, .016), uCruC * step(vTi, 1.5)); ${RACHA}` });
    this.cab = criarMalha(modelo, mc); this.cab.malha.scale.setScalar(modelo.medidas.escala); this.cg = new THREE.Group(); this.cg.matrixAutoUpdate = false; this.cg.add(this.cab.malha); this.g.add(this.cg);
    this.uO = { uVivo: { value: 0 }, uPisca: { value: 0 } }; const mo = new THREE.ShaderMaterial({ uniforms: this.uO, vertexShader: 'varying vec3 vP, vN2; void main(){ vP = position; vN2 = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 vP, vN2; uniform float uVivo, uPisca; void main(){ vec2 p = vP.xy; float r = length(p); float f = max(vN2.z, 0.); vec3 vazio = vec3(.92, .88, .80) * (.35 + .65 * f); float raios = .75 + .25 * sin(atan(p.y, p.x) * 22.); vec3 iris = mix(vec3(3.6, .95, .10), vec3(2.6, .10, .03), smoothstep(.18, .72, r)) * raios; float fenda = smoothstep(.02, -.04, length(vec2(p.x * .85, p.y * 3.0)) - .52); vec3 vivo = mix(iris, vec3(.01), fenda); vivo = mix(vivo, vec3(.03, .01, .02), smoothstep(.74, .86, r)); float k = smoothstep(r - .05, r + .05, uVivo * 1.2); vec3 c = mix(vazio, vivo, k) + vec3(1.) * pow(f, 40.) * .5; if (abs(p.y) > 1.02 - uPisca) c = vec3(.012, .008, .018); gl_FragColor = vec4(c, 1.); }` });
    const [ox, oy, oz] = modelo.medidas.olho; this.olhos = [1, -1].map(s => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mo); o.scale.setScalar(modelo.medidas.raio); o.position.set(ox * s, oy, oz); o.rotation.set(-.10, s * 1.02, 0, 'YXZ'); this.cg.add(o); return o; }); this.olhoLocal = V(ox, oy, oz);
    // bigodes: duas linhas finas que seguem a boca com atraso
    this.fios = [1, -1].map(() => grade(leve ? 22 : 40, 1, nad, false)); for (const o of this.fios) { const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, i * .05, .9); }
  }
  atualizar(t, s) {
    const { NS, NR, U, Q } = this, S = s.v('serpS', t), vida = s.v('serpVida', t, 0), bo = s.v('serpBojo', t, 0) || [0, 0], solta = s.v('serpSolta', t, 0), boca = s.v('serpBoca', t, 0), P = this.corpo.geometry.attributes.position.array, N = this.corpo.geometry.attributes.normal.array;
    this.u.uRacha.value = s.v('serpRacha', t, 0); this.u.uLuzU.value = bo[0]; this.u.uLuz.value = bo[1]; this.u.uSolta.value = solta; this.u.uCru.value = 1 - liso(0, 5, vida); this.u.uCruC.value = 1 - s.v('serpCab', t, 1); this.uO.uVivo.value = s.v('serpOlho', t, 0);
    const Pc = this.crista.geometry.attributes.position.array, Nc = this.crista.geometry.attributes.normal.array; const co = Math.cos, se = Math.sin;
    for (let i = 0; i <= NS; i++) {
      const u = U[i], q = s.quadro(t, u, Q[i]), falta = S - u, gr = 1 - liso(vida - 3, vida, u), ex = liso(0, .35, falta), x = u / COMP;
      let r = s.raio(u) + Math.min(1.6, bo[1]) * .30 * Math.exp(-(((u - bo[0]) / 1.2) ** 2)); r *= 1 + solta * (.25 + .6 * Math.abs(se(u * 7.3))); const tr = (.30 + .24 * Math.abs(se(u * .37 + 1)) + .07 * se(u * 2.9)) * Math.sqrt(pr((COMP - u) / 3)) * liso(-.4, 1.2, u + .5), rx = mis(.035, r, gr) * ex, ry = mis(tr, r * .94, gr) * ex;
      for (let j = 0; j <= NR; j++) { const a = -Math.PI / 2 + j / NR * 2 * Math.PI, c = co(a), d = se(a), k = (i * (NR + 1) + j) * 3, yy = d < 0 ? .82 : 1, nx = c * ry, ny = d * rx, l = 1 / (Math.hypot(nx, ny) || 1); for (let e = 0; e < 3; e++) { const X = q.X.getComponent(e), Y = q.U.getComponent(e); P[k + e] = q.c.getComponent(e) + X * c * rx + Y * d * ry * yy; N[k + e] = (X * nx + Y * ny) * l; } }
      // crista: pinceladas inclinadas para tras
      const de = (u * .95) % 1, al = (.24 + .74 * Math.pow(1 - de, 1.6)) * liso(.2, 2.2, u) * (1 - .75 * liso(.35, .90, x)) * liso(1, .93, x) * gr * ex; for (let j = 0; j <= 3; j++) { const k = (i * 4 + j) * 3, h = j / 3 * al, on = se(u * 2.2 - t * 8 + j * .7) * .10 * h; for (let e = 0; e < 3; e++) { Pc[k + e] = q.c.getComponent(e) + q.U.getComponent(e) * (ry * .92 + h) - q.T.getComponent(e) * h * .85 + q.X.getComponent(e) * on; Nc[k + e] = q.X.getComponent(e); } }
      // saia: asas largas perto da cabeca e uma barra que ondula ate a cauda, como a de uma arraia
      const la = (1.55 * Math.exp(-(((u - 2.7) / 1.25) ** 2)) + .46 * liso(3, 6, u) * (1 - liso(.45, .88, x))) * gr * ex * (1 + solta); for (let m = 0; m < 2; m++) { const g = this.saia[m].geometry, A = g.attributes.position.array, B = g.attributes.normal.array, sg = m ? -1 : 1; for (let j = 0; j <= 4; j++) { const f = j / 4, k = (i * 5 + j) * 3, w = la * f, on = se(u * 1.55 - t * 8.5 - f * 1.1) * .30 * f * la + (u < 5 ? se(t * 4.4) * .34 * f * f * la : 0); for (let e = 0; e < 3; e++) { A[k + e] = q.c.getComponent(e) + q.X.getComponent(e) * sg * (rx * .96 + w) + q.U.getComponent(e) * (on - .10 * rx) - q.T.getComponent(e) * w * f * .75; B[k + e] = q.U.getComponent(e); } } }
    }
    for (const o of [this.corpo, this.crista, ...this.saia]) { o.geometry.attributes.position.needsUpdate = true; o.geometry.attributes.normal.needsUpdate = true; } const ha = vida > .5; this.crista.visible = this.saia[0].visible = this.saia[1].visible = ha;
    // cabeca: segue o caminho e pode olhar para um ponto
    const q = s.cabeca(t), abre = boca * .24; a1.copy(q.T); q.T.multiplyScalar(co(abre)).addScaledVector(q.U, se(abre)); q.U.multiplyScalar(co(abre)).addScaledVector(a1, -se(abre));
    const gc = s.v('serpCab', t, 1), ch = mis(.045, 1, gc); this.cg.visible = S > 1 && gc > .001; this.cg.matrix.makeBasis(a2.copy(q.X).multiplyScalar(ch * (1 + solta)), a3.copy(q.U).multiplyScalar(1 + solta), a4.copy(q.T).multiplyScalar(1 + solta)).setPosition(q.c); this.cg.matrixWorldNeedsUpdate = true;
    const o = this.cab.o, ba = se(t * 4.4) * .10; o.mandibula.rotation.x = boca * .78; for (const [l, sg] of [['L', 1], ['R', -1]]) { o['lobo1' + l].rotation.set(-boca * .25 + ba * .5, sg * se(t * 2.2) * .05, sg * (.10 * boca + ba)); o['lobo2' + l].rotation.set(ba * 1.4 - boca * .2, sg * .12 * se(t * 3.1 - .8), sg * ba * 1.2); o['aba1' + l].rotation.set(se(t * 2.7) * .06, sg * (.18 * boca + .05 * se(t * 2.3)), sg * boca * .18); o['aba2' + l].rotation.set(se(t * 2.7 - .7) * .10, sg * (-.20 + .30 * boca), 0); }
    for (let m = 0; m < 2; m++) { const f = this.fios[m], A = f.geometry.attributes.position.array, B = f.geometry.attributes.normal.array, n = A.length / 6 - 1, sg = m ? -1 : 1; f.visible = gc > .9; if (!f.visible) continue; for (let i = 0; i <= n; i++) { const k = i / n, la = i * .11; s.quadro(t - k * .22, 0, Q[0]); const z = Q[0], w = .030 * (1 - k); a1.copy(z.c).addScaledVector(z.T, 1.92 - la * .95).addScaledVector(z.X, sg * (.36 + 1.25 * Math.sin(k * 1.6) + .22 * k * se(k * 7 - t * 5 + m))).addScaledVector(z.U, .10 - .25 * k + .30 * k * se(k * 6 - t * 4.2 + m * 2)); for (let j = 0; j < 2; j++) { const h = (i * 2 + j) * 3; for (let e = 0; e < 3; e++) { A[h + e] = a1.getComponent(e) + z.U.getComponent(e) * (j ? w : -w); B[h + e] = z.X.getComponent(e); } } } f.geometry.attributes.position.needsUpdate = f.geometry.attributes.normal.needsUpdate = true; }
  }
}
