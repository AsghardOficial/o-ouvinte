// Temporada 2 — sons sintetizados do shopping (sem arquivo: tudo feito na hora com o WebAudio do jogo)
// chute no vidro, alavanca do painel, energia voltando, escada rolante, grade de aco descendo, alarme,
// chave girando, radio (walkie-talkie), macaco de corda, transformacao da criatura e a mordida.
window.J = window.J || {};
J.T2 = J.T2 || {};
J.T2.som = (() => {
  const A = () => (J.audio && J.audio.sint && J.audio.ctx) ? J.audio.sint : null;
  const V = p => p ? (p.isVector3 ? p : new THREE.Vector3(p.x, p.y === undefined ? 1 : p.y, p.z)) : null;
  function saida(pos, ref, roll) { const a = A(); return a ? a.saidaEm(V(pos), ref, roll) : null; }
  // ruido com filtro e envelope (atalho)
  function ruido(o, t, dur, f, q, pico, tipo) { const a = A(); if (a && o) a.rajada(o, t, dur, f, q, pico, tipo); }
  function tom(o, t, tipo, f0, f1, pico, at, dur, filt) {
    const a = A(); if (!a || !o) return; const ctx = J.audio.ctx, os = a.osc(tipo, f0), g = ctx.createGain();
    if (f1 && f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + dur);
    a.env(g, t, pico, at, dur); (filt ? os.connect(filt).connect(g) : os.connect(g)).connect(o); os.start(t); os.stop(t + at + dur + 0.1);
  }
  const agora = () => { const a = A(); return a ? a.agora() : 0; };

  // chute na porta de vidro acorrentada: pancada surda, o vidro tremendo no caixilho e a corrente batendo
  function chute(pos, forca) {
    const a = A(); if (!a) return; const o = saida(pos, 4, 0.9), t = agora(), F = forca || 1;
    tom(o, t, 'sine', 95, 38, 1.1 * F, 0.004, 0.22);
    ruido(o, t, 0.18, 240, 0.7, 1.2 * F, 'lowpass');
    ruido(o, t + 0.01, 0.35, 2600, 3, 0.35 * F, 'bandpass'); // vidro vibrando
    for (let i = 0; i < 7; i++) { const tt = t + 0.05 + i * (0.05 + Math.random() * 0.05); ruido(o, tt, 0.05, 3800 + Math.random() * 2500, 6, 0.28 * F * (1 - i / 8), 'bandpass'); } // elos da corrente
  }
  // vidro rachando (cada chute deixa a trinca maior)
  function trinca(pos) { const o = saida(pos, 3, 1), t = agora(); for (let i = 0; i < 9; i++) ruido(o, t + i * 0.018 + Math.random() * 0.02, 0.03, 5000 + Math.random() * 3000, 4, 0.35, 'bandpass'); }

  // alavanca do painel: a trava solta, o cabo desce e bate, e o arco eletrico estala (MUITO alto: a criatura ouve longe)
  function alavanca(pos) {
    const a = A(); if (!a) return; const o = saida(pos, 6, 0.7), t = agora(), ctx = J.audio.ctx;
    ruido(o, t, 0.04, 2200, 2, 0.8, 'bandpass'); // trava
    tom(o, t + 0.12, 'square', 140, 60, 0.7, 0.003, 0.25, a.filtro('lowpass', 900)); // pancada do cabo
    ruido(o, t + 0.12, 0.3, 400, 0.8, 1.0, 'lowpass');
    // arco: zumbido rasgado que some
    const z = a.osc('sawtooth', 60), g = ctx.createGain(), b = a.filtro('bandpass', 1800, 2), lfo = a.osc('square', 37), lg = ctx.createGain();
    lg.gain.value = 900; lfo.connect(lg).connect(b.frequency); a.env(g, t + 0.14, 0.5, 0.01, 0.55); z.connect(b).connect(g).connect(o); z.start(t + 0.14); lfo.start(t + 0.14); z.stop(t + 0.9); lfo.stop(t + 0.9);
    for (let i = 0; i < 10; i++) ruido(o, t + 0.15 + Math.random() * 0.5, 0.02, 6000, 2, 0.5, 'highpass'); // faiscas
  }
  // energia voltando: um baque grave no predio inteiro, o zumbido subindo e as lampadas estalando uma a uma
  function energia() {
    const a = A(); if (!a) return; const o = a.sfx, t = agora(), ctx = J.audio.ctx;
    tom(o, t, 'sine', 45, 52, 0.9, 0.05, 1.6);
    const h = a.osc('sawtooth', 100), g = ctx.createGain(), lp = a.filtro('lowpass', 300); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
    h.connect(lp).connect(g).connect(o); h.start(t); h.stop(t + 4.6);
    for (let i = 0; i < 14; i++) { const tt = t + 0.4 + i * 0.16 + Math.random() * 0.1; ruido(o, tt, 0.02, 3000, 3, 0.25, 'bandpass'); tom(o, tt, 'square', 120, 120, 0.04, 0.002, 0.08, a.filtro('bandpass', 800, 4)); }
  }
  // escada rolante voltando a rodar: rangido de ferro, guincho do corrimao e a correia batendo
  function escadaPartida(pos) {
    const a = A(); if (!a) return; const o = saida(pos, 10, 0.6), t = agora(), ctx = J.audio.ctx;
    const s = a.osc('sawtooth', 70), b = a.filtro('bandpass', 400, 5), g = ctx.createGain();
    s.frequency.setValueAtTime(40, t); s.frequency.exponentialRampToValueAtTime(110, t + 2.6);
    b.frequency.setValueAtTime(250, t); b.frequency.exponentialRampToValueAtTime(1300, t + 2.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    s.connect(b).connect(g).connect(o); s.start(t); s.stop(t + 3.5);
    const q = a.osc('sine', 2300), lf = a.osc('sine', 7), lg = ctx.createGain(), gq = ctx.createGain(); lg.gain.value = 140; lf.connect(lg).connect(q.frequency);
    gq.gain.setValueAtTime(0.0001, t + 0.3); gq.gain.exponentialRampToValueAtTime(0.35, t + 0.8); gq.gain.exponentialRampToValueAtTime(0.0001, t + 3.0);
    q.connect(gq).connect(o); q.start(t + 0.3); lf.start(t + 0.3); q.stop(t + 3.1); lf.stop(t + 3.1);
    for (let i = 0; i < 12; i++) ruido(o, t + 0.5 + i * 0.22, 0.06, 700, 2, 0.5, 'bandpass');
  }
  // escada rodando: motor grave + os degraus batendo no pente (laco ate parar)
  function escadaLaco(pos) {
    const a = A(); if (!a) return null; const ctx = J.audio.ctx, o = saida(pos, 5, 1.0), g = ctx.createGain(); g.gain.value = 0.0001; g.connect(o);
    const m1 = a.osc('sawtooth', 48), m2 = a.osc('sawtooth', 48.7), lp = a.filtro('lowpass', 180); m1.connect(lp); m2.connect(lp); lp.connect(g); m1.start(); m2.start();
    const n = a.fonteRuido(true), bp = a.filtro('bandpass', 900, 3), gn = ctx.createGain(), lfo = a.osc('square', 2.4), lg = ctx.createGain();
    gn.gain.value = 0.0; lg.gain.value = 0.18; lfo.connect(lg).connect(gn.gain); n.connect(bp).connect(gn).connect(g); n.start(); lfo.start();
    let parado = false;
    return {
      vol(v) { if (!parado) g.gain.setTargetAtTime(Math.max(0.0001, v * 0.55), ctx.currentTime, 0.2); },
      parar() { if (parado) return; parado = true; const t = ctx.currentTime; g.gain.setTargetAtTime(0.0001, t, 0.2); [m1, m2, n, lfo].forEach(x => { try { x.stop(t + 1); } catch (e) {} }); }
    };
  }
  // grade de aco de enrolar descendo: chacoalha, acelera e bate no chao
  function grade(pos, dur) {
    const a = A(); if (!a) return; const o = saida(pos, 5, 0.9), t = agora(), ctx = J.audio.ctx, d = dur || 1.4;
    const n = a.fonteRuido(), b = a.filtro('bandpass', 1500, 2), g = ctx.createGain(), lfo = a.osc('square', 14), lg = ctx.createGain();
    lg.gain.value = 0.4; lfo.connect(lg).connect(g.gain); g.gain.setValueAtTime(0.5, t); g.gain.setValueAtTime(0.5, t + d - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.1);
    lfo.frequency.setValueAtTime(10, t); lfo.frequency.linearRampToValueAtTime(26, t + d);
    n.connect(b).connect(g).connect(o); n.start(t); lfo.start(t); n.stop(t + d + 0.2); lfo.stop(t + d + 0.2);
    tom(o, t + d, 'square', 90, 40, 0.9, 0.003, 0.35, a.filtro('lowpass', 500)); ruido(o, t + d, 0.4, 300, 0.7, 1.1, 'lowpass');
  }
  // pancada da criatura na grade
  function grita(pos) { const o = saida(pos, 4, 0.9), t = agora(); ruido(o, t, 0.25, 900, 1.5, 1.0, 'bandpass'); tom(o, t, 'square', 70, 45, 0.6, 0.003, 0.3, A() && A().filtro('lowpass', 400)); for (let i = 0; i < 8; i++) ruido(o, t + 0.04 + i * 0.05, 0.05, 2500 + Math.random() * 1500, 5, 0.3, 'bandpass'); }
  // alarme da sala de seguranca (chave girada fora de hora)
  function alarme(pos, vezes) {
    const a = A(); if (!a) return; const o = saida(pos, 8, 0.6), t = agora(), n = vezes || 6;
    for (let i = 0; i < n; i++) tom(o, t + i * 0.32, 'square', i % 2 ? 660 : 880, 0, 0.22, 0.005, 0.24, a.filtro('lowpass', 2500));
  }
  // chave girando no comutador: clique-clac
  function chaveGiro(pos) { const o = saida(pos, 1.5, 1.4), t = agora(); ruido(o, t, 0.03, 3000, 4, 0.6, 'bandpass'); ruido(o, t + 0.11, 0.04, 1800, 4, 0.7, 'bandpass'); tom(o, t + 0.11, 'triangle', 900, 700, 0.15, 0.001, 0.05); }
  // walkie-talkie: chiado de abrir (squelch) e o bipe de fim
  function radio(fim) {
    const a = A(); if (!a) return; const o = a.sfx, t = agora();
    if (!fim) { ruido(o, t, 0.16, 2200, 0.8, 0.35, 'highpass'); tom(o, t + 0.12, 'sine', 1250, 1250, 0.12, 0.004, 0.06); }
    else { tom(o, t, 'sine', 900, 900, 0.1, 0.004, 0.07); ruido(o, t + 0.05, 0.22, 2600, 0.8, 0.28, 'highpass'); }
  }
  // macaco de corda: musiquinha de caixinha + os pratinhos batendo (chama a criatura para la)
  function macaco(pos, seg) {
    const a = A(); if (!a) return null; const ctx = J.audio.ctx, o = saida(pos, 4, 0.8), t0 = agora(), dur = seg || 28;
    const notas = [659, 784, 880, 784, 659, 587, 523, 587, 659, 659, 587, 523, 494, 523, 587, 392];
    let parado = false;
    for (let i = 0; i < Math.floor(dur / 0.26); i++) {
      const tt = t0 + 0.2 + i * 0.26, f = notas[i % notas.length] * (1 - Math.min(0.06, i * 0.0006)); // a corda acabando: desafina um pouquinho
      tom(o, tt, 'triangle', f, f, 0.16, 0.003, 0.35);
      if (i % 2 === 0) ruido(o, tt + 0.05, 0.12, 7000, 1, 0.22, 'highpass'); // pratinhos
    }
    return { parar() { parado = true; }, get parado() { return parado; } };
  }
  // transformacao: ossos estalando, a pele rasgando e um rosnado molhado
  function morph(pos) {
    const a = A(); if (!a) return; const o = saida(pos, 2.5, 1.1), t = agora(), ctx = J.audio.ctx;
    for (let i = 0; i < 22; i++) ruido(o, t + Math.random() * 0.7, 0.02 + Math.random() * 0.03, 900 + Math.random() * 2500, 3, 0.5, 'bandpass');
    const r = a.osc('sawtooth', 75), b = a.filtro('bandpass', 380, 3), g = ctx.createGain(), lfo = a.osc('sine', 23), lg = ctx.createGain(); lg.gain.value = 25; lfo.connect(lg).connect(r.frequency);
    r.frequency.setValueAtTime(110, t + 0.2); r.frequency.exponentialRampToValueAtTime(55, t + 1.3); a.env(g, t + 0.2, 0.7, 0.1, 1.1); r.connect(b).connect(g).connect(o); r.start(t + 0.2); lfo.start(t + 0.2); r.stop(t + 1.5); lfo.stop(t + 1.5);
    if (a.tem('rosnado')) a.tocar('rosnado', o, 0.9, {});
  }
  // mordida
  function mordida(pos) { const o = saida(pos, 2, 1.2), t = agora(); ruido(o, t, 0.12, 700, 0.8, 1.4, 'lowpass'); for (let i = 0; i < 6; i++) ruido(o, t + 0.03 + i * 0.03, 0.03, 1600 + Math.random() * 900, 3, 0.6, 'bandpass'); }
  // passos de crianca (o falso Davi andando): mais leves e rapidos
  function passoLeve(pos) { const o = saida(pos, 1.5, 1.6), t = agora(); ruido(o, t, 0.08, 900, 0.7, 0.3, 'lowpass'); tom(o, t, 'sine', 110, 50, 0.12, 0.003, 0.08); }
  // pisando nos cacos de vidro da entrada: estalos finos e o vidro arranhando o piso
  function cacos(pos, forca) {
    const o = saida(pos, 2.5, 1.1), t = agora(), F = forca || 1;
    ruido(o, t, 0.06, 500, 0.7, 0.35 * F, 'lowpass');
    for (let i = 0; i < 8; i++) ruido(o, t + i * 0.016 + Math.random() * 0.025, 0.025, 4200 + Math.random() * 3800, 5, 0.42 * F * (1 - i / 10), 'bandpass');
    ruido(o, t + 0.05, 0.16, 2400, 1.5, 0.12 * F, 'bandpass');
  }
  return J.audio.rotear({ chute, trinca, alavanca, energia, escadaPartida, escadaLaco, grade, grita, alarme, chaveGiro, radio, macaco, morph, mordida, passoLeve, cacos }, { monstro: 'grita morph mordida', radio: 'radio alarme', passos: 'passoLeve cacos' }); // (o resto sai em 'objetos')
})();
