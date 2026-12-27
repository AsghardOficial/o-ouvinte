// Ferramentas comuns dos cenarios: materiais com desgaste calculado por pixel, ceu, sinos, neblina e luz ambiente.
import * as THREE from '../lib/three.js';
import { G, semente } from '../ruido.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export { semente };

// material padrao + trecho de shader que pinta usando a posicao no mundo. Variaveis: base, asp, met, inc (relevo), brilho, W, N
export function matRuido({ cor = '#888', asp = .85, metal = 0, frag = '', vert = '', decl = '', declV = '', u = {}, chave = '', local = false, ...opc } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: cor, roughness: asp, metalness: metal, ...opc });
  m.userData.u = u;
  m.customProgramCacheKey = () => 'ruido' + chave + frag.length + '_' + vert.length + local;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, G, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vNw; varying vec2 vU; varying float vId; uniform float uTempo;\n${declV}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vU = uv; vId = 0.;\n #ifdef USE_INSTANCING\n vId = float(gl_InstanceID);\n #endif\n ${vert}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4(transformed, 1.); mat3 nm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q; nm = nm * mat3(instanceMatrix);
        #endif
        vNw = nm * objectNormal; vW = ${local ? 'position' : '(modelMatrix * q).xyz'}; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; uniform sampler3D uR3, uG3, uC3; uniform sampler2D uR2; uniform float uTempo; varying vec3 vW, vNw; varying vec2 vU; varying float vId; vec3 gInc, gBr; float gAsp, gMet;
      float linha(float x, float w){ float f = fwidth(x) + 1e-5; return 1. - smoothstep(w - f, w + f, abs(x)); }
      float hh(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
      vec3 gr(vec3 p){ return texture(uG3, p).rgb * 2. - 1.; } vec3 ce(vec3 p){ return texture(uC3, p).rgb * 2. - 1.; }\n${decl}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 W = vW, N = normalize(vNw); vec3 base = diffuseColor.rgb, inc = vec3(0.), brilho = vec3(0.); float asp = roughness, met = metalness; float perto = 1. - smoothstep(8., 60., vViewPosition.z);
        ${frag}
        diffuseColor.rgb = base; gInc = inc * perto; gBr = brilho; gAsp = asp; gMet = met; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gAsp, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMet;')
      .replace('#include <normal_fragment_maps>', `{ vec3 gi = (viewMatrix * vec4(gInc, 0.)).xyz; normal = normalize(normal - (gi - normal * dot(gi, normal))); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gBr;');
    m.userData.shader = s;
  };
  return m;
}

export const pedra = (o = {}) => matRuido({ cor: '#6d7076', asp: .9, chave: 'pedra', frag: `
  vec4 a = texture(uR3, W * ${(o.esc ?? .16).toFixed(3)}), b = texture(uR3, W * ${((o.esc ?? .16) * 4.3).toFixed(3)} + .3);
  base *= .50 + .75 * a.r + .28 * (b.b - .5); base = mix(base, base * vec3(.62, .60, .66), smoothstep(.55, .75, b.r));
  float mu = smoothstep(.30, .80, N.y * .7 + a.a * .6 + (b.r - .5) * .6 - .15) * ${(o.musgo ?? .8).toFixed(2)};
  base = mix(base, vec3(.045, .095, .050) * (.6 + b.b), mu); asp = mix(.86, .97, mu); float um = smoothstep(${(o.agua ?? -9).toFixed(1)} + .9, ${(o.agua ?? -9).toFixed(1)}, W.y - a.r * .5); base *= 1. - um * .55; asp = mix(asp, .28, um * .8);
  inc = gr(W * ${((o.esc ?? .16) * 2.2).toFixed(3)}) * .55 + gr(W * ${((o.esc ?? .16) * 7).toFixed(3)}) * .28 + ce(W * ${((o.esc ?? .16) * 3).toFixed(3)}) * .18; ${o.frag || ''}`, u: o.u || {}, decl: o.decl || '', chave: 'pedra' + (o.chave || ''), ...o.mat });

export const madeira = (o = {}) => matRuido({ cor: o.cor || '#5b3a24', asp: .72, chave: 'madeira' + (o.chave || ''), frag: `
  vec3 q = vec3(vU.x * 2.6, vU.y * ${(o.fio ?? .35).toFixed(2)}, vId * .173); float f = texture(uR3, q * vec3(3., 1., 1.)).b, l = texture(uR3, q * vec3(7., .8, 1.) + .2).b, n = texture(uR3, W * .3).r;
  base *= .55 + .55 * f + .35 * (l - .5) + .35 * (n - .5); base *= .78 + .44 * hh(vId + 3.); base = mix(base, vec3(.030, .022, .020), smoothstep(.62, .80, texture(uR3, q * vec3(5., .5, 1.) + .6).r) * .7);
  inc = gr(W * vec3(3.)) * .16 + (l - .5) * N.zxy * .6; asp = .60 + .3 * f; ${o.frag || ''}`, decl: o.decl || '', u: o.u || {}, ...o.mat });

// bronze antigo de sino: dourado gasto nas quinas, azinhavre nas reentrancias, faixas gravadas por altura (vU.y)
export const bronzeSino = (o = {}) => matRuido({ cor: '#b9813a', asp: .34, metal: 1, chave: 'sino' + (o.chave || ''), u: { uAceso: { value: 0 }, uCorA: { value: new THREE.Color(1, .56, .14) }, uTintaS: { value: 0 }, ...(o.u || {}) },
  decl: 'uniform float uAceso, uTintaS; uniform vec3 uCorA;' + (o.decl || ''), frag: `
  float e = ${(o.esc ?? 1).toFixed(3)}; vec4 a = texture(uR3, W * .22 * e), b = texture(uR3, W * 1.7 * e + .3); float v = vU.y, h = vU.x;
  float fr = linha(v - .10, .0035) + linha(v - .125, .0035) + linha(v - .30, .003) + linha(v - .56, .003) + linha(v - .585, .003) + linha(v - .80, .003);
  vec2 p = vec2(fract(h * 12.) - .5, (v - .43) * 5.2); float r = length(p); fr += (linha(r - .40, .014) + linha(r - .29, .010) + linha(r - .17, .012) + 1. - smoothstep(.045, .06, r)) * step(abs(v - .43), .12);
  vec2 p2 = vec2(fract(h * 24.) - .5, (v - .69) * 7.); fr += linha(abs(p2.x) + abs(p2.y) - .33, .020) * step(abs(v - .69), .09); fr = clamp(fr, 0., 1.);
  float vel = smoothstep(.42, .80, a.r * .62 + b.r * .40 + fr * .22 - N.y * .16); vel = max(vel, smoothstep(.66, .82, texture(uR3, vec3(h * 6., v * .7, 1.)).r) * .8);
  base = mix(base * (.72 + .5 * b.b), vec3(.075, .245, .215) * (.7 + .6 * b.r), vel * .80); base *= 1. - fr * .55; asp = mix(.28 + .16 * b.b, .82, vel); met = 1. - vel * .80;
  inc = ce(W * 1.1 * e) * .10 + gr(W * 4. * e) * .08; brilho = uCorA * uAceso * (fr * 2.4 + .10);
  if (uTintaS > 0.) { float k = smoothstep(.02, -.02, texture(uR3, W * .35 * e + .2).r * .6 + v * .5 - uTintaS); base = mix(base, vec3(.008, .006, .014), k); met *= 1. - k; asp = mix(asp, .12, k); brilho *= 1. - k; } ${o.frag || ''}`, ...o.mat });

// perfil de sino (raio 1 na boca, altura 1.15)
export function geoSino(seg = 48, oco = true) {
  const p = [[.0, 1.15], [.20, 1.15], [.42, 1.12], [.54, 1.05], [.585, .95], [.60, .80], [.625, .62], [.665, .44], [.73, .27], [.82, .13], [.93, .035], [1.0, .0], [.985, -.02], [.94, -.015]];
  if (oco) p.push([.86, .06], [.74, .20], [.64, .40], [.585, .62], [.555, .85], [.50, .99], [.30, 1.05], [0, 1.06]);
  const pts = new THREE.SplineCurve(p.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(oco ? 54 : 34); pts[0].x = 0; pts.at(-1).x = Math.max(0, pts.at(-1).x);
  const g = new THREE.LatheGeometry(pts.reverse(), seg), uv = g.attributes.uv, ps = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setY(i, ps.getY(i) / 1.15); g.computeVertexNormals();
  // costura das normais no fecho
  const n = g.attributes.normal, L = pts.length; for (let j = 0; j < L; j++) { const a = j, b = seg * L + j, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), k = 1 / Math.hypot(x, y, z); n.setXYZ(a, x * k, y * k, z * k); n.setXYZ(b, x * k, y * k, z * k); }
  return g;
}
export function geoAlca(k = 1) { const c = new THREE.CatmullRomCurve3([V(-.17, 1.10, 0), V(-.19, 1.24, 0), V(-.10, 1.36, 0), V(.10, 1.36, 0), V(.19, 1.24, 0), V(.17, 1.10, 0)]); return new THREE.TubeGeometry(c, 14, .045 * k, 8); }

export function juntarGeo(lista) {     // junta varias geometrias com posicao, normal e uv
  let n = 0, m = 0; for (const g of lista) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array(m); let a = 0, b = 0;
  for (const g of lista) { const c = g.attributes.position.count; P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, a * 2); if (g.index) for (let i = 0; i < g.index.count; i++) I[b++] = g.index.getX(i) + a; else for (let i = 0; i < c; i++) I[b++] = i + a; a += c; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); r.setIndex(new THREE.BufferAttribute(I, 1)); return r;
}
export function amassar(g, amp, esc, s = 1) {   // irregularidade de pedra talhada a mao
  const p = g.attributes.position, r = semente(s), ph = [r() * 9, r() * 9, r() * 9];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = (a, b, c) => Math.sin(x * esc * a + ph[0]) * Math.cos(y * esc * b + ph[1]) + Math.sin(z * esc * c + ph[2] + x * esc * .7); p.setXYZ(i, x + f(1, 1.3, .8) * amp, y + f(.7, 1, 1.4) * amp * .6, z + f(1.2, .8, 1) * amp); }
  g.computeVertexNormals(); return g;
}
export function caixa(w, h, d, bis = .06, seg = 3) {      // bloco com quinas chanfradas
  const g = new THREE.BoxGeometry(w, h, d, seg, Math.max(2, seg * 2), seg), p = g.attributes.position, hx = w / 2, hy = h / 2, hz = d / 2;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ax = Math.abs(x) > hx - 1e-4, ay = Math.abs(y) > hy - 1e-4, az = Math.abs(z) > hz - 1e-4; if (ax + ay + az > 1) { if (ax) x -= Math.sign(x) * bis; if (ay) y -= Math.sign(y) * bis; if (az) z -= Math.sign(z) * bis; } p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g;
}
export function instancias(geo, mat, lista, som = true) {  // lista de Matrix4
  const m = new THREE.InstancedMesh(geo, mat, lista.length); lista.forEach((x, i) => m.setMatrixAt(i, x)); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.castShadow = som; m.receiveShadow = true; return m;
}
const _p = V(), _q = new THREE.Quaternion(), _s = V(), _e = new THREE.Euler();
export const matriz = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));

// ruido e utilidades de ceu em GLSL
export const GLSL_CEU = `
  float h1(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  vec3 estrelas(vec3 d, float t, float dens){ vec3 c = vec3(0.); for (int k = 0; k < 2; k++) { float e = k == 0 ? 90. : 190.; vec3 p = d * e, i = floor(p), f = fract(p) - .5; float r = h1(i + float(k) * 7.); if (r > dens) { vec3 o = (vec3(h1(i + 1.), h1(i + 2.), h1(i + 3.)) - .5) * .5; float q = length(f - o); float b = pow((r - dens) / (1. - dens), 3.) * (k == 0 ? 3.2 : 1.4); c += mix(vec3(.65, .78, 1.), vec3(1., .85, .7), h1(i + 5.)) * b * smoothstep(.16, .0, q) * (.75 + .25 * sin(t * 2.5 + r * 900.)); } } return c; }`;

export function domo(frag, u, raio = 380) {   // ceu: esfera grande com shader proprio (cor HDR)
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: { ...G, ...u },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `precision highp sampler3D; varying vec3 vD; uniform float uTempo; uniform sampler3D uR3; uniform sampler2D uR2; ${GLSL_CEU} ${frag}
      void main(){ gl_FragColor = vec4(min(ceu(normalize(vD)), vec3(40.)), 1.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(raio, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}
export function ambienteDe(r, objs, sigma = .02, luzes = []) {   // luz ambiente a partir do proprio ceu
  const c = new THREE.Scene(); const pais = objs.map(o => o.parent); objs.forEach(o => c.add(o)); luzes.forEach(o => c.add(o));
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(c, sigma, .1, 1000).texture; p.dispose(); objs.forEach((o, i) => pais[i] ? pais[i].add(o) : c.remove(o)); return t;
}
export function placaLuz(cor, i, pos, w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); return m; }

// lencois de neblina: placas grandes e macias que andam devagar
export function neblina(n, area, y, tam, cor, op, s = 5) {
  const r = semente(s), g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = area[0] + (area[1] - area[0]) * Math.sqrt(r()); A.set([Math.cos(a) * d, y[0] + (y[1] - y[0]) * r(), Math.sin(a) * d, tam[0] + (tam[1] - tam[0]) * r()], i * 4); B.set([r(), r(), .7 + .6 * r(), r() * 6.28], i * 4); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...G, uCor: { value: new THREE.Color(cor) }, uOp: { value: op }, uVento: { value: new THREE.Vector2(.25, .1) } },
    vertexShader: `attribute vec4 aA, aB; varying vec2 vU; varying vec4 vB; varying float vZ; uniform float uTempo; uniform vec2 uVento; void main(){ vU = uv; vB = aB; vec3 c = aA.xyz; c.xz += uVento * sin(uTempo * .05 + aB.w) * 8.; vec4 v = viewMatrix * vec4(c, 1.); v.xy += position.xy * vec2(aA.w * aB.z * 2.2, aA.w * .55); vZ = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 vU; varying vec4 vB; varying float vZ; uniform sampler2D uR2; uniform float uTempo, uOp; uniform vec3 uCor; void main(){ vec2 p = vU * 2. - 1.; float n = texture2D(uR2, vU * vec2(.55, .3) + vB.xy + uTempo * vec2(.006, .002)).r * .65 + texture2D(uR2, vU * vec2(1.5, .8) + vB.yx - uTempo * .008).r * .35; float a = smoothstep(1., .1, length(p)) * smoothstep(.36, .74, n) * uOp * smoothstep(1.5, 9., vZ); gl_FragColor = vec4(uCor, a); }` });
  const k = new THREE.Mesh(g, m); k.frustumCulled = false; k.renderOrder = 5; return k;
}

// feixes de luz inclinados, com poeira passando dentro
export function feixes(n, raio, dir, alt, cor, forca, s = 5) {
  const r = semente(s), q = new THREE.PlaneGeometry(1, 1, 1, 8), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; const A = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = raio * Math.sqrt(r()); A.set([Math.cos(a) * d, Math.sin(a) * d, .6 + r() * 1.9, r()], i * 4); } g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
  const uFx = { value: 1 }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...G, uFx, uDir: { value: V(...dir).normalize() }, uAlt: { value: alt }, uCor: { value: new THREE.Color(cor) }, uFo: { value: forca } }, vertexShader: `attribute vec4 aA; varying vec2 vU; varying float vS, vZ; uniform vec3 uDir; uniform float uAlt; void main(){ vU = uv; vS = aA.w; vec3 c = vec3(aA.x, 0., aA.y) + uDir * uv.y * uAlt; vec3 l = normalize(cross(uDir, cameraPosition - c)); vec3 p = c + l * position.x * aA.z * (1. + .25 * uv.y); vec4 v = viewMatrix * vec4(p, 1.); vZ = -v.z; gl_Position = projectionMatrix * v; }`, fragmentShader: `varying vec2 vU; varying float vS, vZ; uniform sampler2D uR2; uniform float uTempo, uFx, uFo, uAlt; uniform vec3 uCor; void main(){ float x = abs(vU.x - .5) * 2.; float n = texture2D(uR2, vec2(vU.x * .35 + vS, vU.y * uAlt * .008 - uTempo * .012)).r * texture2D(uR2, vec2(vU.x * .8 + uTempo * .01, vS)).r * 2.3; float a = smoothstep(1., 0., x) * smoothstep(0., .12, vU.y) * smoothstep(1., .45, vU.y) * n * uFo * uFx * smoothstep(1., 5., vZ) * (.7 + .3 * sin(uTempo * .3 + vS * 20.)); gl_FragColor = vec4(uCor * a, a); }` })); m.frustumCulled = false; m.renderOrder = 6; m.userData.uFx = uFx; return m;
}
// poeira brilhando no ar
export function poeira(n, cx, cor, tam, s = 9) {
  const r = semente(s), q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; const A = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) A[i] = r(); g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...G, uCx: { value: V(...cx) }, uCor: { value: new THREE.Color(cor) }, uTam: { value: tam } }, vertexShader: `attribute vec4 aA; varying vec2 vU; varying float vB; uniform float uTempo, uTam; uniform vec3 uCx; void main(){ vU = position.xy * 2.; float t = uTempo; vec3 p = vec3((aA.x - .5) * uCx.x * 2., fract(aA.y - t * .004 * (.5 + aA.w)) * uCx.y, (aA.z - .5) * uCx.z * 2.) + vec3(sin(t * .3 + aA.w * 40.), 0., cos(t * .25 + aA.y * 50.)) * .5; vec4 v = viewMatrix * vec4(p, 1.); vB = (.25 + .75 * pow(.5 + .5 * sin(t * (.6 + aA.w) + aA.x * 80.), 3.)) * smoothstep(.6, 2.5, -v.z) * smoothstep(16., 7., -v.z); v.xy += position.xy * uTam * (.6 + aA.w); gl_Position = projectionMatrix * v; }`, fragmentShader: `varying vec2 vU; varying float vB; uniform vec3 uCor; void main(){ float r = length(vU); float a = exp(-r * r * 4.) * smoothstep(1., .6, r) * vB * .55; gl_FragColor = vec4(uCor * a, a); }` })); m.frustumCulled = false; m.renderOrder = 7; return m;
}

