// parte2/pc.js — o computador da cabine: um sistema de 2009 da companhia (inicializacao, login, area de trabalho),
// com registros de observacao, ocorrencias, mensagens, clima, relatorios, fichas de funcionarios, documentos,
// arquivos antigos bloqueados e, no ultimo dia, a comparacao entre as fitas e os relatorios oficiais.
(function (P) {
  const PC = P.pcOS = { aberto: false, ligado: false, logado: false };
  const el = (...a) => P.ui.el(...a);
  const CSS = `
  #p2 .crt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#1a1814 0,#050505 75%);pointer-events:auto}
  #p2 .crt .moldura{position:relative;width:min(1080px,96vw);aspect-ratio:4/3;max-height:92vh;padding:3.2%;background:linear-gradient(#d4ccb6,#b8af96);border-radius:22px;box-shadow:0 30px 80px #000,inset 0 2px 0 #eee8d6,inset 0 -6px 12px rgba(0,0,0,.25)}
  #p2 .crt .tela{position:relative;width:100%;height:100%;border-radius:18px/24px;overflow:hidden;background:#0a0c0a;box-shadow:inset 0 0 40px rgba(0,0,0,.9);font-family:Tahoma,Verdana,'DejaVu Sans',sans-serif;font-size:13px;color:#111}
  #p2 .crt .tela::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.09) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.45) 100%);z-index:50}
  #p2 .crt .marca{position:absolute;left:50%;bottom:.9%;transform:translateX(-50%);font:600 10px system-ui;letter-spacing:.3em;color:#7a7260}
  #p2 .crt .boot{position:absolute;inset:0;padding:22px;color:#b8b8b8;font:14px/1.45 'Courier New',monospace;background:#000;white-space:pre-wrap}
  #p2 .crt .login{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(#2a4a6a,#183048)}
  #p2 .crt .login .caixa{width:340px;background:#ece9d8;border:1px solid #0a246a;box-shadow:0 8px 24px rgba(0,0,0,.5)}
  #p2 .crt .tit{background:linear-gradient(#3a6ea5,#1f4a7f);color:#fff;font-weight:bold;padding:5px 8px;display:flex;justify-content:space-between;align-items:center}
  #p2 .crt .tit span.x{background:#c8503a;border:1px solid #fff;border-radius:3px;width:18px;height:16px;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:11px}
  #p2 .crt .login .corpo{padding:18px 20px}
  #p2 .crt input,#p2 .crt select,#p2 .crt textarea{font:13px Tahoma,sans-serif;border:1px solid #7f9db9;padding:3px 4px;background:#fff;color:#111;width:100%;box-sizing:border-box}
  #p2 .crt button.w{font:12px Tahoma,sans-serif;background:linear-gradient(#fff,#e0ddd0);border:1px solid #003c74;border-radius:3px;padding:4px 14px;cursor:pointer;color:#111}
  #p2 .crt button.w:hover{background:linear-gradient(#fff,#f0e8c8)}
  #p2 .crt .mesa{position:absolute;inset:0;background:#2d5a54 radial-gradient(ellipse at 70% 40%,#3a7068,#22443f);}
  #p2 .crt .logo{position:absolute;right:7%;bottom:14%;text-align:right;color:rgba(255,255,255,.22);font:bold 34px Georgia,serif;line-height:1}
  #p2 .crt .logo small{display:block;font:13px Tahoma;letter-spacing:.2em}
  #p2 .crt .icones{position:absolute;left:12px;top:12px;bottom:40px;display:flex;flex-direction:column;flex-wrap:wrap;gap:6px;align-content:flex-start}
  #p2 .crt .ic{width:86px;text-align:center;color:#fff;font-size:11.5px;cursor:pointer;padding:4px 2px;text-shadow:1px 1px 1px #000;border:1px solid transparent}
  #p2 .crt .ic:hover{background:rgba(49,106,197,.45);border-color:rgba(255,255,255,.4)}
  #p2 .crt .ic i{display:block;width:38px;height:34px;margin:0 auto 4px;border-radius:4px;font-style:normal;font-size:22px;line-height:34px;text-shadow:none;background:rgba(255,255,255,.12)}
  #p2 .crt .ic.novo i{box-shadow:0 0 0 2px #ffd24a}
  #p2 .crt .barra{position:absolute;left:0;right:0;bottom:0;height:30px;background:linear-gradient(#245edb,#1941a5);display:flex;align-items:center;justify-content:space-between;color:#fff;font-size:12px;z-index:5}
  #p2 .crt .barra .ini{height:100%;padding:0 18px;background:linear-gradient(#3c9a3c,#2a7a2a);font-weight:bold;font-style:italic;display:flex;align-items:center;cursor:pointer}
  #p2 .crt .barra .rel{padding:0 14px;height:100%;display:flex;align-items:center;background:#0f8de8}
  #p2 .crt .jan{position:absolute;left:8%;top:6%;width:84%;height:80%;background:#ece9d8;border:1px solid #0a246a;box-shadow:0 8px 24px rgba(0,0,0,.5);display:flex;flex-direction:column;z-index:4}
  #p2 .crt .jan .cont{flex:1;overflow:auto;padding:12px 14px;background:#fff;margin:4px;border:1px solid #9a9a9a;font-size:12.5px;line-height:1.45}
  #p2 .crt table{border-collapse:collapse;width:100%;font-size:12px}
  #p2 .crt th{background:#e8e4d4;text-align:left;border:1px solid #c8c4b4;padding:3px 6px;font-weight:normal}
  #p2 .crt td{border:1px solid #e0dccc;padding:3px 6px;vertical-align:top}
  #p2 .crt tr.sel td,#p2 .crt tr:hover td{background:#dfe8f8;cursor:pointer}
  #p2 .crt .dois{display:grid;grid-template-columns:230px 1fr;gap:10px;height:100%}
  #p2 .crt .dois .lst{border:1px solid #c8c4b4;overflow:auto}
  #p2 .crt .dois .lst div{padding:5px 7px;border-bottom:1px solid #eee;cursor:pointer}
  #p2 .crt .dois .lst div.nl{font-weight:bold}
  #p2 .crt .dois .lst div.sel{background:#316ac5;color:#fff}
  #p2 .crt .erro{display:flex;gap:14px;align-items:flex-start;padding:10px}
  #p2 .crt .erro i{font-style:normal;font-size:30px;color:#c02020}
  #p2 .crt .negado{position:absolute;inset:0;background:#000;color:#e02020;display:flex;align-items:center;justify-content:center;flex-direction:column;font:bold 40px 'Courier New',monospace;letter-spacing:.1em;z-index:40}
  #p2 .crt .negado small{font-size:14px;color:#a01010;margin-top:12px;letter-spacing:.2em}
  #p2 .crt .comp{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #p2 .crt .comp .col{border:1px solid #c8c4b4;max-height:300px;overflow:auto}
  #p2 .crt .comp .col div{padding:6px 8px;border-bottom:1px solid #eee;cursor:pointer}
  #p2 .crt .comp .col div.sel{background:#316ac5;color:#fff}
  #p2 .crt .comp .col div.ok{background:#d8f0d0;color:#1a5a1a;cursor:default}
  #p2 .crt .sair{position:absolute;right:14px;top:10px;font:12px system-ui;color:#a89a78;letter-spacing:.1em;cursor:pointer;z-index:60}`;
  let raiz, tela, estilo = false, janAtual = null;
  PC.dados = { emails: [], ocorrencias: [], clima: [], relatorios: [], funcionarios: [], docs: [], arquivoAntigo: 'indisponivel', apps: {} };

  // ---------------------------------------------------------------- abrir/fechar
  PC.abrir = function () {
    if (P.historia && P.historia.aoPC && P.historia.aoPC('antes') === false) return;
    if (!estilo) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); estilo = true; }
    PC.aberto = true; P.jogo.soltarMouse(); P.ui.miraVisivel(false);
    raiz = el('div', 'crt'); const mold = el('div', 'moldura'); tela = el('div', 'tela'); mold.append(tela, el('div', 'marca', 'NORWOOD · ESTAÇÃO DE CAMPO')); raiz.appendChild(mold);
    const sair = el('div', 'sair', 'SAIR DO COMPUTADOR  [ESC]'); sair.onclick = PC.fechar; raiz.appendChild(sair);
    P.ui.ui.modais.appendChild(raiz);
    document.addEventListener('keydown', teclaPC, true);
    P.audio.tocar('pc_clique', { vol: 0.4 });
    if (!PC.ligado) inicializar(); else if (!PC.logado) login(); else mesa();
  };
  PC.fechar = function () {
    if (!PC.aberto) return; PC.aberto = false; document.removeEventListener('keydown', teclaPC, true);
    if (raiz) raiz.remove(); raiz = null; janAtual = null;
    P.ui.miraVisivel(true); P.jogo.prenderMouse();
    PC.desenhar3D(PC.ligado ? (PC.logado ? 'mesa' : 'login') : 'desligado');
    if (P.historia && P.historia.aoPC) P.historia.aoPC('fechou');
  };
  function teclaPC(e) {
    if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (janAtual && !e.shiftKey) { fecharJan(); } else PC.fechar(); return; }
    e.stopPropagation(); // nao deixa o jogo andar enquanto digita
  }
  // ---------------------------------------------------------------- inicializacao e login
  function inicializar() {
    tela.innerHTML = ''; const b = el('div', 'boot'); tela.appendChild(b);
    PC.desenhar3D('boot');
    P.audio.tocar('pc_liga', { pos: P.moveis.pc.pos, vol: 0.7 }) || P.audio.bip(880, 0.12, 0.06, 'square');
    if (!PC._zumbido) PC._zumbido = P.audio.laco('pc_zumbido', { pos: P.moveis.pc.pos, vol: 0.35, canal: 'sfx', ref: 1, roll: 1.4 });
    const linhas = ['Phoenix AwardBIOS v6.00PG', 'Copyright (C) 1984-2003', '', 'Intel(R) Pentium(R) 4 CPU 2.40GHz', 'Memory Test : 523264K OK', '', 'Detecting IDE drives ...', '  Primary Master : ST340014A  40GB', '', 'Iniciando NORWOOD Estação de Campo 4.2 ...', 'Carregando módulo de rádio (canal 4) ......... OK', 'Carregando módulo auxiliar (canal 2) ......... DESATIVADO', 'Sincronizando com a central ................. SEM CONEXÃO', ''];
    let i = 0; const passo = () => { if (!PC.aberto) return; if (i < linhas.length) { b.textContent += linhas[i++] + '\n'; setTimeout(passo, 90 + Math.random() * 160); } else { PC.ligado = true; setTimeout(login, 500); } };
    passo();
  }
  function login() {
    if (!PC.aberto) return;
    PC.desenhar3D('login');
    tela.innerHTML = ''; const l = el('div', 'login'), cx = el('div', 'caixa');
    const t = el('div', 'tit'); t.appendChild(el('span', '', 'Entrar no sistema')); cx.appendChild(t);
    const c = el('div', 'corpo');
    c.appendChild(el('div', '', 'Usuário')); const u = document.createElement('input'); u.value = 'e.miller'; u.readOnly = true; c.appendChild(u);
    const ls = el('div', '', 'Senha'); ls.style.marginTop = '10px'; c.appendChild(ls); const s = document.createElement('input'); s.type = 'password'; s.placeholder = 'clique em Entrar'; c.appendChild(s);
    const dica = el('div', '', 'Dica: a senha que Robert passou pelo rádio.'); dica.style.cssText = 'font-size:11px;color:#555;margin-top:6px'; c.appendChild(dica);
    const bl = el('div'); bl.style.cssText = 'text-align:right;margin-top:14px'; const ok = el('button', 'w', 'Entrar'); bl.appendChild(ok); c.appendChild(bl);
    ok.onclick = () => { // Ethan digita a senha sozinho
      if (!P.estado.flags.senhaPC) { P.ui.pensar('Eu ainda não sei a senha. O supervisor deve passar pelo rádio.'); return; }
      ok.disabled = true; let k = 0; const senha = 'kestrel09';
      const dig = () => { if (k < senha.length) { s.value += '•'; k++; P.audio.tocar('tecla', { vol: 0.3 }) || P.audio.bip(300 + Math.random() * 80, 0.012, 0.03, 'square'); setTimeout(dig, 70 + Math.random() * 60); } else setTimeout(() => { PC.logado = true; P.audio.tocar('pc_entrar', { vol: 0.5 }); mesa(); if (P.historia && P.historia.aoPC) P.historia.aoPC('login'); }, 350); };
      dig();
    };
    cx.appendChild(c); l.appendChild(cx); tela.appendChild(l);
  }
  // ---------------------------------------------------------------- area de trabalho
  const APPS = [
    ['registrar', '✎', 'Registrar observação'], ['ocorrencias', '☰', 'Ocorrências'], ['mensagens', '✉', 'Mensagens'], ['clima', '☁', 'Clima'],
    ['relatorios', '▤', 'Relatórios'], ['funcionarios', '☺', 'Funcionários'], ['documentos', '▦', 'Documentos'], ['antigo', '⌛', 'Arquivo antigo'], ['comparar', '⇄', 'Comparar fitas e relatórios']
  ];
  function mesa() {
    if (!PC.aberto) return;
    PC.desenhar3D('mesa');
    tela.innerHTML = ''; const m = el('div', 'mesa'); tela.appendChild(m);
    m.appendChild(el('div', 'logo')).innerHTML = 'NORWOOD<small>COMPANHIA FLORESTAL</small>';
    const ic = el('div', 'icones'); m.appendChild(ic);
    APPS.forEach(([id, sim, nome]) => {
      if (id === 'comparar' && !P.estado.flags.appComparar) return;
      const d = el('div', 'ic' + (novidade(id) ? ' novo' : '')); d.append(el('i', '', sim), document.createTextNode(nome)); d.onclick = () => abrirApp(id); ic.appendChild(d);
    });
    const barra = el('div', 'barra'), ini = el('div', 'ini', 'iniciar'), rel = el('div', 'rel', P.hora());
    ini.onclick = () => P.ui.pensar('Só tem "Desligar" e "Ajuda" nesse menu. A ajuda está vazia.');
    barra.append(ini, el('span', '', 'Usuário: e.miller · Torre Kestrel Ridge'), rel); m.appendChild(barra);
  }
  function novidade(id) {
    const D = PC.dados;
    if (id === 'mensagens') return D.emails.some(e => !e.lido);
    if (id === 'registrar') return !!P.estado.flags.pedeRegistro;
    if (id === 'comparar') return !P.estado.flags.comparou;
    return false;
  }
  function janela(titulo) {
    fecharJan();
    const j = el('div', 'jan'), t = el('div', 'tit'), x = el('span', 'x', '✕'); t.append(el('span', '', titulo), x); x.onclick = fecharJan;
    const c = el('div', 'cont'); j.append(t, c); tela.querySelector('.mesa').appendChild(j); janAtual = j; P.audio.bip(1200, 0.02, 0.02, 'sine');
    PC.desenhar3D('janela', titulo);
    return c;
  }
  function fecharJan() { if (janAtual) { janAtual.remove(); janAtual = null; PC.desenhar3D('mesa'); if (tela && tela.querySelector('.mesa')) mesa(); } }
  function erro(c, txt, sub) { const e = el('div', 'erro'), d = el('div'); d.append(el('b', '', txt), el('div', '', sub || '')); e.append(el('i', '', '⊗'), d); c.appendChild(e); P.audio.tocar('pc_erro', { vol: 0.5 }) || P.audio.bip(220, 0.25, 0.06, 'square'); }
  PC.mesa = () => mesa();

  // ---------------------------------------------------------------- aplicativos
  function abrirApp(id) {
    const D = PC.dados;
    if (P.historia && P.historia.aoPC && P.historia.aoPC('app', id) === false) return;
    if (id === 'registrar') {
      const c = janela('Registrar observação');
      c.appendChild(el('p', '', 'Toda observação deve ser registrada com a hora, o tipo e a direção. Registros falsos são falta grave.'));
      const f = el('div'); f.style.cssText = 'display:grid;grid-template-columns:120px 1fr;gap:8px;align-items:center;max-width:520px';
      const hora = document.createElement('input'); hora.value = P.hora(); hora.readOnly = true;
      const tipo = document.createElement('select'); ['Selecione...', 'Fumaça', 'Fogo', 'Pessoa', 'Veículo', 'Luz', 'Animal', 'Ruído', 'Clima', 'Outro'].forEach(t => { const o = document.createElement('option'); o.textContent = t; tipo.appendChild(o); });
      const dir = document.createElement('select'); ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'].forEach(t => { const o = document.createElement('option'); o.textContent = t; dir.appendChild(o); });
      const desc = document.createElement('textarea'); desc.rows = 4; desc.placeholder = 'Descreva o que viu (opcional)';
      f.append(el('span', '', 'Hora'), hora, el('span', '', 'Tipo'), tipo, el('span', '', 'Direção'), dir, el('span', '', 'Descrição'), desc);
      c.appendChild(f);
      const sugest = P.historia && P.historia.sugestaoRegistro && P.historia.sugestaoRegistro();
      if (sugest) { tipo.value = sugest.tipo; dir.value = sugest.dir; desc.value = sugest.desc; }
      const b = el('button', 'w', 'Salvar registro'); b.style.marginTop = '12px'; c.appendChild(b);
      b.onclick = () => {
        if (tipo.selectedIndex === 0) { P.audio.bip(220, 0.2, 0.05, 'square'); return; }
        const r = { dia: P.estado.dia, hora: P.hora(), tipo: tipo.value, dir: dir.value, desc: desc.value || '(sem descrição)' };
        P.estado.registros.push(r); P.estado.flags.pedeRegistro = false;
        c.innerHTML = ''; c.appendChild(el('p', '', 'Registro salvo: ' + r.hora + ' — ' + r.tipo + ' (' + r.dir + ').'));
        const resp = P.historia && P.historia.aoPC && P.historia.aoPC('registro', r);
        if (typeof resp === 'string') c.appendChild(el('p', '', resp));
      };
    } else if (id === 'ocorrencias') {
      const c = janela('Ocorrências — Torre Kestrel Ridge');
      const t = el('table'); t.innerHTML = '<tr><th>Data</th><th>Hora</th><th>Tipo</th><th>Dir.</th><th>Descrição</th><th>Operador</th></tr>';
      D.ocorrencias.forEach(o => { const tr = el('tr'); [o[0], o[1], o[2], o[3], o[4], o[5]].forEach(v => tr.appendChild(el('td', '', v))); t.appendChild(tr); });
      const meses = ['', '', '', '', '', '', '', '', '', '', '10'];
      P.estado.registros.forEach(r => { const tr = el('tr'); [String(11 + r.dia).padStart(2, '0') + '/10/2009', r.hora, r.tipo, r.dir, r.desc, 'e.miller'].forEach(v => tr.appendChild(el('td', '', v))); t.appendChild(tr); });
      c.appendChild(t);
      const b = el('button', 'w', 'Ver registros anteriores a 15/09/2009'); b.style.marginTop = '10px'; c.appendChild(b);
      b.onclick = () => abrirApp('antigo');
    } else if (id === 'mensagens') {
      const c = janela('Mensagens — e.miller@norwood-campo');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      const lista = D.emails.slice().reverse();
      const mostrar = (e, div) => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); div.classList.remove('nl'); e.lido = true; v.innerHTML = ''; v.append(el('b', '', e.assunto), el('div', '', 'De: ' + e.de + ' · ' + e.data)); v.lastChild.style.cssText = 'color:#666;font-size:11.5px;margin:4px 0 12px'; e.texto.forEach(p => v.appendChild(el('p', '', p))); if (P.historia && P.historia.aoPC) P.historia.aoPC('email', e.id); };
      if (!lista.length) v.textContent = 'Nenhuma mensagem.';
      lista.forEach((e, i) => { const div = el('div', e.lido ? '' : 'nl'); div.append(el('div', '', e.de), el('div', '', e.assunto)); div.lastChild.style.fontWeight = 'normal'; div.onclick = () => mostrar(e, div); l.appendChild(div); if (i === 0) mostrar(e, div); });
    } else if (id === 'clima') {
      const c = janela('Registro meteorológico');
      const t = el('table'); t.innerHTML = '<tr><th>Data</th><th>Hora</th><th>Temp.</th><th>Umidade</th><th>Vento</th><th>Condição</th></tr>';
      D.clima.forEach(o => { const tr = el('tr'); o.forEach(v => tr.appendChild(el('td', '', v))); t.appendChild(tr); });
      c.appendChild(t);
      if (P.estado.flags.pedeClima) { const b = el('button', 'w', 'Registrar leitura de agora'); b.style.marginTop = '10px'; c.appendChild(b); b.onclick = () => { D.clima.push([P.hora() && (String(11 + P.estado.dia).padStart(2, '0') + '/10'), P.hora(), '7 °C', '91%', 'NO 22 km/h', 'Nublado, pressão caindo']); P.estado.flags.pedeClima = false; abrirApp('clima'); if (P.historia && P.historia.aoPC) P.historia.aoPC('clima'); }; }
    } else if (id === 'relatorios') {
      const c = janela('Relatórios semanais enviados à central');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      D.relatorios.forEach((r, i) => { const div = el('div'); div.textContent = r.titulo; div.onclick = () => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); v.innerHTML = ''; v.appendChild(el('b', '', r.titulo)); r.texto.forEach(p => v.appendChild(el('p', '', p))); if (P.historia && P.historia.aoPC) P.historia.aoPC('relatorio', r.id); }; l.appendChild(div); if (i === 0) div.onclick(); });
    } else if (id === 'funcionarios') {
      const c = janela('Funcionários — acesso de operador');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      D.funcionarios.forEach((f, i) => { const div = el('div'); div.textContent = f.nome; div.onclick = () => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); v.innerHTML = ''; v.appendChild(el('b', '', f.nome)); const t = el('table'); f.campos.forEach(([a, b]) => { const tr = el('tr'); tr.append(el('th', '', a), el('td', '', b)); t.appendChild(tr); }); v.appendChild(t); if (f.obs) v.appendChild(el('p', '', f.obs)).style.marginTop = '10px'; if (P.historia && P.historia.aoPC) P.historia.aoPC('funcionario', f.id); }; l.appendChild(div); if (i === 0) div.onclick(); });
    } else if (id === 'documentos') {
      const c = janela('Documentos');
      const d = el('div', 'dois'), l = el('div', 'lst'), v = el('div'); d.append(l, v); c.appendChild(d);
      D.docs.forEach((f, i) => { const div = el('div'); div.textContent = (f.trava ? '🔒 ' : '') + f.nome; div.onclick = () => { l.querySelectorAll('div').forEach(x => x.classList.remove('sel')); div.classList.add('sel'); v.innerHTML = ''; if (f.trava) { erro(v, 'Arquivo protegido.', f.trava); if (P.historia && P.historia.aoPC) P.historia.aoPC('protegido', f.id); return; } v.appendChild(el('b', '', f.nome)); f.texto.forEach(p => v.appendChild(el('p', '', p))); if (P.historia && P.historia.aoPC) P.historia.aoPC('doc', f.id); }; l.appendChild(div); if (i === 0) div.onclick(); });
    } else if (id === 'antigo') {
      const c = janela('Arquivo antigo (até 15/09/2009)');
      const st = D.arquivoAntigo;
      if (st === 'indisponivel') erro(c, 'Registros antigos temporariamente indisponíveis.', 'O servidor da central não respondeu. Tente mais tarde.');
      else if (st === 'negado') { erro(c, 'Acesso não autorizado.', 'Esta conta não tem permissão para ver os registros de M. Turner. Tentativa registrada.'); }
      if (P.historia && P.historia.aoPC) P.historia.aoPC('antigo', st);
    } else if (id === 'comparar') {
      const c = janela('Comparar — anotações de e.miller');
      comparar(c);
    }
  }
  // ---------------------------------------------------------------- comparacao (dia 5)
  function comparar(c) {
    const C = P.COMPARAR; if (!C) return;
    c.appendChild(el('p', '', 'Escolha um relatório oficial e o trecho de fita que diz o contrário. Ache as contradições.'));
    const g = el('div', 'comp'), A = el('div', 'col'), B = el('div', 'col'); g.append(A, B); c.appendChild(g);
    const st = el('p', '', ''); st.style.marginTop = '10px'; c.appendChild(st);
    let selA = null, selB = null; const feitos = P.estado.flags.contradicoes = P.estado.flags.contradicoes || [];
    const ouvidas = P.estado.flags.fitasOuvidas || [];
    const marca = () => { st.textContent = 'Contradições encontradas: ' + feitos.length + ' de ' + C.pares.length + '.'; };
    C.oficial.forEach(o => { const d = el('div', feitos.includes(o.id) ? 'ok' : ''); d.innerHTML = '<b>' + o.data + '</b> — ' + o.txt; d.onclick = () => { if (feitos.includes(o.id)) return; A.querySelectorAll('div').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); selA = o.id; testar(); }; A.appendChild(d); });
    C.fitas.filter(f => ouvidas.includes(f.fita)).forEach(o => { const ja = C.pares.some(p => p[1] === o.id && feitos.includes(p[0])); const d = el('div', ja ? 'ok' : ''); d.innerHTML = '<b>' + o.data + '</b> — ' + o.txt; d.onclick = () => { if (ja) return; B.querySelectorAll('div').forEach(x => x.classList.remove('sel')); d.classList.add('sel'); selB = o.id; testar(); }; B.appendChild(d); });
    if (!B.children.length) B.appendChild(el('div', '', '(Ouça as fitas no toca-fitas para anotar os trechos.)'));
    function testar() {
      if (!selA || !selB) return;
      const ok = C.pares.some(p => p[0] === selA && p[1] === selB);
      if (ok) { feitos.push(selA); P.audio.bip(880, 0.08, 0.05, 'sine'); }
      else { st.textContent = 'Isso não prova nada. Uma coisa não contradiz a outra.'; P.audio.bip(220, 0.15, 0.05, 'square'); selA = selB = null; A.querySelectorAll('div').forEach(x => x.classList.remove('sel')); B.querySelectorAll('div').forEach(x => x.classList.remove('sel')); return; }
      c.innerHTML = ''; comparar(c);
      if (feitos.length >= C.pares.length && P.historia && P.historia.aoPC) { P.estado.flags.comparou = true; P.historia.aoPC('comparou'); }
    }
    marca();
  }
  // ---------------------------------------------------------------- tela no mundo 3D
  PC.desenhar3D = function (modo, sub) {
    const T = P.moveis && P.moveis.pc && P.moveis.pc.tela; if (!T) return; const g = T.g, w = T.c.width, h = T.c.height;
    g.save();
    if (modo === 'desligado' || P.estado.energia === false) { g.fillStyle = '#0b0d0c'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w * 0.35, h * 0.3, 10, w * 0.35, h * 0.3, w * 0.6); gr.addColorStop(0, 'rgba(90,100,100,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    else if (modo === 'boot') { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#bbb'; g.font = '16px monospace'; ['Phoenix AwardBIOS v6.00PG', 'Memory Test : 523264K OK', 'Iniciando NORWOOD 4.2 ...'].forEach((t, i) => g.fillText(t, 16, 30 + i * 22)); }
    else if (modo === 'login') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a4a6a'); gr.addColorStop(1, '#183048'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ece9d8'; g.fillRect(w * 0.25, h * 0.35, w * 0.5, h * 0.3); g.fillStyle = '#2a5a9a'; g.fillRect(w * 0.25, h * 0.35, w * 0.5, 22); }
    else if (modo === 'negado') { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#e01818'; g.font = 'bold 38px monospace'; g.textAlign = 'center'; g.fillText('ACESSO NÃO', w / 2, h / 2 - 10); g.fillText('AUTORIZADO.', w / 2, h / 2 + 34); }
    else if (modo === 'contrato') { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8d8d0'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText('NOVO FUNCIONÁRIO', w / 2, h / 2 - 14); g.fillStyle = '#5fd06a'; g.fillText('CONTRATO APROVADO', w / 2, h / 2 + 24); }
    else {
      const gr = g.createRadialGradient(w * 0.7, h * 0.4, 20, w * 0.6, h * 0.5, w); gr.addColorStop(0, '#3a7068'); gr.addColorStop(1, '#22443f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(14, 14 + i * 50, 36, 32); }
      g.fillStyle = 'rgba(255,255,255,.2)'; g.font = 'bold 34px Georgia'; g.textAlign = 'right'; g.fillText('NORWOOD', w - 30, h - 70);
      g.fillStyle = '#1f4fb8'; g.fillRect(0, h - 24, w, 24); g.fillStyle = '#2a8a2a'; g.fillRect(0, h - 24, 70, 24);
      if (modo === 'janela') { g.fillStyle = '#ece9d8'; g.fillRect(w * 0.12, h * 0.08, w * 0.76, h * 0.74); g.fillStyle = '#2a5a9a'; g.fillRect(w * 0.12, h * 0.08, w * 0.76, 20); g.fillStyle = '#fff'; g.fillRect(w * 0.13, h * 0.08 + 24, w * 0.74, h * 0.66); g.fillStyle = '#999'; for (let i = 0; i < 9; i++) g.fillRect(w * 0.15, h * 0.16 + i * 22, w * (0.3 + Math.random() * 0.35), 6); }
    }
    g.restore(); T.t.needsUpdate = true;
    if (P.moveis.ledPC) P.moveis.ledPC.material.color.set(PC.ligado && P.estado.energia !== false ? 0x30ff40 : 0x0a1a0a);
  };
  PC.desligar = () => { PC.ligado = false; PC.logado = false; if (PC._zumbido) { PC._zumbido.parar(0.3); PC._zumbido = null; } PC.desenhar3D('desligado'); };
  PC.ligarDireto = () => { PC.ligado = true; PC.logado = !!P.estado.flags.senhaPC; if (!PC._zumbido) PC._zumbido = P.audio.laco('pc_zumbido', { pos: P.moveis.pc.pos, vol: 0.35, canal: 'sfx', ref: 1, roll: 1.4 }); PC.desenhar3D(PC.logado ? 'mesa' : 'login'); };
})(J.p2);
