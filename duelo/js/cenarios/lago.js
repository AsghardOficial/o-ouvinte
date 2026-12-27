// LAGO DO SINO: agua espelhada, arco de pedra com o sino colossal, lua, montanhas, lanternas e lotus. uAurora leva a noite ate o amanhecer.
import { pedacoChifre } from '../modelo.js';
import * as THREE from '../lib/three.js';
import { G } from '../ruido.js';
import { V, Cenario, matRuido, semente, pedra, bronzeSino, geoSino, geoAlca, juntarGeo, amassar, caixa, instancias, matriz, domo, ambienteDe, placaLuz, neblina, madeira } from './util.js';
import { Agua } from './agua.js';
import { ESTACAS } from '../estacas.js';

const CEU = `
  uniform float uAurora, uCimatica; uniform vec3 uLua, uSol;
  float morro(float a, float s, float e){ return texture(uR2, vec2(a * e, s)).r; }
  vec3 ceu(vec3 d){
    float y = d.y, au = uAurora; float h = max(y, 0.);
    vec3 noite = mix(vec3(.050, .085, .155), vec3(.006, .010, .030), pow(smoothstep(0., .75, h), .62)); noite += vec3(.045, .030, .075) * exp(-h * 7.);
    float la = max(dot(d, uLua), 0.); noite += vec3(.20, .28, .42) * (pow(la, 9.) * .16 + pow(la, 60.) * .35);
    // via lactea e estrelas
    vec3 q = d; float faixa = exp(-pow(dot(d, normalize(vec3(.45, .52, .73))) * 3.4, 2.)); float vl = texture(uR3, d * 1.3 + .2).r * .6 + texture(uR3, d * 3.7).r * .4;
    noite += vec3(.10, .11, .19) * faixa * smoothstep(.38, .75, vl) * smoothstep(0., .25, h); vec3 est = estrelas(d, uTempo, .984 - faixa * .012) * smoothstep(.0, .22, h);
    // lua com crateras
    vec3 lx = normalize(cross(uLua, vec3(0., 1., 0.))), ly = cross(lx, uLua); vec2 lp = vec2(dot(d, lx), dot(d, ly)) / .115; float r = length(lp); float disco = smoothstep(1., .975, r) * step(0., dot(d, uLua));
    float cr = texture(uR3, vec3(lp * .32, .4)).r * .65 + texture(uR3, vec3(lp * .85, .1)).g * .35; vec3 lua = vec3(1.02, 1.04, 1.0) * mix(.50, 1.35, smoothstep(.28, .66, cr)) * mix(1., .72, smoothstep(.4, 1., r)) * 1.9;
    noite = mix(noite + est * (1. - disco), lua, disco);
    // nuvens finas na frente
    vec2 np = d.xz / (h + .16); float nu = texture(uR2, np * .055 + uTempo * .0007).r * .6 + texture(uR2, np * .17 - uTempo * .0011).r * .4; float nv = smoothstep(.50, .80, nu) * smoothstep(.02, .30, h) * .75;
    noite = mix(noite, vec3(.035, .055, .100) + vec3(.55, .66, .85) * pow(la, 14.) * .55, nv * .70);
    // amanhecer
    float so = max(dot(d, uSol), 0.); vec3 dia = mix(vec3(1.18, .46, .19), vec3(.66, .29, .38), smoothstep(0., .15, h)); dia = mix(dia, vec3(.21, .23, .52), smoothstep(.10, .36, h)); dia = mix(dia, vec3(.045, .11, .34), smoothstep(.30, .85, h)); dia += vec3(1.3, .62, .22) * (pow(so, 5.) * .50 + pow(so, 28.) * .9) + vec3(1.6, .9, .5) * pow(so, 260.) * 1.6;
    float ds = smoothstep(.99885, .9991, dot(d, uSol)); dia = mix(dia, vec3(16., 10.5, 5.2), ds);
    float nb = smoothstep(.46, .74, nu); vec3 cn = mix(vec3(.50, .23, .36), vec3(1.9, .80, .38), pow(so, 2.5)); float ns = texture(uR2, vec2(np.x * .022, np.y * .12) + .3).r * .65 + texture(uR2, vec2(np.x * .07, np.y * .36) + .1).r * .35; float sb = smoothstep(.47, .68, ns) * smoothstep(.012, .09, h) * smoothstep(.95, .35, h); dia = mix(dia, mix(vec3(.95, .33, .36), vec3(2.2, 1.0, .46), pow(so, 3.)), sb * .72 * (1. - ds)); dia = mix(dia, cn, nb * smoothstep(.0, .16, h) * .80 * (1. - ds));
    vec3 c = mix(noite, dia, au) ;
    if (uCimatica > 0.) { vec2 p = d.xz / (h + .25) * 1.5; float n1 = cos(p.x * 5.) * cos(p.y * 3.) - cos(p.x * 3.) * cos(p.y * 5.), n2 = cos(p.x * 9.) * cos(p.y * 4.) + cos(p.x * 4.) * cos(p.y * 9.); float k = smoothstep(.14, .0, abs(n1)) + smoothstep(.10, .0, abs(n2)) * .6; c += vec3(1., .62, .22) * k * uCimatica * smoothstep(.05, .4, h) * .8; }
    // montanhas em camadas dentro do proprio ceu (longe demais para ter paralaxe)
    float an = atan(d.x, d.z) / 6.28318; for (int i = 0; i < 3; i++) { float f = float(i); float al = (.135 - f * .036) * (.35 + 1.05 * pow(morro(an, .13 + f * .21, 3. + f * 2.), 1.5)) + (morro(an, .57 + f * .11, 11. + f * 6.) - .5) * .022; float m = smoothstep(al + .0016, al - .0016, y); vec3 cm = mix(mix(vec3(.030, .050, .095), vec3(.016, .026, .052), f / 2.), mix(vec3(.52, .31, .36), vec3(.20, .13, .20), f / 2.) * (.65 + .8 * pow(so, 3.)), au); cm = mix(cm, mix(vec3(.060, .095, .160), vec3(.95, .52, .34), au), smoothstep(al, al - .085, y) * .72); c = mix(c, cm, m); }
    if (y < 0.) c = mix(c, mix(vec3(.050, .080, .140), vec3(.80, .45, .32), au), smoothstep(0., -.05, y));
    return c; }`;

