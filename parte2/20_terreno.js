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
  let alturasEstrada = null;
  function prepararEstrada() {
    const pts = T.ESTRADA.map(p => alturaBase(p[0], p[1]));
    for (let it = 0; it < 6; it++) for (let i = 1; i < pts.length - 1; i++) pts[i] = (pts[i - 1] + pts[i] * 2 + pts[i + 1]) / 4;
    pts[0] = 0; alturasEstrada = pts;
  }
  // ponto mais perto da estrada: { d, h, i, t, x, z }
  T.pertoEstrada = (x, z) => {
    let best = { d: 1e9 };
    for (let i = 0; i < T.ESTRADA.length - 1; i++) {
      const a = T.ESTRADA[i], b = T.ESTRADA[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
      const t = P.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { d, i, t, x: px, z: pz, h: alturasEstrada[i] + (alturasEstrada[i + 1] - alturasEstrada[i]) * t };
    }
    return best;
  };
  T.altura = (x, z) => {
    if (!alturasEstrada) prepararEstrada();
    let h = alturaBase(x, z);
    const r = Math.hypot(x, z);
    if (r > 8) { const e = T.pertoEstrada(x, z); if (e.d < 14) h = P.lerp(e.h - 0.05, h, P.suave((e.d - 4.5) / 9.5)); }
    // estacionamento aterrado: plano em volta do cascalho e um barranco suave ate o terreno de verdade
    const dp = Math.hypot(x - T.EST[0], z - T.EST[1]);
    if (dp < 12.2) h = P.lerp(T.EST_H, h, P.suave((dp - 7.6) / 4.6));
    return h;
  };
  // caminho da estrada como curva 3D (para os carros): devolve posicao e direcao no parametro s (metros)
  T.curvaEstrada = () => {
    const pts = T.ESTRADA.slice().reverse().map(p => new THREE.Vector3(p[0], T.altura(p[0], p[1]) + 0.02, p[1]));
    pts.push(new THREE.Vector3(9.5, 0.02, 6.5));
    return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  };

  T.criar = function (cena, qualidade) {
    prepararEstrada();
    P.fis.terreno = T.altura;
    const baixa = qualidade === 'baixa';
    const grupo = new THREE.Group(); cena.add(grupo);
    // ---------------- chao perto (2 m de resolucao) ----------------
    const texChao = P.texChao(), texCasc = P.texCascalho();
    function malhaTerreno(tam, seg, cx, cz, afundar) {
      const g = new THREE.PlaneGeometry(tam, tam, seg, seg); g.rotateX(-Math.PI / 2);
      const pos = g.attributes.position, cor = new Float32Array(pos.count * 3), uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + cx, z = pos.getZ(i) + cz, r = Math.hypot(x, z);
        let h = T.altura(x, z);
        if (afundar && Math.abs(x) < 117 && z > -77 && z < 157) h -= 4;
        pos.setXYZ(i, x, h, z); uv.setXY(i, x / 5.5, z / 5.5);
        // cor: clareira de terra batida, mato escuro embaixo das arvores, tapete verde-escuro de copas la embaixo
        const n = P.fbm(x * 0.03, z * 0.03, 3), e = T.pertoEstrada(x, z).d;
        let c;
        if (r < RAIO_CLAREIRA + 2) c = [0.78 + n * 0.2, 0.72 + n * 0.18, 0.6 + n * 0.12];
        else if (r < 260) c = [0.42 + n * 0.25, 0.5 + n * 0.25, 0.32 + n * 0.15];
        else c = [0.14 + n * 0.1, 0.22 + n * 0.12, 0.13 + n * 0.08];
        if (e < 4.2) c = [0.9, 0.84, 0.72];
        cor.set(c, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, P.matTex(texChao, 0xffffff, { vertexColors: true, roughness: 0.95 }));
      m.receiveShadow = true; return m;
    }
    texChao.repeat.set(1, 1);
    const perto = malhaTerreno(240, baixa ? 80 : 120, 0, 40); grupo.add(perto);
    const longe = malhaTerreno(2400, baixa ? 90 : 140, 0, 200, 118); longe.receiveShadow = false; grupo.add(longe);

    // ---------------- estrada de terra e cascalho ----------------
    const curva = new THREE.CatmullRomCurve3(T.ESTRADA.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal');
    const N = 520, larg = 2.9, posE = [], uvE = [], idx = [];
    let acum = 0, ant = null;
    for (let i = 0; i <= N; i++) {
      const p = curva.getPoint(i / N), tg = curva.getTangent(i / N), nx = -tg.z, nz = tg.x;
      if (ant) acum += p.distanceTo(ant); ant = p.clone();
      for (const s of [-1, 1]) { const x = p.x + nx * larg * s, z = p.z + nz * larg * s; posE.push(x, T.altura(x, z) + 0.06, z); uvE.push(s < 0 ? 0 : 1, acum / 6); }
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const gE = new THREE.BufferGeometry(); gE.setAttribute('position', new THREE.Float32BufferAttribute(posE, 3)); gE.setAttribute('uv', new THREE.Float32BufferAttribute(uvE, 2)); gE.setIndex(idx); gE.computeVertexNormals();
    const texE = P.texAsfalto(); const estrada = new THREE.Mesh(gE, P.matTex(texE, 0x9c9382, { roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2 }));
    estrada.receiveShadow = true; grupo.add(estrada);
    // estacionamento de cascalho na clareira
    const est = new THREE.Mesh(new THREE.CircleGeometry(7.5, 40), P.matTex(texCasc, 0xb0a998, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 }));
    est.rotation.x = -Math.PI / 2; est.position.set(10.5, T.EST_H + 0.05, 9.5); texCasc.repeat.set(4, 4); est.receiveShadow = true; grupo.add(est);

    // ---------------- montanhas no horizonte (anel recortado) ----------------
    const segM = 220, posM = [], idM = [];
    for (let i = 0; i <= segM; i++) {
      const a = i / segM * Math.PI * 2, r1 = 1500, r0 = 1100;
      const pico = 120 + P.fbm(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 5) * 380 + Math.pow(P.ruido(a * 9, 2), 3) * 160;
      posM.push(Math.cos(a) * r0, -60, Math.sin(a) * r0, Math.cos(a) * r1, pico, Math.sin(a) * r1);
      if (i < segM) { const k = i * 2; idM.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const gM = new THREE.BufferGeometry(); gM.setAttribute('position', new THREE.Float32BufferAttribute(posM, 3)); gM.setIndex(idM); gM.computeVertexNormals();
    T.montanhas = new THREE.Mesh(gM, new THREE.MeshStandardMaterial({ color: 0x2c3a34, roughness: 1, side: THREE.DoubleSide })); grupo.add(T.montanhas);
    // segunda camada mais perto e mais escura (profundidade)
    const posM2 = [], idM2 = [];
    for (let i = 0; i <= segM; i++) {
      const a = i / segM * Math.PI * 2 + 0.3, r0 = 650, r1 = 900;
      const pico = 30 + P.fbm(Math.cos(a) * 4 - 5, Math.sin(a) * 4 + 2, 4) * 170;
      posM2.push(Math.cos(a) * r0, -80, Math.sin(a) * r0, Math.cos(a) * r1, pico, Math.sin(a) * r1);
      if (i < segM) { const k = i * 2; idM2.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const gM2 = new THREE.BufferGeometry(); gM2.setAttribute('position', new THREE.Float32BufferAttribute(posM2, 3)); gM2.setIndex(idM2); gM2.computeVertexNormals();
    T.morros = new THREE.Mesh(gM2, new THREE.MeshStandardMaterial({ color: 0x1d2a20, roughness: 1, side: THREE.DoubleSide })); grupo.add(T.morros);

    // ---------------- floresta (pinheiros instanciados) ----------------
    T.arvores = criarFloresta(grupo, baixa);
    criarClareira(grupo);
    return grupo;
  };

  function geoPinheiro() {
    // copa em camadas (um torno so com perfil serrilhado): leve e com silhueta de pinheiro
    const pts = [], camadas = 7;
    pts.push(new THREE.Vector2(0.001, 1.0));
    for (let i = 0; i < camadas; i++) {
      const t = (i + 1) / camadas, y = 1.0 - t * 0.86, r = 0.06 + t * 0.34;
      pts.push(new THREE.Vector2(r, y)); pts.push(new THREE.Vector2(r * 0.55, y + 0.015));
    }
    pts.push(new THREE.Vector2(0.06, 0.12)); pts.push(new THREE.Vector2(0.001, 0.11));
    const g = new THREE.LatheGeometry(pts.reverse(), 9);
    // bagunca leve nos vertices (nao fica um cone perfeito)
    const pos = g.attributes.position, r = P.rng(5);
    for (let i = 0; i < pos.count; i++) { const k = 1 + (r() - 0.5) * 0.25; pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * (1 + (r() - 0.5) * 0.25)); }
    // cor: base mais escura, pontas mais claras
    const cor = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), rr = Math.hypot(pos.getX(i), pos.getZ(i)), v = 0.55 + y * 0.35 + rr * 0.9; cor.set([v * 0.9, v, v * 0.85], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    g.computeVertexNormals();
    return g;
  }
  function criarFloresta(grupo, baixa) {
    const r = P.rng(1234), perto = [], longe = [];
    const total = baixa ? 1600 : 3400;
    let tent = 0;
    while (perto.length + longe.length < total && tent++ < total * 8) {
      const a = r() * Math.PI * 2, rr = 19 + Math.pow(r(), 0.75) * 330, x = Math.cos(a) * rr, z = Math.sin(a) * rr + 30;
      const dist = Math.hypot(x, z);
      if (dist < 19) continue;
      const e = T.pertoEstrada(x, z); if (e.d < 5.5 + r() * 2) continue;
      if (Math.hypot(x - 10.5, z - 9.5) < 10) continue;
      const alt = (dist < 70 ? 7.5 + r() * 6.5 : 9 + r() * 11) * (dist < 26 ? 1.25 : 1), h = T.altura(x, z);
      const item = { x, z, y: h - (dist < 60 ? 0.3 : 1.3), alt, larg: alt * (0.24 + r() * 0.1), rot: r() * 6.3, tom: 0.75 + r() * 0.4, morto: r() < 0.035 };
      (dist < 48 ? perto : longe).push(item);
    }
    const gCopa = geoPinheiro(), gTronco = new THREE.CylinderGeometry(0.06, 0.13, 1, 6); gTronco.translate(0, 0.5, 0);
    const mCopa = new THREE.MeshStandardMaterial({ color: 0x29402a, roughness: 0.92, vertexColors: true });
    const mTronco = P.matTex(P.texCasca(), 0x8a7a6a, { roughness: 1 });
    if (P.clima && P.clima.balancar) P.clima.balancar(mCopa);
    const dummy = new THREE.Object3D(), cor = new THREE.Color();
    const fazer = (lista, sombra) => {
      const copas = new THREE.InstancedMesh(gCopa, mCopa, lista.length), troncos = new THREE.InstancedMesh(gTronco, mTronco, lista.length);
      lista.forEach((t, i) => {
        dummy.position.set(t.x, t.y, t.z); dummy.rotation.set(0, t.rot, 0); dummy.scale.set(t.larg * 2.4, t.alt, t.larg * 2.4); dummy.updateMatrix();
        copas.setMatrixAt(i, dummy.matrix);
        cor.setRGB(0.75 * t.tom, 0.85 * t.tom, 0.7 * t.tom); if (t.morto) cor.setRGB(0.55, 0.42, 0.3); copas.setColorAt(i, cor);
        dummy.scale.set(t.alt * 0.045 + 0.3, t.alt * 0.35, t.alt * 0.045 + 0.3); dummy.updateMatrix(); troncos.setMatrixAt(i, dummy.matrix);
      });
      copas.frustumCulled = troncos.frustumCulled = false;
      copas.castShadow = troncos.castShadow = sombra; copas.receiveShadow = sombra;
      grupo.add(copas, troncos); return copas;
    };
    fazer(perto, true); fazer(longe, false);
    // colisao dos troncos perto da clareira
    perto.forEach(t => { const rr = t.alt * 0.045 + 0.3; P.fis.parede(t.x - rr * 0.13, t.y, t.z - rr * 0.13, t.x + rr * 0.13, t.y + 6, t.z + rr * 0.13, 'arvore'); });
    T.listaPerto = perto;
    return { perto, longe };
  }

  // ---------------- clareira: placa da estrada, gerador, tanque, lenha, mesa de piquenique ----------------
  function criarClareira(grupo) {
    const mMad = P.matTex(P.tex('madeira_velha', 256, 256, (g, w, h) => { g.fillStyle = '#6b5640'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(30,20,10,${0.1 + Math.random() * 0.2})`; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.lineTo(w, y + Math.random() * 6 - 3); g.stroke(); } P.grao(g, w, h, 20); }, 'madeira'), 0xa08a70);
    // placa na entrada
    const placa = new THREE.Group(); placa.position.set(17.8, T.altura(17.8, 25), 25); placa.rotation.y = -0.9; grupo.add(placa);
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
    // pedras espalhadas
    const mPedra = P.matTex(P.texCascalho(), 0x6a665c, { roughness: 0.95 }), rr = P.rng(77);
    for (let i = 0; i < 26; i++) { const a = rr() * 6.3, d = 14 + rr() * 6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (T.pertoEstrada(x, z).d < 5) continue; const s = 0.2 + rr() * 0.6; const p = P.esfera(grupo, s, mPedra, x, T.altura(x, z) + s * 0.1, z, 1.3, 0.45, 1); p.rotation.y = rr() * 3; }
    // poste de energia antigo com fio ate a torre
    const poste = new THREE.Group(); poste.position.set(14, 0, -6); grupo.add(poste);
    P.cil(poste, 0.12, 0.16, 8.5, mMad, 0, 4.25, 0, 8); P.caixa(poste, 1.6, 0.1, 0.1, mMad, 0, 8.1, 0);
    P.fis.parede(13.8, 0, -6.2, 14.2, 8, -5.8, 'poste');
    const fio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(P.V3(14, 8.1, -6), P.V3(9, 6.2, -4.5), P.V3(4.2, 8.4, -3.1)), 16, 0.012, 4), P.mat(0x111111)); grupo.add(fio);
  }
})(J.p2);
