// Temporada 2 — interface: QTE (apertar na hora certa), falas (radio do Davi, a voz da criatura), contagem e cartao do papel
window.J = window.J || {};
J.T2 = J.T2 || {};
J.T2.ui = (() => {
  const $ = id => document.getElementById(id);
  let css = false;
  function estilo() {
    if (css) return; css = true;
    const st = document.createElement('style');
    st.textContent = `
#t2qte{position:fixed;inset:0;z-index:4;pointer-events:none;display:flex;align-items:center;justify-content:center;flex-direction:column;padding-bottom:16vh;box-sizing:border-box}
#t2qte.oculto{display:none}
#t2qte .t2tit{font-family:"Special Elite","Courier New",monospace;font-size:clamp(22px,4.2vw,40px);color:#f2e6d0;letter-spacing:2px;text-shadow:0 0 14px #000,0 0 3px #000;margin-bottom:10px;text-align:center;animation:t2pulsa .55s infinite alternate}
#t2qte .t2sub{font-size:clamp(14px,2.2vw,19px);color:#d8cfc0;text-shadow:0 0 8px #000;margin-bottom:18px;text-align:center;max-width:80vw}
#t2qte .t2area{position:relative;width:min(84vw,760px);height:clamp(120px,24vh,200px)}
#t2qte .t2tecla{position:absolute;top:50%;width:clamp(86px,13vw,124px);height:clamp(86px,13vw,124px);margin:calc(clamp(86px,13vw,124px)/-2) 0 0 calc(clamp(86px,13vw,124px)/-2);border-radius:20px;
  background:radial-gradient(circle at 50% 40%,#3a0d10,#140405 70%);border:3px solid #e8001e;color:#fff;display:flex;align-items:center;justify-content:center;
  font:700 clamp(30px,5vw,48px)/1 "Special Elite","Courier New",monospace;box-shadow:0 0 22px rgba(232,0,30,.55),inset 0 0 18px rgba(0,0,0,.8);pointer-events:auto;cursor:pointer;
  -webkit-user-select:none;user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent;transition:transform .08s}
#t2qte .t2tecla.espaco{width:clamp(170px,26vw,240px);margin-left:calc(clamp(170px,26vw,240px)/-2);font-size:clamp(20px,3.2vw,30px)}
#t2qte .t2tecla.toque{border-radius:50%;font-size:clamp(17px,3vw,24px);width:clamp(110px,17vw,150px);height:clamp(110px,17vw,150px);margin:calc(clamp(110px,17vw,150px)/-2) 0 0 calc(clamp(110px,17vw,150px)/-2)}
#t2qte .t2tecla.ok{border-color:#5dff7a;box-shadow:0 0 30px rgba(93,255,122,.7);transform:scale(1.12)}
#t2qte .t2tecla.erro{border-color:#ff3030;background:#5a0006;transform:scale(.9)}
#t2qte .t2anel{position:absolute;inset:-12px;border-radius:26px;pointer-events:none;background:conic-gradient(#e8001e var(--p,100%),transparent 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 calc(100% - 6px));mask:radial-gradient(farthest-side,transparent calc(100% - 7px),#000 calc(100% - 6px))}
#t2qte .t2tecla.toque .t2anel{border-radius:50%}
#t2qte .t2tecla.espaco .t2anel{inset:auto 14px 9px 14px;height:6px;border-radius:3px;background:linear-gradient(90deg,#e8001e var(--p,100%),rgba(255,255,255,.14) 0);-webkit-mask:none;mask:none}
#t2qte .t2barra{width:min(70vw,520px);height:10px;margin-top:22px;background:rgba(0,0,0,.6);border:1px solid #5a1a1a;border-radius:6px;overflow:hidden}
#t2qte .t2barra i{display:block;height:100%;width:var(--p,100%);background:linear-gradient(90deg,#e8001e,#ff7a30);transition:width .1s linear}
#t2qte .t2cont{margin-top:8px;font-size:16px;color:#d8cfc0;text-shadow:0 0 6px #000;background:rgba(0,0,0,.6);padding:2px 12px;border-radius:4px}
#t2qte .t2perigo{margin-top:4px;font-size:14px;color:#ff8a7a;text-shadow:0 0 6px #000;letter-spacing:1px;background:rgba(0,0,0,.6);padding:2px 12px;border-radius:4px}
#t2qte .t2perigo:empty,#t2qte .t2cont:empty{display:none}
@keyframes t2pulsa{from{opacity:.8}to{opacity:1;transform:scale(1.03)}}
#t2falas{position:fixed;left:50%;bottom:calc(3% + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:4;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:6px;width:min(92vw,640px)}
.modoToque #t2falas{bottom:auto;top:22%;left:37%;width:min(44vw,440px)}
.modoToque.t2qteAtivo #t2falas{top:auto;bottom:calc(2% + env(safe-area-inset-bottom))}
.modoToque.t2qteAtivo #legendas{opacity:0}
.modoToque #t2falas div{font-size:15px;padding:4px 10px}
.modoToque.t2comFala #espectador{top:calc(22% + var(--t2falasH,0px) + 6px)}
#t2falas div{background:rgba(6,4,4,.82);border-left:3px solid #8a8a8a;padding:6px 14px;font-size:18px;color:#efe8dc;transition:opacity .7s;text-align:left;max-width:100%}
#t2falas div b{font-weight:700;margin-right:6px;letter-spacing:.3px}
#t2falas div.radio{border-left-color:#5dc8ff}#t2falas div.radio b{color:#8fd8ff}
#t2falas div.estranha{border-left-color:#e8001e}#t2falas div.estranha b{color:#ff9a8a}
#t2falas div.voce{border-left-color:#e6c86a}#t2falas div.voce b{color:#f0d890}
#t2falas div.some{opacity:0}
.legendaGrande #t2falas div{font-size:23px}
.legendaGrande.modoToque #t2falas div{font-size:19px}
.modoToque #t2qte{padding-right:26vw}
.modoToque #t2qte .t2area{width:min(66vw,560px)}
.modoToque #t2qte .t2barra{width:min(56vw,480px)}
.modoToque #t2qte .t2sub{max-width:66vw}
#t2conta{position:fixed;left:50%;top:30%;transform:translate(-50%,-50%);z-index:4;pointer-events:none;font:700 clamp(54px,11vw,110px)/1 "Special Elite","Courier New",monospace;color:#fff;text-shadow:0 0 24px #e8001e,0 0 6px #000;opacity:0;transition:opacity .15s}
#t2conta.mostra{opacity:1}
#t2papel{position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:4;pointer-events:none;text-align:center;opacity:0;transition:opacity 1s;padding:22px 56px;background:radial-gradient(ellipse at center,rgba(0,0,0,.62),rgba(0,0,0,.35) 55%,rgba(0,0,0,0) 75%)}
#t2papel.mostra{opacity:1}
#t2papel.rapido{transition:opacity .2s}
.modoToque #t2papel{left:37%;top:auto;bottom:calc(5% + env(safe-area-inset-bottom));transform:translate(-50%,0);width:min(62vw,560px);box-sizing:border-box;padding:12px 24px}
.modoToque #t2papel strong{font-size:clamp(24px,4.4vw,40px)}
.modoToque #t2papel span{font-size:15px}
#t2papel small{display:block;font-size:15px;letter-spacing:4px;color:#c8b8a0;text-transform:uppercase}
#t2papel strong{display:block;font:400 clamp(30px,5vw,52px)/1.1 "Special Elite","Courier New",monospace;color:#f2e6d0;text-shadow:0 0 18px #000;margin:6px 0}
#t2papel span{display:block;font-size:17px;color:#d8cfc0;text-shadow:0 0 8px #000;max-width:min(80vw,560px);margin:0 auto}
`;
    document.head.appendChild(st);
  }
  function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function raiz(id) { estilo(); let e = $(id); if (!e) { e = el('div'); e.id = id; document.body.appendChild(e); } return e; }

  // ---------- falas (sempre aparecem: nao dependem das legendas estarem ligadas) ----------
  // tipo: 'radio' (Davi no walkie-talkie), 'estranha' (a criatura imitando alguem), 'voce', ou nada
  function fala(quem, txt, tipo, seg) {
    const box = raiz('t2falas'), d = el('div', tipo || '');
    if (quem) d.appendChild(el('b', '', quem + (tipo === 'radio' ? ' (rádio):' : ':')));
    d.appendChild(document.createTextNode('"' + txt + '"')); box.appendChild(d);
    // no celular cabem menos falas (2; durante o QTE, 1) sem cobrir os botoes
    const max = J.toque && J.toque.ativo ? (Q && Q.ativo ? 1 : 2) : 3;
    while (box.children.length > max) box.firstChild.remove();
    marcarFalas();
    const s = (seg || Math.min(7, 2.6 + txt.length * 0.055)) * 1000;
    setTimeout(() => d.classList.add('some'), s); setTimeout(() => { d.remove(); marcarFalas(); }, s + 800);
    if (tipo === 'radio' && J.T2.som) { J.T2.som.radio(false); setTimeout(() => J.T2.som.radio(true), Math.min(s, 2600)); }
  }
  function limparFalas() { const b = $('t2falas'); if (b) b.innerHTML = ''; marcarFalas(); }
  function marcarFalas() { const b = $('t2falas'), n = b ? b.children.length : 0; document.body.classList.toggle('t2comFala', n > 0); if (n) document.documentElement.style.setProperty('--t2falasH', b.offsetHeight + 'px'); }
  // ---------- contagem grande no meio da tela (3, 2, 1, AGORA!) ----------
  let tConta = 0;
  function contagem(txt, seg) { const c = raiz('t2conta'); c.textContent = txt; c.classList.add('mostra'); clearTimeout(tConta); tConta = setTimeout(() => c.classList.remove('mostra'), (seg || 0.9) * 1000); }
  // ---------- cartao do papel no comeco (quem voce e nesta temporada) ----------
  function papel(sub, titulo, texto, seg) {
    const p = raiz('t2papel'); p.classList.remove('rapido'); p.innerHTML = ''; p.append(el('small', '', sub), el('strong', '', titulo), el('span', '', texto)); p.classList.add('mostra');
    clearTimeout(papel.t); papel.t = setTimeout(() => p.classList.remove('mostra'), (seg || 4.5) * 1000);
  }

  // ---------- QTE ----------
  // o: { titulo, sub, modo: 'sequencia'|'martelar', n (acertos), janela (s por tecla), tempo (s no total, martelar), teclas,
  //      perigo: () => 0..1 (barra), textoPerigo(p), contador: () => texto, aoAcerto(k), aoErro(), aoFim(ok) }
  const TECLAS = [['KeyQ', 'Q'], ['KeyX', 'X'], ['KeyZ', 'Z'], ['KeyT', 'T'], ['KeyB', 'B'], ['Space', 'ESPAÇO']];
  let Q = null;
  function iniciarQTE(o) {
    pararQTE(true);
    { const pp = $('t2papel'); if (pp && pp.classList.contains('mostra')) { pp.classList.add('rapido'); pp.classList.remove('mostra'); } }
    const box = raiz('t2qte'); box.innerHTML = ''; box.classList.remove('oculto');
    const toque = !!(J.toque && J.toque.ativo);
    document.body.classList.add('t2qteAtivo');
    if (toque) { const fb = $('t2falas'); if (fb) { while (fb.children.length > 1) fb.firstChild.remove(); marcarFalas(); } }
    const tit = el('div', 't2tit', o.titulo || 'AGORA!'), sub = el('div', 't2sub', o.sub || (toque ? 'Toque no botão vermelho quando ele aparecer!' : 'Aperte a tecla que aparecer!'));
    const area = el('div', 't2area'), barra = el('div', 't2barra'), bi = el('i'), cont = el('div', 't2cont'), per = el('div', 't2perigo');
    barra.appendChild(bi); box.append(tit, sub, area, barra, cont, per);
    Q = { o, box, area, bi, cont, per, toque, k: 0, erros: 0, alvo: null, tJan: 0, tTotal: 0, ativo: true, botao: null, anel: null, espera: 0.35 };
    const ouvir = e => {
      if (!Q || !Q.ativo) return;
      if (e.code === 'Escape') return; // deixa pausar
      const conhecida = TECLAS.some(t => t[0] === e.code);
      if (!conhecida) return;
      e.preventDefault(); e.stopPropagation();
      if (e.repeat) return;
      if (Q.alvo && e.code === Q.alvo[0]) acertar(); else if (Q.alvo || Q.o.modo === 'martelar') errar();
    };
    Q.ouvir = ouvir; addEventListener('keydown', ouvir, true);
    if (o.modo === 'martelar') proxima(true);
    atualizarTexto();
    return Q;
  }
  function atualizarTexto() { if (!Q) return; const o = Q.o, tx = o.contador ? o.contador() : o.modo === 'martelar' ? (Q.k + ' / ' + o.n) : ('Acertos: ' + Q.k + ' / ' + o.n); if (tx !== Q.ultTx) { Q.ultTx = tx; Q.cont.textContent = tx; } }
  function proxima(primeira) {
    if (!Q) return; const o = Q.o; Q.area.innerHTML = '';
    let t = o.modo === 'martelar' ? (Q.alvo || TECLAS[0]) : TECLAS[Math.floor(Math.random() * (Q.toque ? 1 : TECLAS.length))];
    if (o.teclaFixa) t = TECLAS.find(q => q[0] === o.teclaFixa) || t;
    Q.alvo = t; Q.tJan = 0;
    const b = el('div', 't2tecla' + (Q.toque ? ' toque' : t[0] === 'Space' ? ' espaco' : ''));
    b.textContent = Q.toque ? (o.rotuloToque || 'TOQUE!') : t[1];
    const anel = el('div', 't2anel'); b.appendChild(anel);
    // posicao: no celular muda de lugar (esquerda, meio, direita) para o dedo ter que procurar; no PC fica no meio
    let pos = Q.toque && o.modo !== 'martelar' ? [22, 50, 78][Math.floor(Math.random() * 3)] : 50;
    if (Q.toque) {
      const ra = Q.area.getBoundingClientRect(), raio = Math.max(55, Math.min(75, innerWidth * 0.085)) + 10;
      const bts = [...document.querySelectorAll('.btoque')].map(x => x.getBoundingClientRect()).filter(x => x.width > 0 && x.bottom > ra.top && x.top < ra.bottom);
      const lim = bts.length ? Math.min(...bts.map(x => x.left)) : innerWidth;
      if (ra.width > 0) pos = Math.max(0, (Math.min(ra.left + ra.width * pos / 100, Math.min(ra.right, lim) - raio) - ra.left) / ra.width * 100);
    }
    b.style.left = pos + '%';
    const tocar = e => { // (o mesmo dedo avisa duas vezes, pointerdown e touchstart: conta uma so)
      e.preventDefault(); e.stopPropagation(); if (!Q || !Q.ativo || !Q.alvo) return; const ag = performance.now(); if (e.type === 'touchstart' && ag - (Q.dedo || -999) < 500) return; if (e.type === 'pointerdown') Q.dedo = ag; acertar();
    };
    b.addEventListener('pointerdown', tocar); b.addEventListener('touchstart', tocar, { passive: false });
    Q.area.appendChild(b); Q.botao = b; Q.anel = anel;
    if (!primeira && o.modo !== 'martelar') { b.style.opacity = 0; requestAnimationFrame(() => { if (b) b.style.opacity = 1; }); }
  }
  function acertar() {
    const o = Q.o; Q.k++;
    if (Q.botao) { Q.botao.classList.add('ok'); const b = Q.botao; setTimeout(() => b.classList.remove('ok'), 90); }
    if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) {}
    if (o.aoAcerto) o.aoAcerto(Q.k);
    atualizarTexto();
    if (!Q) return;
    if (Q.k >= o.n) { terminar(true); return; }
    if (o.modo !== 'martelar') { Q.alvo = null; Q.area.innerHTML = ''; Q.espera = 0.18 + Math.random() * 0.25; }
  }
  function errar() {
    const o = Q.o; Q.erros++;
    if (Q.botao) { Q.botao.classList.add('erro'); const b = Q.botao; setTimeout(() => b.classList.remove('erro'), 160); }
    if (o.aoErro) o.aoErro(Q.erros);
    if (Q && o.modo !== 'martelar') { Q.alvo = null; Q.area.innerHTML = ''; Q.espera = 0.45; }
  }
  // chamada todo quadro pelo roteiro
  function atualizarQTE(dt) {
    if (!Q || !Q.ativo) return; const o = Q.o; Q.tTotal += dt;
    if (o.contador) atualizarTexto();
    if (o.perigo) { const p = Math.max(0, Math.min(1, o.perigo())); Q.bi.style.setProperty('--p', Math.round(p * 100) + '%'); Q.per.textContent = o.textoPerigo ? o.textoPerigo(p) : ''; }
    if (o.modo === 'martelar') { if (o.tempo && Q.tTotal >= o.tempo) terminar(false); return; }
    if (!Q.alvo) { Q.espera -= dt; if (Q.espera <= 0) proxima(); return; }
    Q.tJan += dt; const jan = o.janela || 1.4;
    if (Q.anel) Q.anel.style.setProperty('--p', Math.max(0, 100 - Q.tJan / jan * 100).toFixed(1) + '%');
    if (Q.tJan >= jan) errar();
  }
  function terminar(ok) { if (!Q) return; const o = Q.o; pararQTE(); if (o.aoFim) o.aoFim(ok); }
  function pararQTE(semAviso) {
    document.body.classList.remove('t2qteAtivo');
    if (!Q) return; Q.ativo = false; removeEventListener('keydown', Q.ouvir, true);
    const b = Q.box; b.classList.add('oculto'); b.innerHTML = ''; Q = null;
  }
  function limpar() { pararQTE(true); limparFalas(); ['t2conta', 't2papel'].forEach(id => { const e = $(id); if (e) e.classList.remove('mostra'); }); }
  return { fala, limparFalas, contagem, papel, iniciarQTE, atualizarQTE, pararQTE, limpar, get qteAtivo() { return !!(Q && Q.ativo); } };
})();
