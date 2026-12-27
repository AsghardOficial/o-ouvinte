// Panos, capa e correntes (cauda, orelhas, lobos) com fisica simples e estavel (posicoes + restricoes).
import * as THREE from './lib/three.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const a1 = V(), a2 = V(), a3 = V(), q1 = Q(), q2 = Q(), q3 = Q();

// ---------------------------------------------------------------- corrente de ossos
export class Corrente {
  constructor(lut, nomes, ponta, o = {}) {
    this.lut = lut; this.o = Object.assign({ rigidez: 14, amort: 3, grav: 4, chao: false }, o);
    this.ossos = nomes.map(n => lut.o[n]);
    this.pai = this.ossos[0].parent;
    const b = this.ossos.map(x => x.bind.clone()); b.push(V(...ponta));
    this.dir = []; this.len = [];
    for (let i = 0; i < nomes.length; i++) { const d = V().subVectors(b[i + 1], b[i]); this.len.push(d.length()); this.dir.push(d.normalize()); }
    this.p = b.map(x => x.clone()); this.v = b.map(() => V());
    this.base = V(); this.rot = Q(); this.curvaX = 0; this.curvaY = 0; this.forca = 0;
    this.n = nomes.length; this.vento = V();
  }
  ancorar() {               // le de onde sai a corrente
    this.pai.matrixWorld.decompose(a1, q1, a2); this.rot.copy(q1); this.base.setFromMatrixPosition(this.ossos[0].matrixWorld);
  }
  alvo(i, out) {            // direcao desejada do elo i no mundo
    q2.setFromEuler(eu.set(this.curvaX * (i + 1) / this.n, this.curvaY * (i + 1) / this.n, 0));
    return out.copy(this.dir[i]).applyQuaternion(q2).applyQuaternion(this.rot);
  }
  reiniciar() {
    this.ancorar(); this.p[0].copy(this.base);
    for (let i = 0; i < this.n; i++) { this.alvo(i, a1); this.p[i + 1].copy(this.p[i]).addScaledVector(a1, this.len[i]); this.v[i + 1].set(0, 0, 0); }
  }
  passo(dt, chaoY) {
    const o = this.o, k = 1 - Math.exp(-(o.rigidez + this.forca * 60) * dt), am = Math.exp(-o.amort * dt);
    this.p[0].copy(this.base);
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i + 1], v = this.v[i + 1];
      a3.copy(p);
      v.multiplyScalar(am); v.y -= o.grav * dt; v.addScaledVector(this.vento, dt);
      p.addScaledVector(v, dt);
      this.alvo(i, a1).multiplyScalar(this.len[i]).add(this.p[i]);
      p.lerp(a1, k * (1 - .45 * i / this.n));
      a2.subVectors(p, this.p[i]).normalize(); p.copy(this.p[i]).addScaledVector(a2, this.len[i]);
      if (o.chao && p.y < chaoY + .03) p.y = chaoY + .03;
      v.subVectors(p, a3).multiplyScalar(1 / Math.max(dt, 1e-5)); if (v.lengthSq() > 900) v.setLength(30);
    }
  }
  aplicar() {               // converte as direcoes em rotacoes dos ossos
    q1.copy(this.rot);
    for (let i = 0; i < this.n; i++) {
      a1.subVectors(this.p[i + 1], this.p[i]).normalize();
      a2.copy(this.dir[i]).applyQuaternion(q1);
      q2.setFromUnitVectors(a2, a1).multiply(q1);
      this.ossos[i].quaternion.copy(q3.copy(q1).invert().multiply(q2));
      q1.copy(q2);
    }
  }
}
const eu = new THREE.Euler();

