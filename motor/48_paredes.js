// paredes.js — onde esta o "chao" da criatura agora: no assoalho, na parede, na quina ou no teto.
// O corpo e sempre animado num chao virtual (motor/36_movimento.js). Aqui sai a conta que leva esse chao para o mundo (M.sup.H): andando numa parede lisa ela nao muda;
// dobrando a quina ela gira aos poucos (os pes que ja estao plantados ficam grudados no lugar); num pulo, o corpo voa de uma superficie para a outra.
// Roda igual em todo aparelho: so precisa de M.pos, M.ry, M.modo e M.modoId (que ja vao pela rede). M.pos continua sendo o lugar dela no CHAO (audicao, caminhos e quem ela pega nao mudam).
window.J = window.J || {};
J.paredes = (() => {
  const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), QT = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4(), lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sv = (x, a, b) => { const k = lim((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, volta = a => Math.atan2(Math.sin(a), Math.cos(a));
  const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]], RAIO = 0.36, BASE = 0.66, A2 = 0.98, VSOBE = 1.6, EY = V(0, 1, 0); // para que lado fica a parede; raio da dobra; de onde ela comeca a subir; onde ela termina; m/s
  const altoDe = (M, casa) => casa.alturaLivre ? lim(casa.alturaLivre(M.pos.x, M.pos.z, M.pos.y), 2.2, 4.8) : 0; // (no quintal nao tem teto)
  const total = (alto, a) => Math.max(0, a - RAIO) + PI * RAIO + Math.max(0.1, alto - 2 * RAIO) + (A2 - RAIO), tempo = (alto, a) => total(alto, a === undefined ? BASE : a) / VSOBE;
  const quadroVazio = () => ({ p: V(), up: V(0, 1, 0), fw: V(0, 0, 1), q: QT(), n: 0, pl: [0, 1, 2].map(() => ({ n: V(), d: 0 })) });
  const X = V(), mb = M4(), qi = QT(), dq = QT(), dl = V(), Hv = M4(), tv = V(), qv = QT();
  const gira = o => { X.crossVectors(o.up, o.fw).normalize(); o.q.setFromRotationMatrix(mb.makeBasis(X, o.up, o.fw)); return o; };
  const plano = (o, nx, ny, nz, px, py, pz) => { const q = o.pl[o.n++]; q.n.set(nx, ny, nz); q.d = nx * px + ny * py + nz * pz; };

  // o caminho de quem sobe a parede: anda ate ela, dobra a quina de baixo, sobe, dobra a de cima e segue pelo teto (descer e a mesma coisa, de cabeca para baixo)
  function perfil(s, a, alto, o) { // -> o.u distancia da parede, o.y altura, o.a angulo (0 chao, 90 parede, 180 teto)
    const arco = PI * RAIO / 2, r1 = Math.max(0, a - RAIO), r2 = Math.max(0.1, alto - 2 * RAIO); if (s < r1) { o.u = a - s; o.y = 0; o.a = 0; return o; } s -= r1; if (s < arco) { o.a = s / RAIO; o.u = RAIO - RAIO * Math.sin(o.a); o.y = RAIO - RAIO * Math.cos(o.a); return o; } s -= arco; if (s < r2) { o.a = PI / 2; o.u = 0; o.y = RAIO + s; return o; } s -= r2; if (s < arco) { o.a = PI / 2 + s / RAIO; o.u = RAIO - RAIO * Math.sin(o.a); o.y = alto - RAIO - RAIO * Math.cos(o.a); return o; } s -= arco; o.u = RAIO + s; o.y = alto; o.a = PI; return o;
  }
  const pf = { u: 0, y: 0, a: 0 };
  // para onde o corpo tem que ir, pelo que a cabeca dela decidiu
  function destino(M, casa, st, dt, o) {
    const m = M.modo, Y = M.pos.y, sn = Math.sin(M.ry), cs = Math.cos(M.ry); o.n = 0;
    if (m === 'teto' || (m === 'espia' && M.espiaTeto)) { const h = altoDe(M, casa) || 3; o.p.set(M.pos.x, Y + h, M.pos.z); o.up.set(0, -1, 0); o.fw.set(sn, 0, cs); plano(o, 0, -1, 0, 0, Y + h, 0); return 'teto'; }
    if (m === 'parede' || m === 'quina') {
      const [dx, dz] = DIR[M.modoId & 3], alto = altoDe(M, casa), q = m === 'quina'; let D = casa.sonda ? casa.sonda(M.pos.x, Y + (q ? 2.6 : 2.05), M.pos.z, dx, dz, 3.4) : 1; if (D > 3.3) D = st.D || 1; if (st.tipo !== m || st.id !== M.modoId) { st.D = D; st.an = (M.modoId >> 2) * 0.9; st.sg = 0; st.id = M.modoId; } else st.D += lim(D - st.D, -2.5 * dt, 2.5 * dt);
      let tx = -dz, tz = dx; const k = tx * sn + tz * cs; if (Math.abs(k) > 0.25 || !st.sg) st.sg = k >= 0 ? 1 : -1; tx *= st.sg; tz *= st.sg; const wx = M.pos.x + dx * st.D, wz = M.pos.z + dz * st.D; plano(o, -dx, 0, -dz, wx, 0, wz); if (alto) plano(o, 0, -1, 0, 0, Y + alto, 0);
      if (q) { o.p.set(wx, Y + alto, wz); o.up.set(-dx, -1, -dz).normalize(); o.fw.set(tx, 0, tz); return m; }
      const hm = Math.min(2.25, (alto || 9) - 0.68), A = Math.min(0.24, ((alto || 9) - 0.55 - hm)), dist = st.mx === undefined ? 0 : Math.hypot(M.pos.x - st.mx, M.pos.z - st.mz); st.an += Math.min(0.5, dist) * 1.2; const be = Math.atan(1.2 * A * Math.cos(st.an)) * 0.9; // sobe e desce um pouco enquanto anda
      o.p.set(wx, Y + hm + A * Math.sin(st.an), wz); o.up.set(-dx, 0, -dz); o.fw.set(tx * Math.cos(be), Math.sin(be), tz * Math.cos(be)); return m;
    }
    if (m === 'sobe' || m === 'desce') {
      const [dx, dz] = DIR[M.modoId & 3]; if (st.tipo !== m || st.id !== M.modoId) { st.id = M.modoId; st.D = casa.sonda ? Math.min(2.2, casa.sonda(M.pos.x, Y + 2.05, M.pos.z, dx, dz, 2.2)) : BASE; st.wx = M.pos.x + dx * st.D; st.wz = M.pos.z + dz * st.D; st.alto = altoDe(M, casa) || 3; st.ts = 0; }
      st.ts += dt; const T = total(st.alto, st.D), k = lim(st.ts / (T / VSOBE), 0, 1), p = perfil(T * (k - 0.55 * Math.sin(2 * PI * k) / (2 * PI)), st.D, st.alto, pf), des = m === 'desce', sg = des ? -1 : 1, y = des ? st.alto - p.y : p.y, ca = Math.cos(p.a), sa = Math.sin(p.a); st.kp = k;
      o.p.set(st.wx - dx * p.u, Y + y, st.wz - dz * p.u); o.fw.set(dx * ca, sa * sg, dz * ca); o.up.set(-dx * sa, ca * sg, -dz * sa); plano(o, 0, 1, 0, 0, Y, 0); plano(o, -dx, 0, -dz, st.wx, 0, st.wz); plano(o, 0, -1, 0, 0, Y + st.alto, 0); return m;
    }
    o.p.copy(M.pos); o.up.set(0, 1, 0); o.fw.set(sn, 0, cs); plano(o, 0, 1, 0, 0, Y, 0); return 'chao';
  }
  const SUAVE = { 'chao>sobe': 1, 'sobe>teto': 1, 'sobe>quina': 1, 'teto>desce': 1, 'desce>chao': 1, 'sobe>parede': 1, 'parede>quina': 1, 'quina>parede': 1, 'quina>teto': 1, 'teto>quina': 1, 'quina>desce': 1, 'parede>desce': 1 };

  function cria(M) {
    const vp = { x: M.pos.x, y: M.pos.y, z: M.pos.z, ry: M.ry }, pv = [0, 1, 2].map(() => ({ n: V(), d: 0 })); let npv = 0;
    const s = { ativo: false, H: M4(), Hi: M4(), q: QT(), delta: M4(), dYaw: 0, ar: 0, vp, mudou: false, salta: false, gd: [0, -1, 0], gl: [0, -1, 0], tipo: 'chao', centro: V(), up: V(0, 1, 0),
      alt(x, z) { let m = -9; for (let i = 0; i < npv; i++) { const a = pv[i]; if (a.n.y > 0.2) m = Math.max(m, (a.d - a.n.x * x - a.n.z * z) / a.n.y); } return m === -9 ? vp.y : lim(m, vp.y - 1.2, vp.y + 1.3); },
      nrm(x, z, o) { let m = -9, k = -1; for (let i = 0; i < npv; i++) { const a = pv[i]; if (a.n.y > 0.2) { const h = (a.d - a.n.x * x - a.n.z * z) / a.n.y; if (h > m) { m = h; k = i; } } } return k < 0 ? o.set(0, 1, 0) : o.copy(pv[k].n); },
      aplica(g) { g.position.applyMatrix4(s.H); g.quaternion.premultiply(s.q); },
      // a gravidade vista por ela (gd: em relacao ao rumo; gl: em relacao ao corpo)
      grav(ry) { tv.set(0, -1, 0).applyQuaternion(qi.copy(s.q).invert()); const f = (a, o) => { const c = Math.cos(a), n = Math.sin(a); o[0] = tv.x * c - tv.z * n; o[1] = tv.y; o[2] = tv.x * n + tv.z * c; }; f(vp.ry, s.gd); f(ry, s.gl); },
      planos(o) { npv = o.n; qi.copy(s.q).invert(); tv.setFromMatrixPosition(s.H); for (let i = 0; i < npv; i++) { pv[i].n.copy(o.pl[i].n).applyQuaternion(qi); pv[i].d = o.pl[i].d - o.pl[i].n.dot(tv); } } };
    s.st = { tipo: 'chao', p: M.pos.clone(), q: QT().setFromAxisAngle(EY, M.ry), pA: V(), qA: QT(), p0: V(), q0: QT(), up0: V(0, 1, 0), up: V(0, 1, 0), tr: null, alvo: quadroVazio(), mx: undefined, mz: 0, id: -1, D: 1, an: 0, sg: 0 }; return s;
  }
  const matH = s => { s.H.makeRotationFromQuaternion(s.q); };
  // o corpo rolou de pA/qA para p/q: o que foi deslize vira passo no chao virtual; o que sobrou (a dobra) entra em H
  function rola(s) {
    const st = s.st, vp = s.vp; qi.copy(st.qA).invert(); dl.copy(st.p).sub(st.pA).applyQuaternion(qi); dq.copy(qi).multiply(st.q); const c = Math.cos(vp.ry), n = Math.sin(vp.ry); vp.x += c * dl.x + n * dl.z; vp.z += -n * dl.x + c * dl.z; const dw = Math.abs(dq.w) + Math.abs(dq.y) > 1e-6 ? volta(2 * Math.atan2(dq.y, dq.w)) : 0; vp.ry = volta(vp.ry + dw);
    Hv.copy(s.H); s.q.copy(st.q).multiply(qv.setFromAxisAngle(EY, -vp.ry)).normalize(); matH(s); tv.set(vp.x, vp.y, vp.z).applyQuaternion(s.q); s.H.setPosition(st.p.x - tv.x, st.p.y - tv.y, st.p.z - tv.z); s.Hi.copy(s.H).invert(); muda(s, Hv, s.Hi);
  }
  function muda(s, antes, inv) { s.delta.multiplyMatrices(inv, antes); const a = s.vp.ry; tv.set(Math.sin(a), 0, Math.cos(a)).transformDirection(s.delta); s.dYaw = volta(Math.atan2(tv.x, tv.z) - a); s.mudou = true; }
  const I = M4();
  function noChao(M, s) { // de volta ao assoalho: o chao virtual volta a ser o de verdade
    const st = s.st; if (s.ativo) { Hv.copy(s.H); s.ativo = false; s.H.identity(); s.Hi.identity(); s.q.set(0, 0, 0, 1); s.vp.ry = M.ry; muda(s, Hv, I); s.salta = true; } s.ar = 0; st.tr = null; st.tipo = s.tipo = 'chao'; st.id = -1; st.p.copy(M.pos); st.q.setFromAxisAngle(EY, M.ry); st.up.set(0, 1, 0); st.mx = M.pos.x; st.mz = M.pos.z; M.tetoK = 0; s.centro.set(M.pos.x, M.pos.y + 1.5, M.pos.z); s.up.set(0, 1, 0);
  }
  const solta = M => { if (M.sup) { M.sup.mudou = M.sup.salta = false; noChao(M, M.sup); } }; // teleporte, cena: sem pulo nenhum

  // a cada quadro, antes da pose
  function quadro(M, casa, dt) {
    const s = M.sup || (M.sup = cria(M)), st = s.st, o = st.alvo; s.mudou = s.salta = false; s.dYaw = 0; if (dt <= 0) return;
    if (J.poseCriatura || M.emPose || M.fixo || !M.ativo || M.morto) { noChao(M, s); return; }
    const caido = M.queda > 0.01 || M.estado === 'atordoado' || M.estado === 'levantando' || M.estado === 'comendo', md = M.modo; if (caido) M.modo = ''; const novo = destino(M, casa, st, dt, o); M.modo = md; gira(o); const antes = st.tipo;
    if (novo !== antes) { const d = st.p.distanceTo(o.p), c = SUAVE[antes + '>' + novo] && d < 0.9; st.tr = { k: 0, dur: c ? 0.30 : lim(0.25 + 0.085 * d, 0.30, 0.60), salto: !c, d, cai: novo === 'chao' && (antes === 'teto' || antes === 'quina'), de: antes }; st.p0.copy(st.p); st.q0.copy(st.q); st.up0.copy(st.up); st.tipo = novo; if (!c && M.onSalto) M.onSalto(antes, novo); }
    if (novo === 'chao' && !st.tr) { noChao(M, s); return; }
    if (!s.ativo) { s.ativo = true; s.vp.x = st.p.x; s.vp.y = st.p.y; s.vp.z = st.p.z; s.vp.ry = Math.atan2(2 * (st.q.x * st.q.z + st.q.w * st.q.y), 1 - 2 * (st.q.x * st.q.x + st.q.y * st.q.y)); s.H.identity(); s.Hi.identity(); s.q.set(0, 0, 0, 1); }
    st.pA.copy(st.p); st.qA.copy(st.q); const tr = st.tr; s.ar = 0;
    if (tr) { // no meio do caminho entre uma superficie e a outra
      if (st.mx !== undefined) { st.p0.x += M.pos.x - st.mx; st.p0.z += M.pos.z - st.mz; } tr.k = Math.min(1, tr.k + dt / tr.dur); const k = tr.k, e = tr.cai ? k * k * 0.75 + k * 0.25 : tr.salto ? mix(k, sv(k, 0, 1), 0.5) : sv(k, 0, 1); st.p.lerpVectors(st.p0, o.p, e); st.q.copy(st.q0).slerp(o.q, tr.salto ? sv(k, 0.04, 0.86) : e); st.up.copy(st.up0).lerp(o.up, e);
      if (tr.salto) { if (!tr.cai) { tv.copy(st.up0).add(o.up); if (tv.lengthSq() > 0.05) st.p.addScaledVector(tv.normalize(), Math.sin(PI * k) * Math.min(0.42, tr.d * 0.16)); } s.ar = sv(k, 0, 0.16) * (1 - sv(k, 0.80, 1)); }
      M.tetoK = novo === 'chao' ? 1 - k : tr.salto && tr.de === 'chao' ? k : 1; if (k >= 1) { st.tr = null; if (tr.salto && M.onPousa) M.onPousa(tr.de, novo, tr.cai); if (tr.cai && M.onCair) M.onCair(); if (novo === 'chao') { st.p.copy(o.p); st.q.copy(o.q); } }
    } else { st.p.copy(o.p); st.q.copy(o.q); st.up.copy(o.up); M.tetoK = 1; }
    st.mx = M.pos.x; st.mz = M.pos.z; rola(s); s.planos(o); s.tipo = novo; s.up.copy(st.up).normalize(); s.centro.copy(st.p).addScaledVector(s.up, 0.7);
  }

  // ---------- para a cabeca dela (so em quem manda na partida) ----------
  // a parede e lisa do chao ao teto aqui? devolve a distancia, ou 0
  function lisa(casa, x, y, z, d, max, alturas) { const [dx, dz] = DIR[d]; let D = -1; for (const h of alturas) for (const l of [0, -0.34, 0.34]) { const u = casa.sonda(x - dz * l, y + h, z + dx * l, dx, dz, max); if (u >= max - 0.01) return 0; if (D < 0) D = u; else if (Math.abs(u - D) > 0.07) return 0; } return D; }
  // quantos metros de parede lisa existem a partir de (x, z) andando na direcao u (ao longo dela)
  function trecho(casa, x, y, z, d, ux, uz, max, alturas) { const [dx, dz] = DIR[d], w0 = s => { const px = x + ux * s, pz = z + uz * s; let D = -1; for (const h of alturas) { const u = casa.sonda(px, y + h, pz, dx, dz, 3.2); if (u > 3.15) return null; if (D < 0) D = u; else if (Math.abs(u - D) > 0.09) return null; } return dx * px + dz * pz + D; }; const a = w0(0); if (a === null) return 0; let s = 0; while (s < max) { const b = w0(Math.min(max, s + 0.4)); if (b === null || Math.abs(b - a) > 0.09) return s; s += 0.4; } return max; }
  return { quadro, solta, DIR, BASE, A2, tempo, altoDe, lisa, trecho, perfil };
})();
