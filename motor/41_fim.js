// fim.js — a tela de fim: a lanterna caida no chao iluminando a criatura, o grafico do que ela ouviu e os numeros da partida
'use strict';
// ---------- a cena 3D da derrota: a camera e a sua lanterna ficam no chao, onde voce foi pego. A criatura continua ali, escutando ----------
J.fimCena = (() => {
  const PI = Math.PI;
  // escolhe de onde olhar: um canto livre perto de onde a pessoa caiu, com espaco para a criatura na frente
  function lugar(casa, p0) {
    let R = null, nota = -99; const livre = (x, z, dx, dz, max) => { let l = max; for (const h of [0.16, 0.8, 1.5, 2.0]) l = Math.min(l, casa.sonda(x, p0.y + h, z, dx, dz, max)); return l; };
    if (!casa.sonda) return { x: p0.x, z: p0.z, a: 0, d: 2.9, L: 4 };
    const C = [[p0.x, p0.z, 0]]; for (const r of [1.1, 2.2, 3.4]) for (let k = 0; k < 8; k++) { const a = k * PI / 4 + r, dx = Math.sin(a), dz = Math.cos(a); if (livre(p0.x, p0.z, dx, dz, r + 0.5) >= r + 0.45) C.push([p0.x + dx * r, p0.z + dz * r, r]); }
    for (const [x, z, r] of C) for (let k = 0; k < 24; k++) {
      const a = k * PI / 12, dx = Math.sin(a), dz = Math.cos(a), L = livre(x, z, dx, dz, 7); if (L < 2.2) continue;
      const d = Math.min(3.05, L - 0.95), cx = x + dx * d, cz = z + dz * d, lado = Math.min(livre(cx, cz, dz, -dx, 1.3), 1.3) + Math.min(livre(cx, cz, -dz, dx, 1.3), 1.3), lamp = livre(x + dx * 0.3, z + dz * 0.3, -dz, dx, 0.7);
      const n = d * 1.6 + Math.min(L, 6) * 0.22 + lado * 0.55 + lamp * 0.9 - r * 0.28; if (n > nota) { nota = n; R = { x, z, a, d, L }; }
    }
    return R || { x: p0.x, z: p0.z, a: 0, d: 2.0, L: 3 };
  }
  // poses da criatura, no espaco dela (x para a direita dela, z para a frente)
  const par = a => [a, { em: [-a.em[0], a.em[1], a.em[2]], d: [-a.d[0], a.d[1], a.d[2]], n: [-a.n[0], a.n[1], a.n[2]], c: [-a.c[0], a.c[1], a.c[2]], f: a.f }];
  function criar(S) {
    const K = J.encena, { V, lim, mix, entre } = K, M = S.monstro, P = S.jog.P, cam = S.camera, casa = S.casa, suave = !!J.cfg.d.sustoSuave, q = lugar(casa, P.pos), fan = M.corpoHD && M.corpoHD.fantasia;
    const palco = new THREE.Group(); palco.name = 'fim'; palco.position.set(q.x, P.pos.y, q.z); palco.rotation.y = q.a; S.cena.add(palco); if (casa.amassar) casa.amassar(q.x + Math.sin(q.a) * 1.35, q.z + Math.cos(q.a) * 1.35, 2.7); // z+ = para onde a camera olha; a direita da tela e x-
    const chao = new THREE.Group(); palco.add(chao); const dist = suave ? Math.min(q.L - 0.95, q.d + 1.4) : q.d; chao.position.set(0, 0, dist); chao.rotation.y = PI + 0.42; palco.updateMatrixWorld(true);
    chao.quaternion.premultiply(palco.quaternion); chao.position.applyMatrix4(palco.matrixWorld); palco.remove(chao); S.cena.add(chao); chao.updateMatrixWorld(true); // (o boneco da criatura usa um palco direto na cena)
    M.emPose = true; M.grupo.visible = true; { const dv = S.roteiro && S.roteiro.davi; if (dv && dv.grupo) dv.grupo.visible = false; } if (M.teleportar) { const a = V(); chao.getWorldPosition(a); M.pos.copy(a); M.ry = chao.rotation.y; }
    const B = K.bicho(M, chao), lamp = J.pessoa.lanterna(J.peca('lanterna', (J.cfg.d.boneco || {}).lanterna), { seg: 40 }), lg = lamp.grupo; palco.add(lg); lg.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; } });
    lg.position.set(-0.26, 0.031, 1.42); const mira = V(0.02, 0.86, dist - 0.35), va = V(), vb = V(), vc = V(), olho = V(), f = V(), ve = V(), bo = V(), b0 = V(); lg.lookAt(palco.localToWorld(va.copy(mira).setY(0.05))); lg.rotateZ(0.7);
    if (J.corrigirCores) J.corrigirCores(lg); const brilho = J.halo ? J.halo(0xffb468, 0.24) : null; if (brilho) { brilho.position.set(-0.20, 0.05, 1.56); brilho.material.depthTest = true; palco.add(brilho); }
    let t = 0, susto = 0, tPisca = 3, apaga = 0, olhando = 0, retr = false, fimSusto = null, atento = 0; const corL = S.jog.corLuz || 0xfff1d6;
    const luzTras = (ponto, foco) => { // contraluz fria atras dela: recorta a silhueta e acende as orelhas por dentro
      void foco; ponto.position.copy(palco.localToWorld(vb.set(-0.62, 1.55, dist + 0.95))); ponto.distance = 4.6; ponto.intensity = suave ? 0.9 : 1.5; ponto.color.setHex(0xa9bcd8);
    };
    let corB = null; const antes = { fov: cam.fov };
    function quadro(dt, tt) {
      t += dt; const w = innerWidth, h = innerHeight, larg = w / h; retr = larg < 1;
      if (casa.atualizar) casa.atualizar(tt, dt, cam); M.animar(dt, tt, false);
      // ---- ela: agachada, uma mao no chao, a outra tateando perto da lanterna; escuta e, de tempos em tempos, vira o rosto para voce
      const ciclo = (t + 3) % 15, alvoO = Math.max(entre(ciclo, 8.2, 9.6) * (1 - entre(ciclo, 12.4, 13.6)), susto > 0 || (atento -= dt) > 0 ? 1 : 0); olhando += (alvoO - olhando) * Math.min(1, dt * (susto > 0 ? 16 : atento > 0 ? 9 : 2.4)); const res = Math.sin(t * 1.55), sb = Math.max(0, susto), o = olhando;
      const mv = entre(ciclo, 2.2, 3.6) * (1 - entre(ciclo, 6.4, 7.6)), tate = Math.sin(t * 1.9) * mv, bote = susto > 0 ? entre(1 - susto, 0.26, 0.92) : 0;
      const Q = {
        q: [0.02 * Math.sin(t * 0.6), 0.66 + 0.012 * res + 0.16 * bote, -0.14 + 0.62 * bote], r: [0.78 + 0.018 * res - 0.20 * bote, 0.05 * Math.sin(t * 0.43), 0], t: [0.50 + 0.03 * res - 0.14 * bote, 0.10 * Math.sin(t * 0.37), 0.03 * Math.sin(t * 0.5)], p: [-0.62 - 0.04 * res, 0.10 * Math.sin(t * 0.8), 0], c: [-0.40, 0, 0.10],
        b: 0.10 + 0.05 * res + 0.20 * o + 0.9 * bote,
        m: [{ em: [0.50, 0.018, 0.92 + 0.9 * bote], d: [0.26, -0.08, 1], n: [0, -1, 0], c: [0.95, 0.55, -0.25], f: [0.10, 0.16] }, { em: [-0.42 + 0.06 * tate, 0.02 + 0.20 * mv + 0.6 * bote, 1.02 + 0.10 * mv + 0.7 * bote], d: [-0.15 + 0.12 * tate, -0.10 - 0.25 * mv, 1], n: [0, -1, 0.05], c: [-0.95, 0.55, -0.25], f: [0.10 + 0.22 * mv, 0.16 + 0.30 * mv] }],
        l: [{ em: [0.34, 0.10, 0.02], c: [0.75, 0.35, 1] }, { em: [-0.40, 0.10, -0.24], c: [-0.75, 0.35, 1] }]
      };
      J.cenaPorta.veste(B, Q); olho.copy(cam.position);
      if (bote > 0.001) { const al = chao.worldToLocal(ve.copy(cam.position)); al.y += 0.02; al.z -= 0; const n = Math.hypot(al.x, al.z), k = bote * bote * (3 - 2 * bote); al.x *= 1 - 0.10 / n; al.z *= 1 - 0.10 / n; for (let v = 0; v < 3; v++) { B.encara(olho, -0.10 + 0.04 * Math.sin(t * 43), 0.04, 1, 0.42 * bote); B.bocaEm(bo); if (!v) b0.copy(bo); Q.q = [Q.q[0] + (mix(b0.x, al.x, k) - bo.x), Q.q[1] + (mix(b0.y, al.y, k) - bo.y), Q.q[2] + (mix(b0.z, al.z, k) - bo.z)]; J.cenaPorta.veste(B, Q); } } // escutando, o rosto fica de lado (a orelha virada para voce); olhando, encara a camera
      const vira = mix(0.86 + 0.16 * Math.sin(t * 0.31) + 0.05 * Math.sin(t * 2.3), 0.04, o), tomba = mix(0.30 + 0.10 * Math.sin(t * 0.47), -0.10, o) + 0.02 * Math.sin(t * 31) * bote; B.encara(olho, tomba, vira, 1, 0.10 + 0.30 * bote);
      if (M.anim && M.anim.leque) M.anim.leque(mix(0.80 + 0.20 * Math.sin(t * 0.9), 0.55, o) * (1 - 0.8 * bote), t); void fan;
      // ---- a camera caida no chao: torta, respirando; a criatura fica do lado direito da tela, o texto do esquerdo
      const tr = susto > 0 && J.cfg.d.tremor ? 0.03 * bote : 0, ale = () => (Math.random() - 0.5) * tr; va.set(0.05 * Math.sin(t * 0.13) + ale(), 0.20 + 0.012 * Math.sin(t * 0.5) + ale(), 0.05 * Math.sin(t * 0.17)); vb.set(0.02, retr ? 0.62 : 0.80, dist);
      cam.position.copy(palco.localToWorld(va)); cam.up.set(0, 1, 0); cam.lookAt(palco.localToWorld(vb)); cam.rotateZ(0.075 + 0.012 * Math.sin(t * 0.21)); const fv = retr ? 62 : 44; if (Math.abs(cam.fov - fv) > 0.02 || cam.aspect !== larg) { cam.fov = fv; cam.aspect = larg; }
      cam.updateProjectionMatrix(); cam.projectionMatrix.elements[8] = retr ? 0 : -0.42; cam.projectionMatrix.elements[9] = retr ? -0.36 : 0; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
      // ---- a luz: a lanterna no chao, com a pilha no fim
      if ((tPisca -= dt) < 0) { apaga = 0.05 + Math.random() * 0.12; tPisca = Math.random() < 0.35 ? 0.16 : 2.5 + Math.random() * 5; } apaga -= dt; const L = S.jog.luz, fr = (apaga > 0 ? 0.12 : 1) * (0.94 + 0.06 * Math.sin(t * 17) * Math.sin(t * 5.1));
      J.luzCena = luzTras; J.feixeCena = true; S.jog.apagarParaCena(); S.cenaMao.visible = false; lg.updateMatrixWorld(true); vc.set(0, 0, 0.11); (lamp.lente || lg).getWorldPosition(vc); f.copy(palco.localToWorld(va.copy(mira))); vb.copy(f).sub(vc).normalize(); L.position.copy(vc).addScaledVector(vb, 0.06); L.target.position.copy(f); L.target.updateMatrixWorld(); L.angle = 0.56; L.penumbra = 0.9; L.intensity = 1.5 * fr * entre(t, 0.05, 0.9); if (!corB) corB = L.color.clone(); L.color.setHex(corL);
      if (lamp.lente && lamp.lente.material && lamp.lente.material.color) lamp.lente.material.color.setHex(corL).multiplyScalar(0.35 + 0.65 * fr);
      if (susto > 0) { susto = Math.max(0.001, susto - dt / 0.85); if (susto <= 0.0011 && fimSusto) { const q0 = fimSusto; fimSusto = null; q0(); } }
      if (brilho) { brilho.material.opacity = 0.62 * fr * entre(t, 0.05, 0.9); }
    }
    return {
      quadro, palco, q, get t() { return t; }, set t(v) { t = v; },
      // ouviu um toque na tela: vira o rosto para voce por um instante
      escuta() { if (susto <= 0 && atento <= 0) { atento = 1.7; if (M.anim && M.anim.G) M.anim.G.estalo = 0.75; if (!suave) try { J.cenaPorta.sons.osso(null, 0.5); } catch (e) {} } },
      // o bote: ela pula em cima da camera; depois chama aoFim (a tela ja esta coberta pela boca)
      bote(aoFim) { if (suave) return false; if (susto <= 0) { susto = 1; fimSusto = aoFim || null; try { J.cenaPorta.sons.susto(0.6); J.cenaDavi.sons.rosna(null, 0.7, 1.1); } catch (e) {} } return true; },
      fim() { M.emPose = false; J.feixeCena = false; if (J.luzCena === luzTras) J.luzCena = null; try { B.volta(); } catch (e) {} if (M.anim) M.anim.replanta(); S.cena.remove(palco); S.cena.remove(chao); if (corB) S.jog.luz.color.copy(corB); cam.fov = antes.fov; cam.updateProjectionMatrix(); }
    };
  }
  return { criar, lugar };
})();

