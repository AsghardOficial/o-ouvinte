// Temporada 2 — cenas de cinema do Capitulo 1
// abertura: os dois irmaos fugindo pela estrada escura, a criatura atras, e o shopping acorrentado
// final: a grade desce, a criatura bate nela, fica de pe... e vira o Davi do outro lado ("me deixa entrar")
window.J = window.J || {};
J.T2 = J.T2 || {};
J.T2.cenas = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const suave = k => k * k * (3 - 2 * k);
  // ator: um boneco que corre por uma linha de pontos em um intervalo de tempo da cena
  function ator(cena, b, esc, livre) { // livre: sem lanterna, com os dois bracos soltos
    const bn = J.criarBoneco(b || {}, livre ? { relaxado: true } : undefined); if (livre && bn.semLanterna) bn.semLanterna(true); if (bn.comRosto) bn.comRosto(); bn.grupo.scale.setScalar(esc || 1); cena.add(bn.grupo); if (J.corrigirCores) J.corrigirCores(bn.grupo);
    const A = { bn, fase: 0, ultimo: null, visivel: false };
    A.em = (p, ry, dt, mov, corrida, t) => {
      const g = bn.grupo; if (A.ultimo) A.fase += Math.hypot(p.x - A.ultimo.x, p.z - A.ultimo.z) * 4.5 / (esc || 1); A.ultimo = p.clone();
      g.position.copy(p); g.rotation.y = ry + Math.PI; bn.animar(A.fase, mov, false, { t, corrida: corrida || 0 }); g.visible = true; if (g.updateMatrixWorld) g.updateMatrixWorld(true);
    };
    A.sumir = () => { bn.grupo.visible = false; };
    A.tirar = () => { cena.remove(bn.grupo); };
    return A;
  }
  // posicao numa polilinha pelo progresso 0..1 (e para onde esta virado)
  function naLinha(pts, k) {
    let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); seg.push(d); tot += d; }
    let alvo = Math.max(0, Math.min(1, k)) * tot;
    for (let i = 0; i < seg.length; i++) { if (alvo <= seg[i] || i === seg.length - 1) { const u = seg[i] ? Math.min(1, alvo / seg[i]) : 0, a = pts[i], b = pts[i + 1]; return { p: a.clone().lerp(b, u), ry: Math.atan2(-(b.x - a.x), -(b.z - a.z)) }; } alvo -= seg[i]; }
    return { p: pts[pts.length - 1].clone(), ry: 0 };
  }

  // ---------- ABERTURA ----------
  // c: { cena, monstro, bProt, bDavi, escDavi, porta (Vector3 da porta), aoAcabar }
  function abertura(c) {
    // o filme novo (39_abertura.js); o de baixo fica de reserva
    if (J.T2.abertura && c.casa && c.casa.fora && c.casa.extras && c.casa.extras.portaFrente) { const n = J.T2.abertura.criar(c); if (n) return { tomadas: n.tomadas, op: n.op, ativoAntes: c.monstro.ativo, nova: n }; }
    const prot = ator(c.cena, c.bProt, 1), davi = ator(c.cena, c.bDavi, c.escDavi || 0.78, true), M = c.monstro;
    // os irmaos: vem do oeste pela estrada, viram no estacionamento e chegam na porta
    const rotaIrmaos = [V(-62, 0, 56.2), V(-34, 0, 56.0), V(-18, 0, 54.4), V(-9, 0, 47), V(-2.5, 0, 38), V(-0.4, 0, 33.6)];
    const rotaMonstro = [V(-95, 0, 56.5), V(-60, 0, 56.0), V(-40, 0, 55.6)];
    let ativoAntes = M.ativo;
    // tempo da cena (s): onde cada um esta
    const TI = [2.0, 17.5]; // os irmaos correm do segundo 2 ao 17,5
    const posIrmaos = (t, lado) => { const k = (t - TI[0]) / (TI[1] - TI[0]), r = naLinha(rotaIrmaos, suave(Math.max(0, Math.min(1, k))) * 0.15 + Math.max(0, Math.min(1, k)) * 0.85); const lx = Math.cos(r.ry), lz = -Math.sin(r.ry); r.p.x += lx * lado * 0.45; r.p.z += lz * lado * 0.45; return r; };
    const tomadas = [
      { // 1: a estrada vazia, a placa do shopping la longe, o poste piscando
        de: [-30, 7.5, 64], para: [-24, 6.2, 62.5], olhar: [-4, 4, 30], olharPara: [-2, 3.2, 31], dur: 4.2, titulo: 'TEMPORADA 2', texto: 'Capítulo 1 — Solar das Acácias',
        acao: () => { if (J.audio.climaJogo) J.audio.climaJogo(true); }
      },
      { // 2: os dois correndo na direcao da camera
        de: [-30, 1.25, 57.2], para: [-23, 1.35, 57.0], olhar: [-44, 1.1, 56.0], olharPara: [-36, 1.1, 55.8], dur: 5.0, mao: 0.05,
        texto: 'Vocês saíram da casa dos Moura correndo. O Davi não soltava a sua mão.'
      },
      { // 3: a criatura saindo da neblina, atras deles
        de: [-46, 0.55, 58.6], para: [-43, 0.6, 58.2], olhar: [-70, 1.6, 56], olharPara: [-52, 1.5, 56], dur: 4.2, tremor: 0.015,
        texto: 'Atrás de vocês, os passos pesados não paravam.',
        eventos: [[0.4, () => { if (M.emissor) M.emissor.urro(); }]]
      },
      { // 4: da porta do shopping, vendo os dois chegarem pelo estacionamento
        de: [3.2, 2.1, 33.6], para: [2.4, 1.8, 33.9], olhar: [-8, 1.2, 48], olharPara: [-2, 1.1, 37], dur: 4.6,
        texto: 'O único lugar com paredes por perto era o shopping abandonado.'
      },
      { // 5: a corrente e o cadeado
        de: [1.3, 1.55, 33.0], para: [0.7, 1.35, 32.3], olhar: [0, 1.15, 31.05], olharPara: [0, 1.1, 31.05], dur: 3.6,
        texto: 'A porta estava acorrentada. Vocês teriam que arrombar.'
      }
    ];
    // o roteiro da cena: a cada quadro coloca os irmaos e a criatura
    const ini = tomadas.slice(0, 1).reduce((a, s) => a + s.dur, 0); // a corrida comeca depois da primeira tomada
    const op = {
      fadeIni: 1.2,
      cada(t, dt) {
        const tt = t - ini + TI[0];
        if (tt < TI[0] - 0.01) { prot.sumir(); davi.sumir(); }
        else {
          const a = posIrmaos(tt, -1), b = posIrmaos(tt, 1), corre = tt < TI[1] ? 1 : 0;
          prot.em(a.p, a.ry, dt, corre, corre, t); davi.em(b.p, b.ry, dt, corre, corre * 0.8, t);
          if (J.pessoa && J.pessoa.maosDadas && davi.bn.alcancar) { const m = tt < TI[1] ? 1 : Math.max(0, 1 - (tt - TI[1]) * 1.5); if (m > 0) J.pessoa.maosDadas(prot.bn, 1, davi.bn, 0, m); if (davi.bn.medo) { davi.bn.medo(0.9); davi.bn.choro(0.35); davi.bn.rosto(0.85, 0.8, 0.7); prot.bn.medo(0.6); prot.bn.esforco(0.35); if (prot.bn.boca) { prot.bn.boca(0.10 + 0.08 * Math.sin(t * 6)); davi.bn.boca(0.14 + 0.10 * Math.sin(t * 7 + 1)); } } }
        }
        // criatura: corre pela estrada um pouco atras (some de novo antes da porta)
        const tm = tt - 5.5;
        if (!c.ehHost) return; // (no amigo online a criatura vem pela rede)
        if (tm > 0 && tm < 11) { M.ativo = true; const r = naLinha(rotaMonstro, tm / 11); M.pos.copy(r.p); M.ry = r.ry + Math.PI; M.vel = 3.6; }
        else if (tm >= 11) { M.ativo = true; M.pos.set(-40, 0, 55.6); M.vel = 0; }
      },
      limpar() { prot.tirar(); davi.tirar(); if (c.aoAcabar) c.aoAcabar(); }
    };
    return { tomadas, op, ativoAntes };
  }

  // ---------- FINAL ----------
  // c: { cena, monstro, bProt, bDavi, escDavi, zg (grade), AND, aoAcabar, criarFalso }
  function final(c) {
    const M = c.monstro, AND = c.AND, zg = c.zg;
    const prot = ator(c.cena, c.bProt, 1), davi = ator(c.cena, c.bDavi, c.escDavi || 0.78, true);
    let falso = null, tm = 0;
    const atras = V(0.2, AND, zg + 0.75); // a criatura colada na grade, do lado da escada
    const tomadas = [
      { // 1: a criatura bate na grade (a grade inteira treme)
        de: [-1.2, AND + 1.5, zg - 3.4], para: [-1.0, AND + 1.45, zg - 3.0], olhar: [0.1, AND + 1.5, zg + 1.5], dur: 2.8, tremor: 0.03,
        texto: 'A grade desceu no último segundo.',
        acao: () => { if (c.ehHost) { M.ativo = true; M.pos.copy(atras); M.ry = Math.PI; } if (J.T2.som) J.T2.som.grita(V(0, AND + 1.2, zg)); }
      },
      { // 2: ela fica de pe... e muda
        de: [0.9, AND + 1.25, zg - 1.8], para: [0.5, AND + 1.2, zg - 1.4], olhar: [0.2, AND + 1.5, zg + 0.7], dur: 4.2,
        texto: 'Do outro lado, ele ficou de pé. E mudou.',
        acao: () => {
          tm = 0;
          if (c.criarFalso && !falso) { falso = c.criarFalso(); if (falso) { if (falso.bn.semLanterna) falso.bn.semLanterna(true); falso.colocar(atras.clone(), 0); falso.morph(1); falso.grupo.visible = false; } }
          if (J.T2.som) J.T2.som.morph(V(0, AND + 1.4, zg + 0.7));
        }
      },
      { // 3: o "Davi" com as maos na grade
        de: [0.25, AND + 1.15, zg - 1.05], para: [0.25, AND + 1.12, zg - 0.95], olhar: [0.2, AND + 1.2, zg + 0.8], dur: 4.0,
        texto: '"Me deixa entrar... sou eu... o Davi..."',
        acao: () => { if (J.audio.som) J.audio.som('sussurro', V(0.2, AND + 1.3, zg + 0.6), 1); }
      },
      { // 4: o Davi de verdade, do seu lado, segurando a sua mao
        de: [1.9, AND + 1.35, zg - 3.2], para: [1.7, AND + 1.3, zg - 3.0], olhar: [0.3, AND + 1.0, zg - 2.4], dur: 3.8,
        texto: 'Mas o Davi estava do seu lado. Segurando a sua mão.'
      },
      { // 5: os dois de costas, a grade, e aquilo parado do outro lado
        de: [0.4, AND + 1.7, zg - 6.2], para: [0.4, AND + 1.9, zg - 7.4], olhar: [0.2, AND + 1.2, zg], dur: 4.4, fadeFim: true,
        texto: 'Ele aprendeu a ser vocês. E ainda está aqui dentro.'
      }
    ];
    const op = {
      fadeIni: 0.3,
      cada(t, dt) {
        // os irmaos parados lado a lado, um pouco antes da grade, virados para ela
        const pa = V(-0.55, AND, zg - 2.5), pd = V(0.25, AND, zg - 2.45);
        prot.em(pa, Math.PI, dt, 0, 0, t); davi.em(pd, Math.PI + 0.15, dt, 0, 0, t);
        if (J.pessoa && J.pessoa.maosDadas && davi.bn.alcancar) { J.pessoa.maosDadas(prot.bn, 1, davi.bn, 0, 1); davi.bn.medo(1); davi.bn.choro(0.4); davi.bn.rosto(0.85, 0.85, 0.8); davi.bn.boca(0.12); prot.bn.medo(0.9); }
        // a criatura: de 2,8 s a 5 s vira o Davi (o monstro some e o falso aparece fazendo o morph ao contrario)
        if (t > 2.8 && falso) {
          tm += dt; const k = Math.max(0, 1 - (tm - 0.9) / 1.6);
          if (tm > 0.9) { if (c.ehHost) M.ativo = false; M.grupo.visible = false; falso.grupo.visible = true; falso.morph(k); falso.animar(dt, t, null, false); if (falso.bn.alcancar) { // as duas maos na grade, a cabeca meio de lado, quase sorrindo
            const gp = falso.grupo; gp.updateMatrixWorld(true); const cima = V(0, 1, 0.18), pal = V(0, 0, -1), w = Math.min(1, Math.max(0, tm - 1.6) / 1.2); for (let i = 0; i < 2; i++) falso.bn.alcancar(i, V(atras.x + (i ? -0.17 : 0.17), AND + 1.02, zg + 0.10), w, cima, pal, 0.62); if (k < 0.05) { falso.bn.cab.rotation.set(0.12, 0, 0.30 * w); falso.bn.medo(0.4); falso.bn.boca(0.16 + 0.10 * Math.max(0, Math.sin(t * 7)) * (t % 3 < 2 ? 1 : 0)); } }
          else falso.bn.cab.rotation.x = 0.15; }
        }
      },
      limpar() { prot.tirar(); davi.tirar(); if (falso) falso.destruir(); if (c.aoAcabar) c.aoAcabar(); }
    };
    return { tomadas, op };
  }
  return { abertura, final, ator, naLinha };
})();