const v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
export class Lago extends Cenario {
  constructor(f) {
    super(f); const r = semente(3), g = this.g, q = f.q;
    this.u = { uAurora: { value: 0 }, uCimatica: { value: 0 }, uLua: { value: V(.0, .30, -1).normalize() }, uSol: { value: V(-.10, .060, -1).normalize() } };
    this.ceu = domo(CEU, this.u); g.add(this.ceu);
    const chaoEnv = new THREE.Mesh(new THREE.CircleGeometry(300, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a1220' })); chaoEnv.position.y = -3;
    this.envNoite = ambienteDe(f.motor.r, [this.ceu, chaoEnv], .02, [placaLuz('#9db8ff', 5, [-14, 16, 8], 14, 9), placaLuz('#ffb070', 1.6, [16, 3, 10], 9, 5)]);
    this.u.uAurora.value = 1; chaoEnv.material.color.set('#6a4438'); this.envDia = ambienteDe(f.motor.r, [this.ceu, chaoEnv], .02, [placaLuz('#ffd0a0', 4, [-6, 5, -16], 16, 8), placaLuz('#8fa8ff', 1.4, [10, 14, 12], 14, 10)]); this.u.uAurora.value = 0;
    this._noite = { sol: [-.30, .62, -.55], solCor: '#a9c4ff', solI: 3.1, ceu: '#5c7fc0', chao: '#0b1018', hemiI: .55, envI: .95, fog: '#16243c', fogD: .0085, rimCor: [.62, .82, 1.45], rimDir: [.05, .45, -1], sombraR: 5, chaveCor: '#c4d6ff', chaveI: 1.5 };
    this._dia = { sol: [-.25, .42, -.85], solCor: '#ffb878', solI: 4.6, ceu: '#8f9be0', chao: '#6a4030', hemiI: .9, envI: .95, fog: '#b98068', fogD: .0065, rimCor: [2.0, 1.05, .50], rimDir: [-.15, .35, -1], sombraR: 5, chaveCor: '#ffd9b8', chaveI: 1.2 };
    this.luz = { ...this._noite }; this.dentro = false;
    this._arco(r); this._colunas(r); this._estacas(); this._flores(r); this._agua(q);
    this.nev = neblina(q.leve ? 14 : 26, [24, 90], [.4, 5], [13, 30], '#6d86b4', .34, 8); g.add(this.nev);
  }
  _arco(r) {
    const mp = this.matPedra = pedra({ esc: .11, musgo: .75, agua: .5 }), L = [];
    const bloco = (w, h, d, x, y, z, ry = 0, s = 1) => { const b = amassar(caixa(w, h, d, .16, 4), .05, .9, s); b.rotateY(ry); b.translate(x, y, z); L.push(b); };
    const Z = -38;
    for (const s of [-1, 1]) {              // pilares de blocos empilhados
      let y = -2; for (let i = 0; i < 9; i++) { const h = 2.6 + r() * .9, w = 6.4 - i * .30 + r() * .3; bloco(w, h, w * .92, s * (12.4 + (r() - .5) * .22), y + h / 2, Z + (r() - .5) * .22, (r() - .5) * .05, i * 3 + s + 20); y += h - .06; }
      bloco(8.2, 1.5, 7.4, s * 12.4, y + .7, Z, 0, 50 + s); this.topo = y + 1.4;
      bloco(9.6, 1.2, 9, s * 12.4, .2, Z, .02 * s, 60 + s);
    }
    const y = this.topo; bloco(41, 2.5, 5.2, 0, y + 1.2, Z, 0, 70); bloco(45.5, 1.5, 6.4, 0, y + 3.2, Z, 0, 71); bloco(34, 1.7, 4.2, 0, y - 3.6, Z, 0, 72);
    for (const s of [-1, 1]) { const b = amassar(caixa(4.2, 1.6, 6.6, .16, 3), .05, .9, 80 + s); b.rotateZ(s * .30); b.translate(s * 24, y + 4.15, Z); L.push(b); bloco(1.3, 4.2, 1.6, s * 5.4, y - 1.2, Z, 0, 90 + s); }
    const arco = new THREE.Mesh(juntarGeo(L), mp); arco.castShadow = arco.receiveShadow = true; this.g.add(arco);
    // sino colossal
    const ms = this.matSino = bronzeSino({ esc: .30 }); const E = 5.4;
    this.sino = new THREE.Group(); this.sino.position.set(0, y - 4.5, Z);
    const s1 = new THREE.Mesh(geoSino(72), ms); s1.scale.setScalar(E); s1.position.y = -1.5 * E; const s2 = new THREE.Mesh(geoAlca(1.6), ms); s2.scale.setScalar(E); s2.position.y = -1.5 * E; s2.castShadow = s1.castShadow = true; this.sino.add(s1, s2);
    const cor = new THREE.Mesh(new THREE.TorusGeometry(.8, .22, 8, 18), ms); cor.position.y = .1; this.sino.add(cor); this.g.add(this.sino); this.bocaSino = y - 4.5 - 1.5 * E; this.zSino = Z; this.eSino = E; this.balanco = [];
    // corda grossa trancada em volta da viga
    const mc = pedra({ esc: .6, musgo: 0, chave: 'corda', frag: 'base = vec3(.30, .22, .13) * (.6 + .6 * b.b); inc = gr(W * 1.2) * .5; float t = fract((W.x + W.y * 1.6) * .9); base *= .45 + .75 * smoothstep(0., .4, t) * smoothstep(1., .7, t);' });
    const cv = new THREE.CatmullRomCurve3([V(-10, y - 2.0, Z + 2.7), V(-6, y - 3.9, Z + 2.9), V(0, y - 4.9, Z + 3), V(6, y - 3.9, Z + 2.9), V(10, y - 2.0, Z + 2.7)]); const cd = new THREE.Mesh(new THREE.TubeGeometry(cv, 60, .42, 10), mc); cd.castShadow = true; this.g.add(cd);
    const mp2 = new THREE.MeshStandardMaterial({ color: '#d8d0bc', roughness: .95, side: THREE.DoubleSide }); const zz = []; for (let i = 0; i < 7; i++) { const u = (i + 1) / 8, p = cv.getPoint(u); for (let k = 0; k < 4; k++) zz.push(matriz(p.x + (k % 2 ? .28 : -.28), p.y - .75 - k * .55, p.z + .1 * k, .1, 0, k % 2 ? .5 : -.5, 1)); } this.g.add(instancias(new THREE.PlaneGeometry(.55, .8), mp2, zz));
  }
  _colunas(r) {                             // ruinas e lanternas de pedra em volta da arena
    const mp = this.matPedra, L = [], perfil = (h) => { const p = [[0, 0], [.95, 0], [.95, .35], [.72, .55], [.60, .9], [.54, h * .5], [.50, h - .7], [.62, h - .45], [.80, h - .2], [.80, h], [0, h]]; return amassar(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), 14), .035, 1.6, h * 10 | 0); };
    const col = [[-13, -11, 5.2], [14, -13, 7.4], [-17, 4, 3.1], [18, 6, 4.4], [-10, 15, 2.2], [11, 17, 6.2], [-22, -20, 8.0], [23, -22, 6.6], [-6.5, -20, 2.6], [7.5, -21, 3.4], [-26, 12, 6.4], [27, -4, 3.5]];
    for (const [x, z, h] of col) { const c = perfil(h); c.rotateZ((r() - .5) * .16); c.rotateX((r() - .5) * .16); c.translate(x, -.9, z); L.push(c); }
    const caida = perfil(6.4); caida.rotateZ(Math.PI / 2 - .12); caida.rotateY(.6); caida.translate(-14.5, .15, -3.5); L.push(caida);
    // lanternas de pedra
    this.lamp = []; const luz = [];
    for (const [x, z, e, ry] of [[-7.8, -7.4, 1, .3], [8.6, -8.2, 1.1, -.2], [-10.5, 7.2, .95, .8], [10.2, 8.8, 1, -.9], [-4.6, -14.5, 1.05, .1], [5.2, -15, 1, 0]]) {
      const P = []; const b = (w, h, d, y) => { const k = caixa(w, h, d, .03, 2); k.translate(0, y, 0); P.push(k); }; b(1.05, .35, 1.05, -.05); b(.42, 1.35, .42, .8); b(.95, .20, .95, 1.55); for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = caixa(.13, .60, .13, .02, 1); k.translate(a * .30, 1.93, c * .30); P.push(k); }
      const t = new THREE.ConeGeometry(.98, .55, 4, 3); t.rotateY(Math.PI / 4); t.translate(0, 2.5, 0); P.push(t.toNonIndexed()); const bo = new THREE.SphereGeometry(.14, 10, 8); bo.translate(0, 2.85, 0); P.push(bo);
      const k = juntarGeo(P); k.computeVertexNormals(); k.scale(e, e, e); k.rotateY(ry); k.translate(x, 0, z); L.push(k); luz.push(matriz(x, 1.90 * e, z, 0, ry, 0, .30 * e, .40 * e, .30 * e)); this.lamp.push([x, 1.95 * e, z]);
    }
    const m = new THREE.Mesh(juntarGeo(L), mp); m.castShadow = m.receiveShadow = true; this.g.add(m);
    this.matVela = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .40, .10).multiplyScalar(2.4) }); this.g.add(instancias(new THREE.BoxGeometry(1, 1, 1), this.matVela, luz, false));
  }
  // cada estaca tem duas partes emendadas; quando quebra, a de cima voa e afunda
  _estacas() {
    const g = new THREE.LatheGeometry([[0, 0], [.33, 0], [.31, .5], [.30, .93], [.285, .98], [.24, 1], [0, 1]].map(p => new THREE.Vector2(...p)), 18), n = ESTACAS.length;
    const mad = madeira({ cor: '#6b4a33', chave: 'estaca', fio: 1.6, frag: 'if (N.y > .7) { float an = length(vU.x) ; base = vec3(.25, .155, .088) * (.45 + .8 * f); } base *= mix(.32, 1., smoothstep(.0, .55, W.y)); asp = mix(.22, asp, smoothstep(.0, .55, W.y));' });
    this.est = instancias(g, mad, ESTACAS.map(() => matriz(0, 0, 0))); this.estT = instancias(g, mad, ESTACAS.map(() => matriz(0, 0, 0))); this.g.add(this.est, this.estT); this.estB = ESTACAS.map(() => []); this.estQ = ESTACAS.map(() => null); this._estTudo = true;
    const cd = new THREE.TorusGeometry(.325, .035, 6, 20).rotateX(Math.PI / 2); this.estC = instancias(juntarGeo([cd, cd.clone().translate(0, .06, 0), cd.clone().translate(0, .12, 0)]), new THREE.MeshStandardMaterial({ color: '#8a2c22', roughness: .8 }), ESTACAS.map(() => matriz(0, 0, 0))); this.g.add(this.estC);
  }
  _moveEstacas(t) {
    let vivo = this._estTudo; const M = m1, T = m2; ESTACAS.forEach((e, i) => {
      const q = this.estQ[i], B = this.estB[i]; if (!B.length && !q && !this._estTudo && !this.estS?.[i]) return; vivo = true; let ax = 0, az = 0;
      for (const b of B) { const d = t - b.t; if (d > 0 && d < 2.6) { const w = b.f * .020 * Math.exp(-3 * d) * Math.sin(13 * d); ax += w * b.dz; az -= w * b.dx; } }
      const c = e.h * .42; M.compose(v1.set(e.x, -1.1, e.z), q1.setFromEuler(e1.set(ax, 0, az)), v2.set(1.08, c + 1.1, 1.08)); this.est.setMatrixAt(i, M);
      if (q && t > q.t) { const d = t - q.t; e1.set(0, 0, 0); q1.setFromAxisAngle(v3.set(q.dz, .15, -q.dx).normalize(), d * q.w); v1.set(e.x + q.dx * d * q.v, c + (e.h - c) * .5 + q.s * d - 4.9 * d * d, e.z + q.dz * d * q.v); T.makeTranslation(0, -.5, 0); const k = v1.y < -2.2 ? .0001 : 1; M.compose(v1, q1, v2.set(k, (e.h - c) * k, k)).multiply(T); }
      else M.compose(v1.set(e.x + az * -c, c, e.z + ax * c), q1, v2.set(1, e.h - c, 1));
      this.estT.setMatrixAt(i, M); T.makeTranslation(0, .80, 0); this.estC.setMatrixAt(i, M.multiply(T).scale(v2.set(1, 1 / (e.h - c), 1)));
    });
    this.estS = ESTACAS.map((e, i) => this.estB[i].length > 0 || !!this.estQ[i]); this._estTudo = false; if (vivo) for (const m of [this.est, this.estT, this.estC]) m.instanceMatrix.needsUpdate = true;
  }
  evento(e, f) {
    if (e.tipo === 'estaca') { this.estB[e.i].push({ t: e.t, f: e.f ?? 1, dx: e.dx ?? .7, dz: e.dz ?? .7 }); }
    else if (e.tipo === 'quebra') { if (!this.estQ[e.i]) this.estQ[e.i] = { t: e.t, dx: e.dx ?? 1, dz: e.dz ?? 0, v: e.v ?? 1.8, s: e.s ?? 2.2, w: e.w ?? 2.6 }; }
    else if (e.tipo === 'balanco') this.balanco.push({ t: e.t, f: e.f });
  }
  // petala que desce balancando: ato.petala = { t, x, z, h, dur }, t = instante em que pousa na agua
  _petala(t, f) {
    const P = f.ato.petala; if (!P) { if (this.pet) this.pet.visible = false; return; }
    if (!this.pet) { const g = new THREE.PlaneGeometry(1, 1, 8, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + .5, u = p.getX(i) * 2, w = Math.sin(Math.PI * Math.pow(v, .72)) * .36 * (1 - .10 * Math.max(0, v - .85)); p.setXYZ(i, u * w, .16 * u * u * Math.sin(v * 3.1) + .20 * (v - .5) * (v - .5), v - .5); } g.computeVertexNormals();
      this.pet = new THREE.Mesh(g, matRuido({ cor: '#d8455f', asp: .5, side: THREE.DoubleSide, chave: 'petala', frag: 'base = mix(base * vec3(1., 1.5, 1.4), base * .85, smoothstep(.15, .95, vU.y)); base *= .82 + .3 * texture(uR3, vec3(vU * vec2(4., .8), .3)).b; brilho = base * .22;' })); this.pet.castShadow = true; this.g.add(this.pet); }
    const k = (t - P.t) / P.dur + 1, m = this.pet; m.visible = k > 0 && k < 3; if (!m.visible) return; const q = Math.min(1, k), a = q * 11.5, amp = .30 * (1 - q * .75), cai = k < 1; m.scale.setScalar(P.r ?? .15);
    m.position.set(P.x + Math.sin(a) * amp - Math.sin(11.5) * .075, .012 + P.h * (1 - q) + Math.abs(Math.cos(a)) * .05 * (1 - q), P.z + Math.cos(a * .5) * .08); m.rotation.set(cai ? Math.sin(a * .7) * .5 * (1 - q) : .04 * Math.sin(t * 5) * Math.exp(-(k - 1) * 6), .6 + q * 2.2, cai ? Math.cos(a) * .85 * (1 - q * .85) : 0);
  }
  // gota de tinta que cai no meio do lago: ato.gotas = [{ t, x, z, h, r }], t = instante em que toca a agua
  _gotas(t, f) {
    if (!this.gota) { this.gota = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ color: '#07050c', roughness: .04, metalness: .0, envMapIntensity: 1.6 })); this.g.add(this.gota); }
    this.gota.visible = false; for (const g of f.ato.gotas || []) { const d = g.t - t, h = g.h ?? 3.1, dur = Math.sqrt(h / 4.9); if (d < -.02 || d > dur) continue; const y = h - 4.9 * (dur - d) * (dur - d), v = 9.8 * (dur - d), r = g.r ?? .045, e = 1 + v * .035 + .05 * Math.sin((dur - d) * 34); this.gota.visible = y > -.05; this.gota.position.set(g.x, y, g.z); this.gota.scale.set(r / Math.sqrt(e), r * e, r / Math.sqrt(e)); }
  }
  _flores(r) {
    // folhas de vitoria-regia
    const P = [], folha = new THREE.CircleGeometry(1, 18, .22, 5.85); folha.rotateX(-Math.PI / 2); const p = folha.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, d > .9 ? .055 : .012); } folha.computeVertexNormals();
    const gr = [[-9, -5], [9, -4], [-8, 9], [8.5, 10.5], [-14, -9], [15, -10], [2, 15], [-3, -12.5], [-18, 9], [19, 1], [4, -17], [-12, 18]];
    const flor = [], miolo = []; for (const [cx, cz] of gr) for (let i = 0; i < 15; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 3.4, e = .25 + r() * .55, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * .8; if (Math.hypot(x, z) < 5.4) continue; P.push(matriz(x, .012 + r() * .01, z, 0, r() * 6.28, 0, e, 1, e)); if (r() < .24) { const h = .10 + r() * .15, s = .20 + r() * .14, y0 = r() * 6.28; miolo.push(matriz(x, h + .05, z, 0, 0, 0, s * .28)); for (let c = 0; c < 3; c++) for (let k = 0; k < 7; k++) flor.push(matriz(x, h, z, 0, y0 + (k + c * .5) / 7 * 6.28, .34 + c * .42, s * (1.08 - c * .16))); } }
    this.geoFolha = folha; this.matFolha = new THREE.MeshStandardMaterial({ color: '#1c4a38', roughness: .5, side: THREE.DoubleSide }); this.g.add(instancias(folha, this.matFolha, P));
    const pet = new THREE.PlaneGeometry(1, .56, 5, 4); { const q = pet.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) + .5, v = q.getY(i) / .28, w = Math.sin(Math.min(1, u * 1.02) * Math.PI) ** .7 * (1 - u * .25); q.setXYZ(i, u, Math.abs(v) * .10 * w + u * u * .06, v * .28 * w); } pet.computeVertexNormals(); }
    this.matPetala = new THREE.MeshStandardMaterial({ color: '#f2b8cc', roughness: .55, emissive: '#5a1830', emissiveIntensity: .35, side: THREE.DoubleSide }); this.g.add(instancias(pet, this.matPetala, flor)); this.g.add(instancias(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: '#f0b040', emissive: '#a05a10', emissiveIntensity: .8 }), miolo));
    // lanternas de papel boiando
    const n0 = this.f.q.leve ? 26 : 44, n = this.f.q.leve ? 60 : 150, nx = this.f.q.leve ? 70 : 170, gl = juntarGeo([new THREE.CylinderGeometry(.17, .14, .30, 6, 1, true), new THREE.CylinderGeometry(.24, .24, .03, 6).translate(0, -.155, 0)]), pos = new Float32Array((n + nx) * 4); this.nLant = [n, n + nx];
    for (let i = 0; i < n; i++) { let x, z; do { const a = r() * 6.28, d = i < n0 ? 7.5 + r() * 34 : 36 + r() * 60; x = Math.cos(a) * d; z = Math.sin(a) * d - 5; } while (Math.hypot(x, z) < 7.2); pos.set([x, z, .8 + r() * .7, r() * 6.28], i * 4); }
    { const r2 = semente(91); for (let i = n; i < n + nx; i++) { let x, z; do { const a = r2() * 6.28, d = 8 + r2() * 38; x = Math.cos(a) * d; z = Math.sin(a) * d - 14; } while (Math.hypot(x, z) < 7.6 || (Math.abs(x) < 4 && z > -34)); pos.set([x, z, .8 + r2() * .7, r2() * 6.28], i * 4); } }   // as que so aparecem no epilogo
    const ig = new THREE.InstancedBufferGeometry(); ig.index = gl.index; for (const k of ['position', 'normal', 'uv']) ig.setAttribute(k, gl.attributes[k]); ig.setAttribute('aL', new THREE.InstancedBufferAttribute(pos, 4)); ig.instanceCount = n; this.gLant = ig;
    this.uLant = { value: 1 }; this.uSobe = { value: 0 };
    const ml = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...G, uLant: this.uLant, uSobe: this.uSobe }, vertexShader: `attribute vec4 aL; varying vec3 vP; varying float vI; uniform float uTempo, uSobe; void main(){ vP = position; vI = aL.w; float s = max(uSobe * (1.2 + aL.z) - fract(aL.w * 7.31) * 1.6, 0.); vec3 p = position * aL.z * (1. + min(s, 1.) * 1.1); float a = uTempo * .12 + aL.w; p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz; p += vec3(aL.x + sin(uTempo * .09 + aL.w) * 1.2, .15 * aL.z + sin(uTempo * 1.1 + aL.w * 3.) * .018 + s * s * 5., aL.y + cos(uTempo * .07 + aL.w * 2.) * 1.2); p.x += s * sin(aL.w * 5.) * 3.; p.y -= smoothstep(3.4, 2.4, distance(cameraPosition.xz, p.xz)) * 1.4 * step(cameraPosition.y, 6.) * step(s, .02); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying vec3 vP; varying float vI; uniform float uTempo, uLant, uSobe; void main(){ float y = vP.y / .15; float q = .82 + .18 * sin(uTempo * 7. + vI * 9.) * sin(uTempo * 3.1 + vI); vec3 c = mix(vec3(.95, .22, .035), vec3(1., .56, .18), exp(-pow(y + .35, 2.) * 2.6)) * 1.7 * q; float a = atan(vP.x, vP.z) / 6.2832 * 6.; c *= (.55 + .45 * smoothstep(.0, .06, abs(fract(a + .5) - .5))) * (1. + min(uSobe, 1.) * .9); if (vP.y < -.135) c = mix(vec3(.03, .015, .01), vec3(2.4, 1.15, .36) * q, min(uSobe * 6., 1.)); gl_FragColor = vec4(c * uLant, 1.); }` });
    const lm = new THREE.Mesh(ig, ml); lm.frustumCulled = false; this.g.add(lm);
  }
  _agua(q) {
    this.esp = new Agua({ u: { uAurora: this.u.uAurora }, decl: 'uniform float uAurora;', fundo: 'mix(vec3(.006, .020, .034), vec3(.075, .060, .070), uAurora) + mix(vec3(.010, .030, .044), vec3(.12, .06, .05), uAurora) * pow(nv, 2.)', crista: 'mix(vec3(.30, .42, .62), vec3(1., .6, .35), uAurora)' });
    this.uA = this.esp.u; this.g.add(this.esp.malha);
  }
  onda(x, z, t, f) { this.esp.onda(x, z, t, f); }
  limpar() { this.esp.limpar(); this.balanco.length = 0; this.estB.forEach(b => { b.length = 0; }); this.estQ.fill(null); this._estTudo = true; }
  aurora(v) {                               // 0 noite, 1 sol nascendo
    this.u.uAurora.value = v; const a = this._noite, b = this._dia, L = this.luz, m = (x, y) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), v).getHexString();
    for (const k of ['solCor', 'ceu', 'chao', 'fog', 'chaveCor']) L[k] = m(a[k], b[k]); for (const k of ['solI', 'hemiI', 'envI', 'fogD', 'chaveI']) L[k] = a[k] + (b[k] - a[k]) * v; for (const k of ['sol', 'rimCor', 'rimDir']) L[k] = a[k].map((x, i) => x + (b[k][i] - x) * v);
    L.env = v < .5 ? this.envNoite : this.envDia; this.matVela.color.setRGB(1, .40, .10).multiplyScalar(2.4 - 1.2 * v); this.uLant.value = 1 - .35 * v; this.nev.material.uniforms.uCor.value.set(m('#6d86b4', '#e8b090'));
  }
  atualizar(t, T, dt, f) {
    const tr = f.ato.tr, au = tr.aurora ? tr.aurora.val(t) : 0; if (Math.abs(au - (this._au ?? -1)) > .002) { this._au = au; this.aurora(au); } this.u.uCimatica.value = tr.cimCeu ? tr.cimCeu.val(t) : 0; this.u.uSol.value.set(-.10, tr.solY ? tr.solY.val(t) : .06, -1).normalize(); this.uSobe.value = tr.sobeLant ? tr.sobeLant.val(t) : 0; this.gLant.instanceCount = this.nLant[tr.sobeLant ? 1 : 0]; this.esp.trilhas(t, f);
    let a = 0; for (const b of this.balanco) { const d = t - b.t; if (d > 0) a += b.f * Math.exp(-d * .28) * Math.sin(d * 1.9); } this.sino.rotation.x = a;
    const u = this.uA; u.uFogC.value.set(this.luz.fog); u.uFogD.value = this.luz.fogD; this._chifre(t, f); this._moveEstacas(t); this._gotas(t, f); this._petala(t, f);
  }
  // o pedaco do chifre: voa girando ate o sino e depois cai na agua. ato.chifre = { t0, t1, t2, corte, pos(t, vetor) }
  _chifre(t, f) {
    const c = f.ato.chifre; if (this.folhaC) this.folhaC.visible = !!(c && c.folha && t >= c.t0 && t < c.t2); if (!c) { if (this.pedaco) this.pedaco.visible = false; return; }
    if (!this.pedaco) { const g = pedacoChifre(f.fig.b.modelo, c.corte); this.pedaco = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c08a3a', metalness: .85, roughness: .34, emissive: '#5a3008', emissiveIntensity: .5 })); this.pedaco.castShadow = true; this.g.add(this.pedaco); }
    const v = t >= c.t0 && t < c.t2; this.pedaco.visible = v; if (!v) return; c.pos(t, this.pedaco.position); const u = t - c.t0; if (c.rot) this.pedaco.rotation.set(c.rot[0] + Math.sin(t * .9) * .02, c.rot[1], c.rot[2] + Math.sin(t * .7) * .02); else this.pedaco.rotation.set(u * 7.5, u * 4.1, u * 1.3);
    if (c.folha) { if (!this.folhaC) { this.folhaC = new THREE.Mesh(this.geoFolha, matRuido({ cor: '#2c7a48', asp: .82, side: THREE.DoubleSide, chave: 'folhaC', frag: 'vec2 q = vU - .5; float an = atan(q.y, q.x), rr = length(q) * 2.; float ve = smoothstep(.10, .0, abs(fract(an * 2.86) - .5) * rr) * smoothstep(.05, .2, rr); base *= .62 + .7 * texture(uR3, vec3(vU * 3., .4)).r; base = mix(base, base * vec3(1.7, 1.55, 1.1), ve * .7); base = mix(base, vec3(.30, .10, .10), smoothstep(.90, 1., rr) * .7); brilho = base * vec3(.55, .60, .25) * .55; inc = gr(W * 9.) * .12;' })); this.folhaC.receiveShadow = true; this.g.add(this.folhaC); } this.folhaC.position.set(c.folha[0], .014 + Math.sin(t * .8) * .004, c.folha[1]); this.folhaC.scale.set(c.folha[2], 1, c.folha[2]); this.folhaC.rotation.y = c.folha[3] || 0; }
  }
  antes(r, cam, f) { this.esp.refletir(r, cam, f); }
}
