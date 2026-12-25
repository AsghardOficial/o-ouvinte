// recorte.js — Modo desempenho, parte 2: menos coisa para a placa de video sem mudar o lugar de nada.
//   J.leve.recorte(malhas, op)  arvores, moitas e capim espalhados: so desenha o que esta na frente da camera e perto
//   J.leve.podar(geometria, cel) junta os vertices que cabem num quadradinho de "cel" metros (o boneco, o carro... de longe ninguem nota)
//   J.leve.ligar(renderer)      passa a cuidar deste desenhista (as temporadas 1 e 2 usam um, a torre usa outro)
(() => {
  const L = J.leve; if (!L) return;
  const CONJ = new Set(), p = new THREE.Vector3(), f = new THREE.Vector3(), v = new THREE.Vector3();
  // ------------------------------------------------------------------ recorte de instancias
  // op: alcance (m), de (m: comeca so daqui para la), exato (cada uma sozinha, medida do centro), celula (m), margem (graus)
  function recorte(ims, op) {
    ims = ims.filter(Boolean); if (!ims.length) return null; op = op || {};
    const n = ims[0].count, R = { ims, op, n, alcance: op.alcance || 1e9, de: op.de || 0, sujo: true, p: new THREE.Vector3(1e9, 0, 0), f: new THREE.Vector3(), an: -1, fora: 0, esc: new Uint8Array(n), nEsc: 0 };
    R.esconde = (i, on) => { const k = R.lugar ? R.lugar[i] : i; if (!!R.esc[k] === !!on) return; R.esc[k] = on ? 1 : 0; R.nEsc += on ? 1 : -1; R.sujo = true; if (R.cels) R.deQual[k].esc += on ? 1 : -1; };
    ims.forEach(i => { i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (i.instanceColor) i.instanceColor.setUsage(THREE.DynamicDrawUsage); });
    CONJ.add(R); return R;
  }
  function prepara(R) { // separa em quadras do mapa (uma quadra = um pedaco seguido da lista: copia rapida)
    const { ims, n, op } = R, M = ims[0].instanceMatrix.array, W = ims[0].matrixWorld, cel = op.exato ? 0 : op.celula || 8; let rg = 0;
    ims.forEach(i => { const g = i.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); rg = Math.max(rg, g.boundingSphere.center.length() + g.boundingSphere.radius); });
    const X = new Float32Array(n * 4), ordem = new Uint32Array(n), chave = new Float64Array(n), ew = Math.hypot(W.elements[0], W.elements[1], W.elements[2]);
    for (let i = 0; i < n; i++) {
      const o = i * 16; v.set(M[o + 12], M[o + 13], M[o + 14]).applyMatrix4(W); X[i * 4] = v.x; X[i * 4 + 1] = v.y; X[i * 4 + 2] = v.z;
      X[i * 4 + 3] = rg * ew * Math.sqrt(Math.max(M[o] * M[o] + M[o + 1] * M[o + 1] + M[o + 2] * M[o + 2], M[o + 4] * M[o + 4] + M[o + 5] * M[o + 5] + M[o + 6] * M[o + 6], M[o + 8] * M[o + 8] + M[o + 9] * M[o + 9] + M[o + 10] * M[o + 10]));
      ordem[i] = i; chave[i] = cel ? Math.floor(v.x / cel) * 100003 + Math.floor(v.z / cel) : i;
    }
    if (cel) ordem.sort((a, b) => chave[a] - chave[b] || a - b);
    R.M = ims.map(im => { const s = im.instanceMatrix.array, d = new Float32Array(n * 16); for (let k = 0; k < n; k++) d.set(s.subarray(ordem[k] * 16, ordem[k] * 16 + 16), k * 16); return d; });
    R.C = ims.map(im => { if (!im.instanceColor) return null; const s = im.instanceColor.array, d = new Float32Array(n * 3); for (let k = 0; k < n; k++) d.set(s.subarray(ordem[k] * 3, ordem[k] * 3 + 3), k * 3); return d; });
    const esc = R.esc; R.esc = new Uint8Array(n); R.lugar = new Uint32Array(n); R.deQual = new Array(n); R.cels = [];
    for (let k = 0; k < n;) {
      let j = k; while (j < n && chave[ordem[j]] === chave[ordem[k]]) j++; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, r = 0, e = 0;
      for (let q = k; q < j; q++) { const i = ordem[q] * 4; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, X[i + 1]); y1 = Math.max(y1, X[i + 1]); z0 = Math.min(z0, X[i + 2]); z1 = Math.max(z1, X[i + 2]); r = Math.max(r, X[i + 3]); R.lugar[ordem[q]] = q; if (esc[ordem[q]]) { R.esc[q] = 1; e++; } }
      R.cels.push({ d: 0, a: k, b: j, x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: r + Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2, esc: e }); for (let q = k; q < j; q++) R.deQual[q] = R.cels[R.cels.length - 1]; k = j;
    }
  }
  function recorta(R, an) {
    if (!R.cels) prepara(R);
    if (!R.sujo && R.an === an && R.p.distanceToSquared(p) < 0.09 && R.f.dot(f) > 0.9988) return; // (andou menos de 30 cm e virou menos de 3 graus: a folga do cone cobre)
    R.sujo = false; R.an = an; R.p.copy(p); R.f.copy(f); let k = 0; const { ims, M, C, op } = R;
    const leva = (a, b) => { for (let q = 0; q < ims.length; q++) { ims[q].instanceMatrix.array.set(M[q].subarray(a * 16, b * 16), k * 16); if (C[q]) ims[q].instanceColor.array.set(C[q].subarray(a * 3, b * 3), k * 3); } k += b - a; };
    if (!op.exato && R.cels.length > 2) { for (const c of R.cels) c.d = (c.x - p.x) * (c.x - p.x) + (c.z - p.z) * (c.z - p.z); R.cels.sort((a, b) => a.d - b.d); } // (o que esta na frente primeiro: o que fica escondido atras nem e pintado)
    for (const c of R.cels) {
      const dx = c.x - p.x, dy = c.y - p.y, dz = c.z - p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), dh = Math.sqrt(dx * dx + dz * dz);
      if (op.exato ? dh > R.alcance || dh <= R.de : dh - c.r > R.alcance) continue;
      if (d > c.r && (dx * f.x + dy * f.y + dz * f.z) / d < Math.cos(Math.min(Math.PI, an + Math.asin(c.r / d)))) continue;
      if (!c.esc) leva(c.a, c.b); else for (let q = c.a; q < c.b; q++) if (!R.esc[q]) leva(q, q + 1);
    }
    for (const im of ims) { im.count = k; im.visible = k > 0; if (!k) continue; im.instanceMatrix.updateRange.offset = 0; im.instanceMatrix.updateRange.count = k * 16; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) { im.instanceColor.updateRange.offset = 0; im.instanceColor.updateRange.count = k * 3; im.instanceColor.needsUpdate = true; } }
  }

  // ------------------------------------------------------------------ poda: menos triangulos, o mesmo formato
  const PODA = new WeakMap();
  function podar(G, cel, fino) { // fino(x, y, z): multiplica o tamanho do quadradinho (menor que 1 = mais detalhe: rosto, maos)
    const ja = PODA.get(G); if (ja) return ja; const P = G.attributes.position, n = P.count, ix = G.index ? G.index.array : null, ni = ix ? ix.length : n, N = G.attributes.normal, U = G.attributes.uv; if (!N || P.isInterleavedBufferAttribute) return G;
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, ext = 0; for (let i = 0; i < n; i++) { x0 = Math.min(x0, P.getX(i)); y0 = Math.min(y0, P.getY(i)); z0 = Math.min(z0, P.getZ(i)); } for (let i = 0; i < n; i++) ext = Math.max(ext, P.getX(i) - x0, P.getY(i) - y0, P.getZ(i) - z0);
    const E = 32000 / (ext + 0.001), B = 32768, gr = new Map(), cl = new Int32Array(n); let nc = 0; const sx = [], sy = [], sz = [], sn = [];
    // 1) mesma posicao = mesmo ponto (a emenda da textura nao pode abrir): a direcao dele e a media
    const pt = new Map(), dono = new Int32Array(n), nx = [], ny = [], nz = []; let np = 0;
    for (let i = 0; i < n; i++) { const k = (Math.round((P.getX(i) - x0) * E) * B + Math.round((P.getY(i) - y0) * E)) * B + Math.round((P.getZ(i) - z0) * E); let j = pt.get(k); if (j === undefined) { j = np++; pt.set(k, j); nx.push(0); ny.push(0); nz.push(0); } dono[i] = j; nx[j] += N.getX(i); ny[j] += N.getY(i); nz[j] += N.getZ(i); }
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), c = cel * (fino ? fino(x, y, z) : 1), j = dono[i], ax = Math.abs(nx[j]), ay = Math.abs(ny[j]), az = Math.abs(nz[j]), lado = ax > ay && ax > az ? (nx[j] > 0 ? 0 : 1) : ay > az ? (ny[j] > 0 ? 2 : 3) : nz[j] > 0 ? 4 : 5;
      const k = (((Math.floor((x - x0) / c) * 8192 + Math.floor((y - y0) / c)) * 8192 + Math.floor((z - z0) / c)) * 8 + lado) * 32 + (fino ? Math.round(Math.log2(c / cel) * 3 + 16) : 0);
      let q = gr.get(k); if (q === undefined) { q = nc++; gr.set(k, q); sx.push(0); sy.push(0); sz.push(0); sn.push(0); } cl[i] = q; sx[q] += x; sy[q] += y; sz[q] += z; sn[q]++;
    }
    // 2) o vertice de verdade mais perto do meio de cada quadradinho fica no lugar de todos
    const rep = new Int32Array(nc).fill(-1), dm = new Float64Array(nc).fill(1e18);
    for (let i = 0; i < n; i++) { const q = cl[i], a = P.getX(i) - sx[q] / sn[q], b = P.getY(i) - sy[q] / sn[q], c = P.getZ(i) - sz[q] / sn[q], d = a * a + b * b + c * c; if (d < dm[q]) { dm[q] = d; rep[q] = i; } }
    // 3) dentro dele, um vertice por pedaco de textura
    const lista = Array.from({ length: nc }, () => []), novo = new Int32Array(n), deP = [], deA = [];
    for (let i = 0; i < n; i++) { const q = cl[i], l = lista[q], u = U ? U.getX(i) : 0, w = U ? U.getY(i) : 0; let r = -1; for (const t of l) if (Math.abs(U ? U.getX(deA[t]) - u : 0) + Math.abs(U ? U.getY(deA[t]) - w : 0) < 0.07) { r = t; break; } if (r < 0) { r = deP.length; deP.push(rep[q]); deA.push(U && Math.abs(U.getX(rep[q]) - u) + Math.abs(U.getY(rep[q]) - w) < 0.07 ? rep[q] : i); l.push(r); } novo[i] = r; }
    const idx = [], vis = new Set(), nv = deP.length, faz = (a, b) => { for (let i = a; i < b; i += 3) { const x = ix ? ix[i] : i, y = ix ? ix[i + 1] : i + 1, z = ix ? ix[i + 2] : i + 2; if (cl[x] === cl[y] || cl[y] === cl[z] || cl[x] === cl[z]) continue; let s = novo[x], t = novo[y], u = novo[z]; const m = Math.min(s, t, u); while (s !== m) { const w = s; s = t; t = u; u = w; } const k = (s * nv + t) * nv + u; if (vis.has(k)) continue; vis.add(k); idx.push(s, t, u); } };
    const R = new THREE.BufferGeometry(); if (G.groups.length) G.groups.forEach(g => { const a = idx.length; faz(g.start, Math.min(ni, g.start + g.count)); vis.clear(); R.addGroup(a, idx.length - a, g.materialIndex); }); else { const d = G.drawRange; faz(d.start, Math.min(ni, d.count === Infinity ? ni : d.start + d.count)); }
    if (idx.length > ni * 0.9) { PODA.set(G, G); return G; }
    const pega = (A, de) => { const z = A.itemSize, d = new A.array.constructor(nv * z); if (A.isInterleavedBufferAttribute) return null; for (let i = 0; i < nv; i++) for (let k = 0; k < z; k++) d[i * z + k] = A.array[de[i] * z + k]; return new THREE.BufferAttribute(d, z, A.normalized); };
    const DO_PONTO = { position: 1, skinIndex: 1, skinWeight: 1, posT: 1 }; for (const k in G.attributes) { const a = pega(G.attributes[k], DO_PONTO[k] ? deP : deA); if (a) R.setAttribute(k, a); }
    for (const k in G.morphAttributes) R.morphAttributes[k] = G.morphAttributes[k].map(a => pega(a, deP)); if (G.morphTargetsRelative) R.morphTargetsRelative = true;
    R.setIndex(nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); R.userData = G.userData; if (G.boundingBox) R.boundingBox = G.boundingBox.clone(); if (G.boundingSphere) R.boundingSphere = G.boundingSphere.clone(); else R.computeBoundingSphere();
    PODA.set(G, R); PODA.set(R, R); return R;
  }
  // de tempos em tempos procura bonecos, carros e bichos que chegaram com detalhe demais
  const REGRA = o => { const u = o.userData; if (o.geometry.attributes.fio) return 0; /* cabelo: a versao leve ja vem pronta; podar corta as pontas dos fios */ if (u.hdPersonagem) return o.isSkinnedMesh ? 0.019 : 0.017; if (u.poda) return u.poda; return 0; };
  // material enxuto: sem os mapas que a conta leve nem usa (menos memoria, menos programas diferentes para a placa montar)
  const MP = THREE.Material.prototype, EX = new WeakSet(), SO_BRILHO = ['envMap'], RELEVOS = ['normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'clearcoatNormalMap', 'envMap'];
  function enxugar(m) { if (!m || EX.has(m)) return; EX.add(m); if (!(m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial)) return; const l = m.onBeforeCompile === MP.onBeforeCompile || (m.userData && m.userData.misto) ? RELEVOS : SO_BRILHO; let mudou = false; for (const k of l) if (m[k]) { m[k] = null; mudou = true; } if (mudou) m.needsUpdate = true; }
  // gente: o rosto e as maos ficam com muito mais detalhe que a roupa (medidas do corpo parado, em metros)
  const CABECA = (x, y, z) => y > 1.49 && Math.abs(x) < 0.13 ? (z > 0.045 ? 0.32 : 0.55) : Math.abs(x) > 0.42 && y < 1.2 ? 0.6 : 1, alta = g => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.max.y - g.boundingBox.min.y > 0.15; };
  function podarTudo(cena) { if (cena.environment) cena.environment = null; cena.traverse(o => { const mt = o.material; if (mt) { if (Array.isArray(mt)) mt.forEach(enxugar); else enxugar(mt); } if (!o.isMesh || o.isInstancedMesh || PODA.get(o.geometry) === o.geometry) return; const c = REGRA(o); if (!c) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3; if (t < 800) return; const m = podar(g, c, o.isSkinnedMesh && o.userData.hdPersonagem && alta(g) ? CABECA : null); if (m !== g) o.geometry = m; }); }

  // ------------------------------------------------------------------ antes de cada desenho
  const EXTRA = [], OLHO = { x: 0, y: 0, z: 0, a: 0, b: 0, c: -1, an: 3 }; let q = 0;
  // a ultima camera desenhada esta vendo este ponto? (raio r em volta)
  function visto(o, r) { const e = o.matrixWorld.elements, x = e[12] - OLHO.x, y = e[13] - OLHO.y, z = e[14] - OLHO.z, d = Math.hypot(x, y, z); return d < r * 1.5 || Math.acos(Math.max(-1, Math.min(1, (x * OLHO.a + y * OLHO.b + z * OLHO.c) / d))) < OLHO.an + Math.asin(r / d); }
  function antes(cena, cam) {
    if (q++ % 15 === 0) podarTudo(cena); for (const g of EXTRA) g(cena, cam);
    if (cam.parent) cam.updateWorldMatrix(true, false); else cam.updateMatrixWorld(); p.setFromMatrixPosition(cam.matrixWorld); const e = cam.matrixWorld.elements; f.set(-e[8], -e[9], -e[10]).normalize();
    const t = Math.tan((cam.fov || 60) * Math.PI / 360) / (cam.zoom || 1), an = Math.atan(t * Math.hypot(1, cam.aspect || 1)) + 0.08; if (!cena.userData.mao) { OLHO.x = p.x; OLHO.y = p.y; OLHO.z = p.z; OLHO.a = f.x; OLHO.b = f.y; OLHO.c = f.z; OLHO.an = an; }
    CONJ.forEach(R => { let o = R.ims[0].parent, vis = !!o, topo = o; while (o) { if (!o.visible) vis = false; topo = o; o = o.parent; } if (topo !== cena) { if (!topo || !topo.isScene) { if (++R.fora > 900) CONJ.delete(R); } return; } R.fora = 0; if (vis) recorta(R, an); });
  }
  function ligar(r) { if (r.__leve) return; r.__leve = true; const ma = Math.min(2, r.capabilities.getMaxAnisotropy()); r.capabilities.getMaxAnisotropy = () => ma; const d = r.render;
    r.render = function (cena, cam) {
      if (!cena || !cena.isScene || r.getRenderTarget() !== null) return d.call(r, cena, cam); antes(cena, cam);
      // a neblina e o fundo entram depois da cor de cinema: passam aqui pela mesma curva (senao ficam escuros demais)
      const pinta = (a, b) => { L.desenhando(true); try { return d.call(r, a, b); } finally { L.desenhando(false); } }, n = r.toneMapping === THREE.ACESFilmicToneMapping ? cena.fog && cena.fog.color : null, b = r.toneMapping === THREE.ACESFilmicToneMapping && cena.background && cena.background.isColor ? cena.background : null; if (!n && !b) return pinta(cena, cam);
      if (n) { cn.copy(n); filma(n, r.toneMappingExposure); } if (b) { cb.copy(b); filma(b, r.toneMappingExposure); } try { return pinta(cena, cam); } finally { if (n) n.copy(cn); if (b) b.copy(cb); }
    }; L.renderer = r; }
  const cn = new THREE.Color(), cb = new THREE.Color(), fx = (x, e) => { const t = Math.max(x * e - 0.00324, 0); return Math.min((t * (0.8984 * t + 0.2347)) / (t * (0.8981 * t + 0.2901) + 0.06), 1); };
  function filma(c, e) { const a = fx(c.r, e), b = fx(c.g, e), d = fx(c.b, e), l = 0.2 * (a * 0.2126 + b * 0.7152 + d * 0.0722); c.setRGB(a * 0.8 + l, b * 0.8 + l, d * 0.8 + l); }
  Object.assign(L, { visto, recorte, podar, podarTudo, enxugar, ligar, extra: f => EXTRA.push(f), get conjuntos() { return CONJ; } });
})();
