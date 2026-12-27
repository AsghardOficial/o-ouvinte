// Um lutador: malha, trilhas de poses e de caminho, pes presos ao chao, olhar, contato dos golpes, panos e cauda.
import * as THREE from './lib/three.js';
import { criarMalha } from './modelo.js';
import { materialLutador, uniformesLutador } from './material.js';
import { Rig, pesos, prende, mistura, degrau, doisOssos, giroDeQuadros, CURVAS } from './rig.js';
import { Corrente, Pano } from './pano.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), g = Math.PI / 180;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), E = new THREE.Euler();
const LADOS = [['L', 1], ['R', -1]];
const angulo = a => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
const PARADA = new Set(['in', 'in2', 'golpe', 'out', 'out2', 'out5', 'back', 'mola', 'io', 'io5', 'segura']);

// ------------------------------------------------------------------ trilhas de um lutador em um ato: poses, caminho, contatos
const a7 = new THREE.Vector3();
export class Faixa {
  constructor(quem) { this.quem = quem; this.K = []; this.R = []; this.tremores = []; this.contatos = []; this.pa = {}; this.pb = {}; this.op = null; this.pos = { x: 0, y: 0, z: 0 }; this.livre = 0; }
  chave(t, spec, e = 'cr', v) { this.K.push({ t, spec, e, v }); return this; }
  passo(t, x, z, o = {}) { this.R.push({ t, x, z, y: o.y ?? 0, f: o.f ?? 'op', e: o.e || 'cr', arco: o.arco || 0, v: o.v }); return this; }
  contato(t, mao, fn, o = {}) { this.contatos.push({ t, mao, fn, a: o.a ?? .07, b: o.b ?? .10, dur: o.dur ?? .03, f: o.f ?? 1 }); return this; }
  finalizar(rig) {
    const lim = (A) => { A.sort((a, b) => a.t - b.t); const r = []; for (const k of A) { if (r.length && k.t - r.at(-1).t < .004) r.pop(); r.push(k); } return r; };
    this.K = lim(this.K); this.R = lim(this.R); this.tremores.sort((a, b) => a.t - b.t); this.contatos.sort((a, b) => a.t - b.t);
    const cache = rig.cachePoses ||= new Map();
    for (const k of this.K) {
      if (!cache.has(k.spec)) cache.set(k.spec, rig.resolver(k.spec));
      k.p = cache.get(k.spec); if (k.v === undefined) k.v = PARADA.has(k.e) ? 0 : 1;
    }
    for (const k of this.R) if (k.v === undefined) k.v = PARADA.has(k.e) ? 0 : 1;
  }
  pesPlantados() {           // depois que os dois caminhos existem
    for (const k of this.K) {
      this.raizEm(k.t, a1); const y = this.yawEm(k.t);
      k.mL = this._peMundo(k.p.pL, a1, y); k.mR = this._peMundo(k.p.pR, a1, y);
    }
  }
  _peMundo(p, pos, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: pos.x + p.x * c + p.z * s, z: pos.z - p.x * s + p.z * c, y: pos.y, g: p.g * g + yaw }; }
  raizEm(t, out) {
    const R = this.R; if (!R.length) return out.set(0, 0, 0);
    const w = pesos(R, t, this.pa); let x = 0, z = 0;
    for (let k = 0; k < 4; k++) if (w.w[k]) { const r = R[w.i[k]]; x += r.x * w.w[k]; z += r.z * w.w[k]; }
    const A = R[w.i[1]], B = R[w.i[2]], c = w.w[0] || w.w[3] ? CURVAS.io(w.s) : w.w[2];
    if (this.quedas) for (const u of this.quedas) if (t >= u.a && t <= u.b) return out.set(x, u.fn(t), z);       // queda livre combinada pelo roteiro
    return out.set(x, mistura(A.y, B.y, B.arco < 0 || B.queda ? w.s * w.s : c) + (B.arco && A !== B ? Math.abs(B.arco) * 4 * w.s * (1 - w.s) : 0), z);
  }
  raizMedia(t, out) { out.set(0, 0, 0); for (let k = -2; k <= 2; k++) { this.raizEm(t + k * .05, a7); out.addScaledVector(a7, .2); } return out; }   // quem some e reaparece faz o outro virar o corpo, nao saltar
  _yk(r, t) {
    if (typeof r.f === 'number') return r.f * g;
    if (r.f === 'mov') { this.raizEm(t - .06, a5); this.raizEm(t + .06, a6); const dx = a6.x - a5.x, dz = a6.z - a5.z; return dx * dx + dz * dz < 1e-5 ? (this._ult ?? 0) : (this._ult = Math.atan2(dx, dz)); }
    const o = (r.f !== 'op' && this.todos && this.todos[r.f]) || this.op; if (!o) return 0;
    this.raizEm(t, a5); o.raizMedia(t, a6);
    const dx = a6.x - a5.x, dz = a6.z - a5.z;
    return dx * dx + dz * dz < .01 ? (this._ult ?? 0) : (this._ult = Math.atan2(dx, dz) + (r.f === 'fuga' ? Math.PI : 0));
  }
  yawEm(t) {
    const R = this.R; if (!R.length) return 0;
    const w = pesos(R, t, this.pb), s = w.w[0] || w.w[3] ? CURVAS.io(w.s) : prende(w.w[2], 0, 1), i = w.i[1], j = w.i[2];
    const ya = this._yk(R[i], t); if (i === j) return ya;
    return ya + angulo(this._yk(R[j], t) - ya) * s;
  }
}

