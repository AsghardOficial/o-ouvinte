// Efeitos: tudo nasce de um evento do roteiro e depende so do tempo, entao pode voltar e avancar no filme.
import * as THREE from './lib/three.js';
import { G, semente } from './ruido.js';
import { geoSino } from './cenarios/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V();
export const CORES = { ouro: [1, .56, .14], violeta: [.56, .16, 1], branco: [1, 1, 1], agua: [.65, .85, 1.1], turq: [.15, .85, .75], verm: [1, .14, .06], tinta: [.02, .012, .035] };
const cor = c => typeof c === 'string' ? CORES[c] : c;

// ------------------------------------------------------------------ particulas
const TIPO = { faisca: 0, gota: 1, agua: 2, po: 3, folha: 4, brasa: 5, lasca: 6, fumo: 7, petala: 8, borrao: 9, estrela: 10, bolha: 11 };
const VP = `attribute vec4 aP, aV, aC, aT, aE; varying vec2 vU; varying vec4 vC; varying vec4 vT; uniform float uTempo;
  void main(){ float t = uTempo - aP.w, f = t / aV.w; vU = position.xy * 2.; vC = aC; vT = vec4(aT.x, f, aE.y, t); if (t < 0. || f >= 1. || aV.w <= 0.) { gl_Position = vec4(9., 9., 9., 1.); return; }
    float k = max(aT.z, .02), e = (1. - exp(-k * t)) / k; vec3 p = aP.xyz + aV.xyz * e; p.y -= aT.y * (t - e) / k; vec3 ve = aV.xyz * exp(-k * t); ve.y -= aT.y * e; float ty = aT.x, s = aC.w, ch = aE.x + s * .25;
    if (ty == 5.) p += vec3(sin(t * 1.7 + aE.y * 40.), sin(t * 1.1 + aE.y * 23.), cos(t * 1.4 + aE.y * 31.)) * .12 * t; if (ty == 4. || ty == 8.) { p.x += sin(t * 2.3 + aE.y * 30.) * .22 * min(t, 1.5); p.z += cos(t * 1.9 + aE.y * 50.) * .22 * min(t, 1.5); }
    bool solo = p.y < ch; if (solo) { if (ty == 0. || ty == 6.) p.y = ch + (ch - p.y) * .30 * exp(-t * 2.); else p.y = ch; }
    vec4 v = viewMatrix * vec4(p, 1.); vec2 q = position.xy; vec3 vv = (viewMatrix * vec4(ve, 0.)).xyz;
    if (ty <= 2.) { float l = length(vv.xy); vec2 d = l > .01 ? vv.xy / l : vec2(0., 1.); float es = ty == 0. ? 1. + min(l * .85, 11.) : 1. + min(l * .16, 1.9); float w = s * (1. - f * f * (ty == 0. ? 1. : .55)); v.xy += d * q.y * w * es + vec2(d.y, -d.x) * q.x * w; }
    else if (ty == 4. || ty == 8. || ty == 6.) { float a = aE.z * t + aE.y * 30., b = aE.z * .7 * t + aE.y * 17.; if (solo) { a = aE.y * 30.; b = 1.5; } vec3 x = vec3(cos(a), sin(a) * sin(b), sin(a) * cos(b)), y = vec3(-sin(a) * .3, cos(b), -sin(b)); v = viewMatrix * vec4(p + (x * q.x * (ty == 6. ? .45 : 1.) + normalize(y) * q.y * (ty == 4. ? .36 : ty == 8. ? .7 : 1.)) * s * smoothstep(1., .85, f), 1.); vT.w = abs(x.z) * .5 + abs(y.y) * .5; }
    else { float g = ty == 3. || ty == 7. ? .35 + 1.65 * (1. - exp(-3.5 * f)) : ty == 9. ? .55 + .6 * (1. - exp(-14. * f)) : ty == 10. ? 1.3 - f : ty == 11. ? .3 + .7 * f : 1. - f * f; float a = aE.z * t + aE.y * 6.28; if (ty == 10.) a = 0.; v.xy += mat2(cos(a), sin(a), -sin(a), cos(a)) * q * s * g; }
    gl_Position = projectionMatrix * v; }`;
const FP = `varying vec2 vU; varying vec4 vC, vT; uniform sampler2D uR2; uniform float uAd;
  void main(){ float ty = floor(vT.x + .5), f = vT.y, r = length(vU); vec3 c = vC.rgb; float a = 1.; vec2 so = vec2(fract(vT.z * 7.31), fract(vT.z * 3.77));
    if (ty == 0.) { float n = exp(-vU.x * vU.x * 9.) * smoothstep(1., .2, abs(vU.y)); c = mix(c, vec3(1., .95, .85), n * n * .7) * 5. * (1. - f * f); a = n; }
    else if (ty <= 2.) { a = smoothstep(1., .82, r); float l = smoothstep(.35, 1., r); if (ty == 1.) c = c + vec3(.30, .16, .50) * l * smoothstep(.2, .9, vU.y * .5 + .5) * .6; else { c = c * (.10 + .95 * l * l) + smoothstep(.35, .0, length(vU - vec2(-.3, .4))) * 1.4; a *= .35 + .6 * l; } a *= smoothstep(1., .8, f); }
    else if (ty == 3. || ty == 7.) { float n = texture2D(uR2, vU * .16 + so).r * .6 + texture2D(uR2, vU * .42 + so.yx).r * .4; a = smoothstep(1., .1, r) * smoothstep(.30 + f * .28, .72 + f * .2, n) * (1. - f) * (ty == 7. ? 1.5 : .62); a = min(a, 1.); }
    else if (ty == 4. || ty == 8.) { a = step(abs(vU.x) + vU.y * vU.y * .9, .95); c *= .45 + .8 * vT.w; if (abs(vU.y) < .10 && ty == 4.) c *= 1.35; }
    else if (ty == 5.) { a = exp(-r * r * 5.); c *= 3.4 * (1. - f) * (.7 + .3 * sin(vT.w * 21. + vT.z * 60.)); }
    else if (ty == 6.) { c *= .35 + 1.1 * vT.w; a = step(abs(vU.x) * .8 + abs(vU.y + vU.x * .3) * .8, .8); }
    else if (ty == 9.) { float an = atan(vU.y, vU.x); float n = texture2D(uR2, vec2(an * .55 + so.x, so.y)).r * .6 + texture2D(uR2, vec2(an * 1.7, so.x)).r * .4; float n2 = texture2D(uR2, vU * .35 + so).g; a = smoothstep(.03, -.05, r - (n * 1.7 - .28)) * smoothstep(f * 1.25 - .15, f * 1.25 + .10, n2 * .75 + (1. - r) * .35); c += vec3(.30, .10, .55) * smoothstep(.12, -.02, abs(r - (n * 1.7 - .30))) * .8; }
    else if (ty == 10.) { float x = exp(-abs(vU.y) * 26.) * smoothstep(1., 0., abs(vU.x)), y = exp(-abs(vU.x) * 34.) * smoothstep(.75, 0., abs(vU.y)); a = (x + y * .7 + exp(-r * r * 16.) * 1.3) * (1. - f); c = mix(c, vec3(1.), .45 * a) * 4.; }
    else { a = smoothstep(1., .92, r) * smoothstep(.70, .95, r) * .8; }
    if (a < .004) discard; gl_FragColor = uAd > .5 ? vec4(c * a, a * .0) : vec4(c, a); }`;
