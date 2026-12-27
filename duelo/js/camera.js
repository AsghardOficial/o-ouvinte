// Cameras do filme. Um plano pode ser: em volta de um alvo (alvo, az, el, d), preso a um lutador (de, off, olha) ou livre
// no mundo (pos, olha). Valores com colchetes [a,b,...] mudam do comeco ao fim do plano.
import * as THREE from './lib/three.js';
import { CURVAS, prende, mistura } from './rig.js';
import { semente } from './ruido.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), g = Math.PI / 180;
const a1 = V(), a2 = V(), a3 = V(), P = V(), C = V(), O = V(), F = V(), DIR = V(), LADO = V(), CIMA = V(0, 1, 0);
const rnd = semente(77), tab = Array.from({ length: 512 }, () => rnd() * 2 - 1);
const ruido = (x) => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return mistura(tab[i & 511], tab[(i + 1) & 511], s); };

// valor animado ao longo do plano: numero, [a,b], [a,b,c...] ou vetores
const num = (v, s, d) => v === undefined ? d : typeof v === 'number' ? v : curva(v, s);
function curva(v, s) { const n = v.length - 1, x = prende(s * n, 0, n), i = Math.min(n - 1, Math.floor(x)), f = x - i; if (n === 1) return mistura(v[0], v[1], f);
  const p0 = v[Math.max(0, i - 1)], p1 = v[i], p2 = v[i + 1], p3 = v[Math.min(n, i + 2)]; return .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); }
const vet = (v, s, out) => Array.isArray(v[0]) ? out.set(curva(v.map(p => p[0]), s), curva(v.map(p => p[1]), s), curva(v.map(p => p[2]), s)) : out.set(v[0], v[1], v[2]);

