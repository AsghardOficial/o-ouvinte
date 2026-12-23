// TEMPORADA 2 — acabamento das salas do shopping: papel de parede com lambri, azulejo, tijolinho, marmore, reboco quebrado, trilhos,
// forro com placas caidas, difusores de ar e luminarias. So aparencia (sem colisao), igual para todos, guardado sala por sala (T2.obra).
(() => {
  const T2 = J.T2, PI = Math.PI;
  T2.revestir = function ({ LOJAS, SALAS, kit, quadro, MT, TETO_L, TETO_C, TETO_S, XS, XO, PX, PZ, ZB, ZSN, ZSS, ZN, ZS }) {
    const JT = J.tex, TX = T2.tex, GE = T2.geo, S = o => new THREE.MeshStandardMaterial(o), R = J.rng(90210), memo = {}, M = (k, f) => memo[k] || (memo[k] = f()), marca = (t, hd) => { t.userData = t.userData || {}; t.userData.hd = hd; t.userData.escuro = true; return t; };
    const tinta = cor => M('t' + cor, () => S({ map: TX.parede(cor), roughness: 0.86 })), papel = (a, b, c, hd) => M('p' + a, () => S({ map: marca(JT.papel(a, b, c), hd), roughness: 0.92 })),
      lambri = cor => M('l' + cor, () => S({ map: JT.lambri(cor), roughness: 0.6 })), madeira = cor => M('m' + cor, () => S({ map: JT.madeira(cor), roughness: 0.55 })), azul = cor => M('a' + cor, () => S({ map: TX.ceramica(cor), roughness: 0.3 })),
      marm = cor => M('r' + cor, () => S({ map: TX.marmore(cor), roughness: 0.34, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), liso = (cor, rug, met) => M('c' + cor, () => S({ color: cor, roughness: rug || 0.6, metalness: met || 0 })), tijolo = () => M('tij', () => S({ map: J.ext.tex.tijolo(), roughness: 0.95 }));
    const lisa = cor => M('k' + cor, () => { const t = TX.parede(cor).clone(); t.needsUpdate = true; return S({ map: marca(t, 'concreto'), roughness: 0.88 }); }); // parede pintada sem as rachaduras do gesso (senao toda loja teria as mesmas manchas)
    const breu = new THREE.MeshBasicMaterial({ color: 0x040404 }), K0 = kit(quadro(0, 0, 0), 'praca'), KS = kit(quadro(0, 0, 0), 'servico'), poe = (K, g, m, o) => K.obra.fixo(K, g, m, o);

    // parede = [A, B, vaos]: de A ate B (A fica a esquerda de quem olha para ela); vaos = [[de, ate, altura, base]...] medidos a partir de A
    const corta = (L, y0, y1, vaos) => { let s = [[0, L, y0, y1]]; (vaos || []).forEach(([a, b, h, base]) => { s = s.flatMap(([p, q, u, v]) => { if (b <= p || a >= q) return [[p, q, u, v]]; const i = Math.max(p, a), j = Math.min(q, b); return [[p, i, u, v], [j, q, u, v], [i, j, Math.max(u, h), v], [i, j, u, Math.min(v, base || 0)]]; }); }); return s.filter(t => t[1] - t[0] > 0.02 && t[3] - t[2] > 0.01); };
    const eixo = (A, B) => { const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; return { L, ux, uz, nx: -uz, nz: ux, ry: Math.atan2(-uz, ux) }; };
    const pele = (K, [A, B, vaos], y0, y1, m, o) => {
      o = o || {}; const e = eixo(A, B), off = o.off || 0.006, tu = o.tile || 3.2, tv = o.tv || tu, v0 = o.v0 === undefined ? y0 : o.v0;
      corta(e.L, y0, y1, vaos).forEach(([p, q, u, v]) => { const w = q - p, h = v - u, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, c = (p + q) / 2; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p + uv.getX(i) * w) / tu, (u - v0 + uv.getY(i) * h) / tv); g.rotateY(e.ry); g.translate(A[0] + e.ux * c + e.nx * off, u + h / 2, A[1] + e.uz * c + e.nz * off); poe(K, K.fr.geo(g), m); });
    };
    const ripa = (K, [A, B, vaos], y, h, esp, m, tile) => { const e = eixo(A, B); corta(e.L, y, y + h, vaos).forEach(([p, q, u, v]) => { if (v - u < h - 0.001) return; const g = new THREE.BoxGeometry(q - p, h, esp), c = (p + q) / 2; g.rotateY(e.ry); g.translate(A[0] + e.ux * c + e.nx * esp / 2, y + h / 2, A[1] + e.uz * c + e.nz * esp / 2); poe(K, K.fr.geo(g), m, tile ? { tile } : null); }); };
    const rodape = (K, w, m) => ripa(K, w, 0, 0.12, 0.022, m, 1.2);
    const classico = (K, ws, pap, lam, mad, topo) => ws.forEach(w => { pele(K, w, 0, 1.0, lam, { tile: 0.9, tv: 1.0 }); pele(K, w, 1.0, TETO_L, pap, { tile: TETO_L - 1.0 }); rodape(K, w, mad); ripa(K, w, 0.98, 0.06, 0.034, mad, 1.2); if (topo) ripa(K, w, TETO_L - 0.10, 0.10, 0.045, topo); });
    const pintada = (K, ws, baixo, h, risca, hr, cima, tb) => ws.forEach(w => { pele(K, w, 0, h, baixo, { tile: tb || 3 }); pele(K, w, h, h + hr, risca, { tile: 3 }); pele(K, w, h + hr, TETO_L, cima, { v0: 0 }); rodape(K, w, MT.preto); });
    // pedaco de reboco que caiu e mostra o tijolo: t = distancia de A, y = altura do centro
    const reboco = (K, [A, B], t, y, w, h) => {
      const e = eixo(A, B), n = 18, borda = [], dentro = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, r = 0.74 + R() * 0.36, x = Math.cos(a) * w / 2 * r, v = Math.max(-y + 0.13, Math.sin(a) * h / 2 * r); borda.push(new THREE.Vector2(x * 1.0 + Math.cos(a) * 0.045, v + Math.sin(a) * 0.045)); dentro.push(new THREE.Vector2(x, v)); }
      [[borda, tinta('#6f685c'), 0.008, 2.4], [dentro, tijolo(), 0.0095, 0.9]].forEach(([p, m, off, tl]) => { const g = new THREE.ShapeGeometry(new THREE.Shape(p)), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + t) / tl, (uv.getY(i) + y) / tl); g.rotateY(e.ry); g.translate(A[0] + e.ux * t + e.nx * off, y, A[1] + e.uz * t + e.nz * off); poe(K, K.fr.geo(g), m); });
      for (let i = 0; i < 9; i++) { const s = 0.02 + R() * 0.05, g = new THREE.DodecahedronGeometry(s, 0), c = t + (R() - 0.5) * w; g.scale(1, 0.6, 1); g.rotateY(R() * 6); const d = 0.06 + R() * 0.32; g.translate(A[0] + e.ux * c + e.nx * d, s * 0.4, A[1] + e.uz * c + e.nz * d); poe(K, K.fr.geo(g), R() < 0.4 ? tijolo() : tinta('#6f685c'), { tile: 0.9 }); } // entulho no pe da parede
    };

    // ---------- lojas ----------
    const vao = (a, b) => [Math.min(a, b), Math.max(a, b), 2.27];
    const escuro = madeira('#3a2414'), claro = madeira('#6a4a2e'), creme = liso(0xa89c84, 0.8), latao = liso(0x8a6a30, 0.35, 0.8);
    const FAZ = {
      W1: (K, ws) => classico(K, ws, papel('#8c7660', 'rgba(120,40,50,.5)', 'flor', 'papel_flor'), lambri('#7a5a3c'), claro, creme),
      W2: (K, ws) => pintada(K, ws, tinta('#1d3550'), 1.15, tinta('#2f93b8'), 0.06, lisa('#8f9aa4')),
      W3: (K, ws) => classico(K, ws, papel('#5c7080', 'rgba(20,25,30,.35)', 'listras', 'papel_listras'), lambri('#8a7a62'), claro, creme),
      E1: (K, ws) => ws.forEach(w => { pele(K, w, 0, 0.92, lisa('#c0942a'), { tile: 3 }); pele(K, w, 0.92, TETO_L, papel('#2c4a86', 'rgba(240,215,120,.7)', 'estrelas', 'papel_estrelas'), { tile: TETO_L - 0.92 }); rodape(K, w, liso(0x7a1c16, 0.5)); ripa(K, w, 0.90, 0.09, 0.03, liso(0x9a2a1e, 0.45)); }),
      E2: (K, ws) => pintada(K, ws, azul('#cfd2cc'), 1.5, tinta('#2f7a48'), 0.10, tinta('#b4c0b0'), 1.2),
      E3: (K, ws) => classico(K, ws, papel('#a8946e', 'rgba(60,38,20,.34)', 'damasco', 'papel_bege'), lambri('#7a5232'), escuro, creme),
      N1: (K, ws) => classico(K, ws, papel('#3a4a30', 'rgba(198,168,98,.25)', 'damasco', 'papel_vinho2'), lambri('#4a2e1c'), escuro, escuro),
      N2: (K, ws) => ws.forEach((w, i) => { if (i === 1 || i === 2) { pele(K, w, 0, TETO_L, tijolo(), { tile: 0.9 }); rodape(K, w, escuro); return; } pele(K, w, 0, 1.0, lambri('#5c3a22'), { tile: 0.9, tv: 1.0 }); pele(K, w, 1.0, TETO_L, tinta('#a8895a'), { v0: 0 }); rodape(K, w, escuro); ripa(K, w, 0.98, 0.06, 0.034, escuro, 1.2); }),
      N3: (K, ws) => ws.forEach(w => { pele(K, w, 0, 1.0, marm('#6e675c'), { tile: 1.6 }); pele(K, w, 1.0, TETO_L, papel('#5a1f28', 'rgba(188,138,82,.28)', 'damasco', 'papel_vinho'), { tile: TETO_L - 1.0 }); rodape(K, w, MT.preto); ripa(K, w, 0.99, 0.035, 0.022, latao); }),
      S1: (K, ws) => pintada(K, ws, lisa('#1c3f7a'), 1.1, tinta('#a82a22'), 0.09, lisa('#9ea8b2')),
      S2: (K, ws) => { ws.forEach(w => pele(K, w, 0, TETO_L, tinta('#8f887a'), { v0: 0 })); reboco(K, ws[0], 2.2, 1.5, 2.6, 1.5); reboco(K, ws[0], 6.3, 0.7, 1.7, 1.2); reboco(K, ws[1], 1.5, 2.2, 2.0, 1.4); reboco(K, ws[3], 4.4, 1.2, 3.0, 2.0); }
    };
    LOJAS.forEach(L => {
      const K = kit(L.fr, L.id), W = L.W, D = L.D, e = W / 2 - 0.1, zB = -D / 2 + 2.6 + 0.08, zF = D / 2 - 0.3, v = W / 2 - 1.2, pE = L.id === 'E1' ? [vao(zF - 4.12, zF - 2.98)] : [], pD = L.id === 'W1' ? [vao(2.98 - zB, 4.12 - zB)] : [];
      FAZ[L.id](K, [[[-e, zF], [-e, zB], pE], [[-e, zB], [v - 0.55, zB]], [[v + 0.55, zB], [e, zB]], [[e, zB], [e, zF], pD]]);
      if (L.id === 'S1') { // quadra pintada no piso de madeira
        const lin = (x0, z0, x1, z1) => poe(K, K.fr.geo(GE.chao(x0, z0, x1, z1, 0.006)), MT.faixa), x = 3.1, z0 = -2.4, z1 = 4.6; lin(-x, z0, x, z0 + 0.05); lin(-x, z1 - 0.05, x, z1); lin(-x, z0, -x + 0.05, z1); lin(x - 0.05, z0, x, z1); lin(-x, 1.08, x, 1.13); const g = new THREE.RingGeometry(1.15, 1.20, 48); g.rotateX(-PI / 2); g.translate(0, 0.006, 1.1); poe(K, K.fr.geo(g), MT.faixa);
      }
    });

    // ---------- salas dos cantos, corredores da praca e entrada ----------
    // caixa de paredes vista por dentro: n/s/o/l = norte, sul, oeste, leste; vaos no mundo [centro, largura, altura, base]
    const cx = (x0, z0, x1, z1, V) => { V = V || {}; const f = (lado, a, s) => (V[lado] || []).map(([c, w, h, b]) => { const p = (c - w / 2 - 0.06 - a) * s, q = (c + w / 2 + 0.06 - a) * s; return [Math.min(p, q), Math.max(p, q), (h || 2.2) + 0.07, b]; }); return [[[x0, z0], [x1, z0], f('n', x0, 1)], [[x1, z1], [x0, z1], f('s', x1, -1)], [[x0, z1], [x0, z0], f('o', z1, -1)], [[x1, z0], [x1, z1], f('l', z0, 1)]]; };
    const sala = (nome, ws, baixo, h, risca, tb) => { const K = kit(quadro(0, 0, 0), nome); ws.forEach(w => { pele(K, w, 0, h, baixo, { tile: tb || 3 }); if (risca) pele(K, w, h, h + 0.05, risca, { tile: 3 }); }); return K; };
    const wm = cx(-XS + 0.1, ZSN + 0.1, -PX - 0.1, -PZ - 0.1, { n: [[-20.5, 1.0]], s: [[-14.0, 1.0]], o: [[-26.4, 1.0]] }), KM = sala('manut', wm, tinta('#3f5148'), 1.25, tinta('#1a1c1a')); reboco(KM, wm[3], 6.0, 2.3, 2.2, 1.4); reboco(KM, wm[2], 4.0, 1.0, 1.4, 1.3);
    const wd = cx(-XS + 0.1, PZ + 0.1, -PX - 0.1, ZSS - 0.1, { n: [[-14.0, 1.0]], s: [[-20.5, 1.0]], o: [[26.4, 1.0]] }), KD = sala('dep', wd, tinta('#54544c'), 1.1, tinta('#a8841c')); reboco(KD, wd[3], 4.5, 1.6, 2.6, 1.8); reboco(KD, wd[2], 7.6, 2.3, 1.8, 1.1);
    sala('seg', cx(PX + 0.1, PZ + 0.1, XS - 0.1, ZSS - 0.1, { n: [[13.3, 0.54, 1.44, 1.02], [14.5, 1.0]], l: [[26.4, 1.0]] }), tinta('#2c3a48'), 1.15, tinta('#8a9098'));
    [['banhoM', PX + 0.1, 17.675, 15.0], ['banhoF', 17.825, XS - 0.1, 20.6]].forEach(([n, a, b, p], i) => { const ws = cx(a, ZSN + 0.1, b, -PZ - 0.1, { s: [[p, 1.1, 2.3]] }), K = sala(n, ws, azul('#c4c8c0'), 2.1, tinta(i ? '#8a3a44' : '#2c4a6e'), 1.2); ws.forEach(w => rodape(K, w, MT.preto)); });
    const cor = marm('#6e675c'), trilho = liso(0x55585c, 0.5, 0.6), barra = w => { pele(K0, w, 0, 1.02, cor, { tile: 1.6 }); ripa(K0, w, 1.0, 0.07, 0.03, trilho); rodape(K0, w, MT.preto); }, b = 0.1;
    const NO = cx(-XS + b, -PZ + b, -PX, -ZB - b, { n: [[-14.0, 1.0]], s: [[-14.2, 1.0]] }), SO = cx(-XS + b, ZB + b, -PX, PZ - b, { s: [[-14.0, 1.0]] }), NE = cx(PX, -PZ + b, XS - b, -ZB - b, { n: [[15.0, 1.1, 2.3], [20.6, 1.1, 2.3]], s: [[14.2, 1.0]] }), SE = cx(PX, ZB + b, XS - b, PZ - b, { s: [[13.3, 0.8, 1.55, 0.92], [14.5, 1.0]] }), EN = cx(-3.9, PZ + 0.15, 3.9, ZS - 0.25);
    [NO, SO, NE, SE].forEach(q => { barra(q[0]); barra(q[1]); }); barra(EN[2]); barra(EN[3]); reboco(K0, NO[0], 4.2, 2.3, 1.9, 1.1); reboco(K0, SE[0], 7.4, 2.2, 2.1, 1.2); reboco(K0, EN[2], 11.2, 2.9, 2.2, 1.4);
    // corredor de servico: faixa pintada embaixo, reboco caido e canos no teto
    const n0 = cx(-XO + 0.2, ZN + 0.2, XO - 0.2, ZSN - 0.1, { n: [[-6, 1.2]], s: [[-20.5, 1.0], [-5.2, 1.0], [2.8, 1.0], [10.8, 1.0]] }), o0 = cx(-XO + 0.2, ZSN, -XS - 0.1, ZSS, { l: [[-26.4, 1], [-15.75, 2.3, 2.6], [-13.3, 1], [-3.635, 1], [6.03, 1], [15.75, 2.3, 2.6], [26.4, 1]] }), l0 = cx(XS + 0.1, ZSN, XO - 0.2, ZSS, { o: [[-15.75, 2.3, 2.6], [-6.03, 1], [3.635, 1], [13.3, 1], [15.75, 2.3, 2.6], [26.4, 1]] });
    const s0 = cx(-XO + 0.2, ZSS + 0.1, -4.1, ZS - 0.2, { n: [[-20.5, 1.0], [-10.8, 1.0]] }), s1 = cx(4.1, ZSS + 0.1, XO - 0.2, ZS - 0.2, { n: [[5.2, 1.0]] });
    const faixa = tinta('#3c4a44'), linha = tinta('#8a7420'), alto = tinta('#55534e'); [n0[0], n0[1], n0[2], n0[3], o0[2], o0[3], l0[2], l0[3], s0[0], s0[1], s0[2], s0[3], s1[0], s1[1], s1[2], s1[3]].forEach(w => { pele(KS, w, 0, 1.2, faixa, { tile: 3 }); pele(KS, w, 1.2, 1.25, linha, { tile: 3 }); });
    [n0[0], n0[2], n0[3], o0[2], l0[3], s0[1], s0[2], s0[3], s1[1], s1[2], s1[3]].forEach(w => pele(KS, w, 1.25, TETO_S, alto, { v0: 0 })); // a parede de fora do predio nao e desenhada aqui dentro (ela sobe os 5 andares): esta e a face de dentro
    [[n0[0], 12, 1.5, 2.4, 1.6], [n0[0], 34, 2.0, 1.8, 1.4], [n0[1], 9, 1.9, 2.0, 1.2], [o0[2], 14, 1.5, 2.6, 1.7], [o0[2], 41, 0.9, 1.8, 1.4], [l0[3], 19, 1.7, 2.4, 1.8], [l0[3], 45, 2.2, 1.7, 1.1]].forEach(a => reboco(KS, ...a));
    const cano = (x0, z0, x1, z1, y, r, m) => { const h = Math.abs(x1 - x0) > 0.1, L = h ? x1 - x0 : z1 - z0, g = new THREE.CylinderGeometry(r, r, L, 8, 1, true); if (h) g.rotateZ(PI / 2); else g.rotateX(PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); poe(KS, g, m); for (let k = 1.5; k < L; k += 3) { const q = GE.caixa(h ? 0.04 : r * 2 + 0.05, r * 2 + 0.03, h ? r * 2 + 0.05 : 0.04, h ? x0 + k : x0, y - r - 0.015, h ? z0 : z0 + k), t = GE.caixa(0.012, TETO_S - y - r, 0.012, h ? x0 + k : x0, y + r, h ? z0 : z0 + k); poe(KS, q, gancho); poe(KS, t, gancho); } };
    const gancho = liso(0x2c2a28, 0.85), agua = liso(0x6a1c18, 0.6, 0.2), ferro = liso(0x54524c, 0.6, 0.5);
    cano(-XO + 0.3, ZN + 0.42, XO - 0.3, ZN + 0.42, 3.05, 0.055, agua); cano(-XO + 0.3, ZN + 0.62, XO - 0.3, ZN + 0.62, 3.12, 0.035, ferro); [[-1, -XO + 0.42, -XO + 0.62], [1, XO - 0.42, XO - 0.62]].forEach(([, a, c]) => { cano(a, ZSN - 1.9, a, ZSS + 2.2, 3.05, 0.055, agua); cano(c, ZSN - 1.7, c, ZSS + 2.0, 3.12, 0.035, ferro); });

    // ---------- praca: desenho do piso (faixas de marmore escuro) ----------
    const esc = marm('#26302b'), clara = marm('#7a6a4e'), anel = (x, z, w, m) => [[-x, -z, x, -z + w], [-x, z - w, x, z], [-x, -z + w, -x + w, z - w], [x - w, -z + w, x, z - w]].forEach(q => poe(K0, GE.chao(q[0], q[1], q[2], q[3], 0.003), m, { tile: 1.6 }));
    anel(8.45, 13.55, 0.34, esc); anel(8.05, 13.15, 0.10, clara); anel(11.6, 16.6, 0.22, esc);
    [-3.2, 2.98].forEach(x => poe(K0, GE.chao(x, 16.6, x + 0.22, 26.9, 0.003), esc, { tile: 1.6 }));

    // ---------- forro: placas que cairam, fios, difusores e sprinklers ----------
    const placa = g => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25); return g; }, branco = liso(0x8f8c84, 0.6, 0.1);
    const forro = (nome, x0, z0, x1, z1, n, dif) => {
      const K = kit(quadro(0, 0, 0), nome), nx = Math.floor((x1 - x0 - 0.8) / 0.6), nz = Math.floor((z1 - z0 - 0.8) / 0.6), gx = Math.ceil((x0 + 0.4) / 0.6), gz = Math.ceil((z0 + 0.4) / 0.6), y = TETO_L, usados = new Set();
      const casa = () => { for (let t = 0; t < 20; t++) { const i = Math.floor(R() * nx), j = Math.floor(R() * nz), k = i + '|' + j; if (usados.has(k)) continue; usados.add(k); return [(gx + i) * 0.6, (gz + j) * 0.6]; } return [gx * 0.6, gz * 0.6]; };
      for (let k = 0; k < n; k++) {
        const [x, z] = casa(), t = R(); poe(K, GE.chao(x + 0.015, z + 0.015, x + 0.585, z + 0.585, y - 0.004, true), breu); if (x + 0.6 > x1 || z + 0.6 > z1) continue;
        if (t < 0.34) { const g = placa(new THREE.BoxGeometry(0.57, 0.014, 0.57)); g.translate(0, 0, 0.285); g.rotateX(0.7 + R() * 0.8); g.rotateY(Math.floor(R() * 4) * PI / 2); g.translate(x + 0.3, y - 0.01, z + 0.3); poe(K, g, MT.forro); }
        else if (t < 0.75) for (let f = 0; f < 2; f++) { const l = 0.25 + R() * 0.75, a = x + 0.1 + R() * 0.4, c = z + 0.1 + R() * 0.4, g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(a, y, c), new THREE.Vector3(a + (R() - 0.5) * 0.3, y - l * 0.7, c + (R() - 0.5) * 0.3), new THREE.Vector3(a + (R() - 0.5) * 0.25, y - l, c + (R() - 0.5) * 0.25)), 7, 0.005, 4); poe(K, g, f ? liso(0x6a1c18, 0.6) : MT.preto); }
      }
      for (let k = 0; k < dif; k++) { const [x, z] = casa(); poe(K, GE.chao(x + 0.02, z + 0.02, x + 0.58, z + 0.58, y - 0.003, true), breu); [0.28, 0.20, 0.12].forEach((r, i) => { const w = 0.055, yy = y - 0.02 - i * 0.008; [-1, 1].forEach(s => { poe(K, GE.caixa(r * 2, 0.012, w, x + 0.3, yy, z + 0.3 + s * (r - w / 2)), branco); poe(K, GE.caixa(w, 0.012, r * 2 - w * 2, x + 0.3 + s * (r - w / 2), yy, z + 0.3), branco); }); }); } // difusor do ar
      for (let k = 0; k < 2; k++) { const [x, z] = casa(); poe(K, GE.cil(0.03, 0.03, 0.006, x + 0.3, y - 0.008, z + 0.3, 10), branco); poe(K, GE.cil(0.008, 0.012, 0.05, x + 0.3, y - 0.055, z + 0.3, 6), latao); poe(K, GE.cil(0.022, 0.022, 0.003, x + 0.3, y - 0.060, z + 0.3, 8), latao); }
    };
    LOJAS.forEach(L => forro(L.id, L.x0, L.z0, L.x1, L.z1, L.id === 'S2' ? 16 : 8, 2)); SALAS.forEach((s, i) => { if (i === 1) { forro('banhoM', s.x0, s.z0, 17.6, s.z1, 5, 1); forro('banhoF', 17.9, s.z0, s.x1, s.z1, 5, 1); } else forro(['manut', '', 'dep', 'seg'][i], s.x0, s.z0, s.x1, s.z1, i === 3 ? 5 : 11, 2); });
    [[-XS, -PZ, -PX, -ZB], [-XS, ZB, -PX, PZ], [PX, -PZ, XS, -ZB], [PX, ZB, XS, PZ]].forEach(q => forro('praca', q[0], q[1], q[2], q[3], 5, 1));
  };
  // luminaria de duas lampadas fluorescentes (calha branca com aletas); torta = solta de um lado, pendurada pelo fio
  T2.calha = function (x, y, z, w, d, MT, add, torta) {
    const h = w > d, L = Math.max(w, d), l = Math.min(w, d) * 0.92, GE = T2.geo, ps = [], bota = (g, m) => { if (!h) g.rotateY(PI / 2); ps.push([g, m]); };
    [-1, 1].forEach(s => { bota(GE.caixa(L + 0.04, 0.06, 0.018, 0, -0.06, s * l / 2), MT.calha); bota(GE.caixa(0.018, 0.06, l, s * (L / 2 + 0.011), -0.06, 0), MT.calha); const g = new THREE.CylinderGeometry(0.017, 0.017, L - 0.08, 8); g.rotateZ(PI / 2); g.translate(0, -0.042, s * l * 0.24); bota(g, MT.luminaria); [-1, 1].forEach(e => { const c = new THREE.CylinderGeometry(0.019, 0.019, 0.05, 8); c.rotateZ(PI / 2); c.translate(e * (L / 2 - 0.04), -0.042, s * l * 0.24); bota(c, MT.calha); }); });
    bota(GE.caixa(L + 0.02, 0.008, l, 0, -0.010, 0), MT.calha); for (let k = -2; k <= 2; k++) bota(GE.caixa(0.006, 0.022, l, k * L / 5, -0.060, 0), MT.calha);
    ps.forEach(([g, m]) => { if (torta) { const a = 0.22; if (h) { g.translate(L / 2, 0, 0); g.rotateZ(a); g.translate(-L / 2, 0, 0); } else { g.translate(0, 0, L / 2); g.rotateX(-a); g.translate(0, 0, -L / 2); } g.translate(0, -L * Math.sin(a), 0); } g.translate(x, y, z); add(g, m); });
    if (torta) { const g = new THREE.CylinderGeometry(0.004, 0.004, L * Math.sin(0.22), 4); g.translate(x + (h ? -L / 2 + 0.06 : 0), y - L * Math.sin(0.22) / 2, z + (h ? 0 : -L / 2 + 0.06)); add(g, MT.preto); }
  };
})();
