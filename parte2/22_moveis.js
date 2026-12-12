// parte2/moveis.js — moveis e objetos da torre: cozinha, sala com TV, quarto, banheiro e a cabine
// (computador de 2009, radio, toca-fitas, localizador de incendio, binoculo, armarios). Varios tem partes que mexem.
(function (P) {
  const Mv = P.moveis = {};
  let raiz, M;
  const Y1 = 6, Y2 = 9.2;
  const grupo = (x, y, z, ry, pai) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; (pai || raiz).add(g); return g; };
  const col = (x0, y0, z0, x1, y1, z1, tag) => P.fis.parede(x0, y0, z0, x1, y1, z1, tag || 'movel');
  const matsCache = {};
  const mc = (k, f) => matsCache[k] || (matsCache[k] = f());
  function mats() {
    const lamb = P.texLambri();
    return {
      madeira: P.matTex(lamb, 0x9a7650, { roughness: 0.55 }),
      madeiraEsc: P.matTex(P.texTabuas(), 0x6a4a30, { roughness: 0.5 }),
      branco: P.mat(0xe8e4da, { roughness: 0.35 }),
      bege: P.mat(0xcfc6ae, { roughness: 0.5 }),
      inox: P.mat(0xb8bcc0, { roughness: 0.25, metalness: 0.85 }),
      preto: P.mat(0x1a1a1a, { roughness: 0.45 }),
      plastico: P.mat(0x2a2c2e, { roughness: 0.55 }),
      metal: P.mat(0x7d8388, { roughness: 0.35, metalness: 0.75 }),
      verde: P.mat(0x4a5a44, { roughness: 0.6, metalness: 0.4 }),
      bancada: P.mat(0xb9ad94, { roughness: 0.35 }),
      sofa: P.matTex(P.texTecido('#5a4a3a', 'sofa'), 0xffffff, { roughness: 0.95 }),
      cobertor: P.matTex(P.texCobertor(), 0xffffff, { roughness: 0.95 }),
      lencol: P.matTex(P.texTecido('#d8d4c8', 'lencol'), 0xffffff, { roughness: 0.95 }),
      cortina: P.matTex(P.texTecido('#6a6248', 'cortina'), 0xffffff, { roughness: 0.95, side: THREE.DoubleSide }),
      tapete: P.matTex(P.tex('tapete', 256, 256, (g, w, h) => { g.fillStyle = '#6a2e24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a060'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 3; g.strokeRect(34, 34, w - 68, h - 68); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(30,40,70,.6)'; g.beginPath(); g.ellipse(w / 2, h / 2, 90 - i * 14, 60 - i * 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(200,160,96,.25)'; } P.grao(g, w, h, 20); }, null), 0xffffff, { roughness: 1 }),
      porcelana: P.mat(0xf2f0ea, { roughness: 0.15 }),
      espelho: new THREE.MeshStandardMaterial({ color: 0xbfc8cc, roughness: 0.02, metalness: 1 }),
      papel: P.mat(0xf0ead8, { roughness: 0.9 }),
      latao: P.mat(0xb8963c, { roughness: 0.3, metalness: 0.9 })
    };
  }

  // tela que brilha (computador, tv, radio): canvas + material sem luz
  function tela(w, h, px, py) {
    const c = document.createElement('canvas'); c.width = px; c.height = py;
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    return { m, c, g: c.getContext('2d'), t };
  }

  Mv.criar = function (cena) {
    raiz = P.torre.raiz; M = mats(); Mv.M = M;
    cozinha(); sala(); quarto(); banheiro(); cabine(); varanda(); chao();
  };

  // ======================= cozinha =======================
  function cozinha() {
    const zf = -2.93;
    // armarios de baixo com portas e puxadores, bancada por cima
    const baixo = (x0, x1) => {
      const g = grupo(0, Y1, 0);
      P.bloco(g, x0, 0.1, zf, x1, 0.86, zf + 0.58, M.madeira, 0.8);
      P.bloco(g, x0 + 0.02, 0, zf + 0.04, x1 - 0.02, 0.1, zf + 0.52, M.preto, 1);
      P.bloco(g, x0 - 0.01, 0.86, zf, x1 + 0.01, 0.9, zf + 0.62, M.bancada, 0.6);
      const n = Math.max(1, Math.round((x1 - x0) / 0.5));
      for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; P.bloco(g, a + 0.015, 0.14, zf + 0.58, b - 0.015, 0.82, zf + 0.6, M.madeiraEsc, 0.6); P.caixa(g, 0.1, 0.018, 0.025, M.metal, (a + b) / 2, 0.74, zf + 0.62); }
      col(x0, Y1, zf, x1, Y1 + 0.9, zf + 0.62);
    };
    baixo(-0.45, 0.6); baixo(0.6, 1.85); baixo(1.85, 2.0);
    // pia com cuba e torneira
    const pia = grupo(1.22, Y1 + 0.9, zf + 0.31);
    P.caixa(pia, 0.7, 0.02, 0.44, M.inox, 0, 0.005, 0); P.caixa(pia, 0.6, 0.16, 0.36, P.mat(0x8a9096, { metalness: 0.8, roughness: 0.3, side: THREE.BackSide }), 0, -0.07, 0);
    P.cil(pia, 0.018, 0.018, 0.28, M.inox, 0, 0.14, -0.18, 10); const bico = P.cil(pia, 0.015, 0.015, 0.2, M.inox, 0, 0.28, -0.09, 10, Math.PI / 2);
    P.cil(pia, 0.02, 0.02, 0.05, M.inox, 0.09, 0.03, -0.18); P.cil(pia, 0.02, 0.02, 0.05, M.inox, -0.09, 0.03, -0.18);
    Mv.pia = pia; bico.userData.x = 1;
    P.mundo.reg('pia', pia, () => 'Abrir a torneira', () => { P.audio.tocar('torneira', { pos: P.V3(1.22, Y1 + 1, -2.6), vol: 0.7 }); P.ui.pensar('A água sai marrom por alguns segundos antes de clarear.'); });
    // fogao a gas com 4 bocas e forno
    const fg = grupo(2.37, Y1, zf + 0.33);
    P.caixa(fg, 0.72, 0.9, 0.62, M.branco, 0, 0.45, 0); P.caixa(fg, 0.72, 0.03, 0.62, M.preto, 0, 0.91, 0);
    P.caixa(fg, 0.6, 0.42, 0.02, M.preto, 0, 0.42, 0.315); P.caixa(fg, 0.5, 0.03, 0.03, M.inox, 0, 0.66, 0.34);
    [[-0.17, -0.14], [0.17, -0.14], [-0.17, 0.14], [0.17, 0.14]].forEach(([x, z]) => { P.cil(fg, 0.07, 0.07, 0.02, M.preto, x, 0.93, z, 14); P.cil(fg, 0.035, 0.035, 0.02, M.metal, x, 0.945, z, 10); });
    for (let i = 0; i < 4; i++) P.cil(fg, 0.025, 0.025, 0.03, M.preto, -0.24 + i * 0.16, 0.8, 0.32, 10, Math.PI / 2);
    P.caixa(fg, 0.72, 0.12, 0.05, M.branco, 0, 1.0, -0.29);
    const chaleira = P.cil(fg, 0.08, 0.1, 0.15, P.mat(0x8a2a20, { roughness: 0.3 }), -0.17, 1.02, 0.14, 16);
    chaleira.castShadow = true;
    col(2.0, Y1, zf, 2.75, Y1 + 0.95, zf + 0.66);
    P.mundo.reg('fogao', fg, () => 'Fogão', () => P.ui.pensar('Um fogão a gás. O botijão fica lá embaixo, no galpão.'));
    // geladeira antiga com porta que abre e luz de dentro
    const gl = grupo(3.37, Y1, zf + 0.36);
    P.caixa(gl, 0.78, 1.72, 0.66, M.branco, 0, 0.86, -0.03);
    P.caixa(gl, 0.7, 1.6, 0.6, P.mat(0xd8dcd8, { roughness: 0.6, side: THREE.BackSide }), 0, 0.86, -0.02);
    [0.45, 0.85, 1.2].forEach(y => P.caixa(gl, 0.68, 0.015, 0.55, P.mat(0xcfd6da, { transparent: true, opacity: 0.6 }), 0, y, -0.03));
    // coisas dentro
    P.cil(gl, 0.05, 0.05, 0.25, P.mat(0xf4f4f0), -0.2, 0.98, 0, 10); P.caixa(gl, 0.18, 0.12, 0.12, P.mat(0xc04a2a), 0.12, 0.52, -0.05); P.caixa(gl, 0.12, 0.2, 0.08, P.mat(0x2a5a8a), 0.2, 0.96, -0.08);
    const pivG = grupo(0.39, 0, 0.3, 0, gl); pivG.userData.dinamico = true; const _pg = 0, portaG = P.caixa(pivG, 0.78, 1.7, 0.06, M.branco, -0.39, 0.86, 0.03);
    P.caixa(pivG, 0.03, 0.5, 0.05, M.inox, -0.72, 1.05, 0.09); P.caixa(pivG, 0.78, 0.02, 0.065, P.mat(0xbdbdbd), -0.39, 1.25, 0.03);
    const imas = P.placaTexto(0.16, 0.2, 128, (g, w, h) => { g.fillStyle = '#fffbe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#333'; g.font = '13px sans-serif'; ['LEITE', 'CAFÉ', 'PILHAS AA', 'gás?'].forEach((t, i) => g.fillText('- ' + t, 8, 24 + i * 22)); g.fillStyle = '#c03030'; g.beginPath(); g.arc(w / 2, 8, 6, 0, 7); g.fill(); });
    imas.position.set(-0.4, 1.35, 0.065); pivG.add(imas);
    const luzG = new THREE.PointLight(0xdff0ff, 0, 2.2, 2); luzG.position.set(0, 1.4, 0.1); gl.add(luzG);
    col(2.95, Y1, zf, 3.8, Y1 + 1.75, zf + 0.72);
    let gAberta = false;
    Mv.geladeira = { abrir(v) { gAberta = v; } };
    P.mundo.reg('geladeira', gl, () => gAberta ? 'Fechar a geladeira' : 'Abrir a geladeira', () => {
      gAberta = !gAberta; P.audio.tocar(gAberta ? 'geladeira_abre' : 'geladeira_fecha', { pos: P.V3(3.37, Y1 + 1, -2.4), vol: 0.7 });
      if (gAberta && !Mv._viuGeladeira) { Mv._viuGeladeira = true; P.ui.pensar('Leite vencido de setembro. Alguém saiu daqui com pressa.'); }
    });
    Mv.animGeladeira = dt => { const alvo = gAberta ? -1.9 : 0; pivG.rotation.y += (alvo - pivG.rotation.y) * Math.min(1, dt * 7); luzG.intensity = gAberta ? 0.9 : 0; };
    // armarios de cima
    const cima = (x0, x1) => { const g = grupo(0, Y1, 0); P.bloco(g, x0, 1.45, zf, x1, 2.2, zf + 0.34, M.madeira, 0.8); const n = Math.round((x1 - x0) / 0.45); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; P.bloco(g, a + 0.015, 1.47, zf + 0.34, b - 0.015, 2.18, zf + 0.36, M.madeiraEsc, 0.6); P.caixa(g, 0.02, 0.1, 0.025, M.metal, i % 2 ? a + 0.06 : b - 0.06, 1.55, zf + 0.38); } };
    cima(-0.45, 0.5); cima(1.9, 2.75);
    // micro-ondas e cafeteira (o cafe da manha do dia 2)
    const mo = grupo(-0.05, Y1 + 0.9, zf + 0.28);
    P.caixa(mo, 0.5, 0.3, 0.36, M.branco, 0, 0.15, 0); P.caixa(mo, 0.32, 0.22, 0.01, P.mat(0x1a2224, { roughness: 0.1 }), -0.06, 0.15, 0.181);
    const relMo = tela(0.08, 0.03, 64, 24); relMo.m.position.set(0.17, 0.24, 0.182); mo.add(relMo.m); Mv.relogioMicro = relMo;
    const cf = grupo(0.42, Y1 + 0.9, zf + 0.25);
    P.caixa(cf, 0.2, 0.06, 0.24, M.preto, 0, 0.03, 0); P.caixa(cf, 0.2, 0.34, 0.08, M.preto, 0, 0.2, -0.08); P.caixa(cf, 0.2, 0.08, 0.22, M.preto, 0, 0.36, -0.01);
    const jarra = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.35, roughness: 0.05 })); jarra.position.set(0, 0.13, 0.04); cf.add(jarra);
    const cafe = P.cil(cf, 0.07, 0.075, 0.02, P.mat(0x2a1408, { roughness: 0.2 }), 0, 0.07, 0.04, 14); cafe.scale.y = 0.01; Mv.cafe = cafe;
    const ledCf = P.esfera(cf, 0.008, new THREE.MeshBasicMaterial({ color: 0x330000 }), 0.07, 0.04, 0.121); Mv.ledCafe = ledCf;
    P.mundo.reg('cafeteira', cf, () => 'Cafeteira', () => P.ui.pensar('Ainda tem pó de café no armário. Pelo menos isso.'));
    // canecas
    const caneca = (pai, x, y, z, cor) => { const c = P.cil(pai, 0.04, 0.036, 0.09, P.mat(cor, { roughness: 0.3 }), x, y + 0.045, z, 14); const al = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI), P.mat(cor)); al.position.set(x + 0.045, y + 0.05, z); al.rotation.z = -Math.PI / 2; pai.add(al); return c; };
    caneca(raiz, 0.8, Y1 + 0.9, -2.55, 0x2a4a7a); caneca(raiz, 0.68, Y1 + 0.9, -2.5, 0xe8e0d0);
    // mesa e cadeiras
    const mesa = grupo(1.6, Y1, -1.15);
    P.caixa(mesa, 1.1, 0.04, 0.78, M.madeira, 0, 0.75, 0); [[-0.5, -0.34], [0.5, -0.34], [-0.5, 0.34], [0.5, 0.34]].forEach(([x, z]) => P.caixa(mesa, 0.05, 0.73, 0.05, M.madeiraEsc, x, 0.365, z));
    col(1.05, Y1, -1.54, 2.15, Y1 + 0.78, -0.76);
    caneca(mesa, -0.2, 0.77, 0.1, 0x7a2a2a);
    // jornal velho e cinzeiro
    const jornal = P.placaTexto(0.42, 0.3, 256, (g, w, h) => { g.fillStyle = '#e6e0cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 22px Georgia,serif'; g.fillText('O CORREIO DO VALE', 10, 26); g.fillRect(10, 32, w - 20, 2); g.font = '11px Georgia,serif'; for (let i = 0; i < 12; i++) g.fillRect(10 + (i % 2) * 120, 44 + Math.floor(i / 2) * 22, 110, 2); g.font = 'bold 13px Georgia'; g.fillText('Funcionário da torre deixa o cargo', 10, 160); P.grao(g, w, h, 18); });
    jornal.rotation.x = -Math.PI / 2; jornal.rotation.z = 0.3; jornal.position.set(0.2, 0.775, -0.1); mesa.add(jornal);
    P.mundo.reg('jornal', jornal, () => 'Ler o jornal', () => P.ui.documento('jornal'));
    const cadeira = (x, z, ry) => { const c = grupo(x, Y1, z, ry); P.caixa(c, 0.42, 0.04, 0.42, M.madeira, 0, 0.45, 0); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([a, b]) => P.caixa(c, 0.035, 0.45, 0.035, M.madeiraEsc, a, 0.225, b)); P.caixa(c, 0.42, 0.5, 0.035, M.madeira, 0, 0.72, -0.19); return c; };
    cadeira(1.6, -0.45, Math.PI); cadeira(1.6, -1.85, 0);
  }

  // ======================= sala (sofa, TV, estante, cabideiro) =======================
  function sala() {
    // tapete
    const tap = P.bloco(raiz, 0.6, Y1 + 0.012, 0.5, 2.9, Y1 + 0.022, 2.3, M.tapete, 2.3, false); tap.material.map.repeat && tap.material.map.repeat.set(1, 1);
    // sofa de tres lugares virado para a TV (leste)
    const sf = grupo(-0.12, Y1, 1.3, Math.PI / 2);
    P.caixa(sf, 1.9, 0.42, 0.85, M.sofa, 0, 0.21, 0); P.caixa(sf, 1.9, 0.5, 0.2, M.sofa, 0, 0.62, -0.33);
    P.caixa(sf, 0.18, 0.3, 0.85, M.sofa, -0.95, 0.5, 0); P.caixa(sf, 0.18, 0.3, 0.85, M.sofa, 0.95, 0.5, 0);
    [-0.6, 0, 0.6].forEach(x => { const a = P.caixa(sf, 0.6, 0.12, 0.62, M.sofa, x, 0.47, 0.08); a.scale.y = 1; });
    const almof = P.caixa(sf, 0.4, 0.34, 0.12, M.cobertor, 0.6, 0.66, -0.15); almof.rotation.z = 0.2;
    col(-0.55, Y1, 0.3, 0.32, Y1 + 0.9, 2.3);
    P.mundo.reg('sofa', sf, () => 'Sofá', () => P.ui.pensar('Tem um buraco de cigarro no braço do sofá. E o cheiro ainda está aqui.'));
    // mesinha de centro
    const mc2 = grupo(1.55, Y1, 1.3); P.caixa(mc2, 0.5, 0.04, 0.9, M.madeira, 0, 0.42, 0); [[-0.2, -0.4], [0.2, -0.4], [-0.2, 0.4], [0.2, 0.4]].forEach(([a, b]) => P.caixa(mc2, 0.04, 0.4, 0.04, M.madeiraEsc, a, 0.2, b));
    col(1.3, Y1, 0.85, 1.8, Y1 + 0.45, 1.75);
    const controle = P.caixa(mc2, 0.05, 0.02, 0.17, M.preto, 0.05, 0.45, -0.15);
    // estante da TV + TV de tubo + aparelho de DVD
    const est = grupo(3.68, Y1, 1.3, -Math.PI / 2);
    P.caixa(est, 1.2, 0.5, 0.45, M.madeiraEsc, 0, 0.25, 0); P.caixa(est, 1.1, 0.02, 0.4, M.madeira, 0, 0.26, 0.01);
    P.caixa(est, 0.42, 0.06, 0.3, M.preto, -0.3, 0.3, 0.02);
    for (let i = 0; i < 4; i++) P.caixa(est, 0.03, 0.18, 0.14, P.mat([0x7a2020, 0x204a7a, 0x2a2a2a, 0x6a5a20][i]), 0.25 + i * 0.04, 0.12, 0.05);
    const tv = grupo(0, 0.5, -0.02, 0, est);
    P.caixa(tv, 0.68, 0.52, 0.45, P.mat(0x232323, { roughness: 0.4 }), 0, 0.27, -0.03); P.caixa(tv, 0.5, 0.4, 0.22, P.mat(0x1a1a1a), 0, 0.27, -0.33);
    const telaTV = tela(0.54, 0.4, 256, 192); telaTV.m.position.set(-0.03, 0.28, 0.196); tv.add(telaTV.m);
    P.caixa(tv, 0.02, 0.02, 0.02, P.mat(0x40ff40, { emissive: 0x00ff00, emissiveIntensity: 0.2 }), 0.29, 0.06, 0.2);
    const luzTV = new THREE.PointLight(0x9fb8ff, 0, 5, 2); luzTV.position.set(3.1, Y1 + 0.85, 1.3); raiz.add(luzTV);
    col(3.4, Y1, 0.7, 3.93, Y1 + 1.1, 1.9);
    Mv.tv = { tela: telaTV, luz: luzTV, ligada: false, modo: 'noticia', t: 0 };
    Mv.tv.ligar = (v, mudo) => {
      Mv.tv.ligada = v; if (!mudo) P.audio.tocar('tv_liga', { pos: P.V3(3.6, Y1 + 0.8, 1.3), vol: 0.6 });
      if (Mv.tv.som) { Mv.tv.som.parar(0.15); Mv.tv.som = null; }
      if (v) Mv.tv.som = P.audio.laco(Mv.tv.modo === 'chiado' ? 'tv_chiado' : 'tv_programa', { pos: P.V3(3.6, Y1 + 0.8, 1.3), vol: 0.55, canal: 'sfx', subida: 0.2 });
      if (!v) desenharTV(0);
    };
    P.mundo.reg('tv', tv, () => Mv.tv.ligada ? 'Desligar a TV' : 'Ligar a TV', () => { Mv.tv.ligar(!Mv.tv.ligada); if (P.historia && P.historia.aoTV) P.historia.aoTV(Mv.tv.ligada); });
    desenharTV(0);
    // estante pequena com livros e radio-relogio
    const es = grupo(3.7, Y1, -0.05, -Math.PI / 2);
    P.caixa(es, 0.8, 1.2, 0.3, M.madeira, 0, 0.6, 0);
    [0.3, 0.7].forEach(y => { for (let i = 0; i < 9; i++) { const l = P.caixa(es, 0.06, 0.22 + Math.random() * 0.06, 0.2, P.mat([0x6a2a20, 0x2a3a5a, 0x5a5030, 0x3a4a2a, 0x7a6a50][i % 5], { roughness: 0.8 }), -0.33 + i * 0.075, y + 0.13, 0.02); l.castShadow = false; } });
    col(3.55, Y1, -0.45, 3.93, Y1 + 1.2, 0.35);
    P.mundo.reg('estante', es, () => 'Livros', () => P.ui.pensar('Guias de árvores, um manual de primeiros socorros de 1994 e três livros de palavras cruzadas. Todas resolvidas.'));
    // cabideiro e extintor perto da porta
    const cab = grupo(3.6, Y1, 2.6); P.cil(cab, 0.02, 0.02, 1.7, M.madeiraEsc, 0, 0.85, 0, 8); P.cil(cab, 0.2, 0.22, 0.04, M.madeiraEsc, 0, 0.02, 0, 12);
    const casaco = P.caixa(cab, 0.4, 0.75, 0.16, P.matTex(P.texTecido('#3a4a3a', 'casaco'), 0xffffff), 0, 1.25, 0.1); casaco.rotation.z = 0.06;
    P.mundo.reg('casaco', cab, () => 'Casaco pendurado', () => { P.ui.pensar('Um casaco verde da companhia. No bolso: um recibo de posto de gasolina, 14 de fevereiro de 2009.'); });
    const ext = grupo(2.0, Y1, 2.82); P.cil(ext, 0.07, 0.07, 0.45, P.mat(0xb01818, { roughness: 0.3 }), 0, 0.25, 0, 14); P.cil(ext, 0.02, 0.03, 0.08, M.preto, 0, 0.52, 0);
  }
  // programa da TV: noticiario de cidade pequena, previsao do tempo ou chiado
  let tvRuido = null;
  function desenharTV(t) {
    const T = Mv.tv; if (!T) return; const g = T.tela.g, w = 256, h = 192;
    if (!T.ligada) { g.fillStyle = '#0c0f0e'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(80, 50, 5, 80, 50, 120); gr.addColorStop(0, 'rgba(120,130,130,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); T.tela.t.needsUpdate = true; T.luz.intensity = 0; return; }
    if (T.modo === 'chiado') {
      if (!tvRuido) tvRuido = g.createImageData(w, h);
      const d = tvRuido.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      g.putImageData(tvRuido, 0, 0); T.luz.intensity = 0.5 + Math.random() * 0.4;
    } else {
      const cena = Math.floor(t / 7) % 3;
      if (cena === 0) { // apresentador
        g.fillStyle = '#1c3a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8a070'; g.beginPath(); g.ellipse(128, 86, 26, 32, 0, 0, 7); g.fill();
        g.fillStyle = '#2a2a2a'; g.fillRect(84, 118, 88, 74); g.fillStyle = '#e8e8e8'; g.fillRect(122, 118, 12, 30);
        g.fillStyle = '#3a2a1a'; g.fillRect(104, 52, 48, 16); const boca = Math.abs(Math.sin(t * 9)) * 4; g.fillStyle = '#5a2a2a'; g.fillRect(120, 100, 16, 2 + boca);
      } else if (cena === 1) { // previsao do tempo
        g.fillStyle = '#2a5a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a8a5a'; g.beginPath(); g.moveTo(20, 150); g.bezierCurveTo(60, 40, 180, 60, 236, 140); g.lineTo(236, 180); g.lineTo(20, 180); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.fillText('8°', 70, 110); g.fillText('5°', 160, 120); g.fillStyle = '#ddd'; g.beginPath(); g.arc(90, 80, 14, 0, 7); g.arc(104, 76, 12, 0, 7); g.fill();
      } else { g.fillStyle = '#6a1a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText('CANAL 9', 80, 90); g.font = '12px sans-serif'; g.fillText('notícias da região', 76, 112); }
      g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, 160, w, 32); g.fillStyle = '#fff'; g.font = '13px sans-serif';
      const fx = (P.historia && P.historia.letreiroTV) || 'Frente fria chega à serra nesta semana · Estrada 47 em obras · Previsão: chuva forte na quinta';
      g.fillText(fx, w - (t * 40) % (w + fx.length * 7), 181);
      T.luz.intensity = 0.35 + Math.sin(t * 3) * 0.08 + (Math.random() < 0.05 ? 0.2 : 0);
    }
    // linhas de varredura
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    T.tela.t.needsUpdate = true;
  }
  Mv.desenharTV = desenharTV;

  // ======================= quarto =======================
  function quarto() {
    const cama = grupo(-2.93, Y1, -0.2);
    P.caixa(cama, 2.0, 0.3, 1.35, M.madeiraEsc, 0, 0.2, 0); P.caixa(cama, 0.08, 0.95, 1.4, M.madeiraEsc, -1.0, 0.47, 0); P.caixa(cama, 0.06, 0.55, 1.4, M.madeiraEsc, 1.0, 0.3, 0);
    P.caixa(cama, 1.95, 0.18, 1.3, M.lencol, 0, 0.44, 0);
    const cob = P.caixa(cama, 1.35, 0.08, 1.38, M.cobertor, 0.32, 0.55, 0); cob.rotation.z = 0.01;
    const trav = P.caixa(cama, 0.45, 0.14, 0.7, M.lencol, -0.7, 0.6, 0); trav.rotation.y = 0.05;
    col(-3.93, Y1, -0.88, -1.92, Y1 + 0.65, 0.48);
    Mv.cama = cama;
    P.mundo.reg('cama', cama, () => P.historia && P.historia.dicaCama ? P.historia.dicaCama() : 'Cama', () => { if (P.historia && P.historia.aoCama) P.historia.aoCama(); else P.ui.pensar('Ainda não. Tenho trabalho a fazer.'); });
    // criado-mudo com abajur e despertador
    const cm = grupo(-3.7, Y1, -1.2);
    P.caixa(cm, 0.42, 0.55, 0.4, M.madeira, 0, 0.275, 0); P.caixa(cm, 0.38, 0.02, 0.36, M.madeiraEsc, 0, 0.3, 0.005);
    P.cil(cm, 0.05, 0.07, 0.04, M.latao, -0.08, 0.57, -0.05); P.cil(cm, 0.01, 0.01, 0.3, M.latao, -0.08, 0.72, -0.05);
    const cupula = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.16, 16, 1, true), P.mat(0xe8d8b0, { side: THREE.DoubleSide, emissive: 0x332211, emissiveIntensity: 0 })); cupula.position.set(-0.08, 0.92, -0.05); cm.add(cupula);
    const desp = tela(0.12, 0.05, 96, 40); desp.m.position.set(0.1, 0.6, 0.06); desp.m.rotation.y = 0.4; cm.add(desp.m); P.caixa(cm, 0.15, 0.08, 0.06, M.preto, 0.1, 0.6, 0.03).rotation.y = 0.4;
    Mv.despertador = desp;
    col(-3.93, Y1, -1.42, -3.48, Y1 + 0.6, -0.98);
    // guarda-roupa com duas portas que abrem
    const gr = grupo(-1.48, Y1, -2.6);
    P.caixa(gr, 1.3, 2.0, 0.6, M.madeira, 0, 1.0, 0); P.caixa(gr, 1.24, 1.9, 0.55, P.mat(0x3a2a1a, { side: THREE.BackSide }), 0, 1.0, 0.03);
    P.cil(gr, 0.012, 0.012, 1.2, M.metal, 0, 1.75, 0.03, 6, 0, Math.PI / 2);
    // roupas penduradas (camisas de flanela do outro funcionario)
    [-0.4, -0.25, 0.3].forEach((x, i) => { const c = P.caixa(gr, 0.08, 0.7, 0.42, P.matTex(P.texCobertor(), [0xffffff, 0x88aaff, 0xaaffaa][i]), x, 1.35, 0.03); c.castShadow = false; });
    const caixaSapato = P.caixa(gr, 0.35, 0.15, 0.25, P.mat(0x8a6a40), 0.3, 0.1, 0.05);
    const portas = [-1, 1].map(s => { const piv = grupo(s * 0.65, 0, 0.3, 0, gr); piv.userData.dinamico = true; P.caixa(piv, 0.64, 1.96, 0.03, M.madeiraEsc, -s * 0.32, 1.0, 0.015); P.caixa(piv, 0.02, 0.12, 0.03, M.metal, -s * 0.58, 1.05, 0.05); return piv; });
    let grAberto = false;
    col(-2.15, Y1, -2.93, -0.81, Y1 + 2.0, -2.28);
    P.mundo.reg('guarda_roupa', gr, () => grAberto ? 'Fechar o guarda-roupa' : 'Abrir o guarda-roupa', () => {
      grAberto = !grAberto; P.audio.tocar(grAberto ? 'armario_abre' : 'armario_fecha', { pos: P.V3(-1.48, Y1 + 1, -2.4), vol: 0.7 }) || P.audio.tocar('gaveta', { pos: P.V3(-1.48, Y1 + 1, -2.4), vol: 0.6 });
      if (grAberto && P.historia && P.historia.aoGuardaRoupa) P.historia.aoGuardaRoupa();
    });
    Mv.animGuardaRoupa = dt => portas.forEach((p, i) => { const alvo = grAberto ? (i ? -1.7 : 1.7) : 0; p.rotation.y += (alvo - p.rotation.y) * Math.min(1, dt * 6); });
    Mv.caixaSapato = caixaSapato;
    // tapete e cortina
    P.bloco(raiz, -3.6, Y1 + 0.012, -2.2, -2.1, Y1 + 0.02, -1.0, M.tapete, 1.5, false);
    Mv.cortinaQuarto = cortina('cortina_quarto', 'z', -3.87, -2.3, -0.8, Y1 + 0.85, Y1 + 2.3, 1);
  }
  // cortina que corre no varao (abre/fecha)
  function cortina(id, eixo, fixo, a, b, y0, y1, dentro) {
    const g = new THREE.Group(); raiz.add(g); const w = b - a, n = 9;
    P.cil(g, 0.012, 0.012, w + 0.2, M.metal, eixo === 'x' ? (a + b) / 2 : fixo, y1 + 0.03, eixo === 'x' ? fixo : (a + b) / 2, 6, eixo === 'z' ? Math.PI / 2 : 0, eixo === 'x' ? Math.PI / 2 : 0);
    const dobras = [];
    for (let i = 0; i < n; i++) {
      const pano = new THREE.Mesh(new THREE.BoxGeometry(eixo === 'x' ? w / n * 1.15 : 0.03, y1 - y0, eixo === 'x' ? 0.03 : w / n * 1.15), M.cortina);
      pano.castShadow = true; g.add(pano); dobras.push(pano);
    }
    const C = { aberta: true, k: 1, id };
    C.posicionar = () => {
      dobras.forEach((p, i) => {
        const lado = i < n / 2 ? 0 : 1, j = lado ? n - 1 - i : i, larg = C.k * (w * 0.42) + (1 - C.k) * 0.02;
        const pos = lado ? b - (j / (n / 2)) * (w / 2 - larg * 0.0) * (1 - C.k * 0.85) : a + (j / (n / 2)) * (w / 2) * (1 - C.k * 0.85);
        const ond = Math.sin(i * 2.1) * 0.03;
        if (eixo === 'x') { p.position.set(pos + (lado ? -0.05 : 0.05), (y0 + y1) / 2, fixo + dentro * (0.06 + ond)); p.scale.x = 1 - C.k * 0.6; } else { p.position.set(fixo + dentro * (0.06 + ond), (y0 + y1) / 2, pos + (lado ? -0.05 : 0.05)); p.scale.z = 1 - C.k * 0.6; }
      });
    };
    C.alvo = 1;
    C.atualizar = dt => { if (Math.abs(C.k - C.alvo) < 0.002) return; C.k += (C.alvo - C.k) * Math.min(1, dt * 4); C.posicionar(); };
    C.fechar = v => { C.alvo = v ? 0 : 1; C.aberta = !v; P.audio.tocar('cortina', { pos: g.position.clone().set(eixo === 'x' ? (a + b) / 2 : fixo, y1, eixo === 'x' ? fixo : (a + b) / 2), vol: 0.6 }); };
    C.posicionar();
    P.mundo.reg(id, g, () => C.aberta ? 'Fechar a cortina' : 'Abrir a cortina', () => { C.fechar(C.aberta); if (P.historia && P.historia.aoCortina) P.historia.aoCortina(id, !C.aberta); }, { dist: 2.4 });
    Mv.cortinas = Mv.cortinas || []; Mv.cortinas.push(C);
    return C;
  }

  // ======================= banheiro =======================
  function banheiro() {
    // vaso sanitario
    const vs = grupo(-2.25, Y1, 2.55, Math.PI);
    P.cil(vs, 0.17, 0.12, 0.38, M.porcelana, 0, 0.19, 0.05, 16); const assento = P.cil(vs, 0.2, 0.2, 0.04, M.porcelana, 0, 0.4, 0.08, 18); assento.scale.z = 1.25;
    P.caixa(vs, 0.42, 0.38, 0.18, M.porcelana, 0, 0.62, -0.25); P.caixa(vs, 0.44, 0.03, 0.2, M.porcelana, 0, 0.82, -0.25);
    col(-2.5, Y1, 2.2, -2.0, Y1 + 0.8, 2.93);
    P.mundo.reg('vaso', vs, () => 'Descarga', () => P.audio.tocar('descarga', { pos: P.V3(-2.25, Y1 + 0.5, 2.5), vol: 0.7 }) || P.ui.pensar('Funciona. Mais ou menos.'));
    // pia com espelho (armarinho)
    const pb = grupo(-3.35, Y1, 2.68, Math.PI);
    P.cil(pb, 0.07, 0.09, 0.8, M.porcelana, 0, 0.4, 0, 14); P.caixa(pb, 0.5, 0.12, 0.38, M.porcelana, 0, 0.84, 0.02);
    P.cil(pb, 0.012, 0.012, 0.14, M.inox, 0, 0.95, -0.12, 8);
    P.caixa(pb, 0.5, 0.62, 0.12, M.branco, 0, 1.55, -0.18);
    const esp = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.56), M.espelho); esp.position.set(0, 1.55, -0.115); esp.rotation.y = Math.PI; pb.add(esp); esp.rotation.y = 0;
    col(-3.65, Y1, 2.45, -3.05, Y1 + 0.95, 2.93);
    P.mundo.reg('espelho', pb, () => 'Lavar o rosto', () => { P.audio.tocar('torneira', { pos: P.V3(-3.35, Y1 + 1, 2.6), vol: 0.6 }); P.ui.pensar(P.historia && P.historia.frasesEspelho ? P.historia.frasesEspelho() : 'Água gelada. Acordei de vez.'); });
    // box do chuveiro com cortina
    const bx = grupo(-3.43, Y1, 1.17);
    P.caixa(bx, 1.0, 0.08, 1.0, M.porcelana, 0, 0.04, 0);
    P.cil(bx, 0.012, 0.012, 1.0, M.inox, 0.5, 2.0, 0, 6, Math.PI / 2); P.cil(bx, 0.012, 0.012, 1.0, M.inox, 0, 2.0, -0.5, 6, 0, Math.PI / 2);
    const cort = P.caixa(bx, 0.02, 1.7, 0.9, P.mat(0xc8d8d0, { roughness: 0.4, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 0.5, 1.12, 0.02);
    P.cil(bx, 0.05, 0.05, 0.02, M.inox, -0.4, 1.95, 0, 10, 0, Math.PI / 2); P.cil(bx, 0.01, 0.01, 0.3, M.inox, -0.47, 1.9, 0, 6, 0, Math.PI / 2);
    col(-3.93, Y1, 0.67, -2.92, Y1 + 2.0, 1.68);
    P.mundo.reg('chuveiro', bx, () => 'Chuveiro', () => P.ui.pensar('O aquecedor demora uns cinco minutos. Fica para depois.'));
    // toalha e tapetinho
    P.caixa(raiz, 0.5, 0.02, 0.35, P.mat(0x6a8aa0, { roughness: 1 }), -3.0, Y1 + 0.025, 1.95);
    const toalha = P.caixa(raiz, 0.04, 0.6, 0.45, P.matTex(P.texTecido('#c8c0a8', 'toalha'), 0xffffff), -0.72, Y1 + 1.25, 1.05); toalha.castShadow = false;
  }

  // ======================= cabine de observacao =======================
  function cabine() {
    // mesas em L (sul e leste)
    const mesaS = grupo(0, Y2, 0);
    P.bloco(mesaS, -0.9, 0.72, 2.28, 2.93, 0.76, 2.93, M.madeira, 0.9); P.bloco(mesaS, 2.28, 0.72, -1.0, 2.93, 0.76, 2.28, M.madeira, 0.9);
    [[-0.86, 2.32], [-0.86, 2.88], [2.32, -0.96], [2.88, -0.96]].forEach(([x, z]) => P.bloco(mesaS, x - 0.03, 0, z - 0.03, x + 0.03, 0.72, z + 0.03, M.madeiraEsc, 1));
    // gaveteiro da mesa (com o caderno de Michael)
    P.bloco(mesaS, -0.85, 0.2, 2.3, -0.35, 0.72, 2.9, M.madeiraEsc, 0.6);
    const gav = grupo(-0.6, 0.6, 2.3, 0, mesaS); P.caixa(gav, 0.46, 0.14, 0.04, M.madeira, 0, 0, 0); P.caixa(gav, 0.12, 0.02, 0.03, M.metal, 0, 0, -0.03);
    const gavFundo = P.caixa(gav, 0.42, 0.1, 0.5, P.mat(0x4a3420), 0, -0.01, 0.27); gavFundo.castShadow = false;
    const caderno = P.caixa(gav, 0.17, 0.02, 0.24, P.mat(0x2a3a5a, { roughness: 0.8 }), 0.02, 0.04, 0.25); Mv.cadernoMesh = caderno;
    let gavAberta = false;
    Mv.gaveta = { abrir(v) { gavAberta = v; }, get aberta() { return gavAberta; } };
    P.mundo.reg('gaveta', gav, () => gavAberta ? 'Fechar a gaveta' : 'Abrir a gaveta', () => { gavAberta = !gavAberta; P.audio.tocar('gaveta', { pos: P.V3(-0.6, Y2 + 0.6, 2.3), vol: 0.8 }); if (gavAberta && P.historia && P.historia.aoGaveta) P.historia.aoGaveta(); });
    Mv.animGaveta = dt => { const alvo = gavAberta ? -0.32 : 0; gav.position.z += (2.3 + alvo - gav.position.z) * Math.min(1, dt * 8); };
    P.mundo.reg('caderno', caderno, () => (gavAberta && caderno.visible) ? 'Pegar o caderno' : null, () => { if (P.historia && P.historia.aoCaderno) P.historia.aoCaderno(); }, { dist: 2 });
    col(-0.9, Y2, 2.25, 2.93, Y2 + 0.78, 2.93); col(2.25, Y2, -1.0, 2.93, Y2 + 0.78, 2.28);

    // ---------- computador: monitor de tubo bege, gabinete, teclado, mouse ----------
    const pc = grupo(0.45, Y2 + 0.76, 2.6, Math.PI);
    const mBege = P.mat(0xd6cfbc, { roughness: 0.55 });
    P.caixa(pc, 0.44, 0.38, 0.1, mBege, 0, 0.27, 0.0); const traseira = P.caixa(pc, 0.36, 0.3, 0.3, mBege, 0, 0.25, -0.18); traseira.scale.set(1, 1, 1);
    P.caixa(pc, 0.18, 0.04, 0.2, mBege, 0, 0.02, -0.05); P.caixa(pc, 0.08, 0.06, 0.08, mBege, 0, 0.06, -0.05);
    const telaPC = tela(0.36, 0.28, 512, 400); telaPC.m.position.set(0, 0.275, 0.051); pc.add(telaPC.m);
    P.caixa(pc, 0.02, 0.012, 0.01, new THREE.MeshBasicMaterial({ color: 0x40ff60 }), 0.18, 0.1, 0.052);
    const tecl = grupo(0.45, Y2 + 0.765, 2.38, Math.PI); P.caixa(tecl, 0.46, 0.025, 0.16, mBege, 0, 0.012, 0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { const k = P.caixa(tecl, 0.026, 0.012, 0.026, P.mat(0xe8e2d2), -0.2 + c * 0.031, 0.03, -0.05 + r * 0.032); k.castShadow = false; }
    const mouse = P.caixa(raiz, 0.06, 0.03, 0.1, mBege, 0.85, Y2 + 0.78, 2.4); mouse.scale.set(1, 1, 1);
    const gab = grupo(1.3, Y2, 2.6, Math.PI); P.caixa(gab, 0.2, 0.44, 0.46, mBege, 0, 0.22, 0); P.caixa(gab, 0.14, 0.04, 0.01, P.mat(0x888070), 0, 0.36, 0.231);
    const ledPC = P.caixa(gab, 0.012, 0.012, 0.01, new THREE.MeshBasicMaterial({ color: 0x30ff40 }), 0.05, 0.3, 0.232); Mv.ledPC = ledPC;
    Mv.pc = { tela: telaPC, grupo: pc, pos: P.V3(0.45, Y2 + 1.05, 2.5) };
    P.mundo.reg('pc', pc, () => P.historia && P.historia.dicaPC ? P.historia.dicaPC() : 'Usar o computador', () => { if (P.pcOS) P.pcOS.abrir(); }, { dist: 2.0 });
    P.mundo.int('pc').obj = pc; tecl.traverse(m => { m.userData.interativo = P.mundo.int('pc'); });
    // luminaria de mesa (luz propria)
    const lum = grupo(-0.55, Y2 + 0.76, 2.7);
    P.cil(lum, 0.08, 0.09, 0.03, M.verde, 0, 0.015, 0, 14); const braco = P.cil(lum, 0.012, 0.012, 0.42, M.verde, 0, 0.22, 0, 6); braco.rotation.x = -0.25;
    const cup = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.14, 16, 1, true), P.mat(0x3a5a3a, { side: THREE.DoubleSide, metalness: 0.4, roughness: 0.4 })); cup.position.set(0, 0.44, -0.12); cup.rotation.x = 0.6; lum.add(cup);
    const Llum = P.torre.luz('luminaria', -0.55, Y2 + 1.12, 2.55, 0xffd8a0, 1.1, 3.5, 'nada');
    Llum.g.visible = false;
    P.mundo.reg('luminaria', lum, () => Llum.ligada ? 'Apagar a luminária' : 'Acender a luminária', () => Llum.ligar(!Llum.ligada));
    // livro de ocorrencias (oficial) e caneca
    const livro = P.caixa(raiz, 0.3, 0.03, 0.22, P.mat(0x6a2020, { roughness: 0.7 }), -0.15, Y2 + 0.775, 2.5); livro.rotation.y = 0.15;
    P.mundo.reg('livro', livro, () => 'Livro de ocorrências', () => P.ui.documento('livro_ocorrencias'));
    const can = P.cil(raiz, 0.04, 0.036, 0.09, P.mat(0xe8e0d0, { roughness: 0.3 }), 1.0, Y2 + 0.805, 2.7, 14);
    // ---------- toca-fitas portatil ----------
    const tf = grupo(1.75, Y2 + 0.76, 2.62, Math.PI);
    P.caixa(tf, 0.34, 0.14, 0.09, P.mat(0x2b2b2e, { roughness: 0.4 }), 0, 0.07, 0);
    P.caixa(tf, 0.16, 0.09, 0.005, P.mat(0x111111, { roughness: 0.1 }), -0.06, 0.075, 0.046);
    const carretel = [-0.1, -0.02].map(x => { const c = P.cil(tf, 0.014, 0.014, 0.004, P.mat(0xe8e8e8), x, 0.075, 0.049, 8, Math.PI / 2); return c; });
    [0.07, 0.11, 0.15].forEach((x, i) => P.cil(tf, 0.03, 0.03, 0.005, P.mat(0x555555, { metalness: 0.5 }), x, 0.075, 0.047, 16, Math.PI / 2));
    for (let i = 0; i < 5; i++) P.caixa(tf, 0.035, 0.015, 0.03, P.mat(0x777777), -0.13 + i * 0.045, 0.148, 0.01);
    const alca = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 6, 16, Math.PI), P.mat(0x111111)); alca.position.set(0, 0.14, -0.02); tf.add(alca);
    Mv.tocaFitas = { grupo: tf, carretel, tocando: false, pos: P.V3(1.75, Y2 + 0.85, 2.6) };
    P.mundo.reg('toca_fitas', tf, () => P.historia && P.historia.dicaFitas ? P.historia.dicaFitas() : 'Toca-fitas', () => { if (P.fitas) P.fitas.abrir(); });
    // ---------- radio base (frequencia, ponteiros, microfone no gancho) ----------
    const rd = grupo(2.62, Y2 + 0.76, 0.55, -Math.PI / 2);
    P.caixa(rd, 0.5, 0.18, 0.32, P.mat(0x2c3034, { roughness: 0.45, metalness: 0.3 }), 0, 0.09, 0);
    P.caixa(rd, 0.48, 0.16, 0.01, P.mat(0x1a1c1e), 0, 0.09, 0.161);
    const disp = tela(0.16, 0.05, 256, 80); disp.m.position.set(-0.1, 0.12, 0.167); rd.add(disp.m);
    const knobs = [0.08, 0.16, 0.21].map((x, i) => { const k = P.cil(rd, i ? 0.02 : 0.03, i ? 0.02 : 0.03, 0.025, M.preto, x, 0.09, 0.176, 16, Math.PI / 2); return k; });
    for (let i = 0; i < 6; i++) P.caixa(rd, 0.012, 0.03, 0.006, P.mat(0x555555), -0.2 + i * 0.022, 0.04, 0.166);
    const ledTx = P.esfera(rd, 0.007, new THREE.MeshBasicMaterial({ color: 0x220000 }), 0.21, 0.15, 0.168);
    const ledRx = P.esfera(rd, 0.007, new THREE.MeshBasicMaterial({ color: 0x002200 }), 0.18, 0.15, 0.168);
    // alto-falante externo e microfone de mao com fio
    const af = P.caixa(rd, 0.14, 0.14, 0.12, P.mat(0x2c3034), -0.42, 0.07, 0.02); af.rotation.y = 0.3;
    const mic = grupo(0.33, 0.12, 0.08, 0, rd); P.caixa(mic, 0.06, 0.1, 0.035, M.preto, 0, 0, 0); P.caixa(mic, 0.015, 0.03, 0.01, P.mat(0x444444), 0.031, 0.01, 0);
    const fio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([P.V3(0.33, 0.07, 0.08), P.V3(0.3, 0.0, 0.18), P.V3(0.25, 0.02, 0.2), P.V3(0.2, 0.05, 0.16)]), 20, 0.005, 5), M.preto); rd.add(fio);
    // antena do radio saindo pela janela (cabo no teto)
    Mv.radio = { grupo: rd, disp, ledTx, ledRx, knobs, mic, pos: P.V3(2.62, Y2 + 0.95, 0.55) };
    P.mundo.reg('radio', rd, () => P.historia && P.historia.dicaRadio ? P.historia.dicaRadio() : 'Rádio', () => { if (P.radio) P.radio.abrir(); });
    // ---------- binoculo ----------
    const bin = grupo(2.6, Y2 + 0.78, -0.55, 0.4);
    [-0.045, 0.045].forEach(x => { P.cil(bin, 0.032, 0.03, 0.16, M.preto, x, 0.03, 0, 14, Math.PI / 2); P.cil(bin, 0.036, 0.036, 0.03, P.mat(0x111111), x, 0.03, 0.08, 14, Math.PI / 2); });
    P.caixa(bin, 0.05, 0.02, 0.06, M.preto, 0, 0.05, 0);
    Mv.binoculo = bin;
    P.mundo.reg('binoculo', bin, () => 'Pegar o binóculo', () => { bin.visible = false; P.inv.adicionar('binoculo'); P.ui.aviso('Binóculo guardado. Segure o botão direito (ou B) para usar.'); if (P.historia && P.historia.aoPegar) P.historia.aoPegar('binoculo'); });
    // ---------- localizador de incendios no centro (mapa redondo com mira) ----------
    const lf = grupo(-0.15, Y2, -0.45);
    P.cil(lf, 0.1, 0.16, 1.0, M.madeiraEsc, 0, 0.5, 0, 12);
    const mapaLoc = P.placaTexto(0.9, 0.9, 512, (g, w, h) => {
      g.fillStyle = '#d8ccaa'; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(110,90,50,.45)'; g.lineWidth = 1.2; [[0.35, 0.4], [0.68, 0.62], [0.3, 0.72], [0.7, 0.28]].forEach(([cx, cy]) => { for (let k = 1; k < 7; k++) { g.beginPath(); for (let a = 0; a <= 6.3; a += 0.15) { const rr = k * 13 * (1 + 0.18 * Math.sin(a * 3 + k + cx * 9)); const x = w * cx + Math.cos(a) * rr * 1.3, y = h * cy + Math.sin(a) * rr; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); } });
      g.strokeStyle = '#7a4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h / 2); g.bezierCurveTo(w * 0.6, h * 0.7, w * 0.65, h * 0.8, w * 0.7, h); g.stroke();
      g.strokeStyle = '#333'; g.lineWidth = 1; for (let a = 0; a < 360; a += 5) { const r = w / 2, l = a % 30 ? 8 : 18, ar = a * Math.PI / 180; g.beginPath(); g.moveTo(w / 2 + Math.cos(ar) * r, h / 2 + Math.sin(ar) * r); g.lineTo(w / 2 + Math.cos(ar) * (r - l), h / 2 + Math.sin(ar) * (r - l)); g.stroke(); }
      g.fillStyle = '#222'; g.font = 'bold 18px serif'; g.textAlign = 'center'; g.fillText('N', w / 2, 34); g.fillText('S', w / 2, h - 22); g.fillText('L', w - 30, h / 2 + 6); g.fillText('O', 30, h / 2 + 6);
      g.fillStyle = '#a02020'; g.beginPath(); g.arc(w * 0.62, h * 0.3, 5, 0, 7); g.fill(); g.font = '12px serif'; g.fillText('X 03/09', w * 0.62, h * 0.3 - 10);
      P.grao(g, w, h, 12);
    });
    mapaLoc.rotation.x = -Math.PI / 2; mapaLoc.position.y = 1.02; lf.add(mapaLoc);
    P.cil(lf, 0.47, 0.47, 0.03, M.latao, 0, 1.0, 0, 32);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.015, 6, 40), M.latao); anel.rotation.x = Math.PI / 2; anel.position.y = 1.05; lf.add(anel);
    const mira = grupo(0, 1.05, 0, 0.7, lf); P.caixa(mira, 0.02, 0.16, 0.02, M.latao, 0.44, 0.08, 0); P.caixa(mira, 0.02, 0.16, 0.02, M.latao, -0.44, 0.08, 0); P.cil(mira, 0.003, 0.003, 0.88, M.latao, 0, 0.13, 0, 4, 0, Math.PI / 2);
    col(-0.65, Y2, -0.95, 0.35, Y2 + 1.1, 0.05);
    P.mundo.reg('localizador', lf, () => 'Localizador de incêndios', () => P.ui.pensar('Um X marcado a lápis vermelho no mapa: 03/09. Não tem nenhum incêndio registrado nessa data.'));
    // ---------- cadeira de escritorio giratoria ----------
    const cad = grupo(0.45, Y2, 1.6, Math.PI);
    P.cil(cad, 0.03, 0.03, 0.4, M.metal, 0, 0.25, 0, 8);
    for (let i = 0; i < 5; i++) { const p = P.caixa(cad, 0.04, 0.03, 0.3, M.preto, Math.sin(i * 1.256) * 0.13, 0.05, Math.cos(i * 1.256) * 0.13); p.rotation.y = i * 1.256; }
    P.caixa(cad, 0.46, 0.08, 0.44, P.mat(0x2a3040, { roughness: 0.9 }), 0, 0.48, 0); P.caixa(cad, 0.42, 0.5, 0.06, P.mat(0x2a3040, { roughness: 0.9 }), 0, 0.8, -0.22);
    Mv.cadeiraPC = cad; cad.userData.dinamico = true;
    // ---------- arquivo de aco e armario baixo (com a caixa escondida) ----------
    const arq = grupo(2.62, Y2, -2.62, -Math.PI / 2);
    P.caixa(arq, 0.5, 0.95, 0.55, P.mat(0x7a8070, { roughness: 0.4, metalness: 0.6 }), 0, 0.475, 0);
    for (let i = 0; i < 3; i++) { P.caixa(arq, 0.46, 0.27, 0.02, P.mat(0x868c7c, { roughness: 0.4, metalness: 0.6 }), 0, 0.17 + i * 0.3, 0.28); P.caixa(arq, 0.12, 0.02, 0.03, M.inox, 0, 0.26 + i * 0.3, 0.3); P.caixa(arq, 0.08, 0.035, 0.005, M.papel, 0, 0.21 + i * 0.3, 0.293); }
    col(2.3, Y2, -2.93, 2.93, Y2 + 0.95, -2.3);
    P.mundo.reg('arquivo', arq, () => 'Arquivo de aço', () => { P.audio.tocar('gaveta', { pos: P.V3(2.6, Y2 + 0.6, -2.6), vol: 0.8 }); if (P.historia && P.historia.aoArquivo) P.historia.aoArquivo(); else P.ui.documento('pasta_arquivo'); });
    const arm = grupo(-1.0, Y2, -2.66);
    P.caixa(arm, 1.2, 0.88, 0.5, M.madeira, 0, 0.44, 0); P.caixa(arm, 1.14, 0.82, 0.44, P.mat(0x2a1e14, { side: THREE.BackSide }), 0, 0.44, 0.02);
    P.caixa(arm, 1.1, 0.02, 0.44, M.madeiraEsc, 0, 0.44, 0.02);
    const pastas = []; for (let i = 0; i < 6; i++) pastas.push(P.caixa(arm, 0.06, 0.3, 0.3, P.mat([0x2a4a6a, 0x6a2a2a, 0x3a5a3a][i % 3], { roughness: 0.7 }), -0.4 + i * 0.08, 0.62, 0.02));
    const caixaFitas = grupo(0.25, 0.04, 0.02, 0.1, arm);
    P.caixa(caixaFitas, 0.38, 0.2, 0.28, P.mat(0x8a6a44, { roughness: 0.95 }), 0, 0.1, 0);
    P.caixa(caixaFitas, 0.39, 0.03, 0.29, P.mat(0x7a5a36), 0, 0.215, 0);
    const etq = P.placaTexto(0.14, 0.05, 128, (g, w, h) => { g.fillStyle = '#f0e8c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 20px monospace'; g.fillText('M.T.', 34, 31); });
    etq.position.set(0, 0.12, 0.142); caixaFitas.add(etq);
    caixaFitas.visible = false; Mv.caixaFitas = caixaFitas;
    // fundo falso: uma tabua solta no piso do armario
    const tabSolta = P.caixa(arm, 1.1, 0.02, 0.44, M.madeiraEsc, 0, 0.03, 0.02); Mv.tabuaSolta = tabSolta;
    const armPortas = [-1, 1].map(s => { const piv = grupo(s * 0.6, 0, 0.25, 0, arm); piv.userData.dinamico = true; P.caixa(piv, 0.59, 0.84, 0.03, M.madeiraEsc, -s * 0.295, 0.44, 0.015); P.caixa(piv, 0.02, 0.1, 0.03, M.metal, -s * 0.54, 0.6, 0.04); return piv; });
    let armAberto = false;
    Mv.armario = { get aberto() { return armAberto; }, abrir(v) { armAberto = v; } };
    col(-1.6, Y2, -2.93, -0.4, Y2 + 0.9, -2.38);
    P.mundo.reg('armario', arm, () => armAberto ? (P.historia && P.historia.dicaArmario ? P.historia.dicaArmario() : 'Fechar o armário') : 'Abrir o armário', () => {
      if (armAberto && P.historia && P.historia.aoArmarioAberto && P.historia.aoArmarioAberto()) return;
      armAberto = !armAberto; P.audio.tocar(armAberto ? 'armario_abre' : 'armario_fecha', { pos: P.V3(-1, Y2 + 0.5, -2.5), vol: 0.7 }) || P.audio.tocar('gaveta', { pos: P.V3(-1, Y2 + 0.5, -2.5), vol: 0.6 });
      if (armAberto && P.historia && P.historia.aoArmario) P.historia.aoArmario();
    });
    Mv.animArmario = dt => armPortas.forEach((p, i) => { const alvo = armAberto ? (i ? -1.8 : 1.8) : 0; p.rotation.y += (alvo - p.rotation.y) * Math.min(1, dt * 6); });
    P.mundo.reg('caixa_fitas', caixaFitas, () => caixaFitas.visible ? 'Pegar a caixa' : null, () => { if (P.historia && P.historia.aoCaixaFitas) P.historia.aoCaixaFitas(); });
    // ---------- estante baixa com fichários ----------
    const es = grupo(-2.75, Y2, 1.0, Math.PI / 2);
    P.caixa(es, 2.0, 0.88, 0.32, M.madeira, 0, 0.44, 0);
    for (let i = 0; i < 16; i++) { const f = P.caixa(es, 0.07, 0.3, 0.26, P.mat([0x2a3a6a, 0x1a1a1a, 0x6a6a2a, 0x7a2a2a][i % 4], { roughness: 0.6 }), -0.9 + i * 0.075 + (i > 7 ? 0.2 : 0), 0.62, 0.02); f.castShadow = false; }
    P.caixa(es, 0.25, 0.25, 0.25, P.mat(0xe8e0c8), 0.8, 0.22, 0);
    col(-2.93, Y2, 0.0, -2.57, Y2 + 0.9, 2.0);
    P.mundo.reg('fichario', es, () => 'Fichários', () => P.ui.documento('fichario'));
    // ---------- calendario, mapa na parede, relogio ----------
    const cal = P.placaTexto(0.34, 0.48, 256, (g, w, h) => {
      g.fillStyle = '#f4efe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a4a2a'; g.fillRect(0, 0, w, 150);
      g.fillStyle = '#e8e0c0'; g.font = 'bold 22px Georgia'; g.textAlign = 'center'; g.fillText('Companhia Florestal Norwood', w / 2, 34);
      g.fillStyle = '#5a7a4a'; g.beginPath(); g.moveTo(20, 140); g.lineTo(70, 60); g.lineTo(110, 120); g.lineTo(150, 50); g.lineTo(236, 140); g.fill();
      g.fillStyle = '#222'; g.font = 'bold 24px Georgia'; g.fillText('OUTUBRO 2009', w / 2, 180);
      g.font = '15px monospace'; g.textAlign = 'left';
      for (let d = 1; d <= 31; d++) { const c = (d + 3) % 7, r = Math.floor((d + 3) / 7); g.fillStyle = '#333'; g.fillText(String(d).padStart(2, ' '), 14 + c * 33, 212 + r * 28); if (d >= 12 && d <= 16) { g.strokeStyle = '#b02020'; g.lineWidth = 2; g.beginPath(); g.moveTo(10 + c * 33, 200 + r * 28); g.lineTo(38 + c * 33, 216 + r * 28); g.stroke(); } }
      P.grao(g, w, h, 10);
    });
    cal.position.set(2.915, Y2 + 0.5, -1.65); cal.rotation.y = -Math.PI / 2; raiz.add(cal);
    P.mundo.reg('calendario', cal, () => 'Calendário', () => P.ui.pensar('Outubro de 2009. Alguém riscou os dias até o dia 16 de setembro na folha de trás... e parou.'));
    const mapa = P.placaTexto(0.9, 0.62, 512, (g, w, h) => {
      g.fillStyle = '#d8d0b0'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(120,100,60,${0.2 + Math.random() * 0.3})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 30 + Math.random() * 90, 20 + Math.random() * 60, Math.random() * 3, 0, 7); g.stroke(); }
      g.strokeStyle = '#3a6a9a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * 0.8); g.bezierCurveTo(w * 0.3, h * 0.6, w * 0.6, h * 0.95, w, h * 0.7); g.stroke();
      g.strokeStyle = '#8a3a2a'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(w * 0.5, h * 0.4); g.bezierCurveTo(w * 0.55, h * 0.6, w * 0.6, h * 0.7, w * 0.7, h); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#a02020'; g.beginPath(); g.moveTo(w * 0.5, h * 0.33); g.lineTo(w * 0.48, h * 0.42); g.lineTo(w * 0.52, h * 0.42); g.fill();
      g.fillStyle = '#222'; g.font = 'bold 16px serif'; g.fillText('KESTREL RIDGE — SETOR 7', 14, 24); g.font = '12px serif'; g.fillText('Torre', w * 0.52, h * 0.38); g.fillText('Estrada de serviço 47', w * 0.62, h * 0.92);
      g.fillStyle = '#d04040'; [[0.3, 0.3], [0.72, 0.55], [0.44, 0.75]].forEach(([x, y]) => { g.beginPath(); g.arc(w * x, h * y, 4, 0, 7); g.fill(); });
      P.grao(g, w, h, 12);
    });
    mapa.position.set(-2.915, Y2 + 0.48, -0.8); mapa.rotation.y = Math.PI / 2; raiz.add(mapa);
    P.mundo.reg('mapa', mapa, () => 'Mapa do setor', () => P.ui.pensar('Três alfinetes vermelhos no mapa, longe de qualquer trilha. Não têm legenda.'));
    const rel = grupo(0.45, Y2 + 2.52, 2.915, Math.PI); rel.userData.dinamico = true;
    const face = P.placaTexto(0.26, 0.26, 256, (g, w, h) => { g.fillStyle = '#f4f0e4'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill(); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 24px Georgia'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(i, w / 2 + Math.cos(a) * 96, h / 2 + Math.sin(a) * 96 + 8); } }, { transparent: true });
    rel.add(face); face.position.z = 0.012;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 30), P.mat(0x222222)); rel.add(aro); aro.position.z = 0.01;
    const ph = new THREE.Group(), pm = new THREE.Group(); ph.position.z = pm.position.z = 0.02; rel.add(ph, pm);
    P.caixa(ph, 0.012, 0.07, 0.004, M.preto, 0, 0.03, 0); P.caixa(pm, 0.008, 0.1, 0.004, M.preto, 0, 0.045, 0);
    Mv.relogio = { ph, pm };
    // extintor e caixa de primeiros socorros perto da porta
    const ex = grupo(-2.75, Y2, -2.75); P.cil(ex, 0.07, 0.07, 0.45, P.mat(0xb01818, { roughness: 0.3 }), 0, 0.25, 0, 14);
    // papeis e mapa enrolado na mesa
    for (let i = 0; i < 4; i++) { const f = P.caixa(raiz, 0.21, 0.002, 0.29, M.papel, 1.25 + i * 0.03, Y2 + 0.762 + i * 0.002, 2.45 + i * 0.02); f.rotation.y = 0.2 * i - 0.2; f.castShadow = false; }
  }

  // ======================= varanda e caixa do sistema antigo =======================
  function varanda() {
    // duas cadeiras de varanda na frente (sul)
    const cadV = (x, z, ry) => { const c = grupo(x, Y1, z, ry); P.caixa(c, 0.55, 0.05, 0.5, M.madeira, 0, 0.42, 0); P.caixa(c, 0.55, 0.6, 0.05, M.madeira, 0, 0.75, -0.25).rotation.x = -0.2; [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]].forEach(([a, b]) => P.caixa(c, 0.05, 0.42, 0.05, M.madeiraEsc, a, 0.21, b)); col(x - 0.3, Y1, z - 0.3, x + 0.3, Y1 + 0.8, z + 0.3); };
    cadV(-1.6, 4.9, Math.PI + 0.3); cadV(-0.6, 5.0, Math.PI - 0.2);
    // barril de agua de chuva e vassoura
    P.cil(raiz, 0.3, 0.3, 0.85, P.mat(0x2a4a6a, { roughness: 0.5 }), -3.6, Y1 + 0.43, 5.2, 16);
    col(-3.9, Y1, 4.9, -3.3, Y1 + 0.9, 5.5);
    // caixa de juncao do sistema de comunicacao antigo (passarela, canto nordeste)
    const cj = grupo(3.9, Y2 + 0.9, -4.25);
    P.caixa(cj, 0.5, 0.6, 0.2, P.torre.M.ferrugem, 0, 0, 0);
    const tampa = grupo(-0.25, 0, 0.1, 0, cj); tampa.userData.dinamico = true; P.caixa(tampa, 0.5, 0.6, 0.03, P.torre.M.ferrugem, 0.25, 0, 0.015);
    const etiq = P.placaTexto(0.22, 0.08, 128, (g, w, h) => { g.fillStyle = '#c8b878'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 13px monospace'; g.fillText('SIST. AUX. 2', 6, 18); g.fillText('DESATIVADO', 6, 36); }); etiq.position.set(0.25, 0.18, 0.035); tampa.add(etiq);
    // cabos saindo para a antena velha (um cortado, um novo emendado)
    const cabo = (pts, cor) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => P.V3(p[0], p[1], p[2]))), 24, 0.01, 5), P.mat(cor)); raiz.add(t); return t; };
    cabo([[3.9, Y2 + 1.2, -4.25], [3.7, Y2 + 2.0, -3.6], [2.0, TETO + 0.3, -3.0], [-1.9, TETO + 0.6, -1.6]], 0x1a1a1a);
    Mv.caboNovo = cabo([[3.95, Y2 + 0.6, -4.2], [4.0, Y2 + 0.2, -3.6], [3.4, Y2 + 0.05, -3.1], [2.95, Y2 + 0.6, -1.0]], 0x8a2a1a);
    const dentro = grupo(0, 0, 0.0, 0, cj); P.caixa(dentro, 0.4, 0.5, 0.02, P.mat(0x3a3a30), 0, 0, -0.08);
    for (let i = 0; i < 6; i++) P.caixa(dentro, 0.05, 0.03, 0.04, P.mat([0x8a2020, 0x20208a, 0x208a20][i % 3]), -0.12 + (i % 3) * 0.12, 0.15 - Math.floor(i / 3) * 0.12, -0.05);
    const rele = P.caixa(dentro, 0.12, 0.08, 0.06, P.mat(0x2a2a2a), 0.05, -0.12, -0.04);
    const ledRele = P.esfera(dentro, 0.008, new THREE.MeshBasicMaterial({ color: 0xff2010 }), 0.1, -0.08, -0.005); ledRele.visible = false;
    Mv.caixaJuncao = { grupo: cj, tampa, aberta: false, ledRele };
    P.mundo.reg('caixa_juncao', cj, () => P.historia && P.historia.dicaJuncao ? P.historia.dicaJuncao() : 'Caixa de metal enferrujada', () => { if (P.historia && P.historia.aoJuncao) P.historia.aoJuncao(); else P.ui.pensar('"Sistema auxiliar 2 — desativado". Tem um cadeado velho.'); });
    Mv.animJuncao = dt => { const alvo = Mv.caixaJuncao.aberta ? -1.9 : 0; tampa.rotation.y += (alvo - tampa.rotation.y) * Math.min(1, dt * 5); };
    // envelope (aparece embaixo da porta no dia 3)
    const env = grupo(2.65, Y1 + 0.02, 2.55, 0.4); P.caixa(env, 0.24, 0.006, 0.16, P.mat(0xd8c8a0, { roughness: 0.9 }), 0, 0, 0); env.visible = false; Mv.envelope = env;
    P.mundo.reg('envelope', env, () => env.visible ? 'Pegar o envelope' : null, () => { if (P.historia && P.historia.aoEnvelope) P.historia.aoEnvelope(); });
    // caixa de ferramentas de Thomas (dia 4)
    const cx = grupo(2.0, Y2, 1.6, 0.3); P.caixa(cx, 0.5, 0.22, 0.24, P.mat(0xa01818, { roughness: 0.4, metalness: 0.3 }), 0, 0.11, 0); P.caixa(cx, 0.3, 0.03, 0.03, M.preto, 0, 0.26, 0); P.caixa(cx, 0.03, 0.05, 0.03, M.preto, -0.14, 0.235, 0); P.caixa(cx, 0.03, 0.05, 0.03, M.preto, 0.14, 0.235, 0);
    cx.visible = false; Mv.caixaFerramentas = cx;
    P.mundo.reg('caixa_ferramentas', cx, () => cx.visible ? 'Caixa de ferramentas' : null, () => { if (P.historia && P.historia.aoFerramentas) P.historia.aoFerramentas(); });
  }
  const TETO = 11.9;

  // ======================= chao: caminhonete do Ethan e caixa de correio =======================
  function chao() {
    const cx = grupo(14.2, 0, 13.5, -0.6, raiz.parent);
    P.cil(cx, 0.04, 0.04, 1.1, P.mat(0x5a4a3a), 0, 0.55, 0, 8);
    P.caixa(cx, 0.22, 0.2, 0.45, P.mat(0x2a3a5a, { metalness: 0.5, roughness: 0.5 }), 0, 1.2, 0);
    P.mundo.reg('correio', cx, () => 'Caixa de correio', () => P.ui.pensar(P.historia && P.historia.frasesCorreio ? P.historia.frasesCorreio() : 'Vazia. Ninguém manda carta para cá.'));
    P.fis.parede(14, 0, 13.2, 14.4, 1.3, 13.8);
  }

  // anima o que mexe (portas de armario, tv, relogio, carretel)
  let tTV = 0, acumTV = 0;
  Mv.atualizar = function (dt, t) {
    Mv.animGeladeira(dt); Mv.animGuardaRoupa(dt); Mv.animGaveta(dt); Mv.animArmario(dt); Mv.animJuncao(dt);
    if (Mv.cortinas) Mv.cortinas.forEach(c => c.atualizar(dt));
    if (Mv.tv.ligada) { tTV += dt; acumTV += dt; if (acumTV > 1 / 12) { acumTV = 0; desenharTV(tTV); } }
    const min = P.estado.minutos || 0;
    Mv.relogio.pm.rotation.z = -(min % 60) / 60 * Math.PI * 2; Mv.relogio.ph.rotation.z = -((min / 60) % 12) / 12 * Math.PI * 2;
    if (Mv.tocaFitas.tocando) Mv.tocaFitas.carretel.forEach(c => { c.rotation.y += dt * 5; });
    if (Mv.relogioMicro && (Mv._minAnt !== min)) {
      Mv._minAnt = min; const hs = String(Math.floor(min / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(min % 60)).padStart(2, '0');
      [Mv.relogioMicro, Mv.despertador].forEach(r => { const g = r.g; g.fillStyle = '#060806'; g.fillRect(0, 0, r.c.width, r.c.height); g.fillStyle = P.estado.energia === false ? '#000' : '#3aff6a'; g.font = 'bold ' + Math.round(r.c.height * 0.75) + 'px monospace'; g.textAlign = 'center'; g.fillText(hs, r.c.width / 2, r.c.height * 0.8); r.t.needsUpdate = true; });
    }
  };
})(J.p2);
