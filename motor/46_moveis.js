// moveis.js — os objetos da casa modelados peca por peca (tools/moveis): baixa assets/moveis, monta e troca os antigos
// (que continuam servindo sem internet, em aparelho fraco e na qualidade Baixa). Colisao, lugar de item e esconderijo sao os mesmos.
J.moveis3D = (() => {
  const st = { cab: {}, folha: null, geo: {}, pronto: false }, leve = () => J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte);
  const pronto = m => { Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); return m; };

  // ---------- arquivo ----------
  function ler(buf) {
    const S = new Uint8Array(buf), tam = S[0] | S[1] << 8 | S[2] << 16 | S[3] << 24, D = J.inflar(S.subarray(4), tam), nh = D[0] | D[1] << 8 | D[2] << 16, cab = JSON.parse(new TextDecoder().decode(D.subarray(4, 4 + nh)));
    let o = 4 + nh; for (const k in cab) for (const p of cab[k].p) { p.o = o; p.D = D; o += p[3] * (6 + 2 + 4 + p[9]) + p[4] * 6; } Object.assign(st.cab, cab);
  }
  // uma parte do arquivo vira geometria; tile = metros por repeticao da textura
  function geo(nome, i, tile) {
    const ch = nome + '|' + i + '|' + tile.toFixed(3); if (st.geo[ch]) return st.geo[ch]; const p = st.cab[nome].p[i], D = p.D, n = p[3], nf = p[4] * 3; let o = p.o;
    const dois = () => { const r = new Int32Array(n); let a = 0; for (let k = 0; k < n; k++) { const z = D[o + k] | D[o + n + k] << 8; a = (a + (z & 1 ? -((z + 1) >> 1) : z >> 1)) << 16 >> 16; r[k] = a + 32768; } o += n * 2; return r; }, um = () => { const r = new Uint8Array(n); let a = 0; for (let k = 0; k < n; k++) r[k] = a = (a + D[o + k]) & 255; o += n; return r; };
    const X = [dois(), dois(), dois()], O = [um(), um()], T = [dois(), dois()], C = p[9] === 1 ? [um()] : [um(), um(), um()], pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), cor = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(nf) : new Uint16Array(nf);
    for (let k = 0; k < n; k++) {
      for (let q = 0; q < 3; q++) { pos[k * 3 + q] = p[5][q] + X[q][k] / 65535 * p[6][q]; cor[k * 4 + q] = C[q % C.length][k]; } cor[k * 4 + 3] = 255;
      let a = (O[0][k] << 24 >> 24) / 127, b = (O[1][k] << 24 >> 24) / 127, c = 1 - Math.abs(a) - Math.abs(b); if (c < 0) { const g = a; a = (1 - Math.abs(b)) * (g >= 0 ? 1 : -1); b = (1 - Math.abs(g)) * (b >= 0 ? 1 : -1); } const l = 127 / Math.hypot(a, b, c); nor[k * 4] = Math.round(a * l); nor[k * 4 + 1] = Math.round(b * l); nor[k * 4 + 2] = Math.round(c * l);
      const e = p[2] ? 1 : 1 / tile; uv[k * 2] = (p[7][0] + T[0][k] / 65535 * p[8][0]) * e; uv[k * 2 + 1] = (p[7][1] + T[1][k] / 65535 * p[8][1]) * e;
    }
    let alto = 0; for (let k = 0; k < nf; k++) { const v = alto - (D[o + k] | D[o + nf + k] << 8); I[k] = v; if (v >= alto) alto = v + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(cor, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return st.geo[ch] = g;
  }
  async function carregar(baixar, man) {
    const fig = o => { const f = o; return f ? baixar('moveis/' + f[0], f[1]).then(q => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(new Blob([q], { type: 'image/webp' })); })) : null; }, [b, ...F] = await Promise.all([baixar('moveis/' + man.arquivo, man.bytes), ...FOLHAS.map(k => fig(qual(man[k], k)))]);
    const tex = (t, i, k) => { t = t || new THREE.Texture(); t.image = i; t.encoding = /n$/.test(k) ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = J.aniso || 4; t.needsUpdate = true; return t; }; ler(b); FOLHAS.forEach((k, i) => { if (F[i]) st[k] = tex(st[k], F[i], k); }); st.pronto = true;
  }
  const FOLHAS = ['folha', 'quadros', 'folha2', 'folha3', 'folha4', 'folha4n', 'folha5'], qual = (o, k) => o && (o[J.mobile && (!J.celForte || k === 'folha4n') ? '1k' : '2k'] || Object.values(o)[0]), bytes = man => man && !leve() ? man.bytes + FOLHAS.reduce((s, k) => s + ((qual(man[k], k) || [0, 0])[1] || 0), 0) : 0;

  // ---------- materiais: os da casa com a sombra de contato guardada nos vertices, mais alguns proprios ----------
  const proprios = {
    vidro: () => new THREE.MeshStandardMaterial({ color: 0xbfd0d0, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.10, depthWrite: false }),
    vidroG: () => new THREE.MeshStandardMaterial({ color: 0x6c7c84, roughness: 0.07, metalness: 0.82, transparent: true, opacity: 0.15, depthWrite: false }), // vidro grande (guarda-corpo): quase nao clareia com a lanterna
    atlas: () => new THREE.MeshStandardMaterial({ map: st.folha, roughness: 0.62 }), tinta: () => new THREE.MeshStandardMaterial({ roughness: 0.82 }), brilho: () => new THREE.MeshStandardMaterial({ roughness: 0.30 }),
    folha: () => new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide }), preto: () => new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 0.42 }), barro: () => new THREE.MeshStandardMaterial({ color: 0x5a2612, roughness: 0.93 }),
    dourado: () => new THREE.MeshStandardMaterial({ color: 0x7a5522, metalness: 0.75, roughness: 0.46 }), quadro: () => new THREE.MeshStandardMaterial({ map: st.quadros, roughness: 0.55 }),
    fita: () => { const x = J.textura(512, 32, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1610'; for (let i = 0; i < 60; i++) c.fillRect(i * w / 60, 0, 1.6, i % 10 === 0 ? h : i % 5 === 0 ? h * 0.6 : h * 0.35); c.font = 'bold 17px Arial'; for (let i = 0; i < 6; i++) c.fillText(String(i + 1) + '0', i * w / 6 + 6, h - 5); }); x.wrapS = x.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: x, roughness: 0.7, side: THREE.DoubleSide }); },
  };
  Object.assign(proprios, {
    laca: () => new THREE.MeshStandardMaterial({ map: st.folha, roughness: 0.27 }), olhos: () => new THREE.MeshStandardMaterial({ map: st.folha, roughness: 0.05 }), papel: () => new THREE.MeshStandardMaterial({ map: st.folha, roughness: 0.93 }),
    verniz: () => new THREE.MeshStandardMaterial({ roughness: 0.36 }), cabelo: () => new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide }), cromado: () => new THREE.MeshStandardMaterial({ color: 0x9a9894, metalness: 0.88, roughness: 0.28 }),
    brasa: () => new THREE.MeshBasicMaterial({ color: 0xff7a2a }), atlas2: () => new THREE.MeshStandardMaterial({ map: st.folha2, roughness: 0.62 }), papel2: () => new THREE.MeshStandardMaterial({ map: st.folha2, roughness: 0.93 }), laca2: () => new THREE.MeshStandardMaterial({ map: st.folha2, roughness: 0.27 }),
    atlas3: () => new THREE.MeshStandardMaterial({ map: st.folha3, roughness: 0.62 }), papel3: () => new THREE.MeshStandardMaterial({ map: st.folha3, roughness: 0.93 }), laca3: () => new THREE.MeshStandardMaterial({ map: st.folha3, roughness: 0.27 }),
    espelhado: () => new THREE.MeshStandardMaterial({ map: st.folha2, color: 0x98a4a6, metalness: 0.42, roughness: 0.2, envMap: J.ambiente3D || null, envMapIntensity: 1.2 }), // (espelho velho e empoeirado: a lanterna clareia a poeira)
  });
  // folha das gavetas: relevo em R e G, brilho em B; o canto do latao vira metal
  Object.assign(proprios, {
    gav4: () => { const m = new THREE.MeshStandardMaterial({ map: st.folha4, normalMap: st.folha4n, roughness: 1, metalness: 1 }); m.normalScale.set(0.85, 0.85);
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'vec3 tG4 = texture2D( normalMap, vUv ).xyz; float latG4 = step( 0.8675, vUv.x ) * step( 0.8755, vUv.y ), roughnessFactor = clamp( tG4.z * roughness, 0.10, 1.0 );').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * latG4 * 0.80;')
        .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3( tG4.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.05, 1.0 - dot( mapN.xy, mapN.xy ) ) ); mapN.xy *= normalScale; normal = perturbNormal2Arb( -vViewPosition, normal, mapN, faceDirection );'); }; m.customProgramCacheKey = () => 'gav4a'; return m; },
    atlas5: () => new THREE.MeshStandardMaterial({ map: st.folha5, roughness: 0.62 }), papel5: () => new THREE.MeshStandardMaterial({ map: st.folha5, roughness: 0.93, side: THREE.DoubleSide }), laca5: () => new THREE.MeshStandardMaterial({ map: st.folha5, roughness: 0.27 }),
  });
  // materiais do pacote HD com a cor vinda dos vertices: [textura, metros por repeticao, brilho, metal, dois lados]
  const PANO = { lencol: ['malha', 1.1, 1, 0, 1], linho: ['malha', 0.8, 1, 0, 1], vestido: ['malha', 0.45, 1, 0, 1], casaco: ['tecido', 0.8, 1, 0, 1], feltro: ['tecido', 0.5, 1, 0, 1], estofo: ['veludo', 0.7, 0.95], couro: ['couro', 0.6, 0.62], fundido: ['metal', 1.1, 0.66, 0.42], velha: ['madeira', 1.1, 0.85], tijolos: ['tijolo', 1, 0.95], papelaoV: ['papelao', 0.7, 1], marmore: ['marmore', 1.4, 0.24], jeans: ['jeans', 0.5, 1, 0, 1], azulejo: ['azulejo', 1.2, 0.3], cimento: ['concreto', 2.2, 0.95], terra: ['terra', 1.1, 1], casca: ['casca', 0.55, 1] };
  function mat(h, nome) {
    const g = h.mats3D || (h.mats3D = {}); if (g[nome]) return g[nome]; const [n, c] = nome.split(':'); let m;
    if (PANO[n]) { const [k, r, br, me, dois] = PANO[n], x = J.textura(32, 32, (q, w, a) => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, w, a); }); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.userData = { hd: k }; m = new THREE.MeshStandardMaterial({ map: x, roughness: br, metalness: me || 0, side: dois ? THREE.DoubleSide : THREE.FrontSide }); m.userData.tile = r; }
    else if (proprios[n]) m = pronto(proprios[n]()); else { const b = n === 'latao' ? h.latao() : n === 'ferrugem' ? h.m.lata() : h.m[n] ? h.m[n](c) : h.m.madeira(); m = b.clone(); m.userData = Object.assign({}, b.userData); }
    m.vertexColors = !/^vidro/.test(nome); return g[nome] = m;
  }
  const tem = n => !!(st.pronto && st.cab[n] && !leve() && !J.cfg.d.moveisSimples);
  // poe o objeto no grupo; troca = { material do modelo: material usado }. devolve os grupos que se mexem
  function por(g, nome, h, troca) { g.userData.movel = nome;
    const c = st.cab[nome], r = {}; c.p.forEach((p, i) => { if (troca && troca[p[1]] === false) return; // (false: sem essa parte)
      const m = mat(h, (troca && troca[p[1]]) || p[1]), me = new THREE.Mesh(geo(nome, i, p[2] ? 1 : ((m.userData.tile || 1) / h.K)), m), vid = p[1] === 'vidro'; me.castShadow = !vid; me.receiveShadow = !vid; let pai = g;
      if (p[0] === 'fixo') me.userData.estatico = true; else { pai = r[p[0]]; if (!pai) { pai = r[p[0]] = new THREE.Group(); pai.userData.dinamico = true; pai.position.fromArray(c.e[p[0]] || [0, 0, 0]); g.add(pai); } }
      pai.add(me);
    }); return r;
  }

  // ---------- as pecas da casa ----------
  function trocar(api, h) {
    if (!st.pronto || leve()) return; const { base, colide, ponto, ctx, K } = h;
    if (tem('relogio')) api.relogio = (x, y, z, rot) => {
      const g = base(x, y, z, rot), q = por(g, 'relogio', h), t0 = (3 * 60 + 7) * 60; colide(x, y, z, rot, 0.26, 0.18, 0, 2.1);
      ctx.dinamico({ atualizar(t) { q.pendulo.rotation.z = Math.sin(t * Math.PI) * 0.095; const s = t0 + t; q.minuto.rotation.z = -s / 3600 * Math.PI * 2; q.hora.rotation.z = -s / 43200 * Math.PI * 2; } }); return ponto(x, y, z, rot, 0, 1.6, 0.2);
    };
    if (tem('plantaA')) api.planta = (x, y, z, s) => {
      s = s || 1; const g = base(x, y, z, 0), v = Math.abs(Math.round(x * 7 + z * 13)) % 2 ? 'plantaA' : 'plantaB', q = new THREE.Group(); q.scale.setScalar(s); q.rotation.y = x * 5 + z * 3; g.add(q); por(q, tem(v) ? v : 'plantaA', h); colide(x, y, z, 0, 0.21 * s, 0.21 * s, 0, 0.5 * s);
    };
    if (tem('lencolA')) api.lencol = (x, y, z, rot, w, a) => { // moveis cobertos: poltrona, mesa com caixas ou sofa, no tamanho pedido
      const g = base(x, y, z, rot), v = w >= 1.5 ? ['lencolC', 1.72, 0.90] : a >= 1.0 || w >= 1.35 ? ['lencolB', 1.36, 1.10] : ['lencolA', 1.10, 0.92], q = new THREE.Group(); q.scale.set(Math.min(1.12, Math.max(0.86, w / v[1])), Math.min(1.15, Math.max(0.88, a / v[2])), 1); g.add(q); por(q, v[0], h); colide(x, y, z, rot, w / 2, 0.36, 0, a + 0.2);
    };
    if (tem('cabideiro')) api.cabideiro = (x, y, z, rot) => { por(base(x, y, z, rot || 0), 'cabideiro', h); colide(x, y, z, rot || 0, 0.25, 0.25, 0, 1.85); };
    if (tem('manequim')) api.manequim = (x, y, z, rot) => { por(base(x, y, z, rot), 'manequim', h); colide(x, y, z, rot, 0.22, 0.22, 0, 1.6); };
    if (tem('barril')) api.barril = (x, y, z, s) => { s = s || 1; const q = new THREE.Group(); q.scale.setScalar(s); q.rotation.y = x * 7 + z * 3; base(x, y, z, 0).add(q); por(q, 'barril', h); colide(x, y, z, 0, 0.3 * s, 0.3 * s, 0, 0.85 * s); };
    if (tem('bau')) api.bau = (x, y, z, rot, nome) => { por(base(x, y, z, rot), 'bau', h); colide(x, y, z, rot, 0.46, 0.27, 0, 0.57); if (nome) h.spot(nome, x, y, z, rot, 0, 0.585, 0); };
    if (tem('maquina')) api.maquina = (x, y, z, rot) => { por(base(x, y, z, rot), rot === 2 || !tem('datilo') ? 'maquina' : 'datilo', h); }; // no quarto de costura, a de costura; no escritorio, a de escrever
    if (tem('cavalinho')) api.cavalinho = (x, y, z, rot) => { // balanca rolando no arco, de vez em quando, sozinho
      const q = por(base(x, y, z, rot), 'cavalinho', h).balanco, R = q.position.y; let a = 0.02, v = 0; ctx.dinamico({ atualizar(t, dt) { dt = Math.min(dt, 0.05); if (Math.sin(t * 0.21) > 0.97 && Math.abs(a) < 0.11) v += Math.sign(v || 1) * dt * 0.55; v -= (a * 9.5 + v * 0.22) * dt; a += v * dt; q.rotation.x = a; q.position.z = R * a; } });
      colide(x, y, z, rot, 0.2, 0.45, 0, 1.0);
    };
    if (tem('caldeira')) api.caldeira = (x, y, z, rot) => {
      const q = por(base(x, y, z, rot), 'caldeira', h), b = mat(h, 'brasa'); colide(x, y, z, rot, 0.5, 0.5, 0, 2.3);
      ctx.dinamico({ atualizar(t) { q.ponteiro.rotation.z = -1.15 + Math.sin(t * 0.7) * 0.05 + Math.sin(t * 23) * 0.012; const k = 0.62 + Math.sin(t * 1.7) * 0.13 + Math.sin(t * 6.1) * 0.07 + Math.sin(t * 13.7) * 0.04; b.color.setRGB(k * 1.15, k * 0.30, k * 0.05); } });
    };
    if (tem('boneca')) api.boneca = (x, y, z, rot) => { // a cabeca de porcelana vira devagar para quem esta olhando
      const g = base(x, y, z, rot), q = por(g, 'boneca', h).cabeca, al = new THREE.Vector3(); q.traverse(o => { o.userData.dinamico = true; });
      ctx.dinamico({ atualizar(t, dt, cam) { if (!cam) return; q.getWorldPosition(al); let d = Math.atan2(cam.position.x - al.x, cam.position.z - al.z) - g.rotation.y - q.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; q.rotation.y += d * Math.min(1, dt * 0.6); const l = Math.hypot(cam.position.x - al.x, cam.position.z - al.z); q.rotation.x += (Math.max(-0.35, Math.min(0.25, -Math.atan2(cam.position.y - al.y, l) * 0.6)) - q.rotation.x) * Math.min(1, dt * 0.6); } });
    };
    // ---------- 2o lote: moveis de madeira, estofados, estantes, prateleiras, caixas e espelhos (tools/moveis/pecas_d.py e pecas_e.py) ----------
    const velho = c => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.substr(i, 2), 16) * 0.70).toString(16).padStart(2, '0')).join(''); // estofado escurecido pelo tempo
    const G = pai => { const q = new THREE.Group(); pai.add(q); return q; }, acaso = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 4.1414 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
    if (tem('cadeira')) {
      api.cadeira = (x, y, z, rot) => { por(base(x, y, z, rot), 'cadeira', h); colide(x, y, z, rot, 0.23, 0.23, 0, 1.0); };
      api.cadeiraCaida = (x, y, z, rot) => { // deitada de costas ou de lado, apoiada no assento e nos pes
        const lado = rot % 2, g = base(x, y, z, 0), q = G(g), r = G(q); q.rotation.x = -Math.PI / 2 + (lado ? 0.049 : 0.028); q.position.y = lado ? 0.208 : 0.284; r.rotation.y = lado ? Math.PI / 2 : 0; por(r, 'cadeira', h); ctx.colisor(x - 0.3 * K, z - 0.95 * K, x + 0.3 * K, z + 0.25 * K, y, y + 0.5 * K);
      };
    }
    if (tem('poltrona')) api.poltrona = (x, y, z, rot, cor) => { const g = base(x, y, z, rot); por(g, 'poltrona', h, { tecido: 'tecido:' + velho(cor || '#2f4a3a') }); if (tem('croche') && acaso(x, y, z) > 0.45) por(g, 'croche', h); colide(x, y, z, rot, 0.45, 0.43, 0, 1.0); };
    if (tem('sofa')) api.sofa = (x, y, z, rot, cor, nome) => { por(base(x, y, z, rot), 'sofa', h, { tecido: 'tecido:' + velho(cor || '#5a2a2a') }); colide(x, y, z, rot, 1.1, 0.45, 0, 0.95); if (nome) h.spot(nome, x, y, z, rot, 0.5, 0.6, 0.1); };
    if (tem('guardaRoupa')) api.guardaRoupa = (x, y, z, rot) => { // portas de veneziana: quem se esconde enxerga pelas frestas (motor/47_esconde.js abre e fecha)
      const g = base(x, y, z, rot), q = por(g, 'guardaRoupa', h), a = acaso(x, y, z), portas = [[q.portaE, -1], [q.portaD, 1]].filter(p => p[0]), abre = v => portas.forEach(([p, s]) => { p.rotation.y = s * v; }); colide(x, y, z, rot, 0.7, 0.31, 0, 2.1); abre(0);
      const cima = (n, px, pz, r) => { const t = G(g); t.position.set(px, 2.078, pz); t.rotation.y = r; por(t, n, h); }; if (a < 0.62 && tem('mala')) cima('mala', a < 0.3 ? -0.3 : 0.26, -0.04, a * 0.5 - 0.1); if (a > 0.45 && a < 0.8 && tem('chapeleira')) cima('chapeleira', a < 0.62 ? -0.36 : 0.3, -0.03, a * 9);
      const ent = ponto(x, y, z, rot, 0, 0, 0.95); ctx.esconderijo({ tipo: 'armario', vista: 'armario3d', abre, folhas: [q.portaE, q.portaD], entrada: ent, saida: ent, cam: ponto(x, y, z, rot, -0.31, 1.58 / K, -0.02), meio: ponto(x, y, z, rot, -0.05, 1.60 / K, 0.62), yaw: h.yawPara(rot, 0, 1), rotulo: 'dentro do arm\u00e1rio' });
    };
    if (tem('estante12') && tem('cristaleira12')) api.estante = (x, y, z, rot, w, nome) => {
      w = w || 1.2; const g = base(x, y, z, rot), g2 = w < 1.3, v = nome === 'estanteBrinquedos' && g2 && tem(nome) ? nome : nome && nome.startsWith('cristaleira') ? (g2 ? 'cristaleira12' : 'cristaleira14') : g2 ? 'estante12' : nome || acaso(x, y, z) > 0.5 ? 'estante14A' : 'estante14B'; por(g, v, h); colide(x, y, z, rot, w / 2, 0.18, 0, 2.0);
      if (nome) h.spot(nome, x, y, z, rot, 0, 1.0, 0.1); else if (tem('miolo')) { const q = G(g); q.position.y = 1.005; por(q, 'miolo', h); }
    };
    if (tem('prateleiraRoupa') && tem('prateleiraPorao')) api.prateleira = (x, y, z, rot, nome) => { // o que tem em cima depende do lugar: porao, despensa ou andar de cima
      const a = acaso(x, y, z), v = y < -1 ? (nome === 'prateleiraPorao2' || (nome !== 'prateleiraPorao' && nome !== 'ferramentas' && a > 0.4) ? 'prateleiraRadio' : 'prateleiraPorao') : y < 1 ? (nome === 'despensa' ? 'prateleiraDespensa' : 'prateleiraDespensa2') : nome === 'tecidos' || (!nome && a > 0.5) ? 'prateleiraTecido' : 'prateleiraRoupa';
      por(base(x, y, z, rot), v, h); colide(x, y, z, rot, 0.6, 0.23, 0, 1.8); if (nome) h.spot(nome, x, y, z, rot, 0.15, 1.22, 0.05);
    };
    if (tem('caixaA')) api.caixa = (x, y, z, rot, s) => { // as que seguram outra por cima ficam fechadas
      s = s || 1; const a = acaso(x, y, z), cheia = (z < 1 && x > 25.5 && x < 27) || (Math.abs(x - 24.6) < 0.1 && z < 5) || a < 0.42, q = G(base(x, y, z, rot)); q.scale.setScalar(s); por(q, cheia ? (a * 50 % 1 < 0.5 ? 'caixaA' : 'caixaB') : a < 0.74 ? 'caixaC' : 'caixaD', h); colide(x, y, z, rot, 0.28 * s, 0.26 * s, 0, 0.42 * s);
    };
    if (tem('espelhoA')) {
      const quadroE = (pai, w, a) => { const v = w > a ? ['espelhoA', 0.9, 0.62] : a / w > 1.2 || w > 0.7 ? ['espelhoB', 0.7, 0.9] : ['espelhoC', 0.6, 0.7]; pai.scale.set(w / v[1], a / v[2], 1); return por(pai, v[0], h); }, comoda = api.comoda; h.quadroE = quadroE;
      api.espelho = (x, y, z, rot, w, a) => { quadroE(G(base(x, y, z, rot)), w, a); };
      api.comoda = (x, y, z, rot, nome, sem) => { comoda(x, y, z, rot, nome, true); if (!sem) { const q = G(base(x, y, z, rot)); q.position.set(0, 1.36, -0.215); quadroE(q, 0.76, 0.86); } };
    }
    if (tem('banco')) api.banco = (x, y, z, rot, w) => { w = w || 1.4; const q = G(base(x, y, z, rot)); q.scale.x = w / 1.4; por(q, 'banco', h); colide(x, y, z, rot, w / 2, 0.21, 0, 0.98); };
    if (tem('pernaMesa')) api.mesa = (x, y, z, rot, w, d, a, nome, mt) => { // tampo com quina boleada, saia com friso e pernas torneadas
      const g = base(x, y, z, rot), mm = mt || h.m.madeira(), e = a > 0.6 ? 1 : 0.86; h.box(g, w, 0.030, d, mm, 0, a - 0.015, 0, 0.011); h.box(g, w - 0.036, 0.014, d - 0.036, mm, 0, a - 0.037, 0, 0.005);
      const px = w / 2 - 0.062, pz = d / 2 - 0.062, ys = a - 0.044, hs = a > 0.6 ? 0.088 : 0.062; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => { const q = G(g); q.position.set(i * px, 0, j * pz); q.scale.set(e, ys / 0.701, e); por(q, 'pernaMesa', h); });
      [-1, 1].forEach(s => { h.box(g, 2 * px - 0.06, hs, 0.018, mm, 0, ys - hs / 2, s * (pz + 0.018), 0.003); h.box(g, 0.018, hs, 2 * pz - 0.06, mm, s * (px + 0.018), ys - hs / 2, 0, 0.003); h.box(g, 2 * px - 0.06, 0.010, 0.025, mm, 0, ys - hs + 0.004, s * (pz + 0.019), 0.003); h.box(g, 0.025, 0.010, 2 * pz - 0.06, mm, s * (px + 0.019), ys - hs + 0.004, 0, 0.003); });
      colide(x, y, z, rot, w / 2, d / 2, 0, a); if (nome) h.spot(nome, x, y, z, rot, 0, a + 0.02, 0);
    };
    // quadros: 20 pinturas (5 x 4 na folha) feitas em tools/moveis/oleo.py — a familia, os antepassados, a casa, a torre e o desenho da Clara
    const CEL = (g, i, w, h, z) => { const p = new THREE.PlaneGeometry(w, h), u = p.attributes.uv, c = i % 5, l = (i / 5) | 0; for (let q = 0; q < 4; q++) u.setXY(q, (c + 0.008 + u.getX(q) * 0.984) / 5, 1 - (l + 0.006 + (1 - u.getY(q)) * 0.988) / 4); p.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(16).fill(255), 4, true)); const me = new THREE.Mesh(p, mat(h2, 'quadro')); me.position.z = z; me.receiveShadow = true; me.userData.estatico = true; g.add(me); return me; }, h2 = h;
    if (tem('quadroA') && st.quadros) {
      api.quadro = (x, y, z, rot, k) => {
        const g = base(x, y, z, rot), i = ((k | 0) % 20 + 20) % 20; por(g, 'quadro' + 'ACAABBBCBCABCBAACBBC'[i], h); CEL(g, i, 0.464, 0.604, 0.0085);
        g.rotation.z = [0, 0.012, 0, -0.022, 0, 0, 0.034, 0][(k | 0) % 8]; if (ctx.quadros) ctx.quadros.push(g);
      };
      const T = h.T; if (!T._ret0) { T._ret0 = T.retrato; T.retrato = k => { const im = st.quadros && st.quadros.image; if (!im || leve()) return T._ret0(k); const i = [15, 18, 11, 10, 0][Math.abs(k | 0) % 5]; return J.textura(128, 160, (c, w, a) => { const W = im.width / 5, H = im.height / 4; c.drawImage(im, (i % 5) * W + 3, ((i / 5) | 0) * H + 3, W - 6, H - 6, 0, 0, w, a); c.globalCompositeOperation = 'color'; c.fillStyle = 'rgba(150,116,70,.62)'; c.fillRect(0, 0, w, a); c.globalCompositeOperation = 'source-over'; }); }; }
    }
    if (J.gavetas3D) J.gavetas3D.trocar(api, h); // motor/55_gavetas.js
  }
  // solta as geometrias ja juntadas nas malhas do mapa (o arquivo continua guardado; a proxima partida monta de novo)
  const soltar = nomes => { for (const k in st.geo) if (nomes.has(k.slice(0, k.indexOf('|')))) { st.geo[k].dispose(); delete st.geo[k]; } };
  return { carregar, bytes, ler, tem, por, trocar, geo, mat, soltar, estado: st, get pronto() { return st.pronto && !leve(); } };
})();
