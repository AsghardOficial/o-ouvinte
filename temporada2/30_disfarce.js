// Temporada 2 — o disfarce da criatura: um corpo igual ao da pessoa copiada (roupa, rosto, tamanho, lanterna,
// o nome em cima da cabeca e ate o icone do microfone quando "fala"). Na hora de revelar ou de morder, a cabeca
// se desfaz: estica, o queixo racha e a boca cheia de dentes abre no lugar do rosto.
window.J = window.J || {};
J.T2 = J.T2 || {};
J.T2.criarFalso = function (cena, o) {
  // o: { b (visual do boneco), escala, nome, id, luz (true = lanterna acesa), luzExterna (SpotLight que ja esta na cena), mic (false = sem icone) }
  // (com luzExterna o numero de luzes da cena nao muda: o jogo nao engasga recompilando os materiais quando ele aparece)
  const bn = J.criarBoneco(o.b || {}, { monstro: true }), g = bn.grupo, esc = o.escala || 1;
  g.scale.setScalar(esc); cena.add(g);
  if (J.corrigirCores) J.corrigirCores(g);
  // lanterna: o cone e uma luz de verdade (sem sombra), como os amigos
  const alvo = new THREE.Object3D(), LP = bn.luzPos || [-0.205, -0.38, 0.6]; alvo.position.set(0, -0.1, 8); bn.cab.add(alvo);
  const ext = o.luzExterna || null;
  const PL = !!J.perfilLanterna, luz = ext || new THREE.SpotLight(bn.corLuz || 0xfff1d6, 0, 20, PL ? 0.85 : 0.42, PL ? 1 : 0.5, 1.4);
  if (ext) { ext.intensity = 0; ext.color.set(bn.corLuz || 0xfff1d6); } else { luz.position.set(LP[0], LP[1], LP[2]); luz.target = alvo; bn.cab.add(luz); }
  const cone = J.criarCone(bn.corLuz || 0xfff1d6, 8, 0.42, 0.06); cone.position.set(LP[0], LP[1], LP[2] + 0.04); cone.rotation.y = Math.PI; bn.cab.add(cone);
  // nome e microfone (iguais aos dos amigos de verdade)
  let tag = null, mic = null;
  if (o.nome && J.partida.nomeSprite) { tag = J.partida.nomeSprite(o.nome, (J.jogadoresInfo || {})[o.id]); tag.position.y = 2.0; g.add(tag); }
  if (J.partida.texMic && o.mic !== false) { mic = new THREE.Sprite(new THREE.SpriteMaterial({ map: J.partida.texMic(), depthTest: false, transparent: true })); mic.scale.set(0.34, 0.34, 1); mic.position.y = 2.34; mic.visible = false; g.add(mic); }

  // ---------- a boca que nasce no lugar do rosto ----------
  // (o corpo novo tem queixo, dentes e pele proprios: ver J.pessoa.monstruar. Isto aqui e so para o corpo antigo)
  const boca = new THREE.Group(); boca.visible = !bn.monstro; boca.position.set(0, -0.035, 0.085); boca.scale.setScalar(0.001); bn.cab.add(boca);
  const mPreto = new THREE.MeshBasicMaterial({ color: 0x040102 }), mCarne = new THREE.MeshStandardMaterial({ color: 0x4a1418, roughness: 0.35, emissive: 0x0a0102 });
  const mDente = new THREE.MeshStandardMaterial({ color: 0xc9bd98, roughness: 0.3 });
  const fundo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), mPreto); fundo.scale.set(1.25, 1.7, 0.6); boca.add(fundo);
  const labio = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.013, 6, 18), mCarne); labio.scale.set(1.15, 1.55, 1); labio.position.z = 0.018; boca.add(labio);
  const cima = new THREE.Group(), baixo = new THREE.Group(); boca.add(cima, baixo);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.2, x = Math.sin(a) * 0.06, z = 0.02 + Math.cos(a) * 0.012, l = 0.035 + (i % 3 === 1 ? 0.022 : 0) + Math.random() * 0.01;
    const d1 = new THREE.Mesh(new THREE.ConeGeometry(0.0065, l, 4), mDente); d1.position.set(x, -l / 2 + 0.004, z); d1.rotation.x = Math.PI; cima.add(d1);
    const d2 = new THREE.Mesh(new THREE.ConeGeometry(0.006, l * 0.9, 4), mDente); d2.position.set(x * 0.95, l * 0.45 - 0.004, z); baixo.add(d2);
  }
  cima.position.y = 0.02; baixo.position.y = -0.02;
  // olhos fundos (as orbitas ficam pretas)
  const orbitas = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mPreto); m.position.set(s * 0.038, 0.045, 0.095); m.scale.set(1.2, 0.8, 0.4); m.visible = false; bn.cab.add(m); return m; });
  let k = 0; // 0 = humano, 1 = monstro

  const F = { bn, grupo: g, luz, cone, tag, mic, pos: new THREE.Vector3(), ry: 0, rx: 0, fase: 0, mov: 0, vel: 0, falandoT: 0, lanterna: o.luz !== false, escala: esc, id: o.id, nome: o.nome };
  F.colocar = (p, ry) => { F.pos.copy(p); F.ry = ry || 0; g.position.copy(p); g.rotation.y = F.ry + Math.PI; };
  F.falar = seg => { F.falandoT = seg || 2.5; };
  // morph: 0..1 (a cabeca estica e racha, a boca abre); treme junto
  F.morph = v => {
    k = Math.max(0, Math.min(1, v)); const c = bn.cab; if (bn.monstro) { bn.porCabeca(); c.rotation.set(k > 0.03 ? -F.rx * (1 - k) : -F.rx, 0, 0); bn.monstro(k); return; }
    c.scale.set(1 - 0.18 * k, 1 + 0.6 * k, 1 + 0.3 * k);
    boca.scale.setScalar(0.001 + k * 1.15); cima.position.y = 0.02 + k * 0.03; baixo.position.y = -0.02 - k * 0.05;
    orbitas.forEach(m => { m.visible = k > 0.25; });
    if (k > 0.05) { g.rotation.z = (Math.random() - 0.5) * 0.12 * k; c.rotation.y = (Math.random() - 0.5) * 0.5 * k; }
    else g.rotation.z = 0;
  };
  // quadro a quadro: anda/para, gira a cabeca para cima e para baixo e cuida do microfone e da lanterna
  F.animar = (dt, t, alvoPos, emCena) => {
    if (alvoPos) { // anda em direcao ao ponto (a posicao real vem do roteiro ou da rede)
      const dx = alvoPos.x - F.pos.x, dz = alvoPos.z - F.pos.z, d = Math.hypot(dx, dz);
      if (d > 5) F.pos.copy(alvoPos); else { const kk = Math.min(1, dt * 10); F.pos.x += dx * kk; F.pos.z += dz * kk; }
      F.pos.y += (alvoPos.y - F.pos.y) * Math.min(1, dt * 10);
    }
    const ax = g.position.x, az = g.position.z; g.position.copy(F.pos);
    const andou = Math.hypot(F.pos.x - ax, F.pos.z - az); F.fase += andou * 4.5 / esc; F.mov += ((andou > 0.002 ? 1 : 0) - F.mov) * Math.min(1, dt * 8);
    F.vel += ((dt > 0 ? andou / dt : 0) - F.vel) * Math.min(1, dt * 5);
    let dr = F.ry + Math.PI - g.rotation.y; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI; g.rotation.y += dr * Math.min(1, dt * 8);
    if (k < 0.05) bn.cab.rotation.x = -F.rx;
    bn.animar(F.fase, F.mov, false, { t, corrida: Math.max(0, Math.min(1, (F.vel - 3.4) / 1.2)) });
    if (k > 0.05) F.morph(k); // a animacao do corpo mexe na cabeca: refaz o morph por cima
    F.falandoT -= dt; if (mic) { mic.visible = F.falandoT > 0 && !emCena; if (mic.visible) { const s = 0.32 + Math.abs(Math.sin(t * 9)) * 0.06; mic.scale.set(s, s, 1); } }
    const acesa = F.lanterna && k < 0.5 && !emCena; luz.intensity = acesa ? (PL ? 4.4 : 2.2) : 0; cone.visible = acesa && !(PL && J._video && J._video.feixe);
    if (ext && acesa) { // a luz fica solta na cena: segue a mao e o olhar
      const fx = -Math.sin(F.ry), fz = -Math.cos(F.ry), cp = Math.cos(F.rx), sp = Math.sin(F.rx);
      ext.position.set(F.pos.x + fx * 0.45 * esc - fz * 0.2 * esc, F.pos.y + (1.6 + LP[1]) * esc, F.pos.z + fz * 0.45 * esc + fx * 0.2 * esc); // (do lado do cone, na mao direita)
      ext.target.position.set(ext.position.x + fx * cp * 8, ext.position.y + sp * 8 - 0.4, ext.position.z + fz * cp * 8);
    }
    g.visible = !emCena;
  };
  F.mostrarNome = v => { if (tag) tag.visible = v; };
  F.destruir = () => {
    cena.remove(g); luz.intensity = 0; if (ext) ext.position.set(0, -60, 0);
    g.traverse(m => { if (m.isMesh && m.geometry && (m.parent === boca || m.parent === cima || m.parent === baixo || orbitas.includes(m))) m.geometry.dispose(); });
  };
  return F;
};
