// parte2/moveis.js — moveis e objetos da torre: cozinha, sala com TV, quarto, banheiro e a cabine
// (computador de 2009, radio, toca-fitas, localizador de incendio, binoculo, armarios). Varios tem partes que mexem.
(function (P) {
  const Mv = P.moveis = {};
  let raiz, M;
  const Y1 = 6, Y2 = 9.2;
  const grupo = (x, y, z, ry, pai) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; (pai || raiz).add(g); return g; };
  // guarda o movel pelo nome: 23_moveis3d.js troca a aparencia dele pelo modelo detalhado
  Mv.g = {}; const vai = (n, o) => ((Mv.g[n] = Mv.g[n] || []).push(o), o);
  const col = (x0, y0, z0, x1, y1, z1, tag) => P.fis.parede(x0, y0, z0, x1, y1, z1, tag || 'movel');
  const matsCache = {};
  const mc = (k, f) => matsCache[k] || (matsCache[k] = f());
  function mats() {
    const lamb = P.texLambri();
    return {
      madeira: P.matTex(P.texGrao('movel', '#a4744a'), 0xffffff, { roughness: 0.52 }),
      madeiraEsc: P.matTex(P.texGrao('movelEsc', '#6e4a2c', 0.5), 0xffffff, { roughness: 0.5 }),
      brancoPint: P.matTex(P.texPintada('branco', '#e4ded0', 0.5), 0xffffff, { roughness: 0.55 }),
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
      cortina: P.matTex(P.texTecido('#a8936c', 'cortina'), 0xffffff, { roughness: 0.95, side: THREE.DoubleSide }),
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
      const g = vai('baixo', grupo(0, Y1, 0));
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
    Mv.animGeladeira = dt => { const alvo = gAberta ? 1.42 : 0; /* (abre para fora) */ pivG.rotation.y += (alvo - pivG.rotation.y) * Math.min(1, dt * 7); luzG.intensity = gAberta ? 0.9 : 0; };
    // armarios de cima
    const cima = (x0, x1) => { const g = vai('cima', grupo(0, Y1, 0)); P.bloco(g, x0, 1.45, zf, x1, 2.2, zf + 0.34, M.madeira, 0.8); const n = Math.round((x1 - x0) / 0.45); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; P.bloco(g, a + 0.015, 1.47, zf + 0.34, b - 0.015, 2.18, zf + 0.36, M.madeiraEsc, 0.6); P.caixa(g, 0.02, 0.1, 0.025, M.metal, i % 2 ? a + 0.06 : b - 0.06, 1.55, zf + 0.38); } };
    cima(-0.45, 0.5); cima(1.9, 2.75);
    // micro-ondas e cafeteira (o cafe da manha do dia 2)
    const mo = vai('micro', grupo(-0.05, Y1 + 0.9, zf + 0.28));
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
    const gCan = vai('canecas', grupo(0, 0, 0)); caneca(gCan, 0.8, Y1 + 0.9, -2.55, 0x2a4a7a); caneca(gCan, 0.68, Y1 + 0.9, -2.5, 0xe8e0d0);
    // mesa e cadeiras
    const mesa = vai('mesa', grupo(1.6, Y1, -1.15));
    P.caixa(mesa, 1.1, 0.04, 0.78, M.madeira, 0, 0.75, 0); [[-0.5, -0.34], [0.5, -0.34], [-0.5, 0.34], [0.5, 0.34]].forEach(([x, z]) => P.caixa(mesa, 0.05, 0.73, 0.05, M.madeiraEsc, x, 0.365, z));
    col(1.05, Y1, -1.54, 2.15, Y1 + 0.78, -0.76);
    caneca(mesa, -0.2, 0.77, 0.1, 0x7a2a2a);
    // jornal velho e cinzeiro
    const jornal = P.placaTexto(0.42, 0.3, 256, (g, w, h) => { g.fillStyle = '#e6e0cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 22px Georgia,serif'; g.fillText('O CORREIO DO VALE', 10, 26); g.fillRect(10, 32, w - 20, 2); g.font = '11px Georgia,serif'; for (let i = 0; i < 12; i++) g.fillRect(10 + (i % 2) * 120, 44 + Math.floor(i / 2) * 22, 110, 2); g.font = 'bold 13px Georgia'; g.fillText('Funcionário da torre deixa o cargo', 10, 160); P.grao(g, w, h, 18); });
    jornal.rotation.x = -Math.PI / 2; jornal.rotation.z = 0.3; jornal.position.set(0.2, 0.775, -0.1); mesa.add(jornal);
    P.mundo.reg('jornal', jornal, () => 'Ler o jornal', () => P.ui.documento('jornal'));
    const cadeira = (x, z, ry) => { const c = vai('cadeira', grupo(x, Y1, z, ry)); P.caixa(c, 0.42, 0.04, 0.42, M.madeira, 0, 0.45, 0); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([a, b]) => P.caixa(c, 0.035, 0.45, 0.035, M.madeiraEsc, a, 0.225, b)); P.caixa(c, 0.42, 0.5, 0.035, M.madeira, 0, 0.72, -0.19); return c; };
    cadeira(1.6, -0.45, Math.PI); cadeira(1.6, -1.85, 0);
  }

  // ======================= sala (sofa, TV, estante, cabideiro) =======================
  function sala() {
    // tapete
    const tap = vai('tapete', P.bloco(raiz, 0.6, Y1 + 0.012, 0.5, 2.9, Y1 + 0.022, 2.3, M.tapete, 2.3, false)); tap.material.map.repeat && tap.material.map.repeat.set(1, 1);
    // sofa de tres lugares virado para a TV (leste)
    const sf = grupo(-0.12, Y1, 0.3, Math.PI / 2); // (z 0.3: deixa a porta do banheiro, z 1.3 a 2.15, livre)
    P.caixa(sf, 1.9, 0.42, 0.85, M.sofa, 0, 0.21, 0); P.caixa(sf, 1.9, 0.5, 0.2, M.sofa, 0, 0.62, -0.33);
    P.caixa(sf, 0.18, 0.3, 0.85, M.sofa, -0.95, 0.5, 0); P.caixa(sf, 0.18, 0.3, 0.85, M.sofa, 0.95, 0.5, 0);
    [-0.6, 0, 0.6].forEach(x => { const a = P.caixa(sf, 0.6, 0.12, 0.62, M.sofa, x, 0.47, 0.08); a.scale.y = 1; });
    const almof = P.caixa(sf, 0.4, 0.34, 0.12, M.cobertor, 0.6, 0.66, -0.15); almof.rotation.z = 0.2;
    col(-0.55, Y1, -0.65, 0.32, Y1 + 0.9, 1.25);
    P.mundo.reg('sofa', sf, () => 'Sofá', () => P.ui.pensar('Tem um buraco de cigarro no braço do sofá. E o cheiro ainda está aqui.'));
    // mesinha de centro
    const mc2 = vai('centro', grupo(1.55, Y1, 1.3)); P.caixa(mc2, 0.5, 0.04, 0.9, M.madeira, 0, 0.42, 0); [[-0.2, -0.4], [0.2, -0.4], [-0.2, 0.4], [0.2, 0.4]].forEach(([a, b]) => P.caixa(mc2, 0.04, 0.4, 0.04, M.madeiraEsc, a, 0.2, b));
    col(1.3, Y1, 0.85, 1.8, Y1 + 0.45, 1.75);
    const controle = P.caixa(mc2, 0.05, 0.02, 0.17, M.preto, 0.05, 0.45, -0.15);
    // estante da TV + TV de tubo + aparelho de DVD
    const est = vai('rack', grupo(3.68, Y1, 1.3, -Math.PI / 2));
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
    const ext = vai('extintor', grupo(2.0, Y1, 2.82)); P.cil(ext, 0.07, 0.07, 0.45, P.mat(0xb01818, { roughness: 0.3 }), 0, 0.25, 0, 14); P.cil(ext, 0.02, 0.03, 0.08, M.preto, 0, 0.52, 0);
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
    const cm = vai('criado', grupo(-3.7, Y1, -1.2));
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
    Mv.animGuardaRoupa = dt => portas.forEach((p, i) => { const alvo = grAberto ? (i ? 1.7 : -1.7) : 0; p.rotation.y += (alvo - p.rotation.y) * Math.min(1, dt * 6); });
    Mv.caixaSapato = caixaSapato;
    // tapete e cortina
    vai('tapete', P.bloco(raiz, -3.6, Y1 + 0.012, -2.2, -2.1, Y1 + 0.02, -1.0, M.tapete, 1.5, false));
    Mv.cortinaQuarto = cortina('cortina_quarto', 'z', -3.87, -2.3, -0.8, Y1 + 0.85, Y1 + 2.3, 1);
  }
  // cortina que corre no varao (abre/fecha)
  function cortina(id, eixo, fixo, a, b, y0, y1, dentro) {
    const g = new THREE.Group(); raiz.add(g); const w = b - a, X = eixo === 'x', meio = (a + b) / 2, H = y1 - y0;
    const vz = fixo + dentro * 0.075, no = (t, y, d) => X ? [t, y, d] : [d, y, t];
    P.cil(g, 0.013, 0.013, w + 0.24, M.metal, ...no(meio, y1 + 0.03, vz), 10, X ? 0 : Math.PI / 2, X ? Math.PI / 2 : 0);
    [a - 0.13, b + 0.13].forEach(t => { P.esfera(g, 0.024, M.metal, ...no(t, y1 + 0.03, vz)); P.cil(g, 0.007, 0.007, 0.075, M.metal, ...no(t + (t < meio ? 0.05 : -0.05), y1 + 0.03, fixo + dentro * 0.0375), 7, X ? Math.PI / 2 : 0, X ? 0 : Math.PI / 2); });
    // dois panos com pregas: a mesma quantidade de tecido, espalhada (fechada) ou franzida (aberta, presa a meia altura)
    const N = 96, A = 13, F = 7, PANO = w / 2 * 1.5, dobras = [0, 1].map(lado => { const q = new THREE.PlaneGeometry(1, 1, N, A - 1), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (i % (N + 1)) / N * PANO / 0.6, (1 - Math.floor(i / (N + 1)) / (A - 1)) * H / 0.6); const m = new THREE.Mesh(q, M.cortina); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; });
    const aneis = [0, 1].map(lado => [...Array(F)].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.003, 5, 12), M.metal); r.rotation.y = X ? Math.PI / 2 : 0; g.add(r); return r; }));
    const C = { aberta: true, k: 1, id };
    C.posicionar = () => {
      const k = C.k, larg = (w / 2 + 0.05) * (1 - k) + w * 0.15 * k;
      dobras.forEach((m, lado) => {
        const p = m.geometry.attributes.position, s = lado ? -1 : 1, o = lado ? b + 0.03 : a - 0.03, sem = lado * 2.7;
        for (let j = 0; j < A; j++) {
          const v = j / (A - 1), aperto = 1 - 0.42 * k * Math.exp(-Math.pow((v - 0.6) / 0.17, 2)), lg = larg * aperto * (1 + 0.05 * v * (1 - k)), am = Math.min(0.055, lg / F / 4 * Math.sqrt(Math.max(0.2, Math.pow(PANO / lg, 2) - 1))) * (0.62 + 0.38 * Math.min(1, v * 5)), y = y1 - v * H;
          for (let i = 0; i <= N; i++) {
            const u = i / N, fa = u * F * Math.PI * 2 + sem + Math.sin(v * 2.6 + u * 9 + sem) * 0.55 * v, t = o + s * (u * lg + Math.sin(fa * 2) * lg / F * 0.07), d = vz + dentro * (Math.sin(fa) * am + Math.sin(v * 5 + u * 4 + sem) * 0.006 * v), q = j * (N + 1) + i;
            if (X) p.setXYZ(q, t, y, d); else p.setXYZ(q, d, y, t);
          }
        }
        p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); m.geometry.boundingBox = null;
        aneis[lado].forEach((r, i) => { r.position.set(...no(o + s * larg * (i + 0.25) / F, y1 + 0.016, vz)); });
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
    vai('tapetinho', P.caixa(raiz, 0.5, 0.02, 0.35, P.mat(0x6a8aa0, { roughness: 1 }), -3.0, Y1 + 0.025, 1.95));
    const toalha = vai('toalha', P.caixa(raiz, 0.04, 0.6, 0.45, P.matTex(P.texTecido('#c8c0a8', 'toalha'), 0xffffff), -0.72, Y1 + 1.25, 1.05)); toalha.castShadow = false;
  }

  // ======================= cabine de observacao =======================
  // junta varias caixas [w,h,d,x,y,z,ry] numa malha so (teclas, grades, pinazios): uma chamada de desenho
  function caixasJuntas(pai, lista, mat, sombra) {
    const pos = [], nor = [], uv = [];
    lista.forEach(([w, h, d, x, y, z, ry]) => { const g = P.uvCaixa(new THREE.BoxGeometry(w, h, d), w, h, d, 0.5).toNonIndexed(); if (ry) g.rotateY(ry); g.translate(x, y, z); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); g.dispose(); });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(bg, mat); m.castShadow = !!sombra; m.receiveShadow = true; pai.add(m); return m;
  }
  // tronco de piramide (traseira do monitor de tubo): frente larga em z=0, fundo estreito em -prof
  function tronco(pai, wF, hF, wT, hT, prof, mat, x, y, z) {
    const g = new THREE.CylinderGeometry(wT / Math.SQRT2, wF / Math.SQRT2, prof, 4, 1); g.rotateY(Math.PI / 4); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) + prof / 2) / prof, k = (hF / wF) * t + (hT / wT) * (1 - t); p.setY(i, p.getY(i) * k); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z - prof / 2); m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
  }
  const tubo = (pai, pts, r, mat, seg) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => P.V3(p[0], p[1], p[2]))), seg || 16, r, 5), mat); t.castShadow = false; pai.add(t); return t; };
  const rotulo = (nome, fundo, faixa, txt, sub) => mc('lata' + nome, () => P.matTex(P.tex('lata' + nome, 256, 128, (g, w, h) => {
    g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = faixa; g.fillRect(0, h * 0.32, w, h * 0.4);
    g.fillStyle = '#fff'; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; for (const x of [w * 0.25, w * 0.75]) { g.fillText(txt, x, h * 0.6); g.font = '13px Georgia'; g.fillText(sub, x, h * 0.86); g.font = 'bold 26px Georgia'; }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); P.grao(g, w, h, 14);
  }, null), 0xffffff, { roughness: 0.45, metalness: 0.2 }));

  function cabine() {
    const bege = mc('bege', () => P.mat(0xd9d1bb, { roughness: 0.48 })), begeEsc = mc('begeEsc', () => P.mat(0xbdb49c, { roughness: 0.55 })), grafite = mc('grafite', () => P.mat(0x242526, { roughness: 0.5 }));
    const tampo = mc('tampo', () => P.matTex(P.texGrao('tampo', '#9a6a40'), 0xffffff, { roughness: 0.4 }));
    const ferro = mc('ferro', () => P.mat(0x1d1d1c, { roughness: 0.62, metalness: 0.55 })), latao = M.latao, inox = M.inox;
    // ---------- mesas em L (sul e leste): tampo grosso, saia, pes e gaveteiro ----------
    const mesaS = vai('bancada', grupo(0, Y2, 0));
    P.bloco(mesaS, -0.9, 0.72, 2.26, 2.93, 0.765, 2.93, tampo, 0.9); P.bloco(mesaS, 2.26, 0.72, -1.0, 2.93, 0.765, 2.26, tampo, 0.9);
    P.bloco(mesaS, -0.32, 0.63, 2.28, 2.28, 0.72, 2.31, M.madeira, 0.9); P.bloco(mesaS, 2.28, 0.63, -0.96, 2.31, 0.72, 2.26, M.madeira, 0.9);
    P.bloco(mesaS, -0.86, 0.63, 2.88, 2.9, 0.72, 2.91, M.madeira, 0.9); P.bloco(mesaS, 2.88, 0.63, -0.96, 2.91, 0.72, 2.88, M.madeira, 0.9);
    [[2.3, 2.3], [2.88, 2.88], [2.3, -0.96], [2.88, -0.96], [-0.3, 2.88]].forEach(([x, z]) => P.bloco(mesaS, x - 0.028, 0, z - 0.028, x + 0.028, 0.72, z + 0.028, M.madeiraEsc, 1));
    // gaveteiro (a gaveta de cima e a do caderno de Michael)
    P.bloco(mesaS, -0.86, 0.02, 2.3, -0.34, 0.72, 2.9, M.madeira, 0.6); P.bloco(mesaS, -0.86, 0, 2.32, -0.34, 0.05, 2.9, M.madeiraEsc, 0.6);
    [[0.38, 0.2], [0.16, 0.2]].forEach(([y, hh]) => { P.caixa(mesaS, 0.47, hh, 0.02, M.madeira, -0.6, y, 2.29); P.caixa(mesaS, 0.12, 0.018, 0.025, latao, -0.6, y + 0.04, 2.272); });
    const gav = grupo(-0.6, 0.6, 2.3, 0, mesaS); P.caixa(gav, 0.47, 0.15, 0.04, M.madeira, 0, 0, 0); P.caixa(gav, 0.12, 0.018, 0.03, latao, 0, 0.02, -0.03);
    const gavFundo = P.caixa(gav, 0.42, 0.1, 0.5, P.mat(0x4a3420), 0, -0.01, 0.27); gavFundo.castShadow = false;
    const caderno = P.caixa(gav, 0.17, 0.02, 0.24, P.mat(0x2a3a5a, { roughness: 0.8 }), 0.02, 0.04, 0.25); Mv.cadernoMesh = caderno;
    [[-0.12, 0.03, 0.3, 0.3], [0.13, 0.025, 0.12, 0.2]].forEach(([x, y, z, r]) => { const l = P.cil(gav, 0.004, 0.004, 0.17, P.mat(0xd8b040), x, y, z, 6, 0, Math.PI / 2); l.rotation.y = r; l.castShadow = false; });
    let gavAberta = false;
    Mv.gaveta = { abrir(v) { gavAberta = v; }, get aberta() { return gavAberta; } };
    P.mundo.reg('gaveta', gav, () => gavAberta ? 'Fechar a gaveta' : 'Abrir a gaveta', () => { gavAberta = !gavAberta; P.audio.tocar('gaveta', { pos: P.V3(-0.6, Y2 + 0.6, 2.3), vol: 0.8 }); if (gavAberta && P.historia && P.historia.aoGaveta) P.historia.aoGaveta(); });
    Mv.animGaveta = dt => { const alvo = gavAberta ? -0.32 : 0; gav.position.z += (2.3 + alvo - gav.position.z) * Math.min(1, dt * 8); };
    P.mundo.reg('caderno', caderno, () => (gavAberta && caderno.visible) ? 'Pegar o caderno' : null, () => { if (P.historia && P.historia.aoCaderno) P.historia.aoCaderno(); }, { dist: 2 });
    col(-0.9, Y2, 2.25, 2.93, Y2 + 0.78, 2.93); col(2.25, Y2, -1.0, 2.93, Y2 + 0.78, 2.28);

    // ---------- computador: monitor de tubo bege (traseira em tronco), gabinete torre, teclado, mouse ----------
    const pc = grupo(0.45, Y2 + 0.765, 2.52, Math.PI);
    P.cil(pc, 0.115, 0.125, 0.018, bege, 0, 0.009, -0.08, 28); P.caixa(pc, 0.1, 0.06, 0.12, begeEsc, 0, 0.045, -0.08);
    P.caixa(pc, 0.44, 0.39, 0.07, bege, 0, 0.29, 0.015);
    tronco(pc, 0.4, 0.35, 0.22, 0.17, 0.3, bege, 0, 0.29, -0.02);
    caixasJuntas(pc, [[0.37, 0.016, 0.008, 0, 0.29 + 0.143, 0.051], [0.37, 0.016, 0.008, 0, 0.29 - 0.143, 0.051], [0.016, 0.3, 0.008, -0.177, 0.29, 0.051], [0.016, 0.3, 0.008, 0.177, 0.29, 0.051], [0.08, 0.016, 0.004, -0.11, 0.115, 0.051]].concat([...Array(9)].map((_, i) => [0.006, 0.004, 0.16, -0.08 + i * 0.02, 0.43, -0.12])), grafite);
    const telaPC = tela(0.34, 0.27, 512, 400); telaPC.m.position.set(0, 0.29, 0.0515); pc.add(telaPC.m);
    P.cil(pc, 0.009, 0.009, 0.006, begeEsc, 0.15, 0.115, 0.052, 12, Math.PI / 2);
    P.caixa(pc, 0.012, 0.006, 0.004, new THREE.MeshBasicMaterial({ color: 0x40ff60 }), 0.178, 0.115, 0.052);
    const tecl = vai('teclado', grupo(0.45, Y2 + 0.765, 2.32, Math.PI));
    P.caixa(tecl, 0.47, 0.024, 0.175, bege, 0, 0.012, 0);
    const teclas = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) teclas.push([0.026, 0.012, 0.026, -0.2 + c * 0.031, 0.029, -0.058 + r * 0.031]);
    teclas.push([0.17, 0.012, 0.026, -0.01, 0.029, 0.066]); for (let c = 0; c < 12; c++) teclas.push([0.024, 0.01, 0.02, -0.19 + c * 0.034, 0.028, -0.083]);
    caixasJuntas(tecl, teclas, mc('teclas', () => P.mat(0xebe5d4, { roughness: 0.5 })));
    caixasJuntas(tecl, [[0.026, 0.012, 0.026, -0.2 + 13 * 0.031, 0.0291, -0.058 + 2 * 0.031], [0.055, 0.012, 0.026, -0.2 + 12.5 * 0.031, 0.0291, -0.058 + 3 * 0.031]], begeEsc);
    const gMou = vai('mouse', grupo(0, 0, 0));
    tubo(gMou, [[0.45, Y2 + 0.78, 2.41], [0.47, Y2 + 0.77, 2.5], [0.3, Y2 + 0.77, 2.82], [0.2, Y2 + 0.6, 2.88]], 0.004, M.preto, 12);
    P.caixa(gMou, 0.23, 0.004, 0.19, mc('mousepad', () => P.mat(0x223050, { roughness: 0.95 })), 0.9, Y2 + 0.767, 2.42);
    // mouse: casco em meia-cúpula achatada, botões separados por um vinco e rodinha
    const mouse = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), bege);
    mouse.scale.set(0.03, 0.02, 0.05); mouse.position.set(0.9, Y2 + 0.769, 2.42); gMou.add(mouse);
    const msc = mc('mouseVinco', () => P.mat(0x8a8270, { roughness: 0.7 }));
    P.caixa(gMou, 0.0016, 0.004, 0.03, msc, 0.9, Y2 + 0.785, 2.452);
    P.cil(gMou, 0.0055, 0.0055, 0.0042, M.preto, 0.9, Y2 + 0.785, 2.448, 12, 0, Math.PI / 2);
    tubo(gMou, [[0.9, Y2 + 0.78, 2.47], [0.92, Y2 + 0.77, 2.6], [0.75, Y2 + 0.77, 2.8], [0.6, Y2 + 0.6, 2.88]], 0.0035, M.preto, 12);
    const gab = vai('gabinete', grupo(1.3, Y2, 2.6, Math.PI)); P.caixa(gab, 0.2, 0.44, 0.46, bege, 0, 0.22, 0);
    caixasJuntas(gab, [[0.17, 0.05, 0.006, 0, 0.37, 0.231], [0.17, 0.05, 0.006, 0, 0.313, 0.231], [0.1, 0.03, 0.006, 0, 0.255, 0.231]], begeEsc);
    caixasJuntas(gab, [[0.13, 0.004, 0.004, 0, 0.36, 0.235], [0.08, 0.004, 0.004, 0, 0.25, 0.235]].concat([...Array(6)].map((_, i) => [0.14, 0.006, 0.004, 0, 0.04 + i * 0.014, 0.232])), grafite);
    P.cil(gab, 0.016, 0.016, 0.008, begeEsc, 0, 0.17, 0.233, 14, Math.PI / 2);
    const ledPC = P.caixa(gab, 0.012, 0.012, 0.01, new THREE.MeshBasicMaterial({ color: 0x30ff40 }), 0.05, 0.13, 0.233); Mv.ledPC = ledPC;
    tubo(raiz, [[1.3, Y2 + 0.3, 2.85], [1.0, Y2 + 0.2, 2.88], [0.5, Y2 + 0.6, 2.88], [0.45, Y2 + 0.85, 2.84]], 0.006, M.preto, 14);
    Mv.pc = { tela: telaPC, grupo: pc, pos: P.V3(0.45, Y2 + 1.05, 2.45) };
    P.fundirGrupo(pc); P.fundirGrupo(tecl); P.fundirGrupo(gab, [ledPC]);
    P.mundo.reg('pc', pc, () => P.historia && P.historia.dicaPC ? P.historia.dicaPC() : 'Usar o computador', () => { if (P.pcOS) P.pcOS.abrir(); }, { dist: 2.0 });
    P.mundo.int('pc').obj = pc; tecl.traverse(m => { m.userData.interativo = P.mundo.int('pc'); });
    // ---------- luminaria de mesa articulada (verde, branca por dentro) ----------
    const lum = grupo(-0.55, Y2 + 0.765, 2.7);
    P.cil(lum, 0.08, 0.095, 0.028, M.verde, 0, 0.014, 0, 20);
    const b1 = P.cil(lum, 0.01, 0.01, 0.3, M.inox, 0, 0.17, 0.04, 8); b1.rotation.x = 0.28; const b2 = P.cil(lum, 0.009, 0.009, 0.24, M.inox, 0, 0.37, -0.02, 8); b2.rotation.x = -0.9;
    P.esfera(lum, 0.018, M.verde, 0, 0.31, 0.08);
    const cupG = new THREE.ConeGeometry(0.1, 0.15, 20, 1, true);
    const cup = new THREE.Mesh(cupG, P.mat(0x2f5a3c, { side: THREE.FrontSide, metalness: 0.3, roughness: 0.35 })); cup.position.set(0, 0.43, -0.13); cup.rotation.x = 0.7; lum.add(cup);
    const cupD = new THREE.Mesh(cupG, P.mat(0xf0ece0, { side: THREE.BackSide, roughness: 0.4 })); cupD.position.copy(cup.position); cupD.rotation.copy(cup.rotation); lum.add(cupD);
    const Llum = P.torre.luz('luminaria', -0.55, Y2 + 1.12, 2.55, 0xffd8a0, 1.1, 3.5, 'nada');
    Llum.g.visible = false;
    const lampLum = P.esfera(lum, 0.03, Llum.mat, 0, 0.4, -0.16); lampLum.castShadow = false;
    P.fundirGrupo(lum);
    P.mundo.reg('luminaria', lum, () => Llum.ligada ? 'Apagar a luminária' : 'Acender a luminária', () => Llum.ligar(!Llum.ligada));
    // ---------- livro de ocorrencias, caneca, porta-lapis, garrafa termica, papeis ----------
    const livro = P.caixa(raiz, 0.3, 0.03, 0.22, P.mat(0x6a2020, { roughness: 0.7 }), -0.12, Y2 + 0.78, 2.5); livro.rotation.y = 0.15;
    P.mundo.reg('livro', livro, () => 'Livro de ocorrências', () => P.ui.documento('livro_ocorrencias'));
    const can = vai('miudezas', grupo(1.04, Y2 + 0.765, 2.66, 0.6)); P.cil(can, 0.04, 0.036, 0.095, P.mat(0xe8e0d0, { roughness: 0.25 }), 0, 0.0475, 0, 18);
    const alca = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 14), P.mat(0xe8e0d0, { roughness: 0.25 })); alca.position.set(0.043, 0.05, 0); can.add(alca);
    P.cil(can, 0.035, 0.035, 0.004, P.mat(0x2a1408, { roughness: 0.1 }), 0, 0.085, 0, 16);
    const lapis = vai('miudezas', grupo(-0.2, Y2 + 0.765, 2.8)); P.cil(lapis, 0.035, 0.032, 0.1, M.verde, 0, 0.05, 0, 14);
    [[0.01, 0.2, 0.1], [-0.012, -0.15, 0.2], [0.005, 0.1, -0.2], [-0.01, -0.05, -0.12]].forEach(([x, rz, rx], i) => { const l = P.cil(lapis, 0.004, 0.004, 0.17, P.mat([0xd8b040, 0x2a3a8a, 0xd8b040, 0xb02020][i]), x, 0.12, 0, 6, rx, rz); l.castShadow = false; });
    const term = vai('miudezas', grupo(1.22, Y2 + 0.765, 2.82)); P.cil(term, 0.042, 0.042, 0.28, mc('termica', () => P.mat(0x2e5a3a, { roughness: 0.35, metalness: 0.3 })), 0, 0.14, 0, 16); P.cil(term, 0.044, 0.044, 0.07, M.inox, 0, 0.315, 0, 16); P.cil(term, 0.044, 0.044, 0.012, M.inox, 0, 0.012, 0, 16);
    for (let i = 0; i < 4; i++) { const f = vai('miudezas', P.caixa(raiz, 0.21, 0.002, 0.29, M.papel, 1.42 + i * 0.03, Y2 + 0.767 + i * 0.002, 2.4 + i * 0.02)); f.rotation.y = 0.2 * i - 0.2; f.castShadow = false; }
    // prancheta com a escala de servico perto do radio
    const pran = vai('miudezas', grupo(2.55, Y2 + 0.767, 1.55, -1.4)); P.caixa(pran, 0.23, 0.006, 0.32, P.mat(0x7a5a3a, { roughness: 0.7 }), 0, 0.003, 0); P.caixa(pran, 0.21, 0.002, 0.28, M.papel, 0, 0.007, 0.01); P.caixa(pran, 0.08, 0.012, 0.025, M.inox, 0, 0.01, -0.14);
    // ---------- toca-fitas portatil ----------
    const tf = grupo(1.75, Y2 + 0.765, 2.62, Math.PI);
    P.caixa(tf, 0.34, 0.14, 0.09, P.mat(0x2b2b2e, { roughness: 0.4 }), 0, 0.07, 0);
    P.caixa(tf, 0.16, 0.09, 0.005, P.mat(0x111111, { roughness: 0.1 }), -0.06, 0.075, 0.046);
    const carretel = [-0.1, -0.02].map(x => { const c = P.cil(tf, 0.014, 0.014, 0.004, P.mat(0xe8e8e8), x, 0.075, 0.049, 8, Math.PI / 2); return c; });
    [0.07, 0.11, 0.15].forEach(x => P.cil(tf, 0.03, 0.03, 0.005, P.mat(0x555555, { metalness: 0.5 }), x, 0.075, 0.047, 16, Math.PI / 2));
    caixasJuntas(tf, [...Array(5)].map((_, i) => [0.035, 0.015, 0.03, -0.13 + i * 0.045, 0.148, 0.01]), P.mat(0x777777));
    const alcaTf = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 6, 16, Math.PI), P.mat(0x111111)); alcaTf.position.set(0, 0.14, -0.02); tf.add(alcaTf);
    Mv.tocaFitas = { grupo: tf, carretel, tocando: false, pos: P.V3(1.75, Y2 + 0.85, 2.6) };
    P.fundirGrupo(tf, carretel);
    P.mundo.reg('toca_fitas', tf, () => P.historia && P.historia.dicaFitas ? P.historia.dicaFitas() : 'Toca-fitas', () => { if (P.fitas) P.fitas.abrir(); });
    // ---------- radio base: caixa de metal, painel com alto-falante, mostrador, medidor de sinal, botoes; microfone de mesa ----------
    const rd = grupo(2.58, Y2 + 0.765, 0.55, -Math.PI / 2);
    const caixaR = mc('caixaRadio', () => P.matTex(P.texMetalPintado('#40443e', 'radio'), 0xffffff, { roughness: 0.5, metalness: 0.4 }));
    P.caixa(rd, 0.5, 0.17, 0.3, caixaR, 0, 0.085, 0);
    P.caixa(rd, 0.48, 0.15, 0.01, mc('painelR', () => P.mat(0x1c1e1d, { roughness: 0.55 })), 0, 0.085, 0.152);
    const grelha = P.placaTexto(0.12, 0.11, 128, (g, w, h) => { g.fillStyle = '#2a2c2b'; g.fillRect(0, 0, w, h); g.fillStyle = '#060606'; for (let y = 6; y < h; y += 9) for (let x = 6 + (y % 18 ? 4 : 0); x < w; x += 9) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } }); grelha.position.set(-0.165, 0.085, 0.158); rd.add(grelha);
    const disp = tela(0.13, 0.042, 256, 80); disp.m.position.set(-0.02, 0.122, 0.158); rd.add(disp.m);
    const medidor = P.placaTexto(0.075, 0.045, 128, (g, w, h) => { g.fillStyle = '#e8c890'; g.fillRect(0, 0, w, h); g.strokeStyle = '#222'; g.lineWidth = 1.5; g.beginPath(); g.arc(w / 2, h * 1.25, h * 1.0, -2.3, -0.84); g.stroke(); for (let i = 0; i <= 10; i++) { const a = -2.3 + i * 0.146; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * h, h * 1.25 + Math.sin(a) * h); g.lineTo(w / 2 + Math.cos(a) * h * 0.84, h * 1.25 + Math.sin(a) * h * 0.84); g.stroke(); } g.fillStyle = '#a02020'; g.fillRect(w * 0.7, 6, w * 0.22, 3); g.fillStyle = '#222'; g.font = 'bold 11px sans-serif'; g.fillText('S', 8, h - 6); }, { emissive: new THREE.Color(0x5a4020), emissiveIntensity: 0.6 });
    medidor.position.set(0.12, 0.122, 0.158); rd.add(medidor);
    const agulha = P.caixa(rd, 0.002, 0.03, 0.002, M.preto, 0.105, 0.115, 0.16); agulha.rotation.z = 0.5; agulha.castShadow = false;
    caixasJuntas(rd, [...Array(5)].map((_, i) => [0.018, 0.012, 0.008, -0.07 + i * 0.024, 0.05, 0.16]), P.mat(0x8a8a86, { roughness: 0.4 }));
    const knobs = [[0.08, 0.04, 0.03], [0.15, 0.04, 0.02], [0.2, 0.04, 0.02]].map(([x, y, r]) => { const k = P.cil(rd, r, r * 1.08, 0.024, M.preto, x, y, 0.17, 18, Math.PI / 2); P.caixa(rd, 0.003, r * 0.8, 0.003, M.inox, x, y + r * 0.45, 0.183).castShadow = false; return k; });
    const ledTx = P.esfera(rd, 0.006, new THREE.MeshBasicMaterial({ color: 0x220000 }), 0.2, 0.135, 0.16);
    const ledRx = P.esfera(rd, 0.006, new THREE.MeshBasicMaterial({ color: 0x002200 }), 0.2, 0.112, 0.16);
    [-1, 1].forEach(s => { P.caixa(rd, 0.012, 0.12, 0.012, inox, s * 0.232, 0.085, 0.19); P.caixa(rd, 0.012, 0.012, 0.035, inox, s * 0.232, 0.14, 0.172); P.caixa(rd, 0.012, 0.012, 0.035, inox, s * 0.232, 0.03, 0.172); });
    caixasJuntas(rd, [...Array(10)].map((_, i) => [0.006, 0.12, 0.03, -0.2 + i * 0.044, 0.085, -0.165]), ferro);
    // alto-falante externo
    const af = grupo(-0.42, 0, 0.02, 0.35, rd); P.caixa(af, 0.15, 0.14, 0.12, caixaR, 0, 0.07, 0); const gr2 = grelha.clone(); gr2.scale.set(1.05, 1.05, 1); gr2.position.set(0, 0.07, 0.061); af.add(gr2);
    // microfone de mesa (base pesada, haste, capsula e tecla)
    const mic = grupo(0.36, 0, 0.12, -0.3, rd);
    P.cil(mic, 0.055, 0.065, 0.025, ferro, 0, 0.0125, 0, 20); P.caixa(mic, 0.03, 0.012, 0.05, inox, 0, 0.03, 0.03);
    P.cil(mic, 0.007, 0.007, 0.12, inox, 0, 0.085, 0, 8);
    const cap = P.cil(mic, 0.024, 0.026, 0.075, mc('micCap', () => P.mat(0x3a3c3a, { roughness: 0.35, metalness: 0.6 })), 0, 0.16, 0.015, 16, Math.PI / 2 - 0.35); cap.castShadow = false;
    P.cil(mic, 0.027, 0.027, 0.01, inox, 0, 0.172, 0.05, 16, Math.PI / 2 - 0.35);
    tubo(rd, [[0.36, 0.01, 0.06], [0.3, 0.004, 0.0], [0.22, 0.004, -0.08], [0.15, 0.06, -0.16]], 0.004, M.preto, 14);
    tubo(raiz, [[2.75, Y2 + 0.8, 0.55], [2.86, Y2 + 0.74, 0.62], [2.88, Y2 + 0.3, 0.7], [2.9, Y2 + 0.02, 0.9]], 0.007, M.preto, 14);
    Mv.radio = { grupo: rd, disp, ledTx, ledRx, knobs, mic, pos: P.V3(2.6, Y2 + 0.95, 0.55) };
    P.fundirGrupo(rd, [ledTx, ledRx]);
    P.mundo.reg('radio', rd, () => P.historia && P.historia.dicaRadio ? P.historia.dicaRadio() : 'Rádio', () => { if (P.radio) P.radio.abrir(); });
    // ---------- binoculo ----------
    const bin = grupo(2.6, Y2 + 0.785, -0.55, 0.4);
    [-0.045, 0.045].forEach(x => { P.cil(bin, 0.032, 0.03, 0.16, M.preto, x, 0.03, 0, 14, Math.PI / 2); P.cil(bin, 0.036, 0.036, 0.03, P.mat(0x111111), x, 0.03, 0.08, 14, Math.PI / 2); });
    P.caixa(bin, 0.05, 0.02, 0.06, M.preto, 0, 0.05, 0);
    Mv.binoculo = bin;
    P.fundirGrupo(bin);
    P.mundo.reg('binoculo', bin, () => 'Pegar o binóculo', () => { bin.visible = false; P.inv.adicionar('binoculo'); P.ui.aviso('Binóculo guardado. Segure o botão direito (ou B) para usar.'); if (P.historia && P.historia.aoPegar) P.historia.aoPegar('binoculo'); });

    // ---------- localizador de incendios no centro: pedestal de madeira, mesa redonda de metal, mapa, anel de graus e miras ----------
    const lf = grupo(0, Y2, -0.3);
    P.caixa(lf, 0.15, 0.9, 0.15, M.madeiraEsc, 0, 0.47, 0);
    caixasJuntas(lf, [[0.66, 0.07, 0.11, 0, 0.035, 0], [0.11, 0.07, 0.66, 0, 0.035, 0], [0.56, 0.05, 0.56, 0, 0.93, 0]], M.madeiraEsc, true);
    [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2, br = P.caixa(lf, 0.04, 0.32, 0.04, M.madeiraEsc, Math.cos(a) * 0.16, 0.2, Math.sin(a) * 0.16); br.rotation.set(Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62); });
    P.cil(lf, 0.475, 0.475, 0.035, mc('aluFundido', () => P.mat(0x4a4c4a, { roughness: 0.45, metalness: 0.7 })), 0, 0.975, 0, 48);
    const mapaLoc = P.placaTexto(0.8, 0.8, 1024, (g, w, h) => {
      const R = Math.random, cx = w / 2, cy = h / 2;
      g.fillStyle = '#d8cfae'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, r = 40 + R() * 120, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(110,146,84,.5)'); gr.addColorStop(1, 'rgba(110,146,84,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.fillStyle = 'rgba(70,120,170,.55)'; g.beginPath(); g.ellipse(w * 0.27, h * 0.66, 70, 38, 0.5, 0, 7); g.fill();
      [[0.32, 0.3, 11], [0.7, 0.36, 9], [0.62, 0.72, 12], [0.2, 0.45, 7], [0.5, 0.5, 6], [0.82, 0.6, 8]].forEach(([px, py, n]) => { for (let k = 1; k <= n; k++) { g.strokeStyle = k % 5 ? 'rgba(130,78,34,.62)' : 'rgba(100,56,20,.95)'; g.lineWidth = k % 5 ? 1.2 : 2.2; g.beginPath(); for (let a = 0; a <= 6.35; a += 0.12) { const rr = k * 13 * (1 + 0.22 * Math.sin(a * 3 + k * 0.7 + px * 9) + 0.1 * Math.sin(a * 7 + py * 5)); const x = w * px + Math.cos(a) * rr * 1.25, y = h * py + Math.sin(a) * rr; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.stroke(); } });
      g.strokeStyle = '#3a72a8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, h * 0.82); g.bezierCurveTo(w * 0.2, h * 0.7, w * 0.3, h * 0.72, w * 0.27, h * 0.66); g.moveTo(w * 0.27, h * 0.66); g.bezierCurveTo(w * 0.45, h * 0.55, w * 0.6, h * 0.95, w, h * 0.88); g.stroke();
      g.strokeStyle = 'rgba(40,30,20,.35)'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.stroke(); }
      g.fillStyle = 'rgba(40,30,20,.55)'; g.font = '15px serif'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) g.fillText(String(i + j * 8 + 1), i * w / 8 + 6, j * h / 8 + 18);
      g.strokeStyle = '#7a2a1a'; g.lineWidth = 3; g.setLineDash([12, 7]); g.beginPath(); g.moveTo(cx, cy); g.bezierCurveTo(w * 0.58, h * 0.68, w * 0.66, h * 0.82, w * 0.74, h); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(cx, cy - 12); g.lineTo(cx - 10, cy + 8); g.lineTo(cx + 10, cy + 8); g.closePath(); g.fill();
      g.strokeStyle = '#b01818'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.62 - 10, h * 0.3 - 10); g.lineTo(w * 0.62 + 10, h * 0.3 + 10); g.moveTo(w * 0.62 + 10, h * 0.3 - 10); g.lineTo(w * 0.62 - 10, h * 0.3 + 10); g.stroke();
      g.fillStyle = '#b01818'; g.font = 'bold 22px serif'; g.textAlign = 'center'; g.fillText('03/09', w * 0.62, h * 0.3 - 18);
      for (let a = 0; a < 360; a += 10) { const ar = (a - 90) * Math.PI / 180; g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ar) * w, cy + Math.sin(ar) * w); g.stroke(); }
      P.grao(g, w, h, 12);
      g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.arc(cx, cy, w / 2 - 2, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
    }, { alphaTest: 0.5, roughness: 0.55 });
    mapaLoc.rotation.x = -Math.PI / 2; mapaLoc.position.y = 0.9935; lf.add(mapaLoc);
    const escala = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.472, 96, 1), new THREE.MeshStandardMaterial({ map: P.tex('anelGraus', 1024, 1024, (g, w, h) => {
      const cx = w / 2, R0 = w / 2 * 0.4 / 0.472; g.fillStyle = '#8e7340'; g.beginPath(); g.arc(cx, cx, w / 2, 0, 7); g.fill();
      g.strokeStyle = '#151515'; g.fillStyle = '#151515';
      for (let a = 0; a < 360; a++) { const ar = (a - 90) * Math.PI / 180, l = a % 10 ? (a % 5 ? 10 : 18) : 28; g.lineWidth = a % 10 ? 1.4 : 2.4; g.beginPath(); g.moveTo(cx + Math.cos(ar) * (w / 2 - 2), cx + Math.sin(ar) * (w / 2 - 2)); g.lineTo(cx + Math.cos(ar) * (w / 2 - 2 - l), cx + Math.sin(ar) * (w / 2 - 2 - l)); g.stroke(); }
      g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let a = 0; a < 360; a += 10) { const ar = (a - 90) * Math.PI / 180, rr = (w / 2 + R0) / 2 - 8; g.save(); g.translate(cx + Math.cos(ar) * rr, cx + Math.sin(ar) * rr); g.rotate(ar + Math.PI / 2); g.fillText(String(a), 0, 0); g.restore(); }
      P.grao(g, w, h, 10);
    }, null), roughness: 0.45, metalness: 0.3 }));
    escala.rotation.x = -Math.PI / 2; escala.position.y = 0.995; escala.rotation.z = Math.PI / 2; lf.add(escala);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.474, 0.012, 8, 64), mc('aluClaro', () => P.mat(0xb8b6ae, { roughness: 0.3, metalness: 0.85 }))); anel.rotation.x = Math.PI / 2; anel.position.y = 0.998; lf.add(anel);
    const mira = grupo(0, 0.998, 0, 0.7, lf);
    P.caixa(mira, 0.07, 0.012, 0.05, M.inox, 0.45, 0.004, 0); P.caixa(mira, 0.07, 0.012, 0.05, M.inox, -0.45, 0.004, 0);
    P.caixa(mira, 0.008, 0.17, 0.008, M.inox, 0.45, 0.09, 0.022); P.caixa(mira, 0.008, 0.17, 0.008, M.inox, 0.45, 0.09, -0.022); P.caixa(mira, 0.008, 0.008, 0.052, M.inox, 0.45, 0.175, 0);
    P.cil(mira, 0.0012, 0.0012, 0.16, M.preto, 0.45, 0.09, 0, 4);
    P.caixa(mira, 0.006, 0.12, 0.045, M.inox, -0.45, 0.066, 0); P.caixa(mira, 0.007, 0.03, 0.006, M.preto, -0.448, 0.1, 0);
    P.cil(mira, 0.0012, 0.0012, 0.9, M.preto, 0, 0.012, 0, 4, 0, Math.PI / 2);
    [0.25, -0.25].forEach(z => P.cil(lf, 0.014, 0.014, 0.03, M.preto, 0, 0.97, z * 1.93, 10, Math.PI / 2));
    col(-0.5, Y2, -0.8, 0.5, Y2 + 1.1, 0.2);
    P.fundirGrupo(lf);
    P.mundo.reg('localizador', lf, () => 'Localizador de incêndios', () => P.ui.pensar('Um X marcado a lápis vermelho no mapa: 03/09. Não tem nenhum incêndio registrado nessa data.'));
    // ---------- tapete oval trancado embaixo do localizador ----------
    const tap = new THREE.Mesh(new THREE.CircleGeometry(1, 64), P.matTex(P.tex('tapeteTrancado', 512, 512, (g, w, h) => {
      const cores = ['#5e3026', '#4a5440', '#8a7450', '#3a4048', '#6a4a30', '#552822', '#7a6a4c', '#3c3a32'], R = Math.random;
      for (let r = w / 2; r > 0; r -= 9) { g.fillStyle = cores[Math.floor(R() * cores.length)]; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.stroke();
        g.strokeStyle = 'rgba(255,240,210,.12)'; g.lineWidth = 2; for (let a = 0; a < 6.28; a += 0.05) { g.beginPath(); g.arc(w / 2, h / 2, r - 4, a, a + 0.025); g.stroke(); } }
      P.grao(g, w, h, 18);
    }, null), 0xffffff, { roughness: 1 }));
    tap.rotation.x = -Math.PI / 2; tap.scale.set(1.25, 0.95, 1); tap.position.set(0.05, Y2 + 0.014, -0.25); tap.receiveShadow = true; raiz.add(tap);
    // ---------- banquinho de raio (pes de vidro) ----------
    const banq = grupo(0.95, Y2, -1.05, 0.3);
    const vidroIso = mc('isolador', () => new THREE.MeshStandardMaterial({ color: 0x4f9a78, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82 }));
    P.caixa(banq, 0.38, 0.035, 0.38, M.madeira, 0, 0.6, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const p = P.caixa(banq, 0.04, 0.55, 0.04, M.madeira, a * 0.15, 0.36, b * 0.15); p.rotation.set(b * 0.08, 0, -a * 0.08); const iso = P.cil(banq, 0.035, 0.045, 0.075, vidroIso, a * 0.17, 0.0375, b * 0.17, 14); iso.userData.fundirVidro = true; P.esfera(banq, 0.033, vidroIso, a * 0.17, 0.078, b * 0.17, 1, 0.5, 1).userData.fundirVidro = true; });
    caixasJuntas(banq, [[0.32, 0.03, 0.03, 0, 0.25, 0.165], [0.32, 0.03, 0.03, 0, 0.25, -0.165], [0.03, 0.03, 0.32, 0.165, 0.25, 0], [0.03, 0.03, 0.32, -0.165, 0.25, 0]], M.madeira);
    col(0.72, Y2, -1.28, 1.18, Y2 + 0.62, -0.82);
    P.fundirGrupo(banq);
    P.mundo.reg('banquinho', banq, () => 'Banquinho', () => P.ui.pensar('Um banquinho de madeira com pés de vidro. É para subir nele quando cai raio perto da torre.'));
    // ---------- cadeira giratoria de madeira (encosto de ripas) ----------
    const cad = grupo(0.45, Y2, 1.72, 0);
    for (let i = 0; i < 5; i++) { const a = i * 1.2566, p = P.caixa(cad, 0.035, 0.03, 0.3, ferro, Math.sin(a) * 0.14, 0.05, Math.cos(a) * 0.14); p.rotation.y = a; P.esfera(cad, 0.022, M.preto, Math.sin(a) * 0.28, 0.022, Math.cos(a) * 0.28); }
    P.cil(cad, 0.025, 0.03, 0.38, ferro, 0, 0.25, 0, 10); P.cil(cad, 0.09, 0.09, 0.03, ferro, 0, 0.44, 0, 14);
    const assento = P.caixa(cad, 0.46, 0.05, 0.43, M.madeira, 0, 0.48, 0.02); assento.scale.set(1, 1, 1);
    const encG = new THREE.CylinderGeometry(0.3, 0.3, 0.09, 20, 1, true, Math.PI - 1.0, 2.0);
    const enc = new THREE.Mesh(encG, P.mat(0x8a5e38, { roughness: 0.5, side: THREE.DoubleSide, map: M.madeira.map })); enc.position.set(0, 0.86, 0.12); cad.add(enc);
    [-0.6, -0.3, 0, 0.3, 0.6].forEach(a => P.cil(cad, 0.009, 0.009, 0.34, M.madeira, Math.sin(a) * 0.28, 0.66, 0.12 - Math.cos(a) * 0.28, 6));
    [-1, 1].forEach(s => { P.caixa(cad, 0.05, 0.03, 0.32, M.madeira, s * 0.25, 0.7, -0.01); P.cil(cad, 0.01, 0.01, 0.2, M.madeira, s * 0.25, 0.6, 0.1, 6); });
    P.fundirGrupo(cad); Mv.cadeiraPC = cad; cad.userData.dinamico = true;

    // ---------- arquivo de aco (verde-oliva, gavetas com puxador e etiqueta) e lampiao em cima ----------
    const arq = grupo(2.62, Y2, -2.62, -Math.PI / 2);
    const aco = mc('acoArq', () => P.matTex(P.texMetalPintado('#5f6a58', 'arquivo'), 0xffffff, { roughness: 0.42, metalness: 0.55 }));
    P.caixa(arq, 0.5, 0.88, 0.55, aco, 0, 0.44, 0);
    for (let i = 0; i < 3; i++) { const y = 0.16 + i * 0.28; P.caixa(arq, 0.46, 0.25, 0.018, aco, 0, y, 0.282); P.caixa(arq, 0.14, 0.022, 0.03, M.inox, 0, y + 0.05, 0.3); P.caixa(arq, 0.09, 0.045, 0.006, M.inox, 0, y - 0.04, 0.293); P.caixa(arq, 0.075, 0.032, 0.003, M.papel, 0, y - 0.04, 0.297); }
    col(2.3, Y2, -2.93, 2.93, Y2 + 0.9, -2.3);
    P.fundirGrupo(arq);
    P.mundo.reg('arquivo', arq, () => 'Arquivo de aço', () => { P.audio.tocar('gaveta', { pos: P.V3(2.6, Y2 + 0.6, -2.6), vol: 0.8 }); if (P.historia && P.historia.aoArquivo) P.historia.aoArquivo(); else P.ui.documento('pasta_arquivo'); });
    const lamp = vai('lampiao', grupo(2.6, Y2 + 0.88, -2.66, 0.4));
    P.cil(lamp, 0.07, 0.075, 0.07, mc('lampiao', () => P.mat(0x7a1a14, { roughness: 0.4, metalness: 0.5 })), 0, 0.035, 0, 16);
    P.cil(lamp, 0.045, 0.045, 0.13, mc('vidroLamp', () => new THREE.MeshStandardMaterial({ color: 0xe8e4d4, roughness: 0.1, transparent: true, opacity: 0.45 })), 0, 0.135, 0, 16).userData.fundirVidro = true;
    [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2; P.cil(lamp, 0.004, 0.004, 0.15, M.inox, Math.cos(a) * 0.05, 0.135, Math.sin(a) * 0.05, 4); });
    P.cil(lamp, 0.05, 0.065, 0.04, mc('lampiao', () => null), 0, 0.22, 0, 16); P.cil(lamp, 0.003, 0.003, 0.08, M.inox, 0, 0.27, 0, 4);
    const alcaL = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.003, 4, 16, Math.PI), M.inox); alcaL.position.y = 0.25; lamp.add(alcaL);
    // ---------- armario baixo branco (com a caixa escondida) e mantimentos em cima ----------
    const arm = grupo(-1.0, Y2, -2.66);
    P.caixa(arm, 1.2, 0.84, 0.5, M.brancoPint, 0, 0.44, 0); P.caixa(arm, 1.14, 0.8, 0.44, P.mat(0x2a1e14, { side: THREE.BackSide }), 0, 0.44, 0.02);
    P.caixa(arm, 1.26, 0.035, 0.54, tampo, 0, 0.8775, 0.01); P.caixa(arm, 1.2, 0.06, 0.48, M.madeiraEsc, 0, 0.03, 0.02);
    P.caixa(arm, 1.1, 0.02, 0.44, M.madeiraEsc, 0, 0.44, 0.02);
    const pastas = []; for (let i = 0; i < 6; i++) pastas.push(P.caixa(arm, 0.06, 0.3, 0.3, P.mat([0x2a4a6a, 0x6a2a2a, 0x3a5a3a][i % 3], { roughness: 0.7 }), -0.4 + i * 0.08, 0.62, 0.02));
    const caixaFitas = grupo(0.25, 0.06, 0.02, 0.1, arm);
    P.caixa(caixaFitas, 0.38, 0.2, 0.28, P.mat(0x8a6a44, { roughness: 0.95 }), 0, 0.1, 0);
    P.caixa(caixaFitas, 0.39, 0.03, 0.29, P.mat(0x7a5a36), 0, 0.215, 0);
    const etq = P.placaTexto(0.14, 0.05, 128, (g, w, h) => { g.fillStyle = '#f0e8c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 20px monospace'; g.fillText('M.T.', 34, 31); });
    etq.position.set(0, 0.12, 0.142); caixaFitas.add(etq);
    caixaFitas.visible = false; Mv.caixaFitas = caixaFitas;
    const tabSolta = P.caixa(arm, 1.1, 0.02, 0.44, M.madeiraEsc, 0, 0.07, 0.02); Mv.tabuaSolta = tabSolta;
    const armPortas = [-1, 1].map(s => { const piv = grupo(s * 0.6, 0, 0.25, 0, arm); piv.userData.dinamico = true;
      P.caixa(piv, 0.59, 0.76, 0.028, M.brancoPint, -s * 0.295, 0.44, 0.014);
      caixasJuntas(piv, [[0.59, 0.06, 0.012, -s * 0.295, 0.79, 0.032], [0.59, 0.06, 0.012, -s * 0.295, 0.09, 0.032], [0.06, 0.64, 0.012, -s * 0.03, 0.44, 0.032], [0.06, 0.64, 0.012, -s * 0.56, 0.44, 0.032]], M.brancoPint);
      P.esfera(piv, 0.016, latao, -s * 0.53, 0.56, 0.05); return piv; });
    let armAberto = false;
    Mv.armario = { get aberto() { return armAberto; }, abrir(v) { armAberto = v; } };
    col(-1.6, Y2, -2.93, -0.4, Y2 + 0.9, -2.38);
    P.fundirGrupo(arm, [tabSolta, caixaFitas]);
    P.mundo.reg('armario', arm, () => armAberto ? (P.historia && P.historia.dicaArmario ? P.historia.dicaArmario() : 'Fechar o armário') : 'Abrir o armário', () => {
      if (armAberto && P.historia && P.historia.aoArmarioAberto && P.historia.aoArmarioAberto()) return;
      armAberto = !armAberto; P.audio.tocar(armAberto ? 'armario_abre' : 'armario_fecha', { pos: P.V3(-1, Y2 + 0.5, -2.5), vol: 0.7 }) || P.audio.tocar('gaveta', { pos: P.V3(-1, Y2 + 0.5, -2.5), vol: 0.6 });
      if (armAberto && P.historia && P.historia.aoArmario) P.historia.aoArmario();
    });
    Mv.animArmario = dt => armPortas.forEach((p, i) => { const alvo = armAberto ? (i ? 1.8 : -1.8) : 0; p.rotation.y += (alvo - p.rotation.y) * Math.min(1, dt * 6); });
    P.mundo.reg('caixa_fitas', caixaFitas, () => caixaFitas.visible ? 'Pegar a caixa' : null, () => { if (P.historia && P.historia.aoCaixaFitas) P.historia.aoCaixaFitas(); });
    // latas e potes em cima do armario
    const latas = [['feijao', '#7a2a20', '#d8b048', 'FEIJÃO', 'cozido'], ['pessego', '#d88a2a', '#5a2a18', 'PÊSSEGO', 'em calda'], ['sopa', '#e8e2d0', '#a02020', 'SOPA', 'de legumes'], ['cafe', '#2a3a5a', '#c8a050', 'CAFÉ', 'torrado e moído']];
    [[-1.5, -2.74, 0.05, 0.12, 0], [-1.41, -2.76, 0.05, 0.12, 0], [-1.45, -2.66, 0.05, 0.12, 2], [-1.32, -2.7, 0.05, 0.12, 1], [-1.2, -2.74, 0.065, 0.16, 3], [-0.62, -2.72, 0.05, 0.12, 2]].forEach(([x, z, r, h, k]) => { const L = latas[k], m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18, 1, true), rotulo(L[0], L[1], L[2], L[3], L[4])); m.position.set(x, Y2 + 0.895 + h / 2, z); m.rotation.y = Math.random() * 6; m.castShadow = true; raiz.add(m); P.cil(raiz, r, r, 0.004, M.inox, x, Y2 + 0.895 + h, z, 18); });
    const pote = P.cil(raiz, 0.055, 0.055, 0.15, mc('pote', () => new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.1, transparent: true, opacity: 0.55 })), -0.85, Y2 + 0.97, -2.72, 16); pote.userData.fundirVidro = true;
    P.cil(raiz, 0.058, 0.058, 0.03, latao, -0.85, Y2 + 1.06, -2.72, 16);
    // ---------- estante baixa com ficharios, caixa de primeiros socorros e livros ----------
    const es = grupo(-2.75, Y2, 1.0, Math.PI / 2);
    P.caixa(es, 2.0, 0.025, 0.32, tampo, 0, 0.87, 0); P.caixa(es, 2.0, 0.025, 0.3, M.madeira, 0, 0.45, 0); P.caixa(es, 2.0, 0.05, 0.3, M.madeiraEsc, 0, 0.025, 0);
    [-0.99, 0, 0.99].forEach(x => P.caixa(es, 0.025, 0.86, 0.32, M.madeira, x, 0.43, 0)); P.caixa(es, 2.0, 0.86, 0.012, M.madeira, 0, 0.43, -0.155);
    const fich = []; for (let i = 0; i < 18; i++) fich.push([0.065, 0.3, 0.26, -0.92 + i * 0.07 + (i > 8 ? 0.12 : 0), 0.62, 0.01]);
    caixasJuntas(es, fich.filter((_, i) => i % 3 === 0), P.mat(0x2a3a6a, { roughness: 0.6 })); caixasJuntas(es, fich.filter((_, i) => i % 3 === 1), P.mat(0x1a1a1a, { roughness: 0.6 })); caixasJuntas(es, fich.filter((_, i) => i % 3 === 2), P.mat(0x7a2a2a, { roughness: 0.6 }));
    const livros = []; for (let i = 0; i < 14; i++) { const hh = 0.2 + Math.random() * 0.1; livros.push([0.04 + Math.random() * 0.02, hh, 0.2, -0.9 + i * 0.065, 0.05 + hh / 2, 0.02]); }
    caixasJuntas(es, livros.filter((_, i) => i % 2), P.mat(0x5a4a2a, { roughness: 0.7 })); caixasJuntas(es, livros.filter((_, i) => !(i % 2)), P.mat(0x3a4a3a, { roughness: 0.7 }));
    P.caixa(es, 0.3, 0.3, 0.26, P.mat(0xe8e0c8), 0.6, 0.18, 0);
    const ps = grupo(-0.55, 0.885, 0, 0.1, es); P.caixa(ps, 0.3, 0.16, 0.12, P.mat(0xe8e4dc, { roughness: 0.4 }), 0, 0.08, 0); P.caixa(ps, 0.03, 0.09, 0.005, P.mat(0xc01818), 0, 0.08, 0.062); P.caixa(ps, 0.09, 0.03, 0.005, P.mat(0xc01818), 0, 0.08, 0.062);
    caixasJuntas(es, [[0.24, 0.035, 0.17, 0.3, 0.9, 0], [0.22, 0.03, 0.16, 0.31, 0.93, 0, 0.2], [0.2, 0.04, 0.15, 0.29, 0.965, 0, -0.1]], P.mat(0x6a3a2a, { roughness: 0.7 }));
    col(-2.93, Y2, 0.0, -2.57, Y2 + 0.9, 2.0);
    P.fundirGrupo(es);
    P.mundo.reg('fichario', es, () => 'Fichários', () => P.ui.documento('fichario'));
    // ---------- fogao a lenha de ferro no canto sudoeste, com chamine atravessando o telhado ----------
    const fg = grupo(-2.2, Y2, 2.42, Math.PI);
    P.bloco(raiz, -2.62, Y2 + 0.01, 1.98, -1.75, Y2 + 0.022, 2.9, mc('chapaChao', () => P.mat(0x8a8a84, { roughness: 0.4, metalness: 0.75 })), 1);
    P.caixa(fg, 0.44, 0.36, 0.5, ferro, 0, 0.34, 0); P.caixa(fg, 0.48, 0.03, 0.54, ferro, 0, 0.535, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(fg, 0.04, 0.16, 0.04, ferro, a * 0.19, 0.08, b * 0.22));
    P.caixa(fg, 0.26, 0.2, 0.02, ferro, -0.02, 0.34, 0.255); P.caixa(fg, 0.12, 0.07, 0.006, mc('vidroFogao', () => P.mat(0x1a0d06, { roughness: 0.1, emissive: new THREE.Color(0x3a1206), emissiveIntensity: 0.4 })), -0.02, 0.36, 0.266);
    P.caixa(fg, 0.07, 0.018, 0.03, M.inox, 0.13, 0.36, 0.275); P.cil(fg, 0.03, 0.03, 0.02, ferro, 0.0, 0.21, 0.26, 12, Math.PI / 2);
    const chal = grupo(0.1, 0.55, 0.1, 0.6, fg); P.cil(chal, 0.09, 0.1, 0.12, mc('chaleira', () => P.mat(0x24452f, { roughness: 0.25, metalness: 0.15 })), 0, 0.06, 0, 18); P.esfera(chal, 0.09, mc('chaleira', () => null), 0, 0.12, 0, 1, 0.5, 1); const bico = P.cil(chal, 0.012, 0.02, 0.1, mc('chaleira', () => null), 0.1, 0.1, 0, 8, 0, -0.9); bico.castShadow = false;
    const xc = -2.2, zc = 2.6, topoCh = TETO + 1.15;
    P.cil(raiz, 0.065, 0.065, topoCh - (Y2 + 0.55), ferro, xc, (Y2 + 0.55 + topoCh) / 2, zc, 14);
    P.cil(raiz, 0.075, 0.075, 0.05, ferro, xc, Y2 + 0.75, zc, 14); P.cil(raiz, 0.12, 0.12, 0.012, ferro, xc, TETO + 0.1, zc, 16);
    const chapeu = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 14), ferro); chapeu.position.set(xc, topoCh + 0.12, zc); chapeu.castShadow = true; raiz.add(chapeu);
    [0, 1, 2].forEach(i => { const a = i * 2.09; P.cil(raiz, 0.005, 0.005, 0.1, ferro, xc + Math.cos(a) * 0.07, topoCh + 0.04, zc + Math.sin(a) * 0.07, 4); });
    col(-2.48, Y2, 2.13, -1.92, Y2 + 0.62, 2.93);
    P.fundirGrupo(fg);
    P.mundo.reg('fogao_lenha', fg, () => 'Fogão a lenha', () => P.ui.pensar('Um fogãozinho a lenha. Está frio há dias. A lenha fica lá embaixo, no galpão.'));
    // ---------- calendario, mapa do setor, relogio (em cima da porta), quadros e escala de risco de incendio ----------
    const cal = P.placaTexto(0.34, 0.48, 256, (g, w, h) => {
      g.fillStyle = '#f4efe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a4a2a'; g.fillRect(0, 0, w, 150);
      g.fillStyle = '#e8e0c0'; g.font = 'bold 22px Georgia'; g.textAlign = 'center'; g.fillText('Companhia Florestal Norwood', w / 2, 34);
      g.fillStyle = '#5a7a4a'; g.beginPath(); g.moveTo(20, 140); g.lineTo(70, 60); g.lineTo(110, 120); g.lineTo(150, 50); g.lineTo(236, 140); g.fill();
      g.fillStyle = '#222'; g.font = 'bold 24px Georgia'; g.fillText('OUTUBRO 2009', w / 2, 180);
      g.font = '15px monospace'; g.textAlign = 'left';
      for (let d = 1; d <= 31; d++) { const c = (d + 3) % 7, r = Math.floor((d + 3) / 7); g.fillStyle = '#333'; g.fillText(String(d).padStart(2, ' '), 14 + c * 33, 212 + r * 28); if (d >= 12 && d <= 16) { g.strokeStyle = '#b02020'; g.lineWidth = 2; g.beginPath(); g.moveTo(10 + c * 33, 200 + r * 28); g.lineTo(38 + c * 33, 216 + r * 28); g.stroke(); } }
      P.grao(g, w, h, 10);
    });
    cal.position.set(2.912, Y2 + 0.5, -1.65); cal.rotation.y = -Math.PI / 2; raiz.add(cal);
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
    mapa.position.set(-2.912, Y2 + 0.48, -0.8); mapa.rotation.y = Math.PI / 2; raiz.add(mapa);
    P.mundo.reg('mapa', mapa, () => 'Mapa do setor', () => P.ui.pensar('Três alfinetes vermelhos no mapa, longe de qualquer trilha. Não têm legenda.'));
    const rel = grupo(-2.89, Y2 + 2.24, -2.0, Math.PI / 2); rel.userData.dinamico = true;
    const face = P.placaTexto(0.2, 0.2, 256, (g, w, h) => { g.fillStyle = '#f4f0e4'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill(); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 26px Georgia'; for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(i, w / 2 + Math.cos(a) * 94, h / 2 + Math.sin(a) * 94 + 9); } g.lineWidth = 2; for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = i % 5 ? 6 : 12; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 124, h / 2 + Math.sin(a) * 124); g.lineTo(w / 2 + Math.cos(a) * (124 - l), h / 2 + Math.sin(a) * (124 - l)); g.stroke(); } }, { transparent: true });
    rel.add(face); face.position.z = 0.014;
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 8, 32), M.madeiraEsc); rel.add(aro); aro.position.z = 0.012;
    P.cil(rel, 0.104, 0.104, 0.012, M.madeira, 0, 0, 0.006, 28, Math.PI / 2);
    const ph = new THREE.Group(), pm = new THREE.Group(); ph.position.z = pm.position.z = 0.02; rel.add(ph, pm);
    P.caixa(ph, 0.01, 0.055, 0.003, M.preto, 0, 0.024, 0); P.caixa(pm, 0.007, 0.08, 0.003, M.preto, 0, 0.036, 0);
    Mv.relogio = { ph, pm };
    const quadro = (x, z, ry, w, h, desenhar) => { const q = grupo(x, Y2 + 0.52, z, ry); P.caixa(q, w + 0.05, h + 0.05, 0.02, M.madeiraEsc, 0, 0, 0); const p = P.placaTexto(w, h, 384, desenhar); p.position.z = 0.0105; q.add(p); return q; };
    quadro(0.35, -2.908, 0, 0.3, 0.22, (g, w, h) => {
      g.fillStyle = '#f2ead2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6a5a2a'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 1.5; g.strokeRect(18, 18, w - 36, h - 36);
      g.fillStyle = '#2a2a1a'; g.textAlign = 'center'; g.font = 'bold 26px Georgia'; g.fillText('CERTIFICADO', w / 2, 62); g.font = 'italic 15px Georgia'; g.fillText('Curso de Observação e Detecção de Incêndios', w / 2, 98);
      g.font = '14px Georgia'; g.fillText('Companhia Florestal Norwood · 2006', w / 2, 128); g.strokeStyle = '#333'; g.beginPath(); g.moveTo(w * 0.6, 220); g.lineTo(w * 0.88, 220); g.stroke();
      g.fillStyle = '#a02020'; g.beginPath(); g.arc(70, 210, 22, 0, 7); g.fill(); P.grao(g, w, h, 10);
    });
    quadro(1.15, -2.908, 0, 0.32, 0.24, (g, w, h) => {
      g.fillStyle = '#f0ece0'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = 'bold 22px sans-serif'; g.fillText('RISCO DE INCÊNDIO HOJE', w / 2, 34);
      const faixas = [['BAIXO', '#2a8a3a'], ['MODERADO', '#2a5aa8'], ['ALTO', '#e0c020'], ['MUITO ALTO', '#e07a1a'], ['EXTREMO', '#c01a1a']], fw = (w - 40) / 5;
      faixas.forEach(([t, c], i) => { g.fillStyle = c; g.fillRect(20 + i * fw, 60, fw - 4, 120); g.save(); g.translate(20 + i * fw + fw / 2, 120); g.rotate(-Math.PI / 2); g.fillStyle = i === 2 ? '#222' : '#fff'; g.font = 'bold 15px sans-serif'; g.fillText(t, 0, 5); g.restore(); });
      g.fillStyle = '#111'; g.beginPath(); g.moveTo(20 + 2.5 * fw, 196); g.lineTo(20 + 2.5 * fw - 14, 220); g.lineTo(20 + 2.5 * fw + 14, 220); g.fill(); P.grao(g, w, h, 10);
    });
    // extintor na parede perto da porta (suporte, valvula, alca e mangueira)
    const ex = vai('extintor2', grupo(-2.78, Y2 + 0.06, -2.76));
    const vermelho = mc('extintor', () => P.mat(0xb01818, { roughness: 0.28, metalness: 0.2 }));
    P.cil(ex, 0.075, 0.075, 0.42, vermelho, 0, 0.21, 0, 18); P.esfera(ex, 0.075, vermelho, 0, 0.42, 0, 1, 0.5, 1);
    P.cil(ex, 0.022, 0.022, 0.05, M.inox, 0, 0.47, 0, 10); P.caixa(ex, 0.12, 0.012, 0.025, M.preto, 0.03, 0.51, 0); P.caixa(ex, 0.1, 0.01, 0.022, M.preto, 0.02, 0.49, 0).rotation.z = -0.25;
    tubo(ex, [[0.01, 0.48, 0.02], [0.06, 0.45, 0.07], [0.08, 0.3, 0.08], [0.07, 0.15, 0.07]], 0.008, M.preto, 12);
    const rotEx = P.placaTexto(0.08, 0.12, 64, (g, w, h) => { g.fillStyle = '#f0f0e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b01818'; g.fillRect(0, 0, w, 18); g.fillStyle = '#222'; g.font = 'bold 9px sans-serif'; g.fillText('PQS', 20, 50); g.fillText('ABC', 20, 66); }); rotEx.position.set(0.0546, 0.22, 0.0546); rotEx.rotation.y = Math.PI / 4; ex.add(rotEx);
  }

  // ======================= varanda e caixa do sistema antigo =======================
  function varanda() {
    // duas cadeiras de varanda na frente (sul)
    const cadV = (x, z, ry) => { const c = vai('cadVaranda', grupo(x, Y1, z, ry)); P.caixa(c, 0.55, 0.05, 0.5, M.madeira, 0, 0.42, 0); P.caixa(c, 0.55, 0.6, 0.05, M.madeira, 0, 0.75, -0.25).rotation.x = -0.2; [[-0.24, -0.2], [0.24, -0.2], [-0.24, 0.2], [0.24, 0.2]].forEach(([a, b]) => P.caixa(c, 0.05, 0.42, 0.05, M.madeiraEsc, a, 0.21, b)); col(x - 0.3, Y1, z - 0.3, x + 0.3, Y1 + 0.8, z + 0.3); };
    cadV(-1.6, 4.9, Math.PI + 0.3); cadV(-0.6, 5.0, Math.PI - 0.2);
    // barril de agua de chuva e vassoura
    vai('barril', P.cil(raiz, 0.3, 0.3, 0.85, P.mat(0x2a4a6a, { roughness: 0.5 }), -3.6, Y1 + 0.43, 5.2, 16));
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
    const cx = grupo(15.7, 0, 13.4, -0.95, raiz.parent); // na beira do cascalho (antes ficava dentro da estrada: os carros passavam raspando)
    P.cil(cx, 0.04, 0.04, 1.1, P.mat(0x5a4a3a), 0, 0.55, 0, 8);
    P.caixa(cx, 0.22, 0.2, 0.45, P.mat(0x2a3a5a, { metalness: 0.5, roughness: 0.5 }), 0, 1.2, 0);
    P.mundo.reg('correio', cx, () => 'Caixa de correio', () => P.ui.pensar(P.historia && P.historia.frasesCorreio ? P.historia.frasesCorreio() : 'Vazia. Ninguém manda carta para cá.'));
    P.fis.parede(15.5, 0, 13.1, 15.9, 1.3, 13.7);
  }

  // anima o que mexe (portas de armario, tv, relogio, carretel)
  let tTV = 0, acumTV = 0;
  Mv.atualizar = function (dt, t) {
    if (P.m3) P.m3.atualizar(); Mv.animGeladeira(dt); Mv.animGuardaRoupa(dt); Mv.animGaveta(dt); Mv.animArmario(dt); Mv.animJuncao(dt);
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