export class Camera {
  constructor() { this.c = new THREE.PerspectiveCamera(36, 16 / 9, .06, 420); this.i = -1; this.foco = 5; }
  suave(f, t, out) {                 // media do caminho: segue sem tremer
    out.set(0, 0, 0); for (let k = -3; k <= 3; k++) { f.raizEm(t + k * .07, a3); out.addScaledVector(a3, 1 / 7); } return out;
  }
  alvo(q, h, t, ato, F_, out) {
    if (Array.isArray(q)) return out.set(...q);
    if (typeof q === 'function') return q(out, t, F_);
    if (q === 'meio') { this.suave(ato.fig.n, t, a1); this.suave(ato.fig.b, t, a2); return out.addVectors(a1, a2).multiplyScalar(.5).setY(out.y + (h ?? 1.12)); }
    const [k, os] = q.split('.');
    this.suave(ato.fig[k], t, out);
    if (os && F_[k]) { const L = F_[k]; const c = os === 'cabeca' ? L.cabecaPos : L.osso(os, a1); if (c) { const y = out.y; out.copy(c); out.y = mistura(c.y, y + (os === 'cabeca' ? L.altOlho : c.y - y), os === 'cabeca' ? .15 : 0); } out.y += h ?? 0; return out; }
    out.y += h ?? 1.2; return out;
  }
  aplicar(ato, t, T, F_, trauma) {
    const cs = ato.cams; let i = cs.length - 1; while (i > 0 && cs[i].t > t + 1e-6) i--;
    const o = cs[i], cam = this.c; this.cortou = this.i !== i || this.ato !== ato; this.i = i; this.ato = ato; this.plano = o;
    if (!o) { cam.position.set(0, 1.6, 7); cam.lookAt(0, 1.1, 0); return; }
    const u = prende((T - o.T0) / Math.max(.001, o.T1 - o.T0), 0, 1), s = o.e ? CURVAS[o.e](u) : u, dec = T - o.T0;
    let fov = num(o.fov, s, 36), rol = num(o.rol, s, 0), foco;
    if (o.pos) {
      if (typeof o.pos === 'function') o.pos(C, t); else vet(o.pos, s, C); if (Array.isArray(o.olha)) vet(o.olha, s, O); else this.alvo(o.olha || 'meio', num(o.h, s), t, ato, F_, O);
    } else if (o.de) {
      const f = ato.fig[o.de]; this.suave(f, t, a2); const y = o.yaw !== undefined ? o.yaw * g : (o.trava ? f.yawEm(o.t) : f.yawEm(t)); vet(o.off, s, a1); const c = Math.cos(y), n = Math.sin(y);
      C.set(a2.x + a1.x * c + a1.z * n, a2.y + a1.y, a2.z - a1.x * n + a1.z * c); if (Array.isArray(o.olha)) vet(o.olha, s, O); else this.alvo(o.olha || 'meio', num(o.h, s), t, ato, F_, O);
    } else {
      this.alvo(o.alvo || 'meio', num(o.h, s), t, ato, F_, O);
      const tt = o.trava === false ? t : o.t; let ang = 0, sep = 0;
      if (!o.mundo) { this.suave(ato.fig.n, tt, a1); this.suave(ato.fig.b, tt, a2); a2.sub(a1); ang = Math.atan2(a2.z, a2.x); }
      this.suave(ato.fig.n, t, a1); this.suave(ato.fig.b, t, a2); sep = a1.distanceTo(a2);
      const az = num(o.az, s, 0) * g, el = num(o.el, s, 6) * g, d = num(o.d, s, 4) + sep * num(o.k, s, (o.alvo || 'meio') === 'meio' ? .42 : 0);
      // az 0 = de lado, Breu a esquerda e Bronze a direita; positivo gira para as costas do Bronze
      const b = ang + Math.PI / 2 - az; C.set(O.x + Math.cos(b) * Math.cos(el) * d, O.y + Math.sin(el) * d, O.z + Math.sin(b) * Math.cos(el) * d);
    }
    if (o.min !== undefined) C.y = Math.max(C.y, o.min);
    if (ato.raioCam) { const h = Math.hypot(C.x, C.z), R = ato.raioCam; if (h > R) { C.x *= R / h; C.z *= R / h; } }
    const piso = ato.pisoCam ?? .12; if (C.y < piso) C.y = piso;
    DIR.subVectors(O, C); foco = DIR.length(); DIR.multiplyScalar(1 / foco); LADO.crossVectors(DIR, CIMA).normalize(); F.crossVectors(LADO, DIR);
    const des = num(o.lado, s, 0) * foco * Math.tan(fov * g / 2) * 1.6, sob = num(o.sobe, s, 0) * foco * Math.tan(fov * g / 2);
    O.addScaledVector(LADO, -des).addScaledVector(F, -sob);
    // mao segurando a camera + tremor dos golpes
    const mao = o.mao ?? .5, k = foco * Math.tan(fov * g / 2);
    O.addScaledVector(LADO, k * (ruido(T * .55 + 11) * .020 + ruido(T * 1.7 + 3) * .006) * mao).addScaledVector(F, k * (ruido(T * .47 + 40) * .018 + ruido(T * 1.9 + 90) * .006) * mao);
    const tr = Math.min(1, trauma); if (tr > .001) { const q = tr * .16 * k; O.addScaledVector(LADO, ruido(T * 27) * q).addScaledVector(F, ruido(T * 31 + 50) * q); C.addScaledVector(F, ruido(T * 23 + 20) * tr * .035 * Math.min(6, foco)); rol += ruido(T * 21 + 70) * tr * 2.4; }
    cam.position.copy(C); cam.up.set(0, 1, 0); cam.lookAt(O); if (rol) cam.rotateZ(rol * g);
    if (cam.fov !== fov) { cam.fov = fov; } cam.near = o.near ?? .07; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (o.foco) { this.alvo(o.foco, undefined, t, ato, F_, a1); foco = a1.sub(C).dot(DIR); }
    this.foco = Math.max(.2, foco); this.abertura = num(o.ab, s, prende(.34 - foco * .035, .05, .30)); this.suave(ato.fig.n, t, a1); this.suave(ato.fig.b, t, a2); a2.sub(a1); this.zona = o.zona ?? ((o.alvo || o.olha || 'meio') === 'meio' ? Math.min(3, Math.abs(a2.dot(DIR)) * .5 + .65) : .28); this.u = u; this.dec = dec;
  }
}
