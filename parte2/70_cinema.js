// parte2/cinema.js — cinematicas no proprio motor: camera com movimentos suaves (trilho, panoramica, camera
// na mao), atores andando, carros na estrada, falas com voz e legenda, cartoes de titulo. Segurar Espaco pula.
(function (P) {
  const Cn = P.cinema = { ativa: false, pulando: false, tempo: 0, olharLivre: false };
  let timers = [], tween = null, seguir = null, segurarT = 0, segurando = false, falasAtivas = [], tremor = 0.6;
  const camPos = new THREE.Vector3(), camAlvo = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

  // ---------------------------------------------------------------- vozes
  P.FALAS = P.FALAS || {};
  P.voz = {
    // toca a fala (arquivo assets/p2/voz/<id>.mp3). o: { radio, tel, pos, ator, semLegenda }
    tocar(id, o) {
      o = o || {}; const f = P.FALAS[id] || ['', id];
      const quem = f[0], txt = f[1];
      const dur0 = Math.max(1.6, txt.length * 0.068);
      const h = { id, dur: dur0, fim: null, parar() {} };
      let fonte = null, terminou = false;
      const acabar = () => { if (terminou) return; terminou = true; if (o.ator) o.ator.falando = false; if (!o.semLegenda) P.ui.legenda(null); if (h._res) h._res(); };
      h.fim = new Promise(res => { h._res = res; });
      if (Cn.pulando) { acabar(); return h; }
      if (!o.semLegenda) P.ui.legenda(quem, txt, { radio: o.radio || o.tel, forcar: true });
      if (o.ator) o.ator.falando = true;
      const buf = P.audio.buffers['voz/' + id];
      const comecar = b => {
        if (terminou) return;
        if (!b) { h._t = setTimeout(acabar, dur0 * 1000); return; }
        h.dur = b.duration;
        fonte = tocarVoz(b, o);
        h._t = setTimeout(acabar, (b.duration + 0.25) * 1000);
      };
      if (buf) comecar(buf); else { const pr = P.audio.carregar('voz/' + id); const lim = setTimeout(() => comecar(null), 700); pr.then(b => { clearTimeout(lim); comecar(b); }); }
      h.parar = () => { clearTimeout(h._t); if (fonte) fonte.parar(0.1); acabar(); };
      falasAtivas.push(h);
      return h;
    },
    falar: (id, o) => P.voz.tocar(id, o).fim
  };
  // cadeia de efeito: radio (banda estreita + saturacao + chiado), telefone (banda de telefone), normal
  function tocarVoz(b, o) {
    const ctx = P.audio.iniciar(), src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; g.gain.value = o.vol || 1;
    let no = src;
    if (o.radio || o.tel) {
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = o.radio ? 420 : 330;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.radio ? 2600 : 3300;
      const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1500; pk.gain.value = 6; pk.Q.value = 0.8;
      no.connect(hp); hp.connect(pk); pk.connect(lp); no = lp;
      if (o.radio) { const ws = ctx.createWaveShaper(), cur = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cur[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); } ws.curve = cur; no.connect(ws); no = ws; }
    }
    no.connect(g);
    let saida = P.audio.canais.voz;
    if (o.pos) { const p = ctx.createPanner(); p.panningModel = J.desemp ? 'equalpower' : 'HRTF'; p.refDistance = o.radio ? 1.2 : 1.5; p.rolloffFactor = 1; if (p.positionX) { p.positionX.value = o.pos.x; p.positionY.value = o.pos.y; p.positionZ.value = o.pos.z; } g.connect(p); p.connect(saida); }
    else g.connect(saida);
    src.start();
    // chiado do radio por baixo da voz
    let chiado = null;
    if (o.radio) chiado = P.audio.tocar('radio_chiado', { pos: o.pos, vol: 0.18, loop: true, canal: 'sfx', ate: b.duration + 0.3 });
    return { parar(s) { const t = ctx.currentTime; g.gain.setTargetAtTime(0.0001, t, (s || 0.1) / 3); try { src.stop(t + (s || 0.1) + 0.05); } catch (e) {} if (chiado) chiado.parar(0.1); } };
  }

  // ---------------------------------------------------------------- tempo da cena
  function esperar(seg) {
    return new Promise(res => { if (Cn.pulando || seg <= 0) { res(); return; } timers.push({ t: Cn.tempo + seg, res }); });
  }
  // movimento de camera: de onde esta ate (pos, olhar) em dur segundos. o: { fov, curva: 'suave'|'linear'|'entra'|'sai', mao }
  function cam(pos, olhar, dur, o) {
    o = o || {};
    const c = P.camera;
    if (!dur || Cn.pulando) { seguir = null; tween = null; camPos.fromArray(pos); camAlvo.fromArray(olhar); if (o.fov) { c.fov = o.fov; c.updateProjectionMatrix(); } aplicarCam(0); return Promise.resolve(); }
    seguir = null;
    return new Promise(res => { tween = { dePos: camPos.clone(), paraPos: new THREE.Vector3().fromArray(pos), deAlvo: camAlvo.clone(), paraAlvo: new THREE.Vector3().fromArray(olhar), t: 0, dur, curva: o.curva || 'suave', deFov: c.fov, paraFov: o.fov || c.fov, res }; });
  }
  // camera que acompanha algo (funcao chamada a cada quadro: devolve [pos, alvo])
  function acompanhar(fn) { tween = null; seguir = fn; }
  const curvas = { suave: P.suave2, linear: t => t, entra: t => t * t, sai: t => 1 - (1 - t) * (1 - t) };
  // olhar livre (ex.: dentro do carro): a pessoa vira a cabeca para os lados e para tras; parado um tempo, volta devagar para frente
  const olho = { yaw: 0, pitch: 0, parado: 9 }, LIM = { yaw: 2.5, pitch: 0.55 };
  const eixoY = new THREE.Vector3(0, 1, 0), dirV = new THREE.Vector3(), dirD = new THREE.Vector3();
  Cn.olhar = (dx, dy) => {
    if (!Cn.olharLivre) return;
    const k = 0.0024 * ((J.cfg.d && J.cfg.d.mouseSens) || 1);
    olho.yaw = P.clamp(olho.yaw - dx * k, -LIM.yaw, LIM.yaw); olho.pitch = P.clamp(olho.pitch - dy * k, -LIM.pitch, LIM.pitch); olho.parado = 0;
  };
  function aplicarCam(dt) {
    const c = P.camera;
    // camera na mao: respiracao bem leve
    const k = tremor, tt = Cn.tempo;
    olho.parado += dt;
    if (!Cn.olharLivre || olho.parado > 3.5) { const f = Math.min(1, dt * (Cn.olharLivre ? 1.2 : 3)); olho.yaw -= olho.yaw * f; olho.pitch -= olho.pitch * f; }
    c.position.copy(camPos).add(tmpA.set(Math.sin(tt * 0.7) * 0.012 * k, Math.sin(tt * 1.1) * 0.01 * k, Math.cos(tt * 0.5) * 0.01 * k));
    tmpB.copy(camAlvo).add(tmpA.set(Math.sin(tt * 0.43) * 0.02 * k, Math.cos(tt * 0.61) * 0.015 * k, 0));
    if (Math.abs(olho.yaw) > 1e-4 || Math.abs(olho.pitch) > 1e-4) {
      dirV.copy(tmpB).sub(c.position); const L = dirV.length(); dirV.normalize();
      dirD.crossVectors(dirV, eixoY).normalize(); // direita
      // pescoco: a cabeca gira em volta do pescoco (um pouco para tras e para o lado de onde olha)
      c.position.addScaledVector(dirD, -Math.sin(olho.yaw) * 0.2).addScaledVector(dirV, -(1 - Math.cos(olho.yaw)) * 0.07); c.position.y += (1 - Math.cos(olho.yaw)) * 0.03;
      dirV.applyAxisAngle(eixoY, olho.yaw); dirD.crossVectors(dirV, eixoY).normalize(); dirV.applyAxisAngle(dirD, olho.pitch);
      tmpB.copy(c.position).addScaledVector(dirV, L);
    }
    c.lookAt(tmpB);
  }

  Cn.atualizar = function (dt, t) {
    Cn.tempo += dt;
    // segurar Espaco por 0.8 s pula a cena
    if (segurando && !Cn.pulando) { segurarT += dt; if (segurarT > 0.8) Cn.pular(); } else segurarT = 0;
    for (let i = timers.length - 1; i >= 0; i--) if (Cn.pulando || timers[i].t <= Cn.tempo) { const r = timers[i].res; timers.splice(i, 1); r(); }
    if (tween) {
      tween.t += dt; const k = curvas[tween.curva](P.clamp(tween.t / tween.dur, 0, 1));
      camPos.lerpVectors(tween.dePos, tween.paraPos, k); camAlvo.lerpVectors(tween.deAlvo, tween.paraAlvo, k);
      if (tween.paraFov !== tween.deFov) { P.camera.fov = P.lerp(tween.deFov, tween.paraFov, k); P.camera.updateProjectionMatrix(); }
      if (tween.t >= tween.dur || Cn.pulando) { const r = tween.res; tween = null; r(); }
    } else if (seguir) { const r = seguir(dt, Cn.tempo); if (r) { camPos.copy(r[0]); camAlvo.copy(r[1]); } }
    aplicarCam(dt);
  };
  Cn.segurarPular = v => { if (P.rede && P.rede.ativa) return; segurando = v; if (v) P.ui.botaoPular(true); };
  Cn.pular = function () {
    if (!Cn.ativa || Cn.pulando || !Cn.podePular || (P.rede && P.rede.ativa)) return; // em grupo as cenas passam para todos juntos
    Cn.pulando = true; P.ui.botaoPular(false);
    falasAtivas.forEach(f => f.parar()); falasAtivas = [];
    P.ui.legenda(null);
    // atores e carros chegam ao destino na hora
    P.atores.lista.forEach(a => { if (a.caminho && a.caminho.length) { const u = a.caminho[a.caminho.length - 1]; a.pos.x = u.x; a.pos.z = u.z; a.caminho = null; a.modo = 'parado'; const r = a.resolver; a.resolver = null; if (r) r(); } });
    P.atores.veiculos.forEach(v => { if (v.alvoS !== undefined) { v.s = v.alvoS; v.vel = 0; v.alvoS = undefined; const r = v.resolver; v.resolver = null; if (r) r(); } });
    Cn.atualizar(0, 0);
  };
  Cn.parar = function () { Cn.pulando = true; timers.forEach(x => x.res()); timers = []; falasAtivas.forEach(f => f.parar()); falasAtivas = []; Cn.ativa = false; P.ui.faixas(false); P.ui.botaoPular(false); };

  // roda uma cinematica: fn(c) e uma funcao async que usa as ferramentas abaixo
  Cn.rodar = async function (fn, o) {
    o = o || {};
    Cn.ativa = true; Cn.pulando = false; Cn.tempo = 0; Cn.olharLivre = false; olho.yaw = olho.pitch = 0; Cn.podePular = o.podePular !== false; tween = null; seguir = null; tremor = o.tremor === undefined ? 0.6 : o.tremor;
    P.ui.miraVisivel(false); P.ui.dica(null); P.ui.faixas(o.faixas !== false);
    if (Cn.podePular && !(P.rede && P.rede.ativa)) setTimeout(() => { if (Cn.ativa && !Cn.pulando) { P.ui.botaoPular(true); setTimeout(() => P.ui.botaoPular(false), 3500); } }, 1500);
    const fovAntes = P.camera.fov;
    camPos.copy(P.camera.position); camAlvo.copy(P.camera.position).add(P.V3(0, 0, -1).applyQuaternion(P.camera.quaternion));
    const c = {
      esperar, cam, acompanhar,
      tremor: v => { tremor = v; },
      fala: (id, o2) => P.voz.falar(id, o2),
      falaSolta: (id, o2) => P.voz.tocar(id, o2),
      som: (n, o2) => Cn.pulando ? null : P.audio.tocar(n, o2),
      preto: (v, s) => Cn.pulando ? P.ui.preto(v, 0.01) : P.ui.preto(v, s),
      cartao: (a, b, d, dur) => Cn.pulando ? Promise.resolve() : P.ui.cartao(a, b, d, dur),
      texto: (quem, txt, dur) => { if (Cn.pulando) return Promise.resolve(); P.ui.legenda(quem, txt, { forcar: true }); return esperar(dur || Math.max(2, txt.length * 0.07)).then(() => P.ui.legenda(null)); },
      andar: (a, pts, vel) => { if (Cn.pulando) { const u = pts[pts.length - 1]; a.colocar(u[0], u[1]); return Promise.resolve(); } return a.andar(pts, vel); },
      dirigir: (v, s1, vel) => { if (Cn.pulando) { v.s = s1; v.alvoS = undefined; return Promise.resolve(); } return v.dirigir(s1, vel); },
      hora: (hh, tempo, seg) => P.definirHora(hh, tempo, Cn.pulando ? 0 : seg),
      get pulando() { return Cn.pulando; }
    };
    try { await fn(c); } catch (e) { console.error('cinema', e); }
    // limpeza
    falasAtivas.forEach(f => f.parar()); falasAtivas = []; timers.forEach(x => x.res()); timers = [];
    tween = null; seguir = null; Cn.ativa = false; Cn.pulando = false; segurando = false; Cn.olharLivre = false; olho.yaw = olho.pitch = 0;
    P.ui.faixas(false); P.ui.legenda(null); P.ui.botaoPular(false);
    P.camera.fov = fovAntes; P.camera.updateProjectionMatrix();
    P.ui.miraVisivel(true);
  };
})(J.p2);