// ---------- o diario da partida: guarda o barulho que voce fez, quando ela ouviu e os numeros ----------
J.diario = (() => {
  const PASSO = 0.5; let D = null; // uma medida a cada meio segundo
  // tipos de barulho: o que mostrar no grafico e o conselho para a proxima vez
  const TIPOS = {
    passo: ['os seus passos', 'Agachado você não faz barulho nenhum.'], corrida: ['você correndo', 'Correr faz muito barulho. Agachado, nenhum.'], voz: ['a sua voz', 'Passou da linha tracejada, ele ouve. Fale mais baixo.'], grito: ['o seu grito', 'Gritar chama ele na hora.'],
    tabua: ['uma tábua rangendo', 'Agachado, as tábuas quase não rangem.'], porta: ['a porta rangendo', 'Agachado, você abre as portas sem barulho.'], garrafa: ['o vidro quebrando', 'Jogue a garrafa para longe de você: ele vai até lá.'], tiro: ['o tiro', 'O tiro chama ele na hora. Só vale se acertar.'], missao: ['o barulho da missão', 'Terminou a missão? Saia dali logo.'], perto: ['você perto demais', 'Fique a mais de 3 metros dele e não encoste a luz nele.']
  };
  const novo = S => { D = { S, t: 0, acum: 0, pico: 0, tipoPico: '', n: [], k: [], ouviu: [], itens: [], anda: 0, perto: 99, pertos: [], ux: S.jog.P.pos.x, uz: S.jog.P.pos.z, ev: '', evT: -9, vivo: true, tPego: -1 }; };
  function tipoAgora(P) {
    if (D.t - D.evT < 0.7) return D.ev; if (P.gritoV > 0.1 && P.gritoV * 0.95 >= P.barulho - 0.02) return 'grito'; if (P.barulho > P.ruidoPasso + 0.02) return 'voz'; return P.correndo ? 'corrida' : 'passo';
  }
  function quadro(S, dt) {
    if (!D || D.S !== S) novo(S); if (S.acabou || (J.cinema && J.cinema.ativa)) return; const P = S.jog.P; if (!P.vivo || P.escapou) return;
    D.t += dt; D.acum += dt; if (P.barulho > D.pico) { D.pico = P.barulho; D.tipoPico = tipoAgora(P); }
    const a = Math.hypot(P.pos.x - D.ux, P.pos.z - D.uz); if (a < 0.6) D.anda += a; D.ux = P.pos.x; D.uz = P.pos.z;
    if (D.acum >= PASSO) { D.acum -= PASSO; D.n.push(D.pico); D.k.push(D.tipoPico); D.pico = 0; D.tipoPico = ''; const M = S.monstro; if (M && M.ativo && !M.morto && !P.escondido) D.pertos.push([D.t, M.pos.distanceTo(P.pos)]); }
  }
  return {
    TIPOS, quadro, get atual() { return D; },
    marca(tipo, forca) { if (!D) return; D.ev = tipo; D.evT = D.t; if (forca > D.pico) { D.pico = forca; D.tipoPico = tipo; } },
    item() { if (D && D.vivo) D.itens.push(D.t); },
    // ela ouviu voce (o mesmo aviso que aparece na tela)
    ouviu(f, tipo) { if (!D || !D.vivo) return; const P = D.S.jog.P; D.ouviu.push({ t: D.t, f: +f || 0, k: tipo || (P.barulho < 0.12 && D.t - D.evT > 1.5 ? 'perto' : D.pico > P.barulho && D.tipoPico ? D.tipoPico : tipoAgora(P)) }); },
    pego() { if (D && D.vivo) { D.vivo = false; D.tPego = D.t; } },
    resumo(S) {
      if (!D || D.S !== S) return null; const fim = D.tPego >= 0 ? D.tPego : D.t; let perto = 99; for (const [t, d] of D.pertos) if (D.tPego < 0 || t < fim - 4) perto = Math.min(perto, d);
      const u = D.ouviu.filter(o => o.t > fim - 45).pop() || null; return { t: fim, n: D.n.slice(), k: D.k.slice(), ouviu: D.ouviu.slice(), itens: D.itens.slice(), anda: Math.round(D.anda), perto: perto < 90 ? perto : null, pego: D.tPego >= 0, ultimo: u, limiar: J.LIMIAR || 0.4, passo: PASSO };
    }
  };
})();

