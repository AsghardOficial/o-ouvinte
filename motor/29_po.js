// po.js — nuvens de po iluminadas (parede quebrando, teto tremendo, corrida). Cada nuvem e uma conta do tempo: da para ver a
// cena em qualquer instante. A luz da lanterna acende o po que esta no facho (e so o que ela alcanca: quem chama diz a sombra).
J.po3D = (() => {
  const lim = (x, a, b) => Math.max(a, Math.min(b, x)); let tex = null;
  // quatro fumacinhas diferentes numa imagem so
  function textura() {
    if (tex) return tex; const N = 256, d = new Uint8Array(N * N * 4), R = J.rng ? J.rng(91) : Math.random, G = 64, gr = new Float32Array(G * G); for (let i = 0; i < G * G; i++) gr[i] = R();
    const ru = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (p, q) => gr[((q % G) + G) % G * G + ((p % G) + G) % G]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (x >= N / 2 ? 1 : 0) + (y >= N / 2 ? 2 : 0), u = (x % (N / 2)) / (N / 4) - 1, v = (y % (N / 2)) / (N / 4) - 1, o = q * 13.7; let f = 0, am = 0.5, fr = 1.6; for (let k = 0; k < 5; k++) { f += am * ru(u * fr + o + 20, v * fr + o * 1.7 + 20); am *= 0.55; fr *= 2.05; } const r = Math.sqrt(u * u + v * v), b = lim(1.12 - r * 1.05 - (0.55 - f) * 1.5, 0, 1), a = b * b * (3 - 2 * b) * lim((1 - r) * 5, 0, 1), i = (y * N + x) * 4, l = lim(0.62 + (f - 0.45) * 1.5, 0.2, 1); d[i] = d[i + 1] = d[i + 2] = l * 255; d[i + 3] = a * 255; }
    tex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true; return tex;
  }
  function criar(max) {
    const N = max || 80, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const aP = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aC = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), aG = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); [aP, aC, aG].forEach(a => a.setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aP', aP); g.setAttribute('aC', aC); g.setAttribute('aG', aG); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ uniforms: { tex: { value: textura() } }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 aP; attribute vec4 aC; attribute vec2 aG; varying vec2 vU; varying vec4 vC; void main() { vec4 mv = modelViewMatrix * vec4(aP.xyz, 1.0); float c = cos(aG.x), s = sin(aG.x); mv.xy += mat2(c, s, -s, c) * position.xy * aP.w; vec2 q = vec2(mod(aG.y, 2.0), floor(aG.y / 2.0)); vU = (position.xy * 0.49 + 0.5 + q) * 0.5; float perto = smoothstep(0.10, 0.10 + aP.w * 1.1, -mv.z); vC = vec4(aC.rgb, aC.a * perto); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D tex; varying vec2 vU; varying vec4 vC; void main() { vec4 t = texture2D(tex, vU); float a = t.a * vC.a; if (a < 0.002) discard; gl_FragColor = vec4(vC.rgb * t.r, 1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a); }' });
    m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 6; me.castShadow = me.receiveShadow = false; const L = [], v = new THREE.Vector3(), ord = [];
    return {
      malha: me, lista: L,
      // { t: quando nasce, p, v: para onde vai, r0, r1: tamanho, dur, a: quanto cobre, sobe, freio }
      nuvem(o) { L.push(Object.assign({ r0: 0.08, r1: 0.5, dur: 2.2, a: 0.5, sobe: 0.02, freio: 2.2, gira: (Math.random() - 0.5) * 0.7, ang: Math.random() * 6.28, q: Math.floor(Math.random() * 4) }, o)); }, limpar() { L.length = 0; g.instanceCount = 0; },
      // luz(p) -> [r, g, b] que chega naquele ponto; camLocal: a camera no espaco da malha (para desenhar de tras para a frente)
      quadro(t, luz, camLocal, forca) {
        ord.length = 0; for (const o of L) { const e = t - o.t; if (e <= 0 || e >= o.dur) continue; const k = e / o.dur, an = (1 - Math.exp(-o.freio * e)) / o.freio; v.copy(o.p).addScaledVector(o.v, an); v.y += o.sobe * e; if (o.chao !== undefined && v.y < o.chao) v.y = o.chao; const r = o.r0 + (o.r1 - o.r0) * (1 - Math.exp(-3.2 * k * 1.4)) / (1 - Math.exp(-4.48)), al = o.a * Math.min(1, e / 0.10) * Math.pow(1 - k, 1.35) * (forca === undefined ? 1 : forca); ord.push([camLocal ? v.distanceToSquared(camLocal) : 0, v.x, v.y, v.z, r, al, o.ang + o.gira * e, o.q]); }
        ord.sort((a, b) => b[0] - a[0]); const n = Math.min(N, ord.length), ini = ord.length - n; for (let i = 0; i < n; i++) { const q = ord[ini + i]; aP.setXYZW(i, q[1], q[2], q[3], q[4]); v.set(q[1], q[2], q[3]); const c = luz(v); aC.setXYZW(i, c[0], c[1], c[2], q[5]); aG.setXY(i, q[6], q[7]); }
        g.instanceCount = n; me.visible = n > 0; aP.needsUpdate = aC.needsUpdate = aG.needsUpdate = true;
      },
      descartar() { g.dispose(); m.dispose(); if (me.parent) me.parent.remove(me); }
    };
  }
  return { criar, textura };
})();