export class Lutador {
  constructor(quem, modelo, cena, { simples = false } = {}) {
    this.quem = quem; this.modelo = modelo; this.simples = simples;
    this.u = uniformesLutador(); this.mat = materialLutador(this.u);
    const L = criarMalha(modelo, this.mat);
    this.malha = L.malha; this.o = L.o; this.ossos = L.ossos;
    this.rig = new Rig(modelo); this.i = this.rig.i;
    this.raiz = new THREE.Group(); this.pivo = new THREE.Group(); this.raiz.add(this.pivo); this.pivo.add(this.malha); cena.add(this.raiz);
    this.grupo = new THREE.Group(); cena.add(this.grupo);          // panos vivem no espaco do mundo
    this.K = []; this.R = []; this.tremores = []; this.contatos = [];
    this.tempoFis = 0; this.corr = []; this.panos = []; this.chaoY = 0; this.vento = V(); this.cansaco = 0;
    this.pos = V(); this.yaw = 0; this.ex = new Float32Array(8);
    this.visivel = true; this.altOlho = quem === 'bronze' ? 1.82 : 1.65; this.poseFixa = null;
    // grupos de ossos com atrasos diferentes (o quadril puxa, a mao chega por ultimo)
    this.grupo_ = this.rig.nomes.map(n => /^(quadril|lombar|torax|peito)$/.test(n) ? 0 : /^(mao|d\d)/.test(n) ? 2 : /^(cauda|orelha)/.test(n) ? 3 : 1);
    if (quem === 'breu') this._breu(); else this._bronze();
    for (const p of this.panos) this.grupo.add(p.malha);
  }

