// parte2/atores.js — as pessoas (Ethan, Robert, Daniel, Thomas e o vulto) feitas com o mesmo boneco do jogo,
// andando de verdade (pes acompanham a velocidade, sem deslizar), sentando, dirigindo e gesticulando;
// e as caminhonetes, com farois que acendem e rodas que giram.
(function (P) {
  const A = P.atores = { lista: [], veiculos: [] };
  const ROUPAS = {
    ethan: { pele: 'pele0', roupa: 'roupa1', chapeu: 'chapeu0', extra: 'extra1', lanterna: 'lant0', cabelo: 'topete', corCabelo: 0x3a2416 },
    robert: { pele: 'pele0', roupa: 'roupa5', chapeu: 'chapeu0', extra: 'extra1', lanterna: 'lant0', cabelo: 'curto', corCabelo: 0x8a8782 },
    daniel: { pele: 'pele1', roupa: 'roupa4', chapeu: 'chapeu2', extra: 'extra1', lanterna: 'lant0', cabelo: 'cacheado' },
    thomas: { pele: 'pele2', roupa: 'roupa0', chapeu: 'chapeu1', extra: 'extra1', lanterna: 'lant0', cabelo: 'raspado' },
    vulto: { pele: 'pele0', roupa: 'roupa4', chapeu: 'chapeu3', extra: 'extra1', lanterna: 'lant0', cabelo: 'raspado' }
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
    a.t += dt; if (a.At) { P.pk.posar(a, dt); return; } // (sentado na caminhonete nova: ver 24_caminhonete.js)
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
    bn.animar(a.fase, a.mov, false, { t: a.t, porMetro: Math.PI * 2 / PASSADA });
    // sentado/dirigindo: quadril e joelho dobrados, maos no volante ou no colo
    const s = a.sentado = P.lerp(a.sentado, (a.modo === 'sentado' || a.dirigindo) ? 1 : 0, Math.min(1, dt * 5));
    if (s > 0.01 && bn.pernas) {
      bn.pernas.forEach(p => { p.quadril.rotation.x = P.lerp(p.quadril.rotation.x, -1.45, s); p.joelho.rotation.x = P.lerp(p.joelho.rotation.x, 1.5, s); });
      bn.corpo.position.y = -0.47 * s;
      if (a.dirigindo) bn.bracos.forEach((b, i) => { b.ombro.rotation.x = P.lerp(b.ombro.rotation.x, -1.05, s); b.ombro.rotation.z = (i ? -1 : 1) * 0.12 * s; b.cot.rotation.x = P.lerp(b.cot.rotation.x, -0.55, s); });
      else bn.bracos.forEach(b => { b.ombro.rotation.x = P.lerp(b.ombro.rotation.x, -0.5, s); b.cot.rotation.x = P.lerp(b.cot.rotation.x, -0.9, s); });
    }
    // empurra a porta do carro com a mao direita ao descer
    if (a.empurra > 0 && bn.bracos) { a.empurra = Math.max(0, a.empurra - dt / 1.1); const k = Math.sin(Math.PI * Math.min(1, 1.15 - a.empurra * 1.02)), b = bn.bracos.find(q => q.ombro.position.x < 0) || bn.bracos[1]; if (k > 0) { b.ombro.rotation.x -= 1.15 * k; b.ombro.rotation.z -= 0.20 * k; b.cot.rotation.x -= 0.25 * k; } }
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
    if (bn.boca) bn.boca(a.falando ? Math.max(0, Math.sin(a.t * 9.1) * 0.6 + Math.sin(a.t * 14.7) * 0.5) * 0.75 : 0); // (a boca mexe de verdade quando fala)
  }
  // pessoa entra no banco do motorista (fica presa ao carro) e sai pela porta do motorista (lado esquerdo do carro: +x)
  A.embarcar = (a, v) => { if (a.At) A.sairDoCarro(a); a.caminho = null; a.modo = 'parado'; a.ry = 0; a.dirigindo = true; a.carro = v; a.olhar = null; a.sentado = 1; if (P.pk && P.pk.sentar(a, v, 0)) return; v.g.add(a.g); a.g.position.set(0.42, 0.64, -0.02); };
  A.sairDoCarro = a => { if (a.At) P.pk.levantar(a); if (a.dirigindo) P.cena.add(a.g); a.dirigindo = false; a.primeira = false; a.carro = null; a.sentado = 0; };
  A.desembarcar = (a, v) => {
    const porta = !!(P.pk && P.pk.fecharPorta(v)), M = v.g.matrixWorld; v.g.updateMatrixWorld(); const p = new THREE.Vector3(porta ? 1.46 : 1.45, 0, porta ? -0.62 : 0.3).applyMatrix4(M);
    A.sairDoCarro(a); P.cena.add(a.g); a.empurra = porta ? 1 : 0; a.colocar(p.x, p.z, v.g.rotation.y + (porta ? -0.12 : Math.PI / 2)); // (com a porta nova ele para atras dela e empurra)
    if (!porta) P.audio.tocar('carro_porta', { pos: p, vol: 0.8 }) || P.audio.tocar('porta_bate', { pos: p, vol: 0.4 });
    return p;
  };
  A.atualizar = (dt, t) => { for (const a of A.lista) a.atualizar(dt, t); for (const v of A.veiculos) atualizarVeiculo(v, dt); };
  A.remover = a => { if (a.g.parent) a.g.parent.remove(a.g); A.lista = A.lista.filter(x => x !== a); };

  // ------------------------------- caminhonete -------------------------------
  // texturas do interior da caminhonete (desenhadas uma vez so)
  function texturasCabine() {
    const T = P.tex;
    return {
      tecido: T('cab_tecido', 256, 256, (g, w, h) => { // tecido listrado de banco de caminhonete antiga
        g.fillStyle = '#5b4733'; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#6c563e' : '#4d3b2a'; g.fillRect(x, 0, 22, h); g.fillStyle = '#7d6648'; g.fillRect(x + 22, 0, 3, h); }
        for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(0, y, w, 1); }
        for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(255,240,210,.04)'; g.fillRect(x, 0, 1, h); }
        P.grao(g, w, h, 18);
      }),
      vinil: T('cab_vinil', 256, 256, (g, w, h) => { g.fillStyle = '#2f2721'; g.fillRect(0, 0, w, h); P.manchas(g, w, h, 40, 'rgba(255,230,200,.04)', 30); P.grao(g, w, h, 14); }),
      painel: T('cab_painel', 256, 256, (g, w, h) => { g.fillStyle = '#2b2825'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,250,240'},.05)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } P.grao(g, w, h, 10); }),
      forro: T('cab_forro', 256, 256, (g, w, h) => { g.fillStyle = '#9d9483'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,34,26,.35)'; for (let y = 4; y < h; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < w; x += 8) g.fillRect(x, y, 2, 2); P.grao(g, w, h, 12); }),
      jaqueta: T('cab_jaqueta', 128, 128, (g, w, h) => { g.fillStyle = '#56606a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y, w, 1); } P.grao(g, w, h, 20); }),
      carpete: T('cab_carpete', 256, 256, (g, w, h) => { g.fillStyle = '#2a2826'; g.fillRect(0, 0, w, h); P.grao(g, w, h, 46); }),
      lona: T('cab_lona', 256, 256, (g, w, h) => { g.fillStyle = '#4a5a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2e3a24'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); P.grao(g, w, h, 22); }),
      alto: T('cab_alto', 128, 128, (g, w, h) => { g.fillStyle = '#151413'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3734'; for (let y = 6; y < h; y += 9) for (let x = 6; x < w; x += 9) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); } g.strokeStyle = '#6a6560'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.stroke(); }),
      mapa: T('cab_mapa', 256, 192, (g, w, h) => {
        g.fillStyle = '#e9e1c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9d8b0'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 12 + Math.random() * 25, Math.random() * 3, 0, 7); g.fill(); }
        g.strokeStyle = '#b84a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(10, 150); g.bezierCurveTo(80, 120, 120, 170, 170, 90); g.bezierCurveTo(190, 60, 220, 70, 246, 30); g.stroke();
        g.strokeStyle = '#7a8aa0'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(60, 70, 100, 30, 150, 40); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 3, 0); g.lineTo(w / 3, h); g.moveTo(w * 2 / 3, 0); g.lineTo(w * 2 / 3, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
        g.fillStyle = '#b84a2a'; g.beginPath(); g.arc(212, 52, 5, 0, 7); g.fill(); g.fillStyle = '#3a3428'; g.font = 'bold 13px Georgia'; g.fillText('KESTREL RIDGE', 120, 28);
      }),
      radio: T('cab_radio', 256, 104, (g, w, h) => {
        g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, w, h); g.fillStyle = '#071407'; g.fillRect(62, 18, 132, 38);
        g.fillStyle = '#7cff6a'; g.shadowColor = '#7cff6a'; g.shadowBlur = 8; g.font = 'bold 26px monospace'; g.fillText('FM 98.7', 72, 47); g.shadowBlur = 0;
        g.fillStyle = '#2a2a2a'; for (let i = 0; i < 6; i++) g.fillRect(64 + i * 22, 66, 18, 12);
        g.fillStyle = '#9a9a9a'; g.font = '9px monospace'; for (let i = 0; i < 6; i++) g.fillText(String(i + 1), 70 + i * 22, 76);
        [[30, 50], [226, 50]].forEach(([x, y]) => { g.fillStyle = '#3a3a3a'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = '#5a5a5a'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); });
        g.fillStyle = '#1c1c1c'; g.fillRect(62, 86, 132, 8); // fenda da fita
      }),
      mostradores: T('cab_mostra', 512, 168, (g, w, h) => mostradores(g, w, h, true)), mostradores2: T('cab_mostra2', 512, 168, (g, w, h) => mostradores(g, w, h, false)) // (o 2o sem os ponteiros: na caminhonete nova eles se mexem)
    };
    function mostradores(g, w, h, ponteiros) {
        g.fillStyle = '#050605'; g.fillRect(0, 0, w, h);
        const relogio = (cx, cy, r, max, passo, rot, ang) => {
          g.strokeStyle = '#2a3a22'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r + 4, 0, 7); g.stroke();
          g.shadowColor = '#b8ff8a'; g.shadowBlur = 6; g.strokeStyle = '#c8f0a8'; g.fillStyle = '#c8f0a8'; g.font = 'bold ' + Math.round(r * 0.2) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
          for (let v = 0; v <= max; v += passo / 2) {
            const a = Math.PI * 0.75 + (v / max) * Math.PI * 1.5, grande = v % passo === 0;
            g.lineWidth = grande ? 3 : 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * (grande ? 0.78 : 0.86), cy + Math.sin(a) * r * (grande ? 0.78 : 0.86)); g.lineTo(cx + Math.cos(a) * r * 0.97, cy + Math.sin(a) * r * 0.97); g.stroke();
            if (grande) g.fillText(String(v), cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6);
          }
          g.shadowBlur = 0; g.font = Math.round(r * 0.16) + 'px Arial'; g.fillStyle = '#8fb07a'; g.fillText(rot, cx, cy + r * 0.42);
          if (ponteiros) { g.strokeStyle = '#ff7a1a'; g.shadowColor = '#ff7a1a'; g.shadowBlur = 8; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * r * 0.85, cy + Math.sin(ang) * r * 0.85); g.stroke(); }
          g.shadowBlur = 0; g.fillStyle = '#222'; g.beginPath(); g.arc(cx, cy, r * 0.09, 0, 7); g.fill();
        };
        relogio(150, 86, 70, 120, 20, 'km/h', Math.PI * 0.75 + 0.42 * Math.PI * 1.5);
        relogio(362, 86, 70, 6, 1, 'x1000 rpm', Math.PI * 0.75 + 0.3 * Math.PI * 1.5);
        relogio(46, 96, 32, 4, 2, 'COMB', Math.PI * 0.75 + 0.62 * Math.PI * 1.5);
        relogio(466, 96, 32, 4, 2, 'TEMP', Math.PI * 0.75 + 0.45 * Math.PI * 1.5);
        g.fillStyle = '#c8f0a8'; g.font = 'bold 15px monospace'; g.textAlign = 'center'; g.fillText('084217', 150, 150);
    }
  }
  A.texturasCabine = texturasCabine;
  // pinheirinho cheiroso pendurado no espelho (balanca com o carro)
  A.pinheirinho = () => {
    const cheiro = new THREE.Group(), fio = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.09, 4), P.mat(0xd8d0c0)); fio.position.y = -0.045; cheiro.add(fio);
    const arv = new THREE.Shape(); arv.moveTo(0, 0); [[0.03, -0.035], [0.015, -0.035], [0.035, -0.07], [0.012, -0.07], [0.012, -0.085], [-0.012, -0.085], [-0.012, -0.07], [-0.035, -0.07], [-0.015, -0.035], [-0.03, -0.035], [0, 0]].forEach(q => arv.lineTo(q[0], q[1]));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(arv), P.mat(0x2f7a3a, { roughness: 0.8, side: THREE.DoubleSide })); m.position.y = -0.09; cheiro.add(m); return cheiro;
  };
  // a caminhonete simples: aparelho fraco, ou enquanto o pacote de modelos nao chega
  function simples(v, o) {
    const g = v.eixos, corpo = v.corpo;
    const tinta = P.mat(o.cor, { roughness: 0.32, metalness: 0.55 }), preto = P.mat(0x141414, { roughness: 0.6 }), cromo = P.mat(0xc8ccd0, { roughness: 0.2, metalness: 1 });
    const vidro = new THREE.MeshStandardMaterial({ color: 0x74827e, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false });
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
    // ---- por dentro (aparece na primeira pessoa): painel moldado com mostradores acesos, radio, saidas de ar, porta-luvas,
    //      bancos estofados de tecido com costura, apoio de cabeca, portas forradas com manivela, teto forrado, carpete e pedais
    const tx = texturasCabine(), uvK = (g, k) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k); return g; };
    const mTecido = P.matTex(tx.tecido, 0xffffff, { roughness: 0.96 }), mVinil = P.matTex(tx.vinil, 0xffffff, { roughness: 0.58 });
    const mPainel = P.matTex(tx.painel, 0xffffff, { roughness: 0.72 }), mForro = P.matTex(tx.forro, 0xffffff, { roughness: 1 }), mCarpete = P.matTex(tx.carpete, 0xffffff, { roughness: 1 });
    const mCouro = P.mat(0x1d1a17, { roughness: 0.48 }), mEspelho = P.mat(0x9fb0bc, { roughness: 0.04, metalness: 1 });
    const internos = [mTecido, mVinil, mPainel, mForro, mCarpete, mCouro];
    internos.forEach(m => { if (m.map) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.22; } else { m.emissive = m.color.clone(); m.emissiveIntensity = 0.5; } });
    const BT = (w, h, d, m, x, y, z, esc) => P.caixa(corpo, w, h, d, m, x, y, z, 0, esc || 0.35);
    // almofada: caixa de cantos arredondados (estofado)
    const almofada = (w, h, d, r, m, x, y, z, rx, k) => {
      r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001); const s = new THREE.Shape(), x0 = -w / 2, y0 = -h / 2;
      s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
      s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
      const b = Math.min(r * 0.9, d * 0.4), g2 = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.85, bevelSegments: 3, curveSegments: 5 });
      g2.translate(0, 0, -Math.max(0.001, d - 2 * b) / 2); uvK(g2, k || 3.5);
      const me = new THREE.Mesh(g2, m); me.position.set(x, y, z); me.rotation.x = rx || 0; me.castShadow = me.receiveShadow = true; corpo.add(me); return me;
    };
    // banco: assento, encosto com laterais de vinil e costuras, apoio de cabeca com hastes
    const banco = (x, z, w, cabeca) => {
      almofada(w, 0.15, 0.54, 0.06, mTecido, x, 1.13, z, -0.05);
      const enc = new THREE.Group(); enc.position.set(x, 1.2, z - 0.25); enc.rotation.x = -0.14; corpo.add(enc);
      const e1 = almofada(w, 0.6, 0.15, 0.07, mTecido, 0, 0.3, 0); corpo.remove(e1); enc.add(e1);
      [-1, 1].forEach(sd => { const l = almofada(0.07, 0.58, 0.17, 0.03, mVinil, sd * (w / 2 - 0.035), 0.3, 0.01); corpo.remove(l); enc.add(l); });
      [0.18, 0.4].forEach(yy => { const c = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.008, 0.01), mVinil); c.position.set(0, yy, 0.078); enc.add(c); });
      if (cabeca) {
        [-0.07, 0.07].forEach(px => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), aro); h.position.set(px, 0.64, -0.01); enc.add(h); });
        const ap = almofada(0.27, 0.17, 0.1, 0.05, mTecido, 0, 0.72, -0.01); corpo.remove(ap); enc.add(ap);
      }
      return enc;
    };
    banco(-0.42, -0.15, 0.62, true); banco(0.42, -0.15, 0.62, true); banco(0, -0.15, 0.2, false); // a frente e de banco inteirico 40/20/40
    almofada(0.18, 0.1, 0.4, 0.04, mVinil, 0, 1.31, -0.12); // apoio de braco do meio, abaixado
    if (o.dupla) { banco(-0.42, -1.05, 0.62, true); banco(0.42, -1.05, 0.62, true); banco(0, -1.05, 0.2, false); }
    // ---- painel moldado (perfil de lado puxado na largura da cabine)
    const pf = new THREE.Shape(); pf.moveTo(1.24, 1.08); pf.lineTo(1.24, 1.4); pf.quadraticCurveTo(1.12, 1.5, 0.98, 1.53); pf.lineTo(0.82, 1.53);
    pf.quadraticCurveTo(0.76, 1.52, 0.76, 1.46); pf.lineTo(0.78, 1.16); pf.quadraticCurveTo(0.8, 1.08, 0.9, 1.06); pf.lineTo(1.24, 1.08);
    const gPainel = uvK(new THREE.ExtrudeGeometry(pf, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 10 }), 3);
    add(gPainel, mPainel, 0.86, 0, 0, 0, -Math.PI / 2, 0);
    BT(1.7, 0.02, 0.04, mCouro, 0, 1.535, 0.8); // friso de cima
    // conjunto de mostradores: capuz, vidro, mostradores desenhados e acesos
    const capuz = almofada(0.54, 0.03, 0.16, 0.014, mCouro, 0.42, 1.565, 0.74); capuz.rotation.x = -0.12; // aba por cima dos mostradores
    [-1, 1].forEach(sd => { const ab = BT(0.02, 0.1, 0.12, mCouro, 0.42 + sd * 0.26, 1.515, 0.75); });
    const mMostra = new THREE.MeshStandardMaterial({ map: tx.mostradores, emissiveMap: tx.mostradores, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.35 });
    add(new THREE.PlaneGeometry(0.46, 0.15), mMostra, 0.42, 1.465, 0.752, -0.12, Math.PI, 0);
    const vidroM = add(new THREE.PlaneGeometry(0.47, 0.16), new THREE.MeshStandardMaterial({ color: 0x0a0c0e, roughness: 0.03, metalness: 0.9, transparent: true, opacity: 0.18 }), 0.42, 1.465, 0.746, -0.12, Math.PI, 0); vidroM.renderOrder = 3;
    // radio no meio (visor verde aceso) e saidas de ar com aletas
    const mRadio = new THREE.MeshStandardMaterial({ map: tx.radio, emissiveMap: tx.radio, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.4 });
    BT(0.34, 0.15, 0.06, mCouro, 0.02, 1.3, 0.77); add(new THREE.PlaneGeometry(0.32, 0.13), mRadio, 0.02, 1.3, 0.738, 0, Math.PI, 0);
    [[0.02, 1.44, 0.4], [-0.78, 1.42, 0.16], [0.8, 1.42, 0.16]].forEach(([x, y, w]) => {
      BT(w, 0.07, 0.03, preto, x, y, 0.765); for (let i = 0; i < 4; i++) { const a = BT(w - 0.02, 0.006, 0.02, aro, x, y - 0.024 + i * 0.016, 0.75); a.rotation.x = 0.4; }
    });
    // botoes do ar (tres botoes redondos) e porta-luvas com fecho
    [-0.08, 0.02, 0.12].forEach(x => P.cil(corpo, 0.022, 0.022, 0.03, aro, x, 1.19, 0.775, 12, Math.PI / 2));
    BT(0.5, 0.006, 0.006, preto, -0.5, 1.38, 0.758); BT(0.5, 0.006, 0.006, preto, -0.5, 1.2, 0.772); [-0.25, -0.75].forEach(x => BT(0.006, 0.18, 0.006, preto, x, 1.29, 0.765)); BT(0.08, 0.02, 0.02, aro, -0.5, 1.34, 0.755);
    // mapa dobrado e copo de cafe em cima do painel do carona
    const mapa = add(new THREE.PlaneGeometry(0.3, 0.2), P.matTex(tx.mapa, 0xffffff, { roughness: 0.9, side: THREE.DoubleSide }), -0.5, 1.535, 1.02, -Math.PI / 2 + 0.04, 0, 0.35);
    P.cil(corpo, 0.035, 0.028, 0.11, P.mat(0xe8e2d4, { roughness: 0.7 }), -0.22, 1.18, 0.74, 12); P.cil(corpo, 0.037, 0.037, 0.012, P.mat(0x2a2a2a, { roughness: 0.6 }), -0.22, 1.24, 0.74, 12);
    BT(0.1, 0.05, 0.1, mCouro, -0.22, 1.11, 0.74); // porta-copos
    // ---- volante de couro com raios e buzina
    const volG = new THREE.Group(); volG.position.set(0.42, 1.43, 0.64); volG.rotation.x = 0.45; corpo.add(volG);
    const vol = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 12, 36), mCouro); volG.add(vol);
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 2.1; const r = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.035, 0.018), mCouro); r.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0); r.rotation.z = a; volG.add(r); }
    const buz = almofada(0.12, 0.09, 0.05, 0.035, mCouro, 0, 0, 0); corpo.remove(buz); volG.add(buz);
    const emb = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), aro); emb.position.z = -0.027; emb.rotation.y = Math.PI; volG.add(emb);
    P.cil(corpo, 0.032, 0.04, 0.42, mCouro, 0.42, 1.34, 0.8, 10).rotation.x = -0.95; // coluna da direcao
    [[-1, 0.0], [1, 0.0]].forEach(([sd]) => { const h = BT(0.14, 0.012, 0.012, plast, 0.42 + sd * 0.1, 1.37, 0.72); h.rotation.z = -sd * 0.25; }); // alavancas de seta e limpador
    // cambio com coifa, pedais, carpete
    P.cil(corpo, 0.05, 0.012, 0.1, mCouro, 0.05, 1.13, 0.6, 10); P.cil(corpo, 0.011, 0.011, 0.26, aro, 0.05, 1.24, 0.64, 6).rotation.x = 0.3; add(new THREE.SphereGeometry(0.035, 12, 10), mCouro, 0.05, 1.37, 0.68);
    [[0.58, 0.07], [0.44, 0.07], [0.3, 0.05]].forEach(([x, w]) => { const p = BT(w, 0.08, 0.015, aro, x, 1.17, 0.88); p.rotation.x = 0.5; });
    BT(1.74, 0.012, 1.55 + DZ, mCarpete, 0, 1.065, 0.33 - DZ / 2, 0.3);
    // ---- portas forradas: painel de vinil, apoio de braco, macaneta cromada, manivela do vidro, alto-falante
    const portas = o.dupla ? [[-0.45, 1.15], [ZC + 0.05, -0.52]] : [[-0.45, 1.15]];
    [-1, 1].forEach(sd => portas.forEach(([z0, z1], pi) => {
      const zc = (z0 + z1) / 2, L = z1 - z0 - 0.04, x = sd * 0.845;
      BT(0.03, 0.4, L, mVinil, x, 1.26, zc, 0.3);
      BT(0.035, 0.012, L, mCouro, x - sd * 0.002, 1.455, zc); // friso de cima
      almofada(0.07, 0.05, L * 0.55, 0.02, mCouro, x - sd * 0.035, 1.32, zc - L * 0.08);
      BT(0.012, 0.025, 0.09, aro, x - sd * 0.02, 1.4, z1 - 0.5); // macaneta
      const man = new THREE.Group(); man.position.set(x - sd * 0.02, 1.2, zc + 0.05); corpo.add(man);
      const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 12), aro); disco.rotation.z = Math.PI / 2; man.add(disco);
      const braco = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.08), aro); braco.position.set(-sd * 0.01, 0.0, 0.035); man.add(braco);
      const pega = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.04, 8), mCouro); pega.rotation.z = Math.PI / 2; pega.position.set(-sd * 0.03, 0, 0.075); man.add(pega);
      if (pi === 0) { const af = add(new THREE.CircleGeometry(0.06, 20), P.matTex(tx.alto, 0xffffff, { roughness: 0.8 }), x - sd * 0.017, 1.15, zc + 0.3, 0, -sd * Math.PI / 2, 0); }
    }));
    // ---- teto forrado, luz de teto, quebra-sois de tecido, retrovisor de verdade e o pinheirinho cheiroso
    BT(1.74, 0.02, 0.88 + DZ, mForro, 0, 2.005, 0.12 - DZ / 2, 0.4);
    BT(0.16, 0.015, 0.08, P.mat(0xe8e0c8, { emissive: 0xfff0c8, emissiveIntensity: 0.25, roughness: 0.5 }), 0, 1.99, -0.1);
    [-0.42, 0.42].forEach(x => { const qs = almofada(0.4, 0.018, 0.18, 0.008, mForro, x, 1.975, 0.63); qs.rotation.x = 0.08; });
    BT(0.012, 0.06, 0.012, plast, 0, 1.96, 0.74);
    const esp = almofada(0.25, 0.075, 0.03, 0.03, preto, 0, 1.91, 0.73); esp.rotation.x = 0.18;
    add(new THREE.PlaneGeometry(0.23, 0.058), mEspelho, 0, 1.91, 0.712, 0.18, Math.PI, 0);
    const cheiro = A.pinheirinho(); cheiro.position.set(0, 1.875, 0.72); corpo.add(cheiro);
    // bolsa no banco de tras (no meio, onde ninguem senta)
    if (o.dupla) { const bolsa = almofada(0.34, 0.2, 0.22, 0.08, P.matTex(tx.lona, 0xffffff, { roughness: 0.9 }), 0, 1.3, -1.0); bolsa.rotation.y = 0.3; }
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
    Object.assign(v, { rodas, volG, mFarol, mLant, cheiro, simples: corpo.children.concat(g.children),
      // lugares: [x, z] de onde a pessoa senta (mesma altura do motorista) e [x, y, z] dos olhos (atras: olha pelo meio, entre os encostos)
      assentos: (o.dupla ? [[0.42, -0.02], [-0.42, -0.02], [0.42, -0.9], [-0.42, -0.9]] : [[0.42, -0.02], [-0.42, -0.02]]).map(([x, z]) => ({ x, z, olhos: z < -0.5 ? [Math.sign(x) * 0.17, 1.87, z - 0.06] : [x, 1.82, z - 0.08] })) });
    v.g.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true; } });
    J.corrigirCores(v.g);
  }
  A.caminhonete = function (o) {
    o = Object.assign({ cor: 0x6a2a22, cena: P.cena }, o || {}); const cor = '#' + ('00000' + o.cor.toString(16)).slice(-6);
    const g = new THREE.Group(), corpo = new THREE.Group(), eixos = new THREE.Group(); g.name = 'caminhonete'; g.add(corpo, eixos); o.cena.add(g);
    // luz dos farois
    const farois = [-0.72, 0.72].map(x => {
      const sl = new THREE.SpotLight(0xfff2d8, 0, 60, 0.42, 0.55, 1.6); sl.position.set(x, 1.0, 2.7); const alvo = new THREE.Object3D(); alvo.position.set(x * 1.4, 0, 14); g.add(sl, alvo); sl.target = alvo; return sl;
    });
    const v = { g, corpo, eixos, rodas: [], farois, s: 0, dupla: !!o.dupla, placa: o.placa || '', EF: 1.62, ET: o.dupla ? 1.95 : 1.62, simples: [], novo: false, incl: 0, vel: 0, ligados: false, curva: null, compr: 1, motor: null, frear: 0 };
    // maos do motorista no volante (so na primeira pessoa: o corpo do ator fica escondido)
    v.maosVolante = (on, corPele, corManga) => {
      if (v.novo) { P.pk.primeira(v, on); return; } const volG = v.volG;
      if (on && !v._maos && J.anat) {
        const mp = P.mat(corPele || 0xc98e6a, { roughness: 0.6 }), mm = P.matTex(texturasCabine().jaqueta, corManga || 0xffffff, { roughness: 0.92, emissive: 0x1a1d22 }), gm = new THREE.Group(); volG.add(gm); v._maos = gm;
        [-1, 1].forEach(sd => {
          const h = new THREE.Group(); h.position.set(sd * 0.175, 0.06, 0.035); h.rotation.set(-1.25, 0, sd * 0.75); gm.add(h);
          const hh = new THREE.Group(); hh.rotation.y = Math.PI; h.add(hh); J.anat.mao(hh, mp, sd, { escala: 1.0, dedos: 4, curva: 1.15 }); // costas da mao para cima, dedos por baixo do aro
          // manga: do punho ate o ombro (o ombro fica atras do volante, na altura do peito)
          // antebraco ate o cotovelo (aberto para fora e para baixo) e braco ate o ombro: os bracos entram pelos cantos de baixo da tela
          volG.updateMatrix(); const inv = volG.matrix.clone().invert();
          const ombro = new THREE.Vector3(0.42 + sd * 0.21, 1.46, -0.16).applyMatrix4(inv), cotovelo = new THREE.Vector3(0.42 + sd * 0.4, 1.12, 0.22).applyMatrix4(inv);
          const punho0 = h.position.clone(), punho = punho0.clone().add(cotovelo.clone().sub(punho0).normalize().multiplyScalar(0.08));
          const osso = (a, b, r1, r2) => { const dir = b.clone().sub(a), L = dir.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, L + 0.03, 14), mm); m.position.copy(a).addScaledVector(dir, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); gm.add(m); };
          osso(punho, cotovelo, 0.033, 0.042); osso(cotovelo, ombro, 0.044, 0.05);
          const jt = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), mm); jt.position.copy(cotovelo); gm.add(jt);
          const punhoM = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14), P.mat(0x2a2f36, { roughness: 0.9 })); punhoM.position.copy(punho); punhoM.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cotovelo.clone().sub(punho).normalize()); gm.add(punhoM);
        });
        J.corrigirCores(gm);
      }
      if (v._maos) v._maos.visible = !!on;
    };
    v.farol = (on, k) => { v.ligados = on; const i = on ? (k || 1) : 0; farois.forEach(f => { f.intensity = i * 6 * (f.userData.peso === undefined ? 1 : f.userData.peso); if (f.castShadow) f.shadow.needsUpdate = true; }); v.mFarol.emissiveIntensity = i * 3; v.mLant.emissiveIntensity = on ? 1.2 : 0; };
    v.colocar = (x, z, ry) => { g.position.set(x, chaoCarro(x, z), z); g.rotation.y = ry || 0; v.curva = null; v.incl = corpo.rotation.x = eixos.rotation.x = 0; return v; };
    // segue a curva da estrada: s em metros
    v.naCurva = (curva, s) => { v.curva = curva; v.compr = curva.getLength(); v.s = s; posCurva(v); return v; };
    v.dirigir = (s1, vel) => new Promise(res => { v.alvoS = s1; v.velMax = vel || 9; v.resolver = res; });
    v.depois = (t, f) => { (v.fila = v.fila || []).push({ t, f }); };
    v.motorLigado = on => {
      if (on && !v.motor) v.motor = P.audio.laco('motor', { pos: g.position, vol: 0.7, canal: 'sfx', ref: 4, roll: 0.9, subida: 0.6 });
      if (!on && v.motor) { v.motor.parar(0.8); v.motor = null; }
    };
    if (P.pk && P.pk.pode()) P.pk.montar(v, cor); else { simples(v, o); if (P.pk && J.hd && J.hd.quando) J.hd.quando('torre', () => P.pk.trocar(v, cor)); }
    A.veiculos.push(v); v.farol(false);
    return v;
  };
  const tg = new THREE.Vector3();
  // o chao que aparece na tela embaixo dos pneus: a malha do terreno, ou o cascalho do estacionamento
  const chaoCarro = (x, z) => { const F = P.floresta, T = P.terreno, h = F && F.gPerto ? F.alturaChao(x, z) : T.altura(x, z); return Math.hypot(x - T.EST[0], z - T.EST[1]) < 7.5 ? Math.max(h, T.EST_H + 0.05) : h; };
  A.chaoCarro = chaoCarro;
  function posCurva(v) {
    const u = P.clamp(v.s / v.compr, 0, 1), p = v.curva.getPointAt(u); v.curva.getTangentAt(u, tg);
    // o carro se apoia nas rodas sobre o chao que aparece na tela (a malha do terreno e da estrada), nao sobre a conta lisa
    // do morro: antes, numa lombada da estrada, a frente entrava na terra. Eixo da frente e de tras definem altura e inclinacao;
    // se o chao no meio do carro sobe mais que a folga do chassi, o carro inteiro sobe junto.
    const ry = Math.atan2(tg.x, tg.z) + (v.giro || 0), fx = Math.sin(ry), fz = Math.cos(ry);
    const ef = v.EF, et = v.ET;
    const hf = chaoCarro(p.x + fx * ef, p.z + fz * ef), ht = chaoCarro(p.x - fx * et, p.z - fz * et);
    let ang = Math.atan2(hf - ht, ef + et), y0 = ht + (hf - ht) * et / (ef + et), sobe = 0;
    for (let k = -2.4; k <= 2.41; k += 0.4) { const h = chaoCarro(p.x + fx * k, p.z + fz * k), linha = y0 + Math.tan(ang) * k; if (h - linha > 0.32) sobe = Math.max(sobe, h - linha - 0.32); }
    v.g.position.set(p.x, y0 + sobe, p.z); v.g.rotation.y = ry;
    v.incl = v.corpo.rotation.x = v.eixos.rotation.x = -ang; // (as rodas tambem acompanham o morro)
  }
  function atualizarVeiculo(v, dt) {
    // coisas marcadas para daqui a pouco (abrir a porta, entrar, ligar o motor...)
    if (v.fila && v.fila.length) for (const q of v.fila.slice()) if ((q.t -= dt) <= 0) { const k = v.fila.indexOf(q); if (k >= 0) { v.fila.splice(k, 1); q.f(); } }
    if (v.curva && v.alvoS !== undefined) {
      const falta = v.alvoS - v.s, dir = Math.sign(falta);
      const alvoV = Math.min(v.velMax, Math.sqrt(Math.abs(falta) * 2 * 2.2)) * dir;
      v.vel += (alvoV - v.vel) * Math.min(1, dt * 1.2);
      v.s += v.vel * dt;
      if (Math.abs(falta) < 0.05 || (dir > 0 && v.s >= v.alvoS) || (dir < 0 && v.s <= v.alvoS)) { v.s = v.alvoS; v.vel = 0; v.alvoS = undefined; const r = v.resolver; v.resolver = null; if (r) r(); }
      posCurva(v);
    }
    // farol alto na torre: a sombra das janelas so precisa ser refeita de vez em quando (uma porta que abriu)
    { const f = v.farois[0]; if (f.castShadow && v.ligados && (v.sombraT = (v.sombraT || 0) - dt) <= 0) { v.sombraT = J.mobile ? 5 : 0.6; f.shadow.needsUpdate = true; } }
    // manobra para ir embora: vira de frente para a descida devagar
    if (v.re !== undefined) { const alvo = v.re ? Math.PI : 0; v.giro = (v.giro || 0) + (alvo - (v.giro || 0)) * Math.min(1, dt * 0.9); if (v.curva && v.alvoS === undefined) posCurva(v); }
    v.rodas.forEach(r => { r.rotation.x += (v.re ? -1 : 1) * v.vel * dt / 0.42; });
    if (v.motor) { v.motor.pos(v.g.position.x, v.g.position.y + 1, v.g.position.z); v.motor.taxa(0.8 + Math.abs(v.vel) / 14); }
    v.corpo.position.y = Math.sin(performance.now() / 1000 * 31) * (v.novo ? 0.0014 : 0.004) * (v.motor ? 1 : 0); if (v.novo) P.pk.quadro(v, dt);
    if (v.cheiro) { const tt = performance.now() / 1000; v.cheiro.rotation.z = Math.sin(tt * 2.3) * 0.12 * (v.motor ? 1 : 0.2) - v.vel * 0.004; v.cheiro.rotation.x = Math.sin(tt * 1.7) * 0.08 * (v.motor ? 1 : 0.2) + v.vel * 0.006; }
  }
})(J.p2);