class Particulas {
  constructor(n, adit) {
    this.n = n; this.i = 0; const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.instanceCount = n;
    this.a = {}; for (const k of ['aP', 'aV', 'aC', 'aT', 'aE']) { const b = this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VP, fragmentShader: FP, transparent: true, depthWrite: false, uniforms: { ...G, uAd: { value: adit ? 1 : 0 } }, ...(adit ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}) }));
    this.m.frustumCulled = false; this.m.renderOrder = adit ? 20 : 12;
  }
  limpar() { this.a.aV.array.fill(0); this.a.aV.needsUpdate = true; this.i = 0; }
  poe(p, t, v, vida, c, tam, tipo, grav, arr, chao, s, giro) {
    const i = (this.i++ % this.n) * 4, A = this.a; A.aP.array.set([p.x, p.y, p.z, t], i); A.aV.array.set([v.x, v.y, v.z, vida], i); A.aC.array.set([c[0], c[1], c[2], tam], i); A.aT.array.set([tipo, grav, arr, 0], i); A.aE.array.set([chao, s, giro, 0], i); this.sujo = true;
  }
  envia() { if (this.sujo) { for (const k in this.a) this.a[k].needsUpdate = true; this.sujo = false; } }
}

// ------------------------------------------------------------------ rastro de lamina ou de punho (fita que guarda o caminho)
class Rastro {
  constructor(tinta, cor) {
    const M = this.M = 100, g = this.g = new THREE.BufferGeometry(); this.h = []; const I = [], w = 4; this.w = w;
    for (let i = 0; i < M - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    this.P = new THREE.BufferAttribute(new Float32Array(M * w * 3), 3); this.U = new THREE.BufferAttribute(new Float32Array(M * w * 3), 3); this.P.setUsage(THREE.DynamicDrawUsage); this.U.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.P); g.setAttribute('aU', this.U); g.setIndex(I);
    this.u = { ...G, uCor: { value: new THREE.Color(...cor) } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: this.u, ...(tinta ? {} : { blending: THREE.AdditiveBlending }),
      vertexShader: 'attribute vec3 aU; varying vec3 vU; void main(){ vU = aU; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: tinta ? `varying vec3 vU; uniform sampler2D uR2; uniform vec3 uCor; void main(){ float id = vU.x, v = vU.y; float s = texture2D(uR2, vec2(vU.z * .16, v * 1.35)).g * .65 + texture2D(uR2, vec2(vU.z * .5, v * 3.1 + .3)).g * .35; float a = smoothstep(id * 1.1 - .16, id * 1.1 + .16, s + .26 * v) * smoothstep(0., .22, v) * smoothstep(1., .8, id); float fio = smoothstep(.80, .99, v) * (1. - id); vec3 c = vec3(.016, .008, .030) + uCor * (fio * 3.2 + smoothstep(.16, .0, abs(s + .26 * v - id * 1.1)) * .9 * (1. - id)); a = max(a * .93, fio * .9); if (a < .01) discard; gl_FragColor = vec4(c, a); }`
        : `varying vec3 vU; uniform sampler2D uR2; uniform vec3 uCor; void main(){ float id = vU.x, v = abs(vU.y * 2. - 1.); float s = texture2D(uR2, vec2(vU.z * .22, vU.y * .8)).g; float a = pow(1. - id, 1.6) * (1. - v * v) * (.35 + .9 * s); gl_FragColor = vec4(mix(uCor, vec3(1., .93, .8), pow(1. - v, 3.) * (1. - id)) * a * 1.7, a); }` }));
    this.m.frustumCulled = false; this.m.renderOrder = 14; this.m.visible = false; this.vida = tinta ? .30 : .20; this.dist = 0;
  }
  limpar() { this.h.length = 0; this.m.visible = false; }
  guarda(t, a, b) { const u = this.h.at(-1); if (u && t <= u.t) return; let d = 0; if (u && t - u.t < .1) d = u.d + b.distanceTo(u.b); else if (u) this.h.push({ t: t - 1e-4, a: a.clone(), b: b.clone(), d: 0, q: 1 }); this.h.push({ t, a: a.clone(), b: b.clone(), d, q: !u || t - u.t >= .1 ? 1 : 0 }); }
  desenha(t) {
    const h = this.h; while (h.length && t - h[0].t > this.vida) h.shift(); if (h.length < 2) { this.m.visible = false; return; } this.m.visible = true;
    const n = h.length - 1, sub = Math.max(1, Math.min(6, Math.floor((this.M - 2) / n))), P = this.P.array, U = this.U.array, w = this.w; let k = 0;
    for (let i = 0; i < n && k < this.M - 1; i++) { const p0 = h[Math.max(0, i - 1)], p1 = h[i], p2 = h[i + 1], p3 = h[Math.min(n, i + 2)], qb = p2.q;
      for (let s = 0; s < sub && k < this.M - 1; s++, k++) { const f = s / sub; cr(p0.q || p1.q ? p1.a : p0.a, p1.a, p2.a, p3.q ? p2.a : p3.a, f, a1); cr(p0.q || p1.q ? p1.b : p0.b, p1.b, p2.b, p3.q ? p2.b : p3.b, f, a2); const id = (t - (p1.t + (p2.t - p1.t) * f)) / this.vida, d = p1.d + (p2.d - p1.d) * f; for (let j = 0; j < w; j++) { const v = j / (w - 1), o = (k * w + j) * 3; a3.lerpVectors(a1, a2, v); P[o] = a3.x; P[o + 1] = a3.y; P[o + 2] = a3.z; U[o] = qb ? 1 : Math.min(1, id); U[o + 1] = v; U[o + 2] = d; } } }
    const u = h[n]; for (let j = 0; j < w; j++) { const v = j / (w - 1), o = (k * w + j) * 3; a3.lerpVectors(u.a, u.b, v); P[o] = a3.x; P[o + 1] = a3.y; P[o + 2] = a3.z; U[o] = Math.min(1, (t - u.t) / this.vida); U[o + 1] = v; U[o + 2] = u.d; } k++;
    this.g.setDrawRange(0, (k - 1) * (w - 1) * 6); this.P.needsUpdate = this.U.needsUpdate = true;
  }
}
const cr = (p0, p1, p2, p3, f, o) => { const f2 = f * f, f3 = f2 * f; for (const c of ['x', 'y', 'z']) o[c] = .5 * (2 * p1[c] + (p2[c] - p0[c]) * f + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * f2 + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * f3); return o; };

// ------------------------------------------------------------------ pecas reutilizaveis: pinceladas, aneis, esferas...
class Conjunto {           // N copias de uma malha, cada uma com seus proprios valores
  constructor(n, geo, vert, frag, unis, { ordem = 13, ...opc } = {}) {
    this.l = []; this.i = 0; this.g = new THREE.Group();
    for (let k = 0; k < n; k++) { const u = { ...G }; for (const c in unis) u[c] = { value: unis[c]?.clone ? unis[c].clone() : unis[c] }; const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: vert, fragmentShader: frag, uniforms: u, ...opc })); m.frustumCulled = false; m.visible = false; m.renderOrder = ordem; this.g.add(m); this.l.push({ m, u, t0: -99, vida: 0 }); }
  }
  novo(t, vida) { const o = this.l[this.i++ % this.l.length]; o.t0 = t; o.vida = vida; o.segue = null; return o; }
  atualiza(t) { for (const o of this.l) { const f = (t - o.t0) / o.vida; o.m.visible = f >= 0 && f < 1; if (o.m.visible) { o.u.uF.value = f; o.u.uT.value = t - o.t0; if (o.segue) o.segue(o, f); } } }
  limpar() { for (const o of this.l) { o.t0 = -99; o.m.visible = false; } }
}

