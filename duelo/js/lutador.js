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
  constructor(quem) { this.quem = quem; this.batidas = []; this.K = []; this.R = []; this.tremores = []; this.contatos = []; this.pa = {}; this.pb = {}; this.op = null; this.pos = { x: 0, y: 0, z: 0 }; this.livre = 0; }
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
    this._espaca(rig); this._voltas();
    for (const k of this.R) if (k.v === undefined) k.v = PARADA.has(k.e) ? 0 : 1; this.rumos = this._grade = this._gradeY = this.saltos = this.duros = null;
  }
  // duas poses bem diferentes coladas no tempo viram um tranco: afasta a que nao e o instante do golpe ou, sem espaco, tira
  _espaca(rig) {
    const MIN = .072, K = this.K, bate = t => this.batidas.some(h => Math.abs(h - t) < .004), nomes = rig.nomes;
    const longe = (a, b) => { for (const s of ['pL', 'pR']) if (Math.hypot(a[s].x - b[s].x, a[s].y - b[s].y, a[s].z - b[s].z) > .25) return true; for (let k = 0; k < rig.N; k++) { if (/^(d\d|orelha|cauda|palp|sobr|mand)/.test(nomes[k])) continue; let d = 0; for (let c = 0; c < 4; c++) d += a.q[k * 4 + c] * b.q[k * 4 + c]; if (Math.abs(d) < .95) return true; } return false; };
    for (let i = 1; i < K.length; i++) {
      const A = K[i - 1], B = K[i]; if (i < 1 || B.t - A.t >= MIN || B.e === 'segura' || (A.ciclo && B.ciclo) || !longe(A.p, B.p)) continue; const antes = i > 1 ? K[i - 2].t : -9, depois = K[i + 1]?.t ?? 1e9;
      if (!bate(A.t)) { if (B.t - MIN - antes >= MIN) A.t = B.t - MIN; else { K.splice(i - 1, 1); i = Math.max(0, i - 2); } }
      else if (!bate(B.t)) { if (depois - A.t - MIN >= MIN) B.t = A.t + MIN; else { K.splice(i, 1); i--; } }
    }
    for (let i = 1; i < K.length; i++) { const A = K[i - 1], B = K[i]; if (B.t - A.t < .12 && (B.e === 'out5' || B.e === 'out') && longe(A.p, B.p)) B.e = 'out2'; }      // ja e rapido: nao precisa gastar tudo no primeiro quadro
  }
  _voltas() {                // depois de uma cambalhota inteira (360) a pose seguinte (0) continua dali, sem desgirar
    const off = [0, 0, 0]; let ant = null; for (const k of this.K) { const b = k.p.b; if (ant) for (let c = 0; c < 3; c++) if (Math.abs(ant[c]) >= 300 && Math.abs(b[c]) < 200 && Math.sign(ant[c]) * b[c] < 200) off[c] += 360 * Math.round(ant[c] / 360); if (off[0] || off[1] || off[2]) k.p = { ...k.p, b: b.map((x, c) => x + off[c]) }; ant = b; }
  }
  // um lutador que muda de lugar entre um plano e outro muda exatamente no corte: nem um quadro antes, nem um depois
  alinhar(cortes) {
    const perto = t => { let m = null, d = .046; for (const c of cortes) { const e = Math.abs(c - t); if (e < d) { d = e; m = c; } } return m; }, R = this.R, K = this.K; R.sort((a, b) => a.t - b.t); K.sort((a, b) => a.t - b.t);
    const voa = (A, B) => Math.hypot(B.x - A.x, B.z - A.z, B.y - A.y) / Math.max(.001, B.t - A.t);
    for (let i = 2; i < R.length; i++) if (R[i - 1].espera && voa(R[i - 1], R[i]) > 28 && perto(R[i].t) === null && voa(R[i - 2], R[i]) < 45) R.splice(--i, 1);      // sem corte de camera: voa ate o comeco do voo em vez de aparecer la
    const longe = (A, B) => Math.hypot(B.x - A.x, B.z - A.z, B.y - A.y);
    for (let i = R.length - 1; i >= 2; i--) {       // chegar ao golpe em um ou dois centesimos e um tranco: a aproximacao usa tambem o tempo em que estava parado
      const B = R[i], A = R[i - 1], d = longe(A, B); if (B.e === 'segura' || A.e === 'segura' || A.espera || B.t - A.t >= .06 || d < .1 || d > 1.3 || perto(B.t) !== null) continue;
      for (let n = 0; n < 3 && i >= 2 && B.t - R[i - 1].t < .10 && R[i - 1].e !== 'segura' && longe(R[i - 1], R[i - 2]) < .24; n++) R.splice(--i, 1);
    }
    for (let i = 1; i < R.length; i++) {
      const A = R[i - 1], B = R[i]; if (longe(A, B) < .3) continue; if (B.t - A.t <= .0125 && B.e !== 'segura') { B.v ??= B.e === 'cr' ? 1 : 0; B.e = 'segura'; } if (B.e !== 'segura') continue;
      const c = perto(B.t); if (c === null) continue; if (c >= (R[i + 1]?.t ?? 1e9) - .001) continue; if (c <= A.t) { if (c - .002 <= (R[i - 2]?.t ?? -9)) continue; A.t = c - .002; } B.t = c; B.duro = true;
    }
    for (let i = 1; i < K.length; i++) { const B = K[i]; if (B.e !== 'segura') continue; const c = perto(B.t); if (c !== null && c > K[i - 1].t && c < (K[i + 1]?.t ?? 1e9) - .001) B.t = c; }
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
  // media do caminho numa janela suave de t-h a t+h. As amostras ficam presas a uma grade fixa de tempo e so os pesos mudam:
  // quando alguem some e reaparece longe, camera e adversario passam de um lugar ao outro sem degraus
  raizSuave(t, h, out) {
    const p = .04, C = this._grade ||= new Map(), D = this.duros ||= this.R.filter(k => k.duro).map(k => k.t); let k = Math.ceil((t - h) / p), s = 0, x = 0, y = 0, z = 0, de = -1e9, ate = 1e9;
    for (const c of D) { if (c <= t) de = c; else { ate = c - 1e-4; break; } }
    for (; k * p < t + h; k++) {
      const u = (k * p - t) / h, w = (1 - u * u) ** 2, q = k * p; s += w;
      if (q < de || q > ate) { const m = q < de ? de : ate; this.raizEm(m, a7); x += 2 * a7.x * w; y += 2 * a7.y * w; z += 2 * a7.z * w; this.raizEm(2 * m - q, a7); x -= a7.x * w; y -= a7.y * w; z -= a7.z * w; continue; }      // do outro lado do corte: continua o caminho deste lado
      let r = C.get(k); if (!r) { this.raizEm(q, a7); C.set(k, r = [a7.x, a7.y, a7.z]); } x += r[0] * w; y += r[1] * w; z += r[2] * w;
    }
    return out.set(x / s, y / s, z / s);
  }
  // para onde o caminho aponta em t. Parado: segue a regra que valia antes (olhar o outro, ou a direcao do ultimo deslocamento)
  _rumo(t) {
    this.raizEm(t - .06, a5); this.raizEm(t + .06, a6); const dx = a6.x - a5.x, dz = a6.z - a5.z; if (dx * dx + dz * dz >= 1e-5) return Math.atan2(dx, dz);
    const R = this.R, D = this.rumos ||= this._rumos(); let k = R.length - 1, u = t; while (k > 0 && R[k].t > t + 1e-4) k--;
    for (; k >= 0; k--) { if (R[k].f !== 'mov') return this._yk(R[k], u); if (D[k]) return D[k].fim; u = Math.min(u, R[k].t); }
    const d = D.find(x => x); return d ? d.ini : 0;
  }
  _rumos() {                 // direcao no comeco e no fim de cada trecho que anda de verdade
    const R = this.R, dir = (a, b) => { this.raizEm(a, a5); this.raizEm(b, a6); return Math.atan2(a6.x - a5.x, a6.z - a5.z); };
    return R.map((B, i) => { const A = R[i - 1]; if (!A || Math.hypot(B.x - A.x, B.z - A.z) < .02) return null; const d = B.t - A.t, h = Math.min(.12, d * .3); return { ini: dir(A.t + h * .2, A.t + h), fim: dir(B.t - h, B.t - h * .2) }; });
  }
  _yk(r, t) {
    if (typeof r.f === 'number') return r.f * g;
    if (r.f === 'mov') return this._rumo(t);
    const o = (r.f !== 'op' && this.todos && this.todos[r.f]) || this.op; if (!o) return 0;
    for (let k = 0; k < 40; k++) {      // colados demais: vale o ultimo instante em que dava para ver o outro
      this.raizEm(t - k * .05, a5); o.raizSuave(t - k * .05, .20, a6); const dx = a6.x - a5.x, dz = a6.z - a5.z; if (dx * dx + dz * dz >= .01) return Math.atan2(dx, dz) + (r.f === 'fuga' ? Math.PI : 0);
    } return 0;
  }
  _yawCru(t) {
    const R = this.R, w = pesos(R, t, this.pb), s = w.w[0] || w.w[3] ? CURVAS.io(w.s) : prende(w.w[2], 0, 1), i = w.i[1], j = w.i[2];
    const ya = this._yk(R[i], t); if (i === j) return ya;
    return ya + angulo(this._yk(R[j], t) - ya) * s;
  }
  // para onde o corpo aponta, sem viradas secas: media das direcoes por perto, desenroladas, sem misturar o antes e o depois de um teleporte
  yawEm(t) {
    const R = this.R; if (!R.length) return 0; const p = .04, h = .17, C = this._gradeY ||= new Map(), S = this.saltos ||= R.filter((k, i) => i && k.e === 'segura' && Math.hypot(k.x - R[i - 1].x, k.z - R[i - 1].z) > .3).concat((this.op?.R || []).filter(k => k.duro)).map(k => k.t).sort((a, b) => a - b);
    let de = t - h, ate = t + h; for (const x of S) { if (x <= t) de = Math.max(de, x); else { ate = Math.min(ate, x); break; } }
    let r = null, ant = 0, ac = 0, so = 0, sw = 0; for (let k = Math.ceil(de / p - 1e-6); k * p < ate - 1e-6; k++) { let y = C.get(k); if (y === undefined) C.set(k, y = this._yawCru(k * p)); if (r === null) r = y; else ac += angulo(y - ant); ant = y; const u = (k * p - t) / h, w = (1 - u * u) ** 2; so += ac * w; sw += w; }
    return sw > .02 ? r + so / sw : this._yawCru(t);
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
    const w1 = pesos(K, t, this._w1 ||= {}), vem = K[w1.i[2]], foi = K[w1.i[1]]; let tA = t + .028, tD = t - .016;      // o tronco puxa, as maos chegam por ultimo (sem atravessar um corte)
    if (vem.e === 'segura' && vem.t > t && tA >= vem.t) tA = vem.t - 1e-4; if (foi.e === 'segura' && tD < foi.t) tD = Math.min(t, foi.t);
    const w0 = pesos(K, tA, this._w0 ||= {}), w2 = pesos(K, tD, this._w2 ||= {}), GW = [w0, w1, w2, w1];
    for (let k = 0; k < N; k++) {
      // parte da pose anterior (b) e soma os giros ate as vizinhas: a velocidade sai uniforme mesmo entre poses quase opostas
      const w = GW[this.grupo_[k]], o = k * 4, b = K[w.i[1]].p.q, bx = b[o], by = b[o + 1], bz = b[o + 2], bw = b[o + 3]; let x = 0, y = 0, z = 0;
      for (let c = 0; c < 4; c++) {
        const f = w.w[c]; if (c === 1 || !f || w.i[c] === w.i[1]) continue; const a = K[w.i[c]].p.q, ax = a[o], ay = a[o + 1], az = a[o + 2], aw = a[o + 3];
        let vw = bw * aw + bx * ax + by * ay + bz * az, vx = bw * ax - bx * aw - by * az + bz * ay, vy = bw * ay + bx * az - by * aw - bz * ax, vz = bw * az - bx * ay + by * ax - bz * aw; if (vw < 0) { vw = -vw; vx = -vx; vy = -vy; vz = -vz; }
        const n = Math.sqrt(vx * vx + vy * vy + vz * vz), e = n < 1e-6 ? f : f * Math.atan2(n, vw) / n; x += vx * e; y += vy * e; z += vz * e;
      }
      const n = Math.sqrt(x * x + y * y + z * z), e = n < 1e-6 ? 1 : Math.sin(n) / n, q = Math.cos(n); x *= e; y *= e; z *= e;
      this.ossos[k].quaternion.set(bw * x + bx * q + by * z - bz * y, bw * y - bx * z + by * q + bz * x, bw * z + bx * y - by * x + bz * q, bw * q - bx * x - by * y - bz * z);
    }
    const S = (w, f) => { let r = 0; for (let c = 0; c < 4; c++) if (w.w[c]) r += f(K[w.i[c]].p) * w.w[c]; return r; };
    const o = this.o, hx = S(w0, p => p.h[0]), hy = S(w0, p => p.h[1]), hz = S(w0, p => p.h[2]);
    for (let c = 0; c < 8; c++) this.ex[c] = S(w1, p => p.x[c]);
    const bx = S(w1, p => p.b[0]), by = S(w1, p => p.b[1]), bz = S(w1, p => p.b[2]), fora = a => Math.abs(a - 360 * Math.round(a / 360)), voa = Math.min(1, (fora(bx) + fora(bz)) / 25);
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
  _quadrilNaPose(p, S) {     // onde fica a junta da coxa numa pose-chave (guardado na propria pose)
    const C = p.junta ||= {}; if (C[S]) return C[S]; const i = this.i.quadril * 4;
    return C[S] = this.o['coxa' + S].position.clone().applyQuaternion(new THREE.Quaternion(p.q[i], p.q[i + 1], p.q[i + 2], p.q[i + 3])).add(new THREE.Vector3(p.h[0], this.rig.hq + p.h[1], p.h[2]));
  }
  _pernas(w, voa, t) {
    const K = this.K, A = K[w.i[1]], B = K[w.i[2]], o = this.o, rig = this.rig, s = w.s, dt = B.t - A.t;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), Wq = o.quadril.quaternion;
    for (const [S, k] of LADOS) {
      const L = rig.lado[S], n = 'p' + S, m = 'm' + S; let x = 0, y = 0, z = 0, p = 0, gi = 0, pol = 0;
      for (let c = 0; c < 4; c++) if (w.w[c]) { const f = K[w.i[c]].p, q = f[n], h = w.w[c]; x += q.x * h; y += q.y * h; z += q.z * h; p += q.p * h; gi += q.g * h; pol += f['j' + S] * h; }
      gi *= g;
      const pa = A.p[n].preso, pb = B.p[n].preso;
      if (A !== B && !(pa && pb)) {      // chute: o pe descreve um arco em volta do quadril, em vez de cortar caminho por dentro do corpo
        const c = prende(w.c ?? w.w[2], 0, 1), ha = this._quadrilNaPose(A.p, S), hb = this._quadrilNaPose(B.p, S), qa = A.p[n], qb = B.p[n];
        a1.set(qa.x - ha.x, qa.y + L.chao - ha.y, qa.z - ha.z); a2.set(qb.x - hb.x, qb.y + L.chao - hb.y, qb.z - hb.z); const ra = a1.length(), rb = a2.length(); a1.multiplyScalar(1 / ra); a2.multiplyScalar(1 / rb);
        const an = Math.acos(prende(a1.dot(a2), -1, 1)), f = degrau(.45, 1.1, an);
        if (f > 0 && c > 0 && c < 1) {
          a3.copy(a2).addScaledVector(a1, -a1.dot(a2)); if (a3.lengthSq() < 1e-4) a3.set(0, -.3, 1).addScaledVector(a1, -(a1.z - .3 * a1.y)); a3.normalize();
          const r = mistura(ra, rb, c), cs = Math.cos(an * c) * r, sn = Math.sin(an * c) * r, lin = (u, v) => mistura(u, v, c);
          const ax = lin(ha.x, hb.x) + a1.x * cs + a3.x * sn, ay = Math.max(Math.min(qa.y, qb.y), lin(ha.y, hb.y) + a1.y * cs + a3.y * sn - L.chao), az = lin(ha.z, hb.z) + a1.z * cs + a3.z * sn;
          x += (ax - lin(qa.x, qb.x)) * f; y += (ay - lin(qa.y, qb.y)) * f; z += (az - lin(qa.z, qb.z)) * f;
        }
      }
      if ((pa || pb) && A !== B && A[m] && B[m] && voa < 1) {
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
      a5.subVectors(a1, a3).normalize(); { const e = .22 * Math.max(0, a5.y) ** 3, ax = -a5.z - e, az = a5.x, m = Math.hypot(ax, az); if (m > 1e-4) a4.applyAxisAngle(a6.set(ax / m, 0, az / m), Math.acos(prende(-a5.y, -1, 1))); }      // num chute alto o joelho acompanha a perna, nao vira para tras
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
  _olhar(t) {                // cabeca e olhos seguem o alvo com um pouco de inercia
    const w = prende(this.ex[1], 0, 1), o = this.o, M = this._ol ||= { Y: 0, P: 0, p: 0, x: 0, y: 0, t: -99 }, dt = t - M.t, k = dt >= 0 && dt < .25 ? 1 - Math.exp(-dt * 15) : 1; M.t = t;
    const alvo = this.alvoOlhar || (w >= .01 && this.op && this.op.visivel && this.op.cabecaPos) || null; let Y = M.Y, P = M.P, pes = 0, x = 0, y = 0;
    if (alvo) {
      a1.setFromMatrixPosition(o.cabeca.matrixWorld); o.peito.getWorldQuaternion(q1); a2.subVectors(alvo, a1);
      if (a2.lengthSq() >= .04) { a2.applyQuaternion(q2.copy(q1).invert()); const ya = Math.atan2(a2.x, a2.z), pi = -Math.atan2(a2.y, Math.hypot(a2.x, a2.z)); pes = w * (1 - degrau(1.6, 2.5, Math.abs(ya))); if (pes > .001) { Y = prende(ya, -1.25, 1.25); P = prende(pi, -.85, .7); x = prende(ya - Y, -.35, .35) * .8; y = prende(-(pi - P), -.25, .25); } }
    }
    if (M.p < .02 && k < 1) { M.Y = Y; M.P = P; }      // vinha olhando para lugar nenhum: ja comeca virada para o alvo
    M.Y += (Y - M.Y) * k; M.P += (P - M.P) * k; M.p += (pes - M.p) * k; M.x += (x - M.x) * k; M.y += (y - M.y) * k; this.u.uOlhar.value.set(M.x, M.y); if (M.p < .002) return;
    q2.setFromEuler(E.set(M.P * .4, M.Y * .42, 0, 'YXZ')); o.pescoco.quaternion.slerp(q2, M.p);
    q2.setFromEuler(E.set(M.P * .6, M.Y * .58, 0, 'YXZ')); o.cabeca.quaternion.slerp(q2, M.p);
    o.pescoco.updateMatrixWorld(true);
  }
  _contato(t) {              // no instante do golpe a mao vai exatamente ate o alvo
    for (const c of this.contatos) {
      if (t < c.t - c.a) break; if (t > c.t + c.dur + c.b) continue;
      let w = (t < c.t ? degrau(c.t - c.a, c.t, t) : 1 - degrau(c.t + c.dur, c.t + c.dur + c.b, t)) * c.f; if (w < .002) continue;
      const S = c.mao, k = S === 'L' ? 1 : -1, L = this.rig.lado[S], o = this.o, B = o['braco' + S], A = o['ante' + S], M = o['mao' + S];
      const alvo = c.fn(this._ct ||= V()); if (!alvo) continue;
      a1.setFromMatrixPosition(B.matrixWorld); a2.setFromMatrixPosition(M.matrixWorld); a3.setFromMatrixPosition(A.matrixWorld);
      w *= 1 - degrau(1.15, 1.75, alvo.distanceTo(a1) / L.braco); if (w < .002) continue;      // longe demais: a mao so vai chegando
      // acha o braco inteiro no alvo (cotovelo para fora e para baixo) e mistura os GIROS: a mao pode passar rente ao ombro sem o cotovelo virar
      B.parent.getWorldQuaternion(q1); a6.subVectors(alvo, a1); a5.set(0, 0, 1).applyQuaternion(q1); w *= degrau(.22, .52, a6.length() / L.braco) * degrau(-.45, .05, a6.normalize().dot(a5)); if (w < .002) continue;      // colado no ombro ou nas costas: nao ha o que alcancar
      a5.set(k * .60, -.72, -.34).applyQuaternion(q1); a5.addScaledVector(a6.subVectors(a3, a1).normalize(), .45);
      const J = this._jo ||= V(), T = this._to ||= V(); doisOssos(a1, alvo, L.L1, L.L2, a5, J, T);
      B.getWorldQuaternion(q2); q3.setFromUnitVectors(a5.subVectors(a3, a1).normalize(), a6.subVectors(J, a1).normalize()); q4.copy(q2).premultiply(q3);      // braco no alvo (mundo)
      A.getWorldQuaternion(q2).premultiply(q3); a4.subVectors(a2, a3).applyQuaternion(q3).normalize(); q3.setFromUnitVectors(a4, a6.subVectors(T, J).normalize()); q2.premultiply(q3);      // antebraco no alvo (mundo)
      q2.premultiply(q3.copy(q4).invert()); q4.premultiply(q1.invert());      // de volta ao espaco do pai de cada osso
      B.quaternion.slerp(q4, w); A.quaternion.slerp(q2, w); B.updateMatrixWorld(true);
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
