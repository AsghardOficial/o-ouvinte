// misto.js — junta num material so tudo o que usa a mesma textura: a cor, o brilho e o metal de cada peca viajam nos vertices.
// Uma sala com 40 materiais pintados vira uns 10 desenhos (o que mais pesa no celular e a quantidade de desenhos por quadro).
(() => {
  const MP = THREE.Material.prototype, NULOS = ['emissiveMap', 'aoMap', 'bumpMap', 'lightMap', 'displacementMap', 'metalnessMap', 'alphaMap'];
  const serve = m => m.type === 'MeshStandardMaterial' && m.visible && !m.transparent && !m.alphaTest && m.side !== THREE.BackSide && m.fog !== false && !m.wireframe && !m.flatShading && !m.polygonOffset && m.depthWrite && m.depthTest
    && m.onBeforeCompile === MP.onBeforeCompile && !(m.emissive.r + m.emissive.g + m.emissive.b) && !NULOS.some(k => m[k]) && !m.userData.vivo;
  const id = t => t ? t.uuid : '-', usaUv = m => !!(m.map || m.normalMap || m.roughnessMap || m.alphaMap || m.emissiveMap || m.metalnessMap || m.bumpMap);
  const chaveDe = m => [id(m.map), id(m.normalMap), id(m.roughnessMap), m.side, m.normalMap ? m.normalScale.x + ',' + m.normalScale.y : '', id(m.envMap), m.envMap ? m.envMapIntensity : ''].join('|');
  function material(m) {
    const n = new THREE.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, roughnessMap: m.roughnessMap, side: m.side, envMap: m.envMap, envMapIntensity: m.envMapIntensity, roughness: 1, metalness: 1, vertexColors: true }); n.normalScale.copy(m.normalScale);
    n.onBeforeCompile = s => { // cor: raiz quadrada em rgb e a forca (ate 16) em a^4 (os tons bem escuros nao formam degraus)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRM; varying vec2 vRM;').replace('#include <color_vertex>', 'float kM = color.a * color.a; vColor = vec4( color.rgb * color.rgb * ( kM * kM * 16.0 ), 1.0 ); vRM = vec2( aRM.x * 2.0, aRM.y );');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vRM.x;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vRM.y;');
    };
    n.customProgramCacheKey = () => 'misto'; Object.assign(n.userData, { misto: true, lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); return n;
  }
  const nm = new THREE.Matrix3();
  // a malha no lugar dela no mundo, com o material escrito nos vertices
  function mover(o, m, misto, uv) {
    const G = o.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, C = m.vertexColors && G.attributes.color, n = P.count, e = o.matrixWorld.elements, pa = P.array, na = N.array, ps = P.itemSize, ns = N.itemSize, en = N.normalized ? 1 / 127 : 1;
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uvs = uv ? new Float32Array(n * 2) : null, cor = misto || C ? new Uint8Array(n * 4) : null, rm = misto ? new Uint8Array(n * 4) : null; nm.getNormalMatrix(o.matrixWorld); const q = nm.elements;
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity, f = Infinity, g = -Infinity;
    for (let i = 0; i < n; i++) {
      const x = pa[i * ps], y = pa[i * ps + 1], z = pa[i * ps + 2], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; pos[i * 3] = X; pos[i * 3 + 1] = Y; pos[i * 3 + 2] = Z;
      if (X < a) a = X; if (X > b) b = X; if (Y < c) c = Y; if (Y > d) d = Y; if (Z < f) f = Z; if (Z > g) g = Z;
      const u = na[i * ns] * en, v = na[i * ns + 1] * en, w = na[i * ns + 2] * en; let A = q[0] * u + q[3] * v + q[6] * w, B = q[1] * u + q[4] * v + q[7] * w, D = q[2] * u + q[5] * v + q[8] * w; const l = 127 / (Math.sqrt(A * A + B * B + D * D) || 1); nor[i * 4] = Math.round(A * l); nor[i * 4 + 1] = Math.round(B * l); nor[i * 4 + 2] = Math.round(D * l);
    }
    if (uvs && U) for (let i = 0; i < n; i++) { uvs[i * 2] = U.getX(i); uvs[i * 2 + 1] = U.getY(i); }
    if (misto) {
      const k = m.color, ca = C && C.array, cs = C && C.itemSize, ec = C && C.normalized ? 1 / 255 : 1, R = Math.min(255, Math.round(m.roughness * 127.5)), M = Math.round(m.metalness * 255);
      for (let i = 0; i < n; i++) {
        const r = k.r * (C ? ca[i * cs] * ec : 1), v = k.g * (C ? ca[i * cs + 1] * ec : 1), w = k.b * (C ? ca[i * cs + 2] * ec : 1), mx = Math.max(r, v, w, 1e-6), al = Math.min(255, Math.max(1, Math.ceil(Math.pow(mx / 16, 0.25) * 255))), t = al / 255, fo = 1 / (t * t * t * t * 16);
        cor[i * 4] = Math.min(255, Math.round(Math.sqrt(r * fo) * 255)); cor[i * 4 + 1] = Math.min(255, Math.round(Math.sqrt(v * fo) * 255)); cor[i * 4 + 2] = Math.min(255, Math.round(Math.sqrt(w * fo) * 255)); cor[i * 4 + 3] = al; rm[i * 4] = R; rm[i * 4 + 1] = M;
      }
    } else if (C) { const ca = C.array, cs = C.itemSize, ec = C.normalized ? 1 : 255; for (let i = 0; i < n; i++) { cor[i * 4] = ca[i * cs] * ec; cor[i * 4 + 1] = ca[i * cs + 1] * ec; cor[i * 4 + 2] = ca[i * cs + 2] * ec; cor[i * 4 + 3] = 255; } }
    let idx = G.index && G.index.array; if (!idx) { idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; }
    if (o.matrixWorld.determinant() < 0) { idx = idx.slice(); for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } }
    return { n, pos, nor, uv: uvs, cor, rm, idx, x: (a + b) / 2, z: (f + g) / 2 };
  }
  const parada = (o, raiz) => { if (!(o.userData.estatico || o.userData.fundido)) return false; let p = o.parent; while (p && p !== raiz) { if (p.userData.dinamico || !p.visible) return false; p = p.parent; } return true; };
  // raiz: grupo na origem. op: guarda (Map dos materiais ja feitos), malhas (so estas), regiao(malha) (nao mistura regioes), lim (triangulos por pedaco), tam (metros por pedaco)
  J.fundirMisto = function (raiz, op) {
    op = op || {}; raiz.updateMatrixWorld(true); const guarda = op.guarda || new Map(), grupos = new Map(), lista = []; if (op.malhas) lista.push(...op.malhas); else raiz.traverse(o => { if (o.isMesh && parada(o, raiz)) lista.push(o); });
    const feitas = [], fora = [];
    for (const o of lista) {
      const m = o.material, A = o.geometry.attributes; if (Array.isArray(m) || o.isInstancedMesh || o.isSkinnedMesh || o.renderOrder || o.customDepthMaterial || !o.visible || !A.normal || o.geometry.morphAttributes.position || (usaUv(m) && !A.uv)) { fora.push(o); continue; }
      const mi = !m.isMeshBasicMaterial && serve(m), ch = mi ? chaveDe(m) : m.uuid; let mat = m; if (mi) { mat = guarda.get(ch); if (!mat) guarda.set(ch, mat = material(m)); }
      const uv = usaUv(m), g = mover(o, m, mi, uv), k = ch + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + (op.regiao ? op.regiao(o) : '') + (op.tam ? '|' + Math.floor(g.x / op.tam) + ',' + Math.floor(g.z / op.tam) : '');
      let gr = grupos.get(k); if (!gr) grupos.set(k, gr = { mat, uv, mi, cor: !!g.cor, sombra: o.castShadow, recebe: o.receiveShadow, regiao: op.regiao ? op.regiao(o) : '', geos: [] }); gr.geos.push(g);
      o.parent.remove(o); if (!(A.color && J.moveis3D)) o.geometry.dispose();
    }
    const LIM = 3 * (op.lim || 26000), pedacos = [], corta = (gr, geos) => {
      let ni = 0, a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const g of geos) { ni += g.idx.length; a = Math.min(a, g.x); b = Math.max(b, g.x); c = Math.min(c, g.z); d = Math.max(d, g.z); }
      if (ni <= LIM || geos.length < 2 || !(Math.max(b - a, d - c) > 2.5)) { pedacos.push([gr, geos]); return; }
      const e = b - a > d - c ? 'x' : 'z', l = geos.slice().sort((p, q) => p[e] - q[e]); let i = 0, q = 0; while (i < l.length - 1 && q < ni / 2) q += l[i++].idx.length; corta(gr, l.slice(0, i)); corta(gr, l.slice(i));
    };
    for (const gr of grupos.values()) corta(gr, gr.geos);
    for (const [gr, geos] of pedacos) {
      let n = 0, ni = 0; for (const g of geos) { n += g.n; ni += g.idx.length; } const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = gr.uv ? new Float32Array(n * 2) : null, cor = gr.cor ? new Uint8Array(n * 4) : null, rm = gr.mi ? new Uint8Array(n * 4) : null, idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
      for (const g of geos) { pos.set(g.pos, v * 3); nor.set(g.nor, v * 4); if (uv) uv.set(g.uv, v * 2); if (cor) cor.set(g.cor, v * 4); if (rm) rm.set(g.rm, v * 4); for (let i = 0; i < g.idx.length; i++) idx[k + i] = g.idx[i] + v; v += g.n; k += g.idx.length; }
      const bg = new THREE.BufferGeometry(), at = (nome, a, t, norm) => bg.setAttribute(nome, new THREE.BufferAttribute(a, t, !!norm)); at('position', pos, 3); at('normal', nor, 4, true); if (uv) at('uv', uv, 2); if (cor) at('color', cor, 4, true); if (rm) at('aRM', rm, 4, true); bg.setIndex(new THREE.BufferAttribute(idx, 1)); bg.computeBoundingSphere(); bg.computeBoundingBox();
      const me = new THREE.Mesh(bg, gr.mat); me.castShadow = gr.sombra; me.receiveShadow = gr.recebe; me.userData.fundido = true; me.userData.regiao = gr.regiao; me.matrixAutoUpdate = false; me.updateMatrix(); raiz.add(me); feitas.push(me);
    }
    return feitas.concat(fora);
  };
})();