// ---------------------------------------------------------------- pano em grade
export class Pano {
  // o.pino(i) -> [osso, Vector3 no espaco de repouso]; o.repouso(u,v) -> posicao de repouso (bind) para comprimentos
  constructor(lut, nu, nv, o) {
    this.lut = lut; this.nu = nu; this.nv = nv; this.o = Object.assign({ grav: 9, amort: 1.6, iter: 4, vento: 1, espelho: 1 }, o);
    const N = this.N = (nu + 1) * (nv + 1);
    this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.ant = new Float32Array(N * 3);
    this.rep = new Float32Array(N * 3); this.uv = new Float32Array(N * 2);
    let k = 0;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) {
      const r = o.repouso(i / nu, j / nv); this.rep.set([r.x, r.y, r.z], k * 3); this.uv.set([i / nu, j / nv], k * 2);
    }
    this.pinos = [];
    for (let i = 0; i <= nu; i++) { const [b, off] = o.pino(i / nu); this.pinos.push({ b: lut.o[b], off: V().subVectors(off, lut.o[b].bind), p: V(), a: V() }); }
    const R = [], add = (a, b, s) => { const d = Math.hypot(...[0, 1, 2].map(c => this.rep[a * 3 + c] - this.rep[b * 3 + c])); R.push([a, b, d, s]); };
    const id = (i, j) => j * (nu + 1) + i;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      if (j < nv) add(id(i, j), id(i, j + 1), 1);
      if (i < nu) add(id(i, j), id(i + 1, j), 1);
      if (i < nu && j < nv) { add(id(i, j), id(i + 1, j + 1), .5); add(id(i + 1, j), id(i, j + 1), .5); }
      if (j < nv - 1) add(id(i, j), id(i, j + 2), .25);
      if (i < nu - 1) add(id(i, j), id(i + 2, j), .35);
    }
    // restricoes em vetores compactos: este e o laco mais quente do filme
    const L = R.filter(r => r[0] > nu || r[1] > nu), n0 = nu + 1; this.nR = L.length;
    this.rA = Int32Array.from(L, r => r[0] * 3); this.rB = Int32Array.from(L, r => r[1] * 3); this.rD = Float64Array.from(L, r => r[2]); this.rS = Float64Array.from(L, r => r[3]);
    this.rWa = Float64Array.from(L, r => r[0] < n0 ? 0 : 1); this.rWb = Float64Array.from(L, r => r[1] < n0 ? 0 : 1); this.fase = Float64Array.from({ length: N }, (_, i) => this.rep[i * 3] * 5 + this.rep[i * 3 + 1] * 4);
    const g = this.geo = new THREE.BufferGeometry(), idx = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), b = a + 1, c = a + nu + 1, d = c + 1; if (o.espelho < 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); }
    g.setIndex(idx);
    this.aP = new THREE.BufferAttribute(new Float32Array(N * 3), 3); this.aP.setUsage(THREE.DynamicDrawUsage);
    this.aN = new THREE.BufferAttribute(new Float32Array(N * 3), 3); this.aN.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aP); g.setAttribute('normal', this.aN);
    g.setAttribute('aRep', new THREE.BufferAttribute(this.rep, 3));
    const cor = new Float32Array(N * 4), mat = new Float32Array(N * 4), uv = new Float32Array(N * 2);
    const c = new THREE.Color(o.cor).convertLinearToSRGB();
    for (let i = 0; i < N; i++) { cor.set([c.r, c.g, c.b, 1], i * 4); mat.set([o.tipo, 200, 0, 0], i * 4); uv.set([this.uv[i * 2], this.uv[i * 2 + 1]], i * 2); }
    g.setAttribute('aCor', new THREE.BufferAttribute(cor, 4)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
    g.boundingSphere = new THREE.Sphere(V(), 1e5);
    this.abre = 0; this.batida = 0; this.escala = 1; this.ventoV = V();
    this.malha = new THREE.Mesh(g, o.material); this.malha.frustumCulled = false; this.malha.castShadow = true; this.malha.receiveShadow = true;
    this.caps = (o.caps || []).map(([a, b, r, r2]) => ({ a: lut.o[a], b: lut.o[b], r, r2: r2 ?? r, A: V(), B: V() }));
  }
  ancorar(copia) {
    for (const p of this.pinos) { if (copia) p.a.copy(p.p); p.p.copy(p.off).applyMatrix4(p.b.matrixWorld); if (!copia) p.a.copy(p.p); }
    for (const c of this.caps) { c.A.setFromMatrixPosition(c.a.matrixWorld); c.B.setFromMatrixPosition(c.b.matrixWorld); }
  }
  reiniciar() {
    this.ancorar(false);
    const m = this.lut.o.quadril.matrixWorld, b = this.lut.o.quadril.bind;
    for (let i = 0; i < this.N; i++) {
      a1.fromArray(this.rep, i * 3).sub(b).applyMatrix4(m).toArray(this.p, i * 3);
    }
    this.v.fill(0);
  }
  passo(dt, f, chaoY) {      // f = fracao dentro do quadro, para interpolar os pinos
    const { p, v, ant, nu, N, o, uv, fase, rA, rB, rD, rS, rWa, rWb, nR, caps, abre } = this, am = Math.exp(-o.amort * dt), wx = this.ventoV.x, wy = this.ventoV.y - o.grav * (1 - .8 * abre), wz = this.ventoV.z, vento = o.vento, tt = this.lut.tempoFis * 2.3, F = N * 3;
    ant.set(p);
    const n0 = nu + 1, alvo = abre > .01 && o.asa ? this._alvoAsa(f) : null;
    for (let i = n0, k = n0 * 3; i < N; i++, k += 3) {
      const t = tt + fase[i], rj = vento * (Math.sin(t) + Math.sin(t * 2.7 + 1) * .5);
      v[k] = v[k] * am + (wx + rj * .8) * dt; v[k + 1] = v[k + 1] * am + wy * dt; v[k + 2] = v[k + 2] * am + (wz + rj * .6) * dt;
      p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt;
      if (alvo) { const q = 1 - Math.exp(-abre * (34 - 20 * uv[i * 2 + 1]) * dt); p[k] += (alvo[k] - p[k]) * q; p[k + 1] += (alvo[k + 1] - p[k + 1]) * q; p[k + 2] += (alvo[k + 2] - p[k + 2]) * q; }
    }
    for (let i = 0; i < n0; i++) a1.lerpVectors(this.pinos[i].a, this.pinos[i].p, f).toArray(p, i * 3);
    const cresce = 1 + abre * (o.cresce || 0);
    for (let it = 0; it < o.iter; it++) {
      for (let q = 0; q < nR; q++) {
        const A = rA[q], B = rB[q], dx = p[B] - p[A], dy = p[B + 1] - p[A + 1], dz = p[B + 2] - p[A + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, d1 = rD[q] * cresce, s = rS[q];
        if (s < 1 && d < d1 * 1.02 && d > d1 * .72) continue;
        const wa = rWa[q], wb = rWb[q], e = (d - d1) / d * s / (wa + wb), ea = e * wa, eb = e * wb;
        p[A] += dx * ea; p[A + 1] += dy * ea; p[A + 2] += dz * ea; p[B] -= dx * eb; p[B + 1] -= dy * eb; p[B + 2] -= dz * eb;
      }
      for (let n = 0; n < caps.length; n++) {
        const c = caps[n], ax = c.A.x, ay = c.A.y, az = c.A.z, bx = c.B.x - ax, by = c.B.y - ay, bz = c.B.z - az, ib = 1 / (bx * bx + by * by + bz * bz + 1e-9), r0 = c.r, dr = c.r2 - c.r;
        for (let k = n0 * 3; k < F; k += 3) {
          const px = p[k] - ax, py = p[k + 1] - ay, pz = p[k + 2] - az;
          let t = (px * bx + py * by + pz * bz) * ib; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const r = r0 + dr * t, dx = px - bx * t, dy = py - by * t, dz = pz - bz * t, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < r * r) { const d = Math.sqrt(d2) + 1e-6, e = (r - d) / d; p[k] += dx * e; p[k + 1] += dy * e; p[k + 2] += dz * e; }
        }
      }
    }
    const id = 1 / Math.max(dt, 1e-5), piso = chaoY + .02;
    for (let k = n0 * 3; k < F; k += 3) {
      if (p[k + 1] < piso) p[k + 1] = piso;
      const x = (p[k] - ant[k]) * id, y = (p[k + 1] - ant[k + 1]) * id, z = (p[k + 2] - ant[k + 2]) * id;
      v[k] = x > 26 ? 26 : x < -26 ? -26 : x; v[k + 1] = y > 26 ? 26 : y < -26 ? -26 : y; v[k + 2] = z > 26 ? 26 : z < -26 ? -26 : z;
    }
  }
  _alvoAsa(f) {
    const B = this._asa ||= new Float32Array(this.N * 3), m = this.o.asaOsso.matrixWorld, t = this.lut.tempoFis, bt = this.batida;
    for (let i = 0; i < this.N; i++) this.o.asa(this.uv[i * 2], this.uv[i * 2 + 1], t, bt, a1).applyMatrix4(m).toArray(B, i * 3);
    return B;
  }
  desenhar() {
    const { nu, nv, p } = this, P = this.aP.array, NN = this.aN.array, w = nu + 1;
    P.set(p);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = (j * w + i) * 3, l = (j * w + Math.max(0, i - 1)) * 3, r = (j * w + Math.min(nu, i + 1)) * 3, u = (Math.max(0, j - 1) * w + i) * 3, d = (Math.min(nv, j + 1) * w + i) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
      let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const s = this.o.espelho < 0 ? -1 : 1, n = s / (Math.sqrt(x * x + y * y + z * z) + 1e-9);
      NN[k] = x * n; NN[k + 1] = y * n; NN[k + 2] = z * n;
    }
    this.aP.needsUpdate = true; this.aN.needsUpdate = true;
  }
}