  // ------------------------------------------------------------ equipamento com fisica
  _breu() {
    this.u.uCorEnergia.value.set(.56, .16, 1.0);
    const o = this.o, s = this.simples;
    this.corr.push(this.cauda = new Corrente(this, Array.from({ length: 10 }, (_, i) => 'cauda' + (i + 1)), [0, .270, -1.33], { rigidez: 5, amort: 2.4, grav: 3.2, chao: true }));
    for (const [S, k] of LADOS) this.corr.push(new Corrente(this, ['orelha' + S, 'orelha2' + S], [.094 * k, 1.654, .268], { rigidez: 34, amort: 9, grav: .5 }));
    if (s) { this._pincel(); return; }                 // os clones de tinta so levam a lamina
    const mp = this.matPano = materialLutador(this.u, { side: THREE.DoubleSide });
    // capa: as asas da jamanta, presas nos ombros
    const nu = 7, nv = 13;
    for (const [S, k] of LADOS) {
      const larg = v => .150 + .235 * Math.sin(Math.min(1, v * 1.35) * Math.PI) ** .8 * (1 - v * .35) - .10 * v;
      const topo = u => V(k * mistura(.022, .150, u), mistura(1.462, 1.437, u), mistura(-.080, -.062, u) - .022);
      const rep = (u, v) => { const p = topo(u); const l = Math.max(.012, larg(v)); const c = mistura(.10, .20, v) * (1 - v) + .10 * v + .05;
        return V(k * (c - l * .55 + u * l * 1.15 + .02), p.y - v * 1.02, p.z - .03 - .11 * v - .05 * Math.sin(u * Math.PI)); };
      this.panos.push(new Pano(this, nu, nv, {
        repouso: (u, v) => v === 0 ? topo(u) : rep(u, v), pino: u => ['peito', topo(u)], material: mp, cor: '#2c1a4a', tipo: 22, espelho: k, amort: 2.0, grav: 7.5, vento: 1.5, iter: 3, cresce: .55,
        caps: [['quadril', 'peito', .135, .150], ['coxa' + S, 'canela' + S, .098, .072], ['canela' + S, 'pe' + S, .066, .05], ['braco' + S, 'ante' + S, .055, .045]],
        asaOsso: o.peito,
        asa: (u, v, t, bt, out) => {      // asa aberta, no espaco do osso do peito
          const e = v * 1.62, bate = Math.sin(t * 7.5 - v * 1.5) * bt;
          const corda = .16 + .82 * Math.sin(Math.min(1, v * 1.28 + .10) * Math.PI) ** .85 * (1 - v * .55);
          return out.set(k * (.05 + .10 * u * (1 - v) + e * (1 - .10 * v)), .135 + .20 * v - .16 * v * v + bate * v * v * .75 + (.5 - u) * .10, -.10 - .10 * v - .30 * v * v + (.42 - u) * corda);
        },
      }));
    }
    for (const [d, z, cor] of [[0, 0, '#e8412c'], [1, 1, '#b52e20']]) this._tira([-.100 - d * .014, 1.018, -.070 + d * .016], [-.45, -1, -.55 + d * .4], .062, .60 + d * .09, cor, 7, mp);
    this._pincel();
  }
  _bronze() {
    const s = this.simples;
    for (const [S, k] of LADOS) this.corr.push(new Corrente(this, ['orelha' + S, 'orelha2' + S], [.196 * k, 1.786, .004], { rigidez: 26, amort: 7, grav: 1.5 }));
    if (s) return;
    const mp = this.matPano = materialLutador(this.u, { side: THREE.DoubleSide });
    const cx = [['quadril', 'lombar', .150, .14], ['coxaL', 'canelaL', .138, .128], ['coxaR', 'canelaR', .138, .128], ['canelaL', 'peL', .118, .07], ['canelaR', 'peR', .118, .07]];
    // avental da frente e de tras
    for (const [z, k, l, w] of [[1, 1, .56, .105], [-1, -1, .62, .125]]) {
      const topo = u => V((u - .5) * 2 * w * .86, 1.078, z * (.146 - .04 * ((u - .5) * 2) ** 2));
      this.panos.push(new Pano(this, 5, 8, { repouso: (u, v) => { const t = topo(u); return V((u - .5) * 2 * w * (.86 + .30 * v), t.y - v * l, t.z + z * (.018 + .02 * v)); },
        pino: u => ['quadril', topo(u)], material: mp, cor: '#f08a24', tipo: 24, espelho: k, amort: 1.5, grav: 9, vento: .9, iter: 4, caps: cx }));
    }
    for (const d of [0, 1]) this._tira([.100 + d * .02, 1.075, .148 - d * .012], [.35, -1, .30 - d * .2], .034, .46 + d * .08, '#e0b878', 4, mp, cx);
  }
  _tira(topo, dir, larg, comp, cor, tipo, mp, caps) {
    const T = V(...topo), D = V(...dir).normalize(), S = V(1, 0, .4).normalize();
    const f = (u, v) => V().copy(T).addScaledVector(D, v * comp).addScaledVector(S, (u - .5) * larg * (1 + .35 * v));
    this.panos.push(new Pano(this, 2, 9, { repouso: f, pino: u => ['quadril', f(u, 0)], material: mp, cor, tipo: tipo === 7 ? 25 : 26, amort: 1.3, grav: 8, vento: 1.6, iter: 4,
      caps: caps || [['quadril', 'lombar', .125, .105], ['coxaL', 'canelaL', .098, .072], ['coxaR', 'canelaR', .098, .072]] }));
  }
  _pincel() {               // pincel-lamina: cabo de laca, virola dourada e cerdas que viram lamina de tinta
    const pf = [[0, 0], [.009, .002], [.0135, .010], [.0135, .020], [.0105, .026], [.0120, .10], [.0125, .20], [.0120, .30], [.0105, .345], [.0165, .352], [.0170, .372], [.0150, .378], [.0170, .386], [.0165, .410], [.0140, .418]];
    const geo = new THREE.LatheGeometry(pf.map(([r, y]) => new THREE.Vector2(r, y)), 14), N = geo.attributes.position.count;
    const cor = new Float32Array(N * 4), mat = new Float32Array(N * 4), uv = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const y = geo.attributes.position.getY(i), ouro = y > .346 || y < .024, fio = y > .11 && y < .26;
      cor.set(ouro ? [.84, .60, .27, 1] : fio ? [.80, .20, .15, 1] : [.17, .05, .09, 1], i * 4); mat.set(ouro ? [2, 70, 255, 0] : fio ? [7, 210, 0, 0] : [9, 40, 0, 0], i * 4);
      uv.set([(y * 95) / 32, 0], i * 2);
    }
    geo.setAttribute('aCor', new THREE.BufferAttribute(cor, 4)); geo.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); geo.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
    this.pincel = new THREE.Group(); this.cabo = new THREE.Mesh(geo, this.mat); this.cabo.castShadow = true; this.pincel.add(this.cabo);
    // lamina: secao em gota, curva leve
    const nu = 10, nv = 26, P = [], U = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const v = j / nv, a = i / nu * 2 * Math.PI, w = (.0165 + .013 * Math.sin(Math.min(1, v * 1.6) * Math.PI * .5)) * Math.max(0, 1 - v ** 3.2) ** .7 + .0006, e = .0062 * (1 - v ** 2) + .0004;
      P.push(Math.sin(a) * e, v, Math.cos(a) * w + .085 * v * v - .02 * v); U.push(i / nu, v);
      if (j < nv && i < nu) { const q = j * (nu + 1) + i; I.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
    }
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gl.setAttribute('aUv', new THREE.Float32BufferAttribute(U, 2)); gl.setIndex(I); gl.computeVertexNormals();
    const M = P.length / 3; gl.setAttribute('aCor', new THREE.BufferAttribute(new Float32Array(M * 4).fill(.03).map((x, i) => i % 4 === 3 ? 1 : x), 4)); gl.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(M * 4).map((x, i) => [23, 20, 0, 255][i % 4]), 4));
    this.lamina = new THREE.Mesh(gl, this.mat); this.lamina.position.y = .412; this.lamina.castShadow = true; this.pincel.add(this.lamina);
    this.grupo.add(this.pincel); this.pontaLamina = V(); this.baseLamina = V(); this.compLamina = 0;
  }

  // ------------------------------------------------------------ trilha do ato atual
  usar(faixa, op) {
    this.faixa = faixa; this.op = op; this.K = faixa.K; this.R = faixa.R; this.tremores = faixa.tremores; this.contatos = faixa.contatos;
    this._w0 = this._w1 = this._w2 = null;
  }
  raizEm(t, out) { return this.faixa.raizEm(t, out); }
  yawEm(t) { return this.faixa.yawEm(t); }

  // ------------------------------------------------------------ avaliacao de um instante
  avaliar(t) {
    const K = this.K, rig = this.rig, N = rig.N;
    this.tempo = t;
    this.raizEm(t, this.pos); this.yaw = this.yawEm(t);
    const w0 = pesos(K, t + .028, this._w0 ||= {}), w1 = pesos(K, t, this._w1 ||= {}), w2 = pesos(K, t - .016, this._w2 ||= {}), GW = [w0, w1, w2, w1];
    for (let k = 0; k < N; k++) {
      const w = GW[this.grupo_[k]], o = k * 4, b = K[w.i[1]].p.q; let x = 0, y = 0, z = 0, q = 0;
      for (let c = 0; c < 4; c++) {
        let f = w.w[c]; if (!f) continue; const a = K[w.i[c]].p.q;
        if (a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] < 0) f = -f;
        x += a[o] * f; y += a[o + 1] * f; z += a[o + 2] * f; q += a[o + 3] * f;
      }
      const n = 1 / Math.sqrt(x * x + y * y + z * z + q * q); this.ossos[k].quaternion.set(x * n, y * n, z * n, q * n);
    }
    const S = (w, f) => { let r = 0; for (let c = 0; c < 4; c++) if (w.w[c]) r += f(K[w.i[c]].p) * w.w[c]; return r; };
    const o = this.o, hx = S(w0, p => p.h[0]), hy = S(w0, p => p.h[1]), hz = S(w0, p => p.h[2]);
    for (let c = 0; c < 8; c++) this.ex[c] = S(w1, p => p.x[c]);
    const bx = S(w1, p => p.b[0]), by = S(w1, p => p.b[1]), bz = S(w1, p => p.b[2]), voa = Math.min(1, (Math.abs(bx) + Math.abs(bz)) / 25);
    // respiracao, balanco e tremor de impacto
    const c = this.cansaco, r1 = Math.sin(t * (1.9 + c * 2.6)), r2 = Math.sin(t * 1.13 + 1.7);
    let tx = 0, ty = 0, tz = 0, tr = 0;
    for (const e of this.tremores) { const d = t - e.t; if (d < 0) break; if (d < .55) { const f = e.f * Math.exp(-d * 9) * Math.sin(d * 58); tx += f * .030; tz += f * .02 * Math.cos(d * 41); tr += f * 5; } }
    o.quadril.position.set(hx + r2 * .008 + tx, rig.hq + hy + r1 * (.004 + c * .010) + ty, hz + tz);
    q1.setFromEuler(E.set((r1 * (.9 + 2.4 * c) + tr) * g, tr * .5 * g, r2 * .6 * g)); o.peito.quaternion.multiply(q1);
    this.pivo.position.set(0, rig.hq, 0); this.malha.position.set(0, -rig.hq, 0);
    this.pivo.quaternion.setFromEuler(E.set(bx * g, by * g, bz * g, 'YXZ'));
    this.raiz.position.copy(this.pos); this.raiz.rotation.y = this.yaw;
    this._pernas(w1, voa, t);
    this.raiz.updateMatrixWorld(true);
    this._olhar(t);
    this._contato(t);
    this._rosto(t);
  }
  _pernas(w, voa, t) {
    const K = this.K, A = K[w.i[1]], B = K[w.i[2]], o = this.o, rig = this.rig, s = w.s, dt = B.t - A.t;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), Wq = o.quadril.quaternion;
    for (const [S, k] of LADOS) {
      const L = rig.lado[S], n = 'p' + S, m = 'm' + S; let x = 0, y = 0, z = 0, p = 0, gi = 0, pol = 0;
      for (let c = 0; c < 4; c++) if (w.w[c]) { const f = K[w.i[c]].p, q = f[n], h = w.w[c]; x += q.x * h; y += q.y * h; z += q.z * h; p += q.p * h; gi += q.g * h; pol += f['j' + S] * h; }
      gi *= g;
      const pa = A.p[n].preso, pb = B.p[n].preso;
      if ((pa || pb) && A !== B && A[m] && B[m] && voa < .9) {
        const Ma = A[m], Mb = B[m]; let gx, gz, gy = 0, pre = 1, gw = gi;
        const loc = (M) => { const dx = M.x - this.pos.x, dz = M.z - this.pos.z; return [dx * cy - dz * sy, dx * sy + dz * cy, M.g - this.yaw]; };
        if (pa && pb) {
          const d = Math.hypot(Mb.x - Ma.x, Mb.z - Ma.z), [ax, az, ag] = loc(Ma), [ex, ez, eg] = loc(Mb);
          let f = d < .045 ? s : CURVAS.io(prende((s - .12) / .76, 0, 1));
          gx = mistura(ax, ex, f); gz = mistura(az, ez, f); gw = ag + angulo(eg - ag) * f;
          if (d >= .045) { const lift = Math.sin(Math.PI * f); gy = lift * Math.min(.17, .035 + d * .16); p += lift * 22; }
        } else if (pa) { [gx, gz, gw] = loc(Ma); pre = 1 - degrau(0, .42, s); gy = y; p = mistura(p, A.p[n].p + 24 * degrau(0, .4, s), pre * .6); }
        else { [gx, gz, gw] = loc(Mb); pre = degrau(.58, 1, s); gy = y; }
        pre *= 1 - voa;
        x = mistura(x, gx, pre); z = mistura(z, gz, pre); if (pa && pb) y = mistura(y, gy, pre); gi = gi + angulo(gw - gi) * pre;
      }
      // tornozelo a partir da ponta do pe
      q1.setFromEuler(E.set(p * g, gi, 0, 'YXZ'));
      a1.copy(L.metatarso).applyQuaternion(q1).add(a2.set(x, y + L.chao, z));
      a3.copy(o['coxa' + S].position).applyQuaternion(Wq).add(o.quadril.position);
      a4.set(k * (.10 + pol * .9) + Math.sin(gi) * .65, 0, 1).applyAxisAngle(a5.set(0, 1, 0), 0);
      a4.lerp(a5.set(k * .12, 0, 1).applyQuaternion(Wq), .45);
      const J = this._jo ||= V(), Tt = this._to ||= V();
      doisOssos(a3, a1, L.C1, L.C2, a4, J, Tt);
      a5.subVectors(J, a3).normalize(); a6.subVectors(Tt, J).normalize();
      const ax = this._ax ||= V(); ax.crossVectors(a5, a6); const fp = this._fp ||= V(); fp.crossVectors(a5, a4).negate();
      if (fp.dot(ax) < 0) fp.negate(); ax.multiplyScalar(5).addScaledVector(fp.normalize(), .25).normalize();
      giroDeQuadros(L.p1, L.ap, a5, ax, q2); giroDeQuadros(L.p2, L.ap, a6, ax, q3);
      o['coxa' + S].quaternion.copy(q4.copy(Wq).invert().multiply(q2));
      o['canela' + S].quaternion.copy(q4.copy(q2).invert().multiply(q3));
      o['pe' + S].quaternion.copy(q4.copy(q3).invert().multiply(q1));
      const chapa = 1 - degrau(.02, .16, y);
      o['dedo' + S].quaternion.setFromEuler(E.set(-p * g * chapa + (1 - chapa) * .25, 0, 0));
    }
  }
  _olhar(t) {
    const w = prende(this.ex[1], 0, 1), o = this.o; if (w < .01 && !this.alvoOlhar) return;
    const alvo = this.alvoOlhar || (this.op && this.op.visivel && this.op.cabecaPos); if (!alvo) return;
    a1.setFromMatrixPosition(o.cabeca.matrixWorld); o.peito.getWorldQuaternion(q1);
    a2.subVectors(alvo, a1); if (a2.lengthSq() < .04) return; a2.applyQuaternion(q2.copy(q1).invert());
    const ya = Math.atan2(a2.x, a2.z), pi = -Math.atan2(a2.y, Math.hypot(a2.x, a2.z)), pes = w * (1 - degrau(1.6, 2.5, Math.abs(ya)));
    const Y = prende(ya, -1.25, 1.25), P = prende(pi, -.85, .7);
    q2.setFromEuler(E.set(P * .4, Y * .42, 0, 'YXZ')); o.pescoco.quaternion.slerp(q2, pes);
    q2.setFromEuler(E.set(P * .6, Y * .58, 0, 'YXZ')); o.cabeca.quaternion.slerp(q2, pes);
    this.u.uOlhar.value.set(prende(ya - Y, -.35, .35) * .8, prende(-(pi - P), -.25, .25));
    o.pescoco.updateMatrixWorld(true);
  }
  _contato(t) {              // no instante do golpe a mao vai exatamente ate o alvo
    for (const c of this.contatos) {
      if (t < c.t - c.a) break; if (t > c.t + c.dur + c.b) continue;
      const w = (t < c.t ? degrau(c.t - c.a, c.t, t) : 1 - degrau(c.t + c.dur, c.t + c.dur + c.b, t)) * c.f;
      const S = c.mao, L = this.rig.lado[S], o = this.o, B = o['braco' + S], A = o['ante' + S], M = o['mao' + S];
      const alvo = c.fn(this._ct ||= V()); if (!alvo) continue;
      a1.setFromMatrixPosition(B.matrixWorld); a2.setFromMatrixPosition(M.matrixWorld); a3.setFromMatrixPosition(A.matrixWorld);
      if (alvo.distanceTo(a1) > L.braco * 1.6) continue;
      M.getWorldQuaternion(this._qm ||= Q());
      a4.lerpVectors(a2, alvo, w); a5.copy(a3).sub(a1);
      const J = this._jo ||= V(), T = this._to ||= V(); doisOssos(a1, a4, L.L1, L.L2, a5, J, T);
      // gira o braco e o antebraco para a nova posicao
      B.parent.getWorldQuaternion(q1); B.getWorldQuaternion(q2);
      q3.setFromUnitVectors(a5.normalize(), a6.subVectors(J, a1).normalize()); q2.premultiply(q3);
      B.quaternion.copy(q4.copy(q1).invert().multiply(q2)); B.updateMatrixWorld(true);
      a3.setFromMatrixPosition(A.matrixWorld); a2.setFromMatrixPosition(M.matrixWorld);
      A.getWorldQuaternion(q3); q1.setFromUnitVectors(a5.subVectors(a2, a3).normalize(), a6.subVectors(T, a3).normalize()); q3.premultiply(q1);
      A.quaternion.copy(q4.copy(q2).invert().multiply(q3)); A.updateMatrixWorld(true);
    }
  }
  _rosto(t) {
    const o = this.o, x = this.ex, pisca = Math.max(0, 1 - Math.abs(((t * .27 + (this.quem === 'breu' ? .4 : 0)) % 1) - .5) * 60);
    let dor = 0; for (const e of this.tremores) { const d = t - e.t; if (d < 0) break; if (d < .7 && e.dor) dor = Math.max(dor, e.dor * (1 - d / .7)); }
    const fecha = Math.max(prende(x[2], 0, 1), pisca, dor), br = this.quem === 'bronze';
    for (const [S, k] of LADOS) {
      o['palpebra' + S].quaternion.setFromEuler(E.set(mistura(br ? -.12 : -.42, br ? .80 : .62, fecha), 0, 0));
      const r = x[3] + dor * .5; o['sobrancelha' + S].quaternion.setFromEuler(E.set(r * .10, 0, -k * r * (br ? .28 : .16)));
    }
    o.mandibula.quaternion.setFromEuler(E.set(Math.max(prende(x[4], 0, 1), dor * .6) * (br ? .42 : .22), 0, 0));
  }

  // ------------------------------------------------------------ fisica dos panos e da cauda
  reiniciarFisica(t) {
    this.tempoFis = t; this.raiz.updateMatrixWorld(true);
    for (const c of this.corr) c.reiniciar(); for (const p of this.panos) p.reiniciar(); this._p0 = this.pos.clone();
  }
  fisica(dt, t) {            // dt em tempo de acao; chamada depois de avaliar()
    const n = Math.max(1, Math.min(5, Math.ceil(dt / (1 / 100)))), h = Math.min(dt, .06) / n;
    this.chaoY = this.pos.y < (this.chao ?? 0) + .02 ? this.pos.y : (this.chao ?? 0);
    const c = this.cauda; if (c) { c.curvaX = this.ex[5]; c.curvaY = this.ex[6]; c.forca = Math.min(1, (Math.abs(this.ex[5]) + Math.abs(this.ex[6])) * .35); if (!c.forca) { c.curvaX = -.25 + Math.sin(t * 1.3) * .12; c.curvaY = Math.sin(t * .9) * .35; } }
    for (const k of this.corr) { k._b0 = (k._b0 || V()).copy(k.base); k._r0 = (k._r0 || Q()).copy(k.rot); k.ancorar(); k._b1 = (k._b1 || V()).copy(k.base); k._r1 = (k._r1 || Q()).copy(k.rot); k.vento.copy(this.vento).multiplyScalar(.35); }
    const abre = prende(this.ex[0], 0, 1);
    for (const p of this.panos) { p.ancorar(true); p.ventoV.copy(this.vento); if (p.o.asa) { p.abre = abre; p.batida = Math.max(0, this.ex[0] - 1) * 1.0; } }
    for (let i = 1; i <= n; i++) {
      const f = i / n; this.tempoFis = t - dt * (1 - f);
      for (const k of this.corr) { k.base.lerpVectors(k._b0, k._b1, f); k.rot.slerpQuaternions(k._r0, k._r1, f); if (h > 1e-6) k.passo(h, this.chaoY); }
      for (const p of this.panos) if (h > 1e-6) p.passo(h, f, this.chaoY);
    }
    for (const k of this.corr) k.aplicar(); for (const p of this.panos) p.desenhar();
    this.raiz.updateMatrixWorld(true);
    this.cabecaPos = (this.cabecaPos || V()).set(0, this.quem === 'bronze' ? .10 : .07, .08).applyMatrix4(this.o.cabeca.matrixWorld);
    if (this.pincel) this._arma();
  }
  _arma() {
    const l = this.ex[7], L = this.rig.lado.R, M = this.o.maoR;
    if (l > -.5) {
      a1.copy(L.d).multiplyScalar(.052).addScaledVector(L.n, .021); a1.applyMatrix4(M.matrixWorld); M.getWorldQuaternion(q1);
      giroDeQuadros(a2.set(0, 1, 0), a3.set(0, 0, 1), L.punho, L.d, q2); q1.multiply(q2);
      this.pincel.quaternion.copy(q1); this.pincel.position.copy(a1).addScaledVector(a2.set(0, 1, 0).applyQuaternion(q1), -.17);
      this.compLamina = .05 + Math.max(0, l) * .80;
    } else {                 // guardado nas costas
      const P = this.o.peito; P.getWorldQuaternion(q1); a2.set(-.222, .360, -.014).normalize();
      a1.set(-.118, 1.420, -.136).sub(P.bind).addScaledVector(a2, .165).applyMatrix4(P.matrixWorld); q2.setFromUnitVectors(a3.set(0, -1, 0), a2); q1.multiply(q2);
      this.pincel.quaternion.copy(q1); this.pincel.position.copy(a1); this.compLamina = .02;
    }
    this.lamina.scale.set(mistura(.9, 1.25, prende(l, 0, 1)), this.compLamina, mistura(.55, 1.35, prende(l, 0, 1)));
    this.pincel.updateMatrixWorld(true);
    this.baseLamina.set(0, 0, 0).applyMatrix4(this.lamina.matrixWorld); this.pontaLamina.set(0, 1, .065).applyMatrix4(this.lamina.matrixWorld);
  }
  osso(n, out = V()) { return out.setFromMatrixPosition(this.o[n].matrixWorld); }
  mostrar(v) { this.visivel = v; this.raiz.visible = v; this.grupo.visible = v; }
}
export { V, Q, LADOS };
