// alcance.js — a mao direita em primeira pessoa vai ate a coisa de verdade: a macaneta, a alca da gaveta, o item, o botao, a
// porta do armario. Ela encosta, os dedos fecham no formato do que esta ali e a mao anda junto (a porta gira, a gaveta corre,
// o item sai do lugar dentro dela). O que esta longe demais para o braco e alcancado na mesma linha do olhar: na tela a mao
// cai exatamente em cima da coisa. Sem um alvo que de para alcancar, fica o gesto antigo (motor/23_maofp.js).
(() => {
  const P = J.pessoa, F = P.bracosFP, V = (x, y, z) => new THREE.Vector3(x, y, z), Qt = () => new THREE.Quaternion(), PI = Math.PI, lim = (x, a, b) => Math.max(a, Math.min(b, x)), sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
  const LA = 0.2463, LB = 0.2342, ESTICA = 1.13, LONGE = 0.468 * ESTICA, PERTO = 0.33, VIRA = 0.62, CONE = Math.cos(0.80), SAI = Math.cos(1.02), OMB = V(0.23, -0.36, 0.06), POLO = V(0.45, -0.9, 0.15), EZ = V(0, 0, 1), EY = V(0, 1, 0), EX = V(1, 0, 0);
  const FORA_P = V(0.33, -0.44, -0.22), FORA_Q = F.base(0, V(-0.25, 0.45, -0.85), V(-0.75, -0.55, 0.2)), SOLTO = [0.55, 0.60, 0.65, 0.70].map(c => [c * 0.75, c * 0.95, c * 0.6, 0.7]), POL_A = [-0.10, 0.10, 0.05, -0.2, 0.2];

  // (a conta do braco — motor/21_braco.js — e feita com o corpo olhando para +z; a camera olha para -z. sem esta meia-volta a mao ficava bem no ponto cego da conta e o cotovelo dava cambalhotas)
  const CORPO = { p: V(), q: Qt().setFromAxisAngle(EY, PI) };
  const antes = P.maoDireitaFP;
  P.maoDireitaFP = function (b, sk) {
    const D = antes(b, sk), E = D.E, g = D.grupo, N = Object.create(D); let A = null, arma = false, tan = 0.73; // (tan: metade da altura do que a camera ve, a 1 m)
    const inv = new THREE.Matrix4(), mo = new THREE.Matrix4(), m2 = new THREE.Matrix4(), qi = Qt(), qw = Qt(), qa = Qt(), Q = Qt(), p = V(), n = V(), olho = V(), v = V(), x = V(), y = V(), H = V(), W = V(), S = V(), h = V(), t1 = V(), nl = V(), dd = [0, 1, 2, 3].map(() => [0, 0, 0, 0]), pp = [0, 0, 0, 0, 0], cur = { H: V(), Q: Qt() };
    // o ombro vai para a frente com a mao, sempre fora da tela (embaixo, a direita); no alcance todo o braco estica um pouquinho
    // (conta exata, sem tentativas: antes ele pulava entre dois lugares e a mao tremia)
    const MARG = 0.20, ombro = () => {
      const sx = OMB.x + 0.04 + lim((W.x - 0.14) * 0.45, -0.19, 0.17), r2 = 0.43 * 0.43 - (W.x - sx) * (W.x - sx), b = W.y - OMB.y; let z = W.z + Math.sqrt(Math.max(0, r2 - b * b));
      if (tan * z - MARG < OMB.y) { const q = MARG + W.y, A2 = tan * tan + 1, B2 = tan * q + W.z, D2 = B2 * B2 - A2 * (q * q + W.z * W.z - r2); z = Math.min((OMB.y + MARG) / tan, (B2 + Math.sqrt(Math.max(0, D2))) / A2); } /* (na linha logo abaixo da borda da tela, a 43 cm do punho) */
      z = lim(z, -0.46, OMB.z); return S.set(sx, Math.min(OMB.y, tan * z - MARG), z);
    }, compr = e => { E.B.cot.position.setLength(LA * e); E.B.pulso.position.setLength(LB * e); };
    // a pegada: as da biblioteca das cenas (em volta de um cabo, na ponta dos dedos) ou uma mao montada aqui (f: para onde vao os dedos, n: para onde olha a palma, c: o dedo que encosta)
    function pegada(G) {
      const e = E.B.mao.scale.x; if (G.ponta && G.f) { const c = P.tarefa.ponta(E, 0, +(G.ponta / e).toFixed(4), G.larg), q = F.base(0, V(...G.f), V(...G.n)); return { q, h: V(...(G.em || [0, 0, 0])).sub(c.C.clone().multiplyScalar(e).applyQuaternion(q)), d: c.d, p: c.p }; } // (na ponta dos dedos)
      if (!G.f) { const r = P.tarefa.pegaEsc(E, 0, G, e); return { q: r.q, h: r.h, d: r.d, p: r.p }; }
      const q = F.base(0, V(...G.f), V(...G.n)), c = V(); G.d.forEach((a, k) => E.M.dedo(k, a[0], a[1], a[2], a[3])); E.M.polegar(G.p[0], G.p[1], G.p[2], [G.p[3], G.p[4]]); F.polpa(E, G.c, c); return { q, h: V(...(G.em || [0, 0, 0])).sub(c.multiplyScalar(e).applyQuaternion(q)), d: G.d, p: G.p };
    }
    // onde a mao fica agora para estar encostada no alvo (no espaco da camera). devolve o cosseno do angulo com o meio da tela
    function mira(fim) { /* fim: onde a coisa vai estar quando a mao soltar (so para escolher a pegada) */
      const pai = g.parent; pai.updateWorldMatrix(true, false); inv.copy(pai.matrixWorld).invert(); qi.setFromRotationMatrix(inv);
      const ca = A.a.cam; tan = Math.tan(ca.fov * PI / 360); A.a.p(p, fim); A.a.n(n, fim).normalize(); olho.copy(ca.position).applyMatrix4(inv); v.copy(p).applyMatrix4(inv).sub(olho); const dist = v.sub(adi).length(), c = -v.z / Math.max(1e-4, dist);
      { A.frente = -n.dot(x.copy(v).applyQuaternion(pai.quaternion)) / Math.max(1e-4, dist); if (A.frente < VIRA) { x.multiplyScalar(-1 / dist); const k = n.dot(x); y.copy(n).addScaledVector(x, -k); if (y.lengthSq() > 1e-5) n.copy(x).multiplyScalar(VIRA).addScaledVector(y.normalize(), Math.sqrt(1 - VIRA * VIRA)); else n.copy(x); } } // (a porta que gira para o lado: a mao so vira junto ate onde o braco da)
      y.copy(EY).addScaledVector(n, -n.y); if (y.lengthSq() < 0.02) y.set(0, 0, -1).applyQuaternion(pai.quaternion).addScaledVector(n, 0); y.addScaledVector(n, -y.dot(n)).normalize(); x.crossVectors(y, n); qw.setFromRotationMatrix(mo.makeBasis(x, y, n)).premultiply(qi); nl.copy(n).applyQuaternion(qi);
      if (A.gira) qw.multiply(qa.setFromAxisAngle(EZ, A.gira)); qw.multiply(A.aj); Q.copy(qw).multiply(A.r.q); h.copy(A.r.h).applyQuaternion(qw); t1.set(0, 0.02, 0).applyQuaternion(Q).add(h).add(olho); // (t1: do ponto encostado ate o punho)
      const cabe = k => { W.copy(v).multiplyScalar(k).add(t1); ombro(); return W.distanceTo(S) <= LONGE; };
      let k = 1; if (!cabe(1)) { let a = Math.min(0.9, 0.2 / dist), z = 1; for (let i = 0; i < 9; i++) { const m = (a + z) / 2; if (cabe(m)) a = m; else z = m; } k = a; } k = Math.max(k, PERTO / dist); cabe(k); A.k = k; A.alto = v.y / Math.max(0.05, -v.z); A.perto = k * dist; A.dist = dist; H.copy(W).sub(t1.set(0, 0.02, 0).applyQuaternion(Q)); return c;
    }
    // a pegada mais confortavel: a mesma coisa pode ser pega um pouco mais por cima, por baixo ou de lado. aqui a mao prova os jeitos
    // que servem para esta coisa (livre: [inclina de, ate, tomba de, ate]) e fica com o que menos forca o pulso com o cotovelo embaixo (o cotovelo nao passeia: fica no mesmo lugar do comeco ao fim)
    const adi = V(), qx = Qt(), ez0 = V();
    function conforto() {
      const gr = A.a.g, L = gr.livre || (gr.cabo !== undefined ? [-0.45, 0.45] : gr.ponta ? [-0.40, 0.40, -0.5, 0.5] : [-0.30, 0.30, -0.6, 0.6]), N1 = 5, N2 = L.length > 2 ? 5 : 1; let m = 1e9; const best = Qt(); if (gr.cabo !== undefined && L.length === 2) ez0.set(gr.d[0], gr.d[1], gr.d[2]).normalize();
      qi.setFromRotationMatrix(inv.copy(g.parent.matrixWorld).invert()); adi.copy(A.dobra).applyQuaternion(qi);
      for (let i = 0; i < N1; i++) for (let j = 0; j < N2; j++) {
        const a = L[0] + (L[1] - L[0]) * i / (N1 - 1), b = N2 > 1 ? L[2] + (L[3] - L[2]) * j / (N2 - 1) : 0; if (N2 === 1) A.aj.setFromAxisAngle(ez0, a); else A.aj.setFromAxisAngle(EZ, b).multiply(qx.setFromAxisAngle(EX, a));
        let c = 0.35 * (a * a + b * b); for (let k = 1; k >= 0; k--) { A.gira = k && A.a.gira ? A.a.gira(0.3) : 0; mira(k); E.mem.ok = E.mem.okT = false; A.f = 2; const r0 = poe(H, Q); t1.set(0, -LA, 0).applyQuaternion(E.B.ombro.quaternion).applyQuaternion(E.raiz.quaternion).add(E.raiz.position); c += (k ? 0.6 : 1) * (J.braco.esforco(J.braco.R) + 5 * r0.Q.angleTo(Q) + 4 * Math.max(0, t1.y - S.y - 0.04)); }
        if (c < m) { m = c; best.copy(A.aj); }
      }
      A.aj.copy(best); A.esf = m; adi.set(0, 0, 0); A.f = 0; E.mem.ok = E.mem.okT = false;
    }
    function dedos(f) { // f: 0 aberta, 1 fechada na coisa
      const r = A.r; for (let k = 0; k < 4; k++) { const a = r.d[k] || r.d[r.d.length - 1], o = dd[k], ab = A.solta ? SOLTO[k] : null, j = a[3] === undefined ? F.JUNTA[k] : a[3]; for (let q = 0; q < 3; q++) { const u = ab ? ab[q] : a[q] * (q ? 0.42 : 0.30); o[q] = u + (a[q] - u) * f; } o[3] = j; E.M.dedo(k, o[0], o[1], o[2], j); }
      for (let q = 0; q < 5; q++) { const u = POL_A[q] + (r.p[q] - POL_A[q]) * 0.35; pp[q] = u + (r.p[q] - u) * f; } E.M.polegar(pp[0], pp[1], pp[2], [pp[3], pp[4]]);
    }
    function poe(H1, Q1) { cur.H.copy(H1); cur.Q.copy(Q1); W.set(0, 0.02, 0).applyQuaternion(Q1).add(H1); ombro(); const w = A.f <= 1 ? A.w : A.f === 4 ? 1 - sv(A.t / A.volta) : 1; S.lerp(A.de && A.f < 4 ? A.de.S : OMB, 1 - w); const e = lim(W.distanceTo(S) / 0.462, 1, ESTICA); compr(e); return E.doOmbro(W, Q1, S, POLO, { T: CORPO, solto: true, estica: e, piv: A.piv, forcaPolo: 1.6, arco: 0.75 }); } // (piv: se o pulso chegar no limite, quem fica no lugar e o ponto encostado)
    // o item entra na mao: guarda onde ele esta em relacao a ela (ja trazido para a distancia em que a mao esta, sem mudar de tamanho na tela)
    function agarra() { const L = A.leva, m = L.m; L.tem = true; E.B.mao.updateWorldMatrix(true, false); m.updateWorldMatrix(true, false); const c = A.a.cam.position, k = A.k; mo.makeScale(k, k, k); mo.setPosition(c.x * (1 - k), c.y * (1 - k), c.z * (1 - k)); L.M.copy(E.B.mao.matrixWorld).invert().multiply(mo).multiply(m.matrixWorld); }
    function carrega() { const L = A.leva, m = L.m; E.B.mao.updateWorldMatrix(true, false); m2.multiplyMatrices(E.B.mao.matrixWorld, L.M); if (m.parent) m2.premultiply(mo.copy(m.parent.matrixWorld).invert()); m2.decompose(m.position, m.quaternion, m.scale); }
    function acaba() { const L = A && A.leva; if (L) { L.m.visible = false; L.m.position.copy(L.p); L.m.quaternion.copy(L.q); L.m.scale.copy(L.s); } A = null; compr(1); g.visible = false; }
    const pH = V(), pQ = Qt(), fora = V();
    // a inclinada do corpo: ate 36 cm para o que esta no chao; para portas e botoes, quase nada. vai com a mao e volta com ela
    const curva = V(), curvaA = V(), vc = V();
    N.curva = curva; N.curvar = (dt, mexe, agachado) => { const quer = A && A.f < 4 && !(A.f === 3); if (!quer) curvaA.set(0, 0, 0); else if (A.dobra) curvaA.copy(A.dobra).multiplyScalar(mexe ? 1 : 0.35); if (agachado) curvaA.y *= 0.5; vc.subVectors(curvaA, curva); curva.addScaledVector(vc, 1 - Math.exp(-dt * (quer ? 17 : 8))); if (!quer && curva.lengthSq() < 1e-7) curva.set(0, 0, 0); };
    N.alcanca = a => {
      if (arma) return false; let de = null; if (A) { de = A.leva ? null : { H: cur.H.clone(), Q: cur.Q.clone(), S: S.clone() }; acaba(); } A = { de, a, f: 0, t: 0, w: 0, gira: 0, k: 1, leva: null, aj: Qt(), r: pegada(a.g), solta: !!a.g.f, vai: a.vai || 0.15 / (a.v || 1), fecha: a.fecha || 0.06 / (a.v || 1), volta: 0.26, H0: V(), Q0: Qt() }; { const o = (a.g.cabo !== undefined ? a.g.p : a.g.em) || [0, 0, 0]; A.piv = V(...o).sub(A.r.h).applyQuaternion(A.r.q.clone().invert()); } { a.p(p); vc.subVectors(p, a.cam.position); const d = vc.length(), k = lim(d - 0.78, 0, a.item || a.baixo ? 0.40 : 0.12); A.dobra = V().copy(vc).multiplyScalar(k / Math.max(0.1, d)); A.dobra.y = Math.max(A.dobra.y, -0.36); if (!a.vai) A.vai += 0.10 * k / 0.4; }
      A.d0 = 9; if (mira() < CONE || A.dist > 2.7 || A.perto < 0.35 || A.frente < 0.16) { A = null; return false; } /* (longe do meio da tela, colado no rosto ou virado para o outro lado: sem mao) */ A.d0 = A.dist; A.a0 = Math.max(0.42, A.alto + 0.15); { const d0 = A.de; conforto(); A.de = d0; } g.visible = true; N.animar(0); return true;
    };
    N.animar = dt => {
      if (!A) return D.animar(dt); const a = A.a; A.t += dt; J.braco.passo(dt);
      if (A.f === 0 && A.t >= A.vai) { A.f = 1; A.t -= A.vai; } if (A.f === 1 && A.t >= A.fecha) { A.f = 2; A.t = 0; if (a.chega) a.chega(); }
      if (A.f === 2) { A.gira = a.gira ? a.gira(A.t) : 0; if (A.leva && !A.leva.tem) { mira(); poe(H, Q); dedos(1); agarra(); A.f = 4; A.t = 0; } else if (!(a.segura ? a.segura(A.t) : A.t < 0.06)) { A.f = 3; A.t = 0; } }
      if (A.f < 4) {
        const c = mira(); if (c < SAI || A.alto > A.a0 || A.perto < 0.35 || A.dist > A.d0 + 0.9) { if (A.f === 2) { A.f = 3; A.t = 0; } else { A.f = 4; A.t = 0; A.H0.copy(cur.H); A.Q0.copy(cur.Q); fora.copy(nl).multiplyScalar(0.03); return; } } /* (virou o rosto, passou correndo: a mao recolhe de onde estiver) */ const u = A.f ? 1 : lim(A.t / A.vai, 0, 1); A.w = 1 - Math.pow(1 - u, 2.2); const rec = A.f === 0 ? 0.075 * (1 - sv((u - 0.45) / 0.55)) : A.f === 3 ? 0.045 * sv(A.t / 0.09) : 0;
        pH.copy(A.de ? A.de.H : FORA_P).lerp(H.addScaledVector(nl, rec), A.w); pQ.copy(A.de ? A.de.Q : FORA_Q).slerp(Q, sv(A.w)); poe(pH, pQ); dedos(A.f === 0 ? 0 : A.f === 1 ? sv(A.t / A.fecha) : A.f === 2 ? 1 : 1 - sv(A.t / 0.09));
        if (A.f === 3 && A.t >= 0.09) { A.f = 4; A.t = 0; } if (A.f === 4) { A.H0.copy(cur.H); A.Q0.copy(cur.Q); fora.copy(nl).multiplyScalar(0.05); }
        if (A.f === 4 && A.leva) fora.set(0.01, 0.045, 0.09);
      } else {
        if (A.leva && A.t <= dt) { A.H0.copy(cur.H); A.Q0.copy(cur.Q); fora.set(0.01, 0.045, 0.09); }
        const u = lim(A.t / A.volta, 0, 1), k = u * u * (1.6 - 0.6 * u), q = 1 - k; pH.copy(A.H0).multiplyScalar(q * q).addScaledVector(t1.copy(A.H0).add(fora), 2 * q * k).addScaledVector(FORA_P, k * k); pQ.copy(A.Q0).slerp(FORA_Q, sv(u) * 0.8); if (pH.z > -0.10) return acaba(); poe(pH, pQ); dedos(A.leva ? 1 : 0.12); if (A.leva) carrega(); if (u >= 1) return acaba();
      }
    };
    // a porta e a gaveta andam depois da mao no mesmo quadro: aqui ela alcanca de novo o lugar certo (sem isso ficava uns 3 cm para tras)
    N.acerta = () => { if (!A || (A.f !== 1 && A.f !== 2) || A.leva) return; J.braco.passo(0); mira(); poe(H, Q); };
    // o item que foi pego: a mao o leva quando chegar nele
    N.prende = m => { if (!A || !A.a.item || A.leva || A.f > 2) return false; A.leva = { m, tem: false, M: new THREE.Matrix4(), p: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone() }; return true; };
    N.erro = () => { if (!A) return -1; const e = E.B.mao.scale.x; g.updateWorldMatrix(true, true); return E.B.mao.localToWorld(t1.copy(A.piv).divideScalar(e)).distanceTo(x.copy(A.a.p(p)).sub(A.a.cam.position).multiplyScalar(A.k).add(A.a.cam.position)); }; // (para testar: a distancia entre a mao e a coisa)
    N.larga = () => { if (A) acaba(); }; N.gesto = t => { if (A) acaba(); return D.gesto(t); }; N.segurar = (ga, c) => { if (A) acaba(); arma = true; return D.segurar(ga, c); };
    Object.defineProperty(N, 'ativa', { get: () => !!A || D.ativa }); Object.defineProperty(N, 'alcance', { get: () => A });
    return N;
  };

  // ---------- os alvos: onde esta a coisa (p), para que lado ela olha (n), como a mao pega (g) e ate quando segura ----------
  // (eixos de quem olha de frente: x para a direita, y para cima, z para quem olha)
  const DOBRA = [[0.95, 1.30, 0.75, 0.7], [1.05, 1.42, 0.80, 0.7], [1.12, 1.48, 0.85, 0.7], [1.15, 1.50, 0.85, 0.6]], POL_D = [0.45, 0.50, 0.45, 0.1, 0.1];
  const G = {
    bola: { cabo: 0.031, p: [0, 0, 0.004], d: [-0.96, 0.10, 0.24], lado: [0.08, -0.80, -0.60] }, // macaneta redonda: por cima, os dedos descem do outro lado
    puxador: { cabo: 0.012, p: [0, 0, 0], d: [0.10, 0.98, 0.12], lado: [-0.86, 0, -0.50] }, // uma barra em pe
    chave: { ponta: 0.008, larg: 0.030, f: [-0.20, 0.16, -0.96], n: [-0.80, -0.58, -0.08] },
    trinco: { cabo: 0.011, p: [0.01, 0, 0], d: [-1, 0, 0.12], lado: [0, -0.93, -0.36] },
    latao: { ponta: 0.027, larg: 0.036, f: [-0.22, 0.20, -0.95], n: [-0.45, -0.88, -0.10] },
    botao: { ponta: 0.036, larg: 0.036, f: [-0.22, 0.20, -0.95], n: [-0.45, -0.88, -0.10] }, barra: { cabo: 0.0085, p: [0, 0, 0], d: [-0.98, 0.10, 0.16], lado: [0, -0.94, -0.30] },
    concha: { cabo: 0.015, p: [0, 0, 0], d: [-0.98, 0.10, 0.16], lado: [0, -0.94, -0.30] },
    alca: { cabo: 0.0055, p: [0, 0, 0], d: [-0.98, 0.10, 0.16], lado: [0, -0.94, -0.30] },
    beira: { cabo: 0.020, p: [0, 0, 0], d: [0.10, 0.98, 0.18], lado: [-0.62, 0, -0.78] }, // a beirada de uma porta
    empurra: { f: [-0.14, 0.10, -0.98], n: [-0.25, -0.96, -0.08], livre: [-0.75, 0.45, -0.8, 0.6], c: 1, d: [[0.14, 0.22, 0.14, 0.75], [0.10, 0.20, 0.12, 0.7], [0.14, 0.24, 0.14, 0.7], [0.22, 0.30, 0.18, 0.75]], p: [0.05, 0.15, 0.10, -0.1, 0.1] },
    aperta: { f: [-0.20, 0.08, -0.97], n: [-0.50, -0.86, -0.08], c: 0, d: [[0.06, 0.12, 0.08, 0.7]].concat(DOBRA.slice(1)), p: POL_D }
  };
  const m0 = new THREE.Matrix4(), caixa = new THREE.Box3(), c1 = V(), c2 = V();
  // uma coisa pequena vista de cima (na bandeja, no chao): a mao vem de baixo e da direita, com o pulso quase reto e a palma para baixo
  function pinca(c, cam, ponta, larg) { const nv = V().subVectors(cam.position, c).normalize(), sn = lim(nv.y, 0, 0.98), cs = Math.sqrt(1 - sn * sn); return { g: { ponta, larg, f: [-0.24, 0.16, -0.95], n: [-0.38, -cs, -sn], livre: [-0.2, Math.max(0.1, Math.asin(sn) - 0.14), -0.55, 0.45] }, n: v => v.copy(nv) }; }
  function item(it, cam) {
    const m = it.mesh, halo = m.userData.halo; caixa.makeEmpty(); m.updateMatrixWorld(true); m.traverse(o => { if (o.isMesh && o.visible && o !== halo) caixa.expandByObject(o); }); if (caixa.isEmpty()) return null; const s = caixa.getSize(V()), c = caixa.getCenter(V()), n = V(cam.position.x - c.x, 0, cam.position.z - c.z); if (n.lengthSq() < 1e-4) n.set(0, 0, 1).applyQuaternion(cam.quaternion).setY(0); n.normalize(); const nv = V().subVectors(cam.position, c).normalize(), onde = c.clone(); // (nv: do item para os olhos; a mao vem desse lado)
    const ex = Math.abs(n.z), ez = Math.abs(n.x), lx = Math.min(s.x * ex + s.z * ez, Math.hypot(s.x, s.z)), lz = Math.min(s.x * ez + s.z * ex, Math.hypot(s.x, s.z)), fino = Math.min(lx, lz); let g;
    // (no quadro de quem olha: su e para onde fica o alto do mundo; a mao vem de baixo e da direita, com o pulso quase reto e a palma virada para baixo)
    const sn = lim(nv.y, 0, 0.98), cs = Math.sqrt(1 - sn * sn), su = (a, k) => [a, cs * k, sn * k], baixo = su(-0.38, -1), vai = [-0.24, 0.16, -0.95];
    if (s.y < 0.022 && Math.max(lx, lz) > 0.07) { g = { ponta: 0.012, larg: 0.045, f: vai, n: baixo, livre: [-0.2, Math.max(0.1, Math.asin(sn) - 0.14), -0.55, 0.45] }; onde.addScaledVector(n, lz / 2 - 0.020); onde.x += n.z * lx * 0.16; onde.z -= n.x * lx * 0.16; onde.y += s.y / 2 + 0.004; } // papel, foto, fita: pela beirada de ca
    else if (Math.max(s.x, s.y, s.z) < 0.13) g = { ponta: lim(fino, 0.008, 0.045), larg: 0.04, f: vai, n: baixo, livre: [-0.2, Math.max(0.1, Math.asin(sn) - 0.14), -0.55, 0.45] };
    else if (s.y > 0.15 && s.y > lx * 1.1) { const r = lim(fino / 2, 0.012, 0.042); onde.x += n.z * Math.max(0, lx / 2 - r); onde.z -= n.x * Math.max(0, lx / 2 - r); g = { cabo: r, p: [0, 0, 0], d: su(0.05, 0.98), lado: [-0.90, 0, -0.42] }; } // garrafa, vela, lata alta: em volta
    else { const r = lim(Math.min(s.y, lz) / 2, 0.012, 0.040); onde.y += s.y / 2 - r; g = { cabo: r, p: [0, 0, 0], d: [-0.95, 0.05, 0.30], lado: baixo }; } // caixa: por cima
    return { item: true, cam, g, p: v => v.copy(onde), n: v => v.copy(nv), segura: t => t < 0.5 }; // (espera a resposta de quem criou a sala, se for online)
  }
  // a porta: pela macaneta do lado em que a pessoa esta; aberta e de lado, pela beirada. sem nada a vista (porta atras do ombro), nao ha mao
  function porta(po, cam, pressa) {
    const L = po.pivo, w = po.horiz ? po.col.x1 - po.col.x0 : po.col.z1 - po.col.z0, tr = !!po.trinco, mc = po.macaneta || [w - (tr ? 0.16 : 0.14), 1.0, 0.055], a0 = po.ang, v = pressa ? 1.7 : 1, fecha = po.aberta, g = G[po.pega] || (tr ? G.trinco : G.bola), noL = (x, y, z) => po.horiz ? V(x, y, z) : V(z, y, x);
    // (onde a folha estaria com o angulo a, sem mexer nela)
    const mP = new THREE.Matrix4(), qP = Qt(), um = V(1, 1, 1), folha = a => { mP.compose(L.position, qP.setFromAxisAngle(EY, a), um); if (L.parent) { L.parent.updateWorldMatrix(true, false); mP.premultiply(L.parent.matrixWorld); } return mP; }, lado = a => { const q = c1.copy(cam.position).applyMatrix4(m0.copy(folha(a)).invert()); return (po.horiz ? q.z : q.x) > 0 ? 1 : -1; }, frente = V(0, 0, -1).applyQuaternion(cam.quaternion);
    const ve = (M, q, n) => { const d = c2.copy(q).applyMatrix4(M).sub(cam.position), k = d.length(); d.divideScalar(k); return -d.dot(V().copy(n).transformDirection(M)) > 0.18 && d.dot(frente) > CONE && k > 0.36; };
    const s = lado(a0), alt = c1.y, M = [[noL(mc[0], mc[1], s * mc[2]), noL(0, 0, s), g]]; if (fecha) M.push([noL(w - 0.012, lim(alt - 0.42, 0.7, 1.35), 0), noL(1, 0, 0), G.beira]); let m = M.find(q => ve(folha(a0), q[0], q[1])), ate = 9;
    // a porta aberta esta fora da vista: ela vem vindo e a mao a espera no meio do caminho, pega a macaneta e fecha
    if (!m && fecha) { const s0 = lado(0), q = [noL(mc[0], mc[1], s0 * mc[2]), noL(0, 0, s0), g], a = [0.62, 0.45, 0.30, 0.16].find(a => ve(folha(-a), q[0], q[1])); if (a) { m = q; ate = a; } }
    if (!m) return null; const [loc, nn, gr] = m, fim0 = fecha ? (ate < 9 ? 0 : a0 + 0.6) : a0 - (po.trancada ? 0 : 0.5), ang = f => f ? fim0 : Math.max(po.ang, -ate), o = { cam, v, g: gr, p: (q, f) => q.copy(loc).applyMatrix4(folha(ang(f))), n: (q, f) => q.copy(nn).transformDirection(folha(ang(f))) };
    if (po.trancada) { o.gira = t => -0.30 * Math.abs(Math.sin(t * 17)) * (t < 0.37 ? 1 : 0); o.segura = t => t < 0.40; }
    else if (ate < 9) { o.vai = Math.max(0.12, (-a0 - ate) / 3.2 - 0.06); o.fecha = 0.06; o.segura = t => t < 0.5 && po.ang < -0.02; }
    else { o.gira = t => fecha ? 0 : -0.62 * sv(t / 0.08); o.segura = t => t < 0.62 && Math.abs(po.ang - a0) < 0.62; o.comeca = () => { po.espera = (0.21 + (fecha ? 0.02 : 0.07)) / v; }; }
    return o;
  }
  function gaveta(gv, cam) {
    const abrir = !gv.aberta, n = V(gv.dir.x, 0, gv.dir.z); let i = 0; if (gv.alca && gv.nAlcas > 1) { let m = 1e9; const f = V(0.12, 0, -1).applyQuaternion(cam.quaternion).normalize(); for (let k = 0; k < gv.nAlcas; k++) { gv.alca(k, c1).sub(cam.position).normalize(); const d = 1 - c1.dot(f); if (d < m) { m = d; i = k; } } }
    const p = v => gv.alca && gv.nAlcas ? gv.alca(i, v) : v.set(gv.pos.x + n.x * gv.desloc, gv.pos.y, gv.pos.z + n.z * gv.desloc);
    return { cam, baixo: true, g: abrir ? G[gv.tipoAlca || 'botao'] : G.empurra, p: (v, f) => { p(v); if (!abrir) v.y += 0.045; if (f) v.addScaledVector(n, abrir ? 0.20 : -0.24); return v; }, n: v => v.copy(n), segura: t => t < 0.55 && (abrir ? gv.abre < 0.93 : gv.abre > 0.10), comeca: () => { gv.espera = 0.20; } };
  }
  function usar(it, cam) { if (it.mao) { const r = it.mao(G, cam); if (r) return Object.assign({ cam }, r); } const c = V(it.pos.x, it.pos.y, it.pos.z), n = V(cam.position.x - c.x, 0, cam.position.z - c.z).normalize(); return { cam, g: G.aperta, p: v => v.copy(c), n: v => v.copy(n), segura: t => t < 0.10 }; }
  function armario(e, cam) { // o botao de latao da folha direita (o lugar dele esta em tools/moveis/pecas_e.py)
    const f = e.folhas && e.folhas[1]; if (!f) return null; const loc = V(-0.611, 1.062, 0.036);
    return { cam, v: 1.3, g: G.latao, p: v => { f.updateWorldMatrix(true, false); return v.copy(loc).applyMatrix4(f.matrixWorld); }, n: v => v.set(0, 0, 1).transformDirection(f.matrixWorld), segura: t => t < 0.24 && Math.abs(f.rotation.y) < 1.0 };
  }
  // a: o que o jogador acabou de usar (alvoInteracao, no jogo)
  J.alvoMao = (a, cam, P) => {
    if (a.tipo === 'item') return item(a.it, cam); if (a.tipo === 'porta') return porta(a.p, cam, !!(P && P.correndo)); if (a.tipo === 'gaveta') return gaveta(a.g, cam); if (a.tipo === 'usar') return usar(a.it, cam); if (a.tipo === 'esconder') return armario(a.e, cam); return null;
  };
  J.alvoMao.G = G; J.alvoMao.pinca = pinca;
})();
