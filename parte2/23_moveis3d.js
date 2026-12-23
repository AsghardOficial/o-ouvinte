// parte2/23_moveis3d.js — os moveis modelados da torre (assets/moveis/torre*.bin, feitos em tools/moveis/pecas_t*.py) no lugar dos
// moveis simples de 22_moveis.js. Os simples continuam cuidando da colisao, das falas e do que se mexe (e servem de alvo para a mira):
// aqui so entra a APARENCIA. Aparelho fraco (qualidade Baixa): ficam os simples. Pacote atrasado: a troca acontece quando ele chegar.
(function (P) {
  const T = P.m3 = { pronto: false }, PI = Math.PI, Y1 = 6, Y2 = 9.2, tem = n => !!(J.moveis3D && J.moveis3D.tem(n));
  T.leve = () => J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte) || !J.moveis3D || J.cfg.d.moveisSimples;

  // ---------------- materiais proprios da torre ----------------
  const hex = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
  // pano xadrez de verdade: fio de urdume e de trama se alternando na diagonal
  function xadrez(lx, ly, n) {
    const linha = faixas => { const r = []; let t = 0; faixas.forEach(f => { t += f[0]; }); for (let x = 0; x < 512; x++) { let q = x / 512 * t, k = 0; while (k < faixas.length - 1 && q >= faixas[k][0]) q -= faixas[k++][0]; r.push(hex(faixas[k][1])); } return r; };
    const A = linha(lx), B = linha(ly || lx); n = n || 3;
    const x = J.textura(512, 512, (g, w, a) => { const im = g.createImageData(w, a), d = im.data; for (let y = 0; y < a; y++) for (let x = 0; x < w; x++) { const c = (((x / n) | 0) + ((y / n) | 0)) & 3, s = c < 2 ? A[x] : B[y], fio = 0.86 + 0.14 * Math.sin((c < 2 ? x : y) / n * Math.PI * 2 + 1) + (Math.random() - 0.5) * 0.10, i = (y * w + x) * 4; d[i] = s[0] * fio; d[i + 1] = s[1] * fio; d[i + 2] = s[2] * fio; d[i + 3] = 255; } g.putImageData(im, 0, 0); });
    x.wrapS = x.wrapT = THREE.RepeatWrapping; return x;
  }
  // tapete de tear: losangos em degraus, faixas e a trama de la aparecendo
  function tear(w, a, C, sem) {
    return J.textura(w, a, (g) => {
      let s = sem || 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, q = 8, nx = w / q, ny = a / q, px = (x, y, c) => { g.fillStyle = c; g.fillRect(x * q, y * q, q, q); };
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const bx = Math.min(x, nx - 1 - x), by = Math.min(y, ny - 1 - y); let c = C[0];
        if (bx < 2 || by < 2) c = C[3]; else if (bx < 4 || by < 4) c = C[2]; else if (by < 9) c = ((x + (y & 3)) >> 1) & 1 ? C[1] : C[2]; else if (by < 11) c = C[3];
        else { const L = 28, X = ((x - nx / 2) % L + L * 1.5) % L - L / 2, Y = ((y - ny / 2) % L + L * 1.5) % L - L / 2, d = Math.abs(Math.round(X)) + Math.abs(Math.floor(Y / 2) * 2); c = d < 3 ? C[1] : d < 6 ? C[3] : d < 9 ? C[2] : d < 11 ? C[1] : d < 13 ? C[3] : C[0]; }
        px(x, y, c);
      }
      const im = g.getImageData(0, 0, w, a), d = im.data; for (let y = 0; y < a; y++) { const f = 0.93 + R() * 0.12; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, k = f * (0.82 + 0.18 * Math.abs(Math.sin(y * PI / 4)) + 0.10 * Math.sin((x + (y >> 2 & 1) * 3) * PI / 3)) + (R() - 0.5) * 0.10; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } } g.putImageData(im, 0, 0);
    });
  }
  let h = null;
  T.mats = () => h || (h = (() => {
    const S = o => new THREE.MeshStandardMaterial(o), marca = m => { Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); return m; };
    const pano = (map, tile, o) => { const m = marca(S(Object.assign({ map, roughness: 0.97, vertexColors: true }, o || {}))); m.userData.tile = tile; return m; }; let md = null;
    return { K: 1, latao: () => S({ color: 0x7a5a2a, metalness: 0.8, roughness: 0.4 }),
      m: { madeira: () => { if (!md) { const t = J.tex.madeira('#b08a62').clone(); t.needsUpdate = true; t.userData = { hd: 'carvalho' }; md = S({ map: t, roughness: 0.6 }); } return md; }, tecido: c => S({ map: J.tex.tecido(c || '#6a2a2a'), roughness: 0.95 }), lata: () => S({ color: 0x5a4a3a, roughness: 0.8 }) },
      mats3D: {
        xadrezT: pano(xadrez([[5, '#6e4426'], [1, '#c9a468'], [3, '#2e1c10'], [1, '#b85c24'], [3, '#2e1c10'], [1, '#c9a468'], [5, '#6e4426'], [4, '#a07a48']], null, 3), 0.34),
        flanelaT: pano(xadrez([[1, '#ffffff'], [1, '#2a2a2a']], null, 3), 0.17), toalhaT: pano(xadrez([[1, '#efe8d6'], [1, '#a8241c']], null, 4), 0.085), cupulaT: pano(xadrez([[1, '#ffffff'], [1, '#f2ecdc']], null, 2), 0.05),
        cortBanhoT: pano(J.textura(256, 256, (g, w, a) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, a); g.strokeStyle = '#9fc0b4'; g.lineWidth = 5; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 32 + i * 64, y = 32 + j * 64; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 11, y); g.lineTo(x, y + 14); g.lineTo(x - 11, y); g.closePath(); g.stroke(); } }), 0.42, { roughness: 0.42, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
        isolT: marca(S({ color: 0x1c4a34, roughness: 0.07, metalness: 0.1, transparent: true, opacity: 0.84 })), micaT: marca(S({ color: 0x0a0503, roughness: 0.14, metalness: 0.1 }))
      } };
  })());

  // tapete com espessura, leve ondulacao e franja nas duas pontas (x0..z1 no chao; franja no lado 'x' ou 'z')
  T.tapete = (x0, z0, x1, z1, y, cores, franja, sem) => {
    const g = new THREE.Group(), w = x1 - x0, d = z1 - z0, nx = Math.ceil(w * 9), nz = Math.ceil(d * 9), px = franja === 'z', tx = tear(px ? 512 : 1024, px ? 1024 : 512, cores, sem), fr = [], cf = [], F = px ? w : d, n = Math.round(F / 0.013); let s = sem || 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const alt = (u, v) => 0.006 + 0.0022 * (Math.sin(u * 7 + v * 3 + (sem || 0)) + Math.sin(v * 9 - u * 2)) + 0.007 * Math.pow(Math.max(0, Math.abs(u - 0.5) * 2 - 0.86) / 0.14, 2) * Math.max(0, Math.sin(v * 11 + (sem || 0)));
    const pl = new THREE.PlaneGeometry(w, d, nx, nz); pl.rotateX(-PI / 2); const a = pl.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, alt(a.getX(i) / w + 0.5, a.getZ(i) / d + 0.5)); pl.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: tx, roughness: 1 }); Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); const me = new THREE.Mesh(pl, m); me.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); g.add(me);
    for (const l of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * F - F / 2 + (R() - 0.5) * 0.004, c = 0.055 + R() * 0.018, j = (R() - 0.5) * 0.022, e = 0.0032, y0 = 0.005, y1 = 0.0015, q = (r, c1, y2) => px ? [r, y2, l * (d / 2 - 0.006 + c1)] : [l * (w / 2 - 0.006 + c1), y2, r], A = q(t - e, 0, y0), B = q(t + e, 0, y0), C = q(t + j + e * 0.6, c, y1), D = q(t + j - e * 0.6, c, y1); fr.push(...A, ...B, ...C, ...A, ...C, ...D); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fr, 3)); const nn = new Float32Array(fr.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; fg.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
    const mf = new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 1, side: THREE.DoubleSide }); mf.color.convertSRGBToLinear(); Object.assign(mf.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); const f = new THREE.Mesh(fg, mf); f.position.copy(me.position); g.add(f);
    g.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.userData.estatico = true; } }); return g;
  };

  // ---------------- a lista de trocas ----------------
  // n: peca; v: objetos antigos (o primeiro da a posicao); em: [x,y,z,giro] em vez da posicao do antigo; e: escala; fica: o que nao sai;
  // piv: { parte que se mexe: grupo que ja existe }; dentro: a peca vai como filha do antigo (ele some ou se mexe inteiro); r: comodo; t: troca de material
  function lista() {
    const G = P.moveis.g, M = P.moveis, id = k => P.mundo.porId[k].obj, girar = o => o.children.filter(c => c.userData.dinamico), L = [], poe = (r, n, v, op) => L.push(Object.assign({ r, n, v: [].concat(v) }, op || {})), so = n => G[n] || [], zf = -2.93, lum = P.torre.luzes.luminaria;
    // cozinha
    poe('coz', 'cozT', [...so('baixo'), id('pia')], { em: [0.775, Y1, zf, 0] }); poe('coz', 'cimaT', so('cima'), { em: [0.025, Y1 + 1.45, zf, 0] }); poe('coz', 'cimaT', [], { em: [2.325, Y1 + 1.45, zf, 0], e: [0.895, 1, 1] });
    poe('coz', 'fogaoT', id('fogao')); poe('coz', 'gelaT', id('geladeira'), { piv: { porta: girar(id('geladeira'))[0] } }); poe('coz', 'microT', so('micro')); poe('coz', 'cafT', id('cafeteira'), { fica: [M.cafe] });
    poe('coz', 'canecaT', so('canecas'), { em: [0.68, Y1 + 0.9, -2.5, 0.8] }); poe('coz', 'canecaT', [], { em: [0.8, Y1 + 0.9, -2.55, 2.4], cor: '#2a4a7a' });
    poe('coz', 'mesaT', so('mesa')); poe('coz', 'canecaT', [], { em: [1.4, Y1 + 0.768, -1.05, 1.9], cor: '#7a2a2a' }); so('cadeira').forEach((c, i) => poe('coz', 'cadT', c, { gira: [0.12, -0.2][i] }));
    // sala
    poe('sala', 'sofaT', id('sofa')); poe('sala', 'mesaCT', so('centro')); poe('sala', 'rackT', so('rack')); poe('sala', 'tvT', id('tv'), { fica: [id('tv').children[3]] }); poe('sala', 'estT', id('estante')); poe('sala', 'cabT', id('casaco')); poe('sala', 'extT', so('extintor'), { gira: PI });
    so('tapete').forEach((o, i) => L.push({ r: i ? 'quarto' : 'sala', f: () => i ? T.tapete(-3.6, -2.2, -2.1, -1.0, Y1 + 0.013, ['#28344a', '#c8b48a', '#8a3a28', '#161a22'], 'x', 23) : T.tapete(0.6, 0.5, 2.9, 2.3, Y1 + 0.013, ['#6a2a20', '#cdb88c', '#24324c', '#1c1410'], 'x', 11), v: [o] }));
    // quarto
    poe('quarto', 'camaT', id('cama')); poe('quarto', 'criadoT', so('criado')); poe('quarto', 'roupT', id('guarda_roupa'), { piv: { portaE: girar(id('guarda_roupa'))[0], portaD: girar(id('guarda_roupa'))[1] } });
    // banheiro
    poe('banho', 'vasoT', id('vaso')); poe('banho', 'piaT', id('espelho'), { fica: [id('espelho').children.find(m => m.material === M.M.espelho)] }); poe('banho', 'boxT', id('chuveiro')); poe('banho', 'toaT', so('toalha'), { em: [-0.725, Y1 + 1.25, 1.05, -PI / 2] });
    L.push({ r: 'banho', f: () => T.tapete(-3.27, 1.76, -2.73, 2.12, Y1 + 0.021, ['#4a6470', '#b8b4a0', '#38505c', '#2c3e48'], 'x', 31), v: so('tapetinho') });
    // cabine
    poe('cab', 'bancT', so('bancada'), { piv: { gaveta: id('gaveta') } }); poe('cab', 'cadnT', id('caderno'), { dentro: true }); poe('cab', 'monT', id('pc')); poe('cab', 'tecT', so('teclado')); poe('cab', 'mouT', so('mouse'), { em: [0.9, Y2 + 0.765, 2.42, 0] }); poe('cab', 'gabT', so('gabinete'));
    poe('cab', 'lumT', id('luminaria'), { ficaMat: lum && lum.mat }); poe('cab', 'livT', id('livro')); poe('cab', 'misT', so('miudezas'), { em: [0, Y2, 0, 0] }); poe('cab', 'tfT', id('toca_fitas'), { fica: M.tocaFitas.carretel }); poe('cab', 'radT', id('radio'), { depois: () => { const a = P.caixa(id('radio'), 0.0016, 0.03, 0.002, M.M.preto, 0.105, 0.115, 0.16); a.rotation.z = 0.5; a.castShadow = false; a.userData.m3 = true; } });
    poe('cab', 'binT', id('binoculo'), { dentro: true }); poe('cab', 'locT', id('localizador')); poe('cab', 'banqT', id('banquinho')); poe('cab', 'cgT', M.cadeiraPC, { gira: 0.3 }); poe('cab', 'arqT', id('arquivo')); poe('cab', 'lampT', so('lampiao'));
    const pa = girar(id('armario')); poe('cab', 'armT', id('armario'), { fica: [M.tabuaSolta, M.caixaFitas], piv: { portaE: pa[0], portaD: pa[1] } }); poe('cab', 'fitasT', M.caixaFitas, { dentro: true }); poe('cab', 'ebT', id('fichario')); poe('cab', 'flT', id('fogao_lenha')); poe('cab', 'extT', so('extintor2'), { gira: 0.8 });
    poe('cab', 'ferrT', M.caixaFerramentas, { dentro: true });
    // varanda, passarela e chao
    so('cadVaranda').forEach(c => poe('fora', 'adirT', c)); poe('fora', 'junT', M.caixaJuncao.grupo, { piv: { tampa: M.caixaJuncao.tampa } }); poe('fora', 'barril', so('barril'), { em: [-3.6, Y1, 5.2, 0.7] }); poe('chao', 'corrT', id('correio'));
    // portas: folha de tabuas nas de fora, de almofadas nas de dentro (a frente do modelo, com o Z, fica para o lado de dentro)
    for (const p of P.torre.portas) { const fora = /entrada|cabine/.test(p.id), w = p.b - p.a, ladoB = p.folha.children[0].position[p.eixo === 'x' ? 'x' : 'z'] < 0, ry = p.eixo === 'x' ? (ladoB ? PI : 0) : (ladoB ? PI / 2 : -PI / 2); poe('portas', fora ? 'portaT' : 'portaI', p.folha, { dentro: true, giro: ry, e: [w / (fora ? 0.9 : 0.85), 1.0125, p.id === 'cabine' ? -1 : 1], porta: p }); }
    return L;
  }

  // ---------------- a troca ----------------
  let raiz = null, L = null, R = {}; const guarda = new Map(); let nada = null;
  // as malhas antigas de uma troca: pula o que e alvo de outra troca, telas, luzinhas e o que esta em 'fica'
  function antigos(o) {
    const r = [], alvo = new Set(); L.forEach(q => q.v.forEach(k => alvo.add(k)));
    const anda = (m, topo) => { if (!topo && (alvo.has(m) || (o.fica || []).includes(m))) return; if (m.isMesh && !m.userData.m3 && !m.userData.canvas && !m.material.isMeshBasicMaterial && m.geometry.type !== 'RingGeometry' && m.material !== o.ficaMat) r.push(m); m.children.forEach(c => anda(c)); };
    o.v.forEach(g => anda(g, true)); return r;
  }
  // antes de juntar a geometria parada: o que vai ser trocado mais tarde fica separado
  T.preparar = () => { if (T.leve()) return; L = L || lista(); if (!T.pronto) L.forEach(o => antigos(o).forEach(m => { m.userData.naoFundir = true; })); };
  const comodo = k => { if (!R[k]) raiz.add(R[k] = new THREE.Group()); return R[k]; };
  T.instalar = () => {
    if (T.pronto || T.leve() || !tem('bancT')) return false; const cena = P.cena; L = L || lista(); cena.updateMatrixWorld(true);
    raiz = new THREE.Group(); raiz.name = 'moveis3d'; cena.add(raiz); nada = new THREE.MeshBasicMaterial({ visible: false });
    const som = []; L.forEach(o => { if (o.f || tem(o.n)) antigos(o).forEach(m => som.push(m)); });
    for (const o of L) {
      if (!o.f && !tem(o.n)) continue; let g = null; const c = comodo(o.r);
      if (o.f) { g = o.f(); c.add(g); } else {
        g = new THREE.Group(); if (o.dentro) { if (o.giro) g.rotation.y = o.giro; o.v[0].add(g); } else { if (o.em) { g.position.set(o.em[0], o.em[1], o.em[2]); g.rotation.y = o.em[3] || 0; } else o.v[0].matrixWorld.decompose(g.position, g.quaternion, g.scale); if (o.gira) g.rotation.y += o.gira; c.add(g); }
        if (o.e) g.scale.set(o.e[0], o.e[1], o.e[2]); const mv = J.moveis3D.por(g, o.n, T.mats(), o.t);
        if (o.cor) { const k = new THREE.Color(o.cor).convertSRGBToLinear(); g.traverse(m => { if (m.isMesh && m.material.vertexColors && m.material.userData.lin) { const q = m.material.clone(); Object.assign(q.userData, m.material.userData); q.color.copy(k).multiplyScalar(1.35); m.material = q; } }); }
        for (const k in mv) { const piv = o.piv && o.piv[k]; if (!piv) continue; mv[k].children.slice().forEach(m => piv.add(m)); g.remove(mv[k]); piv.children.forEach(m => { if (m.isMesh && m.geometry.attributes.color) { m.userData.m3 = m.userData.naoFundir = true; m.userData.interativo = piv.userData.interativo; } }); }
      }
      g.traverse(m => { if (m.isMesh) { m.userData.m3 = m.userData.naoFundir = true; if (o.dentro) { m.userData.estatico = false; m.userData.interativo = o.v[0].userData.interativo; } if (o.porta) m.userData.porta = o.porta; } }); if (o.depois) o.depois();
    }
    som.forEach(m => { if (m.userData.interativo || m.children.length) m.material = nada; else if (m.parent) m.parent.remove(m); });
    T.pronto = true; return true;
  };
  // cada comodo vira poucos desenhos (so quando as texturas HD ja chegaram)
  T.fundir = () => { if (T.pronto && J.fundirMisto && J.hd && J.hd.estado.texPronto && !T.fundido) { T.fundido = true; raiz.updateMatrixWorld(true); for (const k in R) if (k !== 'portas') J.fundirMisto(R[k], { guarda, lim: 60000 }); } };
  T.tarde = () => { if (T.instalar()) { J.corrigirCores(P.cena); if (J.hd) J.hd.aplicar(P.cena); T.fundir(); } };
  // quem esta na cabine nao ve os comodos de baixo (e vice-versa): nao desenha
  T.atualizar = () => {
    if (!T.pronto || !P.camera) return; const c = P.camera.position, d = Math.abs(c.x) < 2.98 && Math.abs(c.z) < 2.98, cima = d && c.y > Y2 && c.y < Y2 + 2.7, baixo = d && c.y > Y1 && c.y < Y1 + 2.6;
    ['coz', 'sala', 'quarto', 'banho'].forEach(k => { if (R[k]) R[k].visible = !cima; }); if (R.cab) R.cab.visible = !baixo;
  };
  T._dbg = { get L() { return L; }, get R() { return R; }, antigos };
})(J.p2);
