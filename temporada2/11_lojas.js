// TEMPORADA 2 — mobilia das lojas e salas do shopping. Tudo e montado em coordenadas LOCAIS de cada sala
// (fr: quadro com a frente para +z local) e vai para o lote (vira poucas malhas no fim).
// K = { add(geo, mat, o), col(lx0, lz0, lx1, lz1, y0, y1), esc(o), spot(nome, lx, y, lz), luz(...), M (materiais), fr, R, y }
window.J = window.J || {};
J.T2 = J.T2 || {};

(() => {
  const T2 = J.T2;
  // ---------- materiais da mobilia (criados uma vez so: as partidas seguintes reaproveitam os shaders) ----------
  T2.matsMoveis = function () {
    if (T2._mm) return T2._mm;
    const TX = T2.tex, S = o => new THREE.MeshStandardMaterial(o), tec = c => S({ map: J.tex.tecido(c), roughness: 0.95 });
    const M = {
      cromo: S({ color: 0xc9ccd1, metalness: 1, roughness: 0.28 }), metal: S({ color: 0x5d646c, metalness: 0.5, roughness: 0.55 }), metalEsc: S({ color: 0x2a2d31, metalness: 0.6, roughness: 0.5 }),
      mdf: S({ color: 0xd8d3c8, roughness: 0.7 }), mdfPreto: S({ color: 0x1c1c1e, roughness: 0.6 }), mdfVerm: S({ color: 0x8a1e22, roughness: 0.6 }), mdfAzul: S({ color: 0x1f3e66, roughness: 0.6 }), mdfVerde: S({ color: 0x24533a, roughness: 0.6 }),
      madeira: S({ map: J.tex.madeira('#6a4a30'), roughness: 0.55 }), madeiraClara: S({ map: J.tex.madeira('#9a7a52'), roughness: 0.6 }),
      granito: S({ map: J.tex.concreto(), color: 0x6a6460, roughness: 0.35 }),
      manequim: S({ color: 0xe6e0d6, roughness: 0.32 }), manequimEsc: S({ color: 0x2a2a2c, roughness: 0.4 }),
      tecidos: ['#7a1f2b', '#1f3a5a', '#3a4a2a', '#b8a070', '#1e1e20', '#8a8f96', '#a0522d', '#5a2a5a'].map(tec),
      cxBrinq: S({ map: TX.caixas('brinq'), roughness: 0.6 }), cxRemedio: S({ map: TX.caixas('remedio'), roughness: 0.6 }), cxEletro: S({ map: TX.caixas('eletro'), roughness: 0.55 }),
      livros: S({ map: TX.livros(), roughness: 0.8 }), papelao: S({ color: 0x8a6a45, roughness: 1 }), papelaoEsc: S({ color: 0x6a4e30, roughness: 1 }),
      tela: S({ color: 0x050607, roughness: 0.12, metalness: 0.4 }), plastVerm: S({ color: 0xb8261e, roughness: 0.45 }), plastAmar: S({ color: 0xe0b41c, roughness: 0.45 }), plastAzul: S({ color: 0x1e58b8, roughness: 0.45 }), plastVerde: S({ color: 0x2a9a4a, roughness: 0.45 }),
      pelucia: S({ color: 0x8a5a36, roughness: 1 }), peluciaClara: S({ color: 0xd8c8a8, roughness: 1 }), borracha: S({ color: 0x111111, roughness: 0.9 }),
      espelho: S({ color: 0x1a2024, metalness: 0.95, roughness: 0.12 }), louca: S({ color: 0xdedbd2, roughness: 0.18 }), lona: S({ color: 0x2a4a6a, roughness: 0.85, side: THREE.DoubleSide }),
      cortina: S({ map: J.tex.tecido('#5a1f24'), roughness: 1, side: THREE.DoubleSide }), tinta: S({ color: 0xc8c4b8, roughness: 0.9 }), papel: S({ color: 0xd8d2c0, roughness: 0.95, side: THREE.DoubleSide }),
      arame: S({ map: (() => { const t = J.textura(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.fillRect(w / 2 - 6, 0, 12, h); c.fillRect(0, h / 2 - 7, w, 14); }); t.anisotropy = 8; return t; })(), color: 0xa9adb2, metalness: 0.9, roughness: 0.34, alphaTest: 0.38, side: THREE.DoubleSide }),
      painelEletr: S({ color: 0x7c8288, metalness: 0.45, roughness: 0.5 }), amarelo: S({ color: 0xd8a818, roughness: 0.5 }), luzVerde: new THREE.MeshBasicMaterial({ color: 0x22ff66 }), luzVerm: new THREE.MeshBasicMaterial({ color: 0xff2a1a })
    };
    return (T2._mm = M);
  };

  const G = () => T2.geo;
  // ---------- pecas basicas (locais: lx, y (base), lz) ----------
  // caixa: centro em (lx, lz), base em y; ry gira em volta do proprio centro
  function cx(K, w, h, d, lx, y, lz, mat, o) { const g = new THREE.BoxGeometry(w, h, d); if (o && o.ry) g.rotateY(o.ry); if (o && (o.rx || o.rz)) { g.rotateX(o.rx || 0); g.rotateZ(o.rz || 0); } g.translate(lx, y + h / 2, lz); K.add(K.fr.geo(g), mat, o); }
  function ci(K, r0, r1, h, lx, y, lz, mat, seg, o) { const g = new THREE.CylinderGeometry(r0, r1, h, seg || 10); if (o && (o.rx || o.rz)) { g.rotateX(o.rx || 0); g.rotateZ(o.rz || 0); } g.translate(lx, y + h / 2, lz); K.add(K.fr.geo(g), mat, o); }
  function es(K, r, lx, y, lz, mat, sx, sy, sz) { const g = new THREE.SphereGeometry(r, 12, 9); g.scale(sx || 1, sy || 1, sz || 1); g.translate(lx, y, lz); K.add(K.fr.geo(g), mat); }
  T2.pecas = { cx, ci, es };

  // ---------- moveis ----------
  // arara reta com roupas penduradas (cabides e pecas de varias cores)
  function arara(K, lx, lz, comp, ry) {
    const M = K.M, R = K.R, gira = ry ? 1 : 0, ex = gira ? 0 : comp / 2, ez = gira ? comp / 2 : 0;
    [-1, 1].forEach(s => { ci(K, 0.018, 0.018, 1.45, lx + s * ex, 0, lz + s * ez, M.cromo, 6); cx(K, gira ? 0.4 : 0.05, 0.03, gira ? 0.05 : 0.4, lx + s * ex, 0, lz + s * ez, M.cromo); });
    cx(K, gira ? 0.03 : comp, 0.03, gira ? comp : 0.03, lx, 1.42, lz, M.cromo);
    const n = Math.floor(comp / 0.09);
    for (let i = 0; i < n; i++) {
      if (R() < 0.18) continue; // cabides vazios (levaram as roupas)
      const t = -comp / 2 + 0.06 + i * (comp - 0.12) / Math.max(1, n - 1), m = M.tecidos[Math.floor(R() * M.tecidos.length)], comprido = R() < 0.3, h = comprido ? 1.0 : 0.62;
      cx(K, gira ? 0.46 : 0.035, h, gira ? 0.035 : 0.46, lx + (gira ? 0 : t), 1.38 - h, lz + (gira ? t : 0), m, { ry: (R() - 0.5) * 0.25 });
    }
    K.col(lx - (gira ? 0.25 : comp / 2), lz - (gira ? comp / 2 : 0.25), lx + (gira ? 0.25 : comp / 2), lz + (gira ? comp / 2 : 0.25), 0, 1.5);
  }
  // arara redonda
  function araraRedonda(K, lx, lz) {
    const M = K.M, R = K.R; ci(K, 0.03, 0.03, 1.3, lx, 0, lz, M.cromo, 6); ci(K, 0.35, 0.35, 0.03, lx, 0, lz, M.cromo, 16);
    const anel = new THREE.TorusGeometry(0.5, 0.014, 5, 28); anel.rotateX(Math.PI / 2); anel.translate(lx, 1.3, lz); K.add(K.fr.geo(anel), M.cromo);
    for (let k = 0; k < 16; k++) { if (R() < 0.2) continue; const a = k / 16 * Math.PI * 2, m = M.tecidos[Math.floor(R() * M.tecidos.length)]; cx(K, 0.04, 0.6, 0.42, lx + Math.cos(a) * 0.5, 0.68, lz + Math.sin(a) * 0.5, m, { ry: -a }); }
    K.col(lx - 0.6, lz - 0.6, lx + 0.6, lz + 0.6, 0, 1.4);
  }
  // MANEQUIM: corpo inteiro liso e palido (alguns sem cabeca ou sem braco). No escuro parecem gente parada... e assusta.
  function manequim(K, lx, lz, ry, o) {
    o = o || {}; const M = K.M, mt = o.escuro ? M.manequimEsc : M.manequim, sem = K.R();
    const g = new THREE.Group(); const p = (geo, x, y, z, rx, rz) => { const m = new THREE.Mesh(geo, mt); m.position.set(x, y, z); m.rotation.set(rx || 0, 0, rz || 0); g.add(m); };
    // torso inteiro de uma peca so (torno): quadril, cintura, peito, ombros e pescoco, liso como plastico
    const torno = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg || 16);
    const perna = () => torno([[0.001, 0], [0.035, 0.01], [0.042, 0.05], [0.04, 0.2], [0.046, 0.4], [0.052, 0.45], [0.062, 0.62], [0.07, 0.82], [0.03, 0.86], [0.001, 0.87]], 10);
    p(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), 0, 0.01, 0); p(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), 0, 0.45, -0.04);
    p(perna(), -0.085, 0.02, 0); p(perna(), 0.085, 0.02, 0);
    const tronco = torno([[0.001, 0], [0.13, 0.02], [0.165, 0.1], [0.16, 0.2], [0.13, 0.3], [0.125, 0.36], [0.15, 0.46], [0.175, 0.56], [0.18, 0.62], [0.15, 0.68], [0.06, 0.72], [0.045, 0.76], [0.045, 0.8], [0.001, 0.81]], 18);
    tronco.scale(1, 1, 0.68); p(tronco, 0, 0.84, 0);
    if (sem > 0.3 && !o.semCabeca) { const c = new THREE.SphereGeometry(0.11, 14, 12); c.scale(0.9, 1.15, 1); p(c, 0, 1.73, 0); }
    if (sem > 0.15) p(new THREE.CylinderGeometry(0.04, 0.032, 0.62, 8), -0.23, 1.2, 0.02, 0, 0.12);
    if (sem > 0.5) p(new THREE.CylinderGeometry(0.04, 0.032, 0.62, 8), 0.23, 1.2, 0.02, 0, -0.12);
    if (o.roupa !== false) { // camiseta/vestido: uma casca do torso um pouco maior, com a barra solta embaixo
      const longo = K.R() < 0.35, geo = torno(longo ? [[0.2, -0.32], [0.17, 0.0], [0.17, 0.1], [0.14, 0.3], [0.135, 0.36], [0.16, 0.46], [0.185, 0.56], [0.19, 0.62], [0.16, 0.68], [0.065, 0.715]] : [[0.17, 0.12], [0.145, 0.3], [0.138, 0.36], [0.16, 0.46], [0.185, 0.56], [0.19, 0.62], [0.16, 0.68], [0.065, 0.715]], 18);
      geo.scale(1, 1, 0.72); const r = new THREE.Mesh(geo, M.tecidos[Math.floor(K.R() * M.tecidos.length)]); r.position.set(0, 0.84, 0); g.add(r);
    }
    g.rotation.y = ry || 0; g.position.set(lx, 0, lz); g.updateMatrixWorld(true);
    g.traverse(m => { if (m.isMesh) { const geo = m.geometry.clone().applyMatrix4(m.matrixWorld); K.add(K.fr.geo(geo), m.material, { sombra: true }); } });
    K.col(lx - 0.22, lz - 0.22, lx + 0.22, lz + 0.22, 0, 1.85);
  }
  // estante de parede: costas, laterais e prateleiras; conteudo: 'roupa', 'sapato', 'brinquedo', 'remedio', 'eletro', 'livro', 'ferramenta', 'caixa'
  function estante(K, lx, lz, larg, alt, prof, ry, conteudo, nome) {
    const M = K.M, R = K.R, gira = Math.abs(Math.sin(ry || 0)) > 0.5, W = gira ? prof : larg, D = gira ? larg : prof, nP = Math.max(3, Math.round(alt / 0.42));
    const mat = conteudo === 'livro' ? M.madeira : conteudo === 'ferramenta' ? M.metal : M.mdf;
    const tras = new THREE.Vector2(-Math.sin(ry || 0), -Math.cos(ry || 0)); // costas da estante
    cx(K, gira ? 0.03 : larg, alt, gira ? larg : 0.03, lx + tras.x * (prof / 2 - 0.015), 0, lz + tras.y * (prof / 2 - 0.015), mat);
    [-1, 1].forEach(s => cx(K, gira ? prof : 0.03, alt, gira ? 0.03 : prof, lx + (gira ? 0 : s * (larg / 2 - 0.015)), 0, lz + (gira ? s * (larg / 2 - 0.015) : 0), mat));
    for (let i = 0; i < nP; i++) {
      const y = 0.08 + i * (alt - 0.12) / (nP - 1); cx(K, W, 0.025, D, lx, y, lz, mat);
      if (i === nP - 1) continue;
      const espaco = (alt - 0.12) / (nP - 1) - 0.04;
      // produtos na prateleira (alguns lugares vazios: saquearam)
      let t = -larg / 2 + 0.06;
      while (t < larg / 2 - 0.08) {
        const w = conteudo === 'livro' ? 0.4 + R() * 0.4 : conteudo === 'sapato' ? 0.3 : 0.12 + R() * 0.22, hh = Math.min(espaco, conteudo === 'livro' ? 0.22 + R() * 0.08 : conteudo === 'sapato' ? 0.11 : 0.1 + R() * 0.25);
        if (t + w > larg / 2 - 0.05) break;
        if (R() > 0.25) {
          const pm = { roupa: M.tecidos[Math.floor(R() * M.tecidos.length)], sapato: R() < 0.5 ? M.papelao : M.mdfPreto, brinquedo: M.cxBrinq, remedio: M.cxRemedio, eletro: M.cxEletro, livro: M.livros, ferramenta: R() < 0.5 ? M.plastVerm : M.metalEsc, caixa: R() < 0.5 ? M.papelao : M.papelaoEsc }[conteudo] || M.papelao;
          const pd = Math.min(prof - 0.08, conteudo === 'roupa' ? 0.32 : conteudo === 'livro' ? 0.2 : 0.15 + R() * 0.15), cc = t + w / 2;
          if (gira) cx(K, pd, hh, w, lx, y + 0.025, lz + cc, pm, { ry: (R() - 0.5) * 0.15 }); else cx(K, w, hh, pd, lx + cc, y + 0.025, lz, pm, { ry: (R() - 0.5) * 0.15 });
        }
        t += w + 0.02;
      }
      if (nome && i === 1) K.spot(nome + i, lx, y + 0.03, lz);
    }
    K.col(lx - W / 2, lz - D / 2, lx + W / 2, lz + D / 2, 0, alt);
  }
  // gondola (prateleira dos dois lados, no meio da loja)
  function gondola(K, lx, lz, comp, ry, conteudo, nome) {
    const gira = Math.abs(Math.sin(ry || 0)) > 0.5, M = K.M;
    [-1, 1].forEach(s => estante(K, lx + (gira ? s * 0.26 : 0), lz + (gira ? 0 : s * 0.26), comp, 1.5, 0.5, gira ? (s > 0 ? -Math.PI / 2 : Math.PI / 2) : (s > 0 ? 0 : Math.PI), conteudo, nome && s > 0 ? nome : null));
    cx(K, gira ? 1.05 : comp + 0.04, 0.03, gira ? comp + 0.04 : 1.05, lx, 1.5, lz, M.mdf);
  }
  // balcao do caixa (tampo, frente fechada, registradora) — o lado de tras vira esconderijo
  function balcao(K, lx, lz, comp, ry, nome, esconde, mat) {
    const M = K.M, gira = Math.abs(Math.sin(ry || 0)) > 0.5, W = gira ? 0.65 : comp, D = gira ? comp : 0.65, frente = [Math.sin(ry || 0), Math.cos(ry || 0)];
    cx(K, W, 1.0, D, lx, 0, lz, mat || M.mdfPreto); cx(K, W + 0.06, 0.04, D + 0.06, lx, 1.0, lz, M.granito);
    // caixa registradora + monitor
    const rx = lx - frente[0] * 0.1, rz = lz - frente[1] * 0.1;
    cx(K, 0.38, 0.12, 0.34, rx, 1.04, rz, M.metalEsc); cx(K, 0.32, 0.24, 0.03, rx + frente[0] * 0.05, 1.16, rz + frente[1] * 0.05, M.tela, { ry: ry || 0, rx: -0.2 });
    K.col(lx - W / 2, lz - D / 2, lx + W / 2, lz + D / 2, 0, 1.05);
    if (nome) K.spot(nome, lx + (gira ? 0 : comp * 0.25), 1.04, lz + (gira ? comp * 0.25 : 0));
    if (esconde) { // atras do balcao, agachado
      const dl = Math.min(/quiosque/.test(esconde) ? 0.36 : 0.62, comp * 0.25 - 0.03), tx = lx - frente[0] * 0.75 + (gira ? 0 : dl), tz = lz - frente[1] * 0.75 + (gira ? dl : 0); // (ao lado da registradora: ela ficava bem na frente dos olhos)
      K.esc({ tipo: 'balcao', l: [tx, tz], cam: [tx + frente[0] * 0.2, 1.12, tz + frente[1] * 0.2], olhar: ry || 0, rotulo: esconde }); // espia por cima do tampo
    }
  }
  // provadores: cabines com cortina (esconderijo). Fileira ao longo de x local, abertas para +z local
  function provadores(K, lx, lz, n) {
    const M = K.M, w = 1.15;
    for (let i = 0; i <= n; i++) cx(K, 0.05, 2.2, 1.3, lx + i * w, 0, lz, M.mdf);
    cx(K, n * w, 2.2, 0.05, lx + n * w / 2, 0, lz - 0.65, M.mdf);
    for (let i = 0; i < n; i++) {
      const c = lx + w / 2 + i * w; cx(K, 0.5, 0.9, 0.02, c, 0.9, lz - 0.62, M.espelho); // espelho no fundo
      const ab = K.R() < 0.4; // cortina meio aberta
      const pano = new THREE.PlaneGeometry(ab ? w * 0.45 : w - 0.1, 1.85, 8, 1); const pp = pano.attributes.position; for (let k = 0; k < pp.count; k++) pp.setZ(k, Math.sin(pp.getX(k) * 18) * 0.025); pano.computeVertexNormals();
      pano.translate(ab ? c - w * 0.25 : c, 0.25 + 0.925, lz + 0.66); K.add(K.fr.geo(pano), M.cortina);
      ci(K, 0.01, 0.01, w, c, 2.12, lz + 0.66, M.cromo, 5, { rz: Math.PI / 2 });
      K.col(c - w / 2, lz - 0.66, c - w / 2 + 0.05, lz + 0.66, 0, 2.2); // a parede da cabine
      K.esc({ tipo: 'cortina', l: [c, lz + 1.0], cam: [c, 1.55, lz - 0.2], olhar: 0, rotulo: 'no provador' });
    }
    K.col(lx + n * w - 0.03, lz - 0.66, lx + n * w + 0.03, lz + 0.66, 0, 2.2); K.col(lx, lz - 0.7, lx + n * w, lz - 0.6, 0, 2.2);
  }
  // mesa com cadeiras (cafe) — algumas cadeiras caidas
  function mesaCafe(K, lx, lz, nome) {
    const M = K.M, R = K.R; ci(K, 0.035, 0.035, 0.72, lx, 0, lz, M.metalEsc, 8); ci(K, 0.25, 0.25, 0.02, lx, 0, lz, M.metalEsc, 14); ci(K, 0.38, 0.38, 0.03, lx, 0.72, lz, M.madeira, 20);
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2 + R(), d = 0.62, x = lx + Math.cos(a) * d, z = lz + Math.sin(a) * d;
      if (R() < 0.3) { cx(K, 0.42, 0.04, 0.42, x, 0.02, z, M.metalEsc, { ry: a }); cx(K, 0.42, 0.45, 0.04, x + Math.cos(a) * 0.3, 0, z + Math.sin(a) * 0.3, M.metalEsc, { ry: a, rx: 1.4 }); continue; } // tombada
      cx(K, 0.42, 0.04, 0.42, x, 0.44, z, M.metalEsc, { ry: -a }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v]) => { const c = Math.cos(-a), s = Math.sin(-a); ci(K, 0.012, 0.012, 0.44, x + (u * 0.18 * c + v * 0.18 * s), 0, z + (-u * 0.18 * s + v * 0.18 * c), M.metalEsc, 5); });
      cx(K, 0.42, 0.42, 0.03, x + Math.cos(a) * 0.2, 0.46, z + Math.sin(a) * 0.2, M.metalEsc, { ry: Math.PI / 2 - a });
    }
    K.col(lx - 0.42, lz - 0.42, lx + 0.42, lz + 0.42, 0, 0.76);
    if (nome) K.spot(nome, lx, 0.755, lz);
  }
  // parede de TVs: telas pretas brilhantes (ficam com chiado quando a energia volta: viram uma malha separada)
  function paredeTVs(K, lx, lz, cols, lins, ry) {
    const M = K.M, w = 1.05, h = 0.62, telas = [];
    for (let j = 0; j < lins; j++) for (let i = 0; i < cols; i++) {
      const tx = lx + (i - (cols - 1) / 2) * (w + 0.08), ty = 0.9 + j * (h + 0.1);
      if (K.R() < 0.12) continue; // faltando (roubaram)
      cx(K, w + 0.04, h + 0.04, 0.06, tx, ty - 0.02, lz, M.mdfPreto);
      const g = new THREE.PlaneGeometry(w, h); g.translate(tx, ty + h / 2, lz + 0.035); telas.push(K.fr.geo(g));
    }
    if (K.telas) K.telas.push(...telas);
  }
  // mesa expositora com aparelhos
  function mesaExpo(K, lx, lz, w, d, nome) {
    const M = K.M; cx(K, w, 0.86, d, lx, 0, lz, M.mdf); cx(K, w + 0.04, 0.03, d + 0.04, lx, 0.86, lz, M.mdfPreto);
    for (let i = 0; i < 5; i++) { if (K.R() < 0.4) continue; cx(K, 0.32, 0.02, 0.22, lx - w / 2 + 0.3 + i * (w - 0.6) / 4, 0.89, lz + (K.R() - 0.5) * (d - 0.3), M.tela, { ry: (K.R() - 0.5) * 0.6 }); }
    K.col(lx - w / 2, lz - d / 2, lx + w / 2, lz + d / 2, 0, 0.92); if (nome) K.spot(nome, lx, 0.89, lz);
  }
  // urso de pelucia gigante (na vitrine da loja de brinquedos)
  function urso(K, lx, lz, ry, esc) {
    const M = K.M, e = esc || 1; es(K, 0.42 * e, lx, 0.42 * e, lz, M.pelucia, 1, 1.05, 0.95); es(K, 0.3 * e, lx, 1.0 * e, lz, M.pelucia); es(K, 0.11 * e, lx + Math.sin(ry) * 0.24 * e, 0.96 * e, lz + Math.cos(ry) * 0.24 * e, M.peluciaClara);
    [-1, 1].forEach(s => { const c = Math.cos(ry), sn = Math.sin(ry); es(K, 0.1 * e, lx + s * c * 0.22 * e, 1.25 * e, lz - s * sn * 0.22 * e, M.pelucia); es(K, 0.14 * e, lx + s * c * 0.4 * e, 0.55 * e, lz - s * sn * 0.4 * e, M.pelucia, 1, 1.4, 1); es(K, 0.14 * e, lx + s * c * 0.22 * e + sn * 0.3 * e, 0.12 * e, lz - s * sn * 0.22 * e + c * 0.3 * e, M.pelucia, 1, 0.8, 1.3); });
    K.col(lx - 0.5 * e, lz - 0.5 * e, lx + 0.5 * e, lz + 0.5 * e, 0, 1.3 * e);
  }
  // caixas de papelao empilhadas (deposito/estoque)
  function pilhaCaixas(K, lx, lz, n, nome) {
    const M = K.M, R = K.R; let y = 0;
    for (let i = 0; i < n; i++) { const w = 0.45 + R() * 0.35, h = 0.3 + R() * 0.3, d = 0.4 + R() * 0.3; cx(K, w, h, d, lx + (R() - 0.5) * 0.15, y, lz + (R() - 0.5) * 0.15, R() < 0.5 ? M.papelao : M.papelaoEsc, { ry: (R() - 0.5) * 0.4 }); y += h; }
    K.col(lx - 0.45, lz - 0.45, lx + 0.45, lz + 0.45, 0, y); if (nome) K.spot(nome, lx, y, lz); return y;
  }
  // palete com caixas
  function palete(K, lx, lz, ry, nome) { const M = K.M; cx(K, 1.2, 0.14, 1.0, lx, 0, lz, M.madeiraClara, { ry }); return pilhaCaixas(K, lx, lz, 2 + Math.floor(K.R() * 3), nome); }
  // quadro eletrico (o painel de energia da missao): armario cinza com alavancas
  function quadroEletrico(K, lx, lz, ry) {
    const M = K.M, c = Math.cos(ry), s = Math.sin(ry);
    cx(K, 1.4, 1.9, 0.32, lx, 0.25, lz, M.painelEletr, { ry }); cx(K, 1.3, 1.8, 0.02, lx + s * 0.17, 0.3, lz + c * 0.17, M.metal, { ry });
    for (let i = 0; i < 3; i++) { const ox = (i - 1) * 0.36; cx(K, 0.12, 0.3, 0.06, lx + c * ox + s * 0.2, 1.05, lz - s * ox + c * 0.2, M.metalEsc, { ry }); cx(K, 0.05, 0.05, 0.05, lx + c * ox + s * 0.24, 1.42, lz - s * ox + c * 0.24, M.luzVerm, { ry }); }
    cx(K, 0.9, 0.12, 0.02, lx + s * 0.185, 1.72, lz + c * 0.185, M.amarelo, { ry });
    ci(K, 0.05, 0.05, 2.0, lx - c * 0.55, 2.15, lz + s * 0.55, M.metalEsc, 6); ci(K, 0.05, 0.05, 2.0, lx + c * 0.55, 2.15, lz - s * 0.55, M.metalEsc, 6); // eletrodutos subindo
    K.col(lx - (Math.abs(s) > 0.5 ? 0.2 : 0.72), lz - (Math.abs(s) > 0.5 ? 0.72 : 0.2), lx + (Math.abs(s) > 0.5 ? 0.2 : 0.72), lz + (Math.abs(s) > 0.5 ? 0.72 : 0.2), 0, 2.2);
  }
  // armario de aco (vestiario/seguranca): esconderijo
  function armarioAco(K, lx, lz, ry, rotulo) {
    const M = K.M, c = Math.cos(ry), s = Math.sin(ry);
    cx(K, 0.6, 1.95, 0.55, lx, 0, lz, M.metal, { ry }); for (let k = 0; k < 4; k++) cx(K, 0.3, 0.02, 0.01, lx + s * 0.28 - c * 0.0, 1.5 + k * 0.05, lz + c * 0.28, M.metalEsc, { ry });
    const gx = Math.abs(s) > 0.5 ? 0.28 : 0.3, gz = Math.abs(s) > 0.5 ? 0.3 : 0.28; K.col(lx - gx, lz - gz, lx + gx, lz + gz, 0, 1.95);
    if (rotulo) K.esc({ tipo: 'armario', l: [lx + s * 0.75, lz + c * 0.75], cam: [lx + s * 0.05, 1.55, lz + c * 0.05], olhar: ry, rotulo });
  }
  // mesa de escritorio com monitores (sala de seguranca)
  function mesaMonitores(K, lx, lz, ry, telas) {
    const M = K.M, c = Math.cos(ry), s = Math.sin(ry);
    cx(K, 2.6, 0.76, 0.8, lx, 0, lz, M.mdf, { ry }); cx(K, 2.64, 0.03, 0.84, lx, 0.76, lz, M.mdfPreto, { ry });
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 0.78, oy = 0.82 + j * 0.5, oz = -0.25; cx(K, 0.72, 0.46, 0.35, lx + c * ox + s * oz, oy, lz - s * ox + c * oz, M.metalEsc, { ry });
      const g = new THREE.PlaneGeometry(0.6, 0.38); g.rotateY(ry); g.translate(lx + c * ox + s * (oz + 0.18), oy + 0.23, lz - s * ox + c * (oz + 0.18)); if (telas) telas.push(K.fr.geo(g));
    }
    K.col(lx - (Math.abs(s) > 0.5 ? 0.42 : 1.32), lz - (Math.abs(s) > 0.5 ? 1.32 : 0.42), lx + (Math.abs(s) > 0.5 ? 0.42 : 1.32), lz + (Math.abs(s) > 0.5 ? 1.32 : 0.42), 0, 1.8);
    K.spot('seg_mesa', lx + s * 0.25, 0.79, lz + c * 0.25);
  }
  // cabines de banheiro (esconderijo)
  function cabines(K, lx, lz, n) {
    const M = K.M, w = 1.0;
    for (let i = 0; i <= n; i++) cx(K, 0.04, 1.9, 1.45, lx + i * w, 0.15, lz, M.mdfAzul);
    for (let i = 0; i < n; i++) {
      const c = lx + w / 2 + i * w; ci(K, 0.2, 0.18, 0.4, c, 0, lz - 0.35, M.louca, 14); cx(K, 0.42, 0.06, 0.5, c, 0.4, lz - 0.38, M.louca);
      const ab = K.R() < 0.5; cx(K, ab ? 0.04 : w - 0.1, 1.75, ab ? w - 0.1 : 0.04, ab ? c - w / 2 + 0.1 : c, 0.2, ab ? lz + 0.25 + (w - 0.1) / 2 : lz + 0.72, M.mdfAzul);
      K.col(c - w / 2, lz - 0.72, c - w / 2 + 0.04, lz + 0.72, 0, 2.05);
      K.esc({ tipo: 'cabine', l: [c, lz + 1.05], cam: [c, 1.5, lz - 0.1], olhar: 0, rotulo: 'na cabine do banheiro' });
    }
    K.col(lx + n * w - 0.04, lz - 0.72, lx + n * w + 0.04, lz + 0.72, 0, 2.05);
  }
  // pia de banheiro com espelho
  function pias(K, lx, lz, n, ry) {
    const M = K.M; cx(K, n * 0.8, 0.12, 0.55, lx, 0.8, lz, M.granito); for (let i = 0; i < n; i++) ci(K, 0.18, 0.14, 0.12, lx - n * 0.4 + 0.4 + i * 0.8, 0.72, lz, M.louca, 14);
    cx(K, n * 0.8, 1.0, 0.02, lx, 1.2, lz - 0.28, M.espelho); K.col(lx - n * 0.4, lz - 0.28, lx + n * 0.4, lz + 0.28, 0, 0.95); K.spot('pia' + lx.toFixed(0), lx, 0.92, lz);
  }
  // escada de abrir, latas de tinta e lona (loja vazia em reforma)
  function reforma(K, lx, lz) {
    const M = K.M; [-1, 1].forEach(s => cx(K, 0.05, 1.9, 0.05, lx + s * 0.25, 0, lz - 0.2, M.aluminio || M.cromo, { rx: 0.18 })); for (let k = 0; k < 5; k++) cx(K, 0.5, 0.03, 0.06, lx, 0.3 + k * 0.33, lz - 0.2 + k * 0.06, M.cromo);
    for (let k = 0; k < 4; k++) ci(K, 0.13, 0.13, 0.25, lx + 0.8 + (k % 2) * 0.3, 0, lz + Math.floor(k / 2) * 0.3, M.tinta, 12);
    const lona = new THREE.PlaneGeometry(3, 2.4, 10, 8), p = lona.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3.1) * 0.12 + Math.cos(p.getY(i) * 2.3) * 0.08); lona.computeVertexNormals(); lona.rotateX(-Math.PI / 2); lona.translate(lx - 1.5, 0.06, lz + 1.6); K.add(K.fr.geo(lona), M.lona);
    K.col(lx - 0.35, lz - 0.45, lx + 0.35, lz + 0.1, 0, 1.9);
  }
  // bancada de ferramentas
  function bancada(K, lx, lz, ry, nome) {
    const M = K.M, gira = Math.abs(Math.sin(ry)) > 0.5; cx(K, gira ? 0.7 : 2.0, 0.9, gira ? 2.0 : 0.7, lx, 0, lz, M.madeira); cx(K, gira ? 0.75 : 2.05, 0.05, gira ? 2.05 : 0.75, lx, 0.9, lz, M.metalEsc);
    cx(K, 0.3, 0.15, 0.2, lx, 0.95, lz, M.plastVerm); cx(K, 0.05, 0.05, 0.4, lx + 0.4, 0.95, lz, M.metal);
    K.col(lx - (gira ? 0.36 : 1.02), lz - (gira ? 1.02 : 0.36), lx + (gira ? 0.36 : 1.02), lz + (gira ? 1.02 : 0.36), 0, 0.96); if (nome) K.spot(nome, lx - 0.3, 0.955, lz);
  }
  // carrinho de compras (largado): cesto de arame, aro de tubo, pega de plastico, estrado de baixo e quatro rodizios
  function carrinho(K, lx, lz, ry, tombado) {
    const M = K.M, V = (x, y, z) => new THREE.Vector3(x, y, z), m4 = new THREE.Matrix4(), um = V(1, 1, 1), up = V(0, 1, 0);
    m4.compose(V(lx, tombado ? 0.285 : 0, lz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), um); if (tombado) m4.multiply(new THREE.Matrix4().makeRotationZ(1.50)).multiply(new THREE.Matrix4().makeTranslation(0, -0.5, 0));
    const poe = (g, m) => { g.applyMatrix4(m4); K.add(K.fr.geo(g), m); }, tubo = (a, b, r, m, seg) => { const d = b.clone().sub(a), l = d.length(); poe(new THREE.CylinderGeometry(r, r, l, seg || 7).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.divideScalar(l)), um)), m || M.cromo); };
    const quad = (a, b, c, d) => { const g = new THREE.BufferGeometry(), w = (a.distanceTo(b) + c.distanceTo(d)) / 2 / 0.030, h = (a.distanceTo(d) + b.distanceTo(c)) / 2 / 0.075; g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d].reduce((l, v) => l.concat(v.toArray()), []), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w, 0, w, h, 0, h], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); poe(g, M.arame); };
    const T = s => V(s * 0.27, 0.98, -0.40), F = s => V(s * 0.235, 0.94, 0.46), t = s => V(s * 0.23, 0.50, -0.33), f = s => V(s * 0.175, 0.565, 0.39);
    [-1, 1].forEach(s => { quad(t(s), f(s), F(s), T(s)); tubo(T(s), F(s), 0.0085); tubo(t(s), f(s), 0.006); tubo(F(s), f(s), 0.006); tubo(T(s), t(s), 0.0075); }); quad(f(-1), f(1), F(1), F(-1)); quad(t(-1), t(1), f(1), f(-1)); quad(V(-0.225, 0.52, -0.31), V(0.225, 0.52, -0.31), V(0.262, 0.97, -0.385), V(-0.262, 0.97, -0.385));
    quad(V(-0.22, 0.74, -0.33), V(0.22, 0.74, -0.33), V(0.23, 0.72, -0.12), V(-0.23, 0.72, -0.12)); quad(V(-0.23, 0.72, -0.12), V(0.23, 0.72, -0.12), V(0.24, 0.93, -0.07), V(-0.24, 0.93, -0.07)); // cadeirinha
    tubo(F(-1), F(1), 0.0085); tubo(T(-1), T(1), 0.0085); tubo(f(-1), f(1), 0.006); [-1, 1].forEach(s => { tubo(T(s), V(s * 0.262, 1.035, -0.50), 0.0095); tubo(V(s * 0.262, 1.035, -0.50), V(s * 0.19, 1.035, -0.50), 0.0095); tubo(t(s), V(s * 0.255, 0.155, -0.40), 0.0105); tubo(V(s * 0.255, 0.155, -0.40), V(s * 0.165, 0.175, 0.40), 0.0105); tubo(V(s * 0.215, 0.165, -0.02), V(s * 0.20, 0.53, 0.05), 0.008); });
    tubo(V(-0.20, 1.035, -0.50), V(0.20, 1.035, -0.50), 0.017, M.plastVerm, 10); tubo(V(-0.255, 0.155, -0.40), V(0.255, 0.155, -0.40), 0.0095); tubo(V(-0.165, 0.175, 0.40), V(0.165, 0.175, 0.40), 0.0095); quad(V(-0.24, 0.17, -0.36), V(0.24, 0.17, -0.36), V(0.17, 0.19, 0.36), V(-0.17, 0.19, 0.36));
    [[-1, -0.40, 0.255], [1, -0.40, 0.255], [-1, 0.40, 0.165], [1, 0.40, 0.165]].forEach(([s, z, x], k) => { const g = new THREE.CylinderGeometry(0.058, 0.058, 0.026, 14); g.rotateZ(Math.PI / 2); g.rotateY(k * 1.3); g.translate(s * x, 0.058, z); poe(g, M.borracha); poe(new THREE.BoxGeometry(0.038, 0.10, 0.022).rotateY(k * 1.3).translate(s * x, 0.115, z), M.metal); });
    K.col(lx - 0.45, lz - 0.45, lx + 0.45, lz + 0.45, 0, tombado ? 0.6 : 1.0);
  }
  // ---------- praca e miudezas (cada uma vira uma peca modelada em 13_moveis3d.js) ----------
  function bancoSapato(K, x, z, nome) { cx(K, 1.1, 0.42, 0.45, x, 0, z, K.M.mdfVerm); K.col(x - 0.55, z - 0.23, x + 0.55, z + 0.23, 0, 0.42); if (nome) K.spot(nome, x, 0.42, z); }
  function espelhoPe(K, x, z) { cx(K, 0.5, 1.6, 0.03, x, 0.2, z, K.M.espelho); }
  function maqCafe(K, x, z) { cx(K, 0.6, 0.5, 0.45, x, 1.04, z, K.M.cromo); }
  function bolas(K, x, z) { for (let k = 0; k < 6; k++) es(K, 0.11, x + k * 0.25, 0.12, z + (k % 2) * 0.2, k % 2 ? K.M.plastAmar : K.M.mdf); }
  // quiosque: balcao em U (frente e lados) com a passagem do funcionario atras; atras do balcao da frente da para se esconder
  function quiosque(K, placa, MT) {
    balcao(K, 0, 0.95, 2.4, 0, K.nome + '_b', 'atrás do quiosque'); balcao(K, -1.05, 0.0, 1.6, Math.PI / 2, null, null); balcao(K, 1.05, 0.0, 1.6, -Math.PI / 2, null, null);
    [-1, 1].forEach(s => { cx(K, 0.62, 1.0, 0.65, s * 1.06, 0, -0.98, K.M.mdfPreto); K.col(s * 1.06 - 0.31, -1.3, s * 1.06 + 0.31, -0.65, 0, 1.0); }); // a passagem fica no meio, atras
    [[-1.3, -1.25], [1.3, -1.25], [-1.3, 1.25], [1.3, 1.25]].forEach(([a, b]) => ci(K, 0.035, 0.035, 2.6, a, 0, b, MT.aco, 8)); cx(K, 2.9, 0.25, 2.9, 0, 2.6, 0, MT.preto); cx(K, 2.0, 0.7, 0.06, 0, 1.8, -1.25, K.M.mdf); // (o cardapio fica alto: da para passar por baixo)
  }
  function canteiro(K, MT) {
    const M = K.M, R = K.R, w = 1.4, d = 3.6; cx(K, w, 0.55, d, 0, 0, 0, MT.granito); K.add(K.fr.geo(G().chao(-w / 2 + 0.08, -d / 2 + 0.08, w / 2 - 0.08, d / 2 - 0.08, 0.555)), MT.concreto, { tile: 2 }); K.col(-w / 2, -d / 2, w / 2, d / 2, 0, 0.55);
    for (let k = 0; k < 5; k++) { const px = (R() - 0.5) * (w - 0.5), pz = (R() - 0.5) * (d - 0.5), h = 0.6 + R() * 1.2; ci(K, 0.015, 0.03, h, px, 0.5, pz, M.papelaoEsc, 5); for (let f = 0; f < 4; f++) { const g = new THREE.PlaneGeometry(0.35, 0.12); g.rotateY(R() * 6); g.rotateZ(0.3 + R() * 0.6); g.translate(px, 0.5 + h * (0.5 + R() * 0.5), pz); K.add(K.fr.geo(g), M.papelao); } }
  }
  function banco(K, MT) { cx(K, 1.8, 0.08, 0.5, 0, 0.42, 0, K.M.madeira); cx(K, 1.8, 0.5, 0.06, 0, 0.5, -0.24, K.M.madeira); [-0.75, 0.75].forEach(a => cx(K, 0.08, 0.42, 0.45, a, 0, 0, MT.aco)); K.col(-0.9, -0.27, 0.9, 0.25, 0, 0.9); }
  function lixeira(K, MT) { ci(K, 0.25, 0.22, 0.85, 0, 0, 0, MT.aco, 14); K.col(-0.26, -0.26, 0.26, 0.26, 0, 0.85); }
  function totem(K, MT) { cx(K, 1.3, 2.0, 0.12, 0, 0.3, 0, MT.preto); K.col(-0.65, -0.1, 0.65, 0.1, 0, 2.3); }
  function coluna(K, x, z, MT) { ci(K, 0.44, 0.44, 0.12, x, 0, z, MT.granito, 20); K.col(x - 0.38, z - 0.38, x + 0.38, z + 0.38, 0, 25); }
  // barricada de mesas (alguem tentou se trancar aqui)
  function barricada(K) { for (let k = 0; k < 4; k++) cx(K, 1.2, 0.05, 0.7, (k - 1.5) * 0.4, 0.75 + k * 0.08, 0, K.M.madeira, { ry: K.R() - 0.5, rz: (K.R() - 0.5) * 0.5 }); K.col(-1.0, -0.5, 0.6, 0.5, 0, 1.0); }
  T2.moveis = { bancoSapato, espelhoPe, maqCafe, bolas, quiosque, canteiro, banco, lixeira, totem, coluna, barricada, arara, araraRedonda, manequim, estante, gondola, balcao, provadores, mesaCafe, paredeTVs, mesaExpo, urso, pilhaCaixas, palete, quadroEletrico, armarioAco, mesaMonitores, cabines, pias, reforma, bancada, carrinho };

  // ---------- cada tipo de loja ----------
  // Local: largura W em x (-W/2..W/2), fundo D em z (-D/2 = parede de tras, +D/2 = vitrine). Estoque no fundo (zE: parede do estoque).
  // K.nome = prefixo dos lugares de itens.
  const MV = T2.moveis;
  // Caminho do estoque: a porta dos fundos e o vao da divisoria ficam em lx = W/2 - 1,2 (lado direito de quem olha para o fundo).
  // Por isso nada fica em lx > W/2 - 2 perto da divisoria (zE ate zE + 1,6), nem na frente da entrada (|lx| < 1,6 perto da vitrine).
  T2.mobiliar = {
    roupas(K, W, D, zE) {
      const R = K.R, n = K.nome;
      // vitrines: manequins de frente para o corredor
      [-1, 1].forEach(s => { MV.manequim(K, s * (W / 2 - 1.0), D / 2 - 0.9, R() * 0.5 - 0.25); MV.manequim(K, s * (W / 2 - 2.0), D / 2 - 1.1, R() * 0.6 - 0.3, { semCabeca: R() < 0.5 }); });
      MV.arara(K, -W / 2 + 0.45, 1.4, 2.8, 1); MV.arara(K, W / 2 - 0.45, 0.9, 3.0, 1);
      MV.araraRedonda(K, -1.6, 1.8); MV.araraRedonda(K, 2.2, 1.4); MV.arara(K, 0, 0.0, 2.4, 0);
      MV.provadores(K, -W / 2 + 0.05, zE + 0.75, 3);
      MV.estante(K, W / 2 - 0.3, -1.6, 1.0, 2.1, 0.45, -Math.PI / 2, 'roupa', n + '_est');
      MV.balcao(K, 1.0, zE + 1.8, 2.0, 0, n + '_caixa', 'atrás do balcão');
      MV.manequim(K, -0.3, 0.9, Math.PI + 0.3, { escuro: true }); // um no meio da loja, de costas para a vitrine... parado como gente
    },
    eletro(K, W, D, zE) {
      const n = K.nome;
      MV.paredeTVs(K, -0.4, zE + 0.1, 4, 3, 0);
      MV.mesaExpo(K, -1.5, 1.2, 1.8, 0.9, n + '_mesa1'); MV.mesaExpo(K, 1.6, 0.0, 1.8, 0.9, n + '_mesa2'); MV.mesaExpo(K, -1.0, D / 2 - 2.0, 2.4, 0.9);
      MV.gondola(K, 2.2, 2.6, 2.4, Math.PI / 2, 'eletro', n + '_gon');
      MV.estante(K, -W / 2 + 0.3, 1.8, 3.0, 2.0, 0.45, Math.PI / 2, 'eletro', n + '_est');
      MV.balcao(K, -W / 2 + 1.45, -1.6, 1.8, Math.PI / 2, n + '_caixa', 'atrás do balcão');
    },
    brinquedos(K, W, D, zE) {
      const n = K.nome;
      MV.urso(K, -W / 2 + 1.3, D / 2 - 0.8, 0.3, 1.2); MV.urso(K, W / 2 - 1.0, D / 2 - 1.0, -0.4, 0.8);
      MV.gondola(K, -1.6, 0.4, 3.0, Math.PI / 2, 'brinquedo', n + '_g1'); MV.gondola(K, 1.2, 0.4, 3.0, Math.PI / 2, 'brinquedo', n + '_g2');
      MV.estante(K, -W / 2 + 0.3, zE + 1.9, 2.6, 2.2, 0.45, Math.PI / 2, 'brinquedo', n + '_est');
      MV.estante(K, W / 2 - 0.3, 0.6, 2.6, 2.2, 0.45, -Math.PI / 2, 'brinquedo');
      MV.balcao(K, -0.4, zE + 1.2, 2.2, 0, n + '_caixa', 'atrás do balcão');
    },
    farmacia(K, W, D, zE) {
      const n = K.nome;
      MV.gondola(K, -2.0, 1.0, 3.2, Math.PI / 2, 'remedio', n + '_g1'); MV.gondola(K, 0.4, 1.0, 3.2, Math.PI / 2, 'remedio', n + '_g2');
      MV.estante(K, W / 2 - 0.3, 1.0, 3.2, 2.0, 0.4, -Math.PI / 2, 'remedio', n + '_est');
      MV.balcao(K, -0.6, zE + 1.6, 3.4, 0, n + '_caixa', 'atrás do balcão da farmácia', K.M.mdf);
      MV.estante(K, -0.6, zE + 0.3, 3.6, 2.2, 0.4, 0, 'remedio', n + '_fundo');
    },
    calcados(K, W, D, zE) {
      const n = K.nome;
      MV.estante(K, -W / 2 + 0.3, 0.6, 4.0, 2.3, 0.4, Math.PI / 2, 'sapato', n + '_e1'); MV.estante(K, W / 2 - 0.3, 0.9, 3.4, 2.3, 0.4, -Math.PI / 2, 'sapato', n + '_e2');
      [[-0.8, 0.6], [0.9, 1.6], [0, -0.4]].forEach(([x, z], k) => MV.bancoSapato(K, x, z, k ? null : n + '_banco'));
      MV.espelhoPe(K, -1.6, zE + 0.12);
      MV.balcao(K, -0.4, zE + 1.6, 2.0, 0, n + '_caixa', 'atrás do balcão');
    },
    livraria(K, W, D, zE) {
      const n = K.nome;
      MV.estante(K, -W / 2 + 0.3, 0.2, 5.0, 2.4, 0.35, Math.PI / 2, 'livro', n + '_e1'); MV.estante(K, W / 2 - 0.3, 0.7, 4.0, 2.4, 0.35, -Math.PI / 2, 'livro', n + '_e2');
      MV.gondola(K, 0, 0.2, 2.6, Math.PI / 2, 'livro', n + '_g');
      MV.mesaExpo(K, 0, D / 2 - 2.2, 2.0, 1.0, n + '_mesa');
      MV.balcao(K, -1.6, zE + 1.4, 1.8, 0, n + '_caixa', 'atrás do balcão');
    },
    cafe(K, W, D, zE) {
      const n = K.nome, M = K.M;
      MV.balcao(K, -0.6, zE + 1.4, 3.6, 0, n + '_balcao', 'atrás do balcão do café', M.madeira);
      MV.maqCafe(K, -1.8, zE + 1.4);
      MV.estante(K, -0.6, zE + 0.25, 3.6, 2.0, 0.35, 0, 'caixa', n + '_est');
      [[-2.0, 0.8], [1.6, 0.6], [-0.2, 2.2], [-2.1, 3.2], [2.0, 2.8]].forEach(([x, z], k) => MV.mesaCafe(K, x, z, k < 2 ? n + '_m' + k : null));
    },
    esporte(K, W, D, zE) {
      const n = K.nome;
      MV.arara(K, -W / 2 + 0.45, 0.9, 3.0, 1); MV.araraRedonda(K, 1.4, 1.4); MV.gondola(K, 0.0, -0.2, 2.0, Math.PI / 2, 'caixa', n + '_g');
      MV.bolas(K, 1.0, 2.6);
      MV.balcao(K, -2.0, zE + 1.6, 1.8, 0, n + '_caixa', 'atrás do balcão');
    },
    otica(K, W, D, zE) { // fechada (grade abaixada): vitrines de oculos e o balcao
      const n = K.nome; MV.mesaExpo(K, -1.6, 1.0, 1.6, 0.7, n + '_m1'); MV.mesaExpo(K, 1.2, 2.4, 1.6, 0.7); MV.estante(K, -W / 2 + 0.3, 0.8, 3.0, 2.0, 0.35, Math.PI / 2, 'caixa', n + '_est');
      MV.balcao(K, -1.0, zE + 1.6, 2.2, 0, n + '_caixa', 'atrás do balcão'); MV.espelhoPe(K, -2.6, zE + 0.12);
    },
    joias(K, W, D, zE) { // fechada: balcoes de vidro (vazios: levaram tudo)
      const n = K.nome; [[-2.0, 1.4], [0.6, 2.6], [-0.6, -0.2]].forEach(([x, z], k) => MV.mesaExpo(K, x, z, 1.8, 0.6, k ? null : n + '_vit'));
      MV.balcao(K, -1.0, zE + 1.6, 2.4, 0, n + '_caixa', 'atrás do balcão');
    },
    vazia(K, W, D, zE) { MV.reforma(K, -1.0, 0.5); MV.pilhaCaixas(K, 1.6, -0.6, 3, K.nome + '_cx'); MV.pilhaCaixas(K, 2.2, 0.6, 2); },
    estoque(K, W, zE, zFundo) { // fundo de qualquer loja: estante na esquerda, caixas ao lado; o meio do fundo fica livre (pode ter o painel)
      MV.estante(K, -W / 2 + 0.3, (zE + zFundo) / 2, Math.min(2.4, zE - zFundo - 0.2), 2.1, 0.45, Math.PI / 2, 'caixa', K.nome + '_estoque');
      MV.pilhaCaixas(K, -W / 2 + 1.5, zFundo + 0.6, 3);
    }
  };
})();
