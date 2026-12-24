// cena_porta.js — capitulo 3, na porta da frente. Dois finais para a fuga:
//   J.cenaPorta.perder(h): o tempo acaba; ela passa por cima deles pelo teto, cai na frente da porta, se abre inteira e pega os dois.
//   J.cenaPorta.sair(h):   eles saem; a varanda, a chuva, ela parada no vao da porta... e a porta batendo.
// Espaco da porta: origem no meio do vao, no chao; x ao longo da parede, y altura, z+ para dentro da casa, z- para a rua.
J.cenaPorta = (() => {
  const K = J.encena, { V, lim, mix, sv, entre, golpe } = K, PI = Math.PI, HP = Math.PI / 2, som = K.som, HA = 0.070, TETO = 2.98, sdD = J.cenaDavi.sons;
  const cor = (r, g, b) => new THREE.Color(r, g, b), LANTERNA = cor(1.0, 0.93, 0.80), VELA = cor(1.0, 0.66, 0.36), FRIO = cor(0.50, 0.66, 1.0), pulso = (t, a, d) => { const k = (t - a) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(k * PI) * Math.sin(k * PI); };

  // ---------- sons ----------
  const sd = {
    unha(p, f) { const o = som.sai(p, 2.4, 0.9), t = som.ag(), F = f || 1; for (let i = 0; i < 4; i++) { const q = t + i * 0.011 + Math.random() * 0.006; som.ruido(o, q, 0.010, 2700 + Math.random() * 1500, 4, 0.75 * F, 'bandpass'); som.tom(o, q, 'triangle', 820 + Math.random() * 260, 420, 0.16 * F, 0.001, 0.03); } som.tom(o, t, 'sine', 150, 70, 0.34 * F, 0.002, 0.07); },
    baque(p, f) { const o = som.sai(p, 4, 0.7), t = som.ag(), F = f || 1; som.tom(o, t, 'sine', 92, 26, 1.5 * F, 0.002, 0.55); som.tom(o, t, 'sine', 180, 60, 0.7 * F, 0.002, 0.16); som.ruido(o, t, 0.20, 260, 0.7, 1.5 * F, 'lowpass'); som.ruido(o, t, 0.06, 1500, 0.8, 0.8 * F, 'bandpass'); som.ruido(o, t + 0.05, 0.7, 520, 0.6, 0.30 * F, 'bandpass'); for (let i = 0; i < 10; i++) som.ruido(o, t + 0.08 + Math.pow(Math.random(), 1.4) * 0.7, 0.012, 1700 + Math.random() * 2600, 3, 0.20 * F, 'bandpass'); },
    osso(p, f) { const o = som.sai(p, 1.8, 0.9), t = som.ag(), F = f || 1; let q = 0; for (let i = 0; i < 7; i++) { q += 0.035 + Math.random() * 0.075; const k = 0.8 + Math.random() * 0.5; som.ruido(o, t + q, 0.012, 1900 * k, 2.6, 0.85 * F, 'bandpass'); som.tom(o, t + q, 'triangle', 430 * k, 190 * k, 0.32 * F, 0.001, 0.028); } },
    susto(f) { const a = som.A(); if (!a) return; const c = J.audio.ctx, t = som.ag(), F = f || 1, g = c.createGain(), lp = a.filtro('lowpass', 5200, 0.7); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.34 * F, t + 0.02); g.gain.setTargetAtTime(0.0001, t + 0.30, 0.42); [196, 207.6, 277.2, 293.7, 415.3, 587.3, 622.2].forEach((fr, i) => { const s = a.osc('sawtooth', fr * (1 - 0.06 * (i % 2))), q = c.createGain(); q.gain.value = 0.20; s.frequency.linearRampToValueAtTime(fr * 1.05, t + 0.25); s.connect(q).connect(lp); s.start(t); s.stop(t + 2.2); }); lp.connect(g).connect(a.sfx); som.tom(a.sfx, t, 'sine', 62, 30, 1.0 * F, 0.004, 0.9); },
    arfa(p, f, n) { const o = som.sai(p, 1.3), t = som.ag(), F = f || 1; for (let i = 0; i < (n || 2); i++) { som.ruido(o, t + i * 0.46, 0.17, 1500, 0.9, 0.20 * F, 'bandpass'); som.ruido(o, t + i * 0.46 + 0.22, 0.20, 900, 0.9, 0.24 * F, 'bandpass'); } },
    freada(p, f) { const o = som.sai(p, 1.8), t = som.ag(), F = f || 1; som.ruido(o, t, 0.26, 1250, 1.3, 0.55 * F, 'bandpass'); som.tom(o, t, 'sawtooth', 640, 520, 0.05 * F, 0.02, 0.20, som.A() && som.A().filtro('bandpass', 1300, 5)); },
    portao(p, f) { const o = som.sai(p, 5, 0.6), t = som.ag(), F = f || 1; som.tom(o, t, 'sine', 84, 30, 1.6 * F, 0.002, 0.7); som.tom(o, t, 'sine', 210, 80, 0.8 * F, 0.002, 0.18); som.ruido(o, t, 0.22, 330, 0.7, 1.7 * F, 'lowpass'); som.ruido(o, t, 0.05, 1900, 0.9, 1.0 * F, 'bandpass'); som.ruido(o, t + 0.06, 1.1, 300, 0.6, 0.35 * F, 'lowpass'); [0.10, 0.17, 0.27].forEach((d, i) => som.ruido(o, t + d, 0.03, 900 + i * 500, 2, (0.5 - i * 0.12) * F, 'bandpass')); }
  };
  J.audio.rotear(sd, { monstro: 'unha baque osso', sustos: 'susto', pessoas: 'arfa', passos: 'freada' });

  // ---------- as poses dela (cada numero vira o do quadro; duas poses se misturam) ----------
  // q: bacia; r: giro do corpo; t, p, c: tronco, pescoco, cabeca; b: boca; m: maos [lado +x, lado -x] { em, d, n, c, f }; l: pes { em, c }
  const vira = a => { const m = v => [-v[0], v[1], v[2]], r = {}; for (const k in a) r[k] = k === 'f' ? a[k] : m(a[k]); return r; }, par = a => [a, vira(a)];
  const mist = (a, b, u) => { if (typeof a === 'number') return a + (b - a) * u; if (Array.isArray(a)) return a.map((x, i) => mist(x, b[i], u)); const r = {}; for (const k in a) r[k] = mist(a[k], b[k], u); return r; };
  const veste = (B, P) => { B.corpo(P.q, P.r[0], P.r[1], P.r[2]); B.tronco(P.t, P.p, P.c); B.boca(P.b || 0); const vira = Math.cos(P.r[1]) < 0 ? -1 : 1; for (let i = 0; i < 2; i++) { const k = B.lado[i] * vira > 0 ? 0 : 1; B.perna(i, P.l[k]); B.braco(i, P.m[k]); } };
  const roteiroM = K2 => t => { let k = 0; while (k < K2.length - 1 && K2[k + 1][0] <= t) k++; const a = K2[k], b = K2[Math.min(K2.length - 1, k + 1)]; if (a === b || a[1] === b[1]) return a[1]; let u = lim((t - a[0]) / (b[0] - a[0]), 0, 1); u = b[2] === 'cai' ? u * u : b[2] === 'pula' ? 1 - (1 - u) * (1 - u) : sv(u); return mist(a[1], b[1], u); };
  const POSE = {
    // agachada na frente da porta, com as maos no chao
    baixa: { q: [0, 0.66, 0.50], r: [0.62, 0, 0], t: [0.42, 0, 0], p: [-0.62, 0, 0], c: [-0.52, 0, 0], b: 0.06, m: par({ em: [0.50, 0.015, 1.30], d: [0.22, -0.08, 1], n: [0, -1, 0], c: [0.95, 0.55, -0.25], f: [0.10, 0.16] }), l: par({ em: [0.34, 0.10, 0.34], c: [0.75, 0.35, 1] }) },
    // de pe, ocupando o vao: uma mao em cada batente
    vao: { q: [0, 1.24, 0.70], r: [0.10, 0, 0], t: [0.16, 0, 0], p: [0.16, 0, 0], c: [0.16, 0, 0], b: 0.10, m: [{ em: [1.18, 1.96, 0.055], d: [0.42, 0.90, 0.02], n: [0, 0, -1], c: [0.85, -0.45, 0.55], f: [0.16, 0.30] }, { em: [-1.06, 1.60, 0.055], d: [-0.50, 0.86, 0.02], n: [0, 0, -1], c: [-0.85, -0.60, 0.50], f: [0.14, 0.26] }], l: [{ em: [0.21, 0.075, 0.62], c: [0.3, 0.1, 1] }, { em: [-0.24, 0.075, 0.80], c: [-0.3, 0.1, 1] }] },
    // pendurada pela ponta dos dedos, com as pernas ja caindo
    solta: { q: [0, 2.02, 0.98], r: [-0.62, 0, 0], t: [-0.10, 0, 0], p: [-0.30, 0, 0], c: [-0.40, 0, 0], b: 0.15, m: par({ em: [0.46, TETO, 0.34], d: [0.2, 0.2, -1], n: [0, 1, 0], c: [0.9, -0.5, 0.4], f: [0.5, 0.8] }), l: par({ em: [0.30, 1.05, 1.22], c: [0.6, 0.4, 1] }) }
  };
  // correndo pelo teto, de barriga para cima, cabeca na frente (vai para z-): s = metros andados
  const PASSO = 1.75;
  function noTeto(o) {
    const ph = o.s / PASSO, on = Math.sin(ph * 2 * PI), y = 2.36 + 0.035 * Math.cos(ph * 4 * PI), zO = o.z - 0.86, ry = o.ry || 0, R = 0.29 * PASSO, c0 = Math.cos(ry), s0 = Math.sin(ry), W = (x, yy, z) => [o.x + (x - 0) * c0 + (z - o.z) * s0, yy, o.z - x * s0 + (z - o.z) * c0], D2 = (x, yy, z) => [x * c0 + z * s0, yy, -x * s0 + z * c0];
    const passo = (f, larg, z0) => { let u = ph + f; u -= Math.floor(u); const no = u < 0.58, k = no ? u / 0.58 : (u - 0.58) / 0.42; return { z: z0 + (no ? mix(-R, R, k) : mix(R, -R, sv(k))), baixa: no ? 0 : Math.sin(k * PI) * 0.26, larg: larg + (no ? 0 : 0.08 * Math.sin(k * PI)) }; };
    const M = [1, -1].map((s, i) => { const q = passo(i ? 0.5 : 0, 0.66, zO - 0.34); return { em: W(s * q.larg, TETO - q.baixa, q.z), d: D2(s * 0.28, 0, -1), n: [0, 1, 0], c: D2(s * 0.95, -0.95, 0.35), f: q.baixa > 0.02 ? [0.30, 0.45] : [0.12, 0.22] }; }), L = [1, -1].map((s, i) => { const q = passo(i ? 0.08 : 0.58, 0.50, o.z + 0.22); return { em: W(s * q.larg, TETO - 0.045 - q.baixa, q.z), c: D2(s * 0.95, -0.85, -0.45) }; });
    return { q: [o.x, y, o.z], r: [-HP + 0.10, ry, 0.13 * on], t: [-0.06, 0.10 * on, 0.05 * on], p: [-0.62, 0.12 * on, 0], c: [-0.70 - (o.olha || 0), -0.10 * on, 0.10 * on], b: o.b === undefined ? 0.25 : o.b, m: M, l: L };
  }

  // ---------- o que as duas cenas tem em comum: o espaco da porta, os irmaos, a lanterna, as luzes, a criatura ----------
  function base(h) {
    const casa = h.casa, porta = casa.saida, b = h.boneco || J.cfg.d.boneco, palco = new THREE.Group(); palco.name = 'cenaPorta'; palco.position.set(porta.x, 0, porta.z); palco.rotation.y = PI; h.cena.add(palco); palco.updateMatrixWorld(true);
    const ch = JSON.stringify(b) + (J.pessoa.pronto ? 'n' : 'v'), gB = J.poseAnim.guardado, A = K.ator(b, { bn: gB && gB.ch === ch && !gB.bn.grupo.parent ? gB.bn : null }); if (A.novo) J.poseAnim.guardado = { ch, bn: A.bn }; palco.add(A.raiz);
    h.davi.emCena = true; const D = K.ator(null, { bn: h.davi, escala: 0.72 }); palco.add(D.raiz);
    const lz = K.luzes(palco), L = lz.L, lanterna = J.pessoa.lanterna(J.peca('lanterna', b.lanterna), { seg: 28 }), lg = lanterna.grupo; palco.add(lg); lg.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; } });
    const lente = K.pronto(new THREE.SpriteMaterial({ map: J.textura(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,246,226,1)'); g.addColorStop(0.25, 'rgba(255,236,200,.5)'); g.addColorStop(1, 'rgba(255,220,170,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })), brilhoL = new THREE.Sprite(lente); brilhoL.position.set(0, 0, 0.14); lg.add(brilhoL);
    const M = h.monstro || null, gM = M ? { ativo: M.ativo, estado: M.estado, pos: M.pos.clone(), ry: M.ry } : null, w = (x, y, z) => palco.localToWorld(V(x, y, z)), wv = v => palco.localToWorld(v.clone()), daRaiz = (R, x, y, z) => V(x, y, z).applyQuaternion(R.raiz.quaternion).add(R.raiz.position), trilha = (R, i, KK) => K.trilhaMao(R, i, KK, palco), cam = (KK, op) => K.camera(KK, palco, op);
    const T = [], relogio = [], X = { h, casa, porta, palco, A, D, lz, L, lg, brilhoL, M, w, wv, daRaiz, trilha, cam, T, relogio, tG: 0, fora: h.fora || null, poseM: null, B: null, nova(s) { relogio.push(T.reduce((a, q) => a + q.dur, 0)); T.push(s); } };
    X.aponta = (p, a, f) => { lg.position.copy(p); lg.quaternion.setFromUnitVectors(V(0, 0, 1), a.clone().sub(p).normalize()); L.foco.p.copy(V(0, 0, 0.135).applyQuaternion(lg.quaternion).add(p)); L.foco.a.copy(a); L.foco.i = f; brilhoL.visible = f > 0.1 && lg.visible; brilhoL.scale.setScalar(0.05 + 0.02 * f / 6); };
    X.segL = K.naLanterna(lg, 1);
    X.mostraM = v => { if (!M || M.morto) return; M.ativo = !!v; M.destinoRede = null; M.vel = 0; M.pausa = 9; if (v) { M.estado = 'ouvindo'; const p = w(0, 0, 0.8); M.pos.set(p.x, 0, p.z); M.ry = PI; if (!X.B) X.B = K.bicho(M, palco); J.poseCriatura = (M2, dt, t) => { if (X.poseM && X.B) X.poseM(X.B, t); }; } else J.poseCriatura = null; };
    // mao do irmao protegendo o Davi, mao do Davi na jaqueta dele: feitas em cada tomada
    X.estado = o => {
      A.raiz.visible = o.a !== false; D.raiz.visible = o.d !== false; A.dePerto(!!o.perto, !!o.sumir); lg.visible = o.lant !== false && A.raiz.visible; A.corte(); D.corte(); A.medo(o.medo === undefined ? 0.8 : o.medo); D.medo(o.medoD === undefined ? 1 : o.medoD); A.boca(0.1); D.boca(0.1); A.esforco(0); A.alivio(0); A.choro(0); D.esforco(0); D.alivio(0); D.choro(o.choroD === undefined ? 0.45 : o.choroD); D.lagrimas(0.85, 0.9, 1);
      L.foco.cor.copy(LANTERNA); L.foco.ang = o.ang || 0.62; L.foco.pen = 0.95; L.foco.i = 0; L.ponto.cor.copy(o.vela ? VELA : FRIO); L.ponto.i = 0; J.feixeCena = !!o.feixe; J.poeiraCena = o.poeira || 0; X.mostraM(!!o.m); X.poseM = null; if (A.novo && A.bn.mostrar) A.bn.mostrar('acessorio', true);
    };
    X.irmaos = (t, p, d, op) => { // os dois correndo (ou parados) pelo caminho p/d (saida de K.percurso)
      op = op || {}; A.pose(Object.assign({ t: X.tG + t, x: p.x, y: op.ya || 0, z: p.z, ry: p.ry, fase: p.fase, mov: p.mov, corrida: p.corrida }, op.a || {})); D.pose(Object.assign({ t: X.tG + t, x: d.x, y: op.yd || 0, z: d.z, ry: d.ry, fase: d.fase * 1.39 + 0.9, mov: d.mov, corrida: d.corrida }, op.d || {})); };
    X.lampada = (casa.lampadas || []).filter(l => l.pos).sort((p, q) => p.pos.distanceTo(w(0, 2.5, 5)) - q.pos.distanceTo(w(0, 2.5, 5)))[0] || null;
    X.po = J.po3D ? J.po3D.criar(90) : null; if (X.po) palco.add(X.po.malha); const cl = V();
    X.poQuadro = (t, camera, luz) => { if (!X.po) return; cl.setFromMatrixPosition(camera.matrixWorld); palco.worldToLocal(cl); X.po.quadro(t, () => luz, cl); };
    X.solta = () => { J.poseCriatura = null; X.poseM = null; J.feixeCena = false; J.poeiraCena = 0; if (X.B) { X.B.volta(); X.B = null; } casa.soTerreo = false; if (X.fora && X.fora.luzPadrao) X.fora.luzPadrao(); };
    X.limpa = () => { X.solta(); if (A.novo && A.bn.mostrar) A.bn.mostrar('acessorio', true); A.soltar(); if (X.po) X.po.descartar(); h.cena.remove(palco); lente.map.dispose(); lente.dispose(); };
    X.devolveDavi = (x, z, ry) => { const bn = h.davi, p = w(x, 0, z); D.soltar(); h.cena.add(bn.grupo); bn.grupo.scale.setScalar(0.72); bn.grupo.position.set(p.x, 0, p.z); bn.grupo.rotation.set(0, ry, 0); bn.grupo.visible = true; if (bn.semLanterna) bn.semLanterna(false); if (bn.medo) bn.medo(0.45); if (bn.choro) { bn.choro(0.1); bn.rosto(0.85, 0.8, 0.6); } if (bn.boca) bn.boca(0); bn.trilhaNova = true; };
    X.devolveM = () => { if (!M || !gM) return; M.pos.copy(gM.pos); M.ry = gM.ry; M.estado = gM.estado; M.ativo = gM.ativo; M.vel = 0; };
    return X;
  }
  const raio = X => { if (X.casa.relampago) X.casa.relampago(); }, urro = X => { if (X.M && X.M.emissor && X.M.emissor.urro) X.M.emissor.urro(); }, passo = (X, x, z, f) => () => som.nome('passo', X.w(x, 0, z), f || 1);

  // ====================================================================== o tempo acabou
  function montarPerder(h) {
    const X = base(h), { A, D, L, w, wv, daRaiz, trilha, cam, nova, aponta, segL, estado, irmaos, casa, fora } = X, suave = !!J.cfg.d.sustoSuave, treme = !!J.cfg.d.tremor, falta = h.falta || 0, conta = J.fuga && J.fuga.conta, TOTAL = h.total || 10; casa.soTerreo = true;
    const maos = (peso) => { if (A.novo && D.novo && J.pessoa.maosDadas) J.pessoa.maosDadas(A.bn, 0, D.bn, 1, peso === undefined ? 1 : peso); }, relogioCena = (t0, t) => { if (conta && h.relogio !== false) conta.tempo(Math.max(0, falta * (1 - (t0 + t) / 3.42)), TOTAL); }; // (o que faltava acaba quando ela cai na frente da porta)
    const rua = f => { if (fora) fora.luz([0, 3.3, 5.2], null, f, 14); }; if (fora) fora.mostrar(true); rua(1.9);

    // ===== 1. a corrida ate a porta: as lampadas morrem atras, e alguma coisa vem pelo teto =====
    nova((() => {
      const pA = K.percurso([[0, 1.66, 11.9, PI], [1.15, 1.62, 6.7, PI + 0.03], [1.95, 1.05, 3.35, PI + 0.22], [2.75, 0.42, 1.75, PI + 0.20]]), pD = K.percurso([[0, 2.12, 11.6, PI], [1.15, 2.08, 6.4, PI + 0.03], [1.95, 1.50, 3.05, PI + 0.22], [2.75, 0.88, 1.45, PI + 0.20]]), cm = cam([[0, 1.42, 0.60, 0.72, 1.30, 1.12, 8.5, 38], [1.25, 1.44, 0.63, 0.80, 1.00, 1.30, 5.5, 44], [1.95, 1.46, 0.66, 0.86, 0.30, 2.00, 4.0, 58], [2.75, 1.48, 0.70, 0.92, 0.05, 2.70, 2.0, 68]], { mao: 0.012, treme: t => treme ? 0.012 + 0.030 * pulso(t, 1.5, 1.1) : 0 }), mE = trilha(A, 1, [[0, segL]]);
      const bx = t => mix(1.15, -0.95, entre(t, 0.55, 1.50)) + 1.25 * entre(t, 1.72, 2.45), bz = t => 14.6 - 5.55 * t;
      const poe = t => (B, t2) => { void t2; veste(B, noTeto({ x: bx(t), z: bz(t), s: 5.6 * t, ry: 0.30 * (entre(t, 0.5, 0.9) - entre(t, 1.2, 1.6)) - 0.22 * pulso(t, 1.7, 0.9), olha: 0.35, b: 0.30 + 0.35 * entre(t, 1.4, 2.0) })); };
      const pisa = []; for (let k = 0; k < 9; k++) pisa.push([0.06 + k * 0.29, () => { const p = pA(0.06 + k * 0.29); som.nome('passo', w(p.x, 0, p.z), 1); }]); for (let k = 0; k < 13; k++) { const q = 0.20 + k * 0.185; pisa.push([q, () => sd.unha(w(bx(q), 2.9, bz(q) - 1), 0.55 + 0.05 * k)]); }
      return { dur: 2.75, cam: cm, ini() { estado({ m: 1, vela: 1, ang: 0.62, feixe: 1, poeira: 0.6 }); if (X.lampada) { X.lampada.modo = 'acesa'; } }, ev: [[0.02, () => sd.arfa(w(1.5, 1.4, 6), 1, 5)], [0.5, () => sdD.rosna(w(1, 2.6, 11), 2.2, 0.9)], [1.62, () => { if (X.lampada) X.lampada.modo = 'apagada'; if (J.fuga) J.fuga.sons.estoura(w(0, 2.5, 5), 1); }], ...pisa],
        quadro(t, dt) {
          relogioCena(0, t); X.poseM = poe(t); const p = pA(t), d = pD(t); irmaos(t, p, d); aponta(A.doOmbro(1, 0.06, -0.41 + 0.03 * Math.sin(p.fase * 2), 0.24), daRaiz(A, 0.25 + 0.35 * Math.sin(p.fase), 0.85, 6), 3.0); A.mao(1, mE(t)); maos(); A.olhar(w(0, 1.2, -3), dt); D.olhar(t > 1.0 && t < 1.5 ? w(0.6, 2.6, 8) : w(0, 1.1, -3), dt); A.boca(0.35 + 0.15 * Math.sin(t * 13)); D.boca(0.45);
          const v = 1 - entre(t, 1.62, 1.68); L.ponto.p.set(mix(0.2, -0.1, v), mix(1.9, 2.35, v), mix(0.6, 4.6, v)); L.ponto.cor.copy(v > 0.5 ? VELA : FRIO); L.ponto.d = mix(8, 7, v); L.ponto.i = mix(1.15, 1.5, v);
        } };
    })());

    // ===== 2. por cima do ombro: a porta aberta, a chuva... e ela cai na frente =====
    const QUEDA = 0.68;
    nova((() => {
      const pA = K.percurso([[0, 0.80, 3.95, PI + 0.10], [0.42, 0.60, 2.88, PI + 0.12], [0.80, 0.50, 2.38, PI + 0.14], [1.25, 0.48, 2.38, PI + 0.16], [2.35, 0.50, 2.56, PI + 0.16]]), pD = K.percurso([[0, 1.26, 3.70, PI + 0.10], [0.42, 1.06, 2.66, PI + 0.12], [0.80, 0.96, 2.26, PI + 0.16], [1.25, 0.95, 2.36, PI + 0.22], [2.35, 0.93, 2.78, PI + 0.24]]);
      const cm = cam([[0, -1.02, 1.52, 5.55, 0.26, 1.20, 0.3, 45], [0.7, -0.96, 1.40, 4.85, 0.24, 1.12, 0.4, 45], [2.35, -0.90, 1.26, 4.55, 0.22, 0.98, 0.6, 41]], { mao: 0.010, treme: t => treme ? 0.010 + 0.11 * golpe(t, QUEDA, 7) : 0 }), mE = trilha(A, 1, [[0, segL]]), mD = trilha(A, 0, [[0.95, 0], [1.40, { em: [0.86, 1.04, 2.16], d: [0.75, 0.15, -0.35], n: [0.1, 0, 1], f: 'aberta', c: [0.6, -0.8, 0.6] }]]);
      const alto = mist(POSE.solta, POSE.solta, 0), pm = roteiroM([[0, noTeto({ x: 0, z: 1.55, s: 0.2, olha: 0.2 })], [0.36, alto], [QUEDA, POSE.baixa, 'cai'], [2.35, POSE.baixa]]);
      return { dur: 2.35, cam: cm, ini() { estado({ m: 1, ang: 0.55, feixe: 1, poeira: 0.8 }); if (X.lampada) X.lampada.modo = 'apagada'; if (X.po) { X.po.limpar(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, v = 0.9 + Math.random() * 0.8; X.po.nuvem({ t: QUEDA + Math.random() * 0.03, p: V(Math.cos(a) * 0.25, 0.05, 0.75 + Math.sin(a) * 0.25), v: V(Math.cos(a) * v, 0.18 + Math.random() * 0.35, Math.sin(a) * v), r0: 0.08, r1: 0.34 + Math.random() * 0.22, dur: 1.5 + Math.random() * 0.7, a: 0.22, chao: 0.05 }); } for (let i = 0; i < 9; i++) X.po.nuvem({ t: 0.30 + Math.random() * 0.1, p: V((Math.random() - 0.5) * 1.1, 2.9, 0.5 + Math.random() * 0.8), v: V((Math.random() - 0.5) * 0.2, -0.9, 0), r0: 0.05, r1: 0.26, dur: 1.4, a: 0.20 }); } },
        ev: [[0.05, passo(X, 0.6, 3.4, 1)], [0.32, passo(X, 0.5, 2.8, 1)], [0.36, () => sdD.garra(w(0, 2.9, 0.4), 1)], [0.58, () => sd.freada(w(0.3, 0, 2.2), 1)], [QUEDA, () => { sd.baque(w(0, 0.1, 0.8), 1.15); sd.unha(w(0, 0, 1.2), 1.2); }], [QUEDA + 0.10, () => sd.susto(suave ? 0.4 : 0.85)], [QUEDA + 0.22, () => raio(X)], [1.30, () => sdD.rosna(w(0, 0.8, 0.8), 1.6, 1)]],
        quadro(t, dt, camera) {
          relogioCena(2.75, t); const res = 0.014 * Math.sin(t * 4.4), P0 = pm(t); X.poseM = B => { const q = P0.q; veste(B, t > QUEDA ? Object.assign({}, P0, { q: [q[0], q[1] - 0.13 * golpe(t, QUEDA, 9) + res, q[2]], t: [P0.t[0] + 0.10 * golpe(t, QUEDA, 8) + res, 0, 0], c: [P0.c[0] + 0.55 * golpe(t, QUEDA, 5), 0, 0.30 * entre(t, 1.55, 1.95)] }) : P0); };
          const p = pA(t), d = pD(t), fr = pulso(t, 0.50, 0.75), rec = entre(t, 1.0, 1.5); irmaos(t, p, d, { a: { tronco: [0.16 * (1 - entre(t, 0.4, 0.6)) - 0.30 * fr - 0.02 * rec, 0, 0], inclina: -0.2 * fr }, d: { tronco: [0.16 * (1 - entre(t, 0.4, 0.6)) - 0.26 * fr + 0.10 * rec, 0.25 * rec, 0], inclina: -0.2 * fr } });
          const sobe = entre(t, 0.75, 1.35); aponta(A.doOmbro(1, 0.07, -0.41 + 0.07 * sobe, 0.25), V(0.05 + 0.03 * Math.sin(t * 23), mix(0.55, 0.95, sobe) + 0.02 * Math.sin(t * 31), mix(-2, 0.75, sobe)), mix(4.0, 2.3, sobe)); A.mao(1, mE(t)); if (t < 0.95) maos(1 - entre(t, 0.8, 0.95)); A.mao(0, mD(t)); A.olhar(t < 0.42 ? w(0, 1.1, -3) : w(0, mix(2.0, 0.9, entre(t, 0.45, 0.75)), 0.8), dt, 1, { vel: 12 }); D.olhar(t < 0.42 ? w(0, 1.1, -3) : w(0, mix(2.0, 0.9, entre(t, 0.45, 0.75)), 0.8), dt, 1, { vel: 12 });
          L.ponto.p.set(-1.6, 1.9, 2.4); L.ponto.d = 5.5; L.ponto.i = 0.55; const br = casa.clarao || 0; X.poQuadro(t, camera, [0.10 + 0.5 * br, 0.13 + 0.55 * br, 0.20 + 0.7 * br]);
        } };
    })());

    // ===== 3. ela se levanta e ocupa a porta inteira =====
    nova((() => {
      const mAlta = POSE.vao, meio = Object.assign({}, mist(POSE.baixa, mAlta, 0.55), { m: [mAlta.m[0], POSE.baixa.m[1]] }), pm = roteiroM([[0, POSE.baixa], [0.25, POSE.baixa], [1.0, meio], [1.75, mAlta], [3.3, mAlta]]);
      const cm = cam([[0, 0.24, 0.86, 3.05, 0.0, 0.72, 0.7, 50], [0.5, 0.24, 0.86, 3.05, 0.0, 0.90, 0.7, 51], [1.75, 0.20, 0.80, 3.12, 0.02, 1.70, 0.6, 60], [3.3, 0.16, 0.84, 2.90, 0.02, 1.85, 0.6, 59]], { mao: 0.009, treme: () => treme ? 0.006 : 0 });
      return { dur: 3.3, cam: cm, ini() { estado({ a: false, d: false, m: 1, ang: 0.42, feixe: 1, poeira: 0.8 }); rua(0.75); }, ev: [[0.20, () => sd.osso(w(0, 1, 0.6), 0.9)], [0.85, () => { sd.unha(w(-1, 1.9, 0.1), 1.2); sd.osso(w(0, 1.6, 0.6), 0.8); }], [1.62, () => { sd.unha(w(1, 1.6, 0.1), 1.2); }], [1.05, () => raio(X)], [2.10, () => sd.osso(w(0, 2.4, 0.9), 1.2)], [2.35, () => sdD.rosna(w(0, 2.3, 0.9), 1.6, 1.2)], [2.55, () => raio(X)], [0.3, () => sd.arfa(w(0.3, 1.4, 3), 0.8, 6)]],
        quadro(t) {
          relogioCena(5.1, t); const P0 = pm(t), tomba = entre(t, 2.02, 2.28), r = 0.010 * Math.sin(t * 5), abre = entre(t, 2.3, 3.1); X.poseM = B => veste(B, Object.assign({}, P0, { t: [P0.t[0] + r, 0, 0.05 * tomba], p: [P0.p[0] + 0.10 * abre, 0, 0.16 * tomba], c: [P0.c[0] + 0.16 * abre, 0, 0.52 * tomba + 0.04 * Math.sin(t * 37) * pulso(t, 2.0, 0.5)], b: 0.08 + 0.55 * abre }));
          const s = entre(t, 0.35, 2.2), q = V(0.03 * Math.sin(t * 19) + 0.12, mix(0.62, 2.22, s) + 0.022 * Math.sin(t * 27), 0.85); aponta(V(0.42, 1.02, 2.95), q, mix(1.7, 2.5, s) * (1 - 0.55 * pulso(t, 1.25, 0.16) - 0.6 * pulso(t, 2.62, 0.12))); X.brilhoL.visible = false; L.ponto.p.set(-0.9, 0.35, 2.0); L.ponto.d = 3.2; L.ponto.i = 0.28;
        } };
    })());

    // ===== 4. o rosto dos dois: ele poe o irmao atras dele, e a mesa barra o caminho =====
    nova((() => {
      const pA = K.percurso([[0, 0.02, 2.30, PI], [0.7, 0.02, 2.44, PI], [1.7, 0.03, 2.95, PI], [2.3, 0.03, 2.98, PI]]), pD = K.percurso([[0, 0.72, 2.28, PI + 0.10], [0.55, 0.70, 2.56, PI + 0.16], [1.6, 0.64, 3.04, PI + 0.24], [2.3, 0.64, 3.06, PI + 0.24]]), cm = cam([[0, 0.06, 1.84, 0.80, 0.36, 1.27, 2.5, 35], [2.3, 0.14, 1.74, 1.10, 0.34, 1.29, 3.0, 29]], { mao: 0.007 }), mE = trilha(A, 1, [[0, segL]]);
      const mA = trilha(A, 0, [[0, { em: [0.46, 0.98, 2.16], d: [0.55, -0.80, 0.20], n: [0, 0.1, 1], f: 'aberta', c: [0.9, -0.2, 0.5] }], [0.7, { em: [0.44, 0.96, 2.50], d: [0.45, -0.85, 0.25], n: [0, 0.1, 1], f: 'aberta', c: [0.9, -0.2, 0.5] }], [1.7, { em: [0.42, 0.95, 3.02], d: [0.40, -0.85, 0.25], n: [0, 0.1, 1], f: 'aberta', c: [0.9, -0.2, 0.5] }]]);
      // o Davi: a mao esquerda agarra a manga do irmao, a direita fechada no peito
      const noPeito = { em: [-0.055, 0.845, -0.150], d: [-0.52, 0.80, 0], n: [0.2, -0.15, 0.97], f: 'concha', c: [0.5, -1, -0.1], fc: 0.5, mexe: t => { const q = pD(t); return [q.x, 0, q.z]; } }, naManga = { pega: { cabo: 0.046, p: [0, -0.150, 0], d: [0, 1, 0], lado: [0, 0, 1], ob: 0.15 }, ob: A.bn.bracos ? A.bn.bracos[0].cot : null, gira: 0.9, palma: [0.1, 0, 1], livre: 0.04 };
      const mDm = [trilha(D, 0, [[0.15, 0], [0.75, noPeito]]), A.novo && D.novo ? trilha(D, 1, [[0.35, 0], [0.85, naManga]]) : () => null];
      return { dur: 2.3, texto: '[Você] "Davi... fica atrás de mim."', cam: cm, ini() { estado({ m: 0, perto: 1, medo: 1, ang: 0.60 }); rua(1.6); }, ev: [[0.55, passo(X, 0, 2.5, 0.7)], [0.95, passo(X, 0, 2.8, 0.7)], [1.35, passo(X, 0, 3.0, 0.7)], [1.62, () => { som.solta(w(0, 0.9, 3.7), 1.2); sd.arfa(w(0, 1.4, 3), 0.9, 2); }], [1.1, () => raio(X)], [0.1, () => sdD.choro(w(0.3, 1, 3), { n: 1, f: 0.5 })]],
        quadro(t, dt) {
          relogioCena(8.4, t); const p = pA(t), d = pD(t), mede = 0.012 * Math.sin(t * 24), bate = golpe(t, 1.62, 6); irmaos(t, Object.assign({}, p, { fase: -p.fase }), Object.assign({}, d, { fase: -d.fase }), { a: { tronco: [-0.06 + 0.10 * bate, -0.05, 0] }, d: { tronco: [0.08, 0.10, 0.16 * entre(t, 0.5, 1.1)] } });
          aponta(A.doOmbro(1, 0.05, -0.30 + 0.02 * Math.sin(t * 3), 0.30), V(-0.36 + mede * 4, 2.35 + mede * 3, 0.95), 0.9); A.mao(1, mE(t)); A.mao(0, mA(t)); D.mao(0, mDm[0](t)); D.mao(1, mDm[1](t)); A.olhar(w(-0.15, 2.35, 0.9), dt, 1, { vel: 9 }); D.olhar(w(-0.15, 2.30, 0.9), dt, 1, { vel: 9 }); A.boca(t > 0.3 && t < 1.7 ? 0.20 + 0.45 * Math.abs(Math.sin((t - 0.3) * 9.5)) * (0.6 + 0.4 * Math.sin(t * 4)) : 0.22); D.boca(0.35); const br = casa.clarao || 0;
          L.ponto.p.set(-1.15, 1.75, 1.35); L.ponto.d = 5; L.ponto.i = (1.0 + 2.4 * br) * (1 - 0.35 * entre(t, 1.5, 2.3));
        } };
    })());

    // ===== 5. nos olhos dele: ela vem =====
    nova((() => {
      const T0 = 0.46, T1 = T0 + (suave ? 0.50 : 0.34), CHAO = T1 + 0.36, FIM = suave ? 1.35 : 2.75, BOTE = CHAO + 1.32, olho = V(0.03, 1.60, 2.98), recua = Object.assign({}, POSE.vao, { q: [0, 1.10, 0.62], r: [0.30, 0, 0], t: [0.30, 0, 0], p: [-0.20, 0, 0], c: [-0.24, 0, 0.16], b: 0.35 });
      const bote = { q: [0, 1.06, 1.42], r: [0.92, 0, 0], t: [0.14, 0, 0], p: [-0.52, 0, 0], c: [-0.40, 0, 0.05], b: 1, m: par({ em: [0.40, 1.44, 2.86], d: [-0.12, -0.05, 1], n: [-0.9, -0.35, -0.1], c: [0.95, 0.25, -0.2], f: [0.30, 0.42] }), l: [{ em: [0.24, 0.10, 0.62], c: [0.35, 0.2, 1] }, { em: [-0.22, 0.09, 1.60], c: [-0.35, 0.3, 1] }] };
      const cima = { q: [0, 0.80, 2.05], r: [1.22, 0, 0], t: [0.20, 0, 0], p: [-0.12, 0, 0], c: [0.42, 0, 0.10], b: 0.22, m: par({ em: [0.36, 0.015, 3.40], d: [0.12, -0.05, 1], n: [0, -1, 0], c: [0.95, 0.5, -0.2], f: [0.15, 0.25] }), l: [{ em: [0.36, 0.09, 1.55], c: [0.8, 0.3, 0.9] }, { em: [-0.36, 0.09, 1.72], c: [-0.8, 0.3, 0.9] }] };
      const pm = roteiroM(suave ? [[0, POSE.vao], [T0 - 0.06, recua], [T1, mist(recua, bote, 0.72), 'cai'], [FIM, mist(recua, bote, 0.80)]] : [[0, POSE.vao], [T0 - 0.06, recua], [T1, bote, 'cai'], [CHAO, mist(bote, cima, 0.8)], [CHAO + 0.25, cima], [FIM, cima]]);
      // no chao, o rosto dela desce ate o dele: primeiro escuta (a cabeca tomba e mostra a orelha), depois encara, escancara a boca e morde
      const perto = suave ? null : K.curva([[T1, 1.15], [CHAO, 0.88], [CHAO + 0.40, 0.52], [CHAO + 0.88, 0.45], [CHAO + 1.15, 0.52], [BOTE, 0.05], [FIM, 0.03]]), abreB = suave ? null : K.curva([[T1, 1], [CHAO + 0.20, 0.16], [CHAO + 0.78, 0.10], [CHAO + 0.94, 0.70], [CHAO + 1.12, 1.30], [BOTE, 1.45], [FIM, 1.4]]), bo = V(), alvoB = V(), dC = V();
      const cC = suave ? null : K.curva([[0, 0.03, 1.60, 2.98, 0.0, 2.05, 0.9], [T1 - 0.04, 0.03, 1.57, 3.02, 0.0, 1.70, 1.9], [T1 + 0.10, 0.06, 1.40, 3.16, 0.05, 1.72, 2.2], [CHAO, 0.10, 0.36, 3.42, 0.04, 1.25, 2.72], [CHAO + 0.14, 0.10, 0.30, 3.44, 0.02, 1.30, 2.86], [CHAO + 0.6, 0.08, 0.29, 3.44, 0.0, 1.20, 2.94], [FIM, 0.06, 0.28, 3.44, 0.0, 1.10, 2.98]]), a = V(), b = V();
      return { dur: FIM, ini() { estado({ a: false, d: false, m: 1, ang: 0.60 }); X.preto = false; rua(0.8); }, ev: [[0.02, () => sdD.rosna(w(0, 2.2, 1), 0.7, 1.3)], [T0 - 0.02, () => { urro(X); if (!suave) J.audio.grito(); sd.susto(suave ? 0.35 : 1); if (navigator.vibrate) try { navigator.vibrate([90, 40, 160, 40, 300]); } catch (e) {} }], [T1, () => sd.baque(w(0, 1, 3), 1)], ...(suave ? [] : [[CHAO, () => { sd.baque(w(0, 0.1, 3.3), 1.2); sd.unha(w(0, 0.1, 3.4), 1.4); }], [CHAO + 0.22, () => sdD.rosna(w(0, 0.8, 2.9), 0.9, 1.4)], [CHAO + 0.80, () => { sd.osso(w(0, 0.6, 3.2), 1.2); if (X.M) X.M.estado = 'cacando'; }], [CHAO + 0.98, () => { urro(X); }], [BOTE - 0.02, () => { sd.osso(w(0, 0.4, 3.3), 1.5); sd.baque(w(0, 0.3, 3.4), 1.2); }]])],
        cam(camera, t) {
          let tr = treme && !suave ? 0.010 + 0.05 * golpe(t, T1, 6) + 0.09 * golpe(t, CHAO, 8) : 0.002; if (cC) { const v = cC(t); a.set(v[0], v[1], v[2]); b.set(v[3], v[4], v[5]); } else { a.copy(olho); b.set(0, mix(2.05, 1.85, entre(t, T0, T1)), 1.2); }
          a.x += (Math.random() - 0.5) * tr; a.y += (Math.random() - 0.5) * tr; b.x += (Math.random() - 0.5) * tr * 1.5; b.y += (Math.random() - 0.5) * tr * 1.5; X.palco.localToWorld(a); X.palco.localToWorld(b); camera.position.copy(a); camera.up.set(0, 1, 0); camera.lookAt(b); if (!suave) camera.rotateZ(0.22 * entre(t, T1, CHAO) - 0.10 * entre(t, CHAO, CHAO + 0.5)); const fv = mix(60, suave ? 56 : 72, entre(t, T0, T1)); if (Math.abs(camera.fov - fv) > 0.01) { camera.fov = fv; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
        },
        quadro(t) {
          relogioCena(10.7, t); const P0 = pm(t), r = 0.03 * Math.sin(t * 41) * entre(t, T0, T1); X.poseM = B => {
            const P1 = Object.assign({}, P0, { c: [P0.c[0] + r * 0.6, r, P0.c[2]] }); if (suave || t < T1 - 0.02) { veste(B, P1); return; }
            const k = entre(t, T1, CHAO + 0.05), esc = entre(t, CHAO + 0.16, CHAO + 0.42) * (1 - entre(t, CHAO + 0.74, CHAO + 0.86)), tr = 0.02 * Math.sin(t * 37) * entre(t, CHAO + 0.9, CHAO + 1.1), sobeC = entre(t, CHAO + 0.82, CHAO + 1.05); P1.b = mix(P1.b, abreB(t)[0], k);
            veste(B, P1); const mundoC = a, aL = X.palco.worldToLocal(a.clone()); dC.copy(X.palco.worldToLocal(b.clone())).sub(aL).normalize(); alvoB.copy(aL).addScaledVector(dC, perto(t)[0]); // (a e b: camera e alvo dela, no mundo)
            for (let v = 0; v < 2; v++) { B.encara(mundoC, 0.62 * esc + 0.10 * (1 - esc) + tr, 0.95 * esc + tr, k, 0.42 * sobeC); B.bocaEm(bo); P1.q = [P1.q[0] + (alvoB.x - bo.x) * k, P1.q[1] + (alvoB.y - bo.y) * k, P1.q[2] + (alvoB.z - bo.z) * k]; veste(B, P1); }
            B.encara(mundoC, 0.62 * esc + 0.10 * (1 - esc) + tr, 0.95 * esc + tr, k, 0.42 * sobeC);
          }; const cai = suave ? 0 : entre(t, T1, CHAO);
          { const vem = entre(t, T0, T1); L.foco.p.set(mix(0.26, 0.66, cai), mix(1.10, 0.09, cai), mix(2.98, 3.52, cai)); L.foco.a.set(0.02, mix(mix(2.0, 1.66, vem), 0.85, cai), mix(mix(0.95, 2.36, vem), 2.86, cai)); if (!suave && cai > 0 && dC.lengthSq() > 0.1) L.foco.a.lerp(alvoB, cai); } L.foco.i = mix(2.3, suave ? 1.2 : 1.35, entre(t, T0, T1)) * (1 - 0.7 * pulso(t, T1 + 0.05, 0.12)); L.ponto.p.set(0.4, 0.9, 3.3); L.ponto.d = 2.2; L.ponto.i = 0.20;
          const p = suave ? entre(t, T1 + 0.15, FIM - 0.05) : (t > BOTE + 0.03 ? 1 : 0); preto(p);
        } };
    })());

    const fim = () => { // depois: o hall vazio, a porta aberta para a chuva (atras da tela de fim)
      X.solta(); const P = h.jog && h.jog.P; if (P && P.pos && P.vivo !== false && !P.escapou) { const q = w(0.2, 0, 4.2); q.x = w(1.0, 0, 0).x; P.pos.set(q.x, 0, q.z); if (casa.colidir) casa.colidir(P.pos, P.raio || 0.3); P.yaw = PI; P.pitch = 0; P.travado = true; if (P.vel && P.vel.set) P.vel.set(0, 0, 0); }
      X.devolveDavi(0.6, 6.5, 0); h.davi.grupo.visible = false; X.devolveM(); if (X.M && h.autoridade !== false) { X.M.teleportar(w(0, 0, 12)); X.M.ativo = false; } if (conta) conta.fecha(); preto(1); solteiPreto(3200);
    };
    const S = { tomadas: X.T, luz: X.lz, palco: X.palco, fim, antes(k) { X.tG = X.relogio[k]; }, limpar() { X.limpa(); } }, c = K.cena(S); Object.assign(c, { X, A, D, palco: X.palco, L, w, estado }); X.lz.ligar(); return c;
  }

  // ====================================================================== eles conseguem sair
  function montarSair(h) {
    const X = base(h), { A, D, L, w, wv, daRaiz, trilha, cam, nova, aponta, segL, estado, irmaos, casa, fora, porta } = X, treme = !!J.cfg.d.tremor, chao = z => -0.15 * entre(-z, 2.95, 3.45), aberta = porta.alvo, gira = v => { porta.ang = v; if (porta.pivo) porta.pivo.rotation.y = v; }; casa.soTerreo = true;
    const maos = p => { if (A.novo && D.novo && J.pessoa.maosDadas) J.pessoa.maosDadas(A.bn, 0, D.bn, 1, p === undefined ? 1 : p); }; if (fora) { fora.mostrar(true); fora.luz([0.6, 5.4, 9.0], null, 2.1, 19); } if (X.lampada) X.lampada.modo = 'apagada';
    const viva = !!X.M && !X.M.morto; if (!viva) X.M = null; const dela = f => () => { if (viva) f(); }; // (o Gato ja destruiu a criatura: a porta bate sozinha)
    // dentro do vao da porta, curvada para caber: uma mao em cada batente, pelo lado de fora
    const VAO = { q: [0, 1.02, 0.34], r: [0.26, 0, 0], t: [0.30, 0, 0], p: [-0.10, 0, 0], c: [-0.12, 0, 0], b: 0.12, m: [{ em: [0.96, 1.46, -0.50], d: [0.62, 0.70, 0.10], n: [0, 0, 1], c: [0.80, -0.55, -0.35], f: [0.22, 0.42] }, { em: [-0.97, 1.16, -0.50], d: [-0.70, 0.60, 0.10], n: [0, 0, 1], c: [-0.80, -0.60, -0.35], f: [0.22, 0.42] }], l: [{ em: [0.24, 0.09, 0.42], c: [0.35, 0.1, -1] }, { em: [-0.25, 0.09, 0.12], c: [-0.35, 0.1, -1] }] };
    // (ela olha para a rua: o corpo vira de costas para o fundo da casa)
    const praRua = P => { const v = q => [q[0], q[1], q[2]], R = Object.assign({}, P, { r: [P.r[0], PI, P.r[2]] }); R.q = v(P.q); return R; };
    const FUNDO = Object.assign({}, VAO, { q: [0.15, 1.10, 2.6], m: [{ em: [0.55, 0.70, 2.0], d: [0, -1, -0.2], n: [-1, 0, 0], c: [0.8, -0.2, 0.6], f: [0.4, 0.5] }, { em: [-0.40, 0.70, 2.0], d: [0, -1, -0.2], n: [1, 0, 0], c: [-0.8, -0.2, 0.6], f: [0.4, 0.5] }], l: [{ em: [0.35, 0.09, 2.7], c: [0.3, 0.1, -1] }, { em: [-0.10, 0.09, 2.4], c: [-0.3, 0.1, -1] }] });

    // ===== 1. saem correndo de maos dadas, a varanda, a chuva =====
    nova((() => {
      const pA = K.percurso([[0, -0.22, 1.6, PI], [0.55, -0.20, -0.9, PI], [1.10, -0.16, -3.4, PI], [1.75, 0.10, -6.2, PI - 0.08], [2.7, 0.75, -10.2, PI - 0.14]]), pD = K.percurso([[0, 0.25, 1.3, PI], [0.55, 0.27, -1.2, PI], [1.10, 0.31, -3.7, PI], [1.75, 0.56, -6.5, PI - 0.08], [2.7, 1.20, -10.5, PI - 0.14]]), mE = trilha(A, 1, [[0, segL]]);
      const cm = cam([[0, -1.9, 0.92, -8.8, 0.0, 1.35, -0.4, 36], [1.2, -1.85, 0.88, -8.9, 0.05, 1.15, -2.6, 38], [2.0, -1.75, 0.90, -9.2, 0.35, 1.02, -6.6, 46], [2.7, -1.65, 0.96, -9.5, 1.0, 0.98, -9.6, 58]], { mao: 0.012, treme: t => treme ? 0.008 + 0.012 * pulso(t, 1.4, 1.2) : 0 }), pisa = []; for (let k = 0; k < 9; k++) { const q = 0.10 + k * 0.28; pisa.push([q, () => { const p = pA(q); som.nome(p.z < -3.2 ? 'passoGrama' : 'passo', w(p.x, 0, p.z), 1); }]); }
      return { dur: 2.7, cam: cm, ini() { estado({ m: 0, ang: 0.55, medo: 0.7 }); gira(aberta); }, ev: [[0.05, () => sd.arfa(w(0, 1.4, -1), 1, 5)], [0.75, () => raio(X)], ...pisa],
        quadro(t, dt) { const p = pA(t), d = pD(t); irmaos(t, p, d, { ya: chao(p.z), yd: chao(d.z) }); aponta(A.doOmbro(1, 0.06, -0.41 + 0.03 * Math.sin(p.fase * 2), 0.24), daRaiz(A, 0.25 + 0.4 * Math.sin(p.fase), 0.5, 5), 3.4); A.mao(1, mE(t)); maos(); A.olhar(w(0.6, 1.2, -14), dt); D.olhar(t > 1.2 && t < 1.8 ? w(0, 1.6, 2) : w(0.8, 1.0, -14), dt); A.boca(0.4); D.boca(0.45); L.ponto.cor.copy(VELA); L.ponto.p.set(0, 1.5, 4.3); L.ponto.d = 7; L.ponto.i = 1.1; } };
    })());

    // ===== 2. param no jardim e olham para tras: ela esta na porta =====
    nova((() => {
      const pA = K.percurso([[0, -0.75, -8.4, PI], [0.7, -0.62, -10.6, PI - 0.1], [1.15, -0.55, -11.0, PI - 0.9], [1.7, -0.52, -11.05, PI - 2.6], [3.6, -0.50, -11.10, PI - 2.75]]), pD = K.percurso([[0, -0.28, -8.7, PI], [0.7, -0.10, -10.9, PI - 0.1], [1.2, 0.02, -11.3, PI + 0.8], [1.75, 0.04, -11.35, PI + 2.7], [3.6, 0.02, -11.45, PI + 2.85]]), mE = trilha(A, 1, [[0, segL], [1.0, segL], [1.7, segL]]);
      const cm = cam([[0, 0.55, 1.02, -14.0, -0.28, 1.25, -8, 40], [1.5, 0.50, 1.10, -13.6, -0.16, 1.32, -4, 36], [3.6, 0.42, 1.14, -13.1, -0.06, 1.30, 0, 27]], { mao: 0.008 });
      const chega = t => entre(t, 1.25, 2.3);
      return { dur: 3.6, cam: cm, ini() { estado({ m: 1, ang: 0.55, medo: 0.8 }); gira(aberta); }, ev: [[0.15, passo(X, -0.7, -9, 0.8)], [0.45, passo(X, -0.6, -10, 0.8)], [0.75, () => sd.freada(w(-0.6, 0, -10.8), 0.6)], [1.0, () => sd.arfa(w(-0.5, 1.4, -11), 1, 4)], [1.95, dela(() => sd.unha(w(-1, 1.2, -0.4), 1))], [2.35, dela(() => sd.unha(w(1, 1.4, -0.4), 1))], [2.45, () => raio(X)], [2.7, () => urro(X)]],
        quadro(t, dt) {
          const p = pA(t), d = pD(t), k = chega(t), r = 0.012 * Math.sin(t * 5); irmaos(t, p, d, { ya: -0.15, yd: -0.15, a: { tronco: t < 0.9 ? undefined : [0.10 + 0.025 * Math.sin(t * 9), 0, 0] }, d: { tronco: t < 0.9 ? undefined : [0.10 + 0.03 * Math.sin(t * 10), 0, 0] } }); aponta(A.doOmbro(1, 0.07, -0.40, 0.25), t < 1.2 ? daRaiz(A, 0.2, 0.4, 5) : V(-0.1, 1.5, -1), mix(3.0, 1.4, entre(t, 1.1, 1.7))); A.mao(1, mE(t)); if (t < 1.05) maos(1 - entre(t, 0.85, 1.05)); A.olhar(t < 0.9 ? w(-0.6, 1.2, -16) : w(0, 1.7, 0), dt, 1, { vel: 8 }); D.olhar(t < 0.9 ? w(0, 1.0, -16) : w(0, 1.7, 0), dt, 1, { vel: 8 }); A.boca(0.4); D.boca(0.4);
          const P0 = mist(FUNDO, VAO, k), ab = entre(t, 2.62, 2.85) * (1 - 0.4 * entre(t, 3.3, 3.6)); X.poseM = B => veste(B, Object.assign(praRua(P0), { t: [P0.t[0] + r, 0, 0], c: [P0.c[0] - 0.30 * ab, 0, 0.35 * pulso(t, 1.9, 1.1)], b: 0.12 + 0.85 * ab })); L.ponto.cor.copy(VELA); L.ponto.p.set(0, 1.7, 4.0); L.ponto.d = 7; L.ponto.i = 2.2;
        } };
    })());

    // ===== 3. ela escuta a chuva, volta para o escuro e a porta bate =====
    const BATE = 2.55;
    nova((() => {
      const cm = cam([[0, 1.35, 1.30, -6.4, 0.02, 1.36, 0, 31], [BATE, 1.18, 1.28, -5.7, 0.02, 1.34, 0, 30], [6.4, 1.02, 1.26, -5.1, 0.02, 1.30, 0, 32]], { mao: 0.006, treme: t => treme ? 0.05 * golpe(t, BATE + 0.02, 7) : 0 });
      return { dur: 6.4, texto: h.texto || null, fadeFim: true, cam: cm, ini() { estado({ a: false, d: false, m: 1 }); gira(aberta); if (fora) fora.luz([4.2, 4.6, 6.4], null, 1.5, 15); }, ev: [[0.35, () => { if (X.M && X.M.emissor && X.M.emissor.estalo) X.M.emissor.estalo(); }], [0.55, () => raio(X)], [0.9, dela(() => sdD.rosna(w(0, 1.6, 0), 1.2, 0.7))], [1.75, dela(() => sd.unha(w(0.8, 1.2, -0.6), 1))], [BATE - 0.40, () => som.range(w(0.7, 1.2, -0.6), 0.45, 0.8)], [BATE, () => sd.portao(w(0, 1.1, 0), 1.2)], [BATE + 0.9, () => raio(X)]],
        quadro(t) {
          const tomba = pulso(t, 0.25, 1.5), k = entre(t, 1.45, 2.45), P0 = mist(VAO, FUNDO, k), r = 0.012 * Math.sin(t * 4.6), f = lim((t - (BATE - 0.42)) / 0.42, 0, 1); gira(mix(aberta, 0, f * f * f)); if (t > BATE) X.mostraM(false);
          if (t <= BATE) X.poseM = B => veste(B, Object.assign(praRua(P0), { t: [P0.t[0] + r, 0, 0], p: [P0.p[0], 0, 0.14 * tomba], c: [P0.c[0], 0.20 * tomba, 0.46 * tomba], b: 0.10 }));
          L.foco.i = 0; L.ponto.cor.copy(VELA); L.ponto.p.set(0, 1.7, 4.0); L.ponto.d = 7; L.ponto.i = 2.2 * (1 - entre(t, 1.6, 2.4));
        } };
    })());

    const fim = () => {
      X.solta(); gira(0); porta.alvo = 0; porta.aberta = false; const P = h.jog && h.jog.P; if (P && P.pos) { const q = w(0.5, 0, -7.6); P.pos.set(q.x, -0.15, q.z); P.yaw = 0; P.pitch = 0.02; P.travado = true; if (P.vel && P.vel.set) P.vel.set(0, 0, 0); }
      X.devolveDavi(-0.4, -7.2, PI); X.devolveM(); if (X.M && h.autoridade !== false) X.M.ativo = false;
    };
    const S = { tomadas: X.T, luz: X.lz, palco: X.palco, fim, antes(k) { X.tG = X.relogio[k]; }, limpar() { X.limpa(); } }, c = K.cena(S); Object.assign(c, { X, A, D, palco: X.palco, L, w, estado }); X.lz.ligar(); return c;
  }

  // ---------- a tela preta depois do bote (fica ate a tela de fim aparecer) ----------
  let elP = null, tmP = 0; function preto(v) { if (!elP) { if (v <= 0) return; elP = document.createElement('div'); elP.style.cssText = 'position:fixed;inset:0;background:#000;z-index:4;pointer-events:none;opacity:0'; document.body.appendChild(elP); } elP.style.transition = 'none'; elP.style.opacity = v; elP.style.display = v > 0 ? 'block' : 'none'; if (tmP) { clearTimeout(tmP); tmP = 0; } }
  function solteiPreto(ms) { tmP = setTimeout(() => { tmP = 0; if (elP) { elP.style.transition = 'opacity 1.4s'; elP.style.opacity = 0; setTimeout(() => { if (elP && !tmP && elP.style.opacity === '0') elP.style.display = 'none'; }, 1500); } }, ms); }

  function tocar(h, monta, op) {
    if (!h.casa || !h.casa.saida || !h.davi || !J.cinema || !h.camera || !h.jog) return 0; let c = null; try { c = monta(h); } catch (e) { console.error(e); J.luzCena = null; J.feixeCena = false; J.poseCriatura = null; h.davi.emCena = false; if (h.casa) h.casa.soTerreo = false; return 0; }
    J.cinema.tocar(c.tomadas, h.camera, h.aoFim || null, Object.assign({ fadeIni: 0.12, limpar: () => c.limpar() }, op || {})); return c.dur;
  }
  return { perder: h => tocar(h, montarPerder), sair: h => h.fora ? tocar(h, montarSair) : 0, montarPerder, montarSair, DUR: 13.5, sons: sd, base, POSE, noTeto, veste, mist, preto };
})();
