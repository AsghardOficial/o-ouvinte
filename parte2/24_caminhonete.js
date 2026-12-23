// parte2/caminhonete.js — a caminhonete modelada (tools/moveis/pecas_pk.py, pacote da torre): pintura com poeira da estrada,
// cromado e vidro que refletem o ceu daquela hora, farois, cabine por dentro e o motorista com as maos no volante.
// Sem o pacote (ou em aparelho fraco) fica a caminhonete simples de 23_atores.js.
(function (P) {
  const K = P.pk = {}, V = (x, y, z) => new THREE.Vector3(x, y, z), lin = h => new THREE.Color(h).convertSRGBToLinear();
  // ---------- o ceu refletido: as mesmas cores do ceu de 30_clima.js, com a linha das arvores no horizonte ----------
  const U = K.ceu = { rTopo: { value: new THREE.Color(0.08, 0.20, 0.45) }, rHoriz: { value: new THREE.Color(0.50, 0.60, 0.68) }, rChao: { value: new THREE.Color(0.10, 0.085, 0.06) }, rMata: { value: new THREE.Color(0.016, 0.028, 0.012) } };
  const GL = `uniform vec3 rTopo, rHoriz, rChao, rMata, rPo; uniform vec3 rF; varying vec3 vPk;
    float pkH(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float pkN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(pkH(i), pkH(i + vec3(1,0,0)), f.x), mix(pkH(i + vec3(0,1,0)), pkH(i + vec3(1,1,0)), f.x), f.y), mix(mix(pkH(i + vec3(0,0,1)), pkH(i + vec3(1,0,1)), f.x), mix(pkH(i + vec3(0,1,1)), pkH(i + vec3(1,1,1)), f.x), f.y), f.z); }
    vec3 pkCeu(vec3 d, float s){ float a = atan(d.z, d.x), h = .10 + .045 * sin(a * 7.) + .03 * sin(a * 17. + 1.) + .02 * sin(a * 41. + 2.);
      vec3 c = mix(rHoriz, rTopo, sqrt(clamp(d.y, 0., 1.))); c = mix(rMata, c, smoothstep(h - s, h + s, d.y)); return mix(rChao, c, smoothstep(-.03 - s, .01 + s, d.y)); }`;
  // nos espelhos: a estrada ficando para tras, as arvores com a falha do caminho, o ceu e a lateral do proprio carro
  U.rAnda = { value: new THREE.Vector2(0, 0) }; U.rLata = { value: new THREE.Color(0.03, 0.04, 0.06) };
  const GLT = `uniform vec2 rAnda; uniform vec3 rLata; varying vec3 vPkU, vPkF;
    vec3 pkTras(vec3 w){ vec3 cU = normalize(vPkU), cF = normalize(vPkF), cL = cross(cU, cF); float y = dot(w, cU), x = dot(w, cL), z = max(-dot(w, cF), .02), a = x / z, a0 = rAnda.y * 30.;
      float h = .13 + .12 * pkN(vec3(a * 6., 1.5, 2.)) + .07 * pkN(vec3(a * 23., 5.5, 1.)) - .19 * exp(-(a - a0) * (a - a0) * 90.), tr = pkN(vec3(a * 75., y * 5., 4.));
      vec3 mata = mix(rMata * .8, rMata * 2.8 + rChao * .30, smoothstep(.35, .85, tr)), c = mix(mata, mix(rHoriz, rTopo, sqrt(clamp(w.y, 0., 1.))), smoothstep(h - .025, h + .025, y));
      if (y < .02) { float q = vPk.y / max(-y, .006); vec2 p = vec2(vPk.x + x * q, z * q); float d = min(p.y, 34.); p.x -= rAnda.y * d * d; float v = rAnda.x - p.y, n = pkN(vec3(p.x * 1.7, v * .9, 1.)) * .6 + pkN(vec3(p.x * 6., v * 3., 7.)) * .4, e = smoothstep(2.4, 1.7, abs(p.x)) * (1. - .7 * smoothstep(.55, .22, abs(p.x)));
        vec3 g = mix(rChao * vec3(.60, .80, .40) * (.6 + 1.1 * n), rChao * (1.3 + 1.1 * n), e); g = mix(g, mata, smoothstep(22., 90., p.y) * .85); c = mix(c, g, smoothstep(.0, -.012, y)); }
      float s = sign(vPk.x); if (abs(vPk.x) > .6 && x * s < 0.) { float k = (abs(vPk.x) - .93) / max(-x * s, .0001), Z = z * k, Y = vPk.y + y * k; vec3 la = rLata * (rHoriz * .75 + rTopo * .4 + rChao * .6); la = mix(la, rChao * .9, smoothstep(1.0, .6, Y) * .5); la = mix(la, mix(rMata, rHoriz * .35, .5), smoothstep(1.335, 1.35, Y) * smoothstep(2.35, 2.30, Z)); c = mix(c, la, smoothstep(3.95, 3.90, Z) * smoothstep(.55, .58, Y) * (1. - smoothstep(1.335, 1.345, Y) * smoothstep(2.30, 2.35, Z)) * smoothstep(1.97, 1.94, Y)); }
      return c; }`;
  // o: f0 (reflexo de frente), s (borrado), k (forca); tipo: 'pintura' | 'vidro' | 'farol' | 'lente' | 'espelho' | nada
  function reflete(m, o) {
    Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false, naoFundir: true }); const u = Object.assign({ rF: { value: V(o.f0, o.s, o.k === undefined ? 1 : o.k) }, rPo: { value: lin('#7d6a4e') } }, U); m.userData.u = u;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPk = position;'); if (o.tipo === 'espelho') sh.vertexShader = sh.vertexShader.replace('varying vec3 vPk;', 'varying vec3 vPk, vPkU, vPkF;').replace('vPk = position;', 'vPk = position; vPkU = mat3(modelMatrix) * vec3(0., 1., 0.); vPkF = mat3(modelMatrix) * vec3(0., 0., 1.);');
      let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GL + (o.tipo === 'espelho' ? GLT : '')), pd = '0.';
      if (o.tipo === 'pintura') { pd = 'pkP'; f = f.replace('#include <color_fragment>', 'float pkS = vColor.r, pkP = clamp(vColor.g / max(vColor.r, .02), 0., 1.); { float n = pkN(vPk * 9.) * .5 + pkN(vPk * 31.) * .3 + pkN(vPk * 95.) * .2, esc = pkN(vec3(vPk.x * 60., vPk.y * 3., vPk.z * 60.)); pkP = clamp(pkP * (.35 + 1.25 * n) - .10 * esc, 0., .9); } diffuseColor.rgb = mix(diffuseColor.rgb, rPo * (.8 + .4 * pkN(vPk * 14.)), pkP) * pkS;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .96, pkP);'); }
      if (o.tipo === 'farol') f = f.replace('#include <color_fragment>', '{ vec2 q = vec2(abs(vPk.x) - .652, vPk.y - 1.11); float e = .5 + .5 * sin(vPk.x * 390.), b = exp(-dot(q, q) * 420.), c = length(q * vec2(1., 1.7)); diffuseColor.rgb *= vColor.rgb * mix(.34, .95, e * .55 + b) * (1. - .45 * smoothstep(.07, .13, c)); }');
      if (o.tipo === 'lente') f = f.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec2 q = fract(vec2(vPk.x + vPk.z, vPk.y) * 62.) - .5; diffuseColor.rgb *= .70 + .75 * smoothstep(.55, .05, length(q)); }');
      f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 vN = normalize(normal), vV = normalize(vViewPosition), dR = inverseTransformDirection(reflect(-vV, vN), viewMatrix); float F = (rF.x + (1. - rF.x) * pow(1. - clamp(abs(dot(vN, vV)), 0., 1.), 5.)) * rF.z * (1. - ${pd});
          ${o.tipo === 'vidro' ? 'if (!gl_FrontFacing) F *= .10; float aV = clamp(F + diffuseColor.a, 0., 1.); totalEmissiveRadiance += pkCeu(dR, rF.y) * F / aV; diffuseColor.a = aV;' : `totalEmissiveRadiance += ${o.tipo === 'espelho' ? 'pkTras(dR)' : 'pkCeu(dR, rF.y)'} * F * ${o.tipo === 'pintura' ? 'mix(.35, 1., pkS)' : o.metal ? 'diffuseColor.rgb' : '1.'};`} }`);
      sh.fragmentShader = f;
    };
    m.customProgramCacheKey = () => 'pk' + (o.tipo || '') + (o.metal ? 'm' : ''); return m;
  }
  const S = o => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true }, o));
  let comuns = null;
  // materiais de um carro (a pintura e as luzes sao so dele; o resto e igual para todos)
  K.mats = function (cor) {
    if (!comuns) comuns = {
      cromo: reflete(S({ color: 0xa4a6a8, roughness: 0.24, metalness: 0.92 }), { f0: 1.0, s: 0.035, metal: true }), espelho: reflete(S({ color: 0x20262a, roughness: 0.05, metalness: 0.2, vertexColors: false }), { f0: 0.86, s: 0.01, tipo: 'espelho' }),
      vidro: reflete(new THREE.MeshStandardMaterial({ color: lin('#5c645c'), roughness: 0.10, metalness: 0, transparent: true, opacity: 0.085, depthWrite: false, side: THREE.DoubleSide }), { f0: 0.045, s: 0.015, tipo: 'vidro' }),
      fosco: reflete(S({ roughness: 0.80 }), { f0: 0.02, s: 0.30, k: 0.5 }), ferro: P.pk.puro(S({ roughness: 0.78, metalness: 0.25 })), tinta: P.pk.puro(S({ roughness: 0.55 }))
    };
    const lamp = (c, e, r) => { const m = reflete(S({ color: lin(c), roughness: 0.16, emissive: lin(e), emissiveIntensity: 0 }), { f0: 0.05, s: 0.02, tipo: r || 'lente' }); return m; };
    return Object.assign({}, comuns, { ferrugem2: comuns.ferro, pintura: reflete(S({ color: lin(cor), roughness: 0.34, metalness: 0.10 }), { f0: 0.05, s: 0.03, tipo: 'pintura' }), farol: lamp('#d8d8d2', '#fff0c8', 'farol'), lampV: lamp('#8a0c0a', '#ff1a10'), lampA: lamp('#d0781a', '#ff9a30'), lampR: lamp('#d6d6d0', '#fff6e8') });
  };
  // ---------- montagem: troca a caminhonete simples (ou nasce direto nova) ----------
  K.pode = () => !!(P.m3 && !P.m3.leve() && J.moveis3D.tem('pkC2') && J.moveis3D.tem('pkR'));
  const AV = 0.52, HUB = V(0.42, 1.425, 0.545), nV = V(0, Math.sin(AV), -Math.cos(AV)), uV = V(0, Math.cos(AV), Math.sin(AV)), dV = V(-1, 0, 0); // volante: centro, eixo (para o motorista), para cima e para a direita dele
  let hK = null; const pintadas = {};
  function moveis() { // materiais: os da torre, mais os da caminhonete
    if (hK) return hK; const base = P.m3.mats(), tx = P.atores.texturasCabine(), M = K.mats('#ffffff'), pano = (map, tile, r) => { map.wrapS = map.wrapT = THREE.RepeatWrapping; const m = K.puro(S({ map, roughness: r })); m.userData.tile = tile; return m; };
    const branco = J.textura(32, 32, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }); branco.wrapS = branco.wrapT = THREE.RepeatWrapping; branco.userData = { hd: 'couro' }; const couro = S({ map: branco, roughness: 0.66 }); couro.userData.tile = 0.21; // (courvin de carro: grao bem mais fino que o do sofa)
    hK = { K: 1, latao: base.latao, m: base.m, mats3D: Object.assign({}, base.mats3D, { couro, cromo: M.cromo, espelho: M.espelho, vidro: M.vidro, fosco: M.fosco, ferro: M.ferro, ferrugem2: M.ferro, tinta: M.tinta,
      pano: pano(tx.tecido, 0.26, 0.97), forro: pano(tx.forro, 0.17, 1), verniz: K.puro(S({ roughness: 0.52 })), inox: reflete(S({ color: 0xc8c8c2, roughness: 0.30, metalness: 0.5 }), { f0: 0.42, s: 0.20, k: 0.45, metal: true }) }) };
    return hK;
  }
  const plano = (w, h, m, x, y, z) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.y = Math.PI; q.receiveShadow = true; return q; };
  // o mapa aberto em cima do painel, acompanhando a curva dele
  function mapa(tx) {
    const g = new THREE.PlaneGeometry(0.34, 0.225, 12, 8), p = g.attributes.position, c = Math.cos(0.38), s = Math.sin(0.38), alt = z => z > 1.02 ? 1.472 - (z - 1.02) * 0.34 : 1.492 - Math.pow(Math.max(0, z - 0.90) / 0.12, 1.4) * 0.020;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), x = -0.47 + u * c - v * s, z = 0.975 + u * s + v * c, vinco = 0.006 * Math.abs(((u / 0.34 + 0.5) * 3 % 1) - 0.5) + 0.004 * Math.abs(((v / 0.225 + 0.5) * 2 % 1) - 0.5); p.setXYZ(i, x, alt(z) + 0.003 + vinco + 0.010 * Math.pow(Math.abs(u) / 0.17, 6), z); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, K.puro(new THREE.MeshStandardMaterial({ map: tx.mapa, color: 0x8f8a7c, roughness: 0.95, side: THREE.DoubleSide }))); m.receiveShadow = m.castShadow = true; return m;
  }
  // placa do carro (a caminhonete escura nao tem)
  function placa(txt) {
    const map = J.textura(256, 100, (g, w, h) => {
      const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#c9d6d2'); c.addColorStop(0.6, '#d9d6c4'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#4d6b56'; g.beginPath(); g.moveTo(0, 78); [[30, 62], [52, 72], [84, 50], [118, 70], [150, 56], [186, 73], [214, 60], [256, 76]].forEach(p => g.lineTo(p[0], p[1])); g.lineTo(256, 100); g.lineTo(0, 100); g.fill();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#22392c'; g.font = '700 13px Arial'; g.fillText('CONDADO DE KESTREL', w / 2, 12); g.font = '700 50px "Arial Narrow", Arial'; g.lineWidth = 5; g.strokeStyle = 'rgba(217,214,196,.85)'; g.strokeText(txt, w / 2, 51); g.fillStyle = '#152c50'; g.fillText(txt, w / 2, 51); g.strokeStyle = '#22392c'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
      for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(96,78,54,' + (Math.random() * 0.22) + ')'; const y = h - Math.pow(Math.random(), 2) * h; g.fillRect(Math.random() * w, y, 1 + Math.random() * 4, 1 + Math.random() * 3); }
    }); map.encoding = THREE.sRGBEncoding; return K.puro(new THREE.MeshStandardMaterial({ map, roughness: 0.5 }));
  }
  K.montar = function (v, cor) {
    const h = moveis(), id = 'c' + cor.replace('#', '') + '_' + (K._n = (K._n || 0) + 1), M = K.mats(cor), troca = {}, tx = P.atores.texturasCabine(), k = v.dupla ? 2 : 1, T = J.moveis3D;
    ['pintura', 'farol', 'lampV', 'lampA', 'lampR'].forEach(n => { h.mats3D[n + '@' + id] = M[n]; troca[n] = n + '@' + id; });
    const fora = new THREE.Group(), dentro = new THREE.Group(), longe = new THREE.Group(); v.corpo.add(fora, dentro, longe); const mc = T.por(fora, 'pkC' + k, h, troca), mv = T.por(dentro, 'pkI' + k, h); v.volante = mv.volante; v.porta = [mc.portaE, mv.portaE].filter(Boolean); v.portaA = 0; v.cor = lin(cor);
    dentro.traverse(o => { if (o.isMesh) o.castShadow = o.material === h.mats3D.couro || o.material === h.mats3D.verniz; });
    if (v.placa) { const m = placa(v.placa), a = plano(0.302, 0.118, m, 0, 0.622, 2.8185), b = plano(0.302, 0.118, m, 0, 0.622, (k === 2 ? -2.95 : -2.62) - 0.1842); a.rotation.y = 0; fora.add(a, b); }
    // de longe a cabine por dentro vira so um vulto escuro
    const mL = h.mats3D.vulto || (h.mats3D.vulto = K.puro(new THREE.MeshStandardMaterial({ color: 0x07060a, roughness: 1 }))), cx = (w, a, d, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, a, d), mL); q.position.set(x, y, z); longe.add(q); }; cx(1.6, 0.66, v.dupla ? 2.6 : 1.7, 0, 1.06, v.dupla ? -0.15 : 0.32); [0.42, -0.42].forEach(x => { cx(0.56, 0.42, 0.12, x, 1.56, -0.18); if (v.dupla) cx(0.56, 0.40, 0.12, x, 1.56, -1.20); }); longe.visible = false;
    // mostradores com ponteiros de verdade, radio, mapa e o pinheirinho cheiroso
    const mostra = K.puro(new THREE.MeshStandardMaterial({ map: tx.mostradores2, emissiveMap: tx.mostradores2, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.4 })), radio = K.puro(new THREE.MeshStandardMaterial({ map: tx.radio, emissiveMap: tx.radio, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.4 }));
    const W = 0.436, H = 0.436 * 168 / 512; dentro.add(plano(W, H, mostra, HUB.x, 1.4555, 0.8035), plano(0.198, 0.085, radio, 0.035, 1.378, 0.8108));
    const mA = h.mats3D.agulha || (h.mats3D.agulha = K.puro(new THREE.MeshStandardMaterial({ color: 0x9a3208, emissive: 0xff5a12, emissiveIntensity: 0.6, roughness: 0.5 }))); v.agulhas = [[150, 86, 60], [362, 86, 60], [46, 96, 27], [466, 96, 27]].map(([x, y, r]) => { const l = r / 512 * W, g = new THREE.BoxGeometry(l * 1.18, l * 0.055 + 0.0006, 0.0012); g.translate(l * 0.41, 0, 0); const q = new THREE.Mesh(g, mA), piv = new THREE.Group(); piv.position.set(HUB.x - (x / 512 - 0.5) * W, 1.4555 - (y / 168 - 0.5) * H, 0.8015); piv.rotation.y = Math.PI; piv.add(q); dentro.add(piv); return q; });
    if (v.dupla) dentro.add(mapa(tx));
    v.cheiro = P.atores.pinheirinho(); v.cheiro.position.set(0, 1.866, 0.686); dentro.add(v.cheiro);
    // bagagem de quem veio morar uma semana na torre
    if (v.dupla) { const poe = (n, x, y, z, ry, e, rx) => { if (!T.tem(n)) return; const g = new THREE.Group(), q = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0, ry, 0); q.rotation.x = rx || 0; q.scale.setScalar(e || 1); g.add(q); fora.add(g); T.por(q, n, h); }; poe('caixaA', 0.40, 0.895, -1.86, 0.10, 0.95); poe('caixaC', -0.36, 0.895, -1.90, -0.25, 0.9); poe('mala', 0.05, 0.895, -2.52, 1.62, 0.95); }
    // rodas: eixo (acompanha o morro) -> direcao -> giro -> lado
    v.EF = 1.72; v.ET = v.dupla ? 2.05 : 1.62; v.rodas = []; v.giros = []; [[-0.80, v.EF], [0.80, v.EF], [-0.80, -v.ET], [0.80, -v.ET]].forEach(([x, z], i) => { const e = new THREE.Group(), r = new THREE.Group(), q = new THREE.Group(); e.position.set(x, 0.42, z); if (x < 0) q.rotation.y = Math.PI; r.rotation.x = i * 1.3; r.add(q); e.add(r); v.eixos.add(e); T.por(q, 'pkR', h); v.rodas.push(r); if (i < 2) v.giros.push(e); });
    v.g.traverse(o => { if (o.isMesh) { o.userData.naoFundir = true; o.userData.estatico = false; } }); fora.traverse(o => { if (o.isMesh && o.material === M.vidro) o.renderOrder = 2; });
    v.mFarol = M.farol; v.mLant = M.lampV; v.mMostra = mostra; v.dentro = dentro; v.longe = longe; v.novo = true; v.est = 0; v.lugarFarol = [0.652, 1.11, 2.66]; if (v.brilhos) v.brilhos.forEach((s, i) => s.position.set((i ? 1 : -1) * 0.652, 1.11, 2.66));
    v.assentos = [[0.42, 0.12], [-0.42, 0.12]].concat(v.dupla ? [[0.42, -0.905], [-0.42, -0.905]] : []).map(([x, z]) => ({ x, z, olhos: z < 0 ? [Math.sign(x) * 0.19, 1.86, -0.80] : [x, 1.81, 0.015] }));
    J.corrigirCores(v.g); if (J.hd) J.hd.aplicar(v.g); { const c = h.mats3D.couro; if (c.normalMap && !c.userData.suave) { c.userData.suave = true; c.normalScale.set(0.5, 0.5); } } v.farol(v.ligados); return v;
  };
  // o pacote chegou depois: tira a simples e veste a nova (quem estava sentado senta de novo)
  K.trocar = function (v, cor) {
    if (v.novo || !K.pode()) return false; const gente = P.atores.lista.filter(a => a.dirigindo && a.carro === v), maos = !!(v._maos && v._maos.visible); gente.forEach(a => P.cena.add(a.g));
    v.simples.forEach(o => { if (o.parent) o.parent.remove(o); }); v.simples = []; v._maos = null; K.montar(v, cor); gente.forEach(a => P.atores.embarcar(a, v)); if (maos) v.maosVolante(true); return true;
  };

  // ---------- quem esta no carro: sentado de verdade, com as maos no aro e os pes nos pedais (cinematica inversa) ----------
  const no = (r, a) => uV.clone().multiplyScalar(Math.sin(a) * r).addScaledVector(dV, Math.cos(a) * r), tg = a => uV.clone().multiplyScalar(Math.cos(a)).addScaledVector(dV, -Math.sin(a));
  // pega no aro: a = angulo a partir das 3 h (para cima); lado 0 = mao direita (a direita do motorista), 1 = esquerda
  const aro = (v, i, a) => { const b = i ? Math.PI - a : a, d = tg(b); if (i) d.negate(); const l = no(1, b).multiplyScalar(-0.62).addScaledVector(nV, -0.80); return { pega: { cabo: 0.0150, p: no(0.195, b).toArray(), d: d.toArray(), lado: l.toArray() }, ob: v.volante, c: [(i ? 1 : -1) * 0.42, -1, -0.30] }; };
  const TREME = () => !(J.cfg && J.cfg.d.tremor === false);
  K.sentar = function (a, v, i) { // a: { bn, g, t }. devolve false se este boneco nao serve (skin antiga): fica o jeito simples
    if (!v.novo || !J.encena || !a.bn || !a.bn.novo || !a.bn.pele || !a.bn.pele.maos) return false;
    const A = J.encena.ator(null, { bn: a.bn }), s = v.assentos[i] || v.assentos[0]; v.corpo.add(A.raiz); a.At = A; a.carro = v; a.assento = i; a.pe = 0; if (i === 0) { v.portaT = v.portaAb = 0; girar(v, 0); } if (a.bn.mostrar) a.bn.mostrar('acessorio', false); v.g.updateMatrixWorld(true);
    const x = s.x, z = s.z, joelho = l => ({ em: [x + l * 0.135, i > 1 ? 1.225 : 1.205, z + 0.34], d: [l * -0.18, -0.12, 0.97], n: [0, -1, -0.1], f: 'apoio', c: [l * 0.6, -0.9, -0.5] });
    a.maos = i === 0 ? [J.encena.trilhaMao(A, 0, [[0, aro(v, 0, 0.24)]], v.corpo), J.encena.trilhaMao(A, 1, [[0, aro(v, 1, 0.24)]], v.corpo)] : [J.encena.trilhaMao(A, 0, [[0, joelho(-1)]], v.corpo), J.encena.trilhaMao(A, 1, [[0, joelho(1)]], v.corpo)];
    K.posar(a, 0); return true;
  };
  K.levantar = function (a) { if (!a.At) return; const A = a.At, bn = a.bn; a.At = null; a.maos = null; bn.pele.soCorpo(false); A.soltar(); if (bn.mostrar) bn.mostrar('acessorio', true); bn.bacia.rotation.set(0, 0, 0); bn.bacia.position.set(0, 0, 0); bn.corpo.position.set(0, 0, 0); };
  const vA = V(), vB = V();
  K.posar = function (a, dt) {
    const A = a.At, v = a.carro, i = a.assento, s = v.assentos[i] || v.assentos[0], t = a.t || 0, tras = i > 1, k = v.motor && TREME() ? 1 : 0, bal = (v.balanco || 0) * k, freia = v.acel < -0.7 && v.vel > 0.4; a.pe += ((freia ? 1 : 0) - a.pe) * Math.min(1, dt * 7);
    const e = v.est || 0, rol = v.rolagem || 0, y = (tras ? 0.185 : 0.160) - 0.004 * Math.abs(bal), dq = a.debruca = (a.debruca || 0) + ((a.debrucar || 0) - (a.debruca || 0)) * Math.min(1, dt * 1.6), p = { t, x: s.x, y: 0, z: 0, ry: 0, corpo: [0, y + bal * 0.006, s.z], bacia: [-0.26, 0, 0], tronco: [(tras ? -0.16 : -0.085) + (v.arfa || 0) * 1.6 + 0.42 * dq, (i ? 0 : e * 0.18) + (tras ? 0 : 0.02 * Math.sin(t * 0.4)), -rol * 0.9 + 0.012 * bal] };
    if (i === 0) p.pes = [[mixn(-0.150, -0.030, a.pe), mixn(0.800, 0.822, a.pe), mixn(0.832, 0.815, a.pe), -0.50 + 0.06 * Math.sin(t * 0.7) * (1 - a.pe), -0.05], [0.110, 0.793, 0.800, -0.16, 0.14]]; else { const zp = tras ? -0.30 : 0.80; p.pes = [[-0.125, 0.793, zp + 0.02, -0.06, -0.12], [0.120, 0.793, zp - 0.05, -0.03, 0.14]]; }
    p.senta = [y + 0.93, s.z, 1.97, 1]; A.pose(p); v.corpo.updateMatrixWorld(); for (let m = 0; m < 2; m++) A.mao(m, a.maos[m](0));
    // a cabeca: a estrada, a curva que vem, o espelho de vez em quando; ou quem estiver falando
    if (a.olhar) vA.copy(a.olhar); else { const c = (t * 0.115 + i * 0.37) % 1; if (i === 0) vA.set(s.x + e * 9, 1.55, 12); else vA.set(s.x + Math.sin(t * 0.31 + i) * 5, 1.5, 9); if (i === 0 && c > 0.93) vA.set(0, 1.9, 0.69); v.corpo.localToWorld(vA); }
    A.olhar(vA, dt || 0.016, 1, { vel: 4 }); if (a.bn.boca) a.bn.boca(a.falando ? Math.max(0, Math.sin(t * 9.1) * 0.6 + Math.sin(t * 14.7) * 0.5) * 0.75 : 0);
    a.bn.pele.soCorpo(!!a.primeira);
  };
  const mixn = (a, b, k) => a + (b - a) * k;
  // a porta do motorista comeca aberta e fecha sozinha (empurrada por quem desceu), batendo no fim
  const ABRE = 1.02, girar = (v, a) => { v.portaA = a; v.porta.forEach(q => { q.rotation.y = -a; }); };
  K.fecharPorta = v => { if (!v.novo || !v.porta.length) return false; v.portaAb = 0; v.portaT = 1.0; girar(v, ABRE); return true; };
  K.abrirPorta = v => { if (!v.novo || !v.porta.length) return false; v.portaT = 0; v.portaAb = 0.6; v.g.updateMatrixWorld(); P.audio.tocar('maçaneta', { pos: V(0.93, 1, -0.3).applyMatrix4(v.g.matrixWorld), vol: 0.7, taxa: 0.8 }); return true; };
  // primeira pessoa: o corpo do motorista aparece (maos, bracos, colo), so a cabeca some
  K.primeira = function (v, on) { const a = P.atores.lista.find(q => q.At && q.carro === v && q.assento === 0); if (!a) return false; a.primeira = !!on; if (on) a.visivel = a.g.visible = true; return true; };

  // ---------- por quadro: direcao, suspensao, ponteiros, o que se ve de longe e o ceu dos reflexos ----------
  const c1 = new THREE.Color(), t1 = V(), t2 = V(), t3 = V();
  K.quadro = function (v, dt) {
    let e = 0; const va = Math.abs(v.vel); if (v.curva && va > 0.05) { const m = 2.2, u = x => P.clamp((v.s + x) / v.compr, 0, 1); v.curva.getTangentAt(u(m), t1); v.curva.getTangentAt(u(-m), t2); e = P.angulo(Math.atan2(t1.x, t1.z) - Math.atan2(t2.x, t2.z)) / (2 * m); if (v.re) e = -e; }
    const L = v.EF + v.ET, alvo = Math.atan(e * L); v.est += (alvo - v.est) * Math.min(1, dt * 3.2); v.giros.forEach(g => { g.rotation.y = v.est; }); if (v.volante) v.volante.quaternion.setFromAxisAngle(nV, 1.25 * Math.tanh(v.est * 6.5) + (va > 1 ? 0.02 * Math.sin(v.s * 0.55) : 0));
    const ac = dt > 0 ? (v.vel - (v.velA === undefined ? v.vel : v.velA)) / dt * (v.re ? -1 : 1) : 0; v.velA = v.vel; v.acel = (v.acel || 0) + (P.clamp(ac, -6, 6) - (v.acel || 0)) * Math.min(1, dt * 5);
    const tr = TREME() ? Math.min(1, va / 7) : 0, s = v.s || 0; v.arfa = (v.arfa || 0) + (P.clamp(-v.acel * 0.0065, -0.02, 0.03) - (v.arfa || 0)) * Math.min(1, dt * 4); v.rolagem = (v.rolagem || 0) + (P.clamp(e * va * va * 0.007, -0.030, 0.030) - (v.rolagem || 0)) * Math.min(1, dt * 3);
    v.balanco = tr * (Math.sin(s * 1.13) + 0.6 * Math.sin(s * 2.31 + 1) + 0.4 * Math.sin(s * 4.7 + 2)); v.corpo.position.y += v.balanco * 0.0055; v.corpo.rotation.x = (v.incl || 0) + v.arfa + tr * 0.0016 * Math.sin(s * 1.9 + 0.7); v.corpo.rotation.z = v.rolagem + tr * 0.0024 * Math.sin(s * 1.37);
    const lig = !!v.motor, fr = [P.clamp(va * 3.6 / 120, 0, 1), lig ? 0.13 + 0.34 * Math.min(1, va / 13) + 0.05 * Math.max(0, v.acel) + 0.004 * Math.sin(s * 3) : 0, lig ? 0.62 : 0, lig ? 0.45 : 0]; v.agulhas.forEach((q, i) => { const a = -(Math.PI * 0.75 + fr[i] * Math.PI * 1.5); q.rotation.z += (a - q.rotation.z) * (dt > 0 ? Math.min(1, dt * 6) : 1); }); v.mMostra.emissiveIntensity = v.ligados ? 0.9 : lig ? 0.42 : 0.10;
    if (v.portaAb > 0) { v.portaAb = Math.max(0, v.portaAb - dt); const q = 1 - v.portaAb / 0.6; girar(v, ABRE * q * q * (3 - 2 * q)); }
    if (v.portaT > 0) { v.portaT = Math.max(0, v.portaT - dt); const q = Math.min(1, v.portaT / 0.62); girar(v, ABRE * q * (2 - q)); if (v.portaT <= 0) { v.g.updateMatrixWorld(); const p = V(0.93, 1, 0.2).applyMatrix4(v.g.matrixWorld); P.audio.tocar('carro_porta', { pos: p, vol: 0.8 }) || P.audio.tocar('porta_bate', { pos: p, vol: 0.4 }); } }
    if (P.camera) { const d = P.camera.position.distanceToSquared(v.g.position), perto = d < 26 * 26; if (d < 12) { U.rAnda.value.set(s, P.clamp(v.est * 0.13, -0.02, 0.02)); U.rLata.value.copy(v.cor); } v.dentro.visible = perto; v.longe.visible = !perto; }
  };
  // cores do ceu nos reflexos: chamado pelo clima a cada quadro
  K.clima = function (topo, horiz, chao, k) { U.rTopo.value.copy(topo).multiplyScalar(k); U.rHoriz.value.copy(horiz).multiplyScalar(k); U.rChao.value.copy(chao).multiplyScalar(k); U.rMata.value.copy(horiz).multiplyScalar(k * 0.055).lerp(c1.setRGB(0.010 * k, 0.018 * k, 0.007 * k), 0.6); };
  K.puro = m => { Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); return m; };
})(J.p2);
