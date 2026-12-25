// gavetas.js — comodas, criados-mudos, aparadores, escrivaninhas e balcoes com as gavetas modeladas (tools/moveis/pecas_g1.py e pecas_g2.py).
// Cada gaveta fechada custa um desenho so (frente + latao na mesma folha); a caixa de pinho e o que tem dentro so aparecem com ela aberta.
// Colisao, lugares de item, tamanho e curso sao iguais aos da fabrica antiga (que continua valendo em aparelho fraco).
J.gavetas3D = (() => {
  const T = () => J.moveis3D, paradas = {};
  const acaso = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 4.1414 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
  // frente e alcas em repouso numa geometria so
  function geoParada(nome) {
    const st = T().estado, c = st.cab[nome], ps = c.p.map((p, i) => [p, i]).filter(([p]) => p[0] !== 'caixa'), ch = ps.map(([, i]) => st.geo[nome + '|' + i + '|1.000']); if (paradas[nome] && ch.every(q => q)) return paradas[nome];
    const G = ps.map(([p, i]) => [T().geo(nome, i, 1), p[0] === 'fixo' ? [0, 0, 0] : c.e[p[0]] || [0, 0, 0]]); let n = 0, m = 0; G.forEach(([g]) => { n += g.attributes.position.count; m += g.index.count; });
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), cor = new Uint8Array(n * 4), I = new Uint16Array(m); let a = 0, b = 0;
    for (const [g, d] of G) { const A = g.attributes, k = A.position.count; for (let i = 0; i < k; i++) for (let q = 0; q < 3; q++) pos[(a + i) * 3 + q] = A.position.array[i * 3 + q] + d[q]; nor.set(A.normal.array, a * 4); uv.set(A.uv.array, a * 2); cor.set(A.color.array, a * 4); for (let i = 0; i < g.index.count; i++) I[b + i] = g.index.array[i] + a; a += k; b += g.index.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(cor, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return paradas[nome] = g;
  }
  // o que tem dentro: [no canto esquerdo, no canto direito] conforme o movel (o meio fica livre para o item e as moedas)
  const DENTRO = {
    sala: ['zBaralho', 'zFotos', 'zCartas', 'zAlbum'], jantar: ['zTalher', 'zLinho', 'zVelas', 'zTalher'], quarto: ['zRoupa', 'zJoias', 'zCartas', 'zRoupa', 'zLinho'], crianca: ['zBrinq', 'zLapis', 'zRoupa', 'zBrinq'],
    banho: ['zBanho', 'zLinho', 'zBanho'], escritorio: ['zEscrit', 'zCartas', 'zFotos', 'zEscrit'], cozinha: ['zTalher', 'zUtens', 'zLinho', 'zUtens'], costura: ['zCostura', 'zCostura'], oficina: ['zFerram', 'zPregos'],
    fino: ['sEscrita', 'sVela', 'sChaves', 'sCostura'], finoQuarto: ['sMaquia', 'sEscrita', 'sVela'], finoCrianca: ['sLapis', 'sBrinq']
  };
  function trocar(api, h) {
    const M3 = T(), tem = M3.tem, por = M3.por, { base, colide, ponto, spot, girar, ctx, K, enfeitar } = h, G = pai => { const q = new THREE.Group(); pai.add(q); return q; };
    if (!tem('comA') || !tem('gavA0')) return;
    function dentro(gv, w, d, a, onde, y0) { // y0 = fundo da gaveta
      const g = G(gv), L = DENTRO[onde] || DENTRO.sala, lado = (w - 0.054) / 2, poe = (n, x, z, r, e) => { if (!tem(n)) return; const q = G(g); q.position.set(x, y0, z); q.rotation.y = r || 0; if (e) q.scale.x = e; por(q, n, h); q.traverse(o => { o.userData.estatico = false; }); };
      if (w > 0.6) { const i = Math.floor(a * L.length); let j = (i + 1 + Math.floor(a * 37 % 1 * (L.length - 1))) % L.length; if (L[j] === L[i]) j = (j + 1) % L.length; poe(L[i], -lado + 0.158, 0, (a - 0.5) * 0.10); poe(L[j], lado - 0.158, -0.01, (0.5 - a) * 0.12); }
      else poe(L[Math.floor(a * L.length)], 0, -d / 2 + 0.058, (a - 0.5) * 0.08);
      return g;
    }
    // GAVETA: frente com puxador que balanca; caixa e conteudo so abertos
    function gaveta(g, x, y, z, rot, lx, ly, lz, w, a, d, nome, onde) {
      const gv = new THREE.Group(); gv.userData.dinamico = true; gv.position.set(lx, ly, lz); g.add(gv); const mt = M3.mat(h, 'gav4'), c = M3.estado.cab[nome], ps = c.p.map((p, i) => [p, i]);
      const frente = new THREE.Mesh(geoParada(nome), mt); frente.receiveShadow = true; gv.add(frente); if (!ctx.gaveta) return gv;
      const [dx, dz] = girar(0, 1, rot), P = ponto(x, y, z, rot, lx, ly, lz), s = acaso(P.x, P.y, P.z); let aberta = null, alcas = null, ang = 0, vel = 0, antes = 0;
      const monta = () => { // (so na primeira vez que alguem abre: nao pesa na partida)
        aberta = G(gv); ps.filter(([p]) => p[0] === 'caixa').forEach(([p, i]) => { const me = new THREE.Mesh(M3.geo(nome, i, 1), M3.mat(h, p[1])); me.castShadow = me.receiveShadow = true; aberta.add(me); }); aberta.add(dentro(gv, w, d, s, onde, -a / 2 + 0.0282));
        alcas = ps.filter(([p]) => /^alca/.test(p[0])).map(([p, i]) => { const me = new THREE.Mesh(M3.geo(nome, i, 1), mt); me.position.fromArray(c.e[p[0]]); me.castShadow = me.receiveShadow = true; me.visible = false; gv.add(me); return me; }); J.hd.aplicar(gv); if (J.corrigirCores) J.corrigirCores(gv); };
      const fixa = ps.filter(([p]) => p[0] === 'fixo')[0][1], o = { obj: gv, deco: null, vivo: false, dir: { x: dx, z: dz }, curso: d * 0.72 * K, esc: K, pos: ponto(x, y, z, rot, lx, ly, lz + d / 2 + 0.02), base: ponto(x, y, z, rot, lx, ly - a / 2 + 0.03, lz + 0.03), largura: w * K, alt: a * K };
      // onde a mao em primeira pessoa segura (motor/24_alcance.js): alca que pende, barra, botao de louca ou concha (as medidas de tools/moveis/pecas_g1.py)
      const nomeA = ps.map(q => q[0][0]).filter(q => /^alca/.test(q)), eixoX = new THREE.Vector3(1, 0, 0), vg = new THREE.Vector3(), zf = d / 2, fixos = /^gavB_|bancada$/.test(nome) ? [[0, -0.012, zf + 0.016, 'concha']] : /^gavB/.test(nome) ? [[0, 0, zf + 0.020, 'barra']] : (w > 0.6 ? [-1, 1] : [0]).map(q => [q * w * 0.265, 0, zf + 0.021, 'botao']);
      o.nAlcas = nomeA.length || fixos.length; o.tipoAlca = nomeA.length ? 'alca' : fixos[0][3];
      o.alca = (i, v) => { gv.updateWorldMatrix(true, false); if (!nomeA.length) return v.set(fixos[i][0], fixos[i][1], fixos[i][2]).applyMatrix4(gv.matrixWorld); const q = c.e[nomeA[i]]; return v.set(0, -0.0375, -0.0043).applyAxisAngle(eixoX, -ang).add(vg.set(q[0], q[1], q[2])).applyMatrix4(gv.matrixWorld); };
      o.poe = (k, dt) => { // k = quanto abriu; a alca levanta com a mao e cai batendo na chapa
        gv.position.z = o.z0 + o.curso * k * k * (3 - 2 * k) / K; if (k > 0 && !aberta) monta(); if (!aberta) return; aberta.visible = k > 0.004; frente.castShadow = k > 0.004; if (!alcas.length) return; dt = Math.min(dt || 0, 0.05); const sobe = k > antes && k < 0.9, parou = k !== antes && (k >= 1 || k <= 0); 
        if (sobe) { ang += (1.12 - ang) * Math.min(1, dt * 18); vel = 0; } else if (dt) { if (parou && k <= 0) vel = 4.2; for (let q = 0; q < 2; q++) { vel -= (Math.sin(ang) * 120 + vel * 3.2) * dt / 2; ang += vel * dt / 2; if (ang < 0) { ang = -ang * 0.3; vel = Math.abs(vel) * 0.38; if (vel < 0.5) { vel = 0; ang = 0; } } } } antes = k;
        o.vivo = ang > 0.004 || Math.abs(vel) > 0.04; const gm = o.vivo ? M3.geo(nome, fixa, 1) : geoParada(nome); if (frente.geometry !== gm) frente.geometry = gm; for (const q of alcas) { q.visible = o.vivo; q.rotation.x = -ang; }
      };
      ctx.gaveta(o); return gv;
    }
    // ---------- comoda ----------
    const velhaC = api.comoda, ESTILO = { buffet: 'A', comoda: 'A', comodaSala: 'B', arquivo: 'B', comodaHospede: 'B', comodaCrianca: 'C', penteadeiraHospede: 'C', comodaBanheiro: 'C' }, ONDE = { buffet: 'jantar', comoda: 'quarto', comodaSala: 'sala', arquivo: 'escritorio', comodaHospede: 'quarto', comodaCrianca: 'crianca', penteadeiraHospede: 'quarto', comodaBanheiro: 'banho' };
    api.comoda = (x, y, z, rot, nome, sem) => {
      const e = ESTILO[nome] || 'A', g = base(x, y, z, rot), H = 0.85, D = 0.5, hg = (H - 0.12) / 3; por(g, 'com' + e, h);
      for (let k = 0; k < 3; k++) gaveta(g, x, y, z, rot, 0, 0.08 + hg * (k + 0.5), 0.02, 1.125, hg - 0.02, D - 0.04, 'gav' + e + (2 - k), ONDE[nome] || 'jantar');
      if (!sem && h.quadroE) { const q = G(g); q.position.set(0, 1.36, -0.215); h.quadroE(q, 0.76, 0.86); }
      if (!ctx.semEnfeites) enfeitar(g, H, nome === 'comodaSala' ? [[-0.44, -0.07]] : [[-0.42, -0.07], [-0.17, -0.1]], ['vaso', 'retrato', 'jarra', 'livros']);
      colide(x, y, z, rot, 0.6, 0.25, 0, 0.9); if (nome) spot(nome, x, y, z, rot, 0.3, 0.87, 0);
    };
    // ---------- criado-mudo ----------
    if (tem('criadoG') && tem('gavCriA')) api.criado = (x, y, z, rot, nome) => {
      const g = base(x, y, z, rot), p = nome === 'criadoCrianca' && tem('criadoP'); por(g, p ? 'criadoP' : 'criadoG', h); gaveta(g, x, y, z, rot, 0, 0.455, 0.02, 0.39, 0.17, 0.36, p ? 'gavCriC' : 'gavCriA', p ? 'finoCrianca' : 'finoQuarto');
      const v = p || acaso(x, y, z) > 0.6 ? 'abajurB' : 'abajur'; if (tem(v)) { const q = G(g); q.position.set(-0.1, 0.58, 0); q.rotation.y = x * 3 + z; por(q, v, h); }
      colide(x, y, z, rot, 0.23, 0.2, 0, 0.6); if (nome) spot(nome, x, y, z, rot, 0.1, 0.59, 0);
    };
    // ---------- escrivaninhas, aparadores e bancada ----------
    const velhaE = api.escrivaninha, QUAL = { aparador: 'aparador', corredor: 'corredor', corredor2: 'corredor', corredorCima: 'corredor', escrivaninha: 'escrivaninha', escrivaninhaHospede: 'hospede', costura: 'costura', bancada: 'bancada', penteadeira: 'penteadeira' }, MED = { aparador: [1.0, 0.45, 0.85], corredor: [0.9, 0.4, 0.8], escrivaninha: [1.6, 0.75, 0.78], hospede: [1.0, 0.55, 0.75], costura: [1.2, 0.6, 0.76], bancada: [1.8, 0.7, 0.9], penteadeira: [1.1, 0.5, 0.78] };
    api.escrivaninha = (x, y, z, rot, w, d, a, nome, n) => {
      const t = QUAL[nome], m = MED[t]; if (!m || (n || 2) !== 2 || Math.abs(m[0] - w) + Math.abs(m[1] - d) + Math.abs(m[2] - a) > 0.01 || !tem('mesaG_' + t) || !tem('gavM_' + t)) return velhaE(x, y, z, rot, w, d, a, nome, n);
      const g = base(x, y, z, rot), hg = 0.13, lg = (w - 0.1) / 2, onde = { escrivaninha: 'escritorio', costura: 'costura', bancada: 'oficina', penteadeira: 'finoQuarto', hospede: 'finoQuarto' }[t] || 'fino'; por(g, 'mesaG_' + t, h);
      for (let k = 0; k < 2; k++) gaveta(g, x, y, z, rot, -w / 2 + 0.05 + lg * (k + 0.5), a - 0.045 - hg / 2, 0.02, lg - 0.03, hg - 0.01, d - 0.1, 'gavM_' + t, lg - 0.03 < 0.6 && t === 'costura' ? 'fino' : onde);
      const ENF = { escrivaninhaHospede: ['vaso', 'livros'], corredor2: ['jarra', 'vaso'], penteadeira: ['perfumes'], penteadeiraHospede: ['perfumes'] }; if (!ctx.semEnfeites && ENF[nome]) enfeitar(g, a, [[-w * 0.3, -d * 0.12]], ENF[nome]);
      colide(x, y, z, rot, w / 2, d / 2, 0, a); if (nome) spot(nome, x, y, z, rot, w * 0.25, a + 0.02, 0);
    };
    // ---------- balcoes ----------
    const velhoB = api.balcao;
    api.balcao = (x, y, z, rot, w, nome, n) => {
      const c = Math.round(w * 10), v = 'balG_' + c + (n ? '' : c === 22 ? 'p' : ''); if (!tem(v) || (n && !tem('gavB_' + c))) return velhoB(x, y, z, rot, w, nome, n);
      const g = base(x, y, z, rot); por(g, v, h);
      if (n) { const lg = (w - 0.02) / n; for (let k = 0; k < n; k++) gaveta(g, x, y, z, rot, -w / 2 + 0.01 + lg * (k + 0.5), 0.78, 0.02, lg - 0.04, 0.17, 0.54, 'gavB_' + c, 'cozinha'); }
      if (!ctx.semEnfeites && (nome === 'balcao' || nome === 'balcao3')) enfeitar(g, 0.92, [[-w / 2 + 0.12, -0.17]], ['potes']);
      colide(x, y, z, rot, w / 2, 0.3, 0, 0.92); if (nome) spot(nome, x, y, z, rot, 0, 0.94, 0);
    };
  }
  return { trocar, geoParada, limpa() { for (const k in paradas) { paradas[k].dispose(); delete paradas[k]; } } };
})();
