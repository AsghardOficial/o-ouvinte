// Agua espelhada: reflexo de verdade (a cena vista por baixo), ondas em anel, manchas de tinta e desenhos de som.
import * as THREE from '../lib/three.js';
import { G } from '../ruido.js';
import { V } from './util.js';

const zero4 = (n, t) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, t, 0));
export class Agua {
  constructor(o) {
    this.ref = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 }); this.camR = new THREE.PerspectiveCamera(); this.iO = 0;
    const u = this.u = { ...G, uRef: { value: this.ref.texture }, uMR: { value: new THREE.Matrix4() }, uOnda: { value: zero4(20, -99) }, uTintas: { value: zero4(10, 0) }, uCim: { value: new THREE.Vector4(0, 0, 0, 0) }, uCimN: { value: new THREE.Vector2(5, 3) }, uFogC: { value: new THREE.Color() }, uFogD: { value: .01 }, uCorS: { value: new THREE.Color(1, .60, .18) }, uAgito: { value: 1 }, ...o.u };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `precision highp sampler3D; varying vec3 vW; varying vec4 vR; varying vec2 vG; uniform mat4 uMR; uniform float uTempo; uniform sampler2D uR2; ${o.vdecl || ''} void main(){ vec4 w = modelMatrix * vec4(position, 1.); vG = vec2(0.); vR = uMR * w; ${o.vert || ''} vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp sampler3D; varying vec3 vW; varying vec4 vR; varying vec2 vG; uniform sampler2D uRef, uR2; uniform sampler3D uG3, uR3; uniform float uTempo, uFogD, uAgito; uniform vec4 uOnda[20], uTintas[10], uCim; uniform vec2 uCimN; uniform vec3 uFogC, uCorS; ${o.decl || ''}
      void main(){ vec3 V = cameraPosition - vW; float z = length(V); V /= z; vec2 p = vW.xz; float lon = smoothstep(90., 6., z);
        vec2 g = (texture(uG3, vec3(p * .055, uTempo * .012)).xy * 2. - 1.) * .022 + (texture(uG3, vec3(p.yx * .16 + .3, uTempo * .03)).xy * 2. - 1.) * .020 * lon + (texture(uG3, vec3(p * .52, uTempo * .06)).xy * 2. - 1.) * .007 * lon; g *= uAgito;
        float cr = 0.; for (int i = 0; i < 20; i++) { vec4 o = uOnda[i]; float t = uTempo - o.z; if (o.w <= 0. || t < 0. || t > 5.) continue; vec2 d = p - o.xy; float r = length(d) + 1e-3, k = r - t * (1.5 + o.w * .5); float e = o.w * exp(-t * 1.05) * exp(-k * k * 3.6) / (1. + r * .22); float f = sin(k * 13.); g += d / r * f * e * .62; cr += smoothstep(.35, .9, cos(k * 13.)) * e; }
        g += vG; vec3 N = normalize(vec3(-g.x, 1., -g.y)); float nv = max(dot(N, V), 0.02); float F = .06 + .94 * pow(1. - nv, 3.6);
        vec2 uv = vR.xy / vR.w; uv += g * vec2(.36, 1.15) * mix(1.1, .28, smoothstep(4., 60., z)); vec2 bo = vec2(.0016, .0045) * (1. + 2. * smoothstep(6., 50., z)); vec3 ref = texture(uRef, clamp(uv, .002, .998)).rgb * .4 + (texture(uRef, clamp(uv + bo, .002, .998)).rgb + texture(uRef, clamp(uv - bo, .002, .998)).rgb + texture(uRef, clamp(uv + bo.yx * vec2(-.4, .4), .002, .998)).rgb) * .2; ref = min(ref, vec3(24.));
        ${o.refl || ''} vec3 fundo = ${o.fundo}, crista = ${o.crista};
        float ti = 0.; for (int i = 0; i < 10; i++) { vec4 o = uTintas[i]; if (o.w <= 0.) continue; vec2 d = p - o.xy; float n = texture(uR2, p * .13 + uTempo * .006).r * .7 + texture(uR2, p * .42 - uTempo * .01).r * .3; ti = max(ti, smoothstep(.0, -.20, length(d) / max(o.z, .01) - .55 - n * .85) * o.w); }
        vec3 c = mix(fundo, ref, clamp(F * .93 + .10, 0., 1.)); c = mix(c, vec3(.003, .002, .008) + ref * F * .55, ti); c += crista * cr * .16; ${o.extra || ''}
        if (uCim.w > 0.) { vec2 q = (p - uCim.xy); float r = length(q), R = uCim.z; vec2 s = q / max(R, .01) * 3.14159; float a = cos(uCimN.x * s.x) * cos(uCimN.y * s.y) - cos(uCimN.y * s.x) * cos(uCimN.x * s.y); float b = cos(r * 9. - uTempo * 7.); float k = smoothstep(.10, .0, abs(a)) * (.7 + .5 * b) + smoothstep(.06 + .02 * r, .0, abs(r - R)) * 1.6; k *= smoothstep(R * 1.04, R * .96, r); c += uCorS * k * uCim.w * 1.3; }
        float f = 1. - exp(-uFogD * uFogD * z * z * 1.4); c = mix(c, uFogC, f * .9); gl_FragColor = vec4(c, 1.); }` });
    this.malha = new THREE.Mesh(o.geo || new THREE.PlaneGeometry(760, 760).rotateX(-Math.PI / 2), m); this.malha.frustumCulled = false;
  }
  onda(x, z, t, f) { this.u.uOnda.value[this.iO++ % 20].set(x, z, t, f); }
  limpar() { for (const o of this.u.uOnda.value) o.set(0, 0, -99, 0); for (const o of this.u.uTintas.value) o.w = 0; this.u.uCim.value.w = 0; }
  trilhas(t, f) {                           // manchas e desenhos vindos do roteiro: trilhas 'mancha' e 'cim' e eventos
    const tr = f.ato.tr; if (tr.cim) { const c = tr.cim.val(t); this.u.uCim.value.set(...c); } if (tr.cimN) this.u.uCimN.value.set(...tr.cimN.val(t));
    for (let i = 0; i < 10; i++) { const m = tr['mancha' + i]; if (m) this.u.uTintas.value[i].set(...m.val(t)); }
  }
  refletir(r, cam, f) {
    const q = f.q, w = Math.max(2, Math.round(f.motor.w * (q.reflexo ?? .5))), h = Math.max(2, Math.round(f.motor.h * (q.reflexo ?? .5))); if (this.ref.width !== w || this.ref.height !== h) this.ref.setSize(w, h);
    const c = this.camR, p = cam.position; c.projectionMatrix.copy(cam.projectionMatrix); c.near = cam.near; c.far = cam.far; const d = V(0, 0, -1).applyQuaternion(cam.quaternion), u = V(0, 1, 0).applyQuaternion(cam.quaternion);
    c.position.set(p.x, -p.y, p.z); c.up.set(u.x, -u.y, u.z).negate(); c.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); c.updateMatrixWorld(); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.u.uMR.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.malha.visible = false; f.efeitos && f.efeitos.reflexo(true); r.setRenderTarget(this.ref); r.clear(); r.render(f.cena, c); r.shadowMap.autoUpdate = false; f.efeitos && f.efeitos.reflexo(false); this.malha.visible = true;
  }
}
