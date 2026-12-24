// parte2/terreno.js — o morro da torre, a floresta de pinheiros descendo para o vale, a estrada de terra,
// as montanhas no horizonte e o que fica no chao da clareira (estacionamento, gerador, placa).
(function (P) {
  const T = P.terreno = {};
  // estrada: sai do estacionamento e desce o morro em curvas (x, z)
  T.ESTRADA = [[11, 9], [13.5, 15], [16, 24], [21, 36], [25, 50], [24, 66], [27, 84], [36, 104], [48, 124], [58, 148], [63, 176], [61, 208], [66, 240], [80, 272], [96, 300], [104, 340], [100, 390], [92, 450], [96, 520], [110, 600]];
  const RAIO_CLAREIRA = 17;
  T.EST = [10.5, 9.5]; T.EST_H = -0.08; // centro e altura do estacionamento
  function alturaBase(x, z) {
    const r = Math.hypot(x, z);
    if (r < RAIO_CLAREIRA) return P.fbm(x * 0.2, z * 0.2, 2) * 0.12;
    const k = r - RAIO_CLAREIRA;
    // desce rapido no comeco (topo do morro) e depois vira o vale
    let h = -(k * 0.3) * Math.exp(-k / 420) - Math.min(k, 30) * 0.07;
    h += (P.fbm(x * 0.011 + 3, z * 0.011 - 7, 4) - 0.5) * 2 * Math.min(18, k * 0.15);
    h += (P.fbm(x * 0.05, z * 0.05, 2) - 0.5) * Math.min(2, k * 0.08);
    return h;
  }
  // alturas da estrada (suavizadas)
  let alturasEstrada = null, somaE = null, RAMPA = null;
  function prepararEstrada() {
    const pts = T.ESTRADA.map(p => alturaBase(p[0], p[1]));
    for (let it = 0; it < 6; it++) for (let i = 1; i < pts.length - 1; i++) pts[i] = (pts[i - 1] + pts[i] * 2 + pts[i + 1]) / 4;
    pts[0] = 0; alturasEstrada = pts;
    // chegada na torre: a estrada sobe numa inclinacao so e deita numa curva de 11 m ate o nivel do cascalho
    // (antes havia um degrau de mais de 40 graus na beira do estacionamento, e o carro parava empinado nele)
    somaE = [0]; for (let i = 1; i < T.ESTRADA.length; i++) somaE.push(somaE[i - 1] + Math.hypot(T.ESTRADA[i][0] - T.ESTRADA[i - 1][0], T.ESTRADA[i][1] - T.ESTRADA[i - 1][1]));
    const k = 5, s0 = 7.4, lc = 11; RAMPA = { k, s0, lc, g: -pts[k] / (somaE[k] - s0 - lc / 2) };
  }
  const alturaRua = (i, t) => {
    if (i >= RAMPA.k) return alturasEstrada[i] + (alturasEstrada[i + 1] - alturasEstrada[i]) * t;
    const s = somaE[i] + (somaE[i + 1] - somaE[i]) * t - RAMPA.s0, lc = RAMPA.lc;
    return s <= 0 ? 0 : s < lc ? -RAMPA.g * s * s / (2 * lc) : -RAMPA.g * (s - lc / 2);
  };
  // ponto mais perto da estrada: { d, h, i, t, x, z }
  T.pertoEstrada = (x, z) => {
    let best = { d: 1e9 };
    for (let i = 0; i < T.ESTRADA.length - 1; i++) {
      const a = T.ESTRADA[i], b = T.ESTRADA[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
      const t = P.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { d, i, t, x: px, z: pz };
    }
    best.h = alturaRua(best.i, best.t);
    return best;
  };
  // (semRampa: o chao como era antes da rampa. So o sorteio da mata usa, para as arvores continuarem nos mesmos lugares)
  T.altura = (x, z, semRampa) => {
    if (!alturasEstrada) prepararEstrada();
    let h = alturaBase(x, z);
    const r = Math.hypot(x, z);
    if (r > 8) { const e = T.pertoEstrada(x, z); if (e.d < 14) h = P.lerp((semRampa === true ? alturasEstrada[e.i] + (alturasEstrada[e.i + 1] - alturasEstrada[e.i]) * e.t : e.h) - 0.05, h, P.suave((e.d - 4.5) / 9.5)); }
    // estacionamento aterrado: plano em volta do cascalho e um barranco suave ate o terreno de verdade
    const dp = Math.hypot(x - T.EST[0], z - T.EST[1]);
    if (dp < 12.2) h = P.lerp(T.EST_H, h, P.suave((dp - 7.6) / 4.6));
    return h;
  };
  // onde se pisa: o chao, e o cascalho do estacionamento que fica 5 cm acima dele
  T.piso = (x, z) => { const h = T.altura(x, z); return Math.hypot(x - T.EST[0], z - T.EST[1]) < 7.5 ? Math.max(h, T.EST_H + 0.05) : h; };
  // caminho da estrada como curva 3D (para os carros): devolve posicao e direcao no parametro s (metros)
  T.curvaEstrada = () => {
    const pts = T.ESTRADA.slice().reverse().map(p => new THREE.Vector3(p[0], T.altura(p[0], p[1]) + 0.02, p[1]));
    pts.push(new THREE.Vector3(9.5, 0.02, 6.5));
    return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  };

  T.criar = function (cena, qualidade) {
    prepararEstrada();
    P.fis.terreno = T.piso;
    const baixa = qualidade === 'baixa', Fl = P.floresta;
    const grupo = new THREE.Group(); cena.add(grupo);
    // a floresta e planejada antes do chao: o chao escurece embaixo das copas
    Fl.preparar(qualidade, [[240, baixa ? 80 : 120, 0, 40, false], [2400, baixa ? 60 : 120, 0, 120, true]]);
    // ---------------- chao (perto: 2 m de resolucao; longe: ate o horizonte) ----------------
    const matChao = Fl.matChao();
    function malhaTerreno(gr, perto) {
      const g = new THREE.PlaneGeometry(gr.tam, gr.tam, gr.seg, gr.seg); g.rotateX(-Math.PI / 2);
      const pos = g.attributes.position, cor = new Float32Array(pos.count * 3), mist = new Float32Array(pos.count * 3), uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + gr.cx, z = pos.getZ(i) + gr.cz;
        pos.setXYZ(i, x, gr.h[i], z); uv.setXY(i, x / 5.5, z / 5.5);
        const c = Fl.chaoEm(x, z, perto); cor.set(c.c, i * 3); mist.set(c.m, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.setAttribute('mist', new THREE.BufferAttribute(mist, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, matChao); m.receiveShadow = true; if (J.leve) m.renderOrder = 4; return m;
    }
    grupo.add(malhaTerreno(Fl.gPerto, true));
    grupo.add(malhaTerreno(Fl.gLonge, false));

    // (a estrada de terra e pintada no proprio chao, com as marcas dos pneus e o capim no meio: ver Fl.chaoEm.
    //  A fita que havia por cima ficava virada para baixo: nao aparecia de cima e virava um risco preto nas lombadas.)
    // estacionamento de cascalho na clareira: a malha acompanha o barranco; a beirada irregular e as marcas vem da mascara do material
    { const [cx, cz] = T.EST, voltas = [0, 3.5, 6.6, 7.4, 8.2, 8.95], nA = 72, ps = [], uvs = [], nn = [], ix = [];
      voltas.forEach((r, j) => { for (let i = 0; i <= nA; i++) {
        const a = i / nA * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
        ps.push(cx + x, r < 7 ? T.EST_H + 0.05 : Math.min(T.EST_H + 0.05, Fl.alturaChao(cx + x, cz + z) + 0.05), cz + z); uvs.push(x / 2.1, z / 2.1); nn.push(0, 1, 0);
        if (j && i < nA) { const p = (j - 1) * (nA + 1) + i, q = p + nA + 1; ix.push(p, p + 1, q, p + 1, q + 1, q); }
      } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(ix);
      const est = new THREE.Mesh(g, Fl.matCascalho(cx, cz)); est.receiveShadow = true; est.renderOrder = -1; grupo.add(est); }

    // ---------------- morros e montanhas com relevo, floresta e sub-bosque ----------------
    Fl.montanhas(grupo, Fl.N);
    T.arvores = Fl.criar(grupo, P.jogo && P.jogo.renderer);
    T.listaPerto = T.arvores.perto;
    T.atualizar = cam => Fl.atualizar(cam);
    criarClareira(grupo);
    return grupo;
  };

  // ---------------- clareira: placa da estrada, gerador, tanque, lenha, mesa de piquenique ----------------
  function criarClareira(grupo) {
    const mMad = P.matTex(P.tex('madeira_velha', 256, 256, (g, w, h) => { g.fillStyle = '#6b5640'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(30,20,10,${0.1 + Math.random() * 0.2})`; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.lineTo(w, y + Math.random() * 6 - 3); g.stroke(); } P.grao(g, w, h, 20); }, 'madeira'), 0xa08a70);
    // placa na entrada
    const placa = new THREE.Group(); placa.position.set(20.7, T.altura(20.7, 23.9) - 0.12, 23.9); placa.rotation.y = -0.1; grupo.add(placa); // na beira da estrada, de frente para quem sobe (antes ficava no caminho: os carros passavam por dentro dela)
    P.caixa(placa, 0.16, 2.4, 0.16, mMad, -1.3, 1.2, 0); P.caixa(placa, 0.16, 2.4, 0.16, mMad, 1.3, 1.2, 0);
    const pl = P.placaTexto(3.0, 1.25, 768, (g, w, h) => {
      g.fillStyle = '#4b3a22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8d8a8'; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36);
      g.fillStyle = '#efe2b8'; g.textAlign = 'center'; g.font = 'bold 74px Georgia,serif'; g.fillText('KESTREL RIDGE', w / 2, 118);
      g.font = '40px Georgia,serif'; g.fillText('TORRE DE VIGIA FLORESTAL', w / 2, 178);
      g.font = '28px Georgia,serif'; g.fillText('Companhia Florestal Norwood  ·  Acesso restrito', w / 2, 248);
      g.font = '22px Georgia,serif'; g.fillText('Em caso de incêndio: canal 4', w / 2, 290); P.grao(g, w, h, 26);
    }, { roughness: 0.9 });
    pl.position.set(0, 1.75, 0.09); placa.add(pl); pl.castShadow = true;
    P.caixa(placa, 3.1, 1.32, 0.1, mMad, 0, 1.75, 0);
    T.placa = placa;
    // galpao do gerador
    const galpao = new THREE.Group(); galpao.position.set(-10, 0, 3); galpao.rotation.y = 0.3; grupo.add(galpao);
    const mFach = P.matTex(P.texFachada(), 0x9aa092);
    P.bloco(galpao, -1.3, 0, -1.1, 1.3, 2.2, 1.1, mFach, 1.5);
    const telh = P.bloco(galpao, -1.5, 2.2, -1.35, 1.5, 2.32, 1.35, P.mat(0x3e4a3a, { roughness: 0.6, metalness: 0.4 }), 1); telh.rotation.z = 0.08;
    P.bloco(galpao, -0.45, 0, 1.1, 0.45, 1.9, 1.16, P.mat(0x5a4a3a), 1);
    P.fis.parede(-11.6, 0, 1.6, -8.4, 3, 4.4, 'galpao');
    // tanque de propano
    const tq = new THREE.Group(); tq.position.set(-8, 0, 9); grupo.add(tq);
    const mTq = P.mat(0xd8d6cc, { roughness: 0.4, metalness: 0.3 });
    const corpoTq = P.cil(tq, 0.6, 0.6, 2.2, mTq, 0, 0.85, 0, 18, 0, Math.PI / 2);
    P.esfera(tq, 0.6, mTq, -1.1, 0.85, 0, 0.4, 1, 1); P.esfera(tq, 0.6, mTq, 1.1, 0.85, 0, 0.4, 1, 1);
    P.caixa(tq, 0.2, 0.3, 0.9, P.mat(0x444444), -0.6, 0.15, 0); P.caixa(tq, 0.2, 0.3, 0.9, P.mat(0x444444), 0.6, 0.15, 0);
    P.fis.parede(-9.9, 0, 8.3, -6.1, 1.6, 9.7, 'tanque'); corpoTq.userData.x = 1;
    // pilha de lenha
    const lenha = new THREE.Group(); lenha.position.set(-6.5, 0, -7.5); lenha.rotation.y = -0.4; grupo.add(lenha);
    const mLenha = P.matTex(P.texCasca(), 0x9a8068);
    for (let f = 0; f < 4; f++) for (let k = 0; k < 7 - f; k++) P.cil(lenha, 0.13, 0.13, 1.1, mLenha, -0.95 + k * 0.28 + f * 0.14, 0.13 + f * 0.24, 0, 8, Math.PI / 2);
    P.fis.parede(-7.8, 0, -8.5, -5.2, 1.2, -6.5, 'lenha');
    // mesa de piquenique
    const mesa = new THREE.Group(); mesa.position.set(-4, 0, 12); mesa.rotation.y = 0.5; grupo.add(mesa);
    P.caixa(mesa, 1.9, 0.06, 0.8, mMad, 0, 0.76, 0); P.caixa(mesa, 1.9, 0.05, 0.3, mMad, 0, 0.45, 0.6); P.caixa(mesa, 1.9, 0.05, 0.3, mMad, 0, 0.45, -0.6);
    [-0.75, 0.75].forEach(x => { const p = P.caixa(mesa, 0.08, 0.9, 1.5, mMad, x, 0.42, 0); p.rotation.x = 0; });
    P.fis.parede(-5.2, 0, 11.2, -2.8, 1, 12.8, 'mesa');
    // poste de energia antigo com fio ate a torre
    const poste = new THREE.Group(); poste.position.set(14, 0, -6); grupo.add(poste);
    P.cil(poste, 0.12, 0.16, 8.5, mMad, 0, 4.25, 0, 8); P.caixa(poste, 1.6, 0.1, 0.1, mMad, 0, 8.1, 0);
    P.fis.parede(13.8, 0, -6.2, 14.2, 8, -5.8, 'poste');
    const fio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(P.V3(14, 8.1, -6), P.V3(9, 6.2, -4.5), P.V3(4.2, 8.4, -3.1)), 16, 0.012, 4), P.mat(0x111111)); grupo.add(fio);
  }
})(J.p2);
