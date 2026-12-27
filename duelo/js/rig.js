// Esqueleto e animacao: transforma poses escritas em alvos de maos e pes (cinematica inversa) em rotacoes,
// interpola entre poses-chave e prende os pes no chao. Tudo depende so do tempo, entao da para pular na linha do tempo.
import * as THREE from './lib/three.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), g = Math.PI / 180;
export const prende = (x, a, b) => x < a ? a : x > b ? b : x;
export const mistura = (a, b, t) => a + (b - a) * t;
export const degrau = (a, b, x) => { x = prende((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const eul = new THREE.Euler();
export const euler = (p, y, r, o = Q()) => o.setFromEuler(eul.set(p * g, y * g, r * g, 'YXZ'));

const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const fx = V(), fy = V(), fz = V();
function quadro(d, a, m) {            // base ortonormal: X = d, Y ~ a
  fx.copy(d).normalize(); fy.copy(a).addScaledVector(fx, -a.dot(fx)).normalize(); fz.crossVectors(fx, fy);
  return m.makeBasis(fx, fy, fz);
}
export function giroDeQuadros(d0, a0, d1, a1, o = Q()) {   // rotacao que leva (d0,a0) em (d1,a1)
  quadro(d1, a1, m1); quadro(d0, a0, m2);
  return o.setFromRotationMatrix(m1.multiply(m2.transpose()));
}
const t1 = V(), t2 = V(), t3 = V(), t4 = V();
export function doisOssos(S, T, L1, L2, polo, E, Tr) {     // acha o cotovelo/joelho
  t1.subVectors(T, S);
  let d = t1.length();
  const mx = (L1 + L2) * .9985, mn = Math.abs(L1 - L2) + .02;
  if (d < 1e-5) { t1.set(0, -1, 0); d = 1e-5; } else t1.multiplyScalar(1 / d);
  d = prende(d, mn, mx);
  Tr.copy(S).addScaledVector(t1, d);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  t2.copy(polo).addScaledVector(t1, -polo.dot(t1));
  if (t2.lengthSq() < 1e-6) t2.set(0, 0, 1).addScaledVector(t1, -t1.z);
  t2.normalize();
  E.copy(S).addScaledVector(t1, a).addScaledVector(t2, h);
}

const LADOS = [['L', 1], ['R', -1]];

export class Rig {
  constructor(modelo) {
    this.nomes = modelo.ossos.map(o => o[0]);
    this.pai = modelo.ossos.map(o => o[1]);
    this.bind = modelo.ossos.map(o => V(...o[2]));
    this.i = {}; this.nomes.forEach((n, k) => { this.i[n] = k; });
    this.N = this.nomes.length;
    this.med = modelo.medidas;
    const B = n => this.bind[this.i[n]];
    this.hq = B('quadril').y;
    this.lado = {};
    const M = modelo.medidas.maos;
    for (const [s, k] of LADOS) {
      const d1 = V().subVectors(B('ante' + s), B('braco' + s)), d2 = V().subVectors(B('mao' + s), B('ante' + s));
      const p1 = V().subVectors(B('canela' + s), B('coxa' + s)), p2 = V().subVectors(B('pe' + s), B('canela' + s));
      const L = this.lado[s] = { k, L1: d1.length(), L2: d2.length(), C1: p1.length(), C2: p2.length() };
      L.d1 = d1.normalize(); L.d2 = d2.normalize(); L.a = V().crossVectors(L.d1, L.d2).normalize();
      L.p1 = p1.normalize(); L.p2 = p2.normalize(); L.ap = V().crossVectors(L.p1, L.p2).normalize();
      L.metatarso = V().subVectors(B('pe' + s), B('dedo' + s));
      L.chao = B('dedo' + s).y;
      L.abre = Math.abs(B('dedo' + s).x);
      L.d = V(M.d[0] * k, M.d[1], M.d[2]); L.t = V(M.t[0] * k, M.t[1], M.t[2]); L.n = V(M.n[0] * k, M.n[1], M.n[2]);
      L.curva = V().crossVectors(L.d, L.n).normalize();
      const dd = V().subVectors(B('d4b' + s), B('d4a' + s)).normalize();
      L.curvaP = V().crossVectors(dd, V().copy(L.n).multiplyScalar(.6).addScaledVector(L.t, -.8)).normalize();
      L.punho = V().copy(L.t).addScaledVector(L.d, .32).normalize();       // eixo do cabo da arma na mao
      L.braco = L.L1 + L.L2; L.perna = L.C1 + L.C2;
    }
    this.neutra = this.resolver({});
  }

  // spec -> pose resolvida. Unidades: metros; maos em fracoes do braco, relativas ao ombro (x para fora, y cima, z frente)
  resolver(e) {
    const N = this.N, W = this._W ||= Array.from({ length: N }, Q), X = this._X ||= Array.from({ length: N }, () => V());
    const q = new Float32Array(N * 4), I = this.i, B = this.bind;
    const h = e.h || [0, 0, 0], hr = e.hr || [0, 0, 0], s = e.s || [0, 0, 0], n = e.n || [0, 0, 0];
    const local = Q(), tmp = Q();
    const por = (nome, loc) => {          // calcula rotacao e posicao de um osso no espaco da raiz
      const k = I[nome], p = this.pai[k];
      if (p < 0) { W[k].copy(loc); X[k].copy(B[k]).add(t3.set(h[0], h[1], h[2])); }
      else {
        W[k].copy(W[p]).multiply(loc);
        X[k].copy(B[k]).sub(B[p]).applyQuaternion(W[p]).add(X[p]);
      }
    };
    const id = Q();
    por('quadril', euler(...hr, local));
    por('lombar', euler(s[0] * .30, s[1] * .30, s[2] * .32, local));
    por('torax', euler(s[0] * .35, s[1] * .35, s[2] * .34, local));
    por('peito', euler(s[0] * .35, s[1] * .35, s[2] * .34, local));
    por('pescoco', euler(n[0] * .45, n[1] * .45, n[2] * .45, local));
    por('cabeca', euler(n[0] * .55, n[1] * .55, n[2] * .55, local));
    for (const nome of this.nomes) if (/^(mandibula|orelha|palpebra|sobrancelha|cauda)/.test(nome)) por(nome, id);
    for (const [S, k] of LADOS) {
      const L = this.lado[S], A = e[S] || [.28, -.86, .22], ic = I['clav' + S];
      const pc = this.pai[ic], ib = I['braco' + S], ia = I['ante' + S], im = I['mao' + S];
      const O0 = V().copy(B[ib]).sub(B[pc]).applyQuaternion(W[pc]).add(X[pc]);       // ombro com clavicula parada
      const alvo = V(A[0] * k, A[1], A[2]).multiplyScalar(L.braco);
      if (e[S + 'c']) alvo.applyQuaternion(W[pc]);                                   // alvo no referencial do peito
      const T = V().copy(alvo).add(O0);
      // clavicula acompanha um pouco
      t1.copy(alvo).normalize().applyQuaternion(tmp.copy(W[pc]).invert());
      local.setFromUnitVectors(t4.copy(L.d1), t1); id.identity();
      const ang = 2 * Math.acos(prende(Math.abs(local.w), 0, 1));
      const f = Math.min(.20, .40 / Math.max(ang, .01));
      por('clav' + S, Q().slerpQuaternions(id, local, f));
      const O = X[ib].copy(B[ib]).sub(B[ic]).applyQuaternion(W[ic]).add(X[ic]).clone();
      const P = e[S + 'p'];
      const polo = P ? V(P[0] * k, P[1], P[2]) : V(k * mistura(.60, 1, degrau(.1, .8, A[1])), mistura(-.85, -.25, degrau(.1, .8, A[1])), -.42);
      const E = V(), Tr = V();
      doisOssos(O, T, L.L1, L.L2, polo, E, Tr);
      const u = V().subVectors(E, O).normalize(), v = V().subVectors(Tr, E).normalize();
      const a = V().crossVectors(u, v);
      // braco quase esticado: usa o plano do polo
      const fp = V().crossVectors(u, V().copy(polo).negate()).normalize(); if (fp.dot(a) < 0 && a.lengthSq() > .01) fp.negate();
      a.multiplyScalar(6).add(fp.multiplyScalar(.35)).normalize();
      const Wu = giroDeQuadros(L.d1, L.a, u, a), Wf = giroDeQuadros(L.d2, L.a, v, a);
      W[ib].copy(Wu); X[ia].copy(E); X[im].copy(Tr);
      let rol = (e[S + 'r'] ?? 0) * g * k;
      const Wm = Q();
      const esp = e[S + 'e'];
      if (esp) {                          // direcao da lamina: a mao gira para apontar a arma
        const dir = V(esp[0], esp[1], esp[2]).normalize();
        giroDeQuadros(L.punho, L.d, dir, v, Wm);
        // quanto disso e giro do antebraco
        const rel = Q().copy(Wf).invert().multiply(Wm), pr = V(rel.x, rel.y, rel.z).dot(L.d2);
        rol = 2 * Math.atan2(pr, rel.w); if (rol > Math.PI) rol -= 2 * Math.PI; if (rol < -Math.PI) rol += 2 * Math.PI;
        rol = prende(rol, -2, 2);
        W[ia].copy(Q().setFromAxisAngle(v, rol * .55)).multiply(Wf);
      } else {
        W[ia].copy(Q().setFromAxisAngle(v, rol * .55)).multiply(Wf);
        const w = e[S + 'w'] || [0, 0];
        Wm.setFromAxisAngle(v, rol).multiply(Wf);
        Wm.multiply(Q().setFromAxisAngle(L.curva, w[0] * g)).multiply(Q().setFromAxisAngle(L.n, w[1] * g * k));
      }
      W[im].copy(Wm);
      const f1 = e[S + 'f'] ?? .28, dd = Array.isArray(f1) ? f1 : [f1, f1, f1, f1];
      for (let i = 1; i < 5; i++) {
        const c = dd[i - 1], ax = i < 4 ? L.curva : L.curvaP, m = i < 4 ? [84, 96] : [46, 52];
        const kk = I[`d${i}a${S}`], kb = I[`d${i}b${S}`];
        W[kk].copy(W[im]).multiply(Q().setFromAxisAngle(ax, c * m[0] * g)); W[kb].copy(W[kk]).multiply(Q().setFromAxisAngle(ax, c * m[1] * g));
      }
      for (const n of ['coxa', 'canela', 'pe', 'dedo']) W[I[n + S]].identity();
    }
    // guarda so as rotacoes locais
    for (let k = 0; k < N; k++) {
      const p = this.pai[k];
      if (p < 0) local.copy(W[k]); else local.copy(W[p]).invert().multiply(W[k]);
      q[k * 4] = local.x; q[k * 4 + 1] = local.y; q[k * 4 + 2] = local.z; q[k * 4 + 3] = local.w;
    }
    const pe = (p, S) => { const a = p || [0, 0, 0]; return { x: (a[0] + this.lado[S].abre) * this.lado[S].k, y: a[1], z: a[2] + .05, p: a[3] || 0, g: (a[4] ?? 12) * this.lado[S].k, preso: a[5] ?? (a[1] < .03) }; };
    const c = e.c || {};
    return { q, h: [...h], b: e.b || [0, 0, 0], pL: pe(e.pL, 'L'), pR: pe(e.pR, 'R'),
      jL: e.jL ?? 0, jR: e.jR ?? 0,
      x: [e.asa ?? 0, e.ol ?? .75, c.fecha ?? 0, c.raiva ?? .35, c.boca ?? 0, e.rabo ?? 0, e.raboY ?? 0, e.lamina ?? 0] };
  }
}

// ------------------------------------------------------------------ curvas de tempo
export const CURVAS = {
  lin: s => s, in: s => s * s * s, in2: s => s * s, out: s => 1 - (1 - s) ** 3, out2: s => 1 - (1 - s) ** 2, out5: s => 1 - (1 - s) ** 5,
  io: s => s * s * (3 - 2 * s), io5: s => s * s * s * (s * (s * 6 - 15) + 10),
  back: s => { const c = 1.9; return 1 + (c + 1) * (s - 1) ** 3 + c * (s - 1) ** 2; },
  golpe: s => s < .55 ? .16 * CURVAS.io(s / .55) : .16 + .84 * ((s - .55) / .45) ** 1.6,   // junta forca e dispara
  mola: s => 1 - Math.exp(-6 * s) * Math.cos(9 * s) * (1 - s),
  segura: s => s < 1 ? 0 : 1,
};

// pesos das 4 chaves vizinhas para o instante t (Hermite com tangentes suaves, ou uma curva pronta)
export function pesos(K, t, o) {
  let a = 0, b = K.length - 1;
  if (t <= K[0].t) { o.i = [0, 0, 0, 0]; o.w = [0, 1, 0, 0]; o.s = 0; o.a = 0; return o; }
  if (t >= K[b].t) { o.i = [b, b, b, b]; o.w = [0, 1, 0, 0]; o.s = 0; o.a = b; return o; }
  while (b - a > 1) { const m = (a + b) >> 1; if (K[m].t <= t) a = m; else b = m; }
  const k1 = K[a], k2 = K[b], dt = k2.t - k1.t, s = (t - k1.t) / dt;
  o.i = [Math.max(0, a - 1), a, b, Math.min(K.length - 1, b + 1)]; o.s = s; o.a = a;
  if (k2.e && k2.e !== 'cr') { const c = CURVAS[k2.e](s); o.w = [0, 1 - c, c, 0]; o.c = c; return o; }
  const k0 = K[o.i[0]], k3 = K[o.i[3]];
  const so1 = o.i[0] === a || k1.e === 'segura', so2 = o.i[3] === b || k3.e === 'segura';      // depois de um corte a curva nao puxa do lugar antigo
  const f1 = (k1.v ?? 1) * dt / Math.max(k2.t - (so1 ? k1 : k0).t, 1e-6), f2 = (k2.v ?? 1) * dt / Math.max((so2 ? k2 : k3).t - k1.t, 1e-6);
  const s2 = s * s, s3 = s2 * s, h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  o.w = [-h10 * f1, h00 - h11 * f2, h01 + h10 * f1, h11 * f2];
  if (so1) { o.w[1] += o.w[0]; o.w[0] = 0; }
  if (so2) { o.w[2] += o.w[3]; o.w[3] = 0; }
  o.c = h01;
  return o;
}
