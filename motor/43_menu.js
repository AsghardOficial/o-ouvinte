// menu.js — a cena do menu: a casa dos Moura na tempestade, uma janela acesa com a sombra dele atras da cortina e o Ouvinte no gramado.
// O menu escuta: cada toque e um barulho. Passou do limite, ele vira o rosto para onde voce tocou. Quem insiste, ele chega mais perto.
// J.menuCena.criar({ cena, camera, quintal, renderer }) -> { monstro(M), quadro(dt, t), ouvir(x, y, forca), nivel, limite }
J.menuCena = (() => {
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lim = (x, a, b) => Math.max(a, Math.min(b, x)), sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
  const pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };

  // ---------- a janela acesa: cortina, lampada que falha e a sombra dele passando ----------
  // sombra: uma foto so do contorno do monstro (branco e preto), tirada uma vez
  function tirarSombra(renderer, M) {
    const cn = new THREE.Scene(), g = M.grupo, pai = g.parent, p0 = g.position.clone(), q0 = g.quaternion.clone(), s0 = g.scale.clone(), escondidos = []; if (!pai) return null;
    const rt = new THREE.WebGLRenderTarget(160, 232), cam = new THREE.OrthographicCamera(-0.62, 0.62, 0.95, -0.85, -4, 6), preto = pronto(new THREE.MeshBasicMaterial({ color: 0x000000, skinning: true, fog: false, side: THREE.DoubleSide }));
    const antes = renderer.getRenderTarget(), cor = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(cor);
    try {
      g.traverse(o => { if ((o.isSprite || o.isPoints || o.isLight || o.isMesh && o.material && o.material.transparent && !o.isSkinnedMesh) && o.visible) { o.visible = false; escondidos.push(o); } });
      cn.add(g); g.position.set(0, 1.3, 0); g.quaternion.setFromEuler(new THREE.Euler(0, 0.55, 0)); g.updateMatrixWorld(true); const c = V3(0, 2, 0); if (M.cabeca) M.cabeca.getWorldPosition(c); else if (M.ossos) M.ossos.cabeca.getWorldPosition(c);
      cam.position.set(c.x + 0.05, c.y - 0.42, c.z); cam.updateMatrixWorld(); cn.overrideMaterial = preto; renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(cn, cam);
    } catch (e) { console.warn('sombra da janela', e && e.message); rt.dispose(); return null; } finally { renderer.setRenderTarget(antes); renderer.setClearColor(cor, al); pai.add(g); g.position.copy(p0); g.quaternion.copy(q0); g.scale.copy(s0); escondidos.forEach(o => { o.visible = true; }); g.updateMatrixWorld(true); preto.dispose(); }
    return rt;
  }
  function janelaViva(o) { // { x, y, z, w, h, ry }
    const U = { tS: { value: null }, temS: { value: 0 }, luz: { value: 1 }, passo: { value: 0 }, lado: { value: 1 }, uT: { value: 0 } };
    const m = pronto(new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: `
      uniform sampler2D tS; uniform float temS, luz, passo, lado, uT; varying vec2 vU;
      float s1( vec2 u ){ if ( u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0 ) return 0.0; return 1.0 - texture2D( tS, u ).r; }
      void main(){
        float dobra = sin( vU.x * 46.0 + sin( vU.x * 9.0 ) * 2.2 + sin( vU.y * 3.0 + uT * 0.5 ) * 0.35 ), vao = smoothstep( 0.055, 0.02, abs( vU.x - 0.5 - 0.02 * sin( vU.y * 5.0 + uT * 0.4 ) ) );
        vec3 c = mix( vec3( 0.92, 0.36, 0.085 ), vec3( 1.25, 0.70, 0.27 ), vao ) * ( 0.80 + 0.16 * dobra ) * ( 0.45 + 0.75 * smoothstep( 1.05, 0.15, length( ( vU - vec2( 0.55, 0.42 ) ) * vec2( 1.0, 0.9 ) ) ) );
        float s = 0.0; if ( temS > 0.5 ) { vec2 b = vec2( ( vU.x - 0.5 - passo ) * lado + 0.5, vU.y * 0.96 ); for ( int i = 0; i < 9; i ++ ) { vec2 d = vec2( float( i - ( i / 3 ) * 3 ) - 1.0, float( i / 3 ) - 1.0 ) * 0.022; s += s1( b + d ); } s /= 9.0; }
        c *= mix( 1.0, 0.035, s * 0.94 ); gl_FragColor = vec4( c * luz, 1.0 );
        \n#include <tonemapping_fragment>\n#include <encodings_fragment>\n
      }` })), q = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), m); q.position.set(o.x, o.y, o.z); q.rotation.y = o.ry || 0; q.userData.dinamico = true;
    let alvo = 1, escuro = 0, prox = 5, anda = 0, de = 0, para = 0, fase = 0;
    return { malha: q, U, apagar(seg) { escuro = seg; }, sombra(rt) { U.tS.value = rt ? rt.texture : null; U.temS.value = rt ? 1 : 0; },
      quadro(dt, t) {
        U.uT.value = t % 1000; if (escuro > 0) { escuro -= dt; alvo = escuro < 0.35 && Math.sin(t * 60) > 0.2 ? 0.7 : 0; } else { const n = Math.sin(t * 11.3) * Math.sin(t * 6.1) + Math.sin(t * 0.63); alvo = n > 1.45 ? 0.35 : 1; } U.luz.value += (alvo - U.luz.value) * Math.min(1, dt * 30);
        // ele fica parado, atravessa a janela e some; depois volta pelo outro lado
        prox -= dt; if (prox <= 0) { fase = (fase + 1) % 4; if (fase === 0) { de = 1.15; para = 0.10; U.lado.value = 1; prox = 9; } else if (fase === 1) { de = 0.10; para = -1.2; prox = 7; } else if (fase === 2) { de = -1.15; para = -0.06; U.lado.value = -1; prox = 11; } else { de = -0.06; para = 1.2; prox = 7; } anda = 0; }
        if (fase || anda) { } anda = Math.min(1, anda + dt / 3.6); const k = sv(anda); U.passo.value = de + (para - de) * k + Math.sin(k * 25) * 0.010 * (1 - Math.abs(k * 2 - 1)); U.luz.value = Math.max(0, U.luz.value);
      }, comecar() { de = 0.08; para = 0.08; anda = 1; prox = 6; fase = 0; }
    };
  }

  function criar(o) {
    const { cena, camera, quintal, renderer } = o, P0 = V3(19.32, 0, 40.55), RY = 0; let M = null, B = null, rt = null;
    if (quintal.noite) { quintal.noite.dome.rotation.y = -0.16; quintal.noite.dome.userData.menu = true; }
    // luzes: o luar por tras (contorno frio), um resto de luz pela frente e a janela no gramado
    const alvo = new THREE.Object3D(); alvo.position.set(P0.x, 1.75, P0.z); cena.add(alvo); cena.children.forEach(l => { if (l.isHemisphereLight) l.intensity *= 0.65; else if (l.isDirectionalLight) l.intensity *= 0.83; }); // (mais escuro que na partida)
    const tras = new THREE.SpotLight(0x9ebcff, 5, 16, 0.20, 0.8, 1.2); tras.position.set(P0.x + 2.6, 3.4, P0.z - 4.0); tras.target = alvo; cena.add(tras);
    const frente = new THREE.SpotLight(0xb8c8ec, 2.2, 14, 0.50, 0.9, 1.1); frente.position.set(P0.x - 1.6, 0.7, P0.z + 4.6); // (baixa e quase da camera: mostra a pele palida e o rosto)
    frente.target = alvo; cena.add(frente);
    const quente = new THREE.PointLight(0xffa050, 1.4, 9, 2); quente.position.set(15, 4.3, 28.4); cena.add(quente);
    const jan = janelaViva({ x: 15, y: 4.65, z: 27 - 0.25, w: 1.0, h: 1.45 }); cena.add(jan.malha); jan.comecar();
    const olhar = V3(), vira = V3(), cp = V3(), tmp = V3(), raio = new THREE.Raycaster(); let nivel = 0, alerta = 0, segura = 0, insiste = 0, perto = 0, pertoAlvo = 0, calmo = 0, troca = 0, vira1 = 0, pend = null, mx = 0, my = 0, px = 0, py = 0;
    if (!J.mobile) addEventListener('mousemove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    // ---------- a sala: cada jogador em pe no caminho, com a roupa que escolheu; o Ouvinte espera la dentro da casa ----------
    let sala = false, salaK = 0, forma = -1; const gente = new Map(), CS = V3(19.05, 0, 41.75), nGeo = () => new THREE.BufferGeometry().id;
    function some(q) { if (q.n) { cena.remove(q.n.grupo); q.meus.forEach(g => { try { g.dispose(); } catch (e) {} }); q.n = null; } q.morto = true; }
    // lugar de cada um pensado na TELA (do meio para a direita; em pe, na largura toda) e convertido para o chao do quintal
    function arruma() {
      const L = [...gente.values()].sort((a, b) => a.i - b.i), n = L.length, a = camera.aspect, pe = a < 1.2, t2 = Math.tan((pe ? 62 : 42) * Math.PI / 360) * a, lente = pe ? 0 : 0.27, yaw = Math.atan2(pe ? 0.75 : 0.4, 15.2);
      const passo = n > 1 ? Math.min(pe ? 0.27 : 0.15, (pe ? 0.74 : 0.41) / (n - 1)) : 0, meio = pe ? 0.5 : 0.725, d = Math.max(pe ? 5.45 : 3.45, n > 1 ? 0.64 / (passo * 2 * t2) : 0);
      L.forEach((q, i) => { const u = i - (n - 1) / 2, dz = d + Math.abs(u) * 0.14 + (n > 2 && i % 2 ? 0.16 : 0), nx = (meio + u * passo) * 2 - 1; q.ax = 18.25 + dz * Math.tan(Math.atan((nx - lente) * t2) + yaw); q.az = 45.2 - dz; if (q.x === null) { q.x = q.ax; q.z = q.az; } });
      if (n) { CS.x = (L[0].ax + L[n - 1].ax) / 2; CS.z = 45.2 - d; if (sala) lugar(); }
    }
    function entra(p, i) {
      const k = JSON.stringify(p.b || {}), v = gente.get(p.id); if (v && v.k === k) { v.i = i; return; } if (v) some(v); const q = { id: p.id, k, i, n: null, meus: [], x: v ? v.x : null, z: v ? v.z : null, fase: Math.random() * 20, chega: 0 }; gente.set(p.id, q);
      const cria = () => { if (q.morto || !sala) return; const n0 = nGeo(); try { q.n = J.criarBoneco(p.b || {}, { relaxado: true }); } catch (e) { console.warn('sala', e && e.message); return; } const mv = new Set(); q.n.grupo.traverse(m => { if (m.isMesh) m.castShadow = true; if (m.geometry && m.geometry.id > n0) mv.add(m.geometry); if (m.skeleton) mv.add(m.skeleton); }); q.meus = [...mv]; J.corrigirCores(q.n.grupo); cena.add(q.n.grupo); arruma(); };
      let pr = null; try { pr = J.pessoa && J.pessoa.preparar ? J.pessoa.preparar(p.b || {}) : null; } catch (e) {} if (pr && pr.then) pr.then(cria, cria); else cria();
    }
    function quadroSala(dt, t) {
      const c = V3(); gente.forEach(q => { if (!q.n) return; q.chega = Math.min(1, q.chega + dt / 0.7); q.x += (q.ax - q.x) * Math.min(1, dt * 5); q.z += (q.az - q.z) * Math.min(1, dt * 5); const g = q.n.grupo; g.position.set(q.x, 0, q.z); g.rotation.y = Math.atan2(camera.position.x - q.x, camera.position.z - q.z) + Math.sin(t * 0.21 + q.fase) * 0.10 + (q.i % 2 ? 0.16 : -0.16); if (q.n.cab) q.n.cab.rotation.x = Math.sin(t * 0.5 + q.fase) * 0.03; q.n.animar(t * 0.0 + q.fase, 0, false, { t: t + q.fase }); if (q.n.cab) q.n.cab.rotation.y = Math.sin(t * 0.33 + q.fase * 2) * 0.22 - (q.i % 2 ? 0.12 : -0.12); });
    }
    const lugar = () => {
      const pe = camera.aspect < 1.2;
      if (sala) { const { x, z } = CS; alvo.position.set(x, 1.15, z); tras.position.set(x + 3.0, 3.9, z - 4.4); frente.position.set(x - 2.6, 2.5, z + 4.0); return; } if (!M) return;
      const bx = P0.x - (pe ? 0.34 : 0), bz = P0.z - (pe ? 1.5 : 0), x = bx - perto * 1.15, z = bz + perto * 2.35; M.pos.set(x, 0, z); alvo.position.set(x, 1.75, z); tras.position.set(bx + 2.6, 3.4, bz - 4.0); frente.position.set(bx - 1.6, 0.7, bz + 4.6);
    };
    const E = {
      LIMITE: 0.55, get nivel() { return nivel; }, get naSala() { return sala; },
      // lista de jogadores [{ id, nome, b }] ou null para voltar ao menu
      sala(L) {
        const v = !!(L && L.length); if (v !== sala) { sala = v; if (M) M.grupo.visible = !v; if (v) { tras.intensity = 6.5; tras.angle = 0.42; frente.intensity = 1.25; frente.angle = 0.52; } else { tras.intensity = 5; tras.angle = 0.20; frente.intensity = 2.2; frente.angle = 0.50; } lugar(); }
        if (!v) { gente.forEach(some); gente.clear(); return; } const ids = new Set(L.map(p => p.id)); [...gente.keys()].forEach(id => { if (!ids.has(id)) { some(gente.get(id)); gente.delete(id); } }); L.forEach((p, i) => entra(p, i)); arruma();
      },
      // onde fica o pe de cada um na tela (0..1), para as placas de nome
      placas() { const R = []; gente.forEach(q => { if (q.x === null) return; tmp.set(q.x, -0.02, q.z).project(camera); R.push({ id: q.id, x: (tmp.x + 1) / 2, y: (1 - tmp.y) / 2, pronto: !!q.n }); }); return R; }, get alerta() { return alerta; }, jan, luzes: { tras, frente, quente }, P0,
      monstro(m) { M = m; B = null; M.grupo.visible = !sala; M.pos.copy(P0); M.ry = Math.atan2(camera.position.x - P0.x, camera.position.z - P0.z) || RY; try { if (J.encena && J.encena.bicho && M.ossos) B = J.encena.bicho(M, cena); } catch (e) { B = null; } if (rt) { rt.dispose(); rt = null; } try { rt = renderer ? tirarSombra(renderer, M) : null; } catch (e) { rt = null; } jan.sombra(rt); lugar(); },
      // x, y: lugar do toque na tela (0..1); forca 0..1
      ouvir(x, y, forca) { nivel = Math.max(nivel, forca); if (forca < E.LIMITE || !M) return; insiste = calmo < 1.6 ? insiste + 1 : 1; calmo = 0; raio.setFromCamera(tmp.set(x * 2 - 1, 1 - y * 2, 0), camera); pend = raio.ray.origin.clone().addScaledVector(raio.ray.direction, 2.6); segura = 2.6; if (insiste >= 5 && pertoAlvo === 0 && !(J.cfg.d.sustoSuave)) { pertoAlvo = 1; troca = 0.42; if (quintal.relampago) quintal.relampago(0.5); jan.apagar(1.6); } else if (insiste === 1 && Math.random() < 0.35) jan.apagar(0.9); },
      quadro(dt, t) {
        const a = camera.aspect, larg = sv((a - 0.75) / 0.9); if (Math.abs(a - forma) > 0.02) { forma = a; lugar(); arruma(); } // larg: 0 = em pe, 1 = deitado (girou o celular: muda os lugares)
        px += ((J.mobile ? 0 : mx) - px) * Math.min(1, dt * 2.5); py += ((J.mobile ? 0 : my) - py) * Math.min(1, dt * 2.5);
        camera.position.set(18.25 + Math.sin(t * 0.07) * 0.22 + px * 0.22, 0.82 + Math.sin(t * 0.11) * 0.04 - py * 0.06, 45.2); camera.fov = 62 + (45 - 62) * larg; salaK += ((sala ? 1 : 0) - salaK) * Math.min(1, dt * 3.2); if (salaK < 0.002) salaK = 0; if (salaK > 0) { camera.position.y += (1.12 - camera.position.y) * salaK; camera.fov += (larg > 0.5 ? -3 : 0) * salaK; }
        camera.lookAt(18.65 + (1 - larg) * 0.35 + Math.sin(t * 0.05) * 0.1, (2.75 - (1 - larg) * 0.1) * (1 - salaK) + 1.45 * salaK, 30); camera.updateProjectionMatrix();
        camera.projectionMatrix.elements[8] = -0.27 * larg; camera.projectionMatrix.elements[9] = -(0.30 + 0.36 * salaK) * (1 - larg); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
        // o microfone (se ja estiver ligado) tambem conta
        const mic = J.audio && J.audio.micAtivo ? lim((J.audio.nivel || 0) * 1.4, 0, 1) : 0; if (mic > nivel) nivel = mic; if (mic > E.LIMITE && segura < 0.4) E.ouvir(0.5, 0.5, mic); nivel += (0 - nivel) * Math.min(1, dt * 3.4);
        calmo += dt; segura = Math.max(0, segura - dt); if (troca > 0) { troca -= dt; if (troca <= 0) { perto = pertoAlvo; lugar(); } } else if (pertoAlvo && calmo > 7) { pertoAlvo = 0; troca = 0.42; if (quintal.relampago) quintal.relampago(0.9); }
        alerta += ((segura > 0 ? 1 : 0) - alerta) * Math.min(1, dt * (segura > 0 ? 7 : 1.6)); jan.quadro(dt, t); quente.intensity = 1.4 * jan.U.luz.value;
        if (sala) { quadroSala(dt, t); return; } if (!M) return; M.ry = Math.atan2(camera.position.x - M.pos.x, camera.position.z - M.pos.z) + 0.42 * (1 - alerta * 0.8); M.animar(dt, t, true);
        if (pend) { vira.lerp(pend, Math.min(1, dt * 6)); } else vira.copy(camera.position); if (!vira1) { vira.copy(camera.position); vira1 = 1; } if (segura <= 0 && alerta < 0.03) pend = null;
        if (B && M.ossos && alerta > 0.01) { olhar.copy(vira); B.encara(olhar, 0.22 * alerta, 0.35, sv(alerta) * 0.92, 0.1); if (B.boca && perto > 0.5) B.boca(0.75 * alerta); if (M.anim && M.anim.leque) { M.anim.leque(0, alerta); M.anim.leque(1, alerta); } }
      }
    };
    camera.position.set(18.25, 0.82, 45.2); return E;
  }
  return { criar, janelaViva, tirarSombra };
})();
// O menu do Modo desempenho: a mesma vista do quintal, so que numa foto (nada de 3D, a placa de video nem acorda). Faz de conta que e a cena de verdade.
J.menuFoto = () => {
  const css = document.createElement('style'); css.textContent = `#fotoMenu{position:fixed;inset:0;display:none;background:#05070b 62% 50%/cover no-repeat}.semTresD #jogo{visibility:hidden}.semTresD #fotoMenu{display:block}
#fotoMenu i{position:absolute;inset:0;background:radial-gradient(circle at var(--jx,49.4%) var(--jy,39.6%),rgba(255,176,84,.30),transparent 13%);animation:fmLuz 7s linear infinite}
#fotoMenu b{position:absolute;left:-12%;right:-12%;top:-340px;bottom:-40px;background-repeat:repeat;will-change:transform;animation:fmChuva .62s linear infinite}#fotoMenu b+b{opacity:.55;animation-duration:.95s}
@keyframes fmChuva{from{transform:rotate(4.6deg) translate3d(0,0,0)}to{transform:rotate(4.6deg) translate3d(0,320px,0)}}
@keyframes fmLuz{0%,61%,64%,70%,100%{opacity:1}62%,63.2%{opacity:.15}66%{opacity:.5}67%{opacity:1}69%{opacity:.2}}`; document.head.appendChild(css);
  const d = document.createElement('div'); d.id = 'fotoMenu'; d.appendChild(document.createElement('i'));
  // a chuva cai em duas folhas transparentes (so deslizam: custo quase zero)
  [[26, 1.1, 0.30, 26], [44, 0.8, 0.22, 15]].forEach(([n, e, a, c]) => { const k = document.createElement('canvas'), g = k.getContext('2d'), W = 420, H = 320; k.width = W; k.height = H; for (let q = 0; q < n; q++) { const x = Math.random() * W, y = Math.random() * H, l = c * (0.6 + Math.random() * 0.8); g.strokeStyle = 'rgba(190,208,235,' + (a * (0.5 + Math.random() * 0.8)).toFixed(3) + ')'; g.lineWidth = e; for (const dy of [0, -H]) for (const dx of [0, W, -W]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx, y + dy + l); g.stroke(); } } const b = document.createElement('b'); b.style.backgroundImage = 'url(' + k.toDataURL() + ')'; d.appendChild(b); }); const j = document.getElementById('jogo'); j.parentNode.insertBefore(d, j.nextSibling); document.body.classList.add('semTresD');
  const im = new Image(), u = (J.RAIZ || '') + 'assets/telas/menu_d1.webp'; im.onload = () => { d.style.backgroundImage = 'url("' + u + '")'; }; im.src = u;
  let nivel = 0, t0 = performance.now(), L = []; const agora = () => { const t = performance.now(); nivel *= Math.exp(-(t - t0) / 300); t0 = t; return nivel; };
  return { LIMITE: 0.55, get nivel() { return agora(); }, get naSala() { return L.length > 0; }, P0: new THREE.Vector3(19.32, 0, 40.55), sala(l) { L = l || []; }, monstro() {}, quadro() {}, ouvir(x, y, f) { agora(); nivel = Math.max(nivel, f); },
    placas: () => L.map((p, i) => ({ id: p.id, x: innerWidth > innerHeight ? 0.52 + 0.46 * (i + 0.5) / L.length : (i + 1) / (L.length + 1), y: innerWidth > innerHeight ? 0.60 : 0.40, pronto: true })) };
};
