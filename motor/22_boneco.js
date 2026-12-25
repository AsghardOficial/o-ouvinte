// boneco.js — o personagem completo com o corpo novo: esqueleto, lanterna detalhada, roupa sob medida e animacao com os
// pes presos no chao (o pe encosta com o calcanhar, fica parado enquanto apoia e sai pela ponta). Devolve a mesma coisa
// que o J.criarBoneco antigo, entao loja, amigos online, cenas e torre continuam iguais.
J.pessoa.lanterna = function (lp, o) { // lanterna de metal ao longo de +Z (lente na frente). devolve { grupo, corpo, lente }
  o = o || {}; const P = J.pessoa, V2 = (r, y) => new THREE.Vector2(r, y), g = new THREE.Group(), base = P.lin(lp.corpo), seg = o.seg || 28;
  const pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  const metal = pronto(new THREE.MeshStandardMaterial({ color: base.clone().lerp(new THREE.Color(0.35, 0.35, 0.37), 0.18), metalness: 0.82, roughness: 0.34 }));
  // punho recartilhado: losangos finos no relevo
  const recarte = J.pessoa._recarte || (J.pessoa._recarte = (() => { const t = J.textura(128, 128, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = x * 16 + 8, cy = y * 16 + 8, gr = c.createLinearGradient(cx - 8, cy - 8, cx + 8, cy + 8); gr.addColorStop(0, '#f0f0f0'); gr.addColorStop(0.5, '#9a9a9a'); gr.addColorStop(1, '#202020'); c.fillStyle = gr; c.beginPath(); c.moveTo(cx, cy - 7); c.lineTo(cx + 7, cy); c.lineTo(cx, cy + 7); c.lineTo(cx - 7, cy); c.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
  const punho = pronto(new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.85), metalness: 0.75, roughness: 0.46, bumpMap: recarte, bumpScale: 0.0011 }));
  const bor = pronto(new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.8 })), esp = pronto(new THREE.MeshStandardMaterial({ color: 0xd8dade, metalness: 1, roughness: 0.10, side: THREE.DoubleSide }));
  const poe = (geo, m, x, y, z, rx) => { const me = new THREE.Mesh(geo, m); me.position.set(x || 0, y || 0, z || 0); if (rx) me.rotation.x = rx; me.castShadow = me.receiveShadow = true; g.add(me); return me; };
  const torno = p => { const ge = new THREE.LatheGeometry(p.map(q => V2(q[0], q[1])), seg); ge.rotateX(Math.PI / 2); return ge; }; // (y do perfil vira +Z)
  const pg = torno([[0.0165, -0.050], [0.0172, -0.048], [0.0172, 0.050], [0.0165, 0.052]]), uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 6);
  const corpo = poe(pg, punho); corpo.name = 'lanterna';
  poe(torno([[0, -0.084], [0.0125, -0.084], [0.0165, -0.081], [0.0180, -0.076], [0.0180, -0.060], [0.0170, -0.058], [0.0170, -0.050]]), metal); poe(torno([[0, -0.0875], [0.009, -0.0875], [0.0102, -0.086], [0.0102, -0.083]]), bor);
  poe(torno([[0.0168, 0.050], [0.0178, 0.052], [0.0178, 0.058], [0.0168, 0.060], [0.0168, 0.063], [0.0180, 0.065], [0.0180, 0.070], [0.0225, 0.080], [0.0275, 0.090], [0.0290, 0.096], [0.0290, 0.101], [0.0276, 0.102], [0.0276, 0.106], [0.0290, 0.107], [0.0290, 0.112], [0.0276, 0.113], [0.0276, 0.117], [0.0296, 0.118], [0.0305, 0.121], [0.0305, 0.131], [0.0292, 0.134], [0.0268, 0.134], [0.0262, 0.131]]), metal);
  poe(torno([[0.0262, 0.131], [0.0235, 0.122], [0.0180, 0.112], [0.0110, 0.105], [0.0050, 0.103]]), esp); const botao = poe(new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 18), bor, 0, 0.0185, 0.056); poe(new THREE.TorusGeometry(0.0182, 0.0014, 8, 26), bor, 0, 0, -0.056); poe(new THREE.TorusGeometry(0.0184, 0.0014, 8, 26), bor, 0, 0, 0.066);
  // lente: refletor facetado com o led no meio (de longe e so um ponto claro; de perto da para ver o espelho dentro)
  const refl = J.pessoa._refletor || (J.pessoa._refletor = (() => { const t = J.textura(256, 256, (c, w) => { const m = w / 2; c.fillStyle = '#3c3c3c'; c.fillRect(0, 0, w, w); const gr = c.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.20, '#ffffff'); gr.addColorStop(0.30, '#c8c8c8'); gr.addColorStop(0.52, '#8a8a8a'); gr.addColorStop(0.80, '#a8a8a8'); gr.addColorStop(0.93, '#5a5a5a'); gr.addColorStop(1, '#202020'); c.fillStyle = gr; c.beginPath(); c.arc(m, m, m, 0, 7); c.fill(); for (let r = 0; r < 5; r++) { const a = m * (0.30 + r * 0.13), b = m * (0.42 + r * 0.13), n = 14 + r * 5; for (let k = 0; k < n; k++) { const t0 = k / n * 6.283 + r * 0.4, t1 = t0 + 6.283 / n; c.fillStyle = (k + r) % 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.20)'; c.beginPath(); c.arc(m, m, b, t0, t1); c.arc(m, m, a, t1, t0, true); c.fill(); } } }); return t; })());
  const mL = new THREE.MeshBasicMaterial({ color: P.lin(lp.luz).multiplyScalar(1.15), map: refl }); pronto(mL); const lente = new THREE.Mesh(new THREE.CircleGeometry(0.0262, 28), mL); lente.position.z = 0.1305; g.add(lente);
  return { grupo: g, corpo, lente, botao };
};

J.pessoa.criar = function (b, opts) {
  const P = J.pessoa, W = J.vestuario, relaxado = !!(opts && opts.relaxado), dado = b || {}; b = Object.assign({}, J.cfg.d.boneco, dado); for (const k of ['cabelo', 'tinta', 'olho', 'forma']) if (b[k] !== dado[k] && dado !== J.cfg.d.boneco && b !== dado && Object.keys(dado).length) b[k] = dado[k]; // (quem nao diz o cabelo nem a forma do corpo fica com o padrao, nunca com o do jogador)
  let pele = b.peleObj || J.peca('pele', b.pele); const roupa = b.roupaObj || J.peca('roupa', b.roupa), chapeu = J.peca('chapeu', b.chapeu), lant = J.peca('lanterna', b.lanterna), extra = J.peca('extra', b.extra), tinta = J.peca('tinta', b.tinta), olho = J.peca('olho', b.olho); if (olho.cor !== undefined) pele = Object.assign({}, pele, { olho: olho.cor }); const corPele0 = pele.cor; if (b.forma && b.forma.tn && J.forma && !b.crianca) pele = Object.assign({}, pele, { cor: J.forma.tom(pele.cor, b.forma) });
  const G = (pai, y) => { const q = new THREE.Group(); if (y) q.position.y = y; pai.add(q); return q; };
  const g = new THREE.Group(), corpo = G(g), bacia = G(corpo), tronco = G(corpo, 0.92), cab = G(corpo, 1.6);
  const pernas = [0, 1].map(() => { const quadril = G(bacia), joelho = G(quadril), tornoz = G(joelho); return { quadril, joelho, tornoz }; });
  const bracos = [0, 1].map(() => { const ombro = G(tronco), cot = G(ombro), pulso = G(cot), mao = G(pulso); return { ombro, cot, pulso, mao }; });

  // cabelo: o estilo escolhido na loja (ou o do proprio boneco), amassado por baixo do chapeu quando precisa
  const cc = W.cabeloDe(chapeu), nomeCab = P.nomeCabelo(b);
  const corCab = cc.cor !== undefined ? cc.cor : b.corCabelo !== undefined && b.corCabelo !== null ? b.corCabelo : tinta.cor;
  const hd = P.vestir({ grupo: g, corpo: bacia, tronco, cab, pernas, bracos, pele, roupa, chapeu, cabelo: nomeCab, corCabelo: corCab, dentro: cc.dentro || null, escondeCabelo: null, semCabeca: !!b.semCabeca, crianca: !!b.crianca, forma: b.forma, monstro: opts && opts.monstro ? { value: 0 } : null });
  hd.grupo = g; hd.soltos = []; hd.extras = [];

  // lanterna na mao direita
  const lg = G(bracos[0].mao), Lz = P.lanterna(lant); lg.add(Lz.grupo); Lz.grupo.scale.setScalar(1.12); lg.position.set(0.026, -0.105, 0.012);
  const lanterna = Lz.corpo; if (lanterna.parent !== lg) { lg.remove(Lz.grupo); while (Lz.grupo.children.length) { const c = Lz.grupo.children[0]; c.scale.multiplyScalar(1.12); c.position.multiplyScalar(1.12); lg.add(c); } }
  const marca = () => g.traverse(q => { if (q.isMesh) [].concat(q.material).forEach(m => { if (m) m.userData.lin = m.userData.corLin = m.userData.hdFeito = true; }); });
  const o = { hd, roupa, chapeu, extra, tronco, cab, pernas, bracos }, veste = () => { W.detalhar(o); marca(); if (saida && saida.aoVestir) saida.aoVestir(); }; let saida = null;
  hd.aoMudar = veste; veste();

  // ---------- pose de repouso dos bracos ----------
  const crianca = !!b.crianca, REP = relaxado ? { o0: -0.10, z0: -0.155, c0: -0.34, o1: 0.03, z1: 0.155, c1: -0.24 } : { o0: -0.55, z0: -0.10, c0: -0.66, o1: 0.03, z1: 0.16, c1: -0.26 };
  if (!relaxado) { bracos[0].mao.rotation.x = 0.62; lg.rotation.x = 0.59; } else lg.rotation.x = 0.12;
  bracos[0].ombro.rotation.set(REP.o0, 0, REP.z0); bracos[1].ombro.rotation.set(REP.o1, 0, REP.z1); bracos[0].cot.rotation.x = REP.c0; bracos[1].cot.rotation.x = REP.c1;
  hd.fechar(0, 0.98, 0.8); hd.fechar(1, relaxado ? 0.24 : 0.34, 0.2);
  if (crianca) { cab.scale.setScalar(1.17); bracos.forEach((q, i) => { q.ombro.position.x *= 0.93; }); }
  // o corpo montado pela pessoa (20_forma.js): tamanho da cabeca, das maos e dos pes, largura dos ombros, comprimento do pescoco
  const escCab = [cab.scale.x, cab.scale.y, cab.scale.z], REP0 = [REP.z0, REP.z1], OMB0 = bracos.map(q => q.ombro.position.x); let PE = [1, 1], pesc = 0, BOLA = 0.1398, CALC = -0.045;
  function ossosDaForma(f) {
    const q = J.forma.ossos(f); if (crianca || b.semCabeca) return; escCab.splice(0, 3, ...q.cab); cab.scale.fromArray(escCab); PE = q.pe; pesc = q.pescoco; BOLA = 0.1398 * PE[1]; CALC = -0.045 * PE[1]; pernas.forEach(p => p.tornoz.scale.set(PE[0], 1, PE[1])); REP.z0 = REP0[0] - q.abre[0]; REP.z1 = REP0[1] + q.abre[1];
    bracos.forEach((a, i) => { a.mao.scale.setScalar(q.mao[i]); a.ombro.position.x = OMB0[i] * q.ombro; a.folga = q.folga; if (ombZ) ombZ[i].x = a.ombro.position.x; }); bracos[0].ombro.rotation.z = REP.z0; bracos[1].ombro.rotation.z = REP.z1;
  }
  let ombZ = null; const formaDe = J.forma && !crianca && !b.semCabeca ? J.forma.limpa(b.forma) : null; if (formaDe) ossosDaForma(formaDe);

  // ---------- animacao ----------
  const PI = Math.PI, DP = PI * 2, L1 = 0.419, L2 = 0.4291, HA = 0.070, V3 = (x, y, z) => new THREE.Vector3(x, y, z), lim = (x, a, c) => Math.max(a, Math.min(c, x)), mix = (a, c, k) => a + (c - a) * k, sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
  const quadZ = [0, 1].map(i => P.estado.esq.zero['quadril' + i].slice(0, 3)), piscar = J.anat.piscador(), eu = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), v1 = V3(), v2 = V3(), v3 = V3(), EX = V3(1, 0, 0), EY = V3(0, 1, 0);
  ombZ = [0, 1].map(i => bracos[i].ombro.position.clone());
  // de onde a cabeca sai (o pescoco acompanha o tronco)
  const porCabeca = () => { cab.position.set(0, 0.68 + pesc, hd.cz).applyQuaternion(tronco.quaternion).add(tronco.position); };
  // perna: leva o tornozelo ate T (espaco do corpo) com o pe inclinado em `inc` (+: ponta para baixo) e virado em `giro`
  function perna(i, T, inc, giro, dedos) {
    const p = pernas[i], H = quadZ[i]; q3.copy(bacia.quaternion).invert(); v1.copy(T).sub(bacia.position).applyQuaternion(q3); v1.x -= H[0]; v1.y -= H[1]; v1.z -= H[2]; const alvo = v2.copy(v1);
    for (let volta = 0; volta < 2; volta++) {
      const dyz = Math.hypot(v1.y, v1.z), d = lim(Math.hypot(v1.x, dyz), 0.30, L1 + L2 - 0.004), k = PI - Math.acos(lim((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), psi = Math.atan2(L2 * Math.sin(k), L1 + L2 * Math.cos(k)), fi = Math.atan2(-v1.z, -v1.y);
      p.quadril.rotation.set(fi - psi, giro, Math.asin(lim(v1.x / d, -0.5, 0.5))); p.joelho.rotation.set(k, 0, 0);
      if (volta) break; v3.set(0, -L2, 0).applyAxisAngle(EX, k); v3.y -= L1; v3.applyQuaternion(p.quadril.quaternion); v1.x += (alvo.x - v3.x) * 0.9; // (o joelho dobrado puxa o pe para o lado: corrige)
    }
    q1.copy(bacia.quaternion).multiply(p.quadril.quaternion).multiply(p.joelho.quaternion).invert(); q2.setFromAxisAngle(EY, giro).multiply(q3.setFromAxisAngle(EX, inc)); p.tornoz.quaternion.copy(q1.multiply(q2)); hd.ponta(i, -(dedos || 0));
  }
  // pe durante o passo. u: 0 (calcanhar encosta) a 1. devolve z (referencia), altura e inclinacao
  const pe = { z: 0, y: 0, inc: 0, dedos: 0 };
  function passo(u, A, cor, ag, atras) {
    const S = mix(mix(0.61, 0.37, cor), 0.66, ag), sai = mix(0.92, 1.0, cor) * (1 - 0.35 * ag), bate = mix(-0.30, -0.06, cor) * (1 - 0.7 * ag); let z, inc, sobe = 0, ded;
    if (u < S) { const p = u / S; z = A * (1 - 2 * p); inc = p < 0.16 ? bate * (1 - sv(p / 0.16)) : p > 0.52 ? sai * Math.pow((p - 0.52) / 0.48, 1.7) : 0; ded = inc > 0 ? Math.min(0.75, inc) : 0; }
    else { const w = (u - S) / (1 - S), m = -2 * A * (1 - S) / S * 0.8, w2 = w * w, w3 = w2 * w; z = -A * (2 * w3 - 3 * w2 + 1) + m * (w3 - 2 * w2 + w) + A * (-2 * w3 + 3 * w2) + m * (w3 - w2); const k = sv(w / 0.78); inc = mix(sai * (1 + 0.25 * cor * Math.sin(w * PI)), bate, k); sobe = Math.sin(Math.min(1, w * 1.08) * PI) * mix(0.030, 0.20, cor) + 0.03 * ag * Math.sin(w * PI) + mix(0.012, 0.03, cor) * sv(w * 3) * (1 - sv((w - 0.75) * 4)); ded = Math.min(0.75, Math.max(0, inc)) * (1 - sv(w * 2.2)); }
    z -= atras; const c = Math.cos(inc), s = Math.sin(inc); if (inc > 0) { pe.y = HA * c + BOLA * s; pe.z = z + BOLA + HA * s - BOLA * c; } else { pe.y = HA * c + CALC * s; pe.z = z + CALC + HA * s - CALC * c; } pe.y += sobe; pe.inc = inc; pe.dedos = ded; return pe;
  }
  const capaS = [0.02, 0.02, 0.03]; let agK = 0, tU = null, faseI = 0, faseA = null, corS = 0, tremor = 0; const mola = { p: V3(), v: V3(), ant: null, vant: V3() }, alvoT = V3(), wq = new THREE.Quaternion();
  function animar(fase, mov, agachado, op) {
    op = op || {}; const t = op.t !== undefined ? op.t : J.anat.agora(), dt = tU === null ? 1 : Math.min(0.1, Math.abs(t - tU)), corrida = lim(op.corrida || 0, 0, 1); tU = t; corS += (corrida - corS) * Math.min(1, dt * 7); const cor = corS;
    agK += ((agachado ? 1 : 0) - agK) * Math.min(1, dt * 8); const ag = sv(agK), para = 1 - Math.min(1, mov * 2);
    // correndo a passada fica mais comprida (a fase que chega de fora anda sempre 4,5 por metro)
    const porM = op.porMetro || 4.5, esc = mix(1, 0.56, cor); if (faseA === null) faseI = fase; else { let df = fase - faseA; if (Math.abs(df) > 3) df = 0; faseI += df * esc; } faseA = fase;
    const S = mix(mix(0.61, 0.37, cor), 0.66, ag), A = Math.min(0.56, DP / (porM * esc) * S / 2) * (1 - 0.12 * ag), u0 = ((faseI / DP + 0.25) % 1 + 1) % 1, c1 = Math.cos(DP * u0), cA = Math.cos(DP * (u0 - S / 2)); // c1: perna direita na frente; cA: apoio na direita
    const m = Math.min(1, mov), peso = Math.sin(t * 0.55) * para * (1 - ag), resp = Math.sin(t * (1.7 + cor * 3.2)), respF = (0.55 + cor * 1.3) * (1 - 0.4 * m) + 0.25 * ag, treme = tremor > 0 ? (Math.sin(t * 41) + Math.sin(t * 29 + 1)) * 0.5 * tremor : 0;
    // quadril: sobe e desce duas vezes por ciclo, vai para o lado da perna de apoio, gira com a perna da frente e cai no lado solto
    const ps = op.postura || null, alt = mix(0.001, mix(-0.048, -0.066, cor), m) - 0.345 * ag - (ps ? ps.baixa * para : 0), bob = mix(0.019, -0.034, cor) * Math.cos(2 * DP * (u0 - S / 2)) * m * (1 - 0.5 * ag);
    corpo.position.set(-0.020 * cA * m * (1 - 0.4 * cor) + 0.022 * peso, alt + bob - 0.004 * Math.abs(peso), -0.095 * ag + 0.004 * treme + (ps ? ps.frente * para : 0));
    bacia.rotation.set(0.05 * cor * m + 0.10 * ag, 0.105 * c1 * m * (1 + 0.5 * cor) + (ps ? ps.gira * para : 0), (-0.045 * cA * m * (1 - ag * 0.5)) - 0.028 * peso); bacia.position.set(0, 0.93, 0); bacia.position.sub(v1.set(0, 0.93, 0).applyQuaternion(bacia.quaternion));
    // tronco: compensa o quadril, inclina na corrida e agachado, respira
    tronco.rotation.set(0.018 + 0.03 * m + 0.17 * cor * m + 0.44 * ag + 0.012 * resp * respF * 0.35, -(0.105 + 0.07 * cor) * c1 * m + 0.02 * Math.sin(t * 0.31) * para, 0.018 * cA * m + 0.020 * peso + 0.01 * treme);
    tronco.scale.set(1 + 0.0045 * resp * respF, 1, 1 + 0.0125 * resp * respF); porCabeca(); cab.rotation.z = -0.6 * tronco.rotation.z;
    // (cada quadro comeca com o braco limpo: o giro que uma cena deixou no ombro, no cotovelo ou no pulso nao pode sobrar aqui)
    J.braco.passo(dt); bracos.forEach((q, i) => { q.ombro.rotation.set(0, 0, 0); q.cot.rotation.set(0, 0, 0); q.pulso.rotation.set(0, 0, 0); q.mao.rotation.set(i || relaxado ? 0 : 0.62, 0, 0); q.ombro.position.copy(ombZ[i]); q.ombro.position.y += 0.0035 * resp * respF + 0.006 * cor * m + 0.012 * tremor; });
    // pernas
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, u = (u0 + i * 0.5) % 1, f = passo(u, A, cor, ag, mix(0.055, 0.10, cor)), zp = ag * (i ? 0.15 : -0.17), incP = ag * (i ? 0 : 0.62), cp = Math.cos(incP), sp = Math.sin(incP), yP = HA * cp + BOLA * sp, zP = zp + BOLA + HA * sp - BOLA * cp;
      alvoT.set(s * mix(mix(0.102, 0.112, ag), mix(0.062, 0.042, cor) + 0.03 * ag, m), mix(yP, f.y, m), mix(zP - 0.018 * (1 - ag) + (ps ? ps.z[i] : 0), f.z, m)); alvoT.sub(corpo.position); perna(i, alvoT, mix(incP, f.inc, m), s * mix(0.12, 0.05, m) * (1 + ag * 0.8), mix(incP * 0.95, f.dedos, m));
    }
    // capa: pesa para baixo, levanta com a velocidade e nunca deixa a perna de tras atravessar
    if (hd.ossosCapa) { const [k0, k1, k2] = hd.ossosCapa, tr = Math.max(0, pernas[0].quadril.rotation.x, pernas[1].quadril.rotation.x) * m, onda = Math.sin(t * (1.3 + 5 * cor)) * (0.012 + 0.05 * cor * m), pes = Math.min(1, dt * 9); capaS[0] += (0.02 + (0.05 + 0.30 * cor) * m + 0.10 * ag - capaS[0]) * pes; capaS[1] += (0.02 + tr * 0.62 + 0.16 * cor * m + 0.55 * ag - capaS[1]) * pes; capaS[2] += (0.03 + tr * 0.40 + 0.12 * cor * m + 0.15 * ag - capaS[2]) * pes; k0.rotation.set(capaS[0] + onda * 0.5, 0, 0); k1.rotation.set(capaS[1] + onda, 0, 0.02 * c1 * m); k2.rotation.set(capaS[2] + onda * 1.4, 0, 0.03 * c1 * m); }
    // bracos: ao contrario das pernas; o cotovelo dobra (um pouco atrasado) quando o braco vai para a frente e os dedos relaxam
    const vai = (0.38 + 0.44 * cor) * m * (1 - 0.35 * ag), atr = Math.cos(DP * (u0 - 0.05)), dobra = (0.20 + 0.95 * cor) * m, olhaY = cab.rotation.x;
    bracos[1].ombro.rotation.x = REP.o1 - c1 * vai + 0.05 * m + 0.012 * resp * para - 0.20 * ag; bracos[1].ombro.rotation.z = REP.z1 + 0.03 * cor * m + 0.05 * ag;
    bracos[1].cot.rotation.x = REP.c1 - dobra * (mix(0.55, 0.86, cor) + mix(0.45, 0.24, cor) * atr) - 0.35 * ag; bracos[1].mao.rotation.x = 0.06 * m * Math.sin(DP * u0);
    hd.fechar(1, (relaxado ? 0.24 : 0.30) + 0.38 * cor * m + 0.03 * Math.sin(t * 0.7) + 0.25 * tremor, 0.2 + 0.3 * cor * m);
    if (!relaxado) { bracos[0].ombro.rotation.x = REP.o0 + Math.sin(DP * 2 * u0) * 0.022 * m + olhaY * 0.72 + 0.10 * ag - 0.10 * cor * m + 0.010 * resp; bracos[0].ombro.rotation.z = REP.z0; bracos[0].cot.rotation.x = REP.c0 - 0.16 * cor * m - 0.18 * ag + 0.012 * Math.sin(t * 1.3); }
    else { bracos[0].ombro.rotation.x = REP.o0 + c1 * vai + 0.05 * m + 0.012 * resp * para - 0.12 * ag; bracos[0].ombro.rotation.z = REP.z0 - 0.03 * cor * m; bracos[0].cot.rotation.x = REP.c0 - dobra * (mix(0.55, 0.86, cor) - mix(0.45, 0.24, cor) * atr) - 0.3 * ag; }
    const kp = piscar(t); hd.olhos.forEach(e => { e.piscar(kp); e.olhar((Math.sin(t * 0.37) * 0.22 + Math.sin(t * 1.13) * 0.05) * para, Math.sin(t * 0.53 + 1) * 0.07 * para); });
    // cabelo comprido: mola que atrasa em relacao a cabeca
    if (dt < 0.1 && g.parent) { cab.getWorldPosition(v1); if (mola.ant) { v2.copy(v1).sub(mola.ant); if (v2.lengthSq() < 0.25) { v2.multiplyScalar(1 / Math.max(0.008, dt)); v3.copy(v2).sub(mola.vant).multiplyScalar(1 / Math.max(0.008, dt)); mola.vant.lerp(v2, 0.6); v3.clampLength(0, 40); cab.getWorldQuaternion(wq).invert(); v3.applyQuaternion(wq); v2.applyQuaternion(wq); mola.v.addScaledVector(mola.p, -95 * dt).addScaledVector(mola.v, -7 * dt).addScaledVector(v3, -0.016 * dt * 9).addScaledVector(v2, -0.10 * dt); mola.p.addScaledVector(mola.v, dt); mola.p.clampLength(0, 0.055); } else { mola.vant.set(0, 0, 0); } } mola.ant = (mola.ant || V3()).copy(v1); hd.balanco.copy(mola.p); hd.balanco.y *= 0.4; hd.balanco.z -= Math.sin(cab.rotation.x) * 0.04; }
  }
  // braco que alcanca um ponto do mundo (dar a mao, segurar a grade, empurrar). peso 0..1 mistura com a animacao;
  // dedos/palma (opcionais): para onde apontam no mundo. usar depois do animar()
  const a1 = V3(), a2 = V3(), a3 = V3(), a4 = V3(), aq = new THREE.Quaternion(), aq2 = new THREE.Quaternion(), am = new THREE.Matrix4();
  function alcancar(i, alvo, peso, dedos, palma, fecha, op) {
    const B = bracos[i], s = i ? 1 : -1, w = peso === undefined ? 1 : lim(peso, 0, 1); if (w <= 0.001) { J.braco.esquece(B); return null; } tronco.updateWorldMatrix(true, false); a4.copy(alvo); tronco.worldToLocal(a4); let Q = null;
    if (dedos && palma) { a2.copy(dedos).normalize().negate(); a1.copy(palma).multiplyScalar(-s); a1.addScaledVector(a2, -a1.dot(a2)).normalize(); a3.crossVectors(a1, a2); am.makeBasis(a1, a2, a3); aq.setFromRotationMatrix(am); Q = aq.premultiply(tronco.getWorldQuaternion(aq2).invert()); a4.sub(a1.set(0, 0.02, 0).applyQuaternion(Q)); } // (alvo e o punho; a conta quer o osso da mao)
    const r = J.braco.leva(B, i, a4, Q, w, Object.assign({ pernas: agK > 0.2 ? J.braco.pernas(saida, tronco) : null }, op)); if (fecha !== undefined) hd.fechar(i, fecha, fecha * 0.7, 0.8 * (1 - 0.6 * w)); return r;
  }
  function fecharMao(i, v) { hd.fechar(i, v, 0.15 + v * 0.55); }
  saida = { alcancar, perna, luzGrupo: lg, grupo: g, cab, lanterna, lente: Lz.lente, animar, fecharMao, corLuz: lant.luz, hd: true, novo: true, pernas, bracos, tronco, corpo, bacia, olhos: hd.olhos, pele: hd, porCabeca, luzPos: [-0.20, -0.52, 0.56], boca: v => hd.boca(v), medo: (v, soOlhos) => { hd.medo(v, soOlhos); tremor = v > 0.35 ? (v - 0.35) * 0.8 : 0; }, tremer: v => { tremor = v; }, choro: v => hd.choro(v), alivio: v => hd.alivio(v), esforco: v => hd.esforco(v), rosto: (s, v, l) => hd.rosto(s, v, l), comRosto: () => hd.comRosto(), aoVestir: null, escCab,
    formar(f) { if (!hd.formar || !hd.formar(f)) return false; f = J.forma.limpa(f); ossosDaForma(f); hd.mPele.color.copy(P.lin(J.forma.tom(corPele0, f))).multiplyScalar(0.72 / 0.42); return true; } }; // (formar: o editor da loja muda o corpo na hora)
  if (opts && opts.monstro && !b.semCabeca) saida.monstro = J.pessoa.monstruar(saida);
  saida.semLanterna = v => { lg.visible = !v; };
  saida.mostrar = (qual, v) => { g.traverse(c => { if (c.userData.parteDe === qual) c.visible = v; }); }; // qual: 'acessorio' (mochila, capa...) ou 'chapeu'
  animar(0, 0, false, { t: 0 }); return saida;
};

// O rosto do disfarce se desfazendo (temporada 2). Devolve f(k, t): k 0 = pessoa igual a de verdade, 1 = monstro.
// O queixo da propria cabeca cai e estica, os cantos da boca rasgam, dentes de agulha crescem da gengiva, fios de baba ligam
// os dois lados, os olhos ficam pretos e brilhantes e os dedos esticam. (a pele escurece no shader: ver 20_pessoa.js)
J.pessoa.monstruar = function (bn) {
  const P = J.pessoa, E = P.estado.esq, hd = bn.pele, cab = bn.cab, eC = bn.escCab, max = hd.por.maxilar, V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = J.rng ? J.rng(913) : Math.random, cz = hd.cz, lim = (x, a, c) => Math.max(a, Math.min(c, x)), sv = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  const mD = pronto(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0 })), mF = pronto(new THREE.MeshStandardMaterial({ color: 0x3a0a0c, roughness: 0.08, transparent: true, opacity: 0.72 })), mG = pronto(new THREE.MeshBasicMaterial({ color: 0x010001, side: THREE.BackSide }));
  // agulhas: cones tortos numa malha so por queixada (raiz escura, ponta clara)
  function agulhas(cima) {
    const pos = [], cor = [], idx = [], N = cima ? 17 : 15, R = 7, H = 6; for (let i = 0; i < N; i++) for (let fila = 0; fila < 2; fila++) {
      if (fila && rnd() < 0.35) continue; const a = ((i + 0.5 * fila) / (N - 1) - 0.5) * 2.75 + (rnd() - 0.5) * 0.10, f = 1 - fila * 0.20, x = Math.sin(a) * 0.0245 * f, z = 0.094 + Math.cos(a) * 0.0335 * f, l = (cima ? 1 : 1.25) * (0.014 + rnd() * 0.013 + (i % 4 === 1 ? 0.013 : 0)) * (fila ? 0.75 : 1) * (1 - 0.25 * Math.abs(a) / 1.4), r = 0.0017 + l * 0.040, tx = (rnd() - 0.5) * 0.5 + Math.sin(a) * 0.35, tz = cima ? (rnd() - 0.3) * 0.35 * Math.cos(a) : (-0.75 + rnd() * 0.3) * Math.cos(a), cu = (rnd() - 0.7) * 0.012, b0 = pos.length / 3;
      for (let j = 0; j <= H; j++) { const v = j / H, w = r * (1 - Math.pow(v, 1.35)) * (1 + 0.25 * Math.max(0, 0.2 - v) * 5), cx = x + tx * l * v, cy = l * v, cz2 = z + tz * l * v + cu * v * v; for (let q = 0; q < R; q++) { const b = q / R * 6.283; pos.push(cx + Math.cos(b) * w, (cima ? -1 : 1) * cy, cz2 + Math.sin(b) * w); const c = 0.10 + 0.62 * Math.pow(v, 0.55); cor.push(c, c * 0.86, c * 0.62); } }
      for (let j = 0; j < H; j++) for (let q = 0; q < R; q++) { const q2 = (q + 1) % R, A = b0 + j * R + q, B = b0 + j * R + q2, C = A + R, D = B + R; if (cima) idx.push(A, C, B, B, C, D); else idx.push(A, B, C, B, D, C); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const poe = (pai, geo, m, x, y, z) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.visible = false; me.userData.hdPersonagem = true; pai.add(me); return me; };
  const dC = poe(cab, agulhas(true), mD, 0, 1.5415 - 1.6, -cz), dB = poe(max, agulhas(false), mD, 0, 1.5215 - 1.56807, -0.04451), fundo = poe(cab, new THREE.SphereGeometry(1, 18, 12), mG, 0, -0.072, 0.012); fundo.scale.set(0.030, 0.040, 0.050);
  // fios de baba que esticam entre as queixadas
  const fios = [-1.15, -0.8, 0.62, 0.98, 1.22].map(a => { const g = new THREE.CylinderGeometry(1, 1, 1, 6, 8, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 0.28 + 0.72 * Math.pow(Math.abs(y) * 2, 2.2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); const m = poe(cab, g, mF, 0, 0, 0); return { m, a: V(Math.sin(a) * 0.0235, 1.538 - 1.6, 0.094 + Math.cos(a) * 0.030 - cz), b: V(Math.sin(a) * 0.0225, 1.5235 - 1.56807, 0.094 + Math.cos(a) * 0.029 - 0.04451), some: 0.72 + rnd() * 0.5 }; });
  const corOlho = hd.olhos.map(o => o.globo.material.color.clone()), corBoca = hd.mBoca.color.clone(), preto = new THREE.Color(0x020202), escuro = new THREE.Color(0x3a1210), v1 = V(), v2 = V(), EY = V(0, 1, 0), uM = hd.mPele.userData.uMon, base = max.position.clone(), dedo0 = [0, 1].map(i => hd.maos[i].dedos.map(l => l[0])); let kA = 0, virou = false, LB = 1, dyB = 0, dzB = 0;
  return function (k, t) {
    k = lim(k, 0, 1); if (k < 0.001 && kA < 0.001) return; kA = k;
    if (!virou && hd.ehCrianca()) { const C = P.estado.esqC, G = C.pontos; virou = true; LB = G[0][0] / 0.0215; base.fromArray(C.maxilar); dyB = G[4][1] - 1.5310; dzB = G[4][2] - 0.130; dC.position.set(0, G[5][1] - 1.6, dzB - cz); dB.position.set(0, G[6][1] - 1.6 - C.maxilar[1], dzB - C.maxilar[2] - cz); fios.forEach(f => { f.a.x *= LB; f.b.x *= LB; f.a.y += dyB; f.b.y += dyB - C.maxilar[1] + E.zero.maxilar[1]; f.a.z += dzB; f.b.z += dzB - C.maxilar[2] + E.zero.maxilar[2]; }); } t = t === undefined ? performance.now() / 1000 : t; if (uM) uM.value = sv(0, 0.8, k);
    // a cabeca da trancos (fica parada, vira de uma vez, fica parada) em vez de so tremer
    const n = Math.floor(t * 11), al = s => { const x = Math.sin((n + s) * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; }, tr = k * (1 - 0.45 * sv(0.75, 1, k)), abre = sv(0.10, 1, k), r = 0.05 * Math.sin(t * 31) * k;
    cab.scale.set(eC[0] * (1 - 0.10 * k), eC[1] * (1 + 0.30 * k), eC[2] * (1 + 0.10 * k)); cab.position.y += 0.045 * k; cab.position.z += 0.012 * k; cab.rotation.x -= 0.20 * k; cab.rotation.z += al(1) * 0.55 * tr; cab.rotation.y += al(5) * 0.45 * tr;
    max.quaternion.copy(max.userData.q0); max.rotateX(1.12 * abre + r); max.rotateZ(al(9) * 0.20 * k); max.position.set(base.x, base.y - 0.026 * abre, base.z - 0.004 * abre);
    const d = sv(0.18, 0.85, k); [dC, dB].forEach((m, i) => { m.visible = d > 0.01; m.scale.set(LB, Math.max(0.01, d * (i ? 1.05 : 1.2)), 1); }); fundo.visible = abre > 0.05; fundo.scale.set(0.027, 0.022 + 0.024 * abre, 0.026); fundo.position.set(0, -0.066 - 0.020 * abre + dyB, 0.004 + dzB);
    max.updateMatrix(); fios.forEach(f => { const on = abre > 0.08 && abre < f.some; f.m.visible = on; if (!on) return; v2.copy(f.b).applyMatrix4(max.matrix); v1.copy(v2).sub(f.a); const L = v1.length() || 1e-4; f.m.position.copy(f.a).addScaledVector(v1, 0.5); f.m.quaternion.setFromUnitVectors(EY, v1.multiplyScalar(1 / L)); const e = 0.0016 * Math.min(1, 0.018 / L) + 0.0002; f.m.scale.set(e, L, e); });
    const ko = sv(0.08, 0.5, k); hd.olhos.forEach((o, i) => { o.globo.material.color.copy(corOlho[i]).lerp(preto, ko); o.piscar(0); }); hd.mBoca.color.copy(corBoca).lerp(escuro, sv(0, 0.5, k)); hd.medo(k * 1.6, true);
    dedo0.forEach((l, i) => l.forEach(b => { b.scale.set(1 - 0.12 * k, 1 + 0.55 * k, 1 - 0.12 * k); })); if (k > 0.03) { hd.fechar(1, 0.42 - 0.20 * k, 0.1, 0.8 - 1.2 * k); }
  };
};

// Duas pessoas de maos dadas: iA e a mao de A, iB a mao de B (0 = direita, 1 = esquerda). usar depois do animar() das duas
J.pessoa.maosDadas = (() => {
  const v = () => new THREE.Vector3(), p = v(), q = v(), m = v(), lado = v(), fr = v(), dd = v(), pa = v(), al = v(), qt = new THREE.Quaternion();
  return (A, iA, B, iB, peso) => {
    if (!A.alcancar || !B.alcancar || !A.grupo.visible || !B.grupo.visible) return; const eA = A.grupo.scale.x, eB = B.grupo.scale.x, hA = eA * A.bracos[iA].mao.scale.x, hB = eB * B.bracos[iB].mao.scale.x; A.bracos[iA].ombro.getWorldPosition(p); B.bracos[iB].ombro.getWorldPosition(q); const L = p.distanceTo(q); if (L > 1.0) return;
    // onde as maos se encontram: o braco do maior quase esticado, o do menor dobrado de leve. Lado a lado e muito perto, as maos vao um pouco para a frente (senao o cotovelo do menor nao tem para onde ir)
    m.copy(p).lerp(q, 0.5); m.y = Math.min(p.y - 0.44 * eA, q.y - 0.16 * eB); lado.copy(q).sub(p).setY(0).normalize(); fr.set(0, 0, 1).applyQuaternion(A.grupo.getWorldQuaternion(qt)).setY(0).normalize(); const fd = dd.copy(m).sub(q).dot(fr), falta = Math.pow(0.40 * eB, 2) - m.distanceToSquared(q); if (falta > 0) m.addScaledVector(fr, (fd < -0.02 ? -1 : 1) * (Math.sqrt(falta + fd * fd) - Math.abs(fd))); const dA = m.distanceTo(p), mA = 0.535 * eA; if (dA > mA) m.lerp(p, 1 - mA / dA); const w = (peso === undefined ? 1 : peso) * (1 - Math.max(0, L - 0.85) / 0.15);
    // palma com palma: os dedos seguem o antebraco de cada um (os do maior para baixo, os do menor para a frente)
    dd.copy(m).sub(p).normalize(); pa.copy(lado).addScaledVector(dd, -lado.dot(dd)).normalize(); A.alcancar(iA, al.copy(m).addScaledVector(dd, -0.085 * hA).addScaledVector(pa, -0.030 * hA), w, dd, pa, 0.55);
    dd.copy(m).sub(q); dd.y += 0.17 * eB; dd.normalize(); pa.copy(lado).negate(); pa.addScaledVector(dd, -pa.dot(dd)).normalize(); B.alcancar(iB, al.copy(m).addScaledVector(dd, -0.080 * hB).addScaledVector(pa, -0.026 * hB), w, dd, pa, 0.60);
  };
})();

// chapeu, mochila e o resto que nao vem do corpo tambem contam como 'gente' para a luz da lanterna
(() => { const cria = J.criarBoneco; if (cria) J.criarBoneco = function (b, o) { const bn = cria(b, o); if (bn && bn.grupo && J.gente) J.gente(bn.grupo); return bn; }; })();
