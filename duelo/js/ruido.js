// Texturas de ruido repetivel, geradas uma vez e usadas por quase todos os shaders.
import * as THREE from './lib/three.js';

export function semente(s) {            // gerador pseudoaleatorio repetivel
  let a = (s * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const suave = t => t * t * t * (t * (t * 6 - 15) + 10);

// ruido 3D: R = fbm suave, G = celulas (Worley invertido), B = ruido fino, A = fbm em cristas
export function criarRuido3D(N = 48) {
  const r = semente(11), D = new Uint8Array(N * N * N * 4);
  const redes = [4, 8, 16, 24].map(P => { const g = new Float32Array(P * P * P); for (let i = 0; i < g.length; i++) g[i] = r(); return [P, g]; });
  const val = ([P, g], x, y, z) => {
    x *= P; y *= P; z *= P;
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = suave(x - X), v = suave(y - Y), w = suave(z - Z);
    const c = (a, b, c) => g[((c % P) * P + (b % P)) * P + (a % P)];
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(c(X, Y, Z), c(X + 1, Y, Z), u), l(c(X, Y + 1, Z), c(X + 1, Y + 1, Z), u), v),
      l(l(c(X, Y, Z + 1), c(X + 1, Y, Z + 1), u), l(c(X, Y + 1, Z + 1), c(X + 1, Y + 1, Z + 1), u), v), w);
  };
  const C = 6, pts = [];
  for (let i = 0; i < C * C * C; i++) pts.push([r(), r(), r()]);
  const cel = (x, y, z) => {
    x *= C; y *= C; z *= C;
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    let m = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const a = X + i, b = Y + j, c = Z + k;
      const p = pts[((((c + C) % C) * C + (b + C) % C) * C + (a + C) % C)];
      const dx = a + p[0] - x, dy = b + p[1] - y, dz = c + p[2] - z, d = dx * dx + dy * dy + dz * dz;
      if (d < m) m = d;
    }
    return 1 - Math.min(1, Math.sqrt(m));
  };
  let o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, z = k / N;
    const a = val(redes[0], x, y, z), b = val(redes[1], x, y, z), c = val(redes[2], x, y, z), d = val(redes[3], x, y, z);
    D[o++] = 255 * (a * .5 + b * .3 + c * .2);
    D[o++] = 255 * cel(x, y, z);
    D[o++] = 255 * d;
    D[o++] = 255 * ((1 - Math.abs(a * 2 - 1)) * .5 + (1 - Math.abs(b * 2 - 1)) * .32 + (1 - Math.abs(c * 2 - 1)) * .18);
  }
  // gradientes (rgb) do fbm e do ruido fino, para relevo liso mesmo de perto; a = celulas
  const tex = A => {
    const t = new THREE.Data3DTexture(A, N, N, N);
    t.format = THREE.RGBAFormat;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
    t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true;
    return t;
  };
  const E = new Uint8Array(D.length), F = new Uint8Array(D.length), q = (i, j, k, c) => D[((((k + N) % N) * N + (j + N) % N) * N + (i + N) % N) * 4 + c];
  o = 0;
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    for (const [T, c, e] of [[E, 0, 2.6], [F, 1, 1.5]]) {
      T[o] = 128 + Math.max(-127, Math.min(127, (q(i + 1, j, k, c) - q(i - 1, j, k, c)) * e));
      T[o + 1] = 128 + Math.max(-127, Math.min(127, (q(i, j + 1, k, c) - q(i, j - 1, k, c)) * e));
      T[o + 2] = 128 + Math.max(-127, Math.min(127, (q(i, j, k + 1, c) - q(i, j, k - 1, c)) * e));
      T[o + 3] = q(i, j, k, 2);
    }
    o += 4;
  }
  return [tex(D), tex(E), tex(F)];
}

// ruido 2D: R = fbm de nuvem, G = pincel seco (riscos horizontais), B = celulas, A = granulado de papel
export function criarRuido2D(N = 256) {
  const r = semente(29), D = new Uint8Array(N * N * 4);
  const rede = (PX, PY) => { const g = new Float32Array(PX * PY); for (let i = 0; i < g.length; i++) g[i] = r(); return [PX, PY, g]; };
  const val = ([PX, PY, g], x, y) => {
    x *= PX; y *= PY;
    const X = Math.floor(x), Y = Math.floor(y), u = suave(x - X), v = suave(y - Y);
    const c = (a, b) => g[(b % PY) * PX + (a % PX)];
    const a = c(X, Y) + (c(X + 1, Y) - c(X, Y)) * u, b = c(X, Y + 1) + (c(X + 1, Y + 1) - c(X, Y + 1)) * u;
    return a + (b - a) * v;
  };
  const o1 = [4, 8, 16, 32, 64].map(p => rede(p, p)), pin = [rede(3, 32), rede(6, 64), rede(12, 128)], pap = [rede(128, 128), rede(64, 48), rede(20, 96)];
  const C = 9, pts = [];
  for (let i = 0; i < C * C; i++) pts.push([r(), r()]);
  let o = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N;
    let f = 0, a = .5;
    for (const q of o1) { f += val(q, x, y) * a; a *= .5; }
    const X = Math.floor(x * C), Y = Math.floor(y * C);
    let m = 9;
    for (let k = -1; k < 2; k++) for (let l = -1; l < 2; l++) {
      const p = pts[((Y + k + C) % C) * C + (X + l + C) % C], dx = X + l + p[0] - x * C, dy = Y + k + p[1] - y * C;
      m = Math.min(m, dx * dx + dy * dy);
    }
    D[o++] = 255 * f / .97;
    D[o++] = 255 * (val(pin[0], x, y) * .45 + val(pin[1], x, y) * .33 + val(pin[2], x, y) * .22);
    D[o++] = 255 * Math.min(1, Math.sqrt(m));
    D[o++] = 255 * (val(pap[0], x, y) * .45 + val(pap[1], x, y) * .3 + val(pap[2], x, y) * .25);
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// valores compartilhados por todos os materiais
export const G = {
  uTempo: { value: 0 }, uR3: { value: null }, uG3: { value: null }, uC3: { value: null }, uR2: { value: null },
  uRimCor: { value: new THREE.Color(.55, .7, 1.2) }, uRimDir: { value: new THREE.Vector3(-.4, .5, -.8) },
  uFoco: { value: 5 },          // distancia da camera ate quem esta em foco
};
export function prepararRuido() {
  if (!G.uR3.value) { [G.uR3.value, G.uG3.value, G.uC3.value] = criarRuido3D(); G.uR2.value = criarRuido2D(); }
}
