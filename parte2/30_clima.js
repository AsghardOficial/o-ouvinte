// parte2/clima.js — ceu (gradiente, sol, lua, estrelas, nuvens), luz do sol/lua com sombra, neblina,
// chuva, tempestade com relampagos, vento nas arvores e vidro molhado. A hora do jogo decide as cores.
(function (P) {
  const C = P.clima = { hora: 10.5, tempo: 'limpo', alvo: null, mistura: 0, relampago: 0, proxRaio: 6, vento: 0.3 };
  // quadros-chave do dia: [hora, topo, horizonte, neblina, corSol, intSol, hemiCeu, hemiChao, intHemi, estrelas, exposicao]
  const QUADROS = [
    [0, '#0b1228', '#1d2a44', '#18233a', '#8ea6dc', 0.3, '#3a4e7c', '#0a0c10', 0.26, 1, 1.3],
    [4.6, '#0c1329', '#202c46', '#1a253c', '#8ea6dc', 0.26, '#3a4e7c', '#0a0c10', 0.24, 1, 1.3],
    [5.6, '#2c3864', '#d88a62', '#6c5c66', '#ff9a60', 0.6, '#6a7898', '#2a2418', 0.32, 0.3, 1.1],
    [6.6, '#4a72a8', '#e8b890', '#a8a4a0', '#ffd0a0', 1.6, '#9ab0d0', '#5e5440', 0.5, 0, 1.0],
    [8.5, '#4f7fba', '#bccbd6', '#a9b6be', '#fff2dc', 2.5, '#a8c0e0', '#8a7d66', 0.62, 0, 0.95],
    [12.5, '#467ab8', '#c4d2dc', '#b6c2cc', '#fffaf0', 2.9, '#b0c8e8', '#968a72', 0.68, 0, 0.92],
    [16, '#527cb0', '#e0c8a0', '#bcb4a8', '#ffe0b0', 2.3, '#b0bcd0', '#8a7a5e', 0.6, 0, 0.95],
    [17.5, '#46588c', '#f0a060', '#a88070', '#ff9a50', 1.6, '#9a90a8', '#6a5240', 0.5, 0, 1.0],
    [18.3, '#2c3460', '#f47a3a', '#8a5040', '#ff7234', 0.75, '#6a6888', '#3c261a', 0.38, 0.05, 1.08],
    [18.9, '#141c42', '#5a4048', '#2c2a3c', '#ff6430', 0.3, '#46486c', '#141014', 0.26, 0.12, 1.15],
    [19.6, '#0e1838', '#2e3a60', '#1e2842', '#8ea6dc', 0.22, '#34466e', '#0c0e12', 0.24, 0.6, 1.25],
    [21, '#0b1228', '#1d2a44', '#18233a', '#8ea6dc', 0.3, '#3a4e7c', '#0a0c10', 0.26, 1, 1.3],
    [24, '#0b1228', '#1d2a44', '#18233a', '#8ea6dc', 0.3, '#3a4e7c', '#0a0c10', 0.26, 1, 1.3]
  ];
  // tempo: multiplicadores e neblina
  const TEMPOS = {
    limpo: { nuvem: 0.3, sol: 1, hemi: 1, neb: 0.00078, cinza: 0, chuva: 0, vento: 0.25 },
    nublado: { nuvem: 0.85, sol: 0.3, hemi: 1.05, neb: 0.0014, cinza: 0.55, chuva: 0, vento: 0.45 },
    neblina: { nuvem: 0.9, sol: 0.22, hemi: 1.1, neb: 0.028, cinza: 0.75, chuva: 0, vento: 0.1, nebCor: '#9aa0a2' },
    chuva: { nuvem: 1, sol: 0.12, hemi: 0.9, neb: 0.006, cinza: 0.75, chuva: 0.6, vento: 0.7 },
    tempestade: { nuvem: 1, sol: 0.05, hemi: 0.75, neb: 0.008, cinza: 0.85, chuva: 1, vento: 1.2, raios: true },
    depois: { nuvem: 0.7, sol: 0.45, hemi: 1.05, neb: 0.012, cinza: 0.5, chuva: 0, vento: 0.35, nebCor: '#a8aeb0' }
  };
  C.TEMPOS = TEMPOS;
  const cor = h => new THREE.Color(h).convertSRGBToLinear();
  const QC = QUADROS.map(q => ({ h: q[0], topo: cor(q[1]), horiz: cor(q[2]), neb: cor(q[3]), sol: cor(q[4]), iSol: q[5], hemiC: cor(q[6]), hemiT: cor(q[7]), iHemi: q[8], estrelas: q[9], exp: q[10] }));

  let ceu, uCeu, sol, hemi, chuva, uChuva, cena, matArvores = [];
  const tmp = { topo: new THREE.Color(), horiz: new THREE.Color(), neb: new THREE.Color(), sol: new THREE.Color(), hemiC: new THREE.Color(), hemiT: new THREE.Color() };

  C.criar = function (sc, qualidade) {
    cena = sc;
    // ---------- ceu ----------
    uCeu = {
      topo: { value: new THREE.Color() }, horiz: { value: new THREE.Color() }, baixo: { value: new THREE.Color() },
      solDir: { value: new THREE.Vector3(0, 1, 0) }, solReal: { value: new THREE.Vector3(0, 1, 0) }, crepCor: { value: new THREE.Color() }, solCor: { value: new THREE.Color() }, luaDir: { value: new THREE.Vector3(0, 1, 0) },
      estrelas: { value: 0 }, noiteK: { value: 0 }, nuvens: { value: 0.2 }, tempo: { value: 0 }, flash: { value: 0 }, cinza: { value: 0 }
    };
    const mCeu = new THREE.ShaderMaterial({
      uniforms: uCeu, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }',
      fragmentShader: `
        uniform vec3 topo, horiz, baixo, solCor, solDir, solReal, crepCor, luaDir; uniform float estrelas, noiteK, nuvens, tempo, flash, cinza; varying vec3 vDir;
        float h21(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p+23.45); return fract(p.x*p.y); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=0.5; } return s; }
        void main(){
          vec3 d = normalize(vDir); float y = d.y;
          vec3 sd = normalize(solReal); float crep = smoothstep(0.5, 0.0, sd.y) * smoothstep(-0.3, -0.02, sd.y) * (1.0 - cinza * 0.8);
          float baixoSol = smoothstep(0.42, 0.0, sd.y) * (1.0 - noiteK) * (1.0 - cinza * 0.8);
          vec2 hd = normalize(d.xz + vec2(1e-4)), hs = normalize(sd.xz + vec2(1e-4));
          float lado = pow(max(dot(hd, hs), 0.0), 3.0);
          // no crepusculo a faixa clara do horizonte fica fina e o alto do ceu azul fundo (sem virar roxo)
          float gy = pow(clamp(y,0.0,1.0), mix(0.55, 0.3, crep));
          vec3 meio = mix(horiz, topo, 0.5); meio = mix(meio, vec3(dot(meio, vec3(0.3,0.5,0.2))), crep * 0.6);
          vec3 c = gy < 0.5 ? mix(horiz, meio, gy * 2.0) : mix(meio, topo, gy * 2.0 - 1.0);
          c = mix(c, baixo, smoothstep(0.02, -0.12, y));
          float s = max(dot(d, normalize(solDir)), 0.0);
          c += solCor * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.25 + pow(s, 3.0) * 0.08) * (1.0 - cinza * 0.85);
          // brilho do por do sol espalhado no horizonte do lado do sol (continua um pouco depois que o sol some)
          c += crepCor * (lado * 0.85 + 0.08) * exp(-max(y, 0.0) * mix(7.0, 11.0, crep)) * crep * (1.0 - cinza * 0.8) * 0.75;
          c = mix(c, c * vec3(0.86, 0.92, 1.08), crep * (1.0 - lado) * 0.35);
          // estrelas e lua
          if (estrelas > 0.01 && y > 0.0) {
            vec2 g = d.xz / (y + 0.25) * 160.0; float e = h21(floor(g)); float br = smoothstep(0.996, 1.0, e) * (0.5 + 0.5*sin(tempo*2.0 + e*90.0));
            c += vec3(br) * estrelas * smoothstep(0.0, 0.2, y) * (1.0 - nuvens);
            float l = dot(d, normalize(luaDir)); c += vec3(0.85,0.88,0.95) * smoothstep(0.9993, 0.9996, l) * estrelas * (1.0 - nuvens*0.8);
            c += vec3(0.25,0.3,0.4) * pow(max(l,0.0), 60.0) * 0.4 * estrelas;
          }
          // nuvens (camada plana projetada): de dia brancas, no por do sol com a barriga acesa, de noite azuladas com a borda clara da lua
          if (y > -0.02) {
            vec2 uv = d.xz / (y + 0.12) * 1.6 + vec2(tempo*0.006, tempo*0.002);
            float n = fbm(uv); float cob = smoothstep(1.0 - nuvens, 1.0 - nuvens + 0.35, n + nuvens*0.25);
            vec2 rumo = normalize(solDir.xz + vec2(1e-4)) * 0.09;
            float borda = clamp((n - fbm(uv + rumo)) * 5.0 + 0.45, 0.0, 1.0);
            vec3 cDia = horiz * 1.1 + solCor * 0.03 * borda;
            vec3 cPor = mix(mix(topo, horiz, 0.45) * 0.55, solCor * 0.85 + horiz * 0.35, clamp(borda * 0.85 + pow(s, 2.0) * 0.7, 0.0, 1.0));
            vec3 cNoite = mix(horiz * 0.62, horiz * 1.45 + vec3(0.012, 0.016, 0.026), borda);
            vec3 cn = mix(mix(cDia, cPor, baixoSol), cNoite, noiteK);
            c = mix(c, cn, cob * smoothstep(-0.02, 0.15, y) * 0.92);
          }
          c += vec3(0.6,0.65,0.8) * flash;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`
    });
    ceu = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), mCeu); ceu.renderOrder = J.leve ? 9 : -10; ceu.frustumCulled = false; sc.add(ceu);
    // ---------- luz do sol/lua (com sombra sobre a torre) ----------
    sol = new THREE.DirectionalLight(0xffffff, 1); sol.castShadow = true;
    const tam = qualidade === 'baixa' ? 1024 : 2048; sol.shadow.mapSize.set(tam, tam);
    const sc2 = sol.shadow.camera; sc2.left = -26; sc2.right = 26; sc2.top = 26; sc2.bottom = -26; sc2.near = 1; sc2.far = 140;
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
    sol.target.position.set(1, 5, 1); sc.add(sol, sol.target);
    hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.5); sc.add(hemi);
    sc.fog = new THREE.FogExp2(0x888888, 0.001); sc.fog._lin = true;
    // ---------- chuva (linhas animadas na placa de video) ----------
    const N = qualidade === 'baixa' ? 2500 : 6000, pos = new Float32Array(N * 6), ponta = new Float32Array(N * 2), r = P.rng(31);
    for (let i = 0; i < N; i++) { const x = r() * 44, y = r() * 26, z = r() * 44; pos.set([x, y, z, x, y, z], i * 6); ponta[i * 2] = 0; ponta[i * 2 + 1] = 1; }
    const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gC.setAttribute('ponta', new THREE.BufferAttribute(ponta, 1));
    uChuva = { tempo: { value: 0 }, cam: { value: new THREE.Vector3() }, forca: { value: 0 }, vento: { value: new THREE.Vector2(0.15, 0.05) }, cor: { value: new THREE.Color(0x9aa6b0) } };
    chuva = new THREE.LineSegments(gC, new THREE.ShaderMaterial({
      uniforms: uChuva, transparent: true, depthWrite: false, fog: false,
      vertexShader: `
        attribute float ponta; uniform float tempo, forca; uniform vec3 cam; uniform vec2 vento; varying float vA;
        void main(){
          vec3 p = position; float B = 44.0, H = 26.0;
          float vel = 13.0 + fract(p.x*7.13)*4.0;
          p.y = cam.y + H*0.5 - mod(p.y + tempo*vel, H);
          p.x = cam.x + mod(p.x - cam.x + B*0.5 + tempo*vento.x*vel, B) - B*0.5;
          p.z = cam.z + mod(p.z - cam.z + B*0.5 + tempo*vento.y*vel, B) - B*0.5;
          vec3 dir = normalize(vec3(vento.x, -1.0, vento.y));
          p -= dir * ponta * (0.45 + fract(p.z*3.1)*0.3);
          float dentro = step(abs(p.x), 4.6) * step(abs(p.z - 0.2), 4.8) * step(p.y, 12.9);
          float alcance = step(fract(position.x*13.7+position.z*7.1), forca);
          vA = (1.0 - dentro) * alcance * (0.35 + 0.3*ponta);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: 'uniform vec3 cor; varying float vA; void main(){ if (vA < 0.01) discard; gl_FragColor = vec4(cor, vA); }'
    }));
    chuva.frustumCulled = false; chuva.visible = false; sc.add(chuva);
    // vidro molhado: textura de gotas escorrendo
    C.texGotas = P.tex('gotas', 256, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = Math.random() * h, rr = 1 + Math.random() * 3.5; g.fillStyle = `rgba(220,230,240,${0.25 + Math.random() * 0.4})`; g.beginPath(); g.ellipse(x, y, rr, rr * 1.3, 0, 0, 7); g.fill(); if (Math.random() < 0.3) { g.fillStyle = 'rgba(220,230,240,.18)'; g.fillRect(x - 0.7, y - 40 - Math.random() * 80, 1.4, 40 + Math.random() * 80); } }
    }, null);
    C.texGotas.encoding = THREE.LinearEncoding;
    C.definir(10.5, 'limpo', 0);
  };
  C.arvores = mat => { matArvores.push(mat); };
  // muda hora e tempo (com transicao em 'seg' segundos)
  C.definir = function (hora, tempo, seg) {
    if (seg) { C.trans = { de: { hora: C.hora, tempo: C.tempo, k: C.misturaAtual ? Object.assign({}, C.misturaAtual) : null }, para: { hora, tempo }, t: 0, dur: seg }; }
    else { C.trans = null; C.hora = hora; C.tempo = tempo; C.misturaAtual = Object.assign({}, TEMPOS[tempo]); }
  };
  function quadro(h) {
    h = ((h % 24) + 24) % 24;
    let i = 0; while (i < QC.length - 2 && QC[i + 1].h <= h) i++;
    const a = QC[i], b = QC[i + 1], k = (h - a.h) / Math.max(0.0001, b.h - a.h);
    tmp.topo.copy(a.topo).lerp(b.topo, k); tmp.horiz.copy(a.horiz).lerp(b.horiz, k); tmp.neb.copy(a.neb).lerp(b.neb, k); tmp.sol.copy(a.sol).lerp(b.sol, k);
    tmp.hemiC.copy(a.hemiC).lerp(b.hemiC, k); tmp.hemiT.copy(a.hemiT).lerp(b.hemiT, k);
    return { iSol: P.lerp(a.iSol, b.iSol, k), iHemi: P.lerp(a.iHemi, b.iHemi, k), estrelas: P.lerp(a.estrelas, b.estrelas, k), exp: P.lerp(a.exp, b.exp, k) };
  }
  const cinzaC = new THREE.Color(), nebW = new THREE.Color(), chaoC = new THREE.Color(); const quente = new THREE.Color(0xffc488).convertSRGBToLinear(), frio = new THREE.Color(0x8fb0e6).convertSRGBToLinear();
  const solDir = new THREE.Vector3(), luaDir = new THREE.Vector3();
  C.atualizar = function (dt, t, cam, renderer) {
    // transicao suave de hora/tempo
    if (C.trans) {
      const T = C.trans; T.t += dt; const k = P.suave(T.t / T.dur);
      let dh = T.para.hora - T.de.hora; if (dh < -12) dh += 24; if (dh > 12) dh -= 24;
      C.hora = (T.de.hora + dh * k + 24) % 24;
      const A = TEMPOS[T.de.tempo], B = TEMPOS[T.para.tempo]; C.misturaAtual = {};
      for (const key of ['nuvem', 'sol', 'hemi', 'neb', 'cinza', 'chuva', 'vento']) C.misturaAtual[key] = P.lerp(A[key], B[key], k);
      C.misturaAtual.nebCor = k > 0.5 ? B.nebCor : A.nebCor; C.misturaAtual.raios = k > 0.5 ? B.raios : A.raios;
      if (T.t >= T.dur) { C.tempo = T.para.tempo; C.trans = null; }
    }
    const W = C.misturaAtual || TEMPOS[C.tempo];
    const q = quadro(C.hora);
    // sol: nasce no leste (+x) as 6h, poe no oeste as 18h30
    const ang = (C.hora - 6.1) / 12.4 * Math.PI, alt = Math.sin(ang);
    solDir.set(Math.cos(ang), Math.max(-0.3, alt) * 0.9 + 0.05, -0.35).normalize();
    luaDir.set(-Math.cos(ang) * 0.6, 0.55, 0.5).normalize();
    const noite = alt < 0.02;
    // cinza do tempo fechado puxa tudo para um cinza da mesma luminosidade
    const cinzento = (c, k) => { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; cinzaC.setRGB(l, l, l * 1.03); return c.lerp(cinzaC, k); };
    cinzento(tmp.topo, W.cinza); cinzento(tmp.horiz, W.cinza * 0.9); cinzento(tmp.neb, W.cinza);
    if (W.nebCor) { nebW.set(W.nebCor).convertSRGBToLinear(); const l = (tmp.neb.r + tmp.neb.g + tmp.neb.b) / 3, lw = (nebW.r + nebW.g + nebW.b) / 3; nebW.multiplyScalar(Math.min(1.3, l / Math.max(0.001, lw))); tmp.neb.lerp(nebW, Math.min(1, W.neb * 30)); tmp.horiz.lerp(tmp.neb, Math.min(1, W.neb * 30)); }
    // escurece o ceu com nuvem de chuva
    const esc = 1 - W.chuva * 0.45; tmp.topo.multiplyScalar(esc); tmp.horiz.multiplyScalar(esc); tmp.neb.multiplyScalar(esc);
    // relampago
    C.relampago = Math.max(0, C.relampago - dt * 7);
    if (W.raios) { C.proxRaio -= dt; if (C.proxRaio <= 0) { C.raio(); C.proxRaio = 5 + Math.random() * 12; } }
    const fl = C.relampago > 0 ? (C.relampago > 0.6 || (C.relampago > 0.25 && C.relampago < 0.4) ? 1 : 0.3) * C.relampago : 0;
    uCeu.topo.value.copy(tmp.topo); uCeu.horiz.value.copy(tmp.horiz); uCeu.baixo.value.copy(tmp.neb);
    uCeu.solDir.value.copy(noite ? luaDir : solDir); uCeu.solReal.value.copy(solDir); uCeu.crepCor.value.copy(tmp.sol); uCeu.solCor.value.copy(tmp.sol).multiplyScalar(noite ? 0.15 : 1);
    uCeu.luaDir.value.copy(luaDir); uCeu.estrelas.value = q.estrelas * (1 - W.nuvem * 0.9); uCeu.noiteK.value = q.estrelas; uCeu.nuvens.value = W.nuvem; uCeu.tempo.value = t; uCeu.flash.value = fl * 0.8; uCeu.cinza.value = W.cinza;
    ceu.position.copy(cam.position);
    // luz principal: sol de dia, lua de noite (sombra acompanha a torre)
    const dirL = noite ? luaDir : solDir;
    sol.position.set(1 + dirL.x * 60, 5 + dirL.y * 60, 1 + dirL.z * 60);
    sol.color.copy(tmp.sol); sol.intensity = q.iSol * W.sol * (noite ? 0.9 : 1) + fl * 2.5;
    hemi.color.copy(tmp.hemiC); hemi.groundColor.copy(tmp.hemiT); if (!noite) hemi.groundColor.multiplyScalar(P.lerp(0.6, 1, Math.min(1, W.sol))); hemi.intensity = q.iHemi * W.hemi + fl * 1.8;
    cena.fog.color.copy(tmp.neb); cena.fog.density = W.neb * (noite ? 2.3 : 1);
    // a vista acostuma: de dia, dentro da torre ou da caminhonete, clareia um pouco (e volta devagar ao sair)
    const cp = cam.position, dentro = (cp.y > 6 && cp.y < 8.7 && Math.abs(cp.x) < 4 && Math.abs(cp.z) < 3) || (cp.y > 9.2 && cp.y < 11.9 && Math.abs(cp.x) < 3 && Math.abs(cp.z) < 3) || (P.atores ? P.atores.veiculos.some(v => v.g.visible && cp.distanceToSquared(v.g.position) < 6.5 && cp.y - v.g.position.y < 2.04) : false);
    const luzDia = noite ? 0 : P.clamp(q.iSol * (0.35 + 0.65 * W.sol) / 2, 0, 1), alvoO = 1 + (dentro ? 0.30 : 0) * luzDia; C.olho = (C.olho || 1) + (alvoO - (C.olho || 1)) * (1 - Math.exp(-dt * 0.9));
    if (renderer) renderer.toneMappingExposure = q.exp * (P.cfgBrilho || 1) * C.olho;
    if (P.pk) { const kc = q.iSol * W.sol * (noite ? 0.10 : 0.30) + q.iHemi * W.hemi * 0.45 + fl * 0.6; chaoC.setRGB(0.105 * kc, 0.078 * kc, 0.042 * kc); P.pk.clima(tmp.topo, tmp.horiz, chaoC, 1 + fl * 2); }
    // chuva
    const fc = W.chuva; chuva.visible = fc > 0.02;
    uChuva.tempo.value = t; uChuva.cam.value.copy(cam.position); uChuva.forca.value = fc; uChuva.vento.value.set(0.12 + W.vento * 0.18, 0.04 + W.vento * 0.08);
    uChuva.cor.value.setRGB(0.35, 0.38, 0.42).multiplyScalar(noite ? 0.5 + fl * 2 : 1.3);
    // vento nas arvores e vidro molhado
    C.vento = W.vento; matArvores.forEach(m => { if (m.userData.u) { m.userData.u.tempo.value = t; m.userData.u.vento.value = W.vento; } });
    const molhado = fc > 0.05;
    if (P.torre && P.torre.M && C._molhado !== molhado) {
      C._molhado = molhado; const mv = P.torre.M.vidro;
      mv.map = molhado ? C.texGotas : null; mv.opacity = molhado ? 0.26 : 0.08; mv.needsUpdate = true;
    }
    if (molhado) C.texGotas.offset.y = (C.texGotas.offset.y + dt * 0.02) % 1;
    C.ehNoite = noite || C.hora > 19.2 || C.hora < 5.4;
    if (P.torre && P.torre.preench) { const dia = Math.max(0, q.iSol * W.sol / 2.9) * 0.75 + q.iHemi * W.hemi * 0.25 + fl * 0.8; const Lc = P.torre.luzes && P.torre.luzes.cabine, ric = Lc && Lc.int ? Lc.luz.intensity / Lc.int * 0.42 : 0;
      // farol alto entrando pelas janelas (ultima noite): o teto perto delas acende e devolve luz para dentro
      const vr = P.torre.rebate, rb = vr && vr.ligados && vr.g.visible ? 1 : 0; if (rb !== C._rb) { C._rb = rb; P.torre.preench[2].position.set(rb ? 2.1 : 0, P.torre.Y2 + (rb ? 2.2 : 2.1), rb ? 2.35 : 0); }
      P.torre.preench.forEach((l, i) => { const r = i === 2 ? ric + rb * 0.36 : i ? 0 : rb * 0.2, lua = i === 2 && !rb && P.torre.luar || 0; l.intensity = dia * (i === 2 ? 1.1 : 0.8) + r; l.color.copy(tmp.hemiC).lerp(tmp.sol, 0.4); if (r > 0) l.color.lerp(quente, r / (r + dia + 1e-3)); if (lua) { l.intensity += lua; l.color.lerp(frio, 0.8); } }); }
    C.flash = fl;
    return q;
  };
  // relampago: clarao duplo e trovao depois (o atraso depende da distancia)
  C.raio = function (perto) {
    C.relampago = 1;
    const dist = perto ? 0.25 : 0.6 + Math.random() * 2.4;
    P.audio.tocar('trovao' + (1 + Math.floor(Math.random() * 3)), { vol: perto ? 1 : 0.55 + Math.random() * 0.3, canal: 'amb', atraso: dist, lp: perto ? 8000 : 2500 });
    if (P.historia && P.historia.aoRaio) P.historia.aoRaio(perto);
  };
  // vento nas copas: deslocamento no vertex shader (instanciado)
  C.balancar = function (mat) {
    const u = { tempo: { value: 0 }, vento: { value: 0.3 } }; mat.userData.u = u;
    mat.onBeforeCompile = sh => {
      sh.uniforms.tempo = u.tempo; sh.uniforms.vento = u.vento;
      sh.vertexShader = 'uniform float tempo; uniform float vento;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        float fase = instanceMatrix[3][0] * 0.21 + instanceMatrix[3][2] * 0.17;
        float bal = sin(tempo * (1.1 + vento) + fase) * 0.6 + sin(tempo * 2.7 + fase * 1.7) * 0.25;
        transformed.x += bal * vento * transformed.y * transformed.y * 0.07;
        transformed.z += cos(tempo * 0.9 + fase) * vento * transformed.y * transformed.y * 0.04;
        #endif`);
    };
    matArvores.push(mat);
  };
  C.sol = () => sol;
})(J.p2);