// ---------- a tela: titulo datilografado, o grafico do barulho, os numeros e os botoes, por cima da cena ----------
J.telaFim = (() => {
  const $ = id => document.getElementById(id), calmo = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
  let cena3 = null, segura = false, aberta = false, vez = 0, botes = 0, G = null, tDes = 0, semCena = false;
  const st = document.createElement('style'); st.id = 'cssFim'; st.textContent = `
#fim.tela{padding:0;display:block;overflow:hidden;background:none;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
#fim .ffFoto{position:absolute;inset:-2%;background:#060606 center/cover no-repeat;opacity:0}
#fim.comFoto .ffFoto{opacity:1;animation:ffZoom 46s cubic-bezier(.2,.5,.4,1) forwards}
#fim::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(90deg,rgba(4,4,5,.95) 0,rgba(4,4,5,.86) 32%,rgba(4,4,5,.42) 54%,rgba(4,4,5,0) 76%),linear-gradient(0deg,rgba(4,4,5,.6),rgba(4,4,5,0) 26%)}
#fim .ffPreto{position:absolute;inset:0;z-index:3;background:#000;pointer-events:none;opacity:1}
#fim.abre .ffPreto{animation:ffAbre 1.5s .12s ease-out forwards}
#fim.fecha .ffPreto{animation:ffFecha .16s linear forwards}
@keyframes ffAbre{to{opacity:0}}@keyframes ffFecha{from{opacity:0}to{opacity:1}}@keyframes ffZoom{from{transform:scale(1.06)}to{transform:scale(1)}}
#fim .ffCaixa{position:absolute;z-index:2;left:0;top:0;bottom:0;width:min(640px,56%);padding:24px 0 24px max(56px,calc(env(safe-area-inset-left) + 18px));display:flex;flex-direction:column;justify-content:center;gap:14px;overflow-y:auto;scrollbar-width:none}
#fim .ffCap{margin:0 0 -4px;font:500 17px/1.2 "Barlow Condensed",sans-serif;color:#b0a595}
#fim h1{margin:0;font-size:clamp(46px,5.4vw,84px);line-height:.98;letter-spacing:.01em;color:#ece6d9;animation:none;text-wrap:balance;min-height:.98em}
#fim.perdeu h1{text-shadow:2px 1px 0 rgba(232,0,30,.72),-1px 0 0 rgba(120,160,190,.28),0 6px 30px rgba(0,0,0,.9)}
#fim.ganhou h1{text-shadow:0 0 34px rgba(255,205,130,.28),0 6px 30px rgba(0,0,0,.9)}
#fim .sub{margin:0;max-width:44ch;font:400 20px/1.35 "Barlow Condensed",sans-serif;color:#d5cec0;text-wrap:pretty}
#fim .ffGraf{margin:4px 0 0}
#fim .ffGraf header{display:flex;justify-content:space-between;align-items:baseline;gap:14px;margin:0 0 6px;font:500 16px/1.2 "Barlow Condensed",sans-serif;color:#a89e8f}
#fim .ffGraf header b{font-weight:600;color:#ddd5c6}#fim .ffGraf header em{font-style:normal;color:#ff6a78}
#fim canvas{display:block;width:100%;height:104px}
#fim .ffDica{margin:6px 0 0;font:400 17px/1.3 "Barlow Condensed",sans-serif;color:#b0a595}#fim .ffDica b{font-weight:600;color:#efe8da}
#fim .ffNum{display:flex;flex-wrap:wrap;gap:12px 30px;margin:0}
#fim .ffNum div{display:flex;flex-direction:column}#fim .ffNum dt{order:2;font:400 15px/1.15 "Barlow Condensed",sans-serif;color:#a89e8f}
#fim .ffNum dd{order:1;margin:0;display:flex;align-items:center;gap:7px;font:600 30px/1.1 "Barlow Condensed",sans-serif;color:#efe8da;font-variant-numeric:tabular-nums}#fim .ffNum dd small{font-size:18px;font-weight:500;color:#b0a595}
#fim .ffNum .ouro dd{color:#f0c264}#fim .ffNum .ouro .moeda{width:26px;height:26px}
#fim .ffGente{list-style:none;display:flex;flex-wrap:wrap;gap:6px 16px;margin:0;padding:0;font:500 17px/1.3 "Barlow Condensed",sans-serif;color:#d5cec0}
#fim .ffGente li{display:flex;align-items:center;gap:7px}#fim .ffGente li::before{content:"";width:9px;height:9px;border-radius:50%;background:#7cc06a}#fim .ffGente li.pego::before{background:#e8001e}#fim .ffGente small{color:#a89e8f;font-size:16px}
#fim .ffBotoes{display:flex;flex-wrap:wrap;gap:10px;margin:4px 0 0}
#fim .ffBotoes button{min-height:54px;padding:0 24px;font-size:19px;border-radius:8px}#fim .ffBotoes button.forte{padding:0 30px}
#fim .surge{opacity:0;transform:translateY(8px)}#fim .surge.ja{opacity:1;transform:none;transition:opacity .5s,transform .5s cubic-bezier(.2,.8,.25,1)}
@media(max-height:760px){#fim .ffCaixa{gap:11px;padding-top:14px;padding-bottom:14px}#fim canvas{height:84px}#fim .sub{font-size:19px}#fim .ffNum dd{font-size:27px}}
@media(orientation:landscape) and (max-height:540px){#fim .ffCaixa{width:min(560px,57%);gap:9px;padding-top:10px;padding-bottom:10px}#fim h1{font-size:46px}#fim .ffCap{font-size:16px;margin-bottom:-3px}#fim canvas{height:70px}#fim .ffNum{gap:8px 24px}#fim .ffNum dd{font-size:25px}#fim .ffBotoes button{min-height:50px;padding:0 20px}#fim .ffBotoes button.forte{padding:0 26px}}
@media(orientation:landscape) and (max-height:430px){#fim .ffCaixa{gap:7px}#fim h1{font-size:38px}#fim .sub{font-size:17px}#fim canvas{height:58px}#fim .ffNum dd{font-size:22px}#fim .ffDica{font-size:16px;margin-top:3px}}
@media(orientation:portrait){#fim .ffCaixa{width:auto;right:0;top:auto;max-height:78%;justify-content:flex-end;padding:20px 22px calc(22px + env(safe-area-inset-bottom))}#fim::before{background:linear-gradient(0deg,rgba(4,4,5,.96) 0,rgba(4,4,5,.88) 44%,rgba(4,4,5,.3) 66%,rgba(4,4,5,0) 82%)}#fim h1{font-size:clamp(38px,11vw,60px)}#fim .ffBotoes button{flex:1 1 100%}}
@media(prefers-reduced-motion:reduce){#fim .ffFoto{animation:none!important}#fim .surge{opacity:1;transform:none}}`; document.head.appendChild(st);

  const relogio = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  // o grafico: barras de meio segundo agrupadas; acima da linha tracejada ela ouve. k = quanto ja apareceu (0..1)
  function desenha(k) {
    const cv = $('fimGraf'); if (!cv || !G) return; const r = Math.min(3, window.devicePixelRatio || 1), W = cv.clientWidth || 480, H = cv.clientHeight || 84; if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); const base = H - 24, alto = base - 8, N = Math.max(20, Math.floor(W / 5)), pw = W / N, fim = Math.max(1, G.t), y = v => base - Math.max(1.5, Math.pow(Math.min(1, v), 0.85) * alto), yl = y(G.limiar);
    const g1 = c.createLinearGradient(0, yl, 0, base); g1.addColorStop(0, '#ff3a51'); g1.addColorStop(1, '#a00a20');
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N; if (u > k) break; const a = Math.floor(i / N * fim / G.passo), b = Math.max(a + 1, Math.floor((i + 1) / N * fim / G.passo)); let v = 0; for (let j = a; j < b && j < G.n.length; j++) v = Math.max(v, G.n[j]); if (G.pego && i === N - 1) v = 1;
      const novo = Math.max(0, 1 - (k - u) * 14), alta = v > G.limiar; c.fillStyle = alta ? g1 : '#cfc9c2'; c.globalAlpha = alta ? 1 : 0.35 + 0.65 * Math.min(1, v / G.limiar); const yy = y(v) - novo * 3; c.fillRect(i * pw + 0.5, yy, pw - 1.7, base - yy); c.globalAlpha *= 0.16; c.fillRect(i * pw + 0.5, base + 2, pw - 1.7, Math.min(9, (base - yy) * 0.2)); c.globalAlpha = 1;
    }
    c.strokeStyle = 'rgba(243,238,232,.38)'; c.lineWidth = 1; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(0, Math.round(yl) + 0.5); c.lineTo(W, Math.round(yl) + 0.5); c.stroke(); c.setLineDash([]);
    // onde ela ouviu: um ponto em cima da barra
    for (const o of G.ouviu) { const x = Math.min(W - 4, Math.max(4, o.t / fim * W)); if (x / W > k) continue; c.fillStyle = '#ece6d9'; c.beginPath(); c.arc(x, 4, 2.6, 0, 7); c.fill(); }
    for (const t of G.itens) { const x = Math.min(W - 4, Math.max(4, t / fim * W)); if (x / W > k) continue; c.fillStyle = '#f0c264'; c.save(); c.translate(x, base + 6); c.rotate(Math.PI / 4); c.fillRect(-2.6, -2.6, 5.2, 5.2); c.restore(); }
    c.font = '400 15px "Barlow Condensed",sans-serif'; c.textBaseline = 'alphabetic'; c.fillStyle = '#b5aea7'; c.textAlign = 'left'; c.fillText('0:00', 0, H - 3); c.textAlign = 'right'; if (k > 0.96) { c.fillStyle = G.pego ? '#ff6a78' : '#b5aea7'; c.fillText(relogio(G.t) + (G.pego ? ' pego' : ''), W, H - 3); }
  }
  const tecla = f => { const s = J.encena && J.encena.som; if (!s || !s.A() || !s.A().tem) return; const o = s.A().saidaEm(null, 1, 1, 'telas'), t = s.ag(); s.ruido(o, t, 0.012, 2300 + Math.random() * 1200, 2.4, 0.30 * f, 'bandpass'); s.tom(o, t, 'triangle', 230, 130, 0.12 * f, 0.001, 0.03); };

  // o: { tipo: 'morte' | outro, titulo, texto, cap, moedas, lugar, extra: [valor, rotulo] | null, dica: [forte, texto] | null, gente: [{ nome, pego }], acoes: [{ t, forte, fn }], foto, S }
  function mostrar(o) {
    const el = $('fim'), perdeu = o.tipo === 'morte', eu = ++vez; aberta = true; el.classList.remove('perdeu', 'ganhou', 'abre', 'fecha', 'comFoto'); el.classList.add(perdeu ? 'perdeu' : 'ganhou');
    G = o.S && J.diario ? J.diario.resumo(o.S) : null; if (G && G.n.length < 4) G = null;
    $('fimCap').textContent = o.cap || ''; $('fimTitulo').textContent = o.titulo; $('fimTexto').textContent = o.texto || ''; $('fimGrafBox').classList.toggle('oculto', !G);
    const N = []; if (G) { N.push([relogio(G.t), o.lugar || 'lá dentro']); N.push([G.ouviu.length + '<small>' + (G.ouviu.length === 1 ? 'vez' : 'vezes') + '</small>', 'ele ouviu você']); N.push([G.anda + '<small>m</small>', 'andados']); if (!perdeu && G.perto !== null) N.push([G.perto.toFixed(1).replace('.', ',') + '<small>m</small>', 'ele chegou de você']); }
    if (o.extra) N.push(o.extra); $('fimNum').innerHTML = N.map(n => '<div><dt>' + n[1] + '</dt><dd>' + n[0] + '</dd></div>').join('') + (o.moedas ? '<div class="ouro"><dt>moedas</dt><dd><i class="moeda"></i><span id="fimMoedas">+' + o.moedas + '</span></dd></div>' : '');
    $('fimNum').classList.toggle('oculto', !N.length && !o.moedas); const ul = $('fimGente'); ul.innerHTML = ''; ul.classList.toggle('oculto', !(o.gente && o.gente.length > 1)); (o.gente || []).forEach(p => { const li = document.createElement('li'), s = document.createElement('small'); if (p.pego) li.className = 'pego'; li.append(p.nome); s.textContent = p.pego ? 'foi pego' : 'escapou'; li.append(s); ul.appendChild(li); });
    if (G) { const u = G.ultimo, T = J.diario.TIPOS[u && u.k] || null, d = $('fimDica'); d.innerHTML = ''; const b = document.createElement('b'); $('fimVezes').textContent = G.ouviu.length ? '' : 'Ele não ouviu você nenhuma vez.'; if (perdeu) { b.textContent = o.dica ? o.dica[0] : T ? 'Por último, ele ouviu ' + T[0] + '.' : 'Ele achou você sem ouvir nada.'; d.append(b, ' ' + (o.dica ? o.dica[1] : T ? T[1] : J.diario.TIPOS.perto[1])); } d.classList.toggle('oculto', !perdeu); }
    const bx = $('fimBotoes'); bx.innerHTML = ''; o.acoes.forEach((a, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = a.t; if (a.forte) b.className = 'forte'; b.id = a.id || 'bFim' + i; b.onclick = () => { if (b.disabled) return; if (a.bote && cena3 && !calmo() && (botes === 0 || Math.random() < 0.34) && cena3.bote(() => { el.classList.remove('abre'); el.classList.add('fecha'); setTimeout(a.fn, 190); })) { botes++; bx.querySelectorAll('button').forEach(x => { x.disabled = true; }); return; } a.fn(); }; bx.appendChild(b); });
    // o fundo: na derrota, a cena da lanterna no chao; na vitoria, a foto do capitulo
    if (perdeu && o.S && !semCena) try { if (cena3) cena3.fim(); cena3 = J.fimCena.criar(o.S); } catch (e) { console.error('tela de fim', e); cena3 = null; }
    if (!perdeu && o.foto) { $('fimFoto').style.backgroundImage = o.foto; el.classList.add('comFoto'); }
    segura = false; const abre = () => { if (eu !== vez) return; document.body.classList.remove('apagado'); el.classList.add('abre'); }; if (cena3) { tDes = 2; esperaAbrir = abre; } else abre();
    revela(o, eu);
  }
  let esperaAbrir = null, pronto = null;
  // a ordem em que tudo aparece: titulo datilografado, texto, grafico varrido, numeros, botoes. Um toque adianta tudo
  function revela(o, eu) {
    const h = $('fimTitulo'), txt = o.titulo, S1 = [$('fimTexto'), $('fimGrafBox'), $('fimNum'), $('fimGente')], bt = $('fimBotoes'), tudo = [...S1, bt]; tudo.forEach(e => { e.classList.add('surge'); e.classList.remove('ja'); }); h.setAttribute('aria-label', txt);
    const fim = () => { if (eu !== vez) return; pronto = null; h.textContent = txt; tudo.forEach(e => e.classList.add('ja')); desenha(1); if (o.moedas && $('fimMoedas')) $('fimMoedas').textContent = '+' + o.moedas; }; if (calmo()) { fim(); return; }
    pronto = fim; const t0 = performance.now() + (cena3 ? 950 : 450); let nL = -1, gT = 0, nB = 0, som = false; const TL = 52, tTit = txt.length * TL, G0 = tTit + 420, G1 = 1500; bt.classList.add('ja');
    const passo = () => { if (eu !== vez || !pronto) return; const t = performance.now() - t0; requestAnimationFrame(passo); const n = Math.max(0, Math.min(txt.length, Math.floor(t / TL))); if (n !== nL) { if (n > 0 && nL >= 0 && txt[n - 1] !== ' ') tecla(1); nL = n; h.textContent = txt.slice(0, n) || '\u00a0'; }
      if (t > tTit + 120) S1[0].classList.add('ja'); if (t > G0 - 200) S1[1].classList.add('ja'); if (t > G0 && G) { const k = Math.min(1, (t - G0) / G1); if (k !== gT) { gT = k; desenha(k); const j = Math.floor(k * G.n.length); let v = 0; for (let q = nB; q < j; q++) v = Math.max(v, G.n[q]); if (v > G.limiar && t - (som || 0) > 70) { som = t; tecla(0.5 + v * 0.6); } nB = j; } }
      const tn = G ? G0 + G1 * 0.7 : tTit + 300; if (t > tn) { S1[2].classList.add('ja'); S1[3].classList.add('ja'); const m = $('fimMoedas'); if (o.moedas && m) { const k = Math.min(1, (t - tn) / 900); m.textContent = '+' + Math.round(o.moedas * (1 - Math.pow(1 - k, 3))); if (k > 0.02 && !revela.moeda) { revela.moeda = eu; J.audio.som('moeda'); } } }
      if (t > tn + 1000) fim(); }; revela.moeda = 0; h.textContent = '\u00a0'; desenha(0); passo();
  }
  document.addEventListener('pointerdown', e => { if (!aberta || !e.target.closest || !e.target.closest('#fim') || e.target.closest('button')) return; if (pronto) { pronto(); return; } if (cena3) cena3.escuta(); });
  addEventListener('resize', () => { if (aberta && !pronto) desenha(1); });
  return {
    mostrar, desenha, get cena() { return cena3; }, get aberta() { return aberta; }, get segura() { return segura; },
    segurar() { segura = true; document.body.classList.add('apagado'); }, // a tela fica preta ate a cena de fim estar pronta
    fechar() { vez++; aberta = false; segura = false; pronto = null; esperaAbrir = null; const el = $('fim'); if (el) { el.classList.remove('abre', 'fecha', 'comFoto'); } if (cena3) { const c = cena3; cena3 = null; try { c.fim(); } catch (e) { console.error(e); } } },
    // chamada pelo laco principal: 0 = nada, 1 = a cena da derrota esta no ar, 2 = so a foto (nao precisa desenhar o 3D)
    quadro(dt, t) { if (!aberta) return 0; if (!cena3) return $('fim').classList.contains('comFoto') ? 2 : 0; try { cena3.quadro(dt, t); } catch (e) { console.error('cena do fim', e); const c = cena3; cena3 = null; semCena = true; try { c.fim(); } catch (x) {} if (esperaAbrir) { esperaAbrir(); esperaAbrir = null; } return 0; } if (esperaAbrir && --tDes <= 0) { esperaAbrir(); esperaAbrir = null; } return 1; }
  };
})();
