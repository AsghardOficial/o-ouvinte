// braco.js — o braco de gente: UMA conta so para o jogo inteiro (cenas, missoes, primeira pessoa, amigos, Davi, temporadas 2 e 3).
// Dado onde a mao tem de ficar, acha o ombro, o cotovelo, o giro do antebraco e o pulso do jeito que um braco de verdade consegue:
//  - o pulso, o giro do antebraco e o cotovelo tem limite (a mao nunca entorta para tras nem a manga vira mangueira);
//  - o cotovelo escolhe sozinho o melhor lado (o que deixa o pulso reto, longe do corpo, da cabeca e das pernas);
//  - em volta de um cabo redondo a mao escolhe por onde pegar (gira em volta do cano ate o pulso ficar reto);
//  - se o giro pedido for impossivel a mao cede, mas os dedos continuam em cima do objeto;
//  - com op.mem (um caderninho por braco) o cotovelo lembra de onde estava: so troca de lado se for bem melhor, e devagar (nunca da pulo).
//    num corte de camera basta esquecer (J.braco.esquece): a posicao sai so do que foi pedido, e da para ver a cena em qualquer ponto.
// Ossos: ombro -> cot -> pulso -> mao. Dedos para -Y, polegar para +Z, palma para +X (direita) ou -X (esquerda). i: 0 direita, 1 esquerda.
J.braco = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Qt = () => new THREE.Quaternion(), PI = Math.PI, lim = (x, a, c) => x < a ? a : x > c ? c : x, mix = (a, c, k) => a + (c - a) * k, sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
  // limites (radianos): pulso para a palma / para as costas da mao, para o polegar / para o minimo, giro do antebraco, cotovelo dobrado
  const L = { flexA: -1.02, flexB: 1.12, desvA: -0.38, desvB: 0.62, tor: 1.48, cot: 2.50, solta: 0.045 };
  // o tronco com roupa, em fatias: [altura, meia largura, tras, frente] (espaco do osso tronco); a cabeca e uma bola
  const CORPO = [[-0.14, 0.160, -0.112, 0.122], [0.10, 0.160, -0.112, 0.128], [0.30, 0.170, -0.112, 0.132], [0.40, 0.146, -0.112, 0.116], [0.50, 0.100, -0.092, 0.082], [0.57, 0.066, -0.066, 0.020]], NC = CORPO.length, CAB = [0, 0.715, 0.062, 0.108];
  let g_F = 0; // (corpo mais largo que o padrao: 20_forma.js)
  // quanto (m) o ponto x, y, z entra no corpo, com folga r em volta dele
  function dentro(x, y, z, r) {
    let e = 0; if (y > CORPO[0][0] && y < CORPO[NC - 1][0]) { let i = 0; while (i < NC - 2 && CORPO[i + 1][0] < y) i++; const a = CORPO[i], b = CORPO[i + 1], k = (y - a[0]) / (b[0] - a[0]), l = a[1] + (b[1] - a[1]) * k + r + g_F, zt = a[2] + (b[2] - a[2]) * k - r - g_F, zf = a[3] + (b[3] - a[3]) * k + r + g_F, m = (zf - zt) / 2, X = x / l, Z = (z - (zt + zf) / 2) / m, n = X * X + Z * Z; if (n < 1) e = (1 - Math.sqrt(n)) * Math.min(l, m); }
    const dx = x - CAB[0], dy = y - CAB[1], dz = z - CAB[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); return Math.max(e, CAB[3] + r - d);
  }

  const S = V(), W = V(), n = V(), p0 = V(), p1 = V(), r = V(), u = V(), f = V(), X = V(), Y = V(), Z = V(), a1 = V(), a2 = V(), P = V(), Hc = V(), qF = Qt(), qU = Qt(), qh = Qt(), qc = Qt(), q3 = Qt(), qm = Qt(), qt = Qt(), m1 = new THREE.Matrix4(), EY = V(0, 1, 0), EX = V(1, 0, 0);
  const C0 = V(0, -0.5, 0.8660254); // para onde a mao costuma ficar, visto do ombro. o cotovelo "natural" sai daqui e acompanha a mao
  // a base do giro do cotovelo para a direcao n (ombro -> punho): p0 = cotovelo natural (para baixo e um pouco para fora), p1 = de lado
  function natural(s) { const k = 1 / Math.max(1e-3, 1 + C0.dot(n)); a1.set(s * 0.342, -0.8138, -0.4698); a2.crossVectors(C0, n); const d = a2.dot(a1); p0.copy(a1); p0.x += (a2.y * a1.z - a2.z * a1.y) + (a2.x * d - a2.lengthSq() * a1.x) * k; p0.y += (a2.z * a1.x - a2.x * a1.z) + (a2.y * d - a2.lengthSq() * a1.y) * k; p0.z += (a2.x * a1.y - a2.y * a1.x) + (a2.z * d - a2.lengthSq() * a1.z) * k; p0.addScaledVector(n, -p0.dot(n)).normalize(); p1.crossVectors(n, p0); }

  const G = { tor: 0, flex: 0, desv: 0, w: 0 }; let g_x = 0, g_h = 0, g_d = 0, g_LA = 0, g_LB = 0; // (o triangulo de agora)
  // monta o braco com o cotovelo no giro fi: u, f (braco e antebraco), X (dobradica) e qF (antebraco sem torcer)
  function monta(fi) { const c = Math.cos(fi), q = Math.sin(fi); r.set(p0.x * c + p1.x * q, p0.y * c + p1.y * q, p0.z * c + p1.z * q); u.set(n.x * g_x + r.x * g_h, n.y * g_x + r.y * g_h, n.z * g_x + r.z * g_h); f.set(n.x * g_d - u.x, n.y * g_d - u.y, n.z * g_d - u.z).multiplyScalar(1 / g_LB); u.multiplyScalar(1 / g_LA); X.crossVectors(n, r); Y.copy(f).negate(); Z.crossVectors(X, Y); qF.setFromRotationMatrix(m1.makeBasis(X, Y, Z)); }
  // o que a mao (giro Q) pede do antebraco e do pulso, com o antebraco em qF
  function pede(Q, s) { const ax = -qF.x, ay = -qF.y, az = -qF.z, aw = qF.w, x = ax * Q.w + aw * Q.x + ay * Q.z - az * Q.y, y = ay * Q.w + aw * Q.y + az * Q.x - ax * Q.z, z = az * Q.w + aw * Q.z + ax * Q.y - ay * Q.x, w = aw * Q.w - ax * Q.x - ay * Q.y - az * Q.z; const h = Math.sqrt(y * y + w * w) || 1e-6, cs = w / h, sn = y / h, sx = cs * x - sn * z, sz = cs * z + sn * x; let t = 2 * Math.atan2(sn, cs); if (t > PI) t -= 2 * PI; else if (t < -PI) t += 2 * PI; G.tor = t; const m = Math.sqrt(sx * sx + sz * sz), al = 2 * Math.atan2(m, h), k = m > 1e-6 ? al / m : 2; G.flex = -s * sz * k; G.desv = sx * k; }
  const beira = (x, c, a, b) => { const e = x < c ? (c - x) / (c - a) : (x - c) / (b - c); return e * e + (e > 1 ? 14 * (e - 1) * (e - 1) : 0); };
  const custoPulso = () => beira(G.flex, -0.16, L.flexA, L.flexB) + beira(G.desv, 0.08, L.desvA, L.desvB) + 0.55 * beira(G.tor, 0, -L.tor, L.tor);
  // esforco do ombro e do cotovelo nesta posicao (cotovelo alto, para tras, atravessando o corpo) e o que entra no corpo e nas pernas
  function custoCorpo(s, op) {
    let c = 0; if (u.y > 0.05) c += 1.3 * (u.y - 0.05) * (u.y - 0.05); if (u.z < -0.55) c += 5 * (u.z + 0.55) * (u.z + 0.55); { const m = -s * u.x - 0.30; if (m > 0) c += 8 * m * m; }
    { // giro do ombro: o antebraco para fora (ate 43 graus) ou para dentro (ate 66) sem esforco; passou disso custa cada vez mais
      const d = 1 - u.y + 1e-3, ax = -u.z * u.x / d, ay = u.z, az = 1 - u.z * u.z / d, k = f.x * u.x + f.y * u.y + f.z * u.z, bx = f.x - k * u.x, by = f.y - k * u.y, bz = f.z - k * u.z, g = -s * Math.atan2((ay * bz - az * by) * u.x + (az * bx - ax * bz) * u.y + (ax * by - ay * bx) * u.z, ax * bx + ay * by + az * bz), w = Math.min(1, Math.sqrt(bx * bx + by * by + bz * bz) / 0.4); if (g > 0.75) c += w * 1.6 * (g - 0.75) * (g - 0.75); else if (g < -1.15) c += w * 1.6 * (g + 1.15) * (g + 1.15); }
    if (op.solto) return c;
    const ex = S.x + u.x * g_LA, ey = S.y + u.y * g_LA, ez = S.z + u.z * g_LA; let e = Math.max(0, dentro(ex, ey, ez, 0.030)); const lf = g_LB; for (let k = 0.34; k < 1.01; k += 0.33) { const px = ex + f.x * lf * k, py = ey + f.y * lf * k, pz = ez + f.z * lf * k; e = Math.max(e, dentro(px, py, pz, 0.036)); if (op.pernas) for (const q of op.pernas) e = Math.max(e, capsula(px, py, pz, q) + 0.036); if (op.obst) e = Math.max(e, op.obst(px, py, pz, 0.036)); }
    if (op.pernas) for (const q of op.pernas) e = Math.max(e, capsula(ex, ey, ez, q) + 0.030); if (op.obst) e = Math.max(e, op.obst(ex, ey, ez, 0.040)); return c + e * e * 3200;
  }
  const capsula = (x, y, z, q) => { const dx = q.b.x - q.a.x, dy = q.b.y - q.a.y, dz = q.b.z - q.a.z, k = lim(((x - q.a.x) * dx + (y - q.a.y) * dy + (z - q.a.z) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), px = x - q.a.x - dx * k, py = y - q.a.y - dy * k, pz = z - q.a.z - dz * k; return q.ra + (q.rb - q.ra) * k - Math.sqrt(px * px + py * py + pz * pz); };

  // o triangulo ombro-cotovelo-punho para o punho em w (com o cotovelo no maximo a L.cot e nunca totalmente esticado)
  function triangulo(w, LA, LB) { const mx = (LA + LB) * 0.9985, mn = Math.sqrt(LA * LA + LB * LB + 2 * LA * LB * Math.cos(L.cot)); n.copy(w).sub(S); let d = n.length(); if (d < 1e-5) { n.set(0, 0, 1); d = 1e-5; } n.multiplyScalar(1 / d); g_LA = LA; g_LB = LB; g_d = lim(d, mn, mx); g_x = (LA * LA - LB * LB + g_d * g_d) / (2 * g_d); g_h = Math.sqrt(Math.max(1e-8, LA * LA - g_x * g_x)); return d; }
  // o ombro acompanha a mao: vai um pouco para a frente e para cima quando ela esta longe, e recua quando esta perto demais
  function ombro(S0, w, LA, LB, livre) { const mx = LA + LB, mn = 0.150 * mx / 0.4805; a1.copy(w).sub(S0); const d = a1.length() || 1e-5, folga = Math.max(L.solta, livre || 0) * mx / 0.4805; let k = folga * sv((d - mx * 0.80) / (mx * 0.26)); if (d < mn * 1.35) k = -Math.min(folga * 0.8, (mn * 1.35 - d) * 0.7); S.copy(S0).addScaledVector(a1, k / d); S.y += 0.012 * mx / 0.4805 * sv((w.y - S0.y) / (0.28 * mx / 0.4805)); }

  let SERIE = 1; // (sobe a cada corte de camera: todos os bracos esquecem de onde estavam)
  const NF = 25, MF = 2.25, GIRO = 4.5, cj = new Float64Array(64), volta1 = t => { while (t > PI) t -= 2 * PI; while (t < -PI) t += 2 * PI; return t; }; let DT = 1 / 60; const passo = dt => { DT = lim(dt || 0, 0, 0.12); };
  // giros do cotovelo que sao provados: de -129 a 129 graus em volta do natural
  const rm = V(); // (a lembranca do cotovelo acompanha a mao: gira junto com a linha ombro-punho)
  // acha o melhor giro do cotovelo: media dos bons (nao o melhor de todos: assim ele nunca pula de um lado para o outro)
  function cotovelo(Q, s, op, N) {
    const M = !N && op.mem && op.mem.ok ? op.mem : null; let fm = 0, km = 0; if (M) { rm.copy(M.r).applyQuaternion(qt.setFromUnitVectors(M.n, n)); const x = rm.dot(p0), y = rm.dot(p1); km = Math.sqrt(x * x + y * y); fm = Math.atan2(y, x); }
    let fp = 0, kp = 0; if (op.polo) { a1.copy(op.polo).normalize(); const x = a1.dot(p0), y = a1.dot(p1); kp = Math.sqrt(x * x + y * y); fp = Math.atan2(y, x); } const K = N || NF, forca = op.forcaPolo === undefined ? 0.55 : op.forcaPolo; let m = 1e9;
    for (let j = 0; j < K; j++) { const fi = MF * (2 * j / (K - 1) - 1); monta(fi); let c = 0.30 * (1 - Math.cos(fi)) + forca * kp * (1 - Math.cos(fi - fp)) + 0.06 * fi * fi; if (op.arco) { const fora = Math.abs(volta1(fi - fp)) - op.arco; if (fora > 0) c += 9 * fora * fora; } if (km) c += 1.5 * km * (1 - Math.cos(fi - fm)); if (Q) { pede(Q, s); c += custoPulso(); } c += custoCorpo(s, op); cj[j] = c; if (c < m) m = c; }
    let sw = 0, sf = 0; for (let j = 0; j < K; j++) { const w = Math.exp(-(cj[j] - m) / 0.11); sw += w; sf += w * MF * (2 * j / (K - 1) - 1); } G.w = m; let fi = sf / sw; if (km > 0.08) { const d = volta1(fi - fm), mx = GIRO * DT + 0.002; if (Math.abs(d) > mx) fi = fm + (d > 0 ? mx : -mx); } return fi;
  }
  const dobra = t => { const a = Math.abs(t); return a <= L.tor ? t : (t < 0 ? -1 : 1) * L.tor * (PI - a) / (PI - L.tor); }; // (passou do limite: volta aos poucos, para nao pular de um lado para o outro)

  // em volta de um cabo: por onde a mao pega (angulo em volta do eixo e, pelo ponto c) para o pulso ficar reto
  const ha = V(), qa = Qt(), wa = V(); function gira(H, Q, g, S0, s, hm, LA, LB, op) {
    const M = op.mem && op.mem.okT ? op.mem : null, A = g.a, B = g.b, tudo = B - A > 6.2, N = tudo ? 24 : Math.max(5, Math.min(25, Math.round((B - A) / 0.22) | 1)); let m = 1e9; const c = new Float64Array(N);
    for (let j = 0; j < N; j++) { const t = tudo ? A + (B - A) * j / N : A + (B - A) * j / (N - 1); qt.setFromAxisAngle(g.e, t); ha.copy(H).sub(g.c).applyQuaternion(qt).add(g.c); qa.copy(qt).multiply(Q); wa.set(0, hm, 0).applyQuaternion(qa).add(ha); ombro(S0, wa, LA, LB, op.livre); const d = triangulo(wa, LA, LB); natural(s); cotovelo(qa, s, op, 9); const longe = Math.max(0, d - (LA + LB) * 0.995) + Math.max(0, 0.155 - d); c[j] = G.w + longe * longe * 900 + 0.10 * (1 - Math.cos(t - (g.m || 0))) + (M ? 0.8 * (1 - Math.cos(t - M.t)) : 0) + (g.fora ? 6 * Math.max(0, g.fora(ha, qa)) : 0); if (c[j] < m) m = c[j]; }
    let x = 0, y = 0; for (let j = 0; j < N; j++) { const t = tudo ? A + (B - A) * j / N : A + (B - A) * j / (N - 1), w = Math.exp(-(c[j] - m) / 0.10); x += w * Math.cos(t); y += w * Math.sin(t); } let t = Math.atan2(y, x); if (!tudo) t = lim(t, A, B); if (M) { const d = volta1(t - M.t), mx = 1.6 * DT; if (Math.abs(d) > mx) t = M.t + (d > 0 ? mx : -mx); } if (op.mem) { op.mem.t = t; op.mem.okT = true; } return t;
  }

  // R: resultado. ombro (posicao S), qO (ombro), qC (cotovelo com o giro do antebraco), qP e qM (o pulso, metade em cada osso), Q e H (onde a mao ficou de verdade)
  const R = { Hg: V(), Qg: Qt(), t: 0, S: V(), qO: Qt(), qC: Qt(), qP: Qt(), qM: Qt(), Q: Qt(), H: V(), k: 0, tor: 0, flex: 0, desv: 0, erro: 0 };
  // H, Q: onde o osso da mao tem de ficar (espaco do pai do ombro). op: { LA, LB, hm, polo, livre, piv (o ponto da mao que nao pode sair do lugar), solto (sem corpo), pernas, obst, gira }
  function resolve(i, S0, H, Q, op) {
    op = op || {}; g_F = op.folga || 0; const s = i ? 1 : -1, LA = op.LA || 0.2463, LB = op.LB || 0.2342, hm = op.hm === undefined ? 0.02 : op.hm, reto = !Q; if (op.mem && op.mem.serie !== SERIE) { op.mem.serie = SERIE; op.mem.ok = op.mem.okT = false; } if (Q) qh.copy(Q); else qh.set(0, 0, 0, 1); Hc.copy(H);
    R.t = 0; if (op.gira) { const t = R.t = gira(H, Q, op.gira, S0, s, hm, LA, LB, op); qt.setFromAxisAngle(op.gira.e, t); Hc.sub(op.gira.c).applyQuaternion(qt).add(op.gira.c); qh.premultiply(qt); }
    R.Hg.copy(Hc); R.Qg.copy(qh);
    if (op.piv) P.copy(op.piv).applyQuaternion(qh).add(Hc); qc.copy(qh); qm.copy(qh); let tc = 0, fx = 0, dv = 0;
    const lem = op.mem && op.mem.ok ? op.mem : null; let fi = 0; for (let volta = 0; volta < 4; volta++) {
      if (op.piv) Hc.copy(op.piv).applyQuaternion(qc).negate().add(P); W.set(0, hm, 0).applyQuaternion(qm).add(Hc); ombro(S0, W, LA, LB, op.livre); triangulo(W, LA, LB); natural(s); if (volta < 2) fi = cotovelo(reto ? null : qh, s, op); monta(fi); if (reto) { G.tor = G.flex = 0; G.desv = 0.06; qh.copy(qF); } else pede(qh, s);
      tc = dobra(G.tor); if (lem) tc = lem.tor + lim(tc - lem.tor, -14 * DT, 14 * DT); // giro do antebraco (nem ele da pulo); o que sobrar sai do pulso, com os dedos apontando para onde foi pedido
      a1.set(0, -1, 0).applyQuaternion(qh); a1.applyQuaternion(qt.copy(qF).invert()); { const c = Math.cos(-tc), q = Math.sin(-tc), x = a1.x * c + a1.z * q, z = -a1.x * q + a1.z * c, y = a1.y; const ro = Math.sqrt(x * x + z * z), al = Math.atan2(ro, -y), k = ro > 1e-6 ? al / ro : 0; if (Math.abs(tc - G.tor) < 1e-6) { fx = G.flex; dv = G.desv; } else { fx = -s * x * k; dv = -z * k; } }
      { const ef = fx > 0 ? fx / L.flexB : fx / L.flexA, ed = dv > 0 ? dv / L.desvB : dv / L.desvA, e = Math.sqrt(ef * ef + ed * ed); if (e > 1) { fx /= e; dv /= e; } } // (os dois juntos: o pulso todo para a frente nao vai todo para o lado)
      if (lem) { fx = lem.flex + lim(fx - lem.flex, -16 * DT, 16 * DT); dv = lem.desv + lim(dv - lem.desv, -16 * DT, 16 * DT); }
      qU.copy(qF).multiply(qt.setFromAxisAngle(EY, tc)); const al = Math.sqrt(fx * fx + dv * dv); if (al > 1e-5) { a2.set(dv / al, 0, -s * fx / al); qm.copy(qU).multiply(qt.setFromAxisAngle(a2, al / 2)); qc.copy(qm).multiply(qt); } else { qm.copy(qU); qc.copy(qU); }
    }
    if (op.mem) { const M = op.mem; if (!M.r) { M.r = V(); M.n = V(); } M.r.copy(r); M.n.copy(n); M.tor = tc; M.flex = fx; M.desv = dv; M.ok = true; }
    R.S.copy(S); a1.copy(u); X.crossVectors(n, r); Y.copy(u).negate(); Z.crossVectors(X, Y); R.qO.setFromRotationMatrix(m1.makeBasis(X, Y, Z)); q3.copy(R.qO).invert(); R.qC.copy(q3).multiply(qU); R.qP.copy(qU).invert().multiply(qm); R.qM.copy(qm).invert().multiply(qc); R.Q.copy(qc);
    R.H.copy(u).multiplyScalar(LA).add(S).addScaledVector(f, LB).add(a2.set(0, -hm, 0).applyQuaternion(qm)); R.k = Math.acos(lim(u.dot(f), -1, 1)); R.tor = tc; R.flex = fx; R.desv = dv; R.erro = op.piv ? a1.copy(op.piv).applyQuaternion(qc).add(R.H).distanceTo(P) : R.H.distanceTo(Hc); return R;
  }
  // poe o resultado nos ossos. w: quanto do braco obedece (0: a pose da animacao, 1: a mao no lugar)
  function aplica(B, w, res) { const o = res || R; if (w >= 0.9995) { B.ombro.position.copy(o.S); B.ombro.quaternion.copy(o.qO); B.cot.quaternion.copy(o.qC); if (B.pulso) { B.pulso.quaternion.copy(o.qP); B.mao.quaternion.copy(o.qM); } else B.mao.quaternion.copy(o.qP).multiply(o.qM); return; } B.ombro.position.lerp(o.S, w); B.ombro.quaternion.slerp(o.qO, w); B.cot.quaternion.slerp(o.qC, w); if (B.pulso) { B.pulso.quaternion.slerp(o.qP, w); B.mao.quaternion.slerp(o.qM, w); } else B.mao.quaternion.slerp(qt.copy(o.qP).multiply(o.qM), w); }

  // as duas coxas e canelas no espaco do tronco (so contam quando a pessoa senta ou agacha: em pe elas ficam embaixo)
  const mp = new THREE.Matrix4(), PER = () => [0, 1, 2, 3].map(k => ({ a: V(), b: V(), ra: k < 2 ? 0.078 : 0.056, rb: k < 2 ? 0.058 : 0.046 }));
  function pernas(bn, pai) { if (!bn || !bn.pernas || !bn.pernas[0].tornoz || !bn.pernas[0].quadril) return null; const C = bn.capsulas || (bn.capsulas = PER()); pai.updateWorldMatrix(true, false); mp.copy(pai.matrixWorld).invert(); bn.pernas.forEach((p, i) => { p.tornoz.updateWorldMatrix(true, false); const pos = (o, v) => v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(mp); pos(p.quadril, C[i].a); pos(p.joelho, C[i].b); C[i + 2].a.copy(C[i].b); pos(p.tornoz, C[i + 2].b); }); return Math.max(C[0].b.y, C[1].b.y) > -0.42 ? C : null; }
  // esquece: quando o braco solta; corte: a camera cortou, todo mundo esquece (a proxima conta sai limpa)
  const esquece = B => { if (B && B.mem) B.mem.ok = B.mem.okT = false; }, corte = () => { SERIE++; };

  // leva o osso da mao de um braco { ombro, cot, pulso?, mao } ate H com o giro Q (espaco do pai do ombro). w: 0 e a pose da animacao, 1 a mao no lugar.
  // no meio do caminho a mao vai em linha reta de onde esta na animacao ate o alvo, sempre com o braco inteiro certo (misturar osso por osso passava por dentro do corpo).
  // Q nulo: so a posicao importa, o pulso fica reto
  const eF = V(), hF = V(), hL = V(), sF = V(), qF1 = Qt(), qF2 = Qt(), qL = Qt();
  function leva(B, i, H, Q, w, op) {
    if (!(w > 0.001) || !B || !B.ombro || !B.mao) { esquece(B); return null; } op = op || {}; const pu = B.pulso, LA = B.cot.position.length(), LB = (pu || B.mao).position.length(), M = B.mem || (B.mem = {}); op.LA = LA; op.LB = LB; op.folga = B.folga || 0; op.hm = pu ? B.mao.position.length() : 0; op.mem = M; sF.copy(B.ombro.position); hL.copy(H); if (Q) qL.copy(Q);
    if (w < 0.999) { // de onde a mao sai: a pose da animacao
      qF1.copy(B.ombro.quaternion); eF.copy(B.cot.position).applyQuaternion(qF1).add(sF); qF1.multiply(B.cot.quaternion); hF.copy((pu || B.mao).position).applyQuaternion(qF1).add(eF); if (pu) { qF1.multiply(pu.quaternion); hF.add(a1.copy(B.mao.position).applyQuaternion(qF1)); } qF2.copy(qF1).multiply(B.mao.quaternion);
      hL.copy(hF).lerp(H, w); if (Q) qL.copy(qF2).slerp(Q, w); if (!M.ok || M.serie !== SERIE) { M.serie = SERIE; M.okT = false; M.r = M.r || V(); M.n = M.n || V(); M.n.copy(hF).sub(sF).normalize(); M.r.copy(eF).sub(sF); M.r.addScaledVector(M.n, -M.r.dot(M.n)); if (M.r.lengthSq() > 1e-7) { M.r.normalize(); M.tor = M.flex = M.desv = 0; M.ok = true; M.novo = true; } }
    }
    const lx = M.novo ? DT : -1; if (M.novo) { M.novo = false; DT = 0.12; } const r = resolve(i, sF, hL, Q ? qL : null, op); if (lx >= 0) DT = lx; aplica(B, w < 0.12 ? sv(w / 0.12) : 1, r); return r;
  }
  // esforco: quanto o pulso sofre com um resultado (0: reto)
  const esforco = r => beira(r.flex, -0.16, L.flexA, L.flexB) + beira(r.desv, 0.08, L.desvA, L.desvB) + 0.55 * beira(r.tor, 0, -L.tor, L.tor);
  return { esforco, resolve, aplica, leva, pernas, dentro, R, L, capsula, passo, esquece, corte, get dt() { return DT; }, get serie() { return SERIE; } };
})();
