// parte2/atmosfera.js — o clima de filme: bancos de neblina nos vales, holofote da torre com o facho visivel,
// a torre de radio com a luz vermelha piscando no morro, outra torre de vigia acesa ao longe, granulado e vinheta.
(function (P) {
  const A = P.atmos = {};
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let camadas = [], holo = null, luzes = [], filme = null, baixa = false;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // brilho redondo (para luzes distantes)
  function texBrilho() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.85)'); gr.addColorStop(0.45, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t;
  }
  function brilho(tex, cor, tam) {
    const m = new THREE.SpriteMaterial({ map: tex, color: cor, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false, fog: false });
    m.userData.corLin = true; const s = new THREE.Sprite(m); s.scale.set(tam, tam, 1); s.renderOrder = 5; return s;
  }

  // ---------------------------------------------------------------- neblina em camadas
  const NEB_VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const NEB_FS = `
    uniform vec3 cor; uniform float dens, tempo, alt, semente; uniform vec3 camPos; varying vec3 vW;
    float h21(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p+23.45); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
    void main(){
      vec2 p = vW.xz * 0.0045 + vec2(tempo * 0.006 + semente, tempo * 0.0021 - semente);
      float n = vn(p) * 0.55 + vn(p * 2.3 + 7.1) * 0.3 + vn(p * 5.7 - 3.3) * 0.15;
      n = smoothstep(0.32, 0.78, n);
      float d = length(vW.xz - camPos.xz);
      float a = n * dens * smoothstep(25.0, 160.0, d) * (1.0 - smoothstep(1050.0, 1450.0, d)) * smoothstep(1.5, 22.0, abs(camPos.y - alt));
      if (a < 0.003) discard;
      gl_FragColor = vec4(cor, a);
      #include <encodings_fragment>
    }`;
  function criarNeblina(cena) {
    const alturas = baixa ? [-30] : [-44, -31, -19];
    camadas = alturas.map((h, i) => {
      const u = { cor: { value: new THREE.Color() }, dens: { value: 0 }, tempo: { value: 0 }, alt: { value: h }, camPos: { value: V(0, 0, 0) }, semente: { value: i * 3.7 } };
      const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: NEB_VS, fragmentShader: NEB_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2900, 2900, 1, 1), m); pl.rotation.x = -Math.PI / 2; pl.position.y = h; pl.frustumCulled = false; pl.renderOrder = 2;
      cena.add(pl); return { pl, u, h, k: [0.85, 1, 0.8][i] || 1 };
    });
  }

  // ---------------------------------------------------------------- holofote no pilar da torre (facho visivel no escuro)
  const FACHO_VS = 'varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vT = 1.0 - uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const FACHO_FS = 'uniform vec3 cor; uniform float forca; varying vec3 vN; varying vec3 vV; varying float vT; void main(){ float nv = abs(dot(normalize(vN), normalize(vV))); float f = pow(nv, 3.0) * 0.85 + pow(nv, 12.0) * 0.6; float a = f * pow(1.0 - vT, 2.2) * smoothstep(0.0, 0.05, vT) * forca; gl_FragColor = vec4(cor * a, 1.0); }';
  function criarHolofote(cena) {
    const pos = V(4.62, 5.35, 5.95), alvo = V(8.6, 0, 10.6), g = new THREE.Group(); cena.add(g);
    const metal = new THREE.MeshStandardMaterial({ color: 0x2a2c2a, metalness: 0.6, roughness: 0.45 });
    const vidro = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: new THREE.Color(0xffe2b0), emissiveIntensity: 0, roughness: 0.2 });
    const dir = V().subVectors(alvo, pos).normalize();
    const caixa = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.3, 16), metal); caixa.position.copy(pos); caixa.quaternion.setFromUnitVectors(V(0, -1, 0), dir); g.add(caixa);
    const lente = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), vidro); lente.position.copy(pos).addScaledVector(dir, 0.155); lente.quaternion.setFromUnitVectors(V(0, 0, 1), dir); g.add(lente);
    const braco = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.42), metal); braco.position.set(4.42, 5.42, 5.75); braco.lookAt(pos); g.add(braco);
    const spot = new THREE.SpotLight(0xffdcae, 0, 28, 0.55, 0.6, 1.4); spot.position.copy(pos); spot.target.position.copy(alvo); spot.castShadow = false; cena.add(spot, spot.target);
    const L = pos.distanceTo(alvo) * 1.02, raio = Math.tan(0.5) * L;
    const uF = { cor: { value: new THREE.Color(1.0, 0.82, 0.6) }, forca: { value: 0 } };
    const cone = new THREE.Mesh(new THREE.ConeGeometry(raio, L, 28, 1, true), new THREE.ShaderMaterial({ uniforms: uF, vertexShader: FACHO_VS, fragmentShader: FACHO_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    cone.position.copy(pos).addScaledVector(dir, L / 2); cone.quaternion.setFromUnitVectors(V(0, -1, 0), dir); cone.renderOrder = 6; g.add(cone);
    const halo = brilho(A.tex, new THREE.Color(1, 0.86, 0.66), 0.05); halo.position.copy(pos).addScaledVector(dir, 0.2); g.add(halo);
    holo = { spot, vidro, uF, halo, liga: 0 };
  }

  // ---------------------------------------------------------------- torre de radio e outra torre de vigia nos morros
  function noMorro(x, z) { const m = P.terreno && P.terreno.morros; const y = m && m.userData.alt ? m.userData.alt(x, z) : null; return Math.max(y === null ? -1e9 : y, P.terreno.altura(x, z)); }
  function maisAlto(a0, a1, r0, r1) {
    let best = null;
    for (let a = a0; a <= a1; a += 0.01) for (let r = r0; r <= r1; r += 15) { const x = Math.cos(a) * r, z = Math.sin(a) * r, y = noMorro(x, z), el = (y - 10) / r; if (!best || el > best.el) best = { x, z, y, el }; }
    return best;
  }
  function criarLonge(cena) {
    const escuro = new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: 0.9 });
    // torre de radio: treliça fina de 46 m com luz vermelha no topo e no meio
    const pR = maisAlto(1.72, 2.05, 640, 900), rx = pR.x, rz = pR.z, ry = pR.y - 1, radio = new THREE.Group(); radio.position.set(rx, ry, rz); cena.add(radio);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 46, 4), escuro); b.position.set(Math.cos(a) * 0.9, 23, Math.sin(a) * 0.9); radio.add(b); }
    for (let y = 3; y < 44; y += 5) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.95 - y * 0.009, 0.08, 3, 3), escuro); b.position.y = y; b.rotation.x = Math.PI / 2; radio.add(b); }
    const vermelho = new THREE.Color(1.0, 0.08, 0.04);
    const r1 = brilho(A.tex, vermelho, 0.042); r1.position.set(0, 46.6, 0); radio.add(r1);
    const r2 = brilho(A.tex, vermelho, 0.026); r2.position.set(0, 24, 0); radio.add(r2);
    luzes.push({ s: [r1, r2], tipo: 'pisca', base: [0.042, 0.026] });
    // outra torre de vigia, bem longe, com a janela acesa de noite
    const pT = maisAlto(0.62, 0.98, 640, 900), tx = pT.x, tz = pT.z, ty = pT.y - 0.5, vig = new THREE.Group(); vig.position.set(tx, ty, tz); vig.rotation.y = 0.6; cena.add(vig);
    for (const x of [-2.6, 2.6]) for (const z of [-2.6, 2.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 13, 0.35), escuro); p.position.set(x * (1 - 0.0), 6.5, z); vig.add(p); }
    const cab = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.6, 5.4), escuro); cab.position.y = 14.3; vig.add(cab);
    const tel = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.6, 4), escuro); tel.position.y = 16.4; tel.rotation.y = Math.PI / 4; vig.add(tel);
    const jan = brilho(A.tex, new THREE.Color(1.0, 0.62, 0.26), 0.03); jan.position.set(0, 14.4, 0); vig.add(jan);
    luzes.push({ s: [jan], tipo: 'janela', base: [0.03] });
    A.radio = radio; A.outraTorre = vig;
  }

  // ---------------------------------------------------------------- granulado de filme e vinheta (por cima da imagem, embaixo dos textos)
  function criarFilme(canvas) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), im = g.createImageData(128, 128);
    for (let i = 0; i < 128 * 128; i++) { const v = 128 + (Math.random() - 0.5) * 255 * (Math.random() < 0.5 ? 0.6 : 1); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
    const st = document.createElement('style'); st.textContent = `
      #p2 .p2filme{position:absolute;inset:0;pointer-events:none;z-index:0}
      #p2 .p2filme .gr{position:absolute;inset:-64px;background-image:url(${c.toDataURL()});background-size:192px 192px;opacity:.07;${J.mobile ? '' : 'mix-blend-mode:overlay;'}}
      #p2 .p2filme .vh{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 52%, rgba(0,0,0,.42) 100%)}`;
    st.textContent += '\n      .videoNovo #p2 .p2filme{display:none}'; // no video novo o granulado e a vinheta saem do passo final
    document.head.appendChild(st);
    filme = document.createElement('div'); filme.className = 'p2filme'; const gr = document.createElement('div'); gr.className = 'gr'; const vh = document.createElement('div'); vh.className = 'vh';
    filme.append(gr, vh); canvas.after(filme); filme._gr = gr;
  }

  A.criar = function (cena, qualidade, canvas) {
    baixa = qualidade === 'baixa';
    A.tex = texBrilho();
    criarNeblina(cena); criarHolofote(cena); criarLonge(cena);
    if (canvas) criarFilme(canvas);
  };

  // ---------------------------------------------------------------- a cada quadro
  const cTmp = new THREE.Color(), cSol = new THREE.Color();
  A.atualizar = function (dt, t, cam) {
    const C = P.clima, W = C.misturaAtual || {}, h = C.hora, cena = P.cena; if (!cena || !camadas.length) return;
    const noite = C.ehNoite ? 1 : 0;
    // quanto de neblina: muita de madrugada e ao amanhecer, media ao entardecer e de noite, pouca de dia
    const manha = sm(4.2, 5.6, h) * (1 - sm(8.2, 10, h)), tarde = sm(16.8, 18.3, h) * (1 - sm(21, 23, h)), noiteK = h < 5 || h > 20.5 ? 1 : 0;
    let dens = 0.16 + manha * 0.62 + tarde * 0.34 + noiteK * 0.42;
    const tp = P.estado && P.estado.tempo; dens *= tp === 'neblina' ? 1.6 : tp === 'chuva' || tp === 'tempestade' ? 1.25 : tp === 'nublado' ? 1.1 : 1;
    cTmp.copy(cena.fog.color); cSol.copy(C.sol().color);
    cTmp.multiplyScalar(noite ? 1.55 : 1.12).lerp(cSol.multiplyScalar(cTmp.r + cTmp.g + cTmp.b), noite ? 0.04 : 0.14 * (manha + tarde));
    camadas.forEach(L => { L.u.cor.value.copy(cTmp); L.u.dens.value = Math.min(0.85, dens * L.k * 0.5); L.u.tempo.value = t; L.u.camPos.value.copy(cam.position); L.pl.position.x = cam.position.x; L.pl.position.z = cam.position.z; });
    // holofote: acende sozinho ao escurecer (se tiver energia)
    if (holo) {
      const escuro = sm(18.2, 19.0, h) + (1 - sm(5.4, 6.2, h)) - (h > 12 ? 0 : 0), alvo = (h > 18.2 || h < 6.2) && P.estado.energia !== false ? Math.min(1, escuro) : 0;
      holo.liga += (alvo - holo.liga) * Math.min(1, dt * 2.5);
      const tremor = P.historia && P.historia.tremor && P.estado.energia !== false ? 0.75 + 0.25 * Math.sin(t * 37) * Math.sin(t * 13) : 1, k = holo.liga * tremor;
      holo.spot.intensity = k * 7.5; holo.vidro.emissiveIntensity = k * 3; holo.uF.forca.value = k * 0.55 * (1 + (W.chuva || 0) * 0.8 + (tp === 'neblina' ? 0.8 : 0)); holo.halo.visible = k > 0.02; holo.halo.material.opacity = k;
    }
    // luzes distantes
    const vis = 0.12 + 0.88 * sm(17.8, 19.2, h) + 0.88 * (1 - sm(5.2, 6.6, h)), visN = Math.min(1, vis) * (1 - Math.min(0.8, (W.neb || 0) * 25));
    luzes.forEach(L => {
      if (L.tipo === 'pisca') { const on = (t % 1.6) < 0.75 ? 1 : 0.05; L.s.forEach((s, i) => { s.material.opacity = on * visN; s.visible = visN > 0.02; s.scale.setScalar(L.base[i] * (0.8 + 0.2 * on)); }); }
      else L.s.forEach(s => { const n = noite ? 1 : sm(18.4, 19.4, h); s.material.opacity = n * visN * (0.85 + 0.15 * Math.sin(t * 0.7)); s.visible = n * visN > 0.02; });
    });
    // granulado: mexe a textura todo quadro; mais forte de noite
    if (filme) { filme._gr.style.transform = `translate(${(Math.random() * 64) | 0}px,${(Math.random() * 64) | 0}px)`; filme._gr.style.opacity = (noite ? 0.11 : 0.06).toFixed(3); }
  };
})(J.p2);