export class Cenario {
  constructor(filme) { this.f = filme; this.g = new THREE.Group(); this.g.visible = false; filme.cena.add(this.g); this.luz = { sol: [-.4, .8, .3], solCor: '#ffffff', solI: 2, ceu: '#334', chao: '#111', hemiI: .4, envI: 1, fog: '#101820', fogD: .012, rimCor: [.5, .7, 1.2], rimDir: [-.4, .5, -.8], sombraR: 5, chaveCor: '#ffffff', chaveI: 1 }; }
  chao() { return 0; }
  atualizar() { }
}

// some aos poucos quando fica entre a camera e quem luta (cordas, galhos): pontilhado fino, sem estalo quando a camera anda
export function sumirNaFrente(mat, a = .50, b = .84) {
  const antes = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => {
    antes?.call(mat, sh, r); sh.uniforms.uFoco = G.uFoco; sh.fragmentShader = 'uniform float uFoco;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float zc = vViewPosition.z, k = smoothstep(uFoco * ${a.toFixed(2)}, uFoco * ${b.toFixed(2)}, zc); if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= k) discard; }`);
  }; const chave = mat.customProgramCacheKey?.bind(mat); mat.customProgramCacheKey = () => (chave ? chave() : '') + '|some' + a + b; return mat;
}
