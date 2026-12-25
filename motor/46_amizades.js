// amizades.js — amizades fora da partida: lista, conversa, chamada de voz, convites, sustos, presentes e ajustes.
// Cada jogador tem um CODIGO fixo (o ID do perfil). A barra fica do lado esquerdo; tocar num amigo abre a ficha dele ao lado.
// Tudo vai direto de um aparelho para o outro (PeerJS); versoes antigas do jogo ignoram as mensagens que nao conhecem.
window.J = window.J || {};
J.amigos = (() => {
  const PREFIXO = 'o-ouvinte-amigo-', MAX = 4, MAXAM = 40, LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const C = () => J.cfg.d, $ = id => document.getElementById(id), agora = () => Date.now(), num = (v, a, b) => Math.max(a, Math.min(b, +v || 0));
  let peer = null, pronto = false, conectando = false, tentativas = 0, naChamada = false, pausada = false, mudo = false, surdo = false, visivel = false, inicioCh = 0, ligadoEm = 0;
  const cons = new Map();           // id -> conexao de dados (aberta)
  const membros = new Map();        // id -> { nome, call, voz, mudo, fala }  (quem esta na chamada comigo)
  const convites = new Map();       // id -> { nome, membros }  (me chamaram)
  const chamando = new Map();       // id -> hora   (eu chamei e espero resposta)
  const chamadasEspera = new Map(); // id -> chamada que chegou antes da mensagem
  const status = new Map();         // id -> 'on' | 'off' | '?'
  const est = new Map();            // id -> { s, f, a, cod, inf }  (o que o amigo contou: situacao, frase, o que esta fazendo, sala, progresso)
  const ultOn = new Map(), naoLidas = new Map(), digita = new Map(), freio = new Map(); let stream = null, medidorEu = null, msgTopo = '', msgT = 0;

  // ---------- dados guardados ----------
  const AZ0 = { st: 'on', frase: '', mostra: 1, entrar: 1, prog: 1, pedidos: 1, sustos: 'todos', avOn: 1, avMsg: 1, som: 1, visto: 1, ordem: 'on' };
  const az = () => { const d = C(); if (!d.amz || typeof d.amz !== 'object') d.amz = {}; for (const k in AZ0) if (d.amz[k] === undefined) d.amz[k] = AZ0[k]; return d.amz; };
  const fila = k => { const d = C(); if (!Array.isArray(d[k])) d[k] = []; return d[k]; };
  const lista = () => fila('amigos'), pedidos = () => fila('amPedidos'), bloq = () => fila('amBloq'), recentes = () => fila('amRec');
  const salvar = () => J.cfg.salvar();
  function meuCodigo() {
    const pf = C().perfil, cp = pf && pf.id && String(pf.id).replace(/^OUV-/, ''); if (cp && /^[A-Z0-9]{4,8}$/.test(cp)) { if (C().amigoCodigo !== cp) { C().amigoCodigo = cp; salvar(); } return cp; }
    if (!C().amigoCodigo) { let s = ''; for (let i = 0; i < 6; i++) s += LETRAS[Math.floor(Math.random() * LETRAS.length)]; C().amigoCodigo = s; salvar(); }
    return C().amigoCodigo;
  }
  const idDe = cod => PREFIXO + String(cod).toLowerCase(), codDe = id => String(id).slice(PREFIXO.length).toUpperCase(), meuId = () => idDe(meuCodigo()), okCod = c => /^[A-Z0-9]{4,8}$/.test(c);
  const limpa = (t, n) => String(t === undefined || t === null ? '' : t).replace(/[<>]/g, '').trim().slice(0, n), limpaNome = n => limpa(n, 14) || 'Amigo';
  const amigo = id => lista().find(x => idDe(x.codigo) === id), bloqueado = id => bloq().some(b => idDe(b.codigo) === id);
  const nomeDe = id => { const a = amigo(id), m = membros.get(id); return (a && (a.ap || a.nome)) || (m && m.nome) || ('Amigo ' + codDe(id)); };
  const meuNome = () => limpaNome(C().nome || 'Jogador'), meuAv = () => (C().perfil && C().perfil.avatar) || 0, minhaFoto = () => J.okFoto((C().perfil || {}).foto);
  const tocar = n => { if (!az().som) return; J.audio.iniciar(); J.audio.som(n); };
  function aviso(t) { msgTopo = t || ''; clearTimeout(msgT); const p = $('apMsg'); if (p) p.textContent = msgTopo; if (t) msgT = setTimeout(() => aviso(''), 6000); if (t && !visivel && J.legenda) J.legenda('[' + t + ']'); }
  function salvarAmigo(id, nome, mais) {
    const cod = codDe(id); if (!okCod(cod) || id === meuId()) return null; let a = amigo(id);
    if (!a) { if (lista().length >= MAXAM) return null; a = { codigo: cod, nome: '', des: agora() }; lista().push(a); }
    if (nome) a.nome = nome; Object.assign(a, mais || {}); salvar(); return a;
  }
  const ha = t => { if (!t) return ''; const s = (agora() - t) / 1000, d = Math.floor(s / 86400); return s < 90 ? 'agora há pouco' : s < 3600 ? 'há ' + Math.round(s / 60) + ' min' : s < 86400 ? 'há ' + Math.round(s / 3600) + ' h' : d === 1 ? 'ontem' : d < 30 ? 'há ' + d + ' dias' : 'em ' + new Date(t).toLocaleDateString('pt-BR'); };

  // ---------- a minha situacao ----------
  const progresso = () => { const d = C(), FI = J.FITAS || {}, FO = J.FOTOS || {}, col = d.colecao || [], n = (J.HISTORIA || []).length || 4; let t3 = 0; try { t3 = parseInt(localStorage.getItem('ouvinte_parte2_max') || '0', 10) || 0; } catch (e) { /* sem armazenamento */ } return { h: num((d.capitulo | 0) - 1, 0, n), t2: num((d.t2cap | 0) - 1, 0, 4), t3: num(t3, 0, 9), fi: col.filter(i => FI[i]).length, fo: col.filter(i => FO[i]).length, bi: (d.bilhetes || []).length, it: (d.itens || []).length }; };
  function atividade() {
    const t = document.body.dataset.tela, S = J.partida && J.partida._S, p2 = document.body.classList.contains('naParte2') || (J.p2 && J.p2.jogo && J.p2.jogo.ativo);
    if (p2) return 'Na torre'; if (J.partida && J.partida.ativo && S) { const c = S.capitulo && J.capDados(S.capitulo); return c ? 'Jogando: ' + String(c.titulo).split(': ').pop() : 'Sobrevivendo na casa'; }
    return t === 'loja' ? 'Na loja' : t === 'lobby' ? 'Na sala, esperando' : t === 'historia' ? 'Escolhendo o capítulo' : 'No menu';
  }
  const minhaSala = () => (J.rede && J.rede.codigo && document.body.dataset.tela === 'lobby') ? J.rede.codigo : '';
  let foraT = 0; document.addEventListener('visibilitychange', () => { foraT = document.hidden ? agora() : 0; contar(); });
  const meuSt = () => { const s = az().st; return s === 'on' && foraT && agora() - foraT > 45000 ? 'aus' : s; };
  let ultimoEst = '';
  function meuEstado() { const z = az(), s = meuSt(); return s === 'inv' ? { t: 'estado', s } : { t: 'estado', s, f: z.frase, a: z.mostra ? atividade() : '', cod: z.entrar ? minhaSala() : '', inf: z.prog ? progresso() : null }; }
  function contar(id) { // manda para os amigos (ou para um so) quando muda alguma coisa
    const m = meuEstado(); if (id) { if (amigo(id)) mandar(id, m); return; } const k = JSON.stringify(m); if (k === ultimoEst) return; ultimoEst = k; for (const x of cons.keys()) if (amigo(x)) mandar(x, m);
  }
  setInterval(() => { if (pronto && cons.size) contar(); }, 4000);
  const ligado = id => { const c = cons.get(id); return !!(c && c.open); };
  const situacao = id => { if (!ligado(id)) return status.get(id) === '?' ? '?' : 'off'; const e = est.get(id); return !e ? 'on' : e.s === 'inv' ? 'off' : e.s; };
  const NOMEST = { on: 'Online', aus: 'Ausente', ocu: 'Ocupado', inv: 'Invisível', off: 'Offline', '?': 'Procurando…' };
  const online = id => { const s = situacao(id); return s !== 'off' && s !== '?'; };
  function linhaDe(id, a) { // a segunda linha: o que a pessoa esta fazendo
    if (membros.has(id)) return 'Na chamada com você'; if (chamando.has(id)) return 'Chamando…'; if ((digita.get(id) || 0) > agora()) return 'digitando…';
    const s = situacao(id), e = est.get(id) || {}; if (s === '?') return a && a.pend ? 'Pedido enviado' : NOMEST[s]; if (s === 'off') return a && a.pend ? 'Pedido enviado' : a && a.visto ? 'Visto ' + ha(a.visto) : 'Offline';
    return s === 'on' ? (e.a || 'Online') : NOMEST[s] + (e.a && s === 'ocu' ? ' · ' + e.a : '');
  }

  // ---------- conexao com o servidor ----------
  function ligar() {
    if (peer || typeof window.Peer !== 'function') { if (typeof window.Peer !== 'function') aviso('Sem internet: amizades indisponíveis.'); return; }
    C().amigosLigado = true; salvar(); conectando = true; desenhar();
    peer = new Peer(meuId(), { debug: 0 });
    peer.on('open', () => { pronto = true; conectando = false; tentativas = 0; ligadoEm = ligadoEm || agora(); desenhar(); verificarTodos(); });
    peer.on('connection', c => { if (bloqueado(c.peer)) { c.on('open', () => { try { c.close(); } catch (e) { /* ja fechou */ } }); return; } prepararCon(c); });
    peer.on('call', receberChamada);
    peer.on('disconnected', () => { pronto = false; desenhar(); setTimeout(() => { try { if (peer && !peer.destroyed) peer.reconnect(); } catch (e) { /* tenta na proxima */ } }, 2500); });
    peer.on('error', e => {
      const t = e && e.type;
      if (t === 'peer-unavailable') { const m = String(e.message || '').match(/o-ouvinte-amigo-[a-z0-9]+/); if (m) { status.set(m[0], 'off'); desenhar(); } return; }
      if (t === 'unavailable-id' || t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') {
        pronto = false; conectando = false; try { peer.destroy(); } catch (x) { /* ja caiu */ } peer = null;
        if (t === 'unavailable-id' && tentativas === 0) aviso('Seu código já está aberto em outra aba. Tentando de novo…');
        if (tentativas++ < 6) setTimeout(ligar, 4000 + tentativas * 2000); else aviso('Não deu para conectar as amizades. Verifique a internet.');
        desenhar();
      }
    });
  }
  function desligar() { sair(true); C().amigosLigado = false; salvar(); if (peer) { try { peer.destroy(); } catch (e) { /* ja caiu */ } } peer = null; pronto = conectando = false; cons.clear(); est.clear(); status.clear(); desenhar(); }
  const oi = id => ({ t: 'oi', v: 2, nome: meuNome(), av: meuAv(), foto: minhaFoto(), am: amigo(id) ? 1 : 0 });
  function mandar(id, m) { const c = cons.get(id); if (!c || !c.open) return false; try { c.send(m); return true; } catch (e) { return false; } }
  function prepararCon(c) {
    c.on('open', () => { cons.set(c.peer, c); status.set(c.peer, 'on'); try { c.send(oi(c.peer)); } catch (e) { /* caiu */ } contar(c.peer); setTimeout(() => entregar(c.peer), 700); desenhar(); });
    c.on('data', m => { if (!bloqueado(c.peer)) receber(c.peer, m); });
    c.on('close', () => { if (cons.get(c.peer) !== c) return; cons.delete(c.peer); status.set(c.peer, 'off'); const a = amigo(c.peer), e = est.get(c.peer); if (a && !(e && e.s === 'inv')) { a.visto = agora(); salvar(); } est.delete(c.peer); digita.delete(c.peer); if (membros.has(c.peer)) { removerMembro(c.peer); fimSeVazia(); } desenhar(); });
    c.on('error', () => {});
  }
  function conectar(id) {
    return new Promise((ok, falha) => {
      const v = cons.get(id); if (v && v.open) return ok(v);
      if (!pronto || !peer) return falha('offline');
      let c; try { c = peer.connect(id, { reliable: true, serialization: 'json' }); } catch (e) { return falha('erro'); }
      if (!c) return falha('erro');
      const timer = setTimeout(() => { falha('offline'); try { c.close(); } catch (e) { /* nem abriu */ } }, 9000);
      c.on('open', () => { clearTimeout(timer); ok(c); });
      prepararCon(c);
    });
  }
  function verificarTodos() { for (const a of lista()) { const id = idDe(a.codigo); if (!ligado(id)) { status.set(id, '?'); conectar(id).catch(() => { status.set(id, 'off'); desenhar(); }); } } desenhar(); }
  setInterval(() => { if (pronto && visivel) for (const a of lista()) { const id = idDe(a.codigo); if (!ligado(id)) conectar(id).catch(() => { if (status.get(id) === '?') { status.set(id, 'off'); desenhar(); } }); } }, 20000);

  // ---------- mensagens que chegam ----------
  const demais = (de, k, n, ms) => { const c = de + k, l = (freio.get(c) || []).filter(t => agora() - t < ms); if (l.length >= n) return true; l.push(agora()); freio.set(c, l); return false; };
  const okInf = i => { if (!i || typeof i !== 'object') return null; const o = {}; for (const k of ['h', 't2', 't3', 'fi', 'fo', 'bi', 'it']) o[k] = num(i[k], 0, 999) | 0; return o; };
  function receber(de, m) {
    if (!m || typeof m !== 'object') return; status.set(de, 'on'); const a = amigo(de), t = m.t;
    if (t === 'oi') {
      const nome = limpaNome(m.nome), av = num(m.av, 0, 11) | 0, foto = J.okFoto(m.foto);
      if (a) { const aceitou = a.pend && m.am === 1; if (m.nome) a.nome = nome; a.av = av; a.foto = foto; a.visto = agora(); if (m.am !== undefined) a.pend = m.am ? 0 : 1; salvar(); if (aceitou) { tocar('pegar'); cartao('ok' + de, { av: a, txt: ['', nomeDe(de), ' aceitou a sua amizade'], seg: 7 }); } else if (agora() - ligadoEm > 15000 && agora() - (ultOn.get(de) || 0) > 6e5 && az().avOn && !a.mudo && visivel) cartao('on' + de, { av: a, txt: ['', nomeDe(de), ' está online'], seg: 4, toque: () => abrirFicha({ t: 'perfil', id: de }) }); ultOn.set(de, agora()); }
      else if (az().pedidos && okCod(codDe(de)) && lista().length < MAXAM && !demais(de, 'oi', 6, 60000)) { const l = pedidos(), p = l.find(x => idDe(x.codigo) === de), novo = !p; if (p) Object.assign(p, { nome, av, foto }); else { l.unshift({ codigo: codDe(de), nome, av, foto, h: agora() }); l.splice(20); } salvar(); if (novo) { tocar('chamada'); cartaoPedido(de); } }
    }
    else if (t === 'estado') { if (a) est.set(de, { s: ['on', 'aus', 'ocu', 'inv'].includes(m.s) ? m.s : 'on', f: limpa(m.f, 40), a: limpa(m.a, 40), cod: String(m.cod || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5), inf: okInf(m.inf) || (est.get(de) || {}).inf || null }); }
    else if (t === 'convite') {
      if (membros.has(de) || demais(de, 'conv', 4, 60000)) return;
      convites.set(de, { nome: limpaNome(m.nome), membros: (Array.isArray(m.membros) ? m.membros : []).slice(0, MAX).map(String).filter(x => x.startsWith(PREFIXO)) });
      J.audio.iniciar(); J.audio.som('chamada'); cartaoLigacao(de); if (J.legenda && !visivel) J.legenda('[' + limpaNome(m.nome) + ' está te chamando: abra o menu (Esc) para atender]');
    }
    else if (t === 'chat') { if (!a || demais(de, 'chat', 12, 6000)) return; const tx = limpa(m.txt, 200), s = FIG[m.s] ? m.s : 0; if (!tx && !s) return; digita.delete(de); chegouMsg(de, a, { t: tx, s, i: limpa(m.i, 12) }); }
    else if (t === 'visto') { if (a) { let mudou = 0; for (const x of hist(a.codigo)) if (x.e && !x.p && !x.v) { x.v = 1; mudou = 1; } if (mudou) salvar(); } }
    else if (t === 'dig') { if (a) { digita.set(de, agora() + 3500); setTimeout(desenhar, 3600); } }
    else if (t === 'susto') { if (!a) return; const z = az().sustos; if (a.semSusto || z === 'nao' || z === 'fav' && !a.fav || demais(de, 'sus', 1, 25000)) { mandar(de, { t: 'sustoNao' }); return; } if (visivel) { tomarSusto(num(m.k, 0, SUSTOS.length - 1) | 0, nomeDe(de)); mandar(de, { t: 'sustoOk' }); } else mandar(de, { t: 'sustoNao', jogando: 1 }); }
    else if (t === 'sustoOk') { if (a) { aviso(nomeDe(de) + ' levou o susto!'); tocar('grito'); } }
    else if (t === 'sustoNao') { if (a) aviso(m.jogando ? nomeDe(de) + ' está no meio de uma partida.' : nomeDe(de) + ' não quer sustos agora.'); }
    else if (t === 'presente') { const q = PRES.includes(+m.q) ? +m.q : 0, i = limpa(m.i, 14); if (!a || !q || !i) return; const d = dia(); if (!d.vi.includes(i)) { if (d.r + q > 500) { mandar(de, { t: 'presenteNao', i }); return; } d.r += q; d.vi.push(i); J.cfg.ganhar(q); if (J.atualizarMoedas) J.atualizarMoedas(); tocar('moeda'); chegouMsg(de, a, { t: '', g: q }, 1); cartao('pre' + de, { av: a, txt: ['', nomeDe(de), ' te mandou ' + q + ' moedas'], seg: 8 }); } mandar(de, { t: 'presenteOk', i }); }
    else if (t === 'presenteOk' || t === 'presenteNao') { const p = presEsp.get(limpa(m.i, 14)); if (!p || p.id !== de) return; presEsp.delete(limpa(m.i, 14)); clearTimeout(p.tm); if (t === 'presenteOk') { guardarMsg(de, { e: 1, t: '', g: p.q }); tocar('moeda'); aviso(nomeDe(de) + ' recebeu ' + p.q + ' moedas.'); } else { devolver(p.q); aviso(nomeDe(de) + ' já recebeu presentes demais hoje. As moedas voltaram.'); } }
    else if (t === 'sala') { const cd = String(m.cod || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); if (cd.length === 5 && a && !demais(de, 'sala', 4, 60000)) { const n = nomeDe(de); if (J.legenda && !visivel) J.legenda('[' + n + ' te convidou para a sala ' + cd + ']'); J.audio.iniciar(); J.audio.som('chamada'); cartao('sala' + de, { av: a, txt: ['', n, ' te convidou para jogar'], seg: 45, forte: ['Entrar', () => entrarNaSala(cd)], outro: ['Agora não'] }); } }
    else if (t === 'pedeSala') { if (a && !demais(de, 'ps', 3, 60000)) { tocar('chamada'); cartao('ps' + de, { av: a, txt: ['', nomeDe(de), ' quer jogar com você'], seg: 45, forte: ['Convidar', () => convidarJogar(de)], outro: ['Agora não'] }); } }
    else if (t === 'cancelou') { convites.delete(de); tirarCartao('lig' + de); }
    else if (t === 'aceito') { if (!chamando.has(de)) return; chamando.delete(de); adicionarMembro(de, limpaNome(m.nome)); aviso(limpaNome(m.nome) + ' entrou na chamada.'); J.audio.som('pegar'); }
    else if (t === 'recusou') { if (chamando.delete(de)) { aviso(nomeDe(de) + ' não pode atender agora.'); fimSeVazia(); } }
    else if (t === 'entrar') { if (naChamada && membros.size < MAX - 1) adicionarMembro(de, limpaNome(m.nome)); }
    else if (t === 'saiu') { if (membros.has(de)) { aviso(nomeDe(de) + ' saiu da chamada.'); removerMembro(de); fimSeVazia(); } }
    else if (t === 'mudo') { const f = membros.get(de); if (f) f.mudo = !!m.v; }
    desenhar();
  }

  // ---------- voz ----------
  function streamChamada() {
    if (stream) return stream;
    if (J.audio.stream) { stream = J.audio.stream.clone(); }
    else { const ctx = J.audio.iniciar(), d = ctx.createMediaStreamDestination(); stream = d.stream; }
    stream.getAudioTracks().forEach(t => t.enabled = !mudo && !pausada);
    medidorEu = J.audio.stream ? J.audio.medidorStream(stream) : null;
    return stream;
  }
  async function garantirMic() {
    J.audio.iniciar();
    if (J.audio.stream) return true;
    try { await J.audio.ativarMic(C().micId); C().micAtivo = true; salvar(); return true; }
    catch (e) { aviso('Sem microfone: você só vai ouvir. (No celular, abra pelo site https.)'); return false; }
  }
  const somVoz = () => (pausada || surdo ? 0 : 1);
  function ligarPara(id) { if (!peer) return; try { const call = peer.call(id, streamChamada(), { metadata: { festa: 1 } }); if (call) prepararCall(id, call); } catch (e) { /* sem voz */ } }
  function receberChamada(call) {
    const id = call.peer;
    if (membros.has(id)) { call.answer(streamChamada()); prepararCall(id, call); return; }
    chamadasEspera.set(id, call); // chegou antes do "entrar": espera um pouco
    setTimeout(() => { if (chamadasEspera.get(id) === call) { chamadasEspera.delete(id); try { call.close(); } catch (e) { /* ja fechou */ } } }, 9000);
  }
  function prepararCall(id, call) {
    const f = membros.get(id); if (!f) { try { call.close(); } catch (e) { /* ja fechou */ } return; }
    if (f.call && f.call !== call) { try { f.call.close(); } catch (e) { /* ja fechou */ } if (f.voz) { f.voz.parar(); f.voz = null; } }
    f.call = call;
    call.on('stream', s => { const ff = membros.get(id); if (!ff || ff.voz) return; ff.voz = J.audio.vozFesta(s, () => ff.nome); ff.voz.vol(somVoz()); desenhar(); });
    call.on('close', () => { const ff = membros.get(id); if (ff && ff.call === call) { if (ff.voz) ff.voz.parar(); ff.voz = null; ff.call = null; desenhar(); } });
    call.on('error', () => {});
  }
  function adicionarMembro(id, nome) {
    naChamada = true; if (!inicioCh) inicioCh = agora();
    if (!membros.has(id)) membros.set(id, { nome: nome || nomeDe(id), call: null, voz: null, mudo: false, fala: 0 });
    else if (nome) membros.get(id).nome = nome;
    if (amigo(id)) salvarAmigo(id, nome);
    const esp = chamadasEspera.get(id); if (esp) { chamadasEspera.delete(id); esp.answer(streamChamada()); prepararCall(id, esp); }
    desenhar();
  }
  function removerMembro(id) {
    const f = membros.get(id); if (!f) return;
    if (f.call) try { f.call.close(); } catch (e) { /* ja fechou */ } if (f.voz) f.voz.parar();
    membros.delete(id); desenhar();
  }
  const soltarMic = () => { inicioCh = 0; surdo = false; if (stream) { stream.getTracks().forEach(t => { try { t.stop(); } catch (e) { /* ja parou */ } }); stream = null; medidorEu = null; } if (pag && pag.t === 'chamada') pag = null; };
  function fimSeVazia() { if (membros.size || chamando.size) return; if (naChamada) { naChamada = false; soltarMic(); } desenhar(); }
  async function chamar(id) {
    if (membros.has(id)) return;
    if (membros.size + chamando.size >= MAX - 1) { aviso('A chamada já está cheia (4 pessoas).'); return; }
    await garantirMic(); aviso('Chamando ' + nomeDe(id) + '…');
    try {
      const c = await conectar(id);
      chamando.set(id, agora()); naChamada = true; streamChamada();
      c.send({ t: 'convite', nome: meuNome(), membros: [meuId(), ...membros.keys()] });
      setTimeout(() => { if (chamando.has(id)) { chamando.delete(id); try { c.send({ t: 'cancelou' }); } catch (e) { /* caiu */ } aviso(nomeDe(id) + ' não atendeu.'); fimSeVazia(); } }, 30000);
    } catch (e) { status.set(id, 'off'); aviso(nomeDe(id) + ' não está online agora (precisa estar com o jogo aberto).'); fimSeVazia(); }
    desenhar();
  }
  async function aceitar(id) {
    const cv = convites.get(id); if (!cv) return; convites.delete(id); tirarCartao('lig' + id);
    await garantirMic(); if (naChamada) sair(true);
    naChamada = true; streamChamada();
    for (const x of [id, ...cv.membros.filter(y => y !== id && y !== meuId())].slice(0, MAX - 1)) {
      try { const c = await conectar(x); adicionarMembro(x, x === id ? cv.nome : null); c.send(x === id ? { t: 'aceito', nome: meuNome() } : { t: 'entrar', nome: meuNome() }); ligarPara(x); /* quem entra liga para todo mundo */ } catch (e) { /* essa pessoa caiu */ }
    }
    aviso(membros.size ? 'Você está na chamada.' : 'Não deu para entrar na chamada.'); fimSeVazia(); desenhar();
  }
  function recusar(id) { mandar(id, { t: 'recusou' }); convites.delete(id); tirarCartao('lig' + id); desenhar(); }
  function sair(quieto) {
    for (const [id, f] of membros) { mandar(id, { t: 'saiu' }); if (f.call) try { f.call.close(); } catch (e) { /* ja fechou */ } if (f.voz) f.voz.parar(); }
    for (const id of chamando.keys()) mandar(id, { t: 'cancelou' });
    membros.clear(); chamando.clear(); naChamada = false; soltarMic();
    if (!quieto) aviso('Você saiu da chamada.'); desenhar();
  }
  function alternarMudo() { mudo = !mudo; if (stream) stream.getAudioTracks().forEach(t => t.enabled = !mudo && !pausada); for (const id of membros.keys()) mandar(id, { t: 'mudo', v: mudo ? 1 : 0 }); desenhar(); }
  function alternarSurdo() { surdo = !surdo; for (const f of membros.values()) if (f.voz) f.voz.vol(somVoz()); desenhar(); }
  // numa partida online a voz do jogo ja liga todo mundo: a chamada fica em pausa (sem eco dobrado)
  function pausar(v) { pausada = !!v; for (const f of membros.values()) if (f.voz) f.voz.vol(somVoz()); if (stream) stream.getAudioTracks().forEach(t => t.enabled = !mudo && !pausada); desenhar(); }
  const tempoCh = () => { if (!inicioCh) return ''; const s = Math.floor((agora() - inicioCh) / 1000), d = n => String(n).padStart(2, '0'); return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + d(Math.floor(s / 60) % 60) + ':' + d(s % 60); };

  // ---------- adicionar, remover, bloquear ----------
  function adicionarPorCodigo(txt, nome, mais) {
    const cod = String(txt || '').toUpperCase().replace(/^\s*OUV-/, '').replace(/[^A-Z0-9]/g, '').slice(0, 8), id = idDe(cod);
    if (cod.length < 4) { aviso('Digite o ID da pessoa (6 letras e números).'); return false; }
    if (cod === meuCodigo()) { aviso('Esse é o seu próprio ID.'); return false; }
    if (amigo(id)) { aviso('Essa pessoa já está nas suas amizades.'); return false; }
    if (lista().length >= MAXAM) { aviso('Sua lista está cheia (' + MAXAM + ' amizades).'); return false; }
    const i = bloq().findIndex(b => b.codigo === cod); if (i >= 0) bloq().splice(i, 1); const pi = pedidos().findIndex(p => p.codigo === cod), tinha = pi >= 0; if (tinha) pedidos().splice(pi, 1);
    salvarAmigo(id, nome || '', Object.assign({ pend: tinha ? 0 : 1 }, mais || {})); aviso(tinha ? 'Agora vocês são amigos.' : 'Pedido enviado. Quando a pessoa abrir o jogo, ela recebe.');
    if (!peer) ligar(); else if (ligado(id)) { mandar(id, oi(id)); contar(id); } else if (pronto) conectar(id).catch(() => { status.set(id, 'off'); desenhar(); });
    desenhar(); return true;
  }
  const aceitarPedido = p => { tirarCartao('ped' + idDe(p.codigo)); if (adicionarPorCodigo(p.codigo, p.nome, { av: p.av, foto: p.foto })) tocar('pegar'); };
  const recusarPedido = p => { tirarCartao('ped' + idDe(p.codigo)); const i = pedidos().indexOf(p); if (i >= 0) pedidos().splice(i, 1); salvar(); desenhar(); };
  const esquecer = id => { const c = cons.get(id); if (membros.has(id)) { mandar(id, { t: 'saiu' }); removerMembro(id); fimSeVazia(); } if (c) { cons.delete(id); try { c.close(); } catch (e) { /* ja fechou */ } } est.delete(id); naoLidas.delete(id); };
  function remover(id) { const i = lista().findIndex(a => idDe(a.codigo) === id); if (i < 0) return; const n = nomeDe(id); lista().splice(i, 1); if (C().chats) delete C().chats[codDe(id)]; esquecer(id); salvar(); pag = null; aviso(n + ' saiu das suas amizades.'); desenhar(); }
  function bloquear(id) { const n = nomeDe(id); if (!bloqueado(id)) bloq().push({ codigo: codDe(id), nome: n }); const i = lista().findIndex(a => idDe(a.codigo) === id); if (i >= 0) lista().splice(i, 1); const p = pedidos().findIndex(x => idDe(x.codigo) === id); if (p >= 0) pedidos().splice(p, 1); esquecer(id); salvar(); pag = null; aviso(n + ' foi bloqueado(a).'); desenhar(); }

  // ---------- conversa ----------
  const FIG = { f1: ['monstro', 'mon0', 'Ele tá perto!'], f2: ['monstro', 'mon2', 'Buu!'], f3: ['monstro', 'mon3', 'Kkkkk'], f4: ['monstro', 'mon1', 'Te achei'], f5: ['monstro', 'mon4', 'Tô quieto…'], f6: ['lanterna', 'lant1', 'Vem jogar!'], f7: ['extra', 'extra2', 'Partiu!'], f8: ['chapeu', 'chapeu2', 'Boa noite'] };
  const RAPIDAS = ['Bora jogar?', 'Entra na sala', 'Já volto', 'Silêncio!', 'Corre!', 'Boa!', 'kkkkk', 'Que susto', 'Boa noite'];
  const hist = cod => { const d = C(); if (!d.chats || typeof d.chats !== 'object') d.chats = {}; if (!Array.isArray(d.chats[cod])) d.chats[cod] = []; return d.chats[cod]; };
  function guardarMsg(id, m) { const h = hist(codDe(id)); h.push(Object.assign({ h: agora() }, m)); if (h.length > 80) h.splice(0, h.length - 80); salvar(); }
  const conversaAberta = id => visivel && !$('amigosPainel').classList.contains('oculto') && pag && pag.t === 'chat' && pag.id === id && !document.hidden;
  function chegouMsg(de, a, m, quieta) {
    guardarMsg(de, { e: 0, t: m.t, s: m.s || undefined, g: m.g || undefined });
    if (conversaAberta(de)) { if (az().visto) mandar(de, { t: 'visto' }); if (!quieta) tocar('tique'); return; }
    naoLidas.set(de, (naoLidas.get(de) || 0) + 1); if (quieta || a.mudo || !az().avMsg) return; tocar('tique'); const tx = m.s ? FIG[m.s][2] : m.t;
    if (visivel) cartao('msg' + de, { av: a, txt: ['', nomeDe(de), ': ' + tx.slice(0, 70)], seg: 6, toque: () => abrirFicha({ t: 'chat', id: de }) }); else if (J.legenda) J.legenda('[' + nomeDe(de) + ': ' + tx.slice(0, 60) + ']');
  }
  function enviarChat(id, tx, s) {
    tx = limpa(tx, 200); if (!tx && !s) return; const i = agora().toString(36), m = { t: 'chat', txt: tx || (s ? FIG[s][2] : ''), s, i }, foi = mandar(id, m);
    guardarMsg(id, { e: 1, t: tx, s: s || undefined, p: foi ? undefined : 1 }); if (!foi) aviso('A mensagem fica guardada e chega quando ' + nomeDe(id) + ' abrir o jogo.'); desenhar();
  }
  function entregar(id) { const a = amigo(id); if (!a || !ligado(id)) return; let foi = 0; for (const m of hist(a.codigo)) if (m.e && m.p && mandar(id, { t: 'chat', txt: m.t || (FIG[m.s] ? FIG[m.s][2] : ''), s: m.s, i: String(m.h) })) { delete m.p; foi = 1; } if (foi) { salvar(); desenhar(); } }

  // ---------- jogar juntos ----------
  function entrarNaSala(cod) { if (document.body.dataset.tela !== 'menu') { aviso('Volte para o menu principal para entrar na sala ' + cod + '.'); return; } abrirPainel(false); $('codigo').value = cod; $('bEntrar').click(); }
  function convidarJogar(id) { // ja numa sala: manda o codigo; no menu: cria a sala e convida
    const vai = () => { if (mandar(id, { t: 'sala', nome: meuNome(), cod: J.rede.codigo })) aviso('Convite enviado para ' + nomeDe(id) + '.'); else aviso(nomeDe(id) + ' não está online agora.'); };
    if (minhaSala()) return vai(); if (!online(id)) return aviso(nomeDe(id) + ' não está online agora.'); if (document.body.dataset.tela !== 'menu') return aviso('Volte para o menu principal para criar uma sala.');
    aviso('Criando a sala…'); $('bCriar').click(); let n = 0; const t = setInterval(() => { if (minhaSala()) { clearInterval(t); vai(); } else if (++n > 40) clearInterval(t); }, 400);
  }
  function jogaram(l) { // quem estava comigo numa partida online
    if (!Array.isArray(l)) return; const eu = meuCodigo(); for (const p of l) { const cod = String(p.cod || '').toUpperCase(); if (!okCod(cod) || cod === eu) continue; const a = amigo(idDe(cod)); if (a) { a.jog = (a.jog | 0) + 1; a.ult = agora(); continue; } if (bloqueado(idDe(cod))) continue; const R = recentes(), i = R.findIndex(x => x.codigo === cod); if (i >= 0) R.splice(i, 1); R.unshift({ codigo: cod, nome: limpaNome(p.nome), av: num(p.av, 0, 11) | 0, foto: J.okFoto(p.foto), h: agora() }); R.splice(12); } salvar();
  }

  // ---------- presentes ----------
  const PRES = [10, 25, 50, 100], presEsp = new Map(), dia = () => { const h = new Date().toLocaleDateString('sv'), d = C(); if (!d.amDia || d.amDia.d !== h) d.amDia = { d: h, q: 0, r: 0, vi: [] }; return d.amDia; };
  const devolver = q => { J.cfg.ganhar(q); dia().q = Math.max(0, dia().q - q); if (J.atualizarMoedas) J.atualizarMoedas(); };
  function mandarPresente(id, q) {
    const d = dia(); if (!online(id)) return aviso(nomeDe(id) + ' não está online agora.'); if ((C().moedas | 0) < q) return aviso('Você não tem ' + q + ' moedas.'); if (d.q + q > 200) return aviso('Você pode mandar até 200 moedas por dia.');
    const i = agora().toString(36) + (Math.random() * 1296 | 0).toString(36); d.q += q; J.cfg.ganhar(-q); if (J.atualizarMoedas) J.atualizarMoedas(); // as moedas so voltam se o amigo nao confirmar
    if (!mandar(id, { t: 'presente', q, i })) { devolver(q); return aviso('Não deu para mandar agora.'); }
    presEsp.set(i, { id, q, tm: setTimeout(() => { if (presEsp.delete(i)) { devolver(q); aviso('O presente não chegou. As moedas voltaram para você.'); } }, 12000) }); aviso('Mandando ' + q + ' moedas…'); desenhar();
  }

  // ---------- sustos ----------
  const SUSTOS = [['rosto', 'Rosto na tela', 'Ele aparece de repente'], ['porta', 'Batida na porta', 'Três batidas e um sussurro'], ['unhas', 'Garras na tela', 'Ele arranha o vidro'], ['sussurro', 'Sussurro no ouvido', 'Só a voz, bem de perto']], ultSusto = new Map(); let rosto = null; const carregaRosto = () => { if (!rosto) { rosto = new Image(); rosto.src = (J.RAIZ || '') + 'assets/telas/susto1.webp'; } return rosto; };
  function darSusto(id, k) { if (!online(id)) return aviso(nomeDe(id) + ' não está online agora.'); const f = 30 - (agora() - (ultSusto.get(id) || 0)) / 1000; if (f > 0) return aviso('Espere ' + Math.ceil(f) + ' s para dar outro susto.'); if (mandar(id, { t: 'susto', k })) { ultSusto.set(id, agora()); aviso('Mandando o susto…'); } }
  function riscos() { // quatro garras descendo pelo vidro: sulco escuro com a beirada lascada e clara
    const r = Math.random, um = i => { const x0 = 250 + i * 118 + r() * 24, dx = 120 + i * 14 + r() * 40, L = 9 + r() * 5 - Math.abs(i - 1.4) * 1.6, y0 = -20 + r() * 70 + (i === 3 ? 60 : 0), y1 = 440 + r() * 50 - (i === 3 ? 60 : 0), N = 46, e = [], d = [], E = [], D = []; let lasca = '';
      for (let k = 0; k <= N; k++) { const t = k / N, w = L * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.95)), 0.55) * (0.72 + r() * 0.4), x = x0 + dx * (t * 0.55 + t * t * 0.45) + Math.sin(t * 5 + i) * 7, y = y0 + (y1 - y0) * t; e.push([x - w / 2, y]); d.unshift([x + w / 2, y]); E.push([x - w / 2 - 1 - r() * 2.6, y]); D.unshift([x + w / 2 + 0.6 + r() * 3.4, y]); if (r() < 0.22) { const q = r() < 0.5 ? -1 : 1, z = 5 + r() * 13; lasca += 'M' + (x + q * w / 2).toFixed(1) + ' ' + y.toFixed(1) + 'l' + (q * z).toFixed(1) + ' ' + (r() * 9 - 2).toFixed(1); } }
      const pt = a => 'M' + a.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z'; return '<svg viewBox="0 0 1000 480" preserveAspectRatio="xMidYMid slice" style="animation-delay:' + (0.12 + i * 0.035).toFixed(3) + 's"><path fill="rgba(226,232,238,.82)" d="' + pt(E.concat(D)) + '"/><path fill="none" stroke="rgba(226,232,238,.55)" stroke-width="1" d="' + lasca + '"/><path fill="#060404" d="' + pt(e.concat(d)) + '"/></svg>'; };
    return um(0) + um(1) + um(2) + um(3);
  }
  function tomarSusto(k, nome, teste) { // o rosto precisa estar carregado: senao a tela so ficava preta
    if (SUSTOS[k][0] === 'rosto' && !C().sustoSuave && !carregaRosto().complete) { let foi = 0; const vai = () => { if (!foi) { foi = 1; mostraSusto(k, nome, teste); } }; rosto.onload = rosto.onerror = vai; setTimeout(vai, 2500); } else mostraSusto(k, nome, teste);
  }
  function mostraSusto(k, nome, teste) {
    const v = $('azSusto') || document.body.appendChild(el('div', { id: 'azSusto', 'aria-hidden': 'true' })), tipo = SUSTOS[k][0], suave = C().sustoSuave, S = (n, ms, vol) => setTimeout(() => J.audio.som(n, null, vol), ms); J.audio.iniciar();
    v.className = 'az-susto s-' + (suave ? 'sussurro' : tipo); v.innerHTML = ''; if (!suave && tipo === 'rosto') v.append(el('i', { class: 'ro' })); if (!suave && tipo === 'unhas') v.insertAdjacentHTML('beforeend', riscos());
    const ft = window.cg && window.cg.fotos; if (!suave && tipo === 'porta' && ft && ft.length > 2) { const po = el('i', { class: 'po' }), vu = el('i'); po.style.backgroundImage = ft[0]; vu.style.backgroundImage = ft[2]; po.append(vu); v.append(po); } // a porta de vidro da tela de carregar
    const leg = el('p', {}, teste ? 'É assim que ele chega.' : nome + ' te deu um susto'); v.append(leg); void v.offsetWidth; v.classList.add('vai');
    if (suave || tipo === 'sussurro') { S('sussurro', 0, 0.9); if (!suave) S('folego', 900, 0.8); } else if (tipo === 'rosto') { S('susto', 260); S('gritocara', 280); } else if (tipo === 'porta') { S('batida', 0); S('batida', 420); S('batida', 840); S('sussurro', 1700); } else { S('unhas', 120); S('garganta', 700); }
    clearTimeout(mostraSusto.t); mostraSusto.t = setTimeout(() => { v.className = 'az-susto'; v.innerHTML = ''; }, tipo === 'rosto' && !suave ? 2300 : 3200);
  }

  // ==================== interface ====================
  const T = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const IC = { chat: T('<path d="M4 5.5h16v11H11l-4.5 3.6v-3.6H4z"/><path d="M8 9.5h8M8 12.700h5"/>'), fone: T('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'), jogar: T('<path d="M7 8h10a4 4 0 0 1 4 4.500l-.6 3.600a2.400 2.400 0 0 1-4.200 1.100L14.500 15h-5l-1.700 2.200a2.400 2.400 0 0 1-4.200-1.100L3 12.500A4 4 0 0 1 7 8z"/><path d="M8 10.500v3M6.500 12h3M16 11.500h.01M17.800 13h.01"/>'),
    entrar: T('<path d="M13 4.500h5a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500h-5"/><path d="M4 12h10M10.500 8.500L14 12l-3.500 3.500"/>'), susto: T('<path d="M12 3c4.400 0 7 3.100 7 7.200 0 2.700-1 4.100-1.600 5.800-.4 1.300-.2 2.500-1.400 3.600-1.100 1-2.500 1.400-4 1.400s-2.900-.4-4-1.400c-1.200-1.100-1-2.300-1.400-3.600C6 14.300 5 12.900 5 10.200 5 6.100 7.600 3 12 3z"/><path d="M8.600 10.300l2 1.200M15.400 10.300l-2 1.200M9 15.500l1.500 1.300 1.500-1.300 1.500 1.300 1.500-1.300"/>'), presente: T('<path d="M4.500 11h15v9h-15zM3.500 7.500h17V11h-17zM12 7.500V20"/><path d="M12 7.500c-1.500-4-5.500-4-5.500-1.800 0 1.600 2.500 1.800 5.500 1.800zM12 7.500c1.500-4 5.500-4 5.500-1.800 0 1.600-2.500 1.800-5.500 1.800z"/>'),
    estrela: T('<path d="M12 4l2.400 5 5.500.7-4 3.800 1 5.500-4.900-2.700L7.100 19l1-5.500-4-3.800 5.500-.7z"/>'), lupa: T('<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>'), roda: T('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h7M15 17h5"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="17" r="2"/>'), volta: T('<path d="M15 5l-7 7 7 7"/>'), fecha: T('<path d="M6 6l12 12M18 6L6 18"/>'), mais: T('<circle cx="9.500" cy="8.500" r="3.500"/><path d="M3 20c.5-3.700 3-5.700 6.500-5.700 1.300 0 2.500.3 3.500.8M18 13.500v6M15 16.500h6"/>'), envia: T('<path d="M4 12l16-7.500L14.500 20l-3-6.500z"/><path d="M11.500 13.500L20 4.500"/>'), figura: T('<path d="M5 4.500h14v9.500l-5.500 5.500H5z"/><path d="M19 14h-5.500v5.500M9 9.500h.01M14 9.500h.01M8.800 12.500c1.600 1.500 3.800 1.500 5.400 0"/>'), copia: T('<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500V6A1.500 1.500 0 0 0 14 4.500H6A1.500 1.500 0 0 0 4.500 6v8A1.500 1.500 0 0 0 6 15.500h2.500"/>'), manda: T('<path d="M12 15V4M8 8l4-4 4 4M5 13v6.500h14V13"/>'), mic: T('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/>'), semMic: T('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21M4 4l16 16"/>'), som: T('<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), semSom: T('<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'), sai: T('<path d="M4 14.500c4.500-5 11.500-5 16 0l-2.500 2.500-3.300-1.500v-2.300a9 9 0 0 0-4.400 0v2.300L6.500 17z"/>'), pessoa: T('<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c.6-3.800 3.400-6 7-6s6.400 2.200 7 6"/>') };
  function el(tag, attrs, txt) { const e = document.createElement(tag); for (const k in attrs || {}) if (attrs[k] !== undefined) e.setAttribute(k, attrs[k]); if (txt !== undefined) e.textContent = txt; return e; }
  const bt = (cl, ic, txt, fn, rot) => { const b = el('button', { type: 'button', class: cl, 'aria-label': rot }); if (ic) b.insertAdjacentHTML('beforeend', IC[ic]); if (txt) b.append(el('span', {}, txt)); b.onclick = fn; return b; };
  const cara = (a, t, s) => { const w = el('span', { class: 'az-cara' + (s ? ' s-' + (s === '?' ? 'off' : s) : '') }); w.append(J.avatarEl(a && a.av || 0, t, a && a.foto)); if (s) w.append(el('i')); return w; };
  const figura = (s, cl) => { const [k, id, nome] = FIG[s], d = (J.fotosDados || {})[k], e = el('span', { class: cl || 'az-fig' }), i = el('i'); if (d) { const n = Math.max(0, d.ids.indexOf(id)), c = n % d.cols, l = Math.floor(n / d.cols); i.style.cssText = 'background-image:url(' + (J.RAIZ || '') + 'assets/' + d.arq + ');background-size:' + d.cols * 100 + '% ' + d.lin * 100 + '%;background-position:' + (d.cols > 1 ? c / (d.cols - 1) * 100 : 0) + '% ' + (d.lin > 1 ? l / (d.lin - 1) * 100 : 0) + '%'; } e.append(i, el('b', {}, nome)); return e; };

  // ---- cartoes de aviso (convite, pedido, mensagem) ----
  const cartoes = new Map();
  function tirarCartao(k) { const c = cartoes.get(k); if (!c) return; cartoes.delete(k); clearTimeout(c.t); c.e.classList.add('sai'); setTimeout(() => c.e.remove(), 220); }
  function cartao(k, o) { // o: { av, txt: [antes, negrito, depois], seg, forte: [txt, fn], outro: [txt, fn], toque }
    const box = $('azCartoes'); if (!box) return; const v = cartoes.get(k); if (v) { clearTimeout(v.t); v.e.remove(); cartoes.delete(k); }
    const e = el('div', { class: 'az-cartao' + (o.forte ? ' pede' : ''), role: 'alert' }), l = el('div', { class: 'tx' }), p = el('p'); if (o.av) l.append(cara(o.av, 36)); p.append(o.txt[0], el('b', {}, o.txt[1]), o.txt[2] || ''); l.append(p); e.append(l);
    if (o.forte) { const r = el('div', { class: 'bts' }); r.append(bt('forte', '', o.forte[0], () => { tirarCartao(k); o.forte[1](); })); if (o.outro) r.append(bt('az-b', '', o.outro[0], () => { tirarCartao(k); if (o.outro[1]) o.outro[1](); })); e.append(r); }
    else { e.tabIndex = 0; e.onclick = () => { tirarCartao(k); if (o.toque) o.toque(); }; }
    box.append(e); cartoes.set(k, { e, t: o.seg ? setTimeout(() => tirarCartao(k), o.seg * 1000) : 0 }); while (cartoes.size > 3) tirarCartao(cartoes.keys().next().value);
  }
  const cartaoLigacao = id => { const cv = convites.get(id); if (cv) cartao('lig' + id, { av: amigo(id) || {}, txt: ['', cv.nome, ' está te ligando'], seg: 32, forte: ['Atender', () => aceitar(id)], outro: ['Recusar', () => recusar(id)] }); };
  const cartaoPedido = id => { const p = pedidos().find(x => idDe(x.codigo) === id); if (p && visivel) cartao('ped' + id, { av: p, txt: ['', p.nome, ' quer ser seu amigo'], seg: 30, forte: ['Aceitar', () => aceitarPedido(p)], outro: ['Depois'] }); };

  // ---- a barra ----
  let aba = 'amigos', filtro = 'todos', busca = '', buscando = false, pag = null, pagFeita = '', seguro = null;
  function montar() {
    const p = $('amigosPainel'); p.innerHTML = '';
    const eu = bt('az-eu', '', '', () => abrirFicha({ t: 'estado' }), 'Mudar a minha situação'); eu.id = 'azEu';
    const topo = el('div', { class: 'az-topo' }), f = bt('az-ic', 'fecha', '', () => abrirPainel(false), 'Fechar'); f.id = 'bAmigosFechar'; topo.append(eu, f);
    const abas = el('div', { class: 'az-abas', role: 'tablist' }); for (const [k, n] of [['amigos', 'Amigos'], ['conversas', 'Conversas'], ['pedidos', 'Pedidos']]) { const b = bt('az-aba', '', n, () => { aba = k; buscando = false; busca = ''; $('azBusca').value = ''; desenhar(); }); b.dataset.aba = k; b.setAttribute('role', 'tab'); b.append(el('em')); abas.append(b); } abas.append(Object.assign(bt('az-ic', 'roda', '', () => abrirFicha({ t: 'ajustes' }), 'Ajustes das amizades'), { id: 'azAjustes' }));
    const fl = el('div', { class: 'az-filtros', id: 'azFiltros' }); for (const [k, n] of [['todos', 'Todos'], ['on', 'Online'], ['fav', 'Favoritos']]) { const b = bt('az-chip', '', n, () => { filtro = k; desenhar(); }); b.dataset.f = k; fl.append(b); }
    const i = el('input', { id: 'azBusca', type: 'text', maxlength: 14, placeholder: 'Procurar pelo nome', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Procurar amigo' }); i.oninput = () => { busca = i.value.trim().toLowerCase(); desenharLista(); }; fl.append(i, Object.assign(bt('az-ic', 'lupa', '', () => { buscando = !buscando; busca = i.value = ''; desenhar(); if (buscando) i.focus(); }, 'Procurar amigo'), { id: 'azLupa' }));
    const ch = Object.assign(bt('az-cham', 'fone', '', () => abrirFicha({ t: 'chamada' }), 'Abrir a chamada'), { id: 'apChamada' }); ch.append(el('span', { class: 'tx' }), el('b', { id: 'azTempo' }));
    const rod = el('div', { class: 'az-rod' }); rod.append(Object.assign(bt('forte', 'mais', 'Adicionar amizade', () => abrirFicha({ t: 'add' })), { id: 'bAdicionar' }));
    p.append(topo, abas, fl, ch, el('ul', { id: 'apLista', class: 'az-lista' }), el('p', { id: 'apMsg', class: 'az-msg', role: 'status' }), rod);
    const fi = $('azFicha'); fi.innerHTML = ''; const ft = el('div', { class: 'az-ftopo' }); ft.append(bt('az-ic', 'volta', '', () => { pag = pag && pag.de ? pag.de : null; desenhar(); }, 'Voltar'), el('b', { id: 'azFTit' }), el('span', { id: 'azFExtra' })); fi.append(ft, el('div', { id: 'azCorpo', class: 'az-corpo' }), el('div', { id: 'azFixo', class: 'az-fixo' }));
  }
  const ordena = l => { const o = az().ordem, r = a => { const id = idDe(a.codigo); return (a.fav ? 8 : 0) + (o === 'nome' ? 0 : online(id) ? 4 : 0); }; return [...l].sort((x, y) => r(y) - r(x) || (o === 'rec' ? Math.max(y.ult | 0, y.visto || 0) - Math.max(x.ult | 0, x.visto || 0) : 0) || (x.ap || x.nome || x.codigo).localeCompare(y.ap || y.nome || y.codigo, 'pt-BR')); };
  const vazio = (ic, t, s) => { const v = el('li', { class: 'az-vazio' }); v.insertAdjacentHTML('beforeend', IC[ic]); v.append(el('b', {}, t), el('span', {}, s)); return v; };
  function linha(a, sub, lado, fn, st) { const li = el('li', { class: 'az-li' + (st ? ' s-' + (st === '?' ? 'off' : st) : '') }), b = el('button', { type: 'button', class: 'az-abre' }), tx = el('span', { class: 'tx' }), n = el('b', {}, a.ap || a.nome || 'Amigo ' + a.codigo); if (a.fav) n.insertAdjacentHTML('beforeend', IC.estrela); tx.append(n, el('small', {}, sub)); b.append(cara(a, 40, st), tx); b.onclick = fn; li.append(b, ...lado.filter(Boolean)); if (pag && pag.id === idDe(a.codigo)) li.classList.add('sel'); return li; }
  function desenharLista() {
    const ul = $('apLista'); if (!ul) return; const y = ul.scrollTop; ul.innerHTML = '';
    if (aba === 'amigos') {
      let l = lista().filter(a => (filtro !== 'on' || online(idDe(a.codigo))) && (filtro !== 'fav' || a.fav) && (!busca || (String(a.ap || '') + ' ' + a.nome + ' ' + a.codigo).toLowerCase().includes(busca)));
      if (!lista().length) ul.append(vazio('pessoa', 'Nenhuma amizade ainda', 'Toque em “Adicionar amizade” e mande o seu ID para um amigo. Depois vocês jogam e conversam por aqui.'));
      else if (!l.length) ul.append(vazio(filtro === 'fav' ? 'estrela' : 'lupa', filtro === 'fav' ? 'Nenhum favorito' : filtro === 'on' ? 'Ninguém online agora' : 'Ninguém com esse nome', filtro === 'fav' ? 'Abra a ficha de um amigo e toque na estrela.' : filtro === 'on' ? 'Você pode deixar uma mensagem: ela chega quando a pessoa abrir o jogo.' : 'Confira o nome ou o ID.'));
      for (const a of ordena(l)) {
        const id = idDe(a.codigo), e = est.get(id) || {}, nl = naoLidas.get(id) || 0, on = online(id);
        const rap = nl ? Object.assign(bt('az-nl', '', String(nl), () => abrirFicha({ t: 'chat', id }), 'Abrir a conversa')) : on && minhaSala() ? bt('az-rap', '', 'Convidar', () => convidarJogar(id)) : on && e.cod && document.body.dataset.tela === 'menu' ? bt('az-rap', '', 'Entrar', () => entrarNaSala(e.cod)) : null;
        ul.append(linha(a, linhaDe(id, a), [rap], () => abrirFicha({ t: 'perfil', id }), situacao(id)));
      }
    } else if (aba === 'conversas') {
      const l = lista().map(a => ({ a, h: (C().chats || {})[a.codigo] || [] })).filter(x => x.h.length).sort((x, y2) => y2.h[y2.h.length - 1].h - x.h[x.h.length - 1].h);
      if (!l.length) ul.append(vazio('chat', 'Nenhuma conversa', 'Abra a ficha de um amigo e toque em “Conversar”.'));
      for (const { a, h } of l) { const id = idDe(a.codigo), m = h[h.length - 1], nl = naoLidas.get(id) || 0; ul.append(linha(a, (digita.get(id) || 0) > agora() ? 'digitando…' : (m.e ? 'Você: ' : '') + (m.g ? 'presente de ' + m.g + ' moedas' : m.s && FIG[m.s] ? FIG[m.s][2] : m.t), [nl ? bt('az-nl', '', String(nl), () => abrirFicha({ t: 'chat', id }), 'Abrir a conversa') : el('small', { class: 'az-hora' }, hora(m.h))], () => abrirFicha({ t: 'chat', id }), situacao(id))); }
    } else {
      const tit = t => ul.append(el('li', { class: 'az-sec' }, t)), P = pedidos(), E = lista().filter(a => a.pend), R = recentes().filter(r => !amigo(idDe(r.codigo)));
      if (P.length) { tit('Querem ser seus amigos'); for (const p of P) { const li = linha(p, 'Pediu ' + ha(p.h), [], () => {}, ''); const r = el('div', { class: 'az-par' }); r.append(bt('forte', '', 'Aceitar', () => aceitarPedido(p)), bt('az-b', '', 'Recusar', () => recusarPedido(p))); li.append(r); li.classList.add('alto'); ul.append(li); } }
      if (E.length) { tit('Você pediu'); for (const a of E) ul.append(linha(a, 'Esperando a resposta', [bt('az-rap', '', 'Cancelar', () => remover(idDe(a.codigo)))], () => abrirFicha({ t: 'perfil', id: idDe(a.codigo) }), '')); }
      if (R.length) { tit('Jogaram com você'); for (const r of R) ul.append(linha(r, ha(r.h), [bt('az-rap', '', 'Adicionar', () => adicionarPorCodigo(r.codigo, r.nome, { av: r.av, foto: r.foto }))], () => {}, '')); }
      if (!P.length && !E.length && !R.length) ul.append(vazio('mais', 'Nenhum pedido', 'Quem te adicionar aparece aqui. Quem jogar online com você também.'));
    }
    ul.scrollTop = y;
  }
  const hora = t => { const d = new Date(t), h = new Date(); return d.toDateString() === h.toDateString() ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  const naoLidasTotal = () => { let t = 0; naoLidas.forEach(v => { t += v; }); return t; };

  // ---- pecas da ficha ----
  const sec = (t, ...f) => { const s = el('section', { class: 'az-sec2' }); if (t) s.append(el('h3', {}, t)); s.append(...f.filter(Boolean)); return s; };
  const chave = (t, sub, v, fn) => { const b = el('button', { type: 'button', class: 'az-chave', role: 'switch', 'aria-checked': v ? 'true' : 'false' }), s = el('span', {}, t); if (sub) s.append(el('small', {}, sub)); b.append(s, el('i')); b.onclick = () => { const n = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', n ? 'true' : 'false'); fn(n ? 1 : 0); salvar(); contar(); desenhar(); }; return b; };
  const escolha = (t, ops, v, fn) => { const w = el('div', { class: 'az-esc' }), r = el('div', { class: 'ops', role: 'radiogroup', 'aria-label': t }); if (t) w.append(el('span', {}, t)); for (const [k, n] of ops) { const b = bt('az-op', '', n, () => { fn(k); salvar(); contar(); refazer(); }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === v ? 'true' : 'false'); r.append(b); } w.append(r); return w; };
  const regua = (t, v, fn) => { const l = el('label', { class: 'az-reg' }), i = el('input', { type: 'range', min: 0, max: 2, step: 0.05 }), b = el('b'); i.value = v; const p = () => { b.textContent = Math.round(i.value * 100) + '%'; i.style.setProperty('--p', i.value / 2 * 100 + '%'); }; i.oninput = () => { p(); fn(+i.value); }; i.onchange = () => { salvar(); i.blur(); }; p(); l.append(el('span', {}, t), b, i); return l; };
  const perigo = (t, conf, fn) => { const b = bt('az-b per', '', t, () => { if (b.dataset.ok) { fn(); return; } b.dataset.ok = 1; b.classList.add('certeza'); b.firstChild.textContent = conf; setTimeout(() => { delete b.dataset.ok; b.classList.remove('certeza'); b.firstChild.textContent = t; }, 3500); }); return b; };
  const ponto = s => el('i', { class: 'az-ponto s-' + (s === '?' ? 'off' : s) });
  const codigo = cod => { const w = el('div', { class: 'az-cod' }); w.append(el('span', {}, 'ID'), el('code', {}, cod), bt('az-ic', 'copia', '', async () => { try { await navigator.clipboard.writeText(cod); aviso('ID copiado.'); } catch (e) { aviso('ID: ' + cod); } }, 'Copiar o ID')); return w; };
  const refazer = () => { pagFeita = ''; desenhar(); };
  function abrirFicha(p) { if ($('amigosPainel').classList.contains('oculto')) abrirPainel(true); if (p.t !== 'chat' && pag && pag.t === 'perfil' && p.id === pag.id) p.de = pag; if (p.t === 'chat' && pag && pag.t === 'perfil' && p.id === pag.id) p.de = pag; pag = p; pagFeita = ''; if (p.t === 'chat') { naoLidas.delete(p.id); tirarCartao('msg' + p.id); if (az().visto) mandar(p.id, { t: 'visto' }); } desenhar(); }

  const PAG = {
    perfil(c, x) {
      const id = pag.id, a = amigo(id); if (!a) { pag = null; return ''; } const s = situacao(id), on = online(id), e = est.get(id) || {}, cab = el('div', { class: 'az-pf' }), tx = el('div', { class: 'tx' }), li = el('small');
      li.append(ponto(s), linhaDe(id, a)); tx.append(el('h2', {}, a.ap || a.nome || 'Amigo ' + a.codigo)); if (a.ap && a.nome) tx.append(el('small', { class: 'nm' }, a.nome)); tx.append(li); if (e.f && on) tx.append(el('q', {}, e.f)); cab.append(cara(a, 64, s), tx);
      const fav = bt('az-ic' + (a.fav ? ' ligado' : ''), 'estrela', '', () => { a.fav = a.fav ? 0 : 1; salvar(); refazer(); }, a.fav ? 'Tirar dos favoritos' : 'Colocar nos favoritos'); fav.setAttribute('aria-pressed', a.fav ? 'true' : 'false'); x.append(fav);
      const g = el('div', { class: 'az-acoes' }), ac = (ic, t, fn, ok) => { const b = bt('az-ac', ic, t, fn); if (!ok) b.classList.add('fraco'); g.append(b); return b; }, nl = naoLidas.get(id) || 0, prec = fn => () => on ? fn() : aviso((a.ap || a.nome || 'Seu amigo') + ' não está online agora.');
      const bc = ac('chat', 'Conversar', () => abrirFicha({ t: 'chat', id }), true); if (nl) bc.append(el('em', {}, String(nl)));
      ac('fone', membros.has(id) ? 'Na chamada' : chamando.has(id) ? 'Chamando…' : 'Ligar', prec(() => membros.has(id) || chamando.has(id) ? abrirFicha({ t: 'chamada' }) : chamar(id)), on);
      if (e.cod && !minhaSala()) ac('entrar', 'Entrar na sala', () => entrarNaSala(e.cod), true); else ac('jogar', minhaSala() ? 'Convidar' : 'Jogar juntos', prec(() => convidarJogar(id)), on);
      ac('susto', 'Dar um susto', prec(() => abrirFicha({ t: 'susto', id })), on); ac('presente', 'Mandar moedas', prec(() => abrirFicha({ t: 'presente', id })), on);
      ac('entrar', 'Pedir convite', prec(() => { if (demais(id, 'pc', 1, 20000)) return aviso('Você já pediu. Espere um pouco.'); mandar(id, { t: 'pedeSala' }); aviso('Pedido enviado para ' + nomeDe(id) + '.'); }), on);
      const eu = progresso(), el2 = e.inf || a.inf, cmp = el('div', { class: 'az-cmp' }); if (e.inf) a.inf = e.inf;
      if (el2) { const nC = (J.HISTORIA || []).length || 4, L = [['Temporada 1', eu.h, el2.h, nC], ['Torre, dias', Math.min(5, eu.t3), Math.min(5, el2.t3), 5], ['Bilhetes', eu.bi, el2.bi, Object.keys(J.BILHETES || {}).length || 7], ['Fitas', eu.fi, el2.fi, Object.keys(J.FITAS || {}).length || 8], ['Fotos', eu.fo, el2.fo, Object.keys(J.FOTOS || {}).length || 4], ['Itens da loja', eu.it, el2.it, Math.max(60, eu.it, el2.it)]]; const h = el('div', { class: 'cab' }); h.append(el('span', {}, 'Você'), el('span', {}, a.ap || a.nome || 'Amigo')); cmp.append(h); for (const [t, m, d, n] of L) { const r = el('div', { class: 'lin' }), b1 = el('i', { class: 'eu' }), b2 = el('i', { class: 'el' }); b1.style.transform = 'scaleX(' + Math.min(1, m / n) + ')'; b2.style.transform = 'scaleX(' + Math.min(1, d / n) + ')'; const w1 = el('u'), w2 = el('u'); w1.append(b1); w2.append(b2); r.append(el('b', {}, String(m)), w1, el('span', {}, t), w2, el('b', {}, String(d))); cmp.append(r); } }
      const nota = [a.jog ? 'Jogaram juntos ' + a.jog + (a.jog === 1 ? ' vez' : ' vezes') : '', a.des ? 'Amigos desde ' + new Date(a.des).toLocaleDateString('pt-BR') : '', a.pend ? 'Ainda não aceitou o seu pedido' : ''].filter(Boolean).join(' · ');
      const ap = el('label', { class: 'az-campo' }), ia = el('input', { type: 'text', maxlength: 14, placeholder: a.nome || 'Apelido', autocomplete: 'off' }); ia.value = a.ap || ''; ia.onchange = () => { a.ap = limpa(ia.value, 14); salvar(); ia.blur(); refazer(); }; ap.append(el('span', {}, 'Apelido (só você vê)'), ia);
      c.append(cab, g, el2 ? sec('Progresso', cmp) : null, sec('Só para esta amizade', ap, regua('Volume da voz', J.audio.volAmigo(a.nome || ''), v => J.audio.volAmigo(a.nome || '', v)), chave('Silenciar avisos', 'As mensagens chegam sem aviso', a.mudo, v => { a.mudo = v; }), chave('Não receber sustos', '', a.semSusto, v => { a.semSusto = v; })), sec('', codigo(a.codigo), nota ? el('p', { class: 'az-nota' }, nota) : null), Object.assign(el('div', { class: 'az-par' }), {}));
      c.lastChild.append(perigo('Remover', 'Toque de novo para remover', () => remover(id)), perigo('Bloquear', 'Toque de novo para bloquear', () => bloquear(id))); return 'Amigo';
    },
    chat(c, x, f) {
      const id = pag.id, a = amigo(id); if (!a) { pag = null; return ''; } x.append(bt('az-ic', 'fone', '', () => online(id) ? chamar(id) : aviso(nomeDe(id) + ' não está online agora.'), 'Ligar'));
      c.append(el('ul', { id: 'chMsgs', class: 'az-chat' })); const fg = el('div', { class: 'az-figs oculto' }); for (const s in FIG) { const b = el('button', { type: 'button', 'aria-label': FIG[s][2] }); b.append(figura(s)); b.onclick = () => { fg.classList.add('oculto'); enviarChat(id, '', s); }; fg.append(b); }
      const rp = el('div', { class: 'az-raps' }); for (const t of RAPIDAS) rp.append(bt('az-chip', '', t, () => enviarChat(id, t)));
      const fo = el('form', { id: 'formChat', class: 'az-env', autocomplete: 'off' }), i = el('input', { id: 'chTxt', type: 'text', maxlength: 200, placeholder: 'Escreva uma mensagem', 'aria-label': 'Mensagem' }), en = bt('forte', 'envia', '', null, 'Enviar'); en.type = 'submit'; en.onclick = null; let td = 0; i.oninput = () => { if (i.value && agora() - td > 2500) { td = agora(); mandar(id, { t: 'dig' }); } }; i.onfocus = () => { fg.classList.add('oculto'); };
      fo.append(bt('az-ic', 'figura', '', () => fg.classList.toggle('oculto'), 'Figurinhas'), i, en); fo.onsubmit = ev => { ev.preventDefault(); enviarChat(id, i.value); i.value = ''; i.focus(); }; f.append(fg, rp, fo); return nomeDe(id);
    },
    susto(c, x, f) {
      const id = pag.id, g = el('div', { class: 'az-cards' }), k = pag.k | 0; SUSTOS.forEach((s, i) => { const b = el('button', { type: 'button', class: 'az-card esc', 'aria-pressed': i === k ? 'true' : 'false' }), t = el('span'); t.append(el('b', {}, s[1]), el('small', {}, s[2])); b.append(t); b.onclick = () => { pag.k = i; refazer(); }; g.append(b); });
      const p = el('div', { class: 'az-par pe' }); p.append(bt('az-b', '', 'Ver antes', () => tomarSusto(pag.k | 0, '', true)), bt('forte', 'susto', 'Mandar susto', () => darSusto(id, pag.k | 0))); c.append(el('p', { class: 'az-nota' }, 'Aparece na tela de ' + nomeDe(id) + ' na hora.'), g); f.append(p); return 'Dar um susto';
    },
    presente(c, x, f) {
      const id = pag.id, d = dia(), falta = q => (C().moedas | 0) < q || d.q + q > 200, q = pag.q || 10, m = el('p', { class: 'az-moedas' }), g = el('div', { class: 'az-pres' }); m.innerHTML = '<i class="moeda"></i>'; m.append(el('b', {}, String(C().moedas | 0)), ' suas moedas');
      for (const n of PRES) { const b = el('button', { type: 'button', class: 'az-ac', 'aria-pressed': n === q ? 'true' : 'false' }); b.innerHTML = '<i class="moeda"></i>'; b.append(el('span', {}, String(n))); if (falta(n)) b.classList.add('fraco'); b.onclick = () => { pag.q = n; refazer(); }; g.append(b); }
      const p = el('div', { class: 'az-par pe' }), ok = bt('forte', 'presente', 'Mandar ' + q + ' moedas', () => mandarPresente(id, q)); ok.disabled = falta(q); p.append(ok); f.append(p); c.append(m, g, el('p', { class: 'az-nota' }, 'As moedas saem de você e vão para ' + nomeDe(id) + '. Hoje você ainda pode mandar ' + Math.max(0, 200 - d.q) + '.')); return 'Mandar moedas';
    },
    add(c) {
      const q = el('div', { class: 'az-qr', id: 'apQR' }), fo = el('form', { id: 'formAmigo', class: 'az-env', autocomplete: 'off' }), i = el('input', { id: 'amigoCodigoNovo', type: 'text', maxlength: 12, placeholder: 'ID do amigo', spellcheck: 'false', autocapitalize: 'characters', 'aria-label': 'ID do amigo' }), b = bt('forte', '', 'Adicionar'); b.type = 'submit'; b.onclick = null; fo.append(i, b); fo.onsubmit = ev => { ev.preventDefault(); if (adicionarPorCodigo(i.value)) i.value = ''; };
      const url = link(), par = el('div', { class: 'az-par' }); if (url.startsWith('http')) par.append(bt('az-b', 'manda', 'Mandar o link', async () => { const tx = 'Joga O Ouvinte comigo! Meu ID é ' + meuCodigo(); if (navigator.share) { try { await navigator.share({ title: 'O Ouvinte', text: tx, url }); } catch (e) { /* desistiu */ } } else { try { await navigator.clipboard.writeText(tx + ' ' + url); aviso('Link copiado. Cole na conversa com o seu amigo.'); } catch (e) { aviso(url); } } }));
      c.append(sec('Tem o ID da pessoa?', fo), sec('Ou mande o seu', codigo(meuCodigo()), par, q, el('p', { class: 'az-nota' }, 'O amigo aponta a câmera do celular para o quadrado e o jogo já abre com o pedido.'))); c.querySelector('.az-cod code').id = 'meuCodigoAmigo'; setTimeout(desenharQR, 0); return 'Adicionar amizade';
    },
    estado(c) {
      const z = az(), g = el('div', { class: 'az-cards' }); for (const [k, d] of [['on', 'Todos veem que você está aqui'], ['aus', 'Você saiu um pouco'], ['ocu', 'Prefere não ser chamado'], ['inv', 'Você joga, mas aparece offline']]) { const b = el('button', { type: 'button', class: 'az-card esc', 'aria-pressed': z.st === k ? 'true' : 'false' }), t = el('span'); t.append(el('b', {}, NOMEST[k]), el('small', {}, d)); b.append(ponto(k), t); b.onclick = () => { z.st = k; salvar(); contar(); refazer(); }; g.append(b); }
      const l = el('label', { class: 'az-campo' }), i = el('input', { type: 'text', maxlength: 40, placeholder: 'Escreva uma frase', autocomplete: 'off' }); i.value = z.frase; const gr = v => { z.frase = limpa(v, 40); salvar(); contar(); }; i.onchange = () => { gr(i.value); i.blur(); desenhar(); }; l.append(el('span', {}, 'Frase que os amigos leem'), i); const r = el('div', { class: 'az-raps quebra' }); for (const t of ['Bora jogar?', 'Só ouvindo…', 'Procurando o Davi', 'Não façam barulho', 'Volto já']) r.append(bt('az-chip', '', t, () => { gr(t); refazer(); })); if (z.frase) r.append(bt('az-chip', '', 'Apagar', () => { gr(''); refazer(); }));
      c.append(g, sec('', l, r), sec('O que os amigos veem', chave('O que estou jogando', '', z.mostra, v => { z.mostra = v; }), chave('Meu progresso', '', z.prog, v => { z.prog = v; }), chave('Podem entrar na minha sala', 'Aparece o botão “Entrar na sala”', z.entrar, v => { z.entrar = v; }))); return 'Minha situação';
    },
    ajustes(c) {
      const z = az(), B = bloq();
      c.append(sec('Avisos', chave('Quando um amigo fica online', '', z.avOn, v => { z.avOn = v; }), chave('Mensagens novas', '', z.avMsg, v => { z.avMsg = v; }), chave('Som dos avisos', '', z.som, v => { z.som = v; })), sec('Privacidade', escolha('Quem pode me assustar', [['todos', 'Todos'], ['fav', 'Favoritos'], ['nao', 'Ninguém']], z.sustos, v => { z.sustos = v; }), chave('Receber pedidos de amizade', '', z.pedidos, v => { z.pedidos = v; }), chave('Mostrar que li as mensagens', '', z.visto, v => { z.visto = v; })), sec('Lista', escolha('Ordem dos amigos', [['on', 'Online primeiro'], ['nome', 'Nome'], ['rec', 'Recentes']], z.ordem, v => { z.ordem = v; })), sec('Conexão', chave('Amizades ligadas', C().amigosLigado ? 'Os amigos podem te achar quando o jogo está aberto' : 'Desligado: ninguém consegue te chamar', C().amigosLigado, v => { if (v) ligar(); else desligar(); setTimeout(refazer, 0); })));
      const s = sec('Pessoas bloqueadas'); if (!B.length) s.append(el('p', { class: 'az-nota' }, 'Ninguém.')); for (const b of B) { const w = el('div', { class: 'az-card' }), t = el('span'); t.append(el('b', {}, b.nome || b.codigo), el('small', {}, b.codigo)); w.append(t, bt('az-b', '', 'Desbloquear', () => { B.splice(B.indexOf(b), 1); salvar(); refazer(); })); s.append(w); } c.append(s, perigo('Apagar todas as conversas', 'Toque de novo para apagar', () => { C().chats = {}; naoLidas.clear(); salvar(); aviso('Conversas apagadas.'); refazer(); })); return 'Ajustes';
    },
    chamada(c, x, f) {
      if (!naChamada) { pag = null; return ''; } const ul = el('ul', { class: 'az-memb', id: 'apMembros' }); c.append(ul); if (pausada) c.append(el('p', { class: 'az-nota' }, 'Em pausa durante a partida online: lá vocês se ouvem pela voz do jogo.'));
      const um = (id, a, nome, sub, ex) => { const li = el('li', { 'data-id': id }); li.append(cara(a, 40), el('b', {}, nome), el('small', {}, sub)); if (ex) li.append(ex); ul.append(li); }; um('eu', { av: meuAv(), foto: minhaFoto() }, meuNome() + ' (você)', mudo ? 'microfone desligado' : '');
      for (const [id, m] of membros) um(id, amigo(id) || {}, nomeDe(id), m.mudo ? 'microfone desligado' : !m.voz ? 'conectando a voz…' : '', regua('Volume', J.audio.volAmigo(m.nome), v => J.audio.volAmigo(m.nome, v))); for (const id of chamando.keys()) um(id, amigo(id) || {}, nomeDe(id), 'chamando…');
      const fora = lista().filter(a => { const id = idDe(a.codigo); return online(id) && !membros.has(id) && !chamando.has(id); }); if (fora.length && membros.size + chamando.size < MAX - 1) { const r = el('div', { class: 'az-raps quebra' }); for (const a of fora) r.append(bt('az-chip', '', a.ap || a.nome || a.codigo, () => { chamar(idDe(a.codigo)); })); c.append(sec('Chamar mais gente', r)); }
      const p = el('div', { class: 'az-tres' }), b1 = bt('az-ac' + (mudo ? ' ligado' : ''), mudo ? 'semMic' : 'mic', mudo ? 'Ligar microfone' : 'Desligar microfone', alternarMudo), b2 = bt('az-ac' + (surdo ? ' ligado' : ''), surdo ? 'semSom' : 'som', surdo ? 'Voltar a ouvir' : 'Parar de ouvir', alternarSurdo), b3 = bt('az-ac per', 'sai', 'Sair', () => sair()); b1.id = 'bMudo'; b3.id = 'bDesligar'; p.append(b1, b2, b3); f.append(p); return 'Chamada';
    }
  };
  function desenharChat() {
    const ul = $('chMsgs'); if (!ul) return; const h = hist(codDe(pag.id)), perto = ul.dataset.n === undefined || ul.parentNode.scrollHeight - ul.parentNode.scrollTop - ul.parentNode.clientHeight < 90; ul.innerHTML = ''; let dd = '';
    if (!h.length) ul.append(vazio('chat', 'Diga oi!', 'Se a pessoa estiver offline, a mensagem chega quando ela abrir o jogo.'));
    for (const m of h) { const d = new Date(m.h), k = d.toDateString(), hj = new Date(); if (k !== dd) { dd = k; const on = new Date(hj); on.setDate(hj.getDate() - 1); ul.append(el('li', { class: 'dia' }, k === hj.toDateString() ? 'Hoje' : k === on.toDateString() ? 'Ontem' : d.toLocaleDateString('pt-BR'))); } const li = el('li', { class: (m.e ? 'eu' : '') + (m.s && FIG[m.s] ? ' fig' : '') + (m.g ? ' pres' : '') }); if (m.g) { li.innerHTML = '<i class="moeda"></i>'; li.append(el('span', {}, (m.e ? 'Você mandou ' : 'Você ganhou ') + m.g + ' moedas')); } else if (m.s && FIG[m.s]) li.append(figura(m.s)); else li.append(el('span', {}, m.t)); li.append(el('small', {}, d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + (m.e && !m.g ? m.p ? ' · guardada' : m.v ? ' · vista' : ' · enviada' : ''))); ul.append(li); }
    if ((digita.get(pag.id) || 0) > agora()) ul.append(el('li', { class: 'dig' }, 'digitando…')); if (perto) ul.parentNode.scrollTop = 1e6; ul.dataset.n = h.length;
  }
  const link = () => location.protocol === 'file:' ? 'ouvinte-amigo:' + meuCodigo() : location.origin + location.pathname + '?amigo=' + meuCodigo();
  function desenharQR() { // quem escanear ja abre o jogo com o pedido
    const box = $('apQR'), url = link(); if (!box) return; const semQR = t => { box.textContent = t; box.classList.add('sem'); };
    const gerar = () => { const b = $('apQR'); if (!b) return; b.innerHTML = ''; b.classList.remove('sem'); try { new window.QRCode(b, { text: url, width: 168, height: 168, colorDark: '#000000', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M }); } catch (e) { semQR('Não deu para fazer o QR Code.'); } };
    if (window.QRCode) { gerar(); return; } semQR('Carregando o QR Code…'); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = gerar; s.onerror = () => { const b = $('apQR'); if (b) { b.textContent = 'Sem internet para o QR Code. Mande o ID.'; } }; document.head.appendChild(s);
  }
  function desenharFicha() {
    const f = $('azFicha'), c = $('azCorpo'); $('amigosCanto').classList.toggle('comFicha', !!pag); f.classList.toggle('oculto', !pag); if (!pag) { pagFeita = ''; c.innerHTML = $('azFixo').innerHTML = ''; return; }
    const k = pag.t + '|' + (pag.id || ''), foco = document.activeElement, dentro = foco && f.contains(foco) && foco.tagName === 'INPUT'; if (pagFeita === k && (pag.t === 'chat' || pag.t === 'add' || dentro || seguro)) { if (pag.t === 'chat') { desenharChat(); $('azFTit').textContent = nomeDe(pag.id); } return; }
    const y = pagFeita === k ? c.scrollTop : 0; c.innerHTML = $('azFixo').innerHTML = $('azFExtra').innerHTML = ''; const t = PAG[pag.t](c, $('azFExtra'), $('azFixo')); if (!pag) return desenharFicha(); f.dataset.pag = pag.t; $('azFTit').textContent = t; c.scrollTop = y; pagFeita = k; if (pag.t === 'chat') desenharChat();
  }
  function desenhar() {
    const bola = $('bAmigos'); if (!bola) return; const n = membros.size + (naChamada ? 1 : 0), t = naoLidasTotal() + pedidos().length;
    bola.classList.toggle('emChamada', naChamada); bola.classList.toggle('pausada', naChamada && pausada); $('amigosConta').textContent = n; $('amigosConta').classList.toggle('oculto', !naChamada); $('amigosMsgs').textContent = t; $('amigosMsgs').classList.toggle('oculto', !t);
    const hud = $('hudChamada'); if (hud) { hud.textContent = naChamada ? (pausada ? 'Chamada em pausa' : 'Na chamada: ' + n) : ''; hud.classList.toggle('oculto', !naChamada); }
    const p = $('amigosPainel'); if (!p || p.classList.contains('oculto')) return; const s = !pronto ? 'off' : az().st;
    { const e = $('azEu'); e.innerHTML = ''; const x = el('span', { class: 'tx' }), l = el('small'); l.append(ponto(s), pronto ? NOMEST[s] : conectando ? 'Conectando…' : 'Desligado'); x.append(el('b', {}, meuNome()), l); e.append(cara({ av: meuAv(), foto: minhaFoto() }, 40, s), x); }
    for (const b of p.querySelectorAll('.az-aba')) { const k = b.dataset.aba, q = k === 'conversas' ? naoLidasTotal() : k === 'pedidos' ? pedidos().length : 0; b.setAttribute('aria-selected', k === aba ? 'true' : 'false'); b.lastChild.textContent = q || ''; }
    const fl = $('azFiltros'); fl.classList.toggle('oculto', aba !== 'amigos' || lista().length < 1); fl.classList.toggle('busca', buscando); for (const b of fl.querySelectorAll('.az-chip')) { b.setAttribute('aria-pressed', b.dataset.f === filtro ? 'true' : 'false'); if (b.dataset.f === 'on') b.firstChild.textContent = 'Online ' + lista().filter(a => online(idDe(a.codigo))).length; }
    const ch = $('apChamada'); ch.classList.toggle('oculto', !naChamada); if (naChamada) ch.querySelector('.tx').textContent = membros.size ? 'Na chamada com ' + [...membros.keys()].map(nomeDe).join(', ') : 'Chamando ' + [...chamando.keys()].map(nomeDe).join(', ') + '…';
    desenharLista(); desenharFicha();
  }
  // quem esta falando (o rosto brilha) e o tempo da chamada
  setInterval(() => {
    let alguem = false; for (const f of membros.values()) { const v = f.voz && !pausada ? f.voz.nivel() : 0; f.fala = v > 0.02 ? 1 : 0; if (f.fala) alguem = true; }
    const bola = $('bAmigos'); if (bola) bola.classList.toggle('falando', alguem); if (!naChamada || !visivel) return; const tp = $('azTempo'); if (tp) tp.textContent = tempoCh();
    if (pag && pag.t === 'chamada') for (const li of document.querySelectorAll('#apMembros li')) { const f = membros.get(li.dataset.id); li.classList.toggle('fala', li.dataset.id === 'eu' ? !!(!mudo && !pausada && medidorEu && medidorEu.nivel() > 0.02) : !!(f && f.fala)); }
  }, 160);

  function abrirPainel(abrir) {
    const p = $('amigosPainel'); if (!p) return; const v = abrir === undefined ? p.classList.contains('oculto') : abrir;
    p.classList.toggle('oculto', !v); pag = null; pagFeita = ''; buscando = false; busca = ''; $('amigosCanto').classList.toggle('painelAberto', v); if (!v) { $('azFicha').classList.add('oculto'); $('amigosCanto').classList.remove('comFicha'); }
    if (v) { carregaRosto(); meuCodigo(); if (!peer) ligar(); else if (pronto) verificarTodos(); if (pedidos().length && !lista().length) aba = 'pedidos'; desenhar(); }
  }
  function iniciarUI() {
    if (!$('bAmigos')) return; az(); montar(); $('bAmigos').onclick = () => { J.audio.iniciar(); abrirPainel(); };
    const f = $('azFicha'); f.addEventListener('pointerdown', () => { seguro = 1; }); addEventListener('pointerup', () => { if (seguro) setTimeout(() => { seguro = null; }, 60); }); addEventListener('pointercancel', () => { seguro = null; });
    const pend = (new URLSearchParams(location.search).get('amigo') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); if (pend.length >= 4) { const t = setInterval(() => { if (C().perfil) { clearInterval(t); adicionarPorCodigo(pend); try { history.replaceState(null, '', location.pathname); } catch (e) { /* arquivo local */ } } }, 1000); }
    if (C().amigosLigado) setTimeout(ligar, 1500); // ja usou as amizades antes: fica online para receber chamadas
    addEventListener('beforeunload', () => { try { sair(true); if (peer) peer.destroy(); } catch (e) { /* fechando */ } }); desenhar();
  }
  // a bolinha aparece nos menus (nao durante o jogo: ali fica a mao com a lanterna)
  function mostrarBola(v) { visivel = !!v; const w = $('amigosCanto'); if (w) w.classList.toggle('oculto', !v); if (!v) abrirPainel(false); else for (const p of pedidos()) if (!p.mostrou) { p.mostrou = 1; cartaoPedido(idDe(p.codigo)); break; } setTimeout(contar, 300); }

  return { iniciarUI, mostrarBola, pausar, abrirPainel, jogaram, get naChamada() { return naChamada; }, get codigo() { return meuCodigo(); }, _estado: () => ({ pronto, naChamada, membros: [...membros.keys()], convites: [...convites.keys()], status: [...status.entries()], est: [...est.entries()] }), _t: { receber, cons, est, status, membros, naoLidas, desenhar, abrirFicha, tomarSusto, aba: k => { aba = k; desenhar(); }, por: o => { if ('pronto' in o) pronto = o.pronto; if ('naChamada' in o) { naChamada = o.naChamada; inicioCh = agora() - 83000; } desenhar(); } } };
})();
