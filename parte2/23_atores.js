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
    const add = (geo, m, x, y, z, rx, ry, rz) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx || 0, ry || 0, rz || 0); corpo.add(me); return me; };
    const plast = P.mat(0x1c1c1e, { roughness: 0.75 }), borr = P.mat(0x141414, { roughness: 0.92 }), aro = P.mat(0xb8bcc2, { roughness: 0.28, metalness: 0.9 });
    const vidroD = vidro.clone(); vidroD.side = THREE.DoubleSide;
    // ---- lateral da caminhonete: um perfil so (capo, cabine com janelas, cacamba e os arcos das rodas), com borda arredondada
    // cabine dupla (o.dupla): a cabine cresce DZ para tras, com banco de tras e porta traseira; o eixo de tras recua e a cacamba encurta
    const DZ = o.dupla ? 0.9 : 0, ET = o.dupla ? -1.95 : -1.62, ZC = -0.5 - DZ;
    const perfil = new THREE.Shape(); const Z0 = -2.62, BX = 0.6;
    perfil.moveTo(Z0, 0.64);
    [ET, 1.62].forEach(c => { const a0 = Math.asin((BX - 0.42) / 0.52); perfil.lineTo(c - 0.52 * Math.cos(a0), BX); for (let i = 0; i <= 14; i++) { const a = Math.PI - a0 - (Math.PI - 2 * a0) * i / 14; perfil.lineTo(c + 0.52 * Math.cos(a), 0.42 + 0.52 * Math.sin(a)); } });
    perfil.lineTo(2.58, BX); perfil.quadraticCurveTo(2.68, 0.62, 2.67, 0.9); perfil.quadraticCurveTo(2.66, 1.2, 2.45, 1.25);
    perfil.lineTo(1.25, 1.33); perfil.lineTo(0.78, 1.96); perfil.quadraticCurveTo(0.7, 2.05, 0.55, 2.05); perfil.lineTo(-0.32 - DZ, 2.05); perfil.quadraticCurveTo(-0.48 - DZ, 2.04, -0.49 - DZ, 1.9);
    perfil.lineTo(ZC, 1.33); perfil.lineTo(Z0 + 0.04, 1.33); perfil.quadraticCurveTo(Z0, 1.33, Z0, 1.27); perfil.lineTo(Z0, 0.64);
    const janF = [[0.38, 1.46], [1.12, 1.46], [0.7, 1.94], [0.38, 1.94]], janT = [[-0.4, 1.46], [0.26, 1.46], [0.26, 1.94], [-0.38, 1.94]];
    const janR = [[-0.4 - DZ, 1.46], [-0.55, 1.46], [-0.55, 1.94], [-0.38 - DZ, 1.94]], JAN = o.dupla ? [janF, janT, janR] : [janF, janT];
    JAN.forEach(j => { const h = new THREE.Path(); h.moveTo(j[0][0], j[0][1]); for (let i = j.length - 1; i >= 1; i--) h.lineTo(j[i][0], j[i][1]); perfil.holes.push(h); });
    const geoLado = new THREE.ExtrudeGeometry(perfil, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 14 });
    [-1, 1].forEach(sd => {
      add(geoLado, tinta, sd > 0 ? 0.94 : -0.89, 0, 0, 0, -Math.PI / 2, 0);
      // vidro das janelas laterais
      JAN.forEach(j => { const sh = new THREE.Shape(); sh.moveTo(j[0][0], j[0][1]); j.slice(1).forEach(q => sh.lineTo(q[0], q[1])); add(new THREE.ShapeGeometry(sh), vidroD, sd * 0.915, 0, 0, 0, -Math.PI / 2, 0).renderOrder = 2; });
      // frisos das portas, macaneta, retrovisor, estribo e moldura preta dos arcos
      B(0.012, 0.78, 0.012, plast, sd * 0.97, 1.0, -0.47); B(0.012, 0.66, 0.012, plast, sd * 0.97, 1.05, 1.17); B(0.012, 0.012, 1.62, plast, sd * 0.97, 0.63, 0.35);
      B(0.03, 0.035, 0.15, aro, sd * 0.985, 1.3, -0.28);
      if (o.dupla) { B(0.012, 0.74, 0.012, plast, sd * 0.97, 1.02, ZC + 0.03); B(0.012, 0.012, DZ - 0.05, plast, sd * 0.97, 0.66, ZC + DZ / 2); B(0.03, 0.035, 0.15, aro, sd * 0.985, 1.3, -0.62 - DZ * 0.5); }
      B(0.14, 0.03, 0.03, plast, sd * 1.0, 1.5, 1.0); const ret = B(0.07, 0.17, 0.24, plast, sd * 1.09, 1.55, 1.0); ret.rotation.y = sd * 0.15; B(0.012, 0.14, 0.2, P.mat(0x9aa6b0, { roughness: 0.05, metalness: 1 }), sd * 1.09 - sd * 0.0, 1.55, 0.88);
      P.cil(corpo, 0.04, 0.04, 1.55 + DZ * 0.5, aro, sd * 1.0, 0.52, 0.35 - DZ * 0.25, 10, Math.PI / 2);
      [ET, 1.62].forEach(c => { add(new THREE.TorusGeometry(0.53, 0.05, 8, 24, Math.PI), plast, sd * 0.955, 0.42, c, 0, Math.PI / 2 * sd, 0).rotation.order = 'YXZ'; });
    });
    // ---- partes que ligam os dois lados
    const capo = add(new THREE.BoxGeometry(1.84, 0.05, 1.24), tinta, 0, 1.3, 1.85, 0.065); capo.position.y = 1.29;
    B(1.78, 0.62, 1.3, tinta, 0, 0.95, 1.88);                              // bloco do motor (embaixo do capo)
    B(1.84, 0.05, 0.94 + DZ, tinta, 0, 2.05, 0.12 - DZ / 2);                             // teto
    const pb = add(new THREE.BoxGeometry(1.78, 0.8, 0.02), vidroD, 0, 1.68, 0.985, -0.6435); pb.renderOrder = 2; // para-brisa
    B(1.82, 0.05, 0.06, tinta, 0, 1.34, 1.24); B(1.82, 0.05, 0.08, tinta, 0, 2.0, 0.74);
    B(1.78, 0.32, 0.06, tinta, 0, 1.17, ZC); B(1.78, 0.16, 0.06, tinta, 0, 1.98, ZC); const vt = B(1.6, 0.46, 0.02, vidroD, 0, 1.68, ZC + 0.01); vt.renderOrder = 2; // parede de tras e vidro de tras
    B(1.78, 0.04, 1.6 + DZ, preto, 0, 1.04, 0.35 - DZ / 2);                              // assoalho
    B(1.76, 0.02, 0.9 + DZ, P.mat(0x8a8274, { roughness: 0.95 }), 0, 2.02, 0.12 - DZ / 2); // forro do teto
    B(1.78, 0.38, 5.1, preto, 0, 0.72, 0);                                 // chassi por baixo
    // cacamba: assoalho com frisos, tampa traseira com macaneta, bordas
    const CL = ZC + 2.56, CZ = (ZC - 0.02 - 2.58) / 2;
    B(1.78, 0.04, CL, preto, 0, 1.0, CZ); for (let i = -3; i <= 3; i++) B(0.04, 0.02, CL - 0.06, plast, i * 0.24, 1.03, CZ);
    B(1.8, 0.68, 0.07, tinta, 0, 0.98, -2.59); B(0.36, 0.05, 0.03, plast, 0, 1.18, -2.63);
    [-1, 1].forEach(sd => B(0.09, 0.025, CL + 0.06, plast, sd * 0.92, 1.345, CZ));
    // frente: grade com frisos cromados, farois redondos com aro, setas, para-choques
    B(1.36, 0.34, 0.05, preto, 0, 1.03, 2.64);
    for (let i = 0; i < 6; i++) B(1.32, 0.022, 0.03, aro, 0, 0.89 + i * 0.056, 2.665);
    B(0.06, 0.34, 0.035, aro, 0, 1.03, 2.672);
    const mFarol = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xfff0c8, emissiveIntensity: 0, roughness: 0.1 });
    const mLant = new THREE.MeshStandardMaterial({ color: 0x5a0a0a, emissive: 0xff1a10, emissiveIntensity: 0, roughness: 0.3 });
    [-1, 1].forEach(sd => {
      add(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 20), mFarol, sd * 0.78, 1.04, 2.645, Math.PI / 2);
      add(new THREE.TorusGeometry(0.12, 0.02, 8, 22), aro, sd * 0.78, 1.04, 2.67);
      B(0.16, 0.06, 0.03, P.mat(0xd08a20, { roughness: 0.3, emissive: 0x402000, emissiveIntensity: 0.3 }), sd * 0.78, 0.86, 2.66);
      B(0.12, 0.3, 0.05, mLant, sd * 0.86, 1.12, -2.645); B(0.1, 0.06, 0.05, P.mat(0xeeeeee, { roughness: 0.2 }), sd * 0.86, 0.93, -2.645);
    });
    [2.7, -2.7].forEach(z => { P.cil(corpo, 0.09, 0.09, 2.0, aro, 0, 0.64, z, 14, 0, Math.PI / 2); });
    B(0.36, 0.12, 0.02, P.mat(0xe8e4d8, { roughness: 0.5 }), 0, 0.64, -2.79); // placa
    // ---- por dentro (aparece na primeira pessoa): painel, volante com raios, bancos, alavanca, quebra-sois
    const mBanco = P.mat(0x4a3e30, { roughness: 0.85 });
    const banco = B(1.6, 0.14, 0.55, mBanco, 0, 1.1, -0.15); banco.rotation.x = -0.05; const encosto = B(1.6, 0.6, 0.12, mBanco, 0, 1.44, -0.4); encosto.rotation.x = -0.12;
    [-0.42, 0.42].forEach(x => B(0.3, 0.2, 0.1, mBanco, x, 1.84, -0.45));
    if (o.dupla) { // banco de tras
      const b2 = B(1.6, 0.14, 0.5, mBanco, 0, 1.1, -1.05); b2.rotation.x = -0.05; const e2 = B(1.6, 0.6, 0.12, mBanco, 0, 1.44, -1.3); e2.rotation.x = -0.14;
      [-0.42, 0.42].forEach(x => B(0.3, 0.2, 0.1, mBanco, x, 1.84, -1.34));
      B(1.6, 0.5, 0.04, P.mat(0x2a241c, { roughness: 0.9 }), 0, 1.36, -0.47); // costas do banco da frente
    }
    B(1.74, 0.2, 0.34, plast, 0, 1.38, 1.02); const tampo = add(new THREE.CylinderGeometry(0.1, 0.1, 1.74, 12, 1, false, 0, Math.PI), plast, 0, 1.48, 0.98, 0, 0, Math.PI / 2); tampo.rotation.set(0, 0, Math.PI / 2);
    const capuz = add(new THREE.CylinderGeometry(0.12, 0.12, 0.46, 14, 1, false, 0, Math.PI), plast, -0.42, 1.54, 0.9, 0, 0, Math.PI / 2);
    B(0.4, 0.1, 0.02, P.mat(0x101410, { emissive: 0x7a9a50, emissiveIntensity: 0.55, roughness: 0.4 }), -0.42, 1.52, 0.86); // mostradores acesos
    [-0.52, -0.32].forEach(x => add(new THREE.TorusGeometry(0.04, 0.006, 6, 16), aro, x, 1.52, 0.85));
    const volG = new THREE.Group(); volG.position.set(-0.42, 1.52, 0.66); volG.rotation.x = -0.5; corpo.add(volG);
    const vol = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 28), plast); volG.add(vol);
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 2.1; const r = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.015), plast); r.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0); r.rotation.z = a; volG.add(r); }
    const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14), plast); cubo.rotation.x = Math.PI / 2; volG.add(cubo);
    P.cil(corpo, 0.03, 0.03, 0.4, plast, -0.42, 1.42, 0.82, 8).rotation.x = -0.9; // coluna da direcao
    P.cil(corpo, 0.012, 0.012, 0.3, aro, 0.05, 1.2, 0.62, 6).rotation.x = 0.35; add(new THREE.SphereGeometry(0.035, 10, 8), plast, 0.05, 1.34, 0.67); // cambio
    const espelho = B(0.24, 0.07, 0.03, preto, 0, 1.92, 0.72); espelho.rotation.x = 0.2; // retrovisor interno
    [-0.42, 0.42].forEach(x => { const qs = B(0.4, 0.02, 0.2, P.mat(0x8a8274, { roughness: 0.95 }), x, 1.98, 0.62); qs.rotation.x = 0.15; });
    // ---- rodas: pneu com banda, aro de 6 raios e calota
    const rodas = [];
    const gPneu = new THREE.TorusGeometry(0.3, 0.12, 12, 28), gAro = new THREE.CylinderGeometry(0.21, 0.21, 0.2, 20), gCal = new THREE.CylinderGeometry(0.07, 0.08, 0.24, 14);
    [[-0.86, 1.62], [0.86, 1.62], [-0.86, ET], [0.86, ET]].forEach(([x, z]) => {
      const r = new THREE.Group(); r.position.set(x, 0.42, z); g.add(r);
      const pn = new THREE.Mesh(gPneu, borr); pn.rotation.y = Math.PI / 2; pn.scale.set(1, 1, 1.15); r.add(pn);
      const ar = new THREE.Mesh(gAro, aro); ar.rotation.z = Math.PI / 2; r.add(ar);
      const cal = new THREE.Mesh(gCal, aro); cal.rotation.z = Math.PI / 2; r.add(cal);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, rr = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.045), plast); rr.position.set(Math.sign(x) * 0.105, Math.sin(a) * 0.12, Math.cos(a) * 0.12); rr.rotation.x = -a; rr.rotation.order = 'XYZ'; rr.rotation.set(-a, 0, 0); rr.scale.set(1, 1, 1); rr.geometry = new THREE.BoxGeometry(0.02, 0.03, 0.19); rr.position.set(Math.sign(x) * 0.105, Math.sin(a) * 0.1, Math.cos(a) * 0.1); r.add(rr); }
      rodas.push(r);
    });
    // luz dos farois
    const farois = [-0.72, 0.72].map(x => {
      const sl = new THREE.SpotLight(0xfff2d8, 0, 60, 0.42, 0.55, 1.6); sl.position.set(x, 1.0, 2.7); const alvo = new THREE.Object3D(); alvo.position.set(x * 1.4, 0, 14); g.add(sl, alvo); sl.target = alvo; return sl;
    });
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    J.corrigirCores(g);
    const v = { g, corpo, rodas, farois, mFarol, mLant, s: 0, dupla: !!o.dupla,
      // lugares: [x, z] de onde a pessoa senta (mesma altura do motorista) e [x, y, z] dos olhos
      assentos: (o.dupla ? [[-0.42, -0.02], [0.42, -0.02], [-0.42, -0.9], [0.42, -0.9]] : [[-0.42, -0.02], [0.42, -0.02]]).map(([x, z]) => ({ x, z, olhos: z < -0.5 ? [Math.sign(x) * 0.17, 1.87, z - 0.06] : [x, 1.82, z - 0.08] })), /* atras: olha pelo meio, entre os encostos */ vel: 0, ligados: false, curva: null, compr: 1, motor: null, frear: 0 };
    // maos do motorista no volante (so na primeira pessoa: o corpo do ator fica escondido)
    v.maosVolante = (on, corPele, corManga) => {
      if (on && !v._maos && J.anat) {
        const mp = P.mat(corPele || 0xc98e6a, { roughness: 0.6 }), mm = P.mat(corManga || 0x23272c, { roughness: 0.9 }), gm = new THREE.Group(); volG.add(gm); v._maos = gm;
        [-1, 1].forEach(sd => {
          const h = new THREE.Group(); h.position.set(sd * 0.175, 0.06, 0.035); h.rotation.set(-1.25, 0, sd * 0.75); gm.add(h);
          const hh = new THREE.Group(); hh.rotation.y = Math.PI; h.add(hh); J.anat.mao(hh, mp, sd, { escala: 1.0, dedos: 4, curva: 1.15 }); // costas da mao para cima, dedos por baixo do aro
          // manga: do punho ate o ombro (o ombro fica atras do volante, na altura do peito)
          volG.updateMatrix(); const inv = volG.matrix.clone().invert();
          const ombro = new THREE.Vector3(-0.42 + sd * 0.22, 1.42, -0.15).applyMatrix4(inv), punho0 = h.position.clone(), punho = punho0.clone().add(ombro.clone().sub(punho0).normalize().multiplyScalar(0.09));
          const dir = ombro.clone().sub(punho), L = dir.length();
          const manga = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, L, 12), mm); manga.position.copy(punho).addScaledVector(dir, 0.5);
          manga.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); gm.add(manga);
        });
        J.corrigirCores(gm);
      }
      if (v._maos) v._maos.visible = !!on;
    };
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
