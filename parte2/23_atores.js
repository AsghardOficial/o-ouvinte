// parte2/atores.js — as pessoas (Ethan, Robert, Daniel, Thomas e o vulto) feitas com o mesmo boneco do jogo,
// andando de verdade (pes acompanham a velocidade, sem deslizar), sentando, dirigindo e gesticulando;
// e as caminhonetes, com farois que acendem e rodas que giram.
(function (P) {
  const A = P.atores = { lista: [], veiculos: [] };
  const ROUPAS = {
    ethan: { pele: 'pele0', roupa: 'roupa1', chapeu: 'chapeu0', extra: 'extra1', lanterna: 'lant0' },
    robert: { pele: 'pele3', roupa: 'roupa5', chapeu: 'chapeu0', extra: 'extra1', lanterna: 'lant0' },
    daniel: { pele: 'pele1', roupa: 'roupa4', chapeu: 'chapeu2', extra: 'extra1', lanterna: 'lant0' },
    thomas: { pele: 'pele2', roupa: 'roupa0', chapeu: 'chapeu1', extra: 'extra1', lanterna: 'lant0' },
    vulto: { pele: 'pele0', roupa: 'roupa4', chapeu: 'chapeu3', extra: 'extra1', lanterna: 'lant0' }
  };
  const PASSADA = 1.25; // metros por ciclo de passo: a fase anda junto com a distancia (pe nao escorrega)

  A.criar = function (id, cena) {
    const bn = J.criarBoneco(Object.assign({ skin: 'skin0' }, ROUPAS[id]), { relaxado: true });
    if (bn.lanterna && bn.lanterna.parent) bn.lanterna.parent.visible = false;
    if (bn.lente) bn.lente.visible = false;
    const g = bn.grupo; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (id === 'vulto') g.traverse(o => { if (!o.isMesh || !o.material) return; const esc = m => { m = m.clone(); if (m.color) m.color.multiplyScalar(0.18); if (m.emissive) m.emissive.setRGB(0, 0, 0); return m; }; o.material = Array.isArray(o.material) ? o.material.map(esc) : esc(o.material); });
    J.corrigirCores(g);
    (cena || P.cena).add(g);
    const a = {
      id, bn, g, pos: g.position, ry: 0, fase: 0, mov: 0, vel: 1.25, modo: 'parado', caminho: null, resolver: null,
      olhar: null, gesto: 0, falando: false, sentado: 0, dirigindo: false, maos: 0, t: Math.random() * 10, visivel: true
    };
    a.colocar = (x, z, ry, y) => { a.pos.set(x, y === undefined ? P.fis.altura(x, z, 50) : y, z); if (ry !== undefined) a.ry = ry; a.g.rotation.y = a.ry; return a; };
    // anda pelos pontos [[x,z], ...]; devolve promessa que resolve ao chegar
    a.andar = (pts, vel) => new Promise(res => { a.caminho = pts.map(p => P.V3(p[0], 0, p[1])); a.vel = vel || 1.25; a.modo = 'andando'; a.resolver = res; a.sentado = 0; });
    a.virar = (x, z) => { a.ryAlvo = Math.atan2(x - a.pos.x, z - a.pos.z); };
    a.olharPara = v => { a.olhar = v; };
    a.sentar = v => { a.modo = v ? 'sentado' : 'parado'; };
    a.mostrar = v => { a.visivel = v; g.visible = v; };
    a.atualizar = (dt, t) => atualizar(a, dt, t);
    A.lista.push(a); return a;
  };
  const tmp = new THREE.Vector3();
  function atualizar(a, dt, t) {
    if (!a.visivel) return;
    a.t += dt;
    let mov = 0;
    if (a.modo === 'andando' && a.caminho && a.caminho.length) {
      const alvo = a.caminho[0], dx = alvo.x - a.pos.x, dz = alvo.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.12) { a.caminho.shift(); if (!a.caminho.length) { a.modo = 'parado'; const r = a.resolver; a.resolver = null; if (r) r(); } }
      else {
        // acelera e freia suave; vira o corpo antes de andar muito
        const dirAlvo = Math.atan2(dx, dz), dif = P.angulo(dirAlvo - a.ry);
        a.ry += dif * Math.min(1, dt * 6);
        const fator = Math.max(0.15, Math.cos(Math.min(Math.abs(dif), 1.5))) * Math.min(1, d / 0.5 + 0.35);
        a.velAtual = P.lerp(a.velAtual || 0, a.vel * fator, Math.min(1, dt * 4));
        const passo = Math.min(d, a.velAtual * dt);
        a.pos.x += Math.sin(a.ry) * passo; a.pos.z += Math.cos(a.ry) * passo;
        a.fase += passo / PASSADA * Math.PI * 2; // um ciclo do seno = duas passadas
        mov = Math.min(1, a.velAtual / 1.25);
      }
    } else { a.velAtual = P.lerp(a.velAtual || 0, 0, Math.min(1, dt * 6)); }
    if (a.ryAlvo !== undefined && a.modo !== 'andando') { const dif = P.angulo(a.ryAlvo - a.ry); a.ry += dif * Math.min(1, dt * 4); if (Math.abs(dif) > 0.05) mov = Math.max(mov, 0.25); }
    a.mov = P.lerp(a.mov, mov, Math.min(1, dt * 8));
    if (!a.dirigindo && a.modo !== 'sentado') { const h = P.fis.altura(a.pos.x, a.pos.z, a.pos.y); a.pos.y += (h - a.pos.y) * Math.min(1, dt * 12); }
    a.g.rotation.y = a.ry;
    const bn = a.bn;
    bn.animar(a.fase, a.mov, false, { t: a.t });
    // sentado/dirigindo: quadril e joelho dobrados, maos no volante ou no colo
    const s = a.sentado = P.lerp(a.sentado, (a.modo === 'sentado' || a.dirigindo) ? 1 : 0, Math.min(1, dt * 5));
    if (s > 0.01 && bn.pernas) {
      bn.pernas.forEach(p => { p.quadril.rotation.x = P.lerp(p.quadril.rotation.x, -1.45, s); p.joelho.rotation.x = P.lerp(p.joelho.rotation.x, 1.5, s); });
      bn.corpo.position.y = -0.47 * s;
      if (a.dirigindo) bn.bracos.forEach((b, i) => { b.ombro.rotation.x = P.lerp(b.ombro.rotation.x, -1.05, s); b.ombro.rotation.z = (i ? -1 : 1) * 0.12 * s; b.cot.rotation.x = P.lerp(b.cot.rotation.x, -0.55, s); });
      else bn.bracos.forEach(b => { b.ombro.rotation.x = P.lerp(b.ombro.rotation.x, -0.5, s); b.cot.rotation.x = P.lerp(b.cot.rotation.x, -0.9, s); });
    }
    // gesto ao falar (braco direito) e cabeca acompanhando
    if (a.falando && bn.bracos && s < 0.5) {
      const k = 0.5 + Math.sin(a.t * 2.3) * 0.5, b = bn.bracos[1];
      b.ombro.rotation.x += -0.35 * k; b.cot.rotation.x += -0.6 * k; b.ombro.rotation.z += -0.1 * k;
      bn.tronco.rotation.y += Math.sin(a.t * 1.7) * 0.05;
    }
    if (a.olhar) {
      a.g.updateMatrixWorld(); tmp.copy(a.olhar); a.g.worldToLocal(tmp);
      const yaw = P.clamp(Math.atan2(tmp.x, tmp.z), -1.0, 1.0), pitch = P.clamp(-Math.atan2(tmp.y - 1.6, Math.hypot(tmp.x, tmp.z)), -0.5, 0.5);
      bn.cab.rotation.y = P.lerp(bn.cab.rotation.y, yaw, Math.min(1, dt * 5)); bn.cab.rotation.x = P.lerp(bn.cab.rotation.x, pitch, Math.min(1, dt * 5));
    } else { bn.cab.rotation.y *= 1 - Math.min(1, dt * 3); }
    if (a.falando) bn.cab.rotation.x += Math.sin(a.t * 7.3) * 0.015;
  }
  // pessoa entra no banco do motorista (fica presa ao carro) e sai pela porta do motorista
  A.embarcar = (a, v) => { a.caminho = null; a.modo = 'parado'; v.g.add(a.g); a.g.position.set(-0.42, 0.64, -0.02); a.ry = 0; a.dirigindo = true; a.olhar = null; a.sentado = 1; };
  A.desembarcar = (a, v) => {
    v.g.updateMatrixWorld(); const p = new THREE.Vector3(-1.45, 0, 0.3).applyMatrix4(v.g.matrixWorld);
    P.cena.add(a.g); a.dirigindo = false; a.sentado = 0; a.colocar(p.x, p.z, v.g.rotation.y - Math.PI / 2);
    P.audio.tocar('carro_porta', { pos: p, vol: 0.8 }) || P.audio.tocar('porta_bate', { pos: p, vol: 0.4 });
    return p;
  };
  A.atualizar = (dt, t) => { for (const a of A.lista) a.atualizar(dt, t); for (const v of A.veiculos) atualizarVeiculo(v, dt); };
  A.remover = a => { if (a.g.parent) a.g.parent.remove(a.g); A.lista = A.lista.filter(x => x !== a); };

  // ------------------------------- caminhonete -------------------------------
  A.caminhonete = function (o) {
    o = Object.assign({ cor: 0x6a2a22, cena: P.cena }, o || {});
    const g = new THREE.Group(), corpo = new THREE.Group(); g.add(corpo); o.cena.add(g);
    const tinta = P.mat(o.cor, { roughness: 0.32, metalness: 0.55 }), preto = P.mat(0x141414, { roughness: 0.6 }), cromo = P.mat(0xc8ccd0, { roughness: 0.2, metalness: 1 });
    const vidro = new THREE.MeshStandardMaterial({ color: 0x1a2228, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.55 });
    const B = (w, h, d, m, x, y, z) => P.caixa(corpo, w, h, d, m, x, y, z, 0, 2);
    // chassi, capo, cabine, cacamba
    B(1.9, 0.5, 5.2, tinta, 0, 0.78, 0);
    const capo = B(1.86, 0.3, 1.55, tinta, 0, 1.15, 1.75); capo.rotation.x = 0.04;
    // cabine oca (portas, painel e parede de tras), para a camera poder ficar dentro com o motorista
    [-0.9, 0.9].forEach(x => B(0.06, 0.47, 1.7, tinta, x, 1.265, 0.35));
    B(1.86, 0.47, 0.08, tinta, 0, 1.265, 1.17); B(1.86, 0.47, 0.06, tinta, 0, 1.265, -0.48);
    B(1.76, 0.02, 1.6, preto, 0, 1.04, 0.35);
    B(1.78, 0.5, 1.6, vidro, 0, 1.75, 0.35).renderOrder = 2;
    const tetoC = B(1.84, 0.07, 1.62, tinta, 0, 2.03, 0.33);
    B(1.76, 0.02, 1.5, P.mat(0x8a8274, { roughness: 0.95 }), 0, 1.99, 0.33); // forro do teto
    // colunas
    [[-0.9, 1.15], [0.9, 1.15], [-0.9, -0.48], [0.9, -0.48]].forEach(([x, z]) => B(0.07, 0.5, 0.08, tinta, x, 1.75, z));
    // cacamba
    B(1.9, 0.55, 0.08, tinta, 0, 1.28, -2.55); B(0.08, 0.55, 2.0, tinta, -0.91, 1.28, -1.55); B(0.08, 0.55, 2.0, tinta, 0.91, 1.28, -1.55); B(1.75, 0.04, 2.0, preto, 0, 1.03, -1.55);
    // para-choques, grade, farois e lanternas
    B(1.98, 0.2, 0.15, cromo, 0, 0.62, 2.62); B(1.98, 0.2, 0.15, cromo, 0, 0.62, -2.62);
    B(1.3, 0.3, 0.05, preto, 0, 0.98, 2.6); for (let i = 0; i < 5; i++) B(1.25, 0.02, 0.06, cromo, 0, 0.87 + i * 0.055, 2.61);
    const mFarol = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff0c8, emissiveIntensity: 0, roughness: 0.1 });
    const mLant = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff1a10, emissiveIntensity: 0, roughness: 0.3 });
    [-0.72, 0.72].forEach(x => { B(0.3, 0.2, 0.05, mFarol, x, 0.98, 2.61); B(0.14, 0.26, 0.04, mLant, x * 1.22, 1.15, -2.6); });
    // retrovisores, macanetas, volante e banco (aparecem pela janela)
    [-1, 1].forEach(s => { B(0.06, 0.14, 0.2, preto, s * 1.0, 1.62, 1.08); B(0.03, 0.03, 0.12, cromo, s * 0.94, 1.38, 0.0); });
    const mBanco = P.mat(0x4a3e30, { roughness: 0.85 });
    const banco = B(1.6, 0.12, 0.55, mBanco, 0, 1.1, -0.15); B(1.6, 0.62, 0.12, mBanco, 0, 1.44, -0.4); banco.rotation.x = -0.05;
    const volante = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 20), preto); volante.position.set(-0.42, 1.52, 0.66); volante.rotation.x = -0.5; corpo.add(volante);
    P.cil(corpo, 0.025, 0.025, 0.4, preto, -0.42, 1.42, 0.82, 6).rotation.x = -0.9; // coluna da direcao
    B(1.7, 0.2, 0.32, preto, 0, 1.44, 1.0); // painel
    B(0.5, 0.08, 0.02, P.mat(0x2a2a20, { emissive: 0x3a2a10, emissiveIntensity: 0.4 }), -0.42, 1.5, 0.84); // mostradores
    const espelho = B(0.22, 0.07, 0.03, preto, 0, 1.9, 1.05); espelho.rotation.x = 0.2; // retrovisor interno
    // rodas
    const rodas = [];
    [[-0.86, 1.62], [0.86, 1.62], [-0.86, -1.62], [0.86, -1.62]].forEach(([x, z]) => {
      const r = new THREE.Group(); r.position.set(x, 0.42, z); g.add(r);
      const pn = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 20), P.mat(0x1a1a1a, { roughness: 0.9 })); pn.rotation.z = Math.PI / 2; pn.castShadow = true; r.add(pn);
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.31, 12), cromo); ar.rotation.z = Math.PI / 2; r.add(ar);
      rodas.push(r);
    });
    // luz dos farois
    const farois = [-0.72, 0.72].map(x => {
      const sl = new THREE.SpotLight(0xfff2d8, 0, 60, 0.42, 0.55, 1.6); sl.position.set(x, 1.0, 2.7); const alvo = new THREE.Object3D(); alvo.position.set(x * 1.4, 0, 14); g.add(sl, alvo); sl.target = alvo; return sl;
    });
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    J.corrigirCores(g);
    const v = { g, corpo, rodas, farois, mFarol, mLant, s: 0, vel: 0, ligados: false, curva: null, compr: 1, motor: null, frear: 0 };
    v.farol = (on, k) => { v.ligados = on; const i = on ? (k || 1) : 0; farois.forEach(f => { f.intensity = i * 6; }); mFarol.emissiveIntensity = i * 3; mLant.emissiveIntensity = on ? 1.2 : 0; };
    v.colocar = (x, z, ry) => { g.position.set(x, P.terreno.altura(x, z), z); g.rotation.y = ry || 0; v.curva = null; return v; };
    // segue a curva da estrada: s em metros
    v.naCurva = (curva, s) => { v.curva = curva; v.compr = curva.getLength(); v.s = s; posCurva(v); return v; };
    v.dirigir = (s1, vel) => new Promise(res => { v.alvoS = s1; v.velMax = vel || 9; v.resolver = res; });
    v.motorLigado = on => {
      if (on && !v.motor) v.motor = P.audio.laco('motor', { pos: g.position, vol: 0.7, canal: 'sfx', ref: 4, roll: 0.9, subida: 0.6 });
      if (!on && v.motor) { v.motor.parar(0.8); v.motor = null; }
    };
    A.veiculos.push(v); v.farol(false);
    return v;
  };
  const tg = new THREE.Vector3();
  function posCurva(v) {
    const u = P.clamp(v.s / v.compr, 0, 1), p = v.curva.getPointAt(u); v.curva.getTangentAt(u, tg);
    v.g.position.set(p.x, P.terreno.altura(p.x, p.z), p.z); v.g.rotation.y = Math.atan2(tg.x, tg.z) + (v.giro || 0);
    // inclina no morro
    const dy = P.terreno.altura(p.x + tg.x * 1.6, p.z + tg.z * 1.6) - P.terreno.altura(p.x - tg.x * 1.6, p.z - tg.z * 1.6);
    v.corpo.rotation.x = -Math.atan2(dy, 3.2) * 0.9;
  }
  function atualizarVeiculo(v, dt) {
    if (v.curva && v.alvoS !== undefined) {
      const falta = v.alvoS - v.s, dir = Math.sign(falta);
      const alvoV = Math.min(v.velMax, Math.sqrt(Math.abs(falta) * 2 * 2.2)) * dir;
      v.vel += (alvoV - v.vel) * Math.min(1, dt * 1.2);
      v.s += v.vel * dt;
      if (Math.abs(falta) < 0.05 || (dir > 0 && v.s >= v.alvoS) || (dir < 0 && v.s <= v.alvoS)) { v.s = v.alvoS; v.vel = 0; v.alvoS = undefined; const r = v.resolver; v.resolver = null; if (r) r(); }
      posCurva(v);
    }
    // manobra para ir embora: vira de frente para a descida devagar
    if (v.re !== undefined) { const alvo = v.re ? Math.PI : 0; v.giro = (v.giro || 0) + (alvo - (v.giro || 0)) * Math.min(1, dt * 0.9); if (v.curva && v.alvoS === undefined) posCurva(v); }
    v.rodas.forEach(r => { r.rotation.x += (v.re ? -1 : 1) * v.vel * dt / 0.42; });
    if (v.motor) { v.motor.pos(v.g.position.x, v.g.position.y + 1, v.g.position.z); v.motor.taxa(0.8 + Math.abs(v.vel) / 14); }
    v.corpo.position.y = Math.sin(performance.now() / 1000 * 31) * 0.004 * (v.motor ? 1 : 0);
  }
})(J.p2);
