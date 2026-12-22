// fora.js — o que existe do outro lado da porta da frente (Temporada 1, casa): varanda, fachada de tabuas, jardim, mata, ceu de
// tempestade e chuva. Sao as mesmas pecas do quintal do capitulo 4, montadas em volta da porta de verdade do mapa de dentro.
// J.fora.criar({ casa, cena }) -> { grupo, mostrar(v), visivel, degrau, X, Z, FZ, luz(p, cor, forca, alcance) }. Fica escondido ate mostrar(true).
J.fora = (() => {
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lim = (x, a, b) => Math.max(a, Math.min(b, x)), sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, PI = Math.PI, DESCE = 0.15; // (o piso da varanda fica na altura do piso de dentro)
  const pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  let texCeu = null, texLuar = null;

  // ---------- ceu: a pintura de tools/ceu (meia volta de horizonte; a outra metade e o espelho dela) ----------
  function ceu() {
    if (texCeu) return texCeu; texCeu = new THREE.Texture(); texCeu.encoding = THREE.sRGBEncoding; texCeu.wrapS = THREE.MirroredRepeatWrapping; texCeu.anisotropy = 4; const im = new Image(); im.onload = () => { texCeu.image = im; texCeu.needsUpdate = true; }; if (J.ceuTempestade) im.src = J.ceuTempestade; return texCeu;
  }
  function domo() { // cada anel fica na elevacao da linha dele na imagem: v = 1 - sqrt((e + 2) / 92)
    const NA = 36, NE = 14, p = [], u = [], ix = []; for (let j = 0; j <= NE; j++) { const q = j / NE, e = (q * q * 92 - 2) * PI / 180, y = Math.sin(e), r = Math.cos(e); for (let i = 0; i <= NA; i++) { const a = (i / NA * 2 - 1) * PI; p.push(Math.sin(a) * r, y, Math.cos(a) * r); u.push(a / PI + 0.5, q); } }
    for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
  }
  function luar() { // a claridade que entra pela porta aberta e cai no chao do hall
    return texLuar || (texLuar = J.textura(128, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h, borda = 0.05 + 0.30 * v, a = sv((1 - Math.abs(u)) / borda) * Math.pow(1 - v, 1.35) * sv(v / 0.02 + 0.4), k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.round(255 * a); im.data[k + 3] = 255; } g.putImageData(im, 0, 0); }));
  }

  // ---------- chuva: tudo na placa de video (a gota so sabe o lugar dela e o relogio) ----------
  function chuva(R, n, caixa) { // caixa: [x0, x1, z0, z1, altura]
    const pos = new Float32Array(n * 6), aq = new Float32Array(n * 6), uT = { value: 0 }, [x0, x1, z0, z1, H] = caixa; for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + Math.pow(R(), 1.3) * (z1 - z0), b = R() * H, v = 12 + R() * 4, L = 0.34 + R() * 0.30; pos.set([x, 0, z, x + 0.02, 0, z + 0.02], i * 6); aq.set([b, 0, v, b, L, v], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aq', new THREE.BufferAttribute(aq, 3)); const m = pronto(new THREE.LineBasicMaterial({ color: new THREE.Color(0.40, 0.50, 0.66), transparent: true, opacity: 0.13, depthWrite: false, fog: false }));
    m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'attribute vec3 aq;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.y = mod( aq.x - uT * aq.z, ${H.toFixed(1)} ) + aq.y;`); }; m.customProgramCacheKey = () => 'chuvaF' + H; const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 4; return { l, uT, m };
  }
  function goteira(R, n, x0, x1, z, y0) { // a agua que transborda da calha da varanda
    const pos = new Float32Array(n * 6), aq = new Float32Array(n * 6), uT = { value: 0 }; for (let i = 0; i < n; i++) { const x = x0 + (Math.floor(R() * 46) + R() * 0.2) / 46 * (x1 - x0), f = R() * 3, p = 0.62 + R() * 0.5; pos.set([x, 0, z, x, 0, z], i * 6); aq.set([f, 0, p, f, 0.022, p], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aq', new THREE.BufferAttribute(aq, 3)); const m = pronto(new THREE.LineBasicMaterial({ color: new THREE.Color(0.55, 0.68, 0.88), transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
    m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'attribute vec3 aq;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat q = min( mod( uT + aq.x, aq.z ) + aq.y, 0.79 );\ntransformed.y = max( 0.0, ${y0.toFixed(2)} - 4.7 * q * q );`); }; m.customProgramCacheKey = () => 'goteira'; const l = new THREE.LineSegments(g, m); l.frustumCulled = false; l.renderOrder = 4; return { l, uT, m };
  }
  function respingos(R, n, caixa) { // as gotas estourando no chao molhado
    const pos = new Float32Array(n * 3), aq = new Float32Array(n * 2), uT = { value: 0 }, [x0, x1, z0, z1] = caixa; for (let i = 0; i < n; i++) { pos.set([R(), 0.02, R()], i * 3); aq.set([R() * 10, 3.2 + R() * 2.4], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aq', new THREE.BufferAttribute(aq, 2)); const m = pronto(new THREE.PointsMaterial({ map: J.textura(32, 32, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); }), size: 0.05, color: new THREE.Color(0.30, 0.38, 0.52), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'attribute vec2 aq;\nuniform float uT;\nvarying float vR;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat qk = uT * aq.y + aq.x, qf = floor( qk ), qd = qk - qf; vec2 qr = fract( sin( vec2( qf * 12.9898 + aq.x * 78.233, qf * 39.346 + aq.x * 11.135 ) ) * 43758.5453 ); transformed.x = ${x0.toFixed(1)} + qr.x * ${(x1 - x0).toFixed(1)}; transformed.z = ${z0.toFixed(1)} + qr.y * ${(z1 - z0).toFixed(1)}; transformed.y += 0.05 * qd * ( 1.0 - qd ); vR = ( 1.0 - qd ) * ( 1.0 - qd );`); sh.fragmentShader = 'varying float vR;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vR;'); }; m.customProgramCacheKey = () => 'respingo'; const l = new THREE.Points(g, m); l.frustumCulled = false; l.renderOrder = 4; return { l, uT, m };
  }

  function criar(h) {
    const { casa, cena } = h, E = J.ext, porta = casa.saida, R = J.rng(904), HX = 18, CW = 36, X = porta.x, Z = porta.z, FZ = Z + 0.42, NIVEL = E.nivel ? E.nivel() : 2, g = new THREE.Group(); g.name = 'fora'; g.position.set(X - HX, -DESCE, 0); g.visible = false; cena.add(g); if (E.semear) E.semear(4);
    const frente = E.casa(g, { CW, CD: FZ, HX: HX, soFrente: true, vao: { w: 1.66, y0: 0.15, y1: 2.42 } }); frente.globo.material.color.setRGB(0.030, 0.028, 0.026); frente.globo.material.userData.corLin = true;
    // chao: gramado encharcado, caminho de barro ate o portao e pocas
    const M = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9 }, o)), ruido = (x, z) => Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) * 0.5 + Math.sin(z * 0.27 + x * 0.11) * 0.35 + Math.sin((x + z) * 0.9) * 0.15;
    const grama = J.hd && J.hd.marcar ? J.hd.marcar(J.textura(256, 256, (c, w, hh) => { c.fillStyle = '#1c2a16'; c.fillRect(0, 0, w, hh); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${40 + R() * 40},${70 + R() * 50},${30 + R() * 20},.5)`; c.fillRect(R() * w, R() * hh, 1, 3 + R() * 4); } }), 'grama') : null;
    E.chao(g, HX - 26, FZ, HX + 26, FZ + 34, (x, z) => { const v = 0.84 + ruido(x, z) * 0.16, t = Math.min(1, Math.max(0, 1 - Math.abs(x - HX) / 2.2) * 1.4), um = 1 - 0.28 * lim(1 - (z - FZ) / 3, 0, 1); return [(v * (1 - t) + 0.68 * t) * um, (v * (1 - t) + 0.50 * t) * um, (v * (1 - t) + 0.38 * t) * um]; }, M({ map: grama, roughness: 0.92 }));
    E.pocas(g, [[HX + 0.35, FZ + 4.3, 0.42, 0.016], [HX - 0.55, FZ + 6.4, 0.5, 0.016], [HX + 0.5, FZ + 9.2, 0.46, 0.016], [HX - 0.3, FZ + 13, 0.5, 0.016], [HX + 2.9, FZ + 5.6, 0.36, 0.016], [HX - 3.2, FZ + 8.1, 0.44, 0.016]]);
    // canteiros encostados na fachada, arbustos, arvores e capim (deixando livre a frente da porta)
    const L = E.Lotes(g), mt = M({ map: E.tex.terra(), roughness: 0.95 }), tj = M({ map: E.tex.tijolo(), roughness: 0.95 }), pl = []; [[5.5, 13.4], [22.6, 30.5]].forEach(([a, b]) => { const z0 = FZ + 0.05, z1 = FZ + 1.35; L.caixa(mt, b - a, 0.06, z1 - z0, (a + b) / 2, 0.03, (z0 + z1) / 2, null, 0, 1.6); L.caixa(tj, b - a + 0.1, 0.12, 0.1, (a + b) / 2, 0.06, z1 + 0.05, null, 0, 0.9); [a - 0.05, b + 0.05].forEach(x => L.caixa(tj, 0.1, 0.12, z1 - z0, x, 0.06, (z0 + z1) / 2, null, 0, 0.9)); const seq = ['hortensiaAzul', 'roseira', 'hortensiaRosa', 'margarida', 'roseira', 'hortensiaAzul', 'margarida', 'hortensiaRosa']; let i = Math.floor(R() * 4); for (let x = a + 0.55; x < b - 0.3; x += 0.85 + R() * 0.3) { const tipo = seq[i++ % seq.length]; pl.push({ tipo, x, z: FZ + 0.62 + (R() - 0.5) * 0.3, ry: R() * 6.28, s: 0.85 + R() * 0.3, y: 0.05 }); } }); L.fim();
    [[HX - 6.4, FZ + 5.2], [HX + 6.8, FZ + 4.4], [HX + 8.6, FZ + 9.5], [HX - 9.2, FZ + 10.6]].forEach(([x, z]) => pl.push({ tipo: 'arbusto', x, z, ry: R() * 6.28, s: 0.92 + R() * 0.2 })); E.plantas(g, pl);
    const arv = [[-11.5, 6.5, 'media'], [12.2, 7.4, 'grande'], [-15.5, 12.5, 'grande'], [16.8, 13.8, 'media'], [-8.4, 17.5, 'laranjeira'], [9.6, 19.2, 'seca'], [-19, 21, 'pinus'], [20.5, 22.5, 'araucaria'], [-12.6, 26.5, 'media'], [13.4, 28, 'grande'], [-5.8, 31, 'pinus'], [6.4, 32, 'media']]; E.arvores(g, arv.slice(0, [6, 8, 12, 12][NIVEL]).map(([x, z, tipo], i) => ({ tipo, x: HX + x, z: FZ + z, ry: R() * 6.28, s: 0.9 + R() * 0.35, var: i % 2 })));
    const N = [500, 1300, 2600, 4200][NIVEL], pts = []; for (let k = 0; pts.length < N && k < N * 5; k++) { const x = HX + (R() - 0.5) * 24, z = FZ + 0.3 + Math.pow(R(), 1.25) * 21; if (Math.abs(x - HX) < 4.4 && z < FZ + 3.25 || Math.abs(x - HX) < 1.15 + 0.35 * Math.sin(z * 1.7) || z < FZ + 1.5 && x > 5.3 && x < 30.7) continue; const seco = R() < 0.12, c = seco ? [0.95 + R() * 0.1, 0.88 + R() * 0.1, 0.55 + R() * 0.1] : [0.62 + R() * 0.3, 0.72 + R() * 0.25, 0.55 + R() * 0.25]; pts.push({ x, z, ry: R() * 6.28, s: 0.8 + R() * 0.5, sy: 0.6 + R() * 0.7, c }); } E.gramado(g, pts, []);
    // ceu, chuva, respingos e a luz do poste la longe
    const mCeu = pronto(new THREE.MeshBasicMaterial({ map: ceu(), side: THREE.DoubleSide, fog: false, depthWrite: false })), dome = new THREE.Mesh(domo(), mCeu); dome.scale.setScalar(34); // (anda com a camera: fica sempre no fundo, dentro do alcance dela)
    dome.position.set(HX, 1.5, FZ); dome.frustumCulled = false; dome.renderOrder = -5; g.add(dome);
    const poste = J.halo ? J.halo(0xffb868, 1.5) : null; if (poste) { poste.position.set(HX + 3, 6.0, FZ + 33); poste.material.fog = false; g.add(poste); }
    const Ch = [chuva(R, [260, 640, 1200, 1800][NIVEL], [HX - 10, HX + 10, FZ + 3.15, FZ + 21, 8.5]), goteira(R, [40, 70, 110, 150][NIVEL], HX - 4.3, HX + 4.3, FZ + 3.09, 2.92), respingos(R, [60, 130, 240, 340][NIVEL], [HX - 7, HX + 7, FZ + 3.2, FZ + 14])]; Ch.forEach(c => g.add(c.l));
    // bruma da chuva: cortinas largas e transparentes no jardim (vista de dentro da casa, a porta aberta vira um retangulo azul claro)
    const tB = J.textura(256, 128, (c, w, hh) => { const im = c.createImageData(w, hh); for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const u = x / w, v = 1 - y / hh, a = sv(Math.min(u, 1 - u) / 0.22) * sv(v / 0.05 + 0.45) * Math.pow(1 - v, 1.7) * (0.80 + 0.20 * Math.sin(u * 21 + Math.sin(v * 9) * 1.6) * Math.sin(u * 8.3 + 1)), k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.round(255 * lim(a, 0, 1)); im.data[k + 3] = 255; } c.putImageData(im, 0, 0); });
    const mB = pronto(new THREE.MeshBasicMaterial({ map: tB, color: new THREE.Color(0.030, 0.046, 0.078), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); [[7, 22, 3.4], [13, 34, 5], [21, 50, 7]].forEach(([dz, w, a], i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, a), mB); q.position.set(HX + (i - 1) * 1.5, a / 2 - 0.05, FZ + dz); q.rotation.y = PI; q.renderOrder = 2; g.add(q); const q2 = new THREE.Mesh(q.geometry, mB); q2.position.copy(q.position); q2.renderOrder = 2; g.add(q2); });
    // a claridade da porta no chao do hall
    const mL = pronto(new THREE.MeshBasicMaterial({ map: luar(), color: new THREE.Color(0.16, 0.24, 0.42), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })), qL = new THREE.BufferGeometry(); const faixa = new THREE.Mesh(qL, mL); faixa.position.set(X, 0.035, Z); faixa.renderOrder = 3; faixa.visible = false; cena.add(faixa);
    { // trapezio em fatias (com dois triangulos so, a textura torce)
      const p = [], u = [], ix = [], n = 12; for (let i = 0; i <= n; i++) { const v = i / n, w = 0.78 + 0.80 * v, z = -0.16 - 5.2 * v; for (let j = 0; j <= 4; j++) { p.push((j / 2 - 1) * w, 0, z); u.push(j / 4, 1 - v); } } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } qL.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); qL.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); qL.setIndex(ix); }

    // ---------- luz: a lampada da saida (ja existe no mapa) vira a claridade da noite la fora ----------
    const LS = casa.luzSaida, antes = LS ? { p: LS.position.clone(), i: LS.intensity, d: LS.distance } : null, AZUL = 0x9ab8f0, luz = { p: V3(X, 4.6, FZ + 6.8), cor: AZUL, i: 1.7, d: 15 }; let visivel = false, aquece = 2, brilho = 0, tempo = 0;
    const O = {
      grupo: g, X, Z, FZ, frente, dome, chuva: Ch, faixa, get visivel() { return visivel; }, chaoY: (z) => z > FZ + 2.75 ? -DESCE : 0,
      luz(p, cor, forca, alcance) { if (p) luz.p.set(X + p[0], p[1], FZ + p[2]); if (cor !== undefined && cor !== null) luz.cor = cor; if (forca !== undefined) luz.i = forca; if (alcance) luz.d = alcance; }, luzPadrao() { luz.p.set(X, 4.6, FZ + 6.8); luz.cor = AZUL; luz.i = 1.7; luz.d = 15; },
      mostrar(v) { v = !!v; if (v === visivel) return; visivel = v; g.visible = faixa.visible = v; if (casa.chaoFora) casa.chaoFora.visible = !v; if (LS) { if (v) { casa.saida.corAberta = luz.cor; } else { casa.saida.corAberta = 0; LS.position.copy(antes.p); LS.intensity = antes.i; LS.distance = antes.d; } } },
      atualizar(t, dt, cam) {
        tempo += Math.min(0.1, dt);
        if (aquece > 0 && !visivel) { // os dois primeiros quadros do capitulo desenham tudo uma vez (escondido): na hora da fuga nada engasga
          if (aquece === 2) { g.visible = true; g.traverse(o => { if (o.frustumCulled) { o.userData._fc = 1; o.frustumCulled = false; } }); } if (--aquece === 0) { g.visible = false; g.traverse(o => { if (o.userData._fc) { o.frustumCulled = true; delete o.userData._fc; } }); } return;
        }
        if (!visivel) return; const c0 = cam && cam.position; g.visible = !c0 || c0.z > Z - 0.5 || c0.y > 0.2 && c0.z > 4 && c0.x > 12.5 && c0.x < 23.5; faixa.visible = g.visible; if (!g.visible) return; // (do porao e dos quartos nao da para ver a porta)
        if (c0) { dome.position.set(c0.x - g.position.x, c0.y - g.position.y, c0.z); dome.scale.setScalar((cam.far || 38) * 0.93); }
        if (E.vento) E.vento.value = t; Ch.forEach(c => { c.uT.value = tempo; }); const c = casa.clarao || 0; brilho += (c - brilho) * Math.min(1, dt * (c > brilho ? 60 : 14)); const k = 1 + 4.2 * brilho; mCeu.color.setScalar(k); Ch[0].m.opacity = 0.13 + 0.45 * brilho; mB.color.setRGB(0.030 * k, 0.046 * k, 0.078 * k); mL.color.setRGB(0.13 * (1 + 1.4 * brilho), 0.20 * (1 + 1.4 * brilho), 0.36 * (1 + 1.2 * brilho));
        if (LS) { LS.position.copy(luz.p); LS.distance = luz.d; LS.intensity = luz.i * (1 + 2.6 * brilho); casa.saida.corAberta = luz.cor; }
      },
      descartar() { O.mostrar(false); cena.remove(g); cena.remove(faixa); g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry) o.geometry.dispose(); }); Ch.forEach(c => { c.l.geometry.dispose(); c.m.dispose(); }); qL.dispose(); mL.dispose(); mCeu.dispose(); mB.dispose(); tB.dispose(); const i = casa.dinamicos ? casa.dinamicos.indexOf(O) : -1; if (i >= 0) casa.dinamicos.splice(i, 1); }
    };
    if (casa.dinamicos) casa.dinamicos.push(O); if (J.corrigirCores) J.corrigirCores(g); return O;
  }
  return { criar, ceu, domo };
})();