export class Efeitos {
  constructor(cena, q) {
    this.q = q; const g = this.g = new THREE.Group(); cena.add(g); const k = q.leve ? .5 : 1;
    this.luzO = new THREE.PointLight('#ff9a3c', 0, 14, 1.6); this.luzV = new THREE.PointLight('#8a3cff', 0, 14, 1.6); g.add(this.luzO, this.luzV);
    this.ad = new Particulas(2600 * k | 0, true); this.no = new Particulas(2200 * k | 0, false); g.add(this.ad.m, this.no.m);
    this.rl = { n: new Rastro(true, CORES.violeta), c1: new Rastro(true, CORES.violeta), c2: new Rastro(true, CORES.violeta) }; this.rm = {}; for (const s of ['bL', 'bR', 'bpR', 'bpL', 'npL', 'npR', 'nL', 'nR', 'nrabo']) { this.rm[s] = new Rastro(false, s[0] === 'b' ? CORES.ouro : CORES.violeta); g.add(this.rm[s].m); } for (const s in this.rl) g.add(this.rl[s].m);
    this.jan = [];   // janelas de rastro abertas
    // pincelada em arco
    const arco = new THREE.PlaneGeometry(1, 1, 56, 5);
    const VA = `varying vec2 vU; varying float vL; uniform vec3 uC, uX, uY, uVel; uniform float uR, uL, uA0, uA1, uT, uF, uCurva; void main(){ vU = uv; float a = mix(uA0, uA1, uv.x); float per = pow(max(sin(3.14159 * clamp(uv.x * .96 + .02, 0., 1.)), 0.), .62) * (1. - .35 * uv.x); vL = per; float r = uR + (uv.y - .62) * uL * per; vec3 n = cross(uX, uY); vec3 p = uC + (uX * cos(a) + uY * sin(a)) * r + n * uCurva * (uv.y - .5) * per + uVel * uT; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
    const uA = { uC: V(), uX: V(1), uY: V(0, 1), uVel: V(), uR: 1, uL: .5, uA0: 0, uA1: 3, uT: 0, uF: 0, uCurva: 0, uCor: new THREE.Color(), uCresce: 6, uSem: 0 };
    this.pinc = new Conjunto(12, arco, VA, `varying vec2 vU; varying float vL; uniform sampler2D uR2; uniform vec3 uCor; uniform float uF, uCresce, uSem; void main(){ float cab = min(1., uF * uCresce); float id = max(0., (uF - .22) / .78); float s = texture2D(uR2, vec2(vU.x * .55 + uSem, vU.y * 1.15 + uSem)).g * .62 + texture2D(uR2, vec2(vU.x * 1.8, vU.y * 2.9 + uSem)).g * .38; float bor = smoothstep(0., .12, vU.y) * smoothstep(1., .90, vU.y); float lim = id * 1.05 + vU.x * .30 * (1. - vU.y) + (1. - bor) * .28; float a = smoothstep(lim - .05, lim + .09, s + .14) * smoothstep(cab, cab - .03, vU.x); float fio = smoothstep(.70, .97, vU.y) * smoothstep(1., .985, vU.y); vec3 c = vec3(.014, .008, .026) + uCor * (fio * 3.4 * (1. - id) + smoothstep(.12, .0, abs(s + .14 - lim)) * 1.1 * (1. - id)); a = max(a, fio * smoothstep(cab, cab - .03, vU.x) * (1. - id)); if (a < .01) discard; gl_FragColor = vec4(c, a); }`, uA);
    this.luas = new Conjunto(10, arco, VA, `varying vec2 vU; varying float vL; uniform sampler2D uR2; uniform vec3 uCor; uniform float uF, uCresce, uSem; void main(){ float cab = min(1., uF * uCresce); float id = uF; float s = texture2D(uR2, vec2(vU.x * .7 + uSem, vU.y * .9)).g; float a = pow(vU.y, 1.5) * smoothstep(1., .93, vU.y) * smoothstep(cab, cab - .06, vU.x) * smoothstep(cab - 1.1, cab, vU.x); a *= smoothstep(id * .9 - .1, id * .9 + .2, s) * (1. - id * id); gl_FragColor = vec4(mix(uCor, vec3(1., .95, .85), pow(vU.y, 6.) * .8) * a * 3., a); }`, uA, { blending: THREE.AdditiveBlending });
    // aneis e mandalas de som
    const VD = `varying vec2 vU; uniform vec3 uC, uX, uY; uniform float uR0, uR1, uF, uEsp; void main(){ vU = position.xy * 2.; float e = 1. - pow(1. - uF, uEsp); float r = mix(uR0, uR1, e); gl_Position = projectionMatrix * viewMatrix * vec4(uC + (uX * vU.x + uY * vU.y) * r, 1.); }`, plano = new THREE.PlaneGeometry(1, 1);
    const uD = { uC: V(), uX: V(1), uY: V(0, 0, 1), uR0: 0, uR1: 2, uEsp: 3, uF: 0, uT: 0, uCor: new THREE.Color(), uI: 1, uTipo: 0, uN: new THREE.Vector2(5, 3) };
    this.aneis = new Conjunto(26, plano, VD, `varying vec2 vU; uniform sampler2D uR2; uniform vec3 uCor; uniform vec2 uN; uniform float uF, uT, uI, uTipo; void main(){ float r = length(vU), an = atan(vU.y, vU.x); if (r > 1.) discard; float a = 0., vi = 1. - uF; if (uTipo < .5) { float n = texture2D(uR2, vec2(an * .32, uF * .4)).r; a = exp(-pow((r - .93) * (18. + 30. * uF), 2.)) * (.6 + .8 * n); a += smoothstep(.4, .93, r) * step(r, .93) * .16; } else if (uTipo < 1.5) { for (int i = 0; i < 4; i++) { float q = .96 - float(i) * .17; a += exp(-pow((r - q) * 42., 2.)) * (1. - float(i) * .2); } a *= .8 + .2 * sin(an * 24.); }
      else if (uTipo < 2.5) { vec2 s = vU * 3.14159; float c = cos(uN.x * s.x) * cos(uN.y * s.y) - cos(uN.y * s.x) * cos(uN.x * s.y); float w = fwidth(c) + .01; a = smoothstep(w + .05, .0, abs(c)) * smoothstep(1., .93, r); a += exp(-pow((r - .965) * 60., 2.)) + exp(-pow((r - .90) * 90., 2.)) * .7 + exp(-pow((r - .985) * 90., 2.)) * .5; a *= .75 + .35 * cos(r * 18. - uT * 16.); a *= smoothstep(0., .12, uF) * 1.2; }
      else { float n = texture2D(uR2, vec2(an * .5, .3)).r; a = exp(-pow((r - .8 - n * .14) * 14., 2.)); } a *= vi * uI; gl_FragColor = vec4(mix(uCor, vec3(1., .94, .82), min(1., a * .35)) * a * 2.2, a); }`, uD, { blending: THREE.AdditiveBlending, ordem: 15 });
    // esfera de choque
    this.esf = new Conjunto(8, new THREE.SphereGeometry(1, 40, 24), `varying vec3 vN, vV, vP; uniform vec3 uC; uniform float uR0, uR1, uF; void main(){ float r = mix(uR0, uR1, 1. - pow(1. - uF, 3.)); vN = position; vP = position; vec4 w = vec4(uC + position * r, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      `varying vec3 vN, vV, vP; uniform sampler2D uR2; uniform vec3 uCor; uniform float uF, uI, uT; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 3.); float n = texture2D(uR2, vec2(atan(vP.x, vP.z) * .32, vP.y * .4 + uT * .4)).r; float a = (f * (.7 + .8 * n) + .05 * sin(vP.y * 60. - uT * 40.) * f) * (1. - uF) * uI; gl_FragColor = vec4(uCor * a * 1.8, a); }`, { uC: V(), uR0: .1, uR1: 3, uF: 0, uT: 0, uCor: new THREE.Color(), uI: 1 }, { blending: THREE.AdditiveBlending, ordem: 16, side: THREE.FrontSide });
    // sino de luz (escudo e golpe final)
    this.sinoL = new Conjunto(3, geoSino(64, false), `varying vec3 vN, vV; varying vec2 vU; uniform vec3 uC; uniform float uE; void main(){ vU = uv; vN = normal; vec4 w = vec4(uC + position * uE, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      `varying vec3 vN, vV; varying vec2 vU; uniform sampler2D uR2; uniform vec3 uCor; uniform float uI, uT, uB; float l(float x, float w){ float f = fwidth(x) + 1e-5; return 1. - smoothstep(w - f, w + f, abs(x)); } void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2); float v = vU.y; float d = l(v - .08, .006) + l(v - .12, .004) + l(v - .30, .004) + l(v - .57, .004) + l(v - .60, .004) + l(v - .82, .005); vec2 p = vec2(fract(vU.x * 16.) - .5, (v - .44) * 6.5); float r = length(p); d += (l(r - .40, .018) + l(r - .28, .014) + l(r - .15, .02)) * step(abs(v - .44), .12); vec2 q = vec2(fract(vU.x * 32.) - .5, (v - .70) * 8.); d += l(abs(q.x) + abs(q.y) - .34, .03) * step(abs(v - .70), .09); float on = .5 + .5 * sin(v * 40. - uT * 14.); float a = (f * .75 + d * .55 + on * .05 + uB * .5) * uI * (.8 + .2 * texture2D(uR2, vec2(vU.x * 2., v - uT * .3)).r); gl_FragColor = vec4(mix(uCor, vec3(1., .95, .8), uB) * a * 1.5, a); }`, { uC: V(), uE: 1, uF: 0, uT: 0, uCor: new THREE.Color(...CORES.ouro), uI: 0, uB: 0 }, { blending: THREE.AdditiveBlending, ordem: 16 });
    // coroa de agua (ou de tinta)
    this.coroa = new Conjunto(6, new THREE.CylinderGeometry(1, 1, 1, 56, 10, true), `varying vec2 vU; varying float vH; uniform sampler2D uR2; uniform vec3 uC; uniform float uR, uH, uF, uSem; void main(){ vU = uv; float y = uv.y; float n = texture2D(uR2, vec2(uv.x * 2.2, uSem)).r * .6 + texture2D(uR2, vec2(uv.x * 7., uSem + .4)).r * .55; float s = sin(3.14159 * min(1., uF * 1.12)); float h = uH * s * (.25 + 1.05 * n) * y; float r = uR * (.32 + .85 * (1. - pow(1. - uF, 2.4))) * (1. + y * y * .42 * (.6 + n)); vH = n; vec3 p = uC + vec3(cos(uv.x * 6.28318) * r, h, sin(uv.x * 6.28318) * r); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec2 vU; varying float vH; uniform sampler2D uR2; uniform vec3 uCor; uniform float uF, uTin; void main(){ float n = texture2D(uR2, vec2(vU.x * 5., vU.y * .6 - uF * .5)).r * .55 + texture2D(uR2, vec2(vU.x * 14., vU.y * 1.4 - uF)).r * .45; float a = smoothstep(.22 + vU.y * .42 + uF * .30, .40 + vU.y * .42 + uF * .30, n + .14) * smoothstep(1., .75, uF); vec3 c = mix(uCor * (.22 + 1.1 * smoothstep(.45, .8, n) + .6 * vU.y), vec3(.012, .006, .024) + vec3(.40, .12, .75) * smoothstep(.55, .75, n) * .6, uTin); gl_FragColor = vec4(c, a * mix(.62, .96, uTin)); }`, { uC: V(), uR: 1, uH: 1, uF: 0, uT: 0, uSem: 0, uCor: new THREE.Color(.6, .8, 1.1), uTin: 0 }, { ordem: 11 });
    // marcas no chao: rachadura acesa, mancha de tinta, circulo queimado
    const pc = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.marcas = new Conjunto(22, pc, `varying vec2 vU; uniform vec3 uC; uniform float uR, uG; void main(){ vU = position.xz; float c = cos(uG), s = sin(uG); vec3 p = uC + vec3(position.x * c - position.z * s, 0., position.x * s + position.z * c) * uR; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec2 vU; uniform sampler2D uR2; uniform vec3 uCor; uniform float uF, uT, uTipo, uSem; void main(){ float r = length(vU), an = atan(vU.y, vU.x); float a = 0.; vec3 c = vec3(.01); float q = 1. - exp(-uT * 14.); if (uTipo < .5) { float n = texture2D(uR2, vU * .35 + uSem).r * .6 + texture2D(uR2, vU * 1.1 + uSem).r * .4; float ra = abs(fract(an * 1.7507 + (n - .5) * 1.5 + uSem) - .5) * 2.; float t = smoothstep(.10 * (1.1 - r), .0, (1. - ra) * r) + smoothstep(.012, .0, abs(fract(r * 2.6 + n * 1.3) - .5) * .12) * .7 * step(.25, r); a = clamp(t, 0., 1.) * smoothstep(q, q - .25, r + (n - .5) * .5); c = vec3(.012) + uCor * 3.2 * exp(-uT * 1.7) * a; a *= .9; a = max(a, smoothstep(.30, .0, r) * .45); } else if (uTipo < 1.5) { float n = texture2D(uR2, vec2(an * .48 + uSem, uSem)).r * .62 + texture2D(uR2, vec2(an * 1.6, uSem)).r * .38; float b = q * (n * 1.35 - .10); a = smoothstep(b, b - .05, r); vec2 g = vU * 5. + uSem * 9.; vec2 i = floor(g); float h = fract(sin(dot(i, vec2(12.98, 78.2))) * 43758.5); a = max(a, step(.72, h) * smoothstep(.34 * h, .26 * h, length(fract(g) - .5)) * step(r, .98 * q)); c = vec3(.010, .006, .018) + uCor * .8 * smoothstep(.05, .0, abs(r - b)) * exp(-uT * 1.2); a *= .94; } else { a = exp(-pow((r - .8 * q) * 9., 2.)) * .8 + smoothstep(.8, .0, r) * .5; c = vec3(.01) + uCor * 2. * exp(-uT * 2.5) * a; } a *= smoothstep(1., .75, uF); if (a < .01) discard; gl_FragColor = vec4(c, a); }`, { uC: V(), uR: 1, uG: 0, uF: 0, uT: 0, uTipo: 0, uSem: 0, uCor: new THREE.Color() }, { ordem: 6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // relampagos
    this.raios = new Conjunto(6, new THREE.PlaneGeometry(1, 1, 60, 1), `varying vec2 vU; uniform sampler2D uR2; uniform vec3 uC, uX; uniform float uL, uSem, uAmp; void main(){ vU = uv; float s = uv.x; vec3 d = uX - uC, p = uC + d * s; float am = sin(3.14159 * s) * uAmp; vec3 l = normalize(cross(d, vec3(.3, .1, 1.))), k = normalize(cross(d, l)); p += l * am * ((texture2D(uR2, vec2(s * 1.3 + uSem, uSem)).r - .5) * 2.2 + (texture2D(uR2, vec2(s * 5. + uSem, .5)).r - .5) * .9) + k * am * ((texture2D(uR2, vec2(s * 1.6, uSem + .3)).r - .5) * 2.2 + (texture2D(uR2, vec2(s * 6., uSem)).r - .5) * .8); vec3 w = normalize(cross(d, cameraPosition - p)); p += w * (uv.y - .5) * uL; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec2 vU; uniform vec3 uCor; uniform float uF, uT; void main(){ float y = abs(vU.y - .5) * 2.; float a = exp(-y * y * 40.) + exp(-y * 4.) * .22; a *= (1. - uF) * (.55 + .45 * sin(uT * 130.)) * smoothstep(0., .04, uF + .04); gl_FragColor = vec4(mix(uCor, vec3(1.), exp(-y * 16.)) * a * 7., a); }`, { uC: V(), uX: V(), uL: .5, uSem: 0, uAmp: 1, uF: 0, uT: 0, uCor: new THREE.Color(.7, .75, 1.4) }, { blending: THREE.AdditiveBlending, ordem: 17 });
    for (const c of ['marcas', 'coroa', 'pinc', 'luas', 'aneis', 'esf', 'sinoL', 'raios']) g.add(this[c].g);
    this._cardume(k); this.luz = []; this.choq = [];
    this.camadas = [this.pinc, this.luas, this.aneis, this.esf, this.sinoL, this.coroa, this.marcas, this.raios];
  }
  _cardume(k) {              // arraias de tinta voando em bando
    const n = this.nC = 150 * k | 0, g = new THREE.InstancedBufferGeometry(), P = [], I = [], nx = 8, nz = 5;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz, w = Math.abs(u); const fr = .55 - .62 * w ** 1.25, tr = -.45 + .30 * w ** .8; P.push(u, .10 * (1 - w) ** 1.5 * Math.sin(Math.PI * (.15 + v * .8)), fr + (tr - fr) * v); if (i < nx && j < nz) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
    const b = P.length / 3; P.push(-.03, 0, -.42, .03, 0, -.42, 0, 0, -1.6); I.push(b, b + 1, b + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const r = semente(41), S = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) S[i] = r(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = n;
    this.geoArraia = g;
    this.card = new Conjunto(3, g, `attribute vec4 aS; varying vec3 vN, vV; varying float vA, vW; uniform vec3 uC, uX, uM; uniform float uT, uF, uEsc, uAbre, uTempo, uVid; vec3 cam(float s){ vec3 p = mix(mix(uC, uM, s), mix(uM, uX, s), s); float e = sin(3.14159 * clamp(s, 0., 1.)); float a = aS.y * 6.2832 + s * (5. + aS.z * 4.); vec3 d = normalize(uX - uC + 1e-4), l = normalize(cross(d, vec3(0., 1., .01))), u = cross(l, d); return p + (l * cos(a) + u * sin(a)) * (uAbre * e * (.25 + aS.w) + .12); }
      void main(){ float at = aS.x * .42; float s = clamp((uF - at * .9) / .60, 0., 1.); s = s * s * (3. - 2. * s) * .5 + s * .5; vec3 p = cam(s), q = cam(min(1., s + .012)); vec3 z = normalize(q - p + vec3(0., 0., 1e-4)), x = normalize(cross(vec3(0., 1., 0.), z)), y = cross(z, x); float esc = uEsc * (.55 + aS.w * .8) * smoothstep(0., .06, s) * smoothstep(1., .965, s); float b = sin(uTempo * (13. + aS.z * 5.) + aS.x * 30. - abs(position.x) * 1.8) * abs(position.x) * .55; vec3 v = position; v.y += b; vec3 n = normalize(vec3(-sign(position.x) * b * 1.2, 1., .1)); vec3 w = p + (x * v.x + y * v.y + z * v.z) * esc; vN = x * n.x + y * n.y + z * n.z; vV = cameraPosition - w; vA = s; vW = abs(position.x); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      `varying vec3 vN, vV; varying float vA, vW; void main(){ if (vA <= 0. || vA >= 1.) discard; float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.); gl_FragColor = vec4(vec3(.010, .006, .020) + vec3(.56, .20, 1.) * (f * .85 + smoothstep(.72, 1., vW) * .9), 1.); }`, { uC: V(), uX: V(), uM: V(), uT: 0, uF: 0, uEsc: .4, uAbre: 1.2, uVid: 1 }, { transparent: false, depthWrite: true, ordem: 2 });
    this.g.add(this.card.g);
  }
  reflexo(v) { this.aneis.g.visible = !v; this.coroa.g.visible = !v; this.marcas.g.visible = !v; }
  limpar() { this.ad.limpar(); this.no.limpar(); for (const k in this.rl) this.rl[k].limpar(); for (const k in this.rm) this.rm[k].limpar(); this.camadas.forEach(c => c.limpar()); this.card.limpar(); this.jan.length = 0; this.luz.length = 0; this.choq.length = 0; }

  // ------------------------------------------------ de onde sai cada coisa
  ponto(p, F, out) { if (!p) return out.set(0, 1, 0); if (Array.isArray(p)) return out.set(...p); if (typeof p === 'function') { p(F, out); return out; } const [q, os] = p.split('.'), L = F[q]; if (!L) return out.set(0, 1, 0); if (os === 'pe') return out.copy(L.pos); if (os === 'ponta') return out.copy(L.pontaLamina); if (os === 'frente') return L.osso('peito', out).addScaledVector(a6.set(Math.sin(L.yaw), 0, Math.cos(L.yaw)), .55); return L.osso(os || 'peito', out); }
  jorro(t, p, n, o) {
    const r = semente(Math.floor(t * 977) + n * 13 + (o.s || 0)), P = o.adit ?? (o.tipo === 'faisca' || o.tipo === 'brasa' || o.tipo === 'estrela') ? this.ad : this.no, c = cor(o.cor || 'ouro'), ty = TIPO[o.tipo || 'faisca'], d = o.dir ? a4.copy(o.dir).normalize() : null, e = o.esp ?? 1; n = Math.max(1, Math.round(n * (this.q.leve ? .6 : 1)));
    for (let i = 0; i < n; i++) {
      const z = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - z * z); a5.set(q * Math.cos(a), z, q * Math.sin(a)); if (o.meia) a5.y = Math.abs(a5.y); if (d) a5.multiplyScalar(e).add(d).normalize(); if (o.plano) { a5.y *= o.plano; a5.normalize(); }
      const v = m(o.v || [1, 4], r()), k = .75 + .5 * r(); a6.copy(p); if (o.raio) a6.addScaledVector(a5, o.raio * r()); a5.multiplyScalar(v); if (o.sobe) a5.y += o.sobe * r();
      P.poe(a6, t + (o.atraso ? r() * o.atraso : 0), a5, m(o.vida || [.3, .7], r()), [c[0] * k, c[1] * k, c[2] * k], m(o.tam || [.01, .03], r()), ty, o.grav ?? 9, o.arr ?? 1.2, o.chao ?? this.chaoY ?? 0, r(), (r() - .5) * (o.giro ?? 6));
    }
  }
  anel(t, p, n, o = {}) { const k = this.aneis.novo(t, o.vida ?? .5), u = k.u; u.uC.value.copy(p); a4.copy(n).normalize(); a5.set(0, 1, 0); if (Math.abs(a4.y) > .9) a5.set(1, 0, 0); a5.cross(a4).normalize(); u.uX.value.copy(a5); u.uY.value.crossVectors(a4, a5); u.uR0.value = o.r0 ?? .05; u.uR1.value = o.r ?? 1.5; u.uEsp.value = o.esp ?? 3; u.uCor.value.setRGB(...cor(o.cor || 'ouro')); u.uI.value = o.i ?? 1; u.uTipo.value = o.tipo ?? 0; u.uN.value.set(...(o.n || [5, 3])); return k; }
  brilha(t, p, c, i, dur, F) { this.luz.push({ t, p: typeof p === 'object' && p.clone ? p.clone() : p, c, i: i * (this.fLuz ?? 1), dur }); }

  // ------------------------------------------------ eventos do roteiro
  evento(e, f) {
    const F = f.fig, t = e.t, p = a1; const cen = f.cen, agua = !!cen.onda; this.fLuz = cen.forcaLuz ?? 1; this.chaoY = (e.q && F[e.q] ? F[e.q].pos.y : 0);
    switch (e.tipo) {
      case 'impacto': this._impacto(e, f); break;
      case 'choque': { this.ponto(e.p || e.ponto, F, p); this.choq.push({ t, p: p.clone(), f: e.f ?? 1, dur: e.dur ?? .6, v: e.v ?? 1 }); break; }
      case 'rastro': this.jan.push({ a: t, b: t + e.dur, q: e.q, m: e.m || 'lam' }); break;
      case 'pisada': { const L = F[e.q]; if (!L || L.pos.y > (cen.chao(L.pos.x, L.pos.z, L.pos.y) + .4) && !e.alto) break; L.osso('dedo' + e.pe, p); p.y = L.pos.y; if (agua) { cen.onda(p.x, p.z, t, .5 * e.f); this.jorro(t, p, 5, { tipo: 'agua', cor: 'agua', v: [.5, 1.6], vida: [.25, .5], tam: [.012, .03], meia: true, chao: p.y }); if (e.nota) this.anel(t, p.setY(p.y + .02), a2.set(0, 1, 0), { r: 1.4, tipo: 1, vida: 1.1, i: .5 }); } else { this.jorro(t, p, 3, { tipo: 'po', cor: cen.corPo || [.30, .28, .26], v: [.2, .8], vida: [.3, .7], tam: [.12, .28], grav: -.3, arr: 3, meia: true }); if (e.f > .7 && cen.corFolha) this.jorro(t, p, 3, { tipo: 'folha', cor: cen.corFolha, v: [.5, 1.6], vida: [.8, 1.6], tam: [.05, .09], grav: 2, arr: 2, meia: true }); } break; }
      case 'pouso': case 'queda': { const L = F[e.q]; this.ponto(e.p || e.q + '.pe', F, p); p.y = L ? L.pos.y : p.y; const k = e.f ?? 1, forte = e.tipo === 'queda' ? 1.3 : 1; this._batida(t, p, k * forte, e.q === 'b' ? 'ouro' : 'violeta', f); break; }
      case 'batida': this.ponto(e.p, F, p); this._batida(t, p, e.f ?? 1, e.cor || 'ouro', f); break;
      case 'jorro': this.ponto(e.p, F, p); this.chaoY = cen.chao(p.x, p.z, p.y); this.jorro(t, p, e.n || 20, { ...e, tipo: e.par || 'faisca', dir: e.dir ? a3.set(...e.dir) : null }); break;
      case 'anel': { this.ponto(e.p, F, p); if (e.sobe) p.y += e.sobe; const n = e.n ? (typeof e.n === 'string' ? this._eixo(e.n, F, a2) : a2.set(...e.n)) : a2.set(0, 1, 0); const k = this.anel(t, p, n, { ...e, tipo: e.modo ?? 0, n: e.nos }); if (e.segue) k.segue = o => { this.ponto(e.p, f.fig, o.u.uC.value); if (e.sobe) o.u.uC.value.y += e.sobe; if (typeof e.n === 'string') { this._eixo(e.n, f.fig, a4); a5.set(0, 1, 0); if (Math.abs(a4.y) > .9) a5.set(1, 0, 0); a5.cross(a4).normalize(); o.u.uX.value.copy(a5); o.u.uY.value.crossVectors(a4, a5); } }; break; }
      case 'esfera': { this.ponto(e.p, F, p); const k = this.esf.novo(t, e.vida ?? .7), u = k.u; u.uC.value.copy(p); u.uR0.value = e.r0 ?? .1; u.uR1.value = e.r ?? 3; u.uCor.value.setRGB(...cor(e.cor || 'ouro')); u.uI.value = e.i ?? 1; break; }
      case 'pincelada': case 'lua': this._pincelada(e, f); break;
      case 'sinoLuz': { const k = this.sinoL.novo(t, e.vida ?? 1.2), u = k.u, E0 = e.e ?? 2, i = e.i ?? 1; u.uCor.value.setRGB(...cor(e.cor || 'ouro')); k.segue = (o, q) => { this.ponto(e.p || 'b.pe', f.fig, o.u.uC.value); o.u.uC.value.y += e.sobe ?? 0; o.u.uE.value = (Array.isArray(E0) ? E0[0] + (E0[1] - E0[0]) * (1 - (1 - q) ** 3) : E0); o.u.uI.value = i * Math.min(1, q * 9) * Math.min(1, (1 - q) * 4); o.u.uB.value = (e.bate || []).reduce((s, b) => { const d = f.t - b; return d > 0 && d < .5 ? s + Math.exp(-d * 9) : s; }, 0); }; break; }
      case 'coroa': { this.ponto(e.p, F, p); this._coroa(t, p, e.r ?? 1, e.h ?? 1, e.vida ?? .9, e.tinta); break; }
      case 'marca': { this.ponto(e.p, F, p); p.y = cen.chao(p.x, p.z, p.y); this._marca(t, p, e.r ?? 1, e.modo ?? 0, e.cor || 'ouro', e.vida ?? 9); break; }
      case 'raio': { const k = this.raios.novo(t, e.vida ?? .3), u = k.u; this.ponto(e.p, F, u.uC.value); this.ponto(e.ate, F, u.uX.value); u.uL.value = e.l ?? .5; u.uAmp.value = e.amp ?? 1.5; u.uSem.value = (t * 7.13) % 1; u.uCor.value.setRGB(...cor(e.cor || [.7, .75, 1.4])); break; }
      case 'cardume': { const k = this.card.novo(t, e.dur ?? 1.6), u = k.u; this.ponto(e.de, F, u.uC.value); this.ponto(e.ate, F, u.uX.value); u.uM.value.addVectors(u.uC.value, u.uX.value).multiplyScalar(.5).add(a2.set(...(e.arco || [0, 1.5, 0]))); u.uEsc.value = e.esc ?? .32; u.uAbre.value = e.abre ?? 1.2; if (e.segue) k.segue = o => this.ponto(e.ate, f.fig, o.u.uX.value); break; }
      case 'luz': this.brilha(t, e.p, e.cor || 'ouro', e.i ?? 30, e.dur ?? .5); break;
      case 'fumaca': { this.ponto(e.p, F, p); this._borrao(t, p, e.f ?? 1); break; }
      case 'chama': { this.jan.push({ a: t, b: t + e.dur, q: e.q, m: 'chama', p: e.p, taxa: e.taxa ?? 40, par: e.par || 'brasa', cor: e.cor, o: e }); break; }
      case 'balanco': cen.balanco && cen.balanco.push({ t, f: e.f ?? .05, i: e.i }); break;
      case 'onda': agua && (this.ponto(e.p, F, p), cen.onda(p.x, p.z, t, e.f ?? 1)); break;
      default: if (cen.evento) cen.evento(e, f, this);
    }
  }
  _eixo(n, F, out) { const [q, s] = n.split('.'); const L = F[q]; if (s === 'lado') return out.set(Math.cos(L.yaw), 0, -Math.sin(L.yaw)); return out.set(Math.sin(L.yaw), 0, Math.cos(L.yaw)); }
  _marca(t, p, r, tipo, c, vida) { const k = this.marcas.novo(t, vida), u = k.u; u.uC.value.copy(p).add(a6.set(0, .012 + (this.marcas.i % 9) * .0012, 0)); u.uR.value = r; u.uG.value = (t * 91) % 6.28; u.uTipo.value = tipo; u.uSem.value = (t * 3.7) % 1; u.uCor.value.setRGB(...cor(c)); }
  _coroa(t, p, r, h, vida, tinta) { const k = this.coroa.novo(t, vida), u = k.u; u.uC.value.copy(p); u.uR.value = r; u.uH.value = h; u.uSem.value = (t * 5.3) % 1; u.uTin.value = tinta ? 1 : 0; }
  _borrao(t, p, k) {         // fumaca de tinta do teleporte
    this.jorro(t, p, 16 * k, { tipo: 'fumo', cor: [.020, .010, .036], v: [.6, 2.6], vida: [.45, 1.0], tam: [.35, .85], grav: -.4, arr: 4, raio: .35 }); this.jorro(t, p, 26 * k, { tipo: 'gota', cor: 'tinta', v: [1.5, 5], vida: [.35, .8], tam: [.02, .07], raio: .3 }); this.jorro(t, p, 12 * k, { tipo: 'brasa', cor: 'violeta', v: [.5, 2], vida: [.5, 1.1], tam: [.03, .06], grav: -.5, arr: 2, raio: .4 }); this.jorro(t, p, 1, { tipo: 'borrao', cor: 'tinta', v: [0, 0], vida: [.34, .34], tam: [2.1 * k, 2.3 * k], grav: 0, giro: 0 });
  }
  _batida(t, p, k, c, f) {   // corpo ou pe forte no chao
    const cen = f.cen; if (cen.onda) { cen.onda(p.x, p.z, t, 1.4 * k); cen.onda(p.x, p.z, t + .12, .9 * k); this._coroa(t, p, .75 * k + .25, 1.0 * k, .55 + .35 * k); this.jorro(t, p, 46 * k, { tipo: 'agua', cor: 'agua', v: [1.5, 5.5 * k], vida: [.5, 1.1], tam: [.02, .06], meia: true, chao: p.y, dir: a3.set(0, 1, 0), esp: .8 }); }
    else { if (cen.temChao !== false) this._marca(t, p, 1.3 * k, 0, c, 10); this.jorro(t, p, 16 * k, { tipo: 'po', cor: cen.corPo || [.30, .28, .26], v: [1.2, 4 * k], vida: [.5, 1.1], tam: [.35, .8], grav: -.4, arr: 3.5, plano: .22, meia: true }); this.jorro(t, p, 16 * k, { tipo: 'lasca', cor: cen.corLasca || [.24, .22, .21], v: [2, 6 * k], vida: [.6, 1.3], tam: [.04, .11], meia: true, giro: 18 }); if (cen.corFolha) this.jorro(t, p, 26 * k, { tipo: 'folha', cor: cen.corFolha, v: [1.5, 5], vida: [1.2, 2.6], tam: [.06, .11], grav: 2.2, arr: 1.8, meia: true, giro: 9 }); }
    this.anel(t, a2.copy(p).setY(p.y + .05), a3.set(0, 1, 0), { r: 2.6 * k, vida: .5, i: .6, cor: cen.onda ? 'agua' : c });
  }
  _impacto(e, f) {
    const F = f.fig, t = e.t, p = V(), A = F[e.q], D = F[e.d], k = 1 + .6 * e.forte; e.ponto(F, p); a2.subVectors(D.pos, A.pos).setY(0).normalize(); const dir = V().copy(a2), chao = D.pos.y; this.chaoY = chao;
    const ouro = e.q === 'b';
    if (e.met) {             // metal com metal, ou defesa
      const du = e.arma || ouro ? 1 : .5; this.jorro(t, p, 26 * k * du, { tipo: 'faisca', cor: ouro ? 'ouro' : [1, .62, .30], v: [2.5, 8 * k], vida: [.18, .5], tam: [.010, .022], dir: a3.copy(dir).multiplyScalar(-.3).setY(.5), esp: 1.3 }); this.jorro(t, p, 1, { tipo: 'estrela', cor: ouro ? 'ouro' : [.85, .6, 1], v: [0, 0], vida: [.11, .11], tam: [.8 * k, .8 * k], grav: 0 });
      this.anel(t, p, dir, { r: .7 * k, vida: .26, i: .9, cor: ouro ? 'ouro' : 'violeta' }); if (!ouro) this.jorro(t, p, 8 * k, { tipo: 'gota', cor: 'tinta', v: [1.5, 5], vida: [.3, .7], tam: [.02, .05] });
    } else if (ouro) {       // pancada do Bronze: som vira luz
      this.jorro(t, p, 22 * k, { tipo: 'faisca', cor: 'ouro', v: [2, 9 * k], vida: [.2, .5], tam: [.012, .028], dir, esp: 1.1 }); this.jorro(t, p, 1, { tipo: 'estrela', cor: 'ouro', v: [0, 0], vida: [.14, .14], tam: [1.2 * k, 1.2 * k], grav: 0 }); this.anel(t, p, dir, { r: 1.0 * k, vida: .34, tipo: 0 }); this.anel(t + .02, a3.copy(p).addScaledVector(dir, .1), dir, { r: .85 * k, vida: .5, tipo: 2, i: .9, n: e.forte > 1 ? [7, 4] : e.forte ? [6, 3] : [4, 2] }); this.jorro(t, p, 7, { tipo: 'gota', cor: 'tinta', v: [2, 6], vida: [.4, .8], tam: [.02, .06], dir, esp: .8 });
      if (e.forte) { const o = this.esf.novo(t, .45 + .15 * e.forte), u = o.u; u.uC.value.copy(p); u.uR0.value = .1; u.uR1.value = 1.3 * k; u.uCor.value.setRGB(...CORES.ouro); u.uI.value = .7; this.anel(t + .05, a3.copy(p).addScaledVector(dir, .5), dir, { r: 1.9 * k, vida: .55, tipo: 1, i: .7 }); }
    } else {                 // golpe do Breu: borrao de tinta
      this.jorro(t, p, 1, { tipo: 'borrao', cor: 'tinta', v: [0, 0], vida: [.30, .30], tam: [1.0 * k, 1.1 * k], grav: 0, giro: 0 }); this.jorro(t, p, 20 * k, { tipo: 'gota', cor: 'tinta', v: [2, 7 * k], vida: [.3, .8], tam: [.02, .065], dir, esp: .9 }); this.jorro(t, p, 10 * k, { tipo: 'faisca', cor: 'violeta', v: [2, 7], vida: [.15, .4], tam: [.010, .022], dir, esp: 1 }); this.anel(t, p, dir, { r: .8 * k, vida: .28, cor: 'violeta', i: .8 }); this.jorro(t, p, 1, { tipo: 'estrela', cor: 'violeta', v: [0, 0], vida: [.10, .10], tam: [.8 * k, .8 * k], grav: 0 });
      if (e.forte && e.arma) this._pincelada({ t, p: [p.x, p.y, p.z], q: e.q, r: 1.1 * k, l: .34 * k, incl: 30, vida: .6 }, f);
    }
    this.brilha(t, p, ouro ? 'ouro' : 'violeta', (e.met ? 8 : 13) * k, .20 + .1 * e.forte);
    if (e.forte && f.cen.onda) f.cen.onda(D.pos.x, D.pos.z, t, .8 * e.forte); if (e.forte > 1 && D.pos.y < .2 && !f.cen.onda && f.cen.temChao !== false) this._marca(t, a3.copy(D.pos), 1.6, 0, ouro ? 'ouro' : 'violeta', 9);
    if (D.u) D.flash = { t, f: e.met ? .14 : .34 + .12 * e.forte };
  }
  _pincelada(e, f) {         // grande risco no ar. incl = inclinacao do arco; vel = anda para a frente
    const c = e.tipo === 'lua' ? this.luas : this.pinc, k = c.novo(e.t, e.vida ?? .6), u = k.u, L = f.fig[e.q]; this.ponto(e.p || (e.q + '.peito'), f.fig, u.uC.value); if (e.sobe) u.uC.value.y += e.sobe;
    const yw = e.yaw !== undefined ? e.yaw * Math.PI / 180 : L ? L.yaw : 0, inc = (e.incl ?? 0) * Math.PI / 180; const z = a2.set(Math.sin(yw), 0, Math.cos(yw)), x = a3.set(Math.cos(yw), 0, -Math.sin(yw)), y = a4.set(0, 1, 0);
    if (e.alvo) { this.ponto(typeof e.alvo !== 'string' || e.alvo.includes('.') ? e.alvo : e.alvo + '.peito', f.fig, a6); z.subVectors(a6, u.uC.value).normalize(); x.set(z.z, 0, -z.x).normalize(); y.crossVectors(z, x); u.uC.value.addScaledVector(z, -Math.max(0, (e.r ?? 1.4) - .7)); }      // voa ate o alvo, saindo da lamina
    if (e.frontal) { u.uX.value.copy(x).multiplyScalar(Math.cos(inc)).addScaledVector(y, Math.sin(inc)); u.uY.value.copy(x).multiplyScalar(-Math.sin(inc)).addScaledVector(y, Math.cos(inc)); }   // de frente, como um circulo
    else { u.uY.value.copy(z); u.uX.value.copy(x).multiplyScalar(Math.cos(inc)).addScaledVector(y, Math.sin(inc)); if (e.inv) u.uX.value.negate(); }
    u.uR.value = e.r ?? 1.4; u.uL.value = e.l ?? .5; const ab = (e.abre ?? 170) * Math.PI / 180, m0 = (e.meio ?? 90) * Math.PI / 180; u.uA0.value = m0 - ab / 2; u.uA1.value = m0 + ab / 2; u.uCor.value.setRGB(...cor(e.cor || (e.tipo === 'lua' ? 'ouro' : 'violeta'))); u.uCresce.value = e.cresce ?? 6; u.uSem.value = (e.t * 4.31) % 1; u.uCurva.value = e.curva ?? 0; u.uVel.value.copy(z).multiplyScalar(e.vel ?? 0);
  }

  // ------------------------------------------------ a cada quadro
  atualizar(t, dt, f) {
    const F = f.fig;
    for (let i = this.jan.length - 1; i >= 0; i--) { const j = this.jan[i]; if (t > j.b + .02) { this.jan.splice(i, 1); continue; } const L = F[j.q]; if (!L || !L.visivel || t < j.a) continue;
      if (j.m === 'lam') { if (L.pontaLamina && this.rl[j.q]) this.rl[j.q].guarda(t, a1.lerpVectors(L.baseLamina, L.pontaLamina, .12), L.pontaLamina); }
      else if (j.m === 'chama') { const q = j.taxa * dt, n = Math.floor(q) + ((Math.sin(t * 9173.1) * .5 + .5) < q % 1 ? 1 : 0); if (n > 0) { this.ponto(j.p, F, a1); this.jorro(t, V().copy(a1), n, { tipo: j.par, cor: j.cor || 'ouro', v: j.o.v || [.2, .9], vida: j.o.vida || [.4, 1.1], tam: j.o.tam || [.02, .05], grav: j.o.grav ?? -1.2, arr: 1.5, raio: j.o.raio ?? .2, adit: j.o.adit }); } }
      else for (const S of j.m === 'RL' ? ['L', 'R'] : [j.m]) { const k = (j.q === 'b' ? 'b' : 'n') + S, R = this.rm[k]; if (!R) continue; const os = S[0] === 'p' ? 'dedo' + S[1] : S === 'rabo' ? 'cauda10' : S === 'jR' ? 'canelaR' : 'mao' + S; if (!L.o[os]) continue; L.osso(os, a1); L.osso(S[0] === 'p' ? 'pe' + S[1] : S === 'rabo' ? 'cauda9' : 'ante' + S, a2); a3.subVectors(a1, a2).normalize(); const w = S[0] === 'p' ? .11 : .085; a4.subVectors(f.cam.position, a1).cross(a3); if (a4.lengthSq() < 1e-6) a4.set(0, 1, 0); a4.normalize(); R.guarda(t, a5.copy(a1).addScaledVector(a3, -w * .2).addScaledVector(a4, w), a6.copy(a1).addScaledVector(a3, w * .6).addScaledVector(a4, -w)); } }
    for (const k in this.rl) this.rl[k].desenha(t); for (const k in this.rm) this.rm[k].desenha(t);
    for (const c of this.camadas) c.atualiza(t); this.card.atualiza(t); this.ad.envia(); this.no.envia();
    // luzes: a mais forte de cada cor
    let mo = 0, mv = 0; for (let i = this.luz.length - 1; i >= 0; i--) { const l = this.luz[i], d = (t - l.t) / l.dur; if (d > 1) { this.luz.splice(i, 1); continue; } if (d < 0) continue; const I = l.i * (1 - d) * (1 - d), v = l.c === 'violeta'; if (I > (v ? mv : mo)) { const Lz = v ? this.luzV : this.luzO; this.ponto(typeof l.p === 'object' && l.p.isVector3 ? [l.p.x, l.p.y, l.p.z] : l.p, F, Lz.position); if (v) mv = I; else mo = I; if (!v) Lz.color.setRGB(...(l.c === 'ouro' ? [1, .56, .20] : cor(l.c))); } }
    const en = q => F[q] && F[q].visivel ? F[q].u.uEnergia.value : 0; const eb = Math.min(9, en('b') * 5), ev = Math.min(5, en('n') * 3); if (mo < eb) { this.luzO.color.setRGB(1, .56, .20); F.b.osso('peito', this.luzO.position); this.luzO.position.y += .1; a1.set(Math.sin(F.b.yaw), 0, Math.cos(F.b.yaw)); this.luzO.position.addScaledVector(a1, .55); mo = eb; } if (mv < ev) { F.n.osso('peito', this.luzV.position); a1.set(Math.sin(F.n.yaw), 0, Math.cos(F.n.yaw)); this.luzV.position.addScaledVector(a1, .5); mv = ev; }
    this.luzO.intensity = mo; this.luzV.intensity = mv;
  }
  ondasTela(t, T, cam, saida) {   // ondas de choque projetadas na tela
    for (const s of saida) s.w = 0; let i = 0; for (let k = this.choq.length - 1; k >= 0; k--) { const c = this.choq[k], d = (T - (c.T ??= T)) / c.dur; if (d >= 1) { this.choq.splice(k, 1); continue; } if (i > 3) break; a1.copy(c.p).project(cam); if (a1.z > 1) continue; const di = Math.max(1, c.p.distanceTo(cam.position)); saida[i++].set(a1.x * .5 + .5, a1.y * .5 + .5, d * 1.5 * c.v * Math.min(1.6, 7 / di), c.f * (1 - d) * (1 - d) * Math.min(1, 6 / di)); }
  }
}
const m = (a, x) => Array.isArray(a) ? a[0] + (a[1] - a[0]) * x : a;
