// parte2/radio.js — conversas (radio, telefone e cara a cara, com escolhas), o radio da cabine com chamadas
// recebidas e transmissoes que ligam sozinhas, e o toca-fitas com as gravacoes de Michael (legendadas e repetiveis).
(function (P) {
  const el = (...a) => P.ui.el(...a);
  // ---------------------------------------------------------------- dialogo
  // roteiro: [[quem, idFala], ['escolha', [[texto, roteiro], ...]], ['acao', fn], ['pausa', seg]]
  // quem: 'ethan' fala normal; os outros usam o meio da conversa (o.meio: 'radio' | 'tel' | 'perto') e o ator (o.atores[quem])
  P.dialogo = {
    ativo: false,
    async rodar(rot, o) {
      o = o || {}; P.dialogo.ativo = true; P.ui.conversa(true);
      try { await passos(rot, o); } finally { P.dialogo.ativo = false; P.ui.conversa(false); P.ui.legenda(null); }
    }
  };
  async function passos(rot, o) {
    for (const p of rot) {
      if (P.dialogo.cancelar) return;
      if (p[0] === 'escolha') { const i = await P.ui.escolher(p[1].map(x => x[0])); await passos(p[1][i][1] || [], o); }
      else if (p[0] === 'acao') { const r = p[1](); if (r && r.then) await r; }
      else if (p[0] === 'pausa') await new Promise(r => setTimeout(r, p[1] * 1000));
      else {
        const quem = p[0], id = p[1], eu = quem === 'ethan';
        const ator = o.atores && o.atores[quem];
        const meio = eu ? (o.meioEu || null) : o.meio;
        await P.voz.falar(id, { radio: meio === 'radio', tel: meio === 'tel', vol: o.vol, pos: meio === 'radio' ? P.moveis.radio.pos : (ator ? ator.g.position.clone().setY(ator.g.position.y + 1.6) : null), ator });
        if (meio === 'radio' && !eu) P.audio.tocar('radio_bip', { pos: P.moveis.radio.pos, vol: 0.5 }) || P.audio.bip(1400, 0.08, 0.04, 'sine');
        await new Promise(r => setTimeout(r, 220));
      }
    }
  }

  // ---------------------------------------------------------------- radio da cabine
  const R = P.radio = { pendente: null, canal: 4, aberto: false };
  let painel = null, piscaT = 0, chamadaLaco = null;
  function desenharVisor(txt2, sinal) {
    const d = P.moveis.radio.disp, g = d.g, w = d.c.width, h = d.c.height;
    g.fillStyle = '#1a2a10'; g.fillRect(0, 0, w, h);
    if (P.estado.energia === false) { d.t.needsUpdate = true; return; }
    g.fillStyle = '#9aff5a'; g.font = 'bold 34px monospace'; g.fillText((R.canal === 2 ? 'CH2 ' : 'CH4 ') + (R.canal === 2 ? '151.940' : '154.280'), 8, 38);
    g.font = '18px monospace'; g.fillText(txt2 || 'PRONTO', 8, 68);
    for (let i = 0; i < 8; i++) { g.fillStyle = i < (sinal || 0) ? '#9aff5a' : '#2a3a20'; g.fillRect(170 + i * 10, 52, 7, 18); }
    d.t.needsUpdate = true;
  }
  R.desenhar = desenharVisor;
  R.atualizar = (dt, t) => {
    piscaT += dt;
    const rd = P.moveis.radio; if (!rd) return;
    if (R.pendente) { const on = Math.sin(piscaT * 8) > 0; rd.ledRx.material.color.set(on ? 0x30ff30 : 0x002200); if (Math.floor(piscaT * 2) !== R._ultPisca) { R._ultPisca = Math.floor(piscaT * 2); desenharVisor(on ? 'CHAMADA' : '', 4 + Math.floor(Math.random() * 3)); } }
  };
  // chamada recebida: o radio chama ate o jogador atender (E no radio)
  R.chamar = function (rot, o) {
    o = o || {};
    return new Promise(res => {
      R.pendente = { rot, o, res };
      P.audio.tocar('radio_bip', { pos: P.moveis.radio.pos, vol: 0.8 });
      if (o.abertura) P.voz.tocar(o.abertura, { radio: true, pos: P.moveis.radio.pos });
      if (chamadaLaco) chamadaLaco.parar(0.1);
      chamadaLaco = P.audio.laco('radio_chiado', { pos: P.moveis.radio.pos, vol: 0.25, canal: 'sfx', subida: 0.3, ref: 1.2 });
      R._lembrar = setInterval(() => { if (!R.pendente) return; P.audio.tocar('radio_bip', { pos: P.moveis.radio.pos, vol: 0.7 }); if (o.lembrete && !P.jog.naCabine()) P.ui.legenda('Rádio', P.FALAS[o.lembrete] ? P.FALAS[o.lembrete][1] : '…', { radio: true, dur: 3 }); }, 9000);
    });
  };
  R.abrir = async function (remoto) {
    if (R.aberto) return;
    if (remoto && !R.pendente) return; // outro jogador atendeu e a minha chamada ainda nao existe
    if (P.estado.energia === false) { P.ui.pensar('Sem energia, o rádio não liga.'); return; }
    if (R.pendente) {
      if (!remoto && P.rede && P.rede.ativa) P.rede.avisar({ t: 'p2radio' }); // em grupo, todo mundo ouve a conversa
      const p = R.pendente; R.pendente = null; clearInterval(R._lembrar);
      if (chamadaLaco) { chamadaLaco.parar(0.3); chamadaLaco = null; }
      P.moveis.radio.ledRx.material.color.set(0x002200);
      R.aberto = true; abrirPainel('CANAL 4 — ' + (p.o.nome || 'Central'));
      P.audio.tocar('radio_ptt', { pos: P.moveis.radio.pos, vol: 0.6 });
      desenharVisor('EM LINHA', 6);
      await P.dialogo.rodar(p.rot, { meio: 'radio', meioEu: null });
      desenharVisor('PRONTO', 2); fecharPainel(); R.aberto = false; p.res();
      return;
    }
    if (P.historia && P.historia.aoRadio && P.historia.aoRadio() === true) return;
    // ninguem responde
    R.aberto = true; abrirPainel('CANAL 4 — Central');
    desenharVisor('TX...', 3); P.audio.tocar('radio_ptt', { pos: P.moveis.radio.pos, vol: 0.6 });
    const id = P.estado.flags.chamouVazio ? null : 'e_chama_central'; P.estado.flags.chamouVazio = true;
    if (id) await P.voz.falar(id); else await new Promise(r => setTimeout(r, 600));
    const ch = P.audio.tocar('radio_chiado', { pos: P.moveis.radio.pos, vol: 0.3 });
    await new Promise(r => setTimeout(r, 2200)); if (ch) ch.parar(0.3);
    P.ui.pensar('Ninguém responde. Só chiado.');
    desenharVisor('PRONTO', 1); fecharPainel(); R.aberto = false;
  };
  // transmissao que chega sozinha (voz com muito chiado, o radio acende)
  R.sozinho = async function (id, o) {
    o = o || {}; const pos = P.moveis.radio.pos;
    R.canal = o.canal || 2; desenharVisor('RX ??', 7);
    P.moveis.radio.ledRx.material.color.set(0x30ff30);
    const ch = P.audio.tocar('radio_chiado', { pos, vol: 0.55, loop: true, canal: 'sfx', ref: 2 });
    P.audio.tocar('radio_estalo', { pos, vol: 0.8 });
    await new Promise(r => setTimeout(r, (o.antes || 1.2) * 1000));
    await P.voz.falar(id, { radio: true, pos, semLegenda: o.semLegenda });
    await new Promise(r => setTimeout(r, (o.depois || 1.0) * 1000));
    if (ch) ch.parar(0.6);
    P.moveis.radio.ledRx.material.color.set(0x002200); R.canal = 4; desenharVisor('PRONTO', 0);
  };
  // volta ao menu no meio de uma chamada: limpa tudo
  R.cancelar = function () {
    R.pendente = null; clearInterval(R._lembrar); if (chamadaLaco) { chamadaLaco.parar(0.1); chamadaLaco = null; }
    fecharPainel(); R.aberto = false; R.canal = 4;
    if (P.moveis.radio) { P.moveis.radio.ledRx.material.color.set(0x002200); desenharVisor('PRONTO', 0); }
  };
  function abrirPainel(txt) {
    painel = el('div', 'escolhas'); painel.style.cssText = 'bottom:auto;top:16%;pointer-events:none;min-width:0';
    const b = el('div'); b.style.cssText = 'font:600 12px system-ui;letter-spacing:.25em;color:#8fc0a0;text-align:center;text-transform:uppercase;text-shadow:0 1px 3px #000';
    b.textContent = '◉ ' + txt; painel.appendChild(b); P.ui.ui.camada.appendChild(painel);
  }
  function fecharPainel() { if (painel) { painel.remove(); painel = null; } }

  // ---------------------------------------------------------------- telefone (ligacao)
  P.tel = {
    async ligacao(de, rot, o) {
      o = o || {};
      const toque = P.tel._toque = P.audio.tocar('celular_toque', { vol: 0.7, loop: true }) || bipToque();
      P.ui.aviso(de + ' está ligando  —  [Q] atender', 'Celular', 30);
      await new Promise(res => { P.tel._atender = res; });
      if (toque) toque.parar(0.1); P.tel._toque = null;
      P.ui.aviso('Em ligação com ' + de, 'Celular', 3);
      await P.dialogo.rodar(rot, { meio: 'tel', meioEu: null });
      P.audio.bip(500, 0.15, 0.05, 'sine');
    },
    cancelar() { P.tel._atender = null; if (P.tel._toque) { P.tel._toque.parar(0.1); P.tel._toque = null; } },
    atender(remoto) { if (P.tel._atender) { if (!remoto && P.rede && P.rede.ativa) P.rede.avisar({ t: 'p2tel' }); const r = P.tel._atender; P.tel._atender = null; r(); return true; } return false; }
  };

  // toque sintetizado (se o arquivo do toque nao existir)
  function bipToque() {
    const id = setInterval(() => { if (!P.tel._atender) { clearInterval(id); return; } [0, 180, 360].forEach(t => setTimeout(() => P.audio.bip(1350, 0.12, 0.07, 'square'), t)); }, 1800);
    return { parar() { clearInterval(id); } };
  }
  // ---------------------------------------------------------------- toca-fitas
  P.FITAS = P.FITAS || {};
  const F = P.fitas = { tocando: null };
  let caixa = null;
  F.abrir = function () {
    const minhas = P.inv.lista.filter(id => P.FITAS[id]);
    if (!minhas.length) { P.ui.pensar('Um toca-fitas portátil. Sem nenhuma fita dentro.'); return; }
    const box = el('div', 'inv'); box.style.position = 'relative'; box.appendChild(el('h3', '', 'Toca-fitas'));
    const grade = el('div', 'grade'), info = el('div', 'info'); box.append(grade, info);
    minhas.forEach((id, i) => {
      const f = P.FITAS[id], d = el('div', 'item'); d.append(el('i', '', '▭'), document.createTextNode(f.nome));
      d.onclick = () => { grade.querySelectorAll('.item').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); mostrar(id); };
      grade.appendChild(d); if (i === minhas.length - 1) { d.classList.add('sel'); mostrar(id); }
    });
    function mostrar(id) {
      const f = P.FITAS[id]; info.innerHTML = ''; info.append(el('b', '', f.nome), document.createTextNode(f.etiqueta || ''));
      const ouvida = (P.estado.flags.fitasOuvidas || []).includes(id);
      if (ouvida) info.appendChild(el('em', '', 'Você já ouviu esta fita.'));
      const b = el('button', 'p2b', '▶  Tocar'); b.onclick = () => { P.ui.fecharModal(); F.tocar(id); }; info.appendChild(b);
      if (F.tocando) { const s = el('button', 'p2b', '■  Parar'); s.style.marginLeft = '8px'; s.onclick = () => { F.parar(); P.ui.fecharModal(); }; info.appendChild(s); }
    }
    const f = el('div', 'fechar', 'FECHAR  [E]'); f.style.color = '#a89a78'; f.onclick = () => P.ui.fecharModal(); box.appendChild(f);
    P.ui.abrirModal(box);
  };
  F.tocar = function (id, remoto) {
    if (!remoto && P.rede && P.rede.ativa) P.rede.avisar({ t: 'p2fita', id });
    F.parar(false, true);
    const f = P.FITAS[id], TF = P.moveis.tocaFitas, pos = TF.pos;
    P.audio.tocar('fita_play', { pos, vol: 0.8 }) || P.audio.tocar('fita', { pos, vol: 0.6 });
    TF.tocando = true;
    const sess = F.tocando = { id, timers: [], som: null };
    const comecar = b => {
      if (F.tocando !== sess) return;
      const dur = b ? b.duration : f.trechos.reduce((a, t) => Math.max(a, t[0] + t[2].length * 0.07), 0) + 1;
      if (b) sess.som = P.audio.tocar('voz/fita_' + id, { pos, vol: 1, canal: 'voz', ref: 1.4, roll: 1.1 });
      sess.chiado = P.audio.tocar('fita_chiado', { pos, vol: 0.25, loop: true, canal: 'sfx', ate: dur + 0.5 });
      const tempos = (P.p2info && P.p2info.fitas && P.p2info.fitas[id]) || null;
      f.trechos.forEach((tr, i) => {
        const t0 = tempos ? tempos[i][0] : tr[0], t1 = tempos ? tempos[i][1] : t0 + tr[2].length * 0.07;
        sess.timers.push(setTimeout(() => { if (F.tocando === sess) P.ui.legenda(tr[1], tr[2], { forcar: true }); }, t0 * 1000));
        sess.timers.push(setTimeout(() => { if (F.tocando === sess) P.ui.legenda(null); }, (t1 + 0.4) * 1000));
      });
      sess.timers.push(setTimeout(() => { if (F.tocando !== sess) return; F.parar(true); const o = P.estado.flags.fitasOuvidas = P.estado.flags.fitasOuvidas || []; if (!o.includes(id)) o.push(id); if (P.historia && P.historia.aoFita) P.historia.aoFita(id); }, (dur + 0.6) * 1000));
    };
    P.audio.carregar('voz/fita_' + id).then(b => setTimeout(() => comecar(b), 500));
  };
  F.parar = function (fim, remoto) {
    const s = F.tocando; if (!s) return; if (!fim && !remoto && P.rede && P.rede.ativa) P.rede.avisar({ t: 'p2fitaparar' }); F.tocando = null; s.timers.forEach(clearTimeout);
    if (s.som) s.som.parar(0.1); if (s.chiado) s.chiado.parar(0.1);
    P.moveis.tocaFitas.tocando = false; P.ui.legenda(null);
    P.audio.tocar('fita_stop', { pos: P.moveis.tocaFitas.pos, vol: 0.7 }) || P.audio.tocar('fita', { pos: P.moveis.tocaFitas.pos, vol: 0.5 });
  };
})(J.p2);
