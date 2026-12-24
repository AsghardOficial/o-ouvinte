// encena.js — ferramentas das cenas compridas (o carro, o resgate do Davi, a fuga). O ATOR serve para qualquer personagem:
// corpo novo, skin exclusiva (de perto aparecem os bracos novos na cor da skin) ou o boneco antigo (site sem assets/pessoa).
// Tudo e dito no espaco do PALCO (um grupo no mundo: o carro, a parede): onde a mao pega, onde o pe pisa, de onde a camera
// olha. As trilhas sao listas [tempo, valores] e o resultado so depende do tempo: da para ver a cena em qualquer ponto.
J.encena = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Va = a => new THREE.Vector3(a[0], a[1], a[2]), Qt = () => new THREE.Quaternion(), PI = Math.PI, lim = (x, a, c) => Math.max(a, Math.min(c, x)), mix = (a, c, k) => a + (c - a) * k, sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
  const EX = V(1, 0, 0), EY = V(0, 1, 0), TF = J.pessoa.tarefa, curva = TF.curva, UM = V(1, 1, 1);
  const pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  // k de 0 a 1 entre dois tempos (com partida e chegada macias)
  const entre = (t, a, b) => sv((t - a) / (b - a)), golpe = (t, t0, v) => t < t0 ? 0 : Math.exp(-(t - t0) * v);

  // ---------- braco de qualquer esqueleto { ombro, cot, pulso?, mao }: leva o osso da mao ate H com o giro Q (espaco da raiz) ----------
  const v1 = V(), v2 = V(), v3 = V(), v4 = V(), Hh = V(), Cc = V(), Ff = V(), vT = V(), sT = V(), q1 = Qt(), q2 = Qt(), q3 = Qt(), q4 = Qt(), qT = Qt(), m1 = new THREE.Matrix4(), mT = new THREE.Matrix4(), mI = new THREE.Matrix4();
  // (a conta e a do J.braco: cotovelo que lembra, limites de gente, sem entrar no corpo nem nas pernas). ex: { piv, gira, pernas, obst, forca }
  const v5 = V(), gX = { e: V(), c: V(), a: 0, b: 0, m: 0 };
  function braco(raiz, B, i, H, Qm, w, polo, livre, ex) {
    if (w <= 0.001 || !B || !B.ombro || !B.mao) { J.braco.esquece(B); return null; } const pai = B.ombro.parent, S = B.ombro.position; raiz.updateWorldMatrix(true, false); pai.updateWorldMatrix(true, false); ex = ex || {};
    mT.copy(raiz.matrixWorld).invert().multiply(pai.matrixWorld); mI.copy(mT).invert(); mT.decompose(vT, qT, sT); qT.invert(); if (B.fixo) S.copy(B.fixo); else if (!B.pulso) S.copy(B.fixo = S.clone());
    Hh.copy(H).applyMatrix4(mI); q4.copy(qT).multiply(Qm); const g = ex.gira; if (g) { gX.e.copy(g.e).applyQuaternion(qT); gX.c.copy(g.c).applyMatrix4(mI); gX.a = g.a; gX.b = g.b; gX.m = g.m || 0; }
    return J.braco.leva(B, i, Hh, q4, w, { polo: polo && ex.forca !== 0 ? v3.copy(polo).applyQuaternion(qT) : null, forcaPolo: ex.forca === undefined ? undefined : 0.75 * ex.forca, livre: (livre || 0) / sT.x, piv: ex.piv || null, gira: g ? gX : null, solto: !B.pulso, pernas: ex.pernas || null, obst: ex.obst || null });
  }

  // ---------- o ator ----------
  function ator(b, op) {
    op = op || {}; const P = J.pessoa, bn = op.bn || J.criarBoneco(b, { relaxado: true }), novo = !!(bn.novo && bn.pele && bn.pele.maos), sk = !novo && b && b.skin && b.skin !== 'skin0' && J.criarSkin ? J.CATALOGO.skin.find(s => s.id === b.skin) || null : null, raiz = new THREE.Group(), g = bn.grupo, esc = op.escala || 1;
    raiz.add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(esc); g.visible = true; const semLant = v => { if (bn.semLanterna) bn.semLanterna(v); else if (bn.lanterna && bn.lanterna.parent) bn.lanterna.parent.visible = !v; }; semLant(true);
    g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    if (novo && bn.comRosto) bn.comRosto(); // (nas cenas o rosto tem expressao)
    let fp = null; if (sk && P.pronto && P.bracosFP) try { fp = P.bracosFP.criar(b, [0, 1], sk); raiz.add(fp.grupo); } catch (e) { console.error(e); fp = null; }
    const esq = novo ? null : bn.esq || (bn.corpo && bn.pernas ? { corpo: bn.corpo, pernas: bn.pernas.map(p => ({ q: p.quadril, joelho: p.joelho, pe: p.tornoz })), cb: bn.cab } : null), QY = esq ? esq.pernas[0].q.position.y : 0.93; let topo = 1.80; if (!novo) { g.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(g); topo = bx.max.y - bx.min.y; }
    const Es = [0, 1].map(i => novo ? { i, B: bn.bracos[i], M: bn.pele.maos[i] } : fp ? fp.lado(i) : { i, B: (bn.bracos || [])[i], M: null }), pose0 = {}; let ultima = pose0, perto = false, cabida = 1;
    const cabeca = novo ? bn.cab : (esq && esq.cb) || bn.cab, ol = { x: 0, y: 0, ex: 0, ey: 0, ok: false }, cE = new THREE.Euler();
    // p: { t, x, y, z, ry, fase, mov, corrida, postura, corpo, bacia, tronco (absolutos), pes: [[x, y, z, inclinacao, giro, dedos], ...], senta: [altura do quadril, z do quadril, topo maximo], agachado, inclina }
    function pose(p) {
      ultima = p; perOk = false; const t = p.t || 0; raiz.position.set(p.x || 0, p.y || 0, p.z || 0); raiz.rotation.set(0, p.ry || 0, 0);
      if (novo) {
        bn.cab.rotation.set(0, 0, 0); bn.animar(p.fase || 0, p.mov || 0, false, { t, corrida: p.corrida || 0, porMetro: p.porMetro, postura: p.postura }); const c = bn.corpo.position, r = 0.007 * Math.sin(t * 1.9);
        if (p.corpo) c.set(p.corpo[0], p.corpo[1], p.corpo[2]); if (p.bacia) { bn.bacia.rotation.set(p.bacia[0], p.bacia[1] || 0, p.bacia[2] || 0); bn.bacia.position.set(0, 0.93, 0).sub(v1.set(0, 0.93, 0).applyQuaternion(bn.bacia.quaternion)); }
        if (p.tronco) { bn.tronco.rotation.set(p.tronco[0] + r, p.tronco[1] || 0, p.tronco[2] || 0); bn.cab.rotation.z = -0.55 * bn.tronco.rotation.z; } bn.porCabeca();
        if (p.pes) p.pes.forEach((f, i) => bn.perna(i, v4.set(f[0] / esc - c.x, f[1] / esc - c.y, f[2] / esc - c.z), f[3] || 0, f[4] || 0, f[5] || 0));
        guarda(); return;
      }
      if (fp && !perto) { troca(0, false); troca(1, false); } bn.animar(p.fase || 0, p.mov || 0, !!p.agachado, { t, corrida: p.corrida || 0 }); cabida = 1; if (!esq) return; const c = esq.corpo, inc = p.tronco ? p.tronco[0] - (p.senta ? 0 : 0.02) : p.inclina || 0, gy = p.tronco ? p.tronco[1] || 0 : 0, gz = p.tronco ? p.tronco[2] || 0 : 0;
      if (p.senta) { // sentado: a skin e encolhida se nao couber debaixo do teto
        const [qy, qz, tm, ks, rq, rj] = p.senta, k = ks === undefined ? 1 : ks; cabida = mix(1, Math.min(1, ((tm || 1.40) - qy) / (topo - QY) / Math.max(0.8, Math.cos(inc))), k) * esc; g.scale.setScalar(cabida); // (rq, rj: giro da coxa e do joelho, para sentar no chao)
         c.rotation.set(inc, gy, gz); v1.set(0, QY, 0).applyEuler(c.rotation); c.position.set((p.corpo ? p.corpo[0] : 0) / cabida, mix(QY, qy / cabida, k) - v1.y, qz / cabida - v1.z);
        esq.pernas.forEach((q, i) => { const s = i ? 1 : -1; q.q.rotation.set(mix(q.q.rotation.x, rq === undefined ? -1.42 : rq, k) - inc, 0, s * 0.10 * k); if (q.joelho) q.joelho.rotation.x = mix(q.joelho.rotation.x, rj === undefined ? 1.12 : rj, k); });
      } else { g.scale.setScalar(esc); if (Math.abs(inc) + Math.abs(gy) + Math.abs(gz) > 0.001) { const y0 = c.position.y; c.rotation.set(inc, gy, gz); v1.set(0, QY, 0).applyEuler(c.rotation); c.position.set(0, y0 + QY - v1.y, -v1.z); esq.pernas.forEach(q => { q.q.rotation.x -= inc; }); } else { c.rotation.set(0, 0, 0); c.position.x = c.position.z = 0; } }
    }
    // de onde sai o ombro (espaco da raiz): do corpo que aparece ou, com o corpo escondido, de onde ele estaria
    function ombro(i, out) {
      const s = i ? 1 : -1; if (!novo && g.visible && bn.bracos && bn.bracos[i]) { const o = bn.bracos[i].ombro; o.parent.updateWorldMatrix(true, false); raiz.updateWorldMatrix(true, false); out.copy(bn.bracos[i].fixo || o.position).applyMatrix4(o.parent.matrixWorld); return raiz.worldToLocal(out); }
      const c = ultima.corpo || [0, 0, 0], r = ultima.tronco || [0.03, 0, 0]; return out.set(s * 0.1891, 0.4436, 0).applyEuler(cE.set(r[0], r[1] || 0, r[2] || 0)).add(v1.set(c[0], c[1] + 0.92, c[2]));
    }
    // a skin troca o braco dela pelo braco novo (dedos de verdade) sempre que a mao faz alguma coisa e em todo plano de perto; sumir: o corpo da skin nem aparece
    const troca = (i, v) => { fp.lado(i).raiz.scale.setScalar(v ? 1 : 1e-4); const q = bn.bracos && bn.bracos[i]; if (q) q.ombro.visible = !v; }; if (fp) { troca(0, false); troca(1, false); }
    function dePerto(v, sumir) { perto = v; if (!sk) { g.visible = !sumir || !v; return; } g.visible = !(v && sumir && fp); if (fp) { troca(0, v); troca(1, v); } }
    const Wp = V(), S0 = V(), pl = V(), Hr = V(), Qr = Qt(), tr = { p: V(), q: Qt() }, ex = { piv: null, gira: null, pernas: null, obst: null, forca: 0 }, mD = new THREE.Matrix4(), mE = new THREE.Matrix4(), mF = new THREE.Matrix4(); let perOk = false, per = null;
    // o objeto levado na mao vai junto com ela: se o braco nao chegou (ou o pulso nao virou) tudo o que foi pedido, quem cede e o objeto, nunca os dedos
    function levaObjeto(L, r, pai, H, Q) { const ob = L.ob, k = L.k; if (!ob || !ob.parent || k < 0.001) return; Hr.copy(H); Qr.copy(Q); if (r.t && ex.gira) { q3.setFromAxisAngle(gX.e, r.t); Hr.sub(gX.c).applyQuaternion(q3).add(gX.c); Qr.premultiply(q3); }
      pai.updateWorldMatrix(true, false); mD.compose(r.H, r.Q, UM).multiply(mE.compose(Hr, Qr, UM).invert()); mD.premultiply(pai.matrixWorld).multiply(mE.copy(pai.matrixWorld).invert()); ob.updateWorldMatrix(true, false); mD.multiply(ob.matrixWorld).premultiply(mE.copy(ob.parent.matrixWorld).invert()); mD.decompose(v4, q3, v5); ob.position.lerp(v4, k); ob.quaternion.slerp(q3, k); }
    // cerca: as coisas duras em volta (a porta, o teto, o painel, a parede). o cotovelo e o antebraco desviam delas. L: [{ ob (senao, o palco), a, b: cantos }]
    const cx = []; function cerca(L) { cx.length = 0; (L || []).forEach(q => cx.push({ ob: q.ob || null, a: q.a, b: q.b, m: new THREE.Matrix4() })); }
    const naCerca = (x, y, z, r) => { let e = 0; for (const q of cx) { const m = q.m.elements, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14], d = Math.min(X - q.a[0], q.b[0] - X, Y - q.a[1], q.b[1] - Y, Z - q.a[2], q.b[2] - Z) + r; if (d > e) e = d; } return e; };
    function cercaDe(o) { if (!cx.length) return null; o.updateWorldMatrix(true, false); for (const q of cx) { const c = q.ob || raiz.parent; if (!c) return null; c.updateWorldMatrix(true, false); q.m.copy(c.matrixWorld).invert().multiply(o.matrixWorld); } return naCerca; }
    // o corpo ajuda: a mao nao chega? o tronco se inclina e vira um pouco para o lado dela (como gente faz), em vez de o ombro sair do lugar.
    // cada mao parte sempre da pose da animacao (rest), entao da para refazer a conta da primeira quando o corpo se mexe por causa da segunda
    const rest = [0, 1].map(() => ({ s: V(), o: Qt(), c: Qt(), p: Qt(), m: Qt(), ok: false })), feito = [0, 1].map(() => ({ ok: false, o: { H: V(), Q: Qt(), c: V(), piv: V(), gira: null, leva: null, w: 0, livre: 0, fc: 0 }, gi: { e: V(), c: V(), a: 0, b: 0, m: 0 }, le: { ob: null, k: 0 }, p0: V(), q0: Qt(), presos: [], aj: { v: V(), serie: -1 } })), AJUDA = 0.32, tW = V(), tS = V(), tE = V(), tQ = Qt();
    function guarda() { for (let i = 0; i < 2; i++) { const B = Es[i].B, r = rest[i]; if (!B || !B.pulso) continue; r.s.copy(B.ombro.position); r.o.copy(B.ombro.quaternion); r.c.copy(B.cot.quaternion); r.p.copy(B.pulso.quaternion); r.m.copy(B.mao.quaternion); r.ok = true; feito[i].ok = false; feito[i].presos.length = 0; } }
    function volta(i) { const B = Es[i].B, r = rest[i]; if (!r.ok) return; B.ombro.position.copy(r.s); B.ombro.quaternion.copy(r.o); B.cot.quaternion.copy(r.c); B.pulso.quaternion.copy(r.p); B.mao.quaternion.copy(r.m); }
    // onde o punho vai ficar de verdade: num cabo a mao escorrega em volta dele (vale o lugar do quadro anterior; sem lembranca, o mais perto do ombro)
    function punho(i, o, S) {
      const g = o.gira, M = Es[i].B.mem, por = t => { tQ.setFromAxisAngle(g.e, t); tW.set(0, 0.02 * esc, 0).applyQuaternion(o.Q).add(o.H).sub(g.c).applyQuaternion(tQ).add(g.c); return raiz.localToWorld(tW); };
      if (!g) { tW.set(0, 0.02 * esc, 0).applyQuaternion(o.Q).add(o.H); return raiz.localToWorld(tW); } if (M && M.okT && M.serie === J.braco.serie) return por(M.t);
      let m = 1e9, k = 0; for (let j = 0; j < 13; j++) { const t = mix(g.a, g.b, j / 12), d = por(t).distanceToSquared(S); if (d < m) { m = d; k = t; } } return por(k);
    }
    function ajuda(i, o) { // (a inclinacao tem velocidade de gente: vem e vai macia, nunca num tranco)
      const T = bn.tronco, B = Es[i].B, LA = B.cot.position.length(), LB = B.pulso.position.length(), D = (LA + LB) * 0.955 + 0.03, A = feito[i].aj; raiz.updateWorldMatrix(true, false); T.parent.updateWorldMatrix(true, false); tS.copy(rest[i].s).applyQuaternion(T.quaternion); T.parent.localToWorld(tE.copy(tS).add(T.position)); T.parent.worldToLocal(punho(i, o, tE)).sub(T.position);
      const a = tS.length(), b = tW.length(); let th = 0; if (b > 0.05 && tS.distanceTo(tW) > D) { const f = Math.acos(lim(tS.dot(tW) / (a * b), -1, 1)), cs = (a * a + b * b - D * D) / (2 * a * b); th = Math.max(0, Math.min(AJUDA, f - (cs >= 1 ? 0 : Math.acos(Math.max(-1, cs)))) * sv(o.w)); }
      tE.crossVectors(tS, tW); if (tE.lengthSq() < 1e-9) th = 0; else tE.normalize(); tE.multiplyScalar(th);
      if (A.serie !== J.braco.serie) { A.serie = J.braco.serie; A.v.copy(tE); } else { const dt = J.braco.dt; tE.sub(A.v).multiplyScalar(1 - Math.exp(-11 * dt)); const d = tE.length(), mx = 2.6 * dt; if (d > mx) tE.multiplyScalar(mx / d); A.v.add(tE); }
      th = A.v.length(); if (!(th > 1e-4)) return false; T.quaternion.premultiply(tQ.setFromAxisAngle(tE.copy(A.v).multiplyScalar(1 / th), th)); bn.porCabeca(); perOk = false; return true;
    }
    function mao(i, o) {
      const E = Es[i]; if (!E || !E.B) return; if (!novo || !rest[i].ok) return faz(i, o); const F = feito[i], q = F.o; volta(i); q.H.copy(o.H); q.Q.copy(o.Q); q.w = o.w; q.d = o.d; q.p = o.p; q.c.copy(o.c); q.livre = Math.min(o.livre || 0, 0.06); q.fc = o.fc; q.obst = o.obst || null; q.semCorpo = o.semCorpo; if (o.piv) { q.piv = F.pv || (F.pv = V()); q.piv.copy(o.piv); } else q.piv = null;
      if (o.gira) { const g = F.gi, h = o.gira; g.e.copy(h.e); g.c.copy(h.c); g.a = h.a; g.b = h.b; g.m = h.m || 0; q.gira = g; } else q.gira = null; if (o.leva && o.leva.ob) { F.le.ob = o.leva.ob; F.le.k = o.leva.k; F.p0.copy(o.leva.ob.position); F.q0.copy(o.leva.ob.quaternion); q.leva = F.le; } else q.leva = null;
      const mexeu = q.w > 0.001 && !q.semCorpo && ajuda(i, q), G = feito[1 - i]; faz(i, q); F.ok = true; if (mexeu && G.ok && G.o.w > 0.001) { volta(1 - i); if (G.o.leva) { G.le.ob.position.copy(G.p0); G.le.ob.quaternion.copy(G.q0); } faz(1 - i, G.o); G.presos.forEach(z => prende(z[0], saida, 1 - i, z[1])); }
    }
    function faz(i, o) { // o: { H, Q, w, d, p, c, livre, piv, gira, leva } no espaco da raiz
      const E = Es[i]; if (!E || !E.B) return; const w = o.w, usa = !!fp && (perto || w > 0.03); if (fp) troca(i, usa); if (!perOk) { perOk = true; per = novo ? J.braco.pernas(bn, bn.tronco) : null; } ex.piv = o.piv || null; ex.gira = o.gira || null; ex.forca = o.fc === undefined ? 1 : o.fc; ex.pernas = per; ex.obst = o.obst || cercaDe(novo ? bn.tronco : raiz); if (dtCena >= 0) J.braco.passo(dtCena);
      if (usa) { // (o braco novo nao tem animacao propria: solto, ele fica pendurado ao lado do corpo)
        ombro(i, S0); Hr.set((i ? 1 : -1) * 0.05, -0.45, 0.05).add(S0); Hr.lerp(o.H, w); Qr.set(0, 0, 0, 1).slerp(o.Q, w); Wp.set(0, 0.02, 0).applyQuaternion(Qr).add(Hr); const u = ultima, tc = u.tronco || [0.03, 0, 0], co = u.corpo || [0, 0, 0]; tr.q.setFromEuler(cE.set(tc[0], tc[1] || 0, tc[2] || 0)); tr.p.set(co[0], co[1] + 0.92, co[2]); const r = E.doOmbro(Wp, Qr, S0, ex.forca ? pl.copy(o.c) : null, { T: tr, livre: o.livre, piv: ex.piv, gira: ex.gira, forcaPolo: 0.75 * ex.forca }); if (o.leva && r) { ex.gira = null; levaObjeto(o.leva, r, raiz, o.H, o.Q); }
      } else { const B = novo ? E.B : bn.bracos[i], r = braco(raiz, B, i, o.H, o.Q, w, o.c, o.livre, ex); if (r && o.leva) levaObjeto(o.leva, r, B.ombro.parent, Hh, q4); }
      if (E.M && (novo || usa)) { const M = E.M; for (let k = 0; k < 4; k++) M.dedo(k, mix(0.24, o.d[k][0], w), mix(0.34, o.d[k][1], w), mix(0.22, o.d[k][2], w), mix(0.8, o.d[k][3], w)); M.polegar(mix(0.08, o.p[0], w), mix(0.12, o.p[1], w), mix(0.10, o.p[2], w), [o.p[3] * w, o.p[4] * w]); }
      else if (bn.fecharMao) bn.fecharMao(i, mix(0.25, lim((o.d[1][0] + o.d[1][1]) / 2.4, 0, 1), w));
    }
    // cabeca e olhos seguem um ponto do mundo (os olhos chegam antes)
    function olhar(alvo, dt, forca, op2) {
      if (!cabeca || !cabeca.parent) return; const f = forca === undefined ? 1 : forca; let ax = 0, ay = 0;
      if (alvo) { cabeca.parent.updateWorldMatrix(true, false); v1.copy(alvo); cabeca.parent.worldToLocal(v1).sub(cabeca.position); v1.y -= 0.02; v1.z -= 0.06; ay = lim(Math.atan2(v1.x, Math.max(0.03, v1.z)), -1.15, 1.15) * f; ax = lim(-Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.75, 1.0) * f; }
      const kv = ol.ok ? 1 - Math.exp(-dt * ((op2 && op2.vel) || 6.5)) : 1, ke = ol.ok ? 1 - Math.exp(-dt * 16) : 1, r = op2 && op2.gira !== undefined ? op2.gira : 0.74; ol.ok = true; ol.x += (ax * r - ol.x) * kv; ol.y += (ay * r - ol.y) * kv; ol.ex += (ax - ol.ex) * ke; ol.ey += (ay - ol.ey) * ke;
      const t = ultima.t || 0; cabeca.rotation.x = ol.x + 0.012 * Math.sin(t * 0.9); cabeca.rotation.y = ol.y + 0.018 * Math.sin(t * 0.6 + 1); if (novo) { cabeca.rotation.z -= 0.08 * ol.y; bn.olhos.forEach(e => { if (e.olhar) e.olhar(lim(ol.ey - ol.y, -0.42, 0.42), lim(ol.ex - ol.x, -0.3, 0.3)); }); }
    }
    // um ponto a partir do ombro i, no espaco do palco: x para a esquerda dele, y para cima, z para a frente (depois do pose)
    const doOmbro = (i, x, y, z) => { const o = bn.bracos[i].ombro; o.updateWorldMatrix(true, false); return (raiz.parent ? raiz.parent.worldToLocal(o.getWorldPosition(V())) : o.getWorldPosition(V())).add(V(x, y, z).applyQuaternion(raiz.quaternion)); };
    const saida = {
      doOmbro, raiz, bn, g, sk, novo, fp, Es, esc, esq, topo, pose, mao, cerca, cercaDe, presos: feito.map(F => F.presos), olhar, ombro, dePerto, semLant, cabeca, get cabida() { return cabida; }, corte() { ol.ok = false; J.braco.corte(); }, get perto() { return perto; },
      rosto: novo || !!(sk && sk.tipo === 'ogato'), // (tem rosto de gente: vale um close)
      medo(v) { if (bn.medo) bn.medo(v); }, choro(v) { if (bn.choro) bn.choro(v); }, alivio(v) { if (bn.alivio) bn.alivio(v); }, esforco(v) { if (bn.esforco) bn.esforco(v); }, lagrimas(s, v, l) { if (bn.rosto) bn.rosto(s, v, l); }, boca(v) { if (bn.boca) bn.boca(v); else if (bn.ossos && bn.ossos.abrirBoca) bn.ossos.abrirBoca(v); },
      soltar() { // devolve o boneco como veio (ele e usado de novo nas outras cenas)
        dePerto(false); g.visible = true; if (cabeca) cabeca.visible = true; g.scale.setScalar(1); if (esq && !novo) { esq.corpo.rotation.set(0, 0, 0); esq.corpo.position.x = esq.corpo.position.z = 0; } if (bn.medo) bn.medo(0); if (bn.choro) { bn.choro(0); bn.alivio(0); bn.esforco(0); } if (bn.boca) bn.boca(0); if (bn.bracos) bn.bracos.forEach(q => { if (q.fixo) q.ombro.position.copy(q.fixo); }); raiz.remove(g); if (raiz.parent) raiz.parent.remove(raiz);
      }
    }; return saida;
  }

  // ---------- onde a ponta dos dedos encosta quando a mao faz uma pose solta (medido nos ossos) ----------
  const memoC = {}; function contato(E, i, f) {
    const s = i ? -1 : 1; if (f === 'aberta') return v1.set(s * 0.014, -0.112, 0); if (f === 'punho') return v1.set(s * 0.034, -0.086, 0); if (!E.M || !J.pessoa.bracosFP) return v1.set(s * 0.034, -0.125, 0.004);
    const ch = f + i; if (memoC[ch]) return v1.copy(memoC[ch]); const D = TF.dedos(f, i); for (let k = 0; k < 4; k++) E.M.dedo(k, ...D.d[k]); const a = V(), c = V(), n = f === 'aponta' ? 1 : 3; for (let k = 0; k < n; k++) c.add(J.pessoa.bracosFP.polpa(E, k, a)); c.multiplyScalar(1 / n); memoC[ch] = c; return v1.copy(c);
  }
  // alvo da mao -> { H, Q, d, p } no espaco do palco. tipos:
  //  0: solta | { em, d: dedos para, n: palma para, f: pose dos dedos } | { pega: {cabo|pinca|folha...}, ob: objeto (senao, palco) }
  //  extras: c (para onde vai o cotovelo), livre (quanto o ombro pode sair do lugar), mexe(t) -> [x, y, z], roda: { em, eixo, ang(t) },
  //  leva: true (o objeto esta NA mao e e levado por ela: se o braco nao chega, quem cede e o objeto, os dedos nunca saem dele),
  //  gira: quanto a mao pode escorregar em volta do que segura para o pulso ficar reto (cabo: em volta dele; pinca e folha: em volta
  //  da linha entre o polegar e o dedo). Sem dizer nada: 0.55 no cabo, 0.75 na pinca, 0.40 na folha. 0: nem um pouco
  const mR = new THREE.Matrix4(), mO = new THREE.Matrix4(), qo = Qt(), po = V(), so = V();
  // mao de um ator em escala menor (o Davi): para ela o objeto parece maior, e o osso da mao fica mais perto
  function pegaMenor(E, i, G, e) { const p0 = G.p || G.em || [0, 0, 0], ch = '_m' + i + '_' + e; if (G[ch]) return G[ch]; const g2 = Object.assign({}, G); if (G.p) g2.p = [0, 0, 0]; if (G.em) g2.em = [0, 0, 0]; ['cabo', 'pinca', 'ponta', 'larg', 'folha', 'larga'].forEach(k => { if (typeof G[k] === 'number') g2[k] = G[k] / e; }); const r = TF.pega(E, i, g2); return (G[ch] = { h: r.h.clone().multiplyScalar(e).add(V(p0[0], p0[1], p0[2])), q: r.q.clone(), d: r.d.map ? r.d.map(x => x.slice()) : r.d, p: r.p.slice() }); }
  // palma: para onde a palma olha, visto por QUEM segura (x para a esquerda dele, y para cima, z para a frente). Num cano a mao pode
  // estar em qualquer volta; sem isto a volta dependia do giro do objeto e a mao ia escorregando em volta dele durante a cena
  const pA = V(), pB = V(), pC = V(), qA = Qt(); function ancora(A, i, P, g, o) {
    pA.set(i ? -1 : 1, 0, 0).applyQuaternion(o.Q); pA.addScaledVector(g.e, -pA.dot(g.e)); pB.set(P[0], P[1], P[2]).applyQuaternion(A.raiz.quaternion); pB.addScaledVector(g.e, -pB.dot(g.e)); if (pA.lengthSq() < 1e-4 || pB.lengthSq() < 1e-3) return;
    const a = Math.atan2(pC.crossVectors(pA, pB).dot(g.e), pA.dot(pB)); qA.setFromAxisAngle(g.e, a); o.H.sub(g.c).applyQuaternion(qA).add(g.c); o.Q.premultiply(qA);
  }
  function resolve(A, i, s, t, palco, o) {
    const lado = i ? 1 : -1, E = A.Es[i]; o.c = o.c || V(); o.H = o.H || V(); o.Q = o.Q || Qt(); o.piv = o.piv || V(); o.gira = null; o.leva = null; o.firme = null; if (!s) { o.w = 0; o.fc = 0; o.d = TF.DEDOS.mole.d; o.p = TF.DEDOS.mole.p; o.c.set(lado * 0.5, -1, -0.42); o.livre = 0; o.piv.set(lado * -0.034, -0.10, 0); return o; } o.w = 1; o.fc = s.c ? s.fc === undefined ? 1 : s.fc : 0; if (s.c) o.c.set(s.c[0], s.c[1], s.c[2]); else o.c.set(lado * 0.5, -1, -0.42).applyAxisAngle(EY, A.raiz.rotation.y); o.livre = s.livre || 0;
    o.firme = s.pega ? s.ob || s.pega : null; if (s.pega) { const r = A.esc === 1 || !A.novo ? TF.pega(E, i, s.pega) : pegaMenor(E, i, s.pega, A.esc); if (s.ob) { s.ob.updateWorldMatrix(true, false); mO.copy(palco.matrixWorld).invert().multiply(s.ob.matrixWorld); mO.decompose(po, qo, so); } else { po.set(0, 0, 0); qo.set(0, 0, 0, 1); } o.H.copy(r.h).applyQuaternion(qo).add(po); o.Q.copy(qo).multiply(r.q); const df = s.f ? TF.dedos(s.f, i) : r; o.d = df.d; o.p = df.p; const G = s.pega, p0 = G.p || G.em || [0, 0, 0]; o.piv.set(p0[0], p0[1], p0[2]).sub(r.h).applyQuaternion(q3.copy(r.q).invert()).multiplyScalar(1 / (A.novo ? A.esc : 1)); if (s.leva && s.ob) o.leva = s.ob; const gz = s.gira !== undefined ? s.gira : G.cabo !== undefined ? 0.55 : G.pinca !== undefined ? 0.75 : G.ponta !== undefined ? 0.60 : 0.40, ez = G.cabo !== undefined ? G.d : G.n; if (gz) { const g = o.gB = o.gB || { e: V(), c: V(), a: 0, b: 0, m: 0 }; g.e.set(ez[0], ez[1], ez[2]).normalize().applyQuaternion(qo); g.c.set(p0[0], p0[1], p0[2]).applyQuaternion(qo).add(po); g.b = typeof gz === 'number' ? gz : gz[1]; g.a = typeof gz === 'number' ? -gz : gz[0]; o.gira = g; if (s.palma) ancora(A, i, s.palma, g, o); } }
    else { J.pessoa.bracosFP.base(i, v2.set(s.d[0], s.d[1], s.d[2]), v3.set(s.n[0], s.n[1], s.n[2]), o.Q); const c = contato(E, i, s.f || 'mole'); o.piv.copy(c); if (A.novo) c.multiplyScalar(A.esc); o.H.set(s.em[0], s.em[1], s.em[2]).sub(c.applyQuaternion(o.Q)); const D = TF.dedos(s.f, i); o.d = D.d; o.p = D.p; }
    if (s.roda) { v1.set(s.roda.eixo[0], s.roda.eixo[1], s.roda.eixo[2]).normalize(); q3.setFromAxisAngle(v1, s.roda.ang(t)); v2.set(s.roda.em[0], s.roda.em[1], s.roda.em[2]); o.H.sub(v2).applyQuaternion(q3).add(v2); o.Q.premultiply(q3); if (o.gira) { o.gira.e.applyQuaternion(q3); o.gira.c.sub(v2).applyQuaternion(q3).add(v2); } }
    if (s.mexe) { const m = s.mexe(t); o.H.x += m[0]; o.H.y += m[1]; o.H.z += m[2]; if (o.gira) { o.gira.c.x += m[0]; o.gira.c.y += m[1]; o.gira.c.z += m[2]; } } return o;
  }
  // trilha de uma mao: [[tempo, alvo], ...]. entre dois alvos a mao vai com um arco leve e os dedos chegam antes
  function trilhaMao(A, i, K, palco) {
    const ra = {}, rb = {}, gT = { e: V(), c: V(), a: 0, b: 0, m: 0 }, lT = { ob: null, k: 1 }, o = { piv: V(), fc: 0, gira: null, leva: null, H: V(), Q: Qt(), w: 0, c: V(), livre: 0, d: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), p: [0, 0, 0, 0, 0] }, qi = Qt();
    return t => {
      let k = 0; while (k < K.length - 1 && K[k + 1][0] <= t) k++; const a = K[k], b = K[Math.min(K.length - 1, k + 1)], u = b[0] > a[0] ? lim((t - a[0]) / (b[0] - a[0]), 0, 1) : 0, e = mix(sv(u), u * u * u * (u * (u * 6 - 15) + 10), 0.35);
      resolve(A, i, a[1], t, palco, ra); resolve(A, i, b[1], t, palco, rb); if (!a[1] && b[1]) { ra.H.copy(rb.H); ra.Q.copy(rb.Q); ra.c.copy(rb.c); ra.piv.copy(rb.piv); ra.fc = rb.fc; } if (!b[1] && a[1]) { rb.H.copy(ra.H); rb.Q.copy(ra.Q); rb.c.copy(ra.c); rb.piv.copy(ra.piv); rb.fc = ra.fc; }
      o.H.copy(ra.H).lerp(rb.H, e); o.Q.copy(ra.Q).slerp(rb.Q, e); o.c.copy(ra.c).lerp(rb.c, e); o.w = mix(ra.w, rb.w, e); o.livre = mix(ra.livre, rb.livre, e); o.fc = mix(ra.fc, rb.fc, e); o.piv.copy(ra.piv).lerp(rb.piv, e); o.firme = e < 0.03 ? ra.firme : e > 0.97 ? rb.firme : ra.firme && ra.firme === rb.firme && ra.H.distanceToSquared(rb.H) < 4e-5 ? ra.firme : null;
      { const g = e < 0.5 ? ra.gira : rb.gira, kg = ra.gira && rb.gira ? 1 : e < 0.5 ? 1 - 2 * e : 2 * e - 1; if (g && kg > 0.001) { gT.e.copy(g.e); gT.c.copy(g.c); gT.a = g.a * kg; gT.b = g.b * kg; o.gira = gT; } else o.gira = null; }
      { const la = ra.leva, lb = rb.leva; lT.ob = la && lb ? (e < 0.5 ? la : lb) : la || lb; lT.k = la && lb ? 1 : la ? 1 - e : e; o.leva = lT.ob ? lT : null; }
      if (a[1] && b[1] && a[1] !== b[1]) { const arco = b[2] === undefined ? Math.min(0.02, ra.H.distanceTo(rb.H) * 0.06) : b[2]; o.H.y += Math.sin(e * PI) * arco; }
      const ef = b[1] && b[1].tarde ? sv((e - 0.62) / 0.36) : lim(e * 1.25, 0, 1); for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) o.d[x][y] = mix(ra.d[x][y], rb.d[x][y], ef); for (let y = 0; y < 5; y++) o.p[y] = mix(ra.p[y], rb.p[y], ef);
      // do palco para a raiz do ator
      const r = A.raiz; qi.copy(r.quaternion).invert(); o.H.sub(r.position).applyQuaternion(qi); o.Q.premultiply(qi); o.c.applyQuaternion(qi); if (o.gira) { gT.e.applyQuaternion(qi); gT.c.sub(r.position).applyQuaternion(qi); } return o;
    };
  }
  // o objeto acompanha a mao (depois do braco resolvido): e a conta da pega ao contrario
  function prende(ob, A, i, G) {
    const E = A.Es[i]; if (!E || !E.B) return; const mao = (A.novo || A.perto ? E.B : A.bn.bracos[i]).mao, r = A.esc === 1 || !A.novo ? TF.pega(E, i, G) : pegaMenor(E, i, G, A.esc); mao.updateWorldMatrix(true, false); ob.parent.updateWorldMatrix(true, false); mR.copy(ob.parent.matrixWorld).invert().multiply(mao.matrixWorld); mR.decompose(po, qo, so);
    ob.quaternion.copy(qo).multiply(q3.copy(r.q).invert()); ob.position.copy(po).sub(v1.copy(r.h).applyQuaternion(ob.quaternion)); if (A.presos && !A.presos[i].some(z => z[0] === ob)) A.presos[i].push([ob, G]);
  }
  // caminho de um objeto: [[t, x, y, z, rx, ry, rz], ...] (giros na ordem Y, X, Z)
  const eu = new THREE.Euler(0, 0, 0, 'YXZ'); function caminho(K, q0) { const c = curva(K); return (ob, t) => { const v = c(t); ob.position.set(v[0], v[1], v[2]); ob.quaternion.setFromEuler(eu.set(v[3] || 0, v[4] || 0, v[5] || 0)); if (q0) ob.quaternion.multiply(q0); }; }
  // andar por um caminho: [[t, x, z, ry], ...] -> { x, z, ry, fase, mov, corrida }
  function percurso(K) {
    const c = curva(K), T = K[K.length - 1][0], N = 220, D = new Float32Array(N + 1); let ax = K[0][1], az = K[0][2]; for (let n = 1; n <= N; n++) { const v = c(T * n / N); D[n] = D[n - 1] + Math.hypot(v[0] - ax, v[1] - az); ax = v[0]; az = v[1]; }
    const dist = t => { const u = lim(t / T, 0, 1) * N, n = Math.min(N - 1, Math.floor(u)); return D[n] + (D[n + 1] - D[n]) * (u - n); }, o = {};
    return t => { const v = c(lim(t, 0, T)); o.x = v[0]; o.z = v[1]; o.ry = v[2]; o.fase = dist(t) * 4.5; const vel = (dist(t + 0.06) - dist(t - 0.06)) / 0.12; o.vel = vel; o.mov = lim(vel / 0.9, 0, 1); o.corrida = lim((vel - 2.9) / 1.4, 0, 1); return o; };
  }

  // ---------- camera: [[t, x, y, z, alvo x, y, z, fov], ...] no espaco do palco; mao = balanco de camera na mao; treme(t) = pancadas ----------
  const cp = V(), ca = V();
  function camera(K, palco, op) {
    const c = curva(K); op = op || {}; return (cam, t) => {
      const v = c(t), m = op.mao === undefined ? 0.004 : op.mao, q = t + (op.semente || 0); cp.set(v[0] + (Math.sin(q * 0.83) + Math.sin(q * 2.1 + 1) * 0.25) * m, v[1] + Math.sin(q * 1.13 + 1) * m * 0.6, v[2] + Math.sin(q * 0.71 + 2) * m); ca.set(v[3] + Math.sin(q * 0.57 + 0.5) * m * 1.1, v[4] + Math.sin(q * 0.93 + 1.7) * m * 0.8, v[5]);
      const tr = op.treme ? op.treme(t) : 0; if (tr > 0.0001) { cp.x += (Math.random() - 0.5) * tr; cp.y += (Math.random() - 0.5) * tr; ca.x += (Math.random() - 0.5) * tr; ca.y += (Math.random() - 0.5) * tr; }
      palco.localToWorld(cp); palco.localToWorld(ca); cam.position.copy(cp); cam.up.set(0, 1, 0); cam.lookAt(ca); if (Math.abs(cam.fov - v[6]) > 0.01) { cam.fov = v[6]; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    };
  }

  // ---------- as duas luzes da cena: foco (a luz da lanterna do jogador) e ponto. tudo no espaco do palco ----------
  function luzes(palco) {
    const L = { foco: { p: V(0, 2, 0), a: V(), ang: 0.6, pen: 0.95, i: 0, cor: new THREE.Color(1, 1, 1) }, ponto: { p: V(0, 1, 0), d: 4, i: 0, cor: new THREE.Color(1, 1, 1) } }; let cF = null, cP = null, sF = null;
    const aplica = (ponto, foco) => {
      if (!cF) { cF = foco.color.clone(); cP = ponto.color.clone(); sF = foco; L._p = ponto; } foco.position.copy(L.foco.p); palco.localToWorld(foco.position); foco.target.position.copy(L.foco.a); palco.localToWorld(foco.target.position); foco.target.updateMatrixWorld(); foco.angle = L.foco.ang; foco.penumbra = L.foco.pen; foco.intensity = L.foco.i; foco.color.copy(L.foco.cor);
      ponto.position.copy(L.ponto.p); palco.localToWorld(ponto.position); ponto.distance = L.ponto.d; ponto.intensity = L.ponto.i; ponto.color.copy(L.ponto.cor);
    };
    return { L, ligar() { J.luzCena = aplica; }, desligar() { if (J.luzCena === aplica) J.luzCena = null; if (cF) { sF.color.copy(cF); L._p.color.copy(cP); } } };
  }

  // ---------- fio eletrico: tubo que passa pelos pontos dados (refeito a cada quadro) e a ponta de cobre ----------
  function fio(pai, cor, r) {
    const N = 22, R = 7, nv = (N + 1) * R, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = []; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R; idx.push(a, b, a + R, b, b + R, a + R); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); const m = pronto(new THREE.MeshStandardMaterial({ color: new THREE.Color(cor).convertSRGBToLinear(), roughness: 0.42, metalness: 0 })), me = new THREE.Mesh(g, m); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; pai.add(me); if (J.ambiente3D) { m.envMap = J.ambiente3D; m.envMapIntensity = 0.5; }
    // ponta desencapada: uns fiozinhos de cobre
    const ponta = new THREE.Group(), mc = pronto(new THREE.MeshStandardMaterial({ color: new THREE.Color(0xd08a4e).convertSRGBToLinear(), roughness: 0.3, metalness: 0.9 })); if (J.ambiente3D) { mc.envMap = J.ambiente3D; mc.envMapIntensity = 1.2; } for (let k = 0; k < 7; k++) { const a = k * 1.05, q = k ? 0.0007 : 0, c = new THREE.Mesh(fio.geoC || (fio.geoC = new THREE.CylinderGeometry(0.00035, 0.00035, 0.013, 5).translate(0, 0.0065, 0)), mc); c.position.set(Math.cos(a) * q, 0, Math.sin(a) * q); c.rotation.set(Math.sin(a) * 0.09, 0, -Math.cos(a) * 0.09); c.castShadow = true; ponta.add(c); } pai.add(ponta);
    const T = V(), Nn = V(), Bb = V(), p = V(), p0 = V(), ant = V(); const cv = new THREE.CatmullRomCurve3([V(), V()], false, 'centripetal');
    return {
      me, ponta, visivel(v) { me.visible = ponta.visible = v; },
      faz(pts, semPonta) { cv.points = pts; for (let i = 0; i <= N; i++) { cv.getPoint(i / N, p); cv.getTangent(i / N, T); if (!i) { Nn.set(0.3, 0.2, 1); } Nn.addScaledVector(T, -Nn.dot(T)).normalize(); Bb.crossVectors(T, Nn); for (let j = 0; j < R; j++) { const a = j / R * 2 * PI, c = Math.cos(a), s = Math.sin(a), k = (i * R + j) * 3; nor[k] = Nn.x * c + Bb.x * s; nor[k + 1] = Nn.y * c + Bb.y * s; nor[k + 2] = Nn.z * c + Bb.z * s; pos[k] = p.x + nor[k] * r; pos[k + 1] = p.y + nor[k + 1] * r; pos[k + 2] = p.z + nor[k + 2] * r; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; ponta.position.copy(p); ponta.quaternion.setFromUnitVectors(EY, T.normalize()); ponta.visible = me.visible && !semPonta; void p0; void ant; },
      descartar() { g.dispose(); m.dispose(); mc.dispose(); pai.remove(me); pai.remove(ponta); }
    };
  }

  // ---------- pedra do quintal: molhada, com quinas quebradas, veio claro e um pouco de barro embaixo ----------
  function pedra(r, semente) {
    const rn = J.rng(semente || 5), g = new THREE.IcosahedronGeometry(1, 5).toNonIndexed ? new THREE.IcosahedronGeometry(1, 5) : null, p = g.attributes.position, cor = new Float32Array(p.count * 3), planos = []; for (let k = 0; k < 11; k++) { const u = V(rn() - 0.5, rn() - 0.5, rn() - 0.5).normalize(); planos.push([u, 0.66 + rn() * 0.24]); }
    const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, ru = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = sv(x - i), b = sv(y - j), c = sv(z - k), f = (n, m, l) => h(i + n, j + m, k + l); return mix(mix(mix(f(0, 0, 0), f(1, 0, 0), a), mix(f(0, 1, 0), f(1, 1, 0), a), b), mix(mix(f(0, 0, 1), f(1, 0, 1), a), mix(f(0, 1, 1), f(1, 1, 1), a), b), c); };
    const v = V(), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let d = 1; for (const [u, k] of planos) { const q = v.dot(u); if (q > 0.05) d = Math.min(d, k / q); } const n = ru(v.x * 3 + 9, v.y * 3, v.z * 3) * 0.10 + ru(v.x * 11, v.y * 11 + 5, v.z * 11) * 0.035 + ru(v.x * 34, v.y * 34, v.z * 34 + 2) * 0.012; d = d * 0.93 + n; p.setXYZ(i, v.x * d * r * 1.22, v.y * d * r * 0.80, v.z * d * r * 0.98);
      const m = ru(v.x * 6, v.y * 6, v.z * 6), gr = h(Math.round(v.x * 90), Math.round(v.y * 90), Math.round(v.z * 90)); c.setRGB(0.20, 0.19, 0.18).multiplyScalar(0.55 + m * 0.75 + (gr > 0.93 ? 0.7 : 0) - (gr < 0.08 ? 0.25 : 0)); const veio = Math.abs(v.dot(planos[2][0]) - 0.22 + (m - 0.5) * 0.16); if (veio < 0.035) c.lerp(new THREE.Color(0.55, 0.52, 0.46), 0.6 * (1 - veio / 0.035)); const barro = sv((-v.y - 0.25 + (m - 0.5) * 0.7) / 0.35); c.lerp(new THREE.Color(0.055, 0.036, 0.022), barro * 0.85); cor.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.computeVertexNormals(); const me = new THREE.Mesh(g, pronto(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0 }))); if (J.ambiente3D) { me.material.envMap = J.ambiente3D; me.material.envMapIntensity = 0.8; } me.castShadow = me.receiveShadow = true; me.frustumCulled = false; return me;
  }

  // ---------- a cena: junta as tomadas, o relogio, as luzes e a camera. cada tomada: { dur, ini(), quadro(t, dt), cam(cam, t), ev: [[t, fn]], texto, fadeFim } ----------
  let dtCena = -1; // (o passo de tempo da cena de agora; -1: cada boneco usa o dele)
  function cena(S) { // S: { tomadas, palco, luz, fim(): deixa tudo como deve ficar depois, limpar() }
    let n = -1, limpo = false; let tA = -1; const entra = k => { n = k; tA = -1; J.braco.corte(); const s = S.tomadas[k]; if (s.ini) s.ini(); }, roda = (k, cam, t, dt) => { if (k !== n) entra(k); if (t < tA - 0.001 || t > tA + 0.6) J.braco.corte(); dtCena = tA < 0 ? 0 : Math.max(0, Math.min(0.12, t - tA)); tA = t; // (voltou ou pulou no tempo: os bracos comecam limpos)
       const s = S.tomadas[k]; if (S.antes) S.antes(k, t, dt); s.quadro(t, dt, cam); s.cam(cam, t, dt); if (S.depois) S.depois(k, t, dt, cam); dtCena = -1; };
    return {
      n: () => n, entra, roda, S, dur: S.tomadas.reduce((a, s) => a + s.dur, 0), tomadas: S.tomadas.map((s, k) => ({ dur: s.dur, texto: s.texto || null, titulo: s.titulo, fadeFim: s.fadeFim, acao: () => entra(k), camera: (cam, t, dt) => roda(k, cam, Math.min(t, s.dur), dt), eventos: s.ev || [] })),
      limpar() { if (limpo) return; limpo = true; if (S.fim) try { S.fim(); } catch (e) { console.error(e); } if (S.luz) S.luz.desligar(); S.limpar && S.limpar(); }
    };
  }

  // ---------- sons feitos na hora (metal, vidro, faisca, motor fraco, radio AM...) ----------
  const som = (() => {
    const A = () => (J.audio && J.audio.sint && J.audio.ctx) ? J.audio.sint : null, C = () => J.audio.ctx, ag = () => { const a = A(); return a ? a.agora() : 0; }, sai = (p, ref, roll) => { const a = A(); return a ? a.saidaEm(p, ref || 1.6, roll || 1.1) : null; };
    const ruido = (o, t, dur, f, q, pico, tipo) => { const a = A(); if (a && o) a.rajada(o, t, dur, f, q, pico, tipo); };
    const tom = (o, t, tipo, f0, f1, pico, at, dur, filt) => { const a = A(); if (!a || !o) return; const os = a.osc(tipo, f0), g = C().createGain(); os.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + dur); a.env(g, t, pico, at, dur); (filt ? os.connect(filt).connect(g) : os.connect(g)).connect(o); os.start(t); os.stop(t + at + dur + 0.1); };
    const J1 = n => (p, f) => J.audio.som(n, p, f);
    const S = {
      nome: (n, p, f) => J.audio.som(n, p, f), ruido, tom, sai, ag, A,
      puxao(p, f) { const o = sai(p, 1.4), t = ag(), F = f || 1; ruido(o, t, 0.03, 2300, 3, 0.5 * F, 'bandpass'); tom(o, t, 'square', 210, 120, 0.22 * F, 0.002, 0.07, A() && A().filtro('lowpass', 900)); ruido(o, t + 0.07, 0.05, 520, 1.2, 0.8 * F, 'bandpass'); for (let i = 0; i < 5; i++) ruido(o, t + 0.09 + i * 0.022, 0.02, 1500 + Math.random() * 1400, 6, 0.16 * F * (1 - i / 6), 'bandpass'); }, // maceta que nao abre: trinco, tranca e a porta tremendo
      agarraPedra(p) { const o = sai(p, 1.4), t = ag(); ruido(o, t, 0.16, 900, 0.8, 0.35, 'bandpass'); ruido(o, t + 0.10, 0.10, 2600, 1.4, 0.22, 'bandpass'); ruido(o, t + 0.26, 0.20, 420, 0.7, 0.30, 'lowpass'); },
      trinca(p) { const o = sai(p, 2), t = ag(); tom(o, t, 'sine', 170, 70, 0.9, 0.002, 0.12); ruido(o, t, 0.05, 900, 0.8, 0.9, 'bandpass'); ruido(o, t + 0.004, 0.09, 5200, 1.0, 0.9, 'highpass'); for (let i = 0; i < 16; i++) { const tt = t + 0.02 + Math.pow(Math.random(), 1.8) * 0.55; ruido(o, tt, 0.012, 4200 + Math.random() * 4200, 7, 0.45 * (1 - (tt - t)), 'bandpass'); } },
      cacos(p, n) { const o = sai(p, 1.6), t = ag(); for (let i = 0; i < (n || 14); i++) { const tt = t + Math.pow(Math.random(), 1.4) * 0.9; tom(o, tt, 'sine', 3000 + Math.random() * 4600, 0, 0.10 + Math.random() * 0.10, 0.001, 0.04 + Math.random() * 0.07); if (i % 3 === 0) ruido(o, tt, 0.02, 6500, 2, 0.14, 'bandpass'); } },
      pino(p) { const o = sai(p, 1.2), t = ag(); ruido(o, t, 0.012, 2800, 3, 0.7, 'bandpass'); ruido(o, t + 0.035, 0.03, 700, 2, 0.8, 'bandpass'); tom(o, t + 0.035, 'triangle', 420, 260, 0.2, 0.001, 0.05); },
      range(p, dur, f) { const a = A(), o = sai(p, 2), t = ag(), D = dur || 1.2, F = f || 1; if (!a) return; [[238, 1.0], [317, 0.55]].forEach(([fr, k], n) => { const os = a.osc('sawtooth', fr), b = a.filtro('bandpass', fr * 4.2, 11), g = C().createGain(), l = a.osc('sine', 17 + n * 5), lg = C().createGain(); lg.gain.value = fr * 0.16; l.connect(lg).connect(os.frequency); for (let i = 0; i <= 8; i++) os.frequency.linearRampToValueAtTime(fr * (1 + 0.35 * Math.sin(i * 0.8 + n) + 0.1 * Math.random()), t + D * i / 8); a.env(g, t, 0.34 * F * k, D * 0.25, D * 0.75); os.connect(b).connect(g).connect(o); os.start(t); l.start(t); os.stop(t + D + 0.1); l.stop(t + D + 0.1); }); ruido(o, t + 0.02, D * 0.6, 260, 0.9, 0.18 * F, 'lowpass'); },
      batePorta(p, f) { const o = sai(p, 2.4), t = ag(), F = f || 1; tom(o, t, 'sine', 120, 48, 1.0 * F, 0.002, 0.16); ruido(o, t, 0.12, 420, 0.8, 1.1 * F, 'lowpass'); ruido(o, t + 0.01, 0.05, 2200, 2, 0.5 * F, 'bandpass'); },
      senta(p) { const a = A(), o = sai(p, 1.4), t = ag(); if (!a) return; ruido(o, t, 0.24, 300, 0.7, 0.55, 'lowpass'); [0.03, 0.16, 0.34].forEach((d, i) => tom(o, t + d, 'sawtooth', 520 - i * 90, 380 - i * 60, 0.05, 0.03, 0.14, a.filtro('bandpass', 1500 - i * 200, 8))); tom(o, t + 0.05, 'triangle', 96, 70, 0.3, 0.01, 0.18); },
      faisca(p, f) { const a = A(), o = sai(p, 1.6), t = ag(), F = f || 1; if (!a) return; for (let i = 0; i < 7; i++) ruido(o, t + i * 0.012 + Math.random() * 0.02, 0.014, 5200 + Math.random() * 2600, 1.2, 0.75 * F, 'highpass'); const z = a.osc('sawtooth', 100), b = a.filtro('bandpass', 2300, 1.6), g = C().createGain(), l = a.osc('square', 53), lg = C().createGain(); lg.gain.value = 1300; l.connect(lg).connect(b.frequency); a.env(g, t, 0.42 * F, 0.004, 0.16); z.connect(b).connect(g).connect(o); z.start(t); l.start(t); z.stop(t + 0.25); l.stop(t + 0.25); },
      arranque(p, dur, f) { const a = A(), o = sai(p, 2.4), t = ag(), D = dur || 1.4, F = f || 1; if (!a) return; let q = 0, k = 0; while (q < D) { const pas = 0.15 + 0.16 * (q / D) + Math.random() * 0.02, tt = t + q, lp = a.filtro('lowpass', 620); tom(o, tt, 'sawtooth', 74 - 18 * q / D, 46 - 10 * q / D, 0.62 * F, 0.018, pas * 0.85, lp); ruido(o, tt, pas * 0.7, 300, 0.9, 0.34 * F, 'bandpass'); if (k++ % 2) ruido(o, tt + 0.02, 0.03, 1700, 3, 0.10 * F, 'bandpass'); q += pas; } }, // motor de arranque sem forca: "nhe... nhe... nheee"
      rele(p, f) { const o = sai(p, 1.2), t = ag(); ruido(o, t, 0.008, 3600, 3, 0.6 * (f || 1), 'bandpass'); ruido(o, t + 0.018, 0.012, 1500, 3, 0.4 * (f || 1), 'bandpass'); },
      luvas(p) { const o = sai(p, 1.4), t = ag(); ruido(o, t, 0.012, 2900, 3, 0.6, 'bandpass'); ruido(o, t + 0.16, 0.08, 480, 0.8, 0.8, 'lowpass'); tom(o, t + 0.16, 'triangle', 190, 110, 0.35, 0.002, 0.10); for (let i = 0; i < 4; i++) ruido(o, t + 0.24 + i * 0.05, 0.02, 900 + Math.random() * 700, 3, 0.18 / (i + 1), 'bandpass'); },
      papel(p, f) { const o = sai(p, 1.1), t = ag(); for (let i = 0; i < 4; i++) ruido(o, t + i * 0.05 + Math.random() * 0.04, 0.05 + Math.random() * 0.06, 2600 + Math.random() * 2600, 0.7, 0.24 * (f || 1), 'highpass'); },
      encaixe(p) { const o = sai(p, 1.1), t = ag(); ruido(o, t, 0.010, 3300, 2, 0.75, 'bandpass'); ruido(o, t + 0.004, 0.03, 1100, 2, 0.35, 'bandpass'); tom(o, t + 0.045, 'triangle', 900, 700, 0.12, 0.001, 0.05); },
      solta(p, f) { const o = sai(p, 1.2), t = ag(), F = f || 1; ruido(o, t, 0.05, 900, 1, 0.5 * F, 'bandpass'); tom(o, t, 'triangle', 260, 170, 0.22 * F, 0.002, 0.06); ruido(o, t + 0.09, 0.03, 1300, 2, 0.22 * F, 'bandpass'); },
      pano(p, f) { const o = sai(p, 1.2), t = ag(); ruido(o, t, 0.22, 700, 0.6, 0.20 * (f || 1), 'bandpass'); ruido(o, t + 0.1, 0.18, 1500, 0.6, 0.10 * (f || 1), 'bandpass'); },
      // o teto do carro com a chuva batendo (so enquanto a camera esta la dentro)
      chuvaNoTeto() { const a = A(); if (!a) return { vol() {}, parar() {} }; const n = a.fonteRuido(true), b = a.filtro('bandpass', 480, 0.5), n2 = a.fonteRuido(true), b2 = a.filtro('highpass', 3200), g2 = C().createGain(), g = C().createGain(); g.gain.value = 0; g2.gain.value = 0.10; n.connect(b).connect(g); n2.connect(b2).connect(g2).connect(g); g.connect(a.amb || a.sfx); n.start(); n2.start(); let vivo = true; const pinga = () => { if (!vivo) return; if (g.gain.value > 0.02) ruido(g, ag(), 0.02 + Math.random() * 0.03, 300 + Math.random() * 900, 2.5, 0.5 + Math.random() * 0.8, 'bandpass'); setTimeout(pinga, 40 + Math.random() * 130); }; pinga(); return { vol(v) { g.gain.setTargetAtTime(v, ag(), 0.12); }, parar() { vivo = false; g.gain.setTargetAtTime(0, ag(), 0.15); setTimeout(() => { try { n.stop(); n2.stop(); g.disconnect(); } catch (e) {} }, 700); } }; },
      // motor velho em marcha lenta, falhando, com a bateria no fim
      motor(p) { const a = A(); if (!a) return { forca() {}, parar() {} }; const o = sai(p, 3, 0.9), g = C().createGain(), lp = a.filtro('lowpass', 260, 1.2), am = C().createGain(), o1 = a.osc('sawtooth', 27), o2 = a.osc('sawtooth', 40.6), n = a.fonteRuido(true), nb = a.filtro('bandpass', 150, 0.8), ng = C().createGain(), l = a.osc('sine', 6.3), lg = C().createGain(), l2 = a.osc('sine', 1.7), lg2 = C().createGain(); g.gain.value = 0; am.gain.value = 0.6; ng.gain.value = 0.9; lg.gain.value = 0.32; lg2.gain.value = 4.2; l.connect(lg).connect(am.gain); l2.connect(lg2).connect(o1.frequency); lg2.connect(o2.frequency); o1.connect(lp); o2.connect(lp); n.connect(nb).connect(ng).connect(lp); lp.connect(am).connect(g).connect(o); [o1, o2, n, l, l2].forEach(x => x.start()); return { forca(v) { g.gain.setTargetAtTime(v, ag(), 0.18); o1.frequency.setTargetAtTime(24 + 9 * v, ag(), 0.2); o2.frequency.setTargetAtTime(36 + 13 * v, ag(), 0.2); }, parar(d) { g.gain.setTargetAtTime(0, ag(), (d || 0.6) / 3); setTimeout(() => { [o1, o2, n, l, l2].forEach(x => { try { x.stop(); } catch (e) {} }); }, (d || 0.6) * 1000 + 500); } }; },
      // radio AM velho: chiado, assobio quando passa perto de uma estacao e, bem no meio do chiado, uma musica de caixinha
      radio(p) {
        const a = A(); if (!a) return { sint() {}, vol() {}, parar() {} }; const c = C(), o = sai(p, 2.2, 0.95), g = c.createGain(), fA = a.filtro('highpass', 320), fB = a.filtro('lowpass', 2900), n = a.fonteRuido(true), nb = a.filtro('bandpass', 1900, 0.45), ng = c.createGain(), est = a.fonteRuido(true), eb = a.filtro('highpass', 3000), eg = c.createGain(), w = a.osc('sine', 900), wg = c.createGain(), mg = c.createGain(), mf = a.filtro('bandpass', 1100, 0.7), vg = c.createGain(), vo = a.osc('sawtooth', 118), vb = a.filtro('bandpass', 700, 5), vl = a.osc('sine', 3.1), vlg = c.createGain(), tr = a.osc('sine', 4.4), trg = c.createGain();
        g.gain.value = 0; ng.gain.value = 0.5; eg.gain.value = 0.25; wg.gain.value = 0; mg.gain.value = 0; vg.gain.value = 0; trg.gain.value = 0.18; tr.connect(trg).connect(mg.gain); vlg.gain.value = 380; vl.connect(vlg).connect(vb.frequency);
        n.connect(nb).connect(ng).connect(fA); est.connect(eb).connect(eg).connect(fA); w.connect(wg).connect(fA); mf.connect(mg).connect(fA); vo.connect(vb).connect(vg).connect(fA); fA.connect(fB).connect(g).connect(o); [n, est, w, vo, vl, tr].forEach(x => x.start());
        let toca = null, vivo = true; if (a.tem && a.tem('caixinha') && a.tocar) try { toca = a.tocar('caixinha', mf, 1.5, { loop: true }); } catch (e) { toca = null; }
        if (!toca) { const N = [784, 659, 698, 587, 659, 523, 587, 494]; let i = 0; const nota = () => { if (!vivo) return; const t = ag(), os = a.osc('triangle', N[i++ % N.length]), gg = c.createGain(); a.env(gg, t, 0.8, 0.01, 0.8); os.connect(gg).connect(mf); os.start(t); os.stop(t + 0.9); setTimeout(nota, 420); }; nota(); }
        const estala = () => { if (!vivo) return; ruido(fA, ag(), 0.01 + Math.random() * 0.03, 1600 + Math.random() * 2400, 1.4, 0.5 + Math.random() * 0.7, 'bandpass'); setTimeout(estala, 90 + Math.random() * 520); }; estala();
        const EST = [[0.335, 'musica'], [0.655, 'voz']]; return {
          vol(v, d) { g.gain.setTargetAtTime(v, ag(), d || 0.08); },
          sint(k) { const t = ag(); let m = 0, v = 0, as = 0, fa = 900; for (const [k0, q] of EST) { const d = Math.abs(k - k0), perto = Math.exp(-d * d / 0.0012); if (q === 'musica') m = perto; else v = perto; const a1 = Math.exp(-Math.pow((d - 0.045) / 0.026, 2)); if (a1 > as) { as = a1; fa = 260 + d * 26000; } } wg.gain.setTargetAtTime(0.16 * as, t, 0.03); w.frequency.setTargetAtTime(Math.min(3000, fa), t, 0.03); mg.gain.setTargetAtTime(0.85 * m + 0.05, t, 0.05); vg.gain.setTargetAtTime(0.5 * v, t, 0.05); ng.gain.setTargetAtTime(0.55 - 0.33 * Math.max(m, v), t, 0.05); eg.gain.setTargetAtTime(0.28 - 0.18 * Math.max(m, v), t, 0.05); },
          parar(d) { vivo = false; g.gain.setTargetAtTime(0, ag(), (d || 0.4) / 3); if (toca && toca.parar) try { toca.parar(d || 0.4); } catch (e) {} setTimeout(() => { [n, est, w, vo, vl, tr].forEach(x => { try { x.stop(); } catch (e) {} }); }, (d || 0.4) * 1000 + 600); }
        };
      }
    }; void J1; return J.audio.rotear(S, { radio: 'radio' });
  })();

  // ---------- a criatura nas cenas: o corpo onde a cena manda; maos e pes em lugares marcados (dois ossos, no mundo) ----------
  // q: bacia no espaco do palco. braco(i, { em, c: para onde o cotovelo aponta, d: dedos para, n: palma para, f: [dobra, dobra] }); perna(i, { em, c })
  function bicho(M, palco) {
    const O = M.ossos, g = M.grupo, L = [O.corpo, O.quadril, O.tronco, O.pescoco, O.cabeca, O.mandibula]; O.pernas.forEach(p => L.push(p.coxa, p.canela, p.canela.ponta)); O.bracos.forEach(b => L.push(b.ombro, b.ante, b.ante.ponta)); O.dedos.forEach(d => L.push(d.f1, d.f2));
    const salvo = L.map(b => [b, b.position.clone(), b.rotation.clone()]), S = V(), A = V(), D = V(), C = V(), U = V(), F = V(), X = V(), Y = V(), Z = V(), po = V(), qP = Qt(), qW = Qt(), qH = Qt(), mm = new THREE.Matrix4(), eu2 = new THREE.Euler(0, 0, 0, 'YXZ'), LADO = O.bracos.map(b => b.s), hd = M.corpoHD || null, PALMA = hd ? V(0, -0.092, -0.034) : V(0, -0.070, -0.018), dPe = hd ? hd.hA - 0.075 : 0; // (a mao e o pe do corpo novo sao maiores)
    const dois = (a, b, La, Lb, alvo, polo, joelho) => { // (alvo e polo ja no mundo)
      a.parent.updateWorldMatrix(true, false); a.parent.getWorldQuaternion(qP); S.copy(a.position).applyMatrix4(a.parent.matrixWorld); D.copy(alvo).sub(S); const d = lim(D.length(), 0.12, La + Lb - 0.004); D.normalize(); const x = (La * La - Lb * Lb + d * d) / (2 * d), h = Math.sqrt(Math.max(1e-6, La * La - x * x));
      C.copy(polo).addScaledVector(D, -polo.dot(D)); if (C.lengthSq() < 1e-6) C.set(0, 1, 0).addScaledVector(D, -D.y); C.normalize().multiplyScalar(h).addScaledVector(D, x); U.copy(C).normalize(); F.copy(D).multiplyScalar(d).sub(C).normalize(); const k = Math.acos(lim(U.dot(F), -1, 1)); Y.copy(U).negate(); Z.copy(F).addScaledVector(U, -F.dot(U)); if (Z.lengthSq() < 1e-7) Z.copy(C).cross(X.set(1, 0, 0)); Z.normalize(); if (joelho) Z.negate(); X.crossVectors(Y, Z); qW.setFromRotationMatrix(mm.makeBasis(X, Y, Z));
      a.quaternion.copy(qP.invert()).multiply(qW); b.rotation.set(joelho ? k : -k, 0, 0); a.updateMatrixWorld(true);
    };
    const mundoP = (e, o) => palco.localToWorld(o.set(e[0], e[1], e[2])), mundoD = (e, o) => o.set(e[0], e[1], e[2]).applyQuaternion(palco.quaternion).normalize();
    const E = {
      M, O, lado: LADO,
      corpo(q, rx, ry, rz) { eu2.set(rx || 0, ry || 0, rz || 0); g.quaternion.copy(palco.quaternion).multiply(qH.setFromEuler(eu2)); g.position.copy(mundoP(q, A)).sub(po.set(0, 1.3, 0).applyQuaternion(g.quaternion)); O.corpo.position.set(0, 0, 0); O.corpo.rotation.set(0, 0, 0); O.quadril.rotation.set(0, 0, 0); O.peito.scale.set(1, 1, 1); if (O.sombra) O.sombra.visible = false; g.updateMatrixWorld(true); },
      tronco(t, p, c) { O.tronco.rotation.set(t[0], t[1] || 0, t[2] || 0); O.pescoco.rotation.set(p[0], p[1] || 0, p[2] || 0); O.cabeca.rotation.set(c[0], c[1] || 0, c[2] || 0); g.updateMatrixWorld(true); },
      boca(v) { O.mandibula.rotation.x = 0.04 + 0.80 * v; },
      // onde esta a boca (no palco) e o rosto virado para um ponto do mundo: vira = girar de lado (mostra a orelha), tomba = deitar a cabeca, sobe = queixo para a frente
      bocaEm(o) { O.cabeca.updateWorldMatrix(true, false); return palco.worldToLocal(O.cabeca.localToWorld(o.set(0, -0.10, 0.16))); },
      encara(p, tomba, vira, k, sobe) { const cb = O.cabeca; cb.updateWorldMatrix(true, false); S.setFromMatrixPosition(cb.matrixWorld); Z.copy(p).sub(S).normalize(); Y.set(0, 1, 0).applyQuaternion(cb.getWorldQuaternion(qW)); Y.addScaledVector(Z, -Y.dot(Z)); if (Y.lengthSq() < 1e-5) Y.set(0, 0, 1).addScaledVector(Z, -Z.z); Y.normalize(); X.crossVectors(Y, Z); qH.setFromRotationMatrix(mm.makeBasis(X, Y, Z)).multiply(qP.setFromEuler(eu2.set(-(sobe || 0), vira || 0, tomba || 0))); cb.parent.getWorldQuaternion(qP); qH.premultiply(qP.invert()); cb.quaternion.slerp(qH, k === undefined ? 1 : k); cb.updateMatrixWorld(true); },
      braco(i, o) {
        const b = O.bracos[i]; mundoP(o.em, A); let Q = null; if (o.d) { Y.copy(mundoD(o.d, po)).negate(); Z.copy(mundoD(o.n || [0, -1, 0], po)).negate(); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); Q = qH.setFromRotationMatrix(mm.makeBasis(X, Y, Z)).clone(); A.sub(po.copy(PALMA).applyQuaternion(Q)); }
        dois(b.ombro, b.ante, 0.82, 0.86, A, mundoD(o.c || [LADO[i], 0.6, -0.3], D.clone())); if (Q) { b.ante.getWorldQuaternion(qP); b.ante.ponta.quaternion.copy(qP.invert()).multiply(Q); } else b.ante.ponta.rotation.set(0, 0, 0);
        const f = o.f || [0.35, 0.45]; for (let k = 0; k < 4; k++) { const d = O.dedos[i * 4 + k]; if (!d) continue; const v = 1 + 0.16 * Math.sin(k * 2.3 + i); d.f1.rotation.x = f[0] * v; d.f2.rotation.x = f[1] * v; }
      },
      perna(i, o) { const p = O.pernas[i]; mundoP(o.em, A); if (o.em[1] < 0.5) A.y += dPe; else if (o.em[1] > 2.3) A.y -= dPe + 0.02; dois(p.coxa, p.canela, 0.68, 0.66, A, mundoD(o.c || [LADO[i] * 0.5, 0.3, 1], D.clone()), true); },
      volta() { salvo.forEach(([b, p, r]) => { b.position.copy(p); b.rotation.copy(r); }); if (O.sombra) O.sombra.visible = true; }
    };
    return E;
  }

  // a mao i no cano da lanterna lg: pegada de gente (o feixe sai do lado do polegar, o cabo cruza a palma), a mao gira livre em volta
  // do cano e a lanterna cede se o braco nao chega. Fica natural com a lanterna baixa: aponta(A.doOmbro(1, 0.06, -0.40, 0.25), ...)
  const naLanterna = (lg, i, o) => Object.assign({ pega: { cabo: 0.0172, p: [0, 0, i ? -0.012 : 0.058], d: [0, 0, 1], lado: [i ? -0.80 : 0.80, 0.60, 0], ob: 0.5 }, ob: lg, leva: true, gira: 0.7, palma: [i ? -1 : 1, -0.25, 0] }, o);

  return { V, Va, lim, mix, sv, entre, golpe, curva, pronto, braco, ator, resolve, trilhaMao, naLanterna, prende, caminho, percurso, camera, luzes, fio, pedra, cena, som, bicho };
})();
