// parte2/jogador.js — Ethan em primeira pessoa: andar (WASD/setas), olhar (mouse ou toque), agachar,
// subir escada, passos no chao certo (madeira, cascalho, metal), lanterna e binoculo.
(function (P) {
  const J2 = P.jog = { pos: new THREE.Vector3(9.5, 0, 9), yaw: 0, pitch: 0, vel: new THREE.Vector3(), agachado: 0, livre: true, lanterna: false, binoculo: 0, passoAcum: 0, balanco: 0 };
  const ALTURA = 1.66, RAIO = 0.28;
  const teclas = {};
  J2.teclas = teclas;
  let cam, luzLant, alvoLant;
  J2.criar = function (camera, cena) {
    cam = camera;
    luzLant = new THREE.SpotLight(0xfff1d6, 0, 28, J.perfilLanterna ? 0.92 : 0.48, J.perfilLanterna ? 1 : 0.5, 1.4); J2.luz = luzLant; luzLant.castShadow = false; luzLant.userData.semprePronta = true; /* lanterna liga e desliga toda hora: fica sempre na conta */
    alvoLant = new THREE.Object3D(); cena.add(luzLant, alvoLant); luzLant.target = alvoLant;
  };
  J2.teleportar = (x, y, z, yaw, pitch) => { J2.pos.set(x, y, z); if (yaw !== undefined) J2.yaw = yaw; J2.pitch = pitch || 0; J2.vel.set(0, 0, 0); };
  J2.olhar = (dx, dy) => {
    const cfg = J.cfg.d, k = 0.0022 * (cfg.mouseSens || 1) * (J2.binoculo > 0.5 ? 0.35 : 1);
    J2.yaw -= dx * k; J2.pitch -= dy * k * (cfg.inverterY ? -1 : 1); J2.pitch = P.clamp(J2.pitch, -1.45, 1.45);
  };
  // que chao esta embaixo (para o som do passo)
  function tipoChao() {
    const y = J2.pos.y, x = J2.pos.x, z = J2.pos.z;
    if (y < 0.4) return Math.hypot(x - 10.5, z - 9.5) < 7.5 || P.terreno.pertoEstrada(x, z).d < 3.2 ? 'cascalho' : 'terra';
    if (Math.abs(x) < 3.95 && Math.abs(z) < 2.95 && Math.abs(y - 6) < 0.3) return 'madeira';
    if (Math.abs(x) < 2.95 && Math.abs(z) < 2.95 && Math.abs(y - 9.2) < 0.3) return 'madeira';
    return 'deque';
  }
  J2.dentro = () => { const x = J2.pos.x, z = J2.pos.z, y = J2.pos.y; return (Math.abs(x) < 3.95 && Math.abs(z) < 2.95 && y > 5.5 && y < 8.6) || (Math.abs(x) < 2.95 && Math.abs(z) < 2.95 && y > 8.9); };
  J2.naCabine = () => Math.abs(J2.pos.x) < 2.95 && Math.abs(J2.pos.z) < 2.95 && J2.pos.y > 8.9;
  const frente = new THREE.Vector3(), lado = new THREE.Vector3();
  J2.atualizar = function (dt, t, bloqueado) {
    // entrada
    let fx = 0, fz = 0;
    if (!bloqueado && J2.livre) {
      if (teclas.KeyW || teclas.ArrowUp) fz += 1; if (teclas.KeyS || teclas.ArrowDown) fz -= 1;
      if (teclas.KeyA || teclas.ArrowLeft) fx -= 1; if (teclas.KeyD || teclas.ArrowRight) fx += 1;
      if (P.toque && P.toque.eixo) { fx += P.toque.eixo.x; fz += P.toque.eixo.y; }
    }
    const len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; }
    J2.agachado = P.lerp(J2.agachado, (teclas.KeyC || teclas.ControlLeft) && !bloqueado ? 1 : 0, Math.min(1, dt * 10));
    const correr = (teclas.ShiftLeft || teclas.ShiftRight) && J2.agachado < 0.3 ? 1.55 : 1;
    const velMax = 2.05 * correr * (1 - J2.agachado * 0.5) * (J2.binoculo > 0.5 ? 0.3 : 1);
    frente.set(-Math.sin(J2.yaw), 0, -Math.cos(J2.yaw)); lado.set(Math.cos(J2.yaw), 0, -Math.sin(J2.yaw));
    const alvoX = (frente.x * fz + lado.x * fx) * velMax, alvoZ = (frente.z * fz + lado.z * fx) * velMax;
    const ac = len > 0.05 ? 10 : 12;
    J2.vel.x += (alvoX - J2.vel.x) * Math.min(1, dt * ac); J2.vel.z += (alvoZ - J2.vel.z) * Math.min(1, dt * ac);
    const ant = { x: J2.pos.x, z: J2.pos.z };
    J2.pos.x += J2.vel.x * dt; J2.pos.z += J2.vel.z * dt;
    P.fis.colidir(J2.pos, RAIO, J2.pos.y, ALTURA - J2.agachado * 0.5);
    // limite do mundo: a clareira e um trecho da estrada
    const r = Math.hypot(J2.pos.x, J2.pos.z - 4);
    if (r > 34) { const e = P.terreno.pertoEstrada(J2.pos.x, J2.pos.z); if (!(e.d < 4 && J2.pos.z < 80) || J2.pos.z > 78) { J2.pos.x = ant.x; J2.pos.z = ant.z; if (!J2._avisoLimite || t - J2._avisoLimite > 8) { J2._avisoLimite = t; P.ui.pensar('Não posso me afastar da torre. É o meu trabalho ficar aqui.'); } } }
    // chao (escada sobe sozinha); cai devagar se nao tiver chao
    const h = P.fis.altura(J2.pos.x, J2.pos.z, J2.pos.y);
    if (h > J2.pos.y) J2.pos.y += Math.min(h - J2.pos.y, dt * 6 + (h - J2.pos.y) * Math.min(1, dt * 14));
    else { J2.vy = (J2.vy || 0) - 18 * dt; J2.pos.y = Math.max(h, J2.pos.y + J2.vy * dt); if (J2.pos.y <= h) J2.vy = 0; }
    // passos
    const v = Math.hypot(J2.vel.x, J2.vel.z);
    J2.passoAcum += v * dt;
    const passada = 0.72 * (correr > 1 ? 1.25 : 1);
    if (J2.passoAcum > passada) {
      J2.passoAcum = 0; const ch = tipoChao(), vol = (0.35 + v * 0.12) * (1 - J2.agachado * 0.6);
      const nome = { madeira: 'passo_madeira', deque: 'passo_madeira', cascalho: 'passo_cascalho', terra: 'passo_terra' }[ch];
      P.audio.tocar(nome, { vol, taxa: 0.92 + Math.random() * 0.16 }) || P.audio.tocar('passo', { vol: vol * 0.8, lp: ch === 'terra' ? 1500 : 6000 });
      if (ch !== 'terra' && ch !== 'cascalho' && Math.random() < 0.08) P.audio.tocar('tabua', { vol: 0.25 });
    }
    // camera: altura dos olhos, balanco suave ao andar, respiracao parada
    J2.balanco += v * dt * 5.2;
    const bob = Math.sin(J2.balanco * 2) * 0.028 * Math.min(1, v / 2) , bobX = Math.cos(J2.balanco) * 0.018 * Math.min(1, v / 2);
    const resp = Math.sin(t * 1.6) * 0.004;
    cam.position.set(J2.pos.x + lado.x * bobX, J2.pos.y + ALTURA - J2.agachado * 0.55 + bob + resp, J2.pos.z + lado.z * bobX);
    cam.rotation.set(J2.pitch, J2.yaw, Math.cos(J2.balanco) * 0.004 * Math.min(1, v / 2), 'YXZ');
    // binoculo: zoom suave
    const fovBase = J.cfg.d.fov || 72, alvoFov = J2.binoculo > 0.5 ? 13 : fovBase;
    if (Math.abs(cam.fov - alvoFov) > 0.05) { cam.fov += (alvoFov - cam.fov) * Math.min(1, dt * 7); cam.updateProjectionMatrix(); }
    // lanterna acompanha o olhar (um pouco atrasada, como na mao)
    luzLant.intensity = J2.lanterna ? (J.perfilLanterna ? 7.5 : 5) : 0;
    luzLant.position.copy(cam.position).add(lado.clone().multiplyScalar(0.18)).add(P.V3(0, -0.2, 0));
    const dir = P.V3(0, 0, -1).applyQuaternion(cam.quaternion);
    alvoLant.position.lerp(cam.position.clone().add(dir.multiplyScalar(8)), Math.min(1, dt * 12));
    return v;
  };
  J2.alternarLanterna = () => {
    if (!P.inv.tem('lanterna')) { P.ui.pensar('Não estou com a lanterna.'); return; }
    J2.lanterna = !J2.lanterna; P.audio.tocar('lanterna_clique', { vol: 0.6 }) || P.audio.bip(2400, 0.015, 0.06, 'square');
  };
  J2.usarBinoculo = v => {
    if (v && !P.inv.tem('binoculo')) return;
    J2.binoculo = v ? 1 : 0; P.ui.binoculo(!!v);
    if (v) P.audio.tocar('binoculo', { vol: 0.4 });
    if (P.historia && P.historia.aoBinoculo) P.historia.aoBinoculo(!!v);
  };
  // direcao do olhar (para saber se o jogador esta vendo algo)
  J2.olhando = (alvo, cone) => { const d = alvo.clone().sub(cam.position).normalize(), f = P.V3(0, 0, -1).applyQuaternion(cam.quaternion); return d.dot(f) > Math.cos(cone || 0.3); };
})(J.p2);
