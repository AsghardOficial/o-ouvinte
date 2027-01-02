/* ============================================================================
   18b_gaveta: o menu que abre do lado esquerdo. ITENS (objetos, poderes e
   bonecos, com busca e categorias), MUNDO (mapas e clima) e OPCOES (som, jogo,
   tela, caderno e como jogar).
   ========================================================================== */
const CORES = { itens: '#ffab5c', objetos: '#ffab5c', poderes: '#b48cff', bonecos: '#6fe08a', mundo: '#5fcfff', opcoes: '#c9cfe6' };
const SUBS = [['objetos', 'OBJETOS'], ['poderes', 'PODERES'], ['bonecos', 'BONECOS']];
const SECOES = { // cada categoria: codigo, nome e o desenho da faixa da esquerda
  objetos: [['corpo', 'CORPO A CORPO', 'machado'], ['armas', 'ARMAS', 'fuzil'], ['bum', 'EXPLOSIVOS', 'granada'], ['pesado', 'PESADOS', 'bigorna'], ['cura', 'CURA', 'pocao'], ['enge', 'ENGENHOCAS', 'motor']],
  poderes: [['elem', 'ELEMENTOS', 'e_fogo'], ['liquidos', 'LÍQUIDOS', 'e_agua'], ['pos', 'PÓS', 'e_areia'], ['cores', 'CORES', 'c_rosa'], ['potes', 'POTES', 'v_balao'], ['obra', 'CONSTRUÇÃO', 'obra'], ['energia', 'ENERGIA', 'e_faisca'], ['impacto', 'IMPACTO', 'bombeiro'], ['dominios', 'DOMÍNIOS', 'd_sino'], ['anime', 'ANIME', 'galaxia'], ['cosmico', 'CÓSMICO', 'planeta']],
  bonecos: [['boneco', 'BONECOS', 'b_boneco'], ['bicho', 'BICHOS', 'tubarao']],
};
const POSTO = { raio: 'energia', solar: 'energia', dragao: 'energia', e_faisca: 'energia', e_plasma: 'energia', calor: 'energia', tesla: 'armas', punho: 'impacto', meteoro: 'impacto', terremoto: 'impacto', onda: 'impacto', redemoinho: 'impacto', bombeiro: 'impacto', buraco: 'cosmico', estrelas: 'cosmico', portal: 'cosmico', domo: 'cosmico', pausa: 'cosmico', mente: 'cosmico', gigante: 'cosmico', mini: 'cosmico', tecido: 'cosmico', e_cimento: 'pos' };
const secaoDe = f => f.dominio ? 'dominios' : POSTO[f.id] || (f.cat === 'pancada' || f.cat === 'corte' ? 'corpo' : f.cat === 'elem' ? ({ Blocos: 'obra', 'Líquidos': 'liquidos', 'Pós': 'pos', Cores: 'cores', Potes: 'potes' }[f.gr] || 'elem') : { tiro: 'armas', bum: 'bum', treco: 'pesado', cura: 'cura', enge: 'enge', poder: 'anime', bicho: 'bicho', boneco: 'boneco' }[f.cat]);
const PRIMEIROS = ['taco', 'marreta', 'pedecabra', 'espada', 'machado', 'motosserra', 'estrela', 'facao', 'lamina', 'fuzil', 'rifle', 'bacamarte', 'granada', 'bomba', 'dinamite', 'bigorna', 'piano', 'cofre', 'costurar', 'seringa', 'e_fogo', 'e_azul', 'frio', 'e_agua', 'e_leite', 'e_cola', 'e_boricada', 'e_slime', 'e_perox', 'e_sabao', 'e_oleo', 'e_lava', 'e_acido', 'e_gasolina', 'e_vinagre', 'e_refri', 'e_recheio', 'e_areia', 'e_cacau', 'e_acucar', 'e_farinha', 'e_bicarb', 'e_fermento', 'e_iodeto', 'e_sal', 'e_cafepo', 'e_milho', 'v_colher', 'v_copo', 'v_jarra', 'v_balao', 'v_fogao', 'e_pedra', 'e_tijolo', 'e_madeira', 'e_faisca', 'raio', 'solar', 'bombeiro', 'punho', 'meteoro', 'disco2', 'lua', 'negra', 'elastico', 'fogopunho', 'eragelo', 'espelhos', 'tita', 'flor', 'buraco'];
const itensDe = sec => { const o = f => { const k = PRIMEIROS.indexOf(f.id); return k < 0 ? 999 : k; }; return (sec === 'boneco' ? BONECOS : ITENS.filter(f => f.cat !== 'oculto' && secaoDe(f) === sec)).map((f, k) => [o(f), k, f]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]); };

/* ---------- nomes: cabem em duas linhas; palavra comprida separa em silabas ---------- */
const _largL = {}; let _penaL = null;
function larguraL(s, fonte = 'Lab') { if (!_penaL) { _penaL = document.createElement('canvas').getContext('2d'); } let n = 0; for (const ch of s) { const k = fonte + ch; if (_largL[k] === undefined) { _penaL.font = '8px ' + fonte; _largL[k] = Math.round(_penaL.measureText(ch).width); } n += _largL[k]; } return n - 1; }
function silabas(p) {
  const V = c => c !== undefined && 'AEIOUÁÀÂÃÉÊÍÓÔÕÚÜ'.includes(c), junto = (a, b) => 'LR'.includes(b) && 'BCDFGPTV'.includes(a) || b === 'H' && 'CLN'.includes(a) || b === 'U' && 'QG'.includes(a), r = []; let a = '';
  for (let i = 0; i < p.length; i++) { a += p[i]; const n = p[i + 1], m = p[i + 2]; if (n === undefined) break; if (p[i] === '-') { r.push(a); a = ''; } else if (V(p[i])) { if (!V(n) && n !== '-' && (V(m) || m !== undefined && junto(n, m))) { r.push(a); a = ''; } } else if ([...a].some(V) && !V(n) && !junto(p[i], n) && !(n === 'S' && !V(m))) { r.push(a); a = ''; } } r.push(a); return r;
}
function quebraNome(nome, max) {
  const P = nome.toUpperCase().split(' '), F = []; for (const p of P) { if (larguraL(p) <= max) { F.push(p); continue; } const s = silabas(p); let me = null; for (let k = 1; k < s.length; k++) { const a = s.slice(0, k).join(''), b = s.slice(k).join(''), A = a.endsWith('-') ? a : a + '-', m = Math.max(larguraL(A), larguraL(b)); if (a.length > 1 && b.length > 2 && (!me || m < me[0])) me = [m, A, b]; } if (me) F.push(me[1] + '\n', me[2]); else F.push(p); }
  const limpo = L => L.map(s => s.replace('\n', '')).join(' '); if (F.length === P.length && larguraL(limpo(F)) <= max) return [limpo(F)]; let me = null; for (let k = 1; k < F.length; k++) { if (F.slice(0, k - 1).some(s => s.endsWith('\n')) || F.slice(k, -1).some(s => s.endsWith('\n'))) continue; const a = limpo(F.slice(0, k)), b = limpo(F.slice(k)), m = Math.max(larguraL(a), larguraL(b)); if (!me || m < me[0]) me = [m, a, b]; } return me ? [me[1], me[2]] : [limpo(F)];
}
const nomeEm = (nome, max) => { const L = quebraNome(nome, max); return el('span', 'nome' + (L[1] && /[ÁÀÂÃÉÊÍÓÔÕÚÜ]/.test(L[1]) ? ' ac' : ''), L.map(l => el('span', '', l))); };

/* ---------- cartas ---------- */
const _aba = {}, _rola = {};                       // listas prontas e onde cada uma parou
let _olho = null;                                  // desenha so o que aparece na tela
function preguica(e, f) { e._f = f; if (_olho) _olho.observe(e); else f(); }
function cartaItem(f) { const b = toqueEm('carta', f.nome, () => { escolhe(f); if (cfg.fecha) fechaGaveta(); }, nomeEm(f.nome, Math.floor(45.2 * med.u / med.w))); b.dataset.i = f.id; preguica(b, () => b.prepend(icone(f, 26.6))); return b; }
function capaMapa(M) { // miniatura: desenhada (laboratorio) ou tirada da foto do mapa
  const c = document.createElement('canvas'); c.className = 'capa ic'; if (M.mini) { const o = miniSala(M.mini); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); return c; }
  c.width = 76; c.height = 40; const s = CAPAS[M.id]; if (s) { const i = new Image(); i.onload = () => { const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 76, 40); x.fillStyle = 'rgba(20,21,26,.9)'; x.fillRect(0, 0, 76, 1); x.fillRect(0, 0, 1, 40); x.fillRect(75, 0, 1, 40); }; i.src = s; } return c;
}
function cartaMapa(M) { const b = toqueEm('carta', M.nome, () => { vaiPara(M.id); if (cfg.fecha) fechaGaveta(); else marcaCartas(); }, nomeEm(M.nome, 90), M.num ? el('span', 'num', String(M.num)) : null); b.dataset.m = M.id; preguica(b, () => b.prepend(capaMapa(M))); return b; }
function marcaCartas() { if (!ui.lista) return; for (const c of ui.lista.querySelectorAll('.carta')) c.classList.toggle('sel', c.dataset.i ? c.dataset.i === item1.id : c.dataset.m === (mapaAtual && mapaAtual.id)); }
const titulo = (nome, n) => el('div', 'secao', nome, n === undefined ? null : el('small', '', String(n)));

/* ---------- linhas de escolha ---------- */
const escolhas = (lista, atual, muda) => { const d = el('div', 'escolhas deg'); for (const [v, n] of lista) { const b = toqueEm('deg' + (v === atual ? ' sel' : ''), n, () => { for (const q of d.children) q.classList.remove('sel'); b.classList.add('sel'); som('tecla', undefined, .5); muda(v); }, n); d.append(b); } return d; };
const linhaOp = (nome, sub, larga, ...x) => el('div', 'linha' + (larga ? ' larga' : ''), el('span', '', nome, sub ? el('small', '', sub) : null), x);
const simNao = (nome, sub, k, muda) => linhaOp(nome, sub, false, escolhas([[true, 'Sim'], [false, 'Não']], !!cfg[k], v => { cfg[k] = v; if (muda) muda(v); aplicaOp(); }));
const volumeOp = (nome, k) => { const n = el('b', '', String(cfg[k])), m = d => { cfg[k] = lim(cfg[k] + d, 0, 10); n.textContent = cfg[k]; aplicaOp(); som('tecla', undefined, .6); }; return linhaOp(nome, null, false, el('div', 'escolhas deg', toqueEm('', nome + ' mais baixo', () => m(-1), '-'), n, toqueEm('', nome + ' mais alto', () => m(1), '+'))); };
const acao = (nome, f, c = '') => toqueEm('acao ' + c, nome, f, nome);
const folha = (f, nome, texto, c = '') => { const q = el('div', 'quadro'), p = el('div', 'pag ' + c, q, el('div', '', el('b', '', nome), texto)); if (typeof f === 'string') q.textContent = f; else preguica(p, () => q.append(figura(f, 16))); return p; };

/* ---------- o que cada aba mostra ---------- */
function listaItens(sub) { const no = el('div'), secs = []; for (const [id, nome] of SECOES[sub]) { const L = itensDe(id), h = titulo(nome, L.length); no.append(h, el('div', 'grade', L.map(cartaItem))); secs.push([id, h]); } return { no, secs }; }
function listaMundo() {
  const no = el('div'); no.append(titulo('MAPAS', MAPAS.length), el('div', 'grade mapas', MAPAS.map(cartaMapa)), titulo('CLIMA'),
    linhaOp('Gravidade', 'O peso de tudo.', true, escolhas([[0, 'Zero'], [.17, 'Lua'], [1, 'Normal'], [2, 'Forte'], [-.35, 'Teto']], clima.g, v => { clima.g = v; acordaTudo(); })), linhaOp('Vento', 'Carrega fumaça e coisas leves.', true, escolhas([[-1.4, '««'], [-.5, '«'], [0, 'Sem'], [.5, '»'], [1.4, '»»']], clima.vento, v => { clima.vento = v; })),
    linhaOp('Temperatura', 'Abaixo de 0 a água congela.', true, escolhas([[-30, 'Gelo'], [5, 'Frio'], [22, 'Normal'], [45, 'Calor'], [130, 'Forno']], clima.temp, v => { mudaTemperatura(v); })), linhaOp('Luz', 'No escuro o fogo brilha mais.', true, escolhas([[1, 'Acesa'], [.55, 'Fraca'], [.2, 'Noite']], video.claridade || 1, mudaLuz)),
    titulo('LIMPAR'), el('div', 'acoes', acao('Só objetos', () => { limpa('objetos'); fechaGaveta(); }), acao('Só restos', () => { limpa('restos'); fechaGaveta(); }), acao('Limpar tudo', () => { limpa('tudo'); fechaGaveta(); }), acao('Recomeçar', () => { recomeca(); fechaGaveta(); }, 'verm'))); return { no, secs: [] };
}
function listaOpcoes() {
  const no = el('div'), marca = (id, e) => { e.dataset.p = id; return e; }; let tel = null; if (document.fullscreenEnabled && document.documentElement.requestFullscreen) tel = linhaOp('Tela cheia', null, false, escolhas([[true, 'Sim'], [false, 'Não']], !!document.fullscreenElement, v => { const p = v ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.fullscreenElement && document.exitFullscreen(); if (p && p.catch) p.catch(() => { }); }));
  no.append(titulo('SOM'), volumeOp('Som', 'som'), volumeOp('Música', 'musica'), simNao('Sem som', 'Cala tudo de uma vez.', 'mudo'), titulo('JOGO'), linhaOp('Cor do sangue', null, true, escolhas([['vermelha', 'Vermelho'], ['azul', 'Azul'], ['verde', 'Verde'], ['rosa', 'Rosa'], ['arcoiris', 'Cores'], ['nada', 'Sem']], cfg.gosma, v => { cfg.gosma = v; aplicaOp(); })), simNao('Boneco passeia', 'Anda sozinho quando está bem.', 'passeia'), simNao('Largar a arma', 'Ao soltar o dedo, ela cai no chão.', 'larga'), simNao('Fechar o menu', 'Fecha sozinho quando você escolhe.', 'fecha'), simNao('Nome do poder', 'Aparece grande na tela.', 'faixa'),
    titulo('TELA'), simNao('Câmera segue', 'Quando a tela está de perto.', 'segue'), simNao('Luz bonita', 'Escolha Não se o aparelho esquentar.', 'bonito'), tel || '', marca('caderno', titulo('CADERNO', `${_sabe.size}/${CADERNO.length}`)));
  for (const p of CADERNO) { const tem = sabe(p.id); no.append(marca('pag_' + p.id, folha(tem ? ITEM[p.icone] || FIG.livro : '?', tem ? p.nome : '? ? ?', tem ? p.fato : p.pista, tem ? '' : 'falta'))); }
  no.append(el('div', 'acoes', acao('Apagar caderno', b => { if (b._c) { esqueceTudo(); b.textContent = 'Apagado'; } else { b._c = true; b.textContent = 'Toque de novo'; } }, 'verm')), marca('ajuda', titulo('COMO JOGAR')));
  for (const [f, n, t] of [[MAO, 'Mão', 'Segure o boneco ou qualquer coisa e arraste. No vazio, move a câmera.'], [ITEM.marreta, 'Itens', 'Toque no item da esquerda para abrir o menu. Escolha e toque na cena.'], [ITEM.e_gasolina, 'Elementos', 'Pinte com o dedo e misture: gasolina e fogo, água e óleo, sal e gelo.'], [ITEM.solar, 'Poderes', 'Segure para carregar e solte. Alguns seguem o seu dedo.'], [FIG.giraE, 'Girar', 'Vira o objeto antes de soltar, ou muda o lado do golpe e do tiro.'], [FIG.gente, 'Bonecos', 'Escolha um boneco no menu e toque onde ele deve nascer.'], [FIG.reinicia, 'Recomeçar', 'O mapa volta ao começo.'], [FIG.desfaz, 'Desfazer', 'Volta o que você acabou de fazer.'], ['+', 'Zoom', 'Dois dedos aproximam e movem a tela. No computador, use a rodinha.'], [FIG.livro, 'Caderno', `Cada reação nova vira uma página. São ${CADERNO.length}!`]]) no.append(folha(f, n, t)); return { no, secs: [] };
}
const semAcento = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function listaBusca(t) { const q = semAcento(t).split(/\s+/).filter(Boolean), nomeSec = f => { for (const s in SECOES) for (const c of SECOES[s]) if (c[0] === secaoDe(f)) return c[1]; return ''; }, L = ITENS.concat(BONECOS).filter(f => { if (f.cat === 'oculto') return false; const n = semAcento(f.nome + ' ' + nomeSec(f)); return q.every(p => n.includes(p)); }), no = el('div'); no.append(titulo('ACHADOS', L.length), L.length ? el('div', 'grade', L.map(cartaItem)) : el('div', 'vazia', 'NADA COM ESSE NOME')); return { no, secs: [] }; }

/* ---------- abrir, trocar de aba e fechar ---------- */
let _agoraL = null;                                // a lista que esta na tela
const chaveL = () => cfg.aba === 'itens' ? (ui.busca.value.trim() ? 'busca' : cfg.sub) : cfg.aba;
function montaLista() {
  if (_agoraL) _rola[_agoraL.ch] = ui.lista.scrollTop; const ch = chaveL(), G = ui.gaveta; let L; if (ch === 'mundo') L = listaMundo(); else if (ch === 'opcoes') L = listaOpcoes(); else if (ch === 'busca') L = listaBusca(ui.busca.value); else L = _aba[ch] || (_aba[ch] = listaItens(ch)); L.ch = ch; _agoraL = L;
  const cor = cfg.aba === 'itens' ? CORES[cfg.sub] : CORES[cfg.aba], c = hex(cor), t = (b, k) => paraHex(mix(hex(b), c, k * 256)), st = G.style; st.setProperty('--cor', cor); st.setProperty('--cor1', CORES[cfg.aba]); [['--s1', '#1c1f2e', .2], ['--s2', '#171a29', .2], ['--s3', '#10121e', .12], ['--s4', '#0f101c', .08], ['--s5', '#343746', .34]].forEach(([n, b, k]) => st.setProperty(n, t(b, k)));
  G.classList.toggle('solta', cfg.aba !== 'itens'); for (const b of ui.abas1.children) b.classList.toggle('sel', b.dataset.a === cfg.aba); for (const b of ui.abas2.children) b.classList.toggle('sel', b.dataset.a === cfg.sub); ui.limpaBusca.style.display = ui.busca.value ? '' : 'none';
  if (cfg.aba === 'itens' && ui.tira._s !== cfg.sub) { ui.tira._s = cfg.sub; ui.tira.replaceChildren(...SECOES[cfg.sub].map(([id, nome, fig]) => { const b = toqueEm('', nome, () => { if (ui.busca.value) { ui.busca.value = ''; montaLista(); } const s = _agoraL.secs.find(q => q[0] === id); if (s) ui.lista.scrollTo({ top: s[1].offsetTop, behavior: 'auto' }); som('tecla', undefined, .4); vigia(); }, icone(CAPA[fig] || ITEM[fig] || ITEM.marreta, 14.2)); b.dataset.s = id; return b; })); }
  ui.lista.replaceChildren(L.no); ui.lista.scrollTop = ch === 'busca' ? 0 : _rola[ch] || 0; marcaCartas(); vigia();
}
function limpaGaveta() { for (const k in _aba) delete _aba[k]; if (ui.tira) ui.tira._s = null; }
function vigia() { // a categoria acompanha a rolagem, e a barrinha da direita tambem
  const l = ui.lista, h = l.clientHeight, H1 = l.scrollHeight, r = ui.rolo, cabe = H1 <= h + 2; r.style.display = cabe ? 'none' : ''; if (!cabe) { const a = Math.max(30 * med.u / med.dpr, h * h / H1), y = l.scrollTop / (H1 - h) * (h - a); r.style.height = a + 'px'; r.style.transform = `translateY(${Math.round(y)}px)`; r._a = a; }
  const S = _agoraL && _agoraL.secs; if (!S || !S.length) { for (const b of ui.tira.children) b.classList.remove('sel'); return; } let q = S[0][0]; for (const [id, no] of S) if (no.offsetTop <= l.scrollTop + h * .3) q = id; if (l.scrollTop >= H1 - h - 2) q = S[S.length - 1][0]; for (const b of ui.tira.children) { const s = b.dataset.s === q; if (s !== b.classList.contains('sel')) { b.classList.toggle('sel', s); if (s && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); } }
}
function abreGaveta(aba, sub, alvo) {
  if (!jogo.rodando) return; if (aba) cfg.aba = aba; if (sub) cfg.sub = sub; soltaToques(); dedos.clear(); pinca = null; ui.busca.value = ''; const abriu = !ui.aberta; if (abriu) ui.avisos.replaceChildren(); ui.aberta = true; ui.raiz.classList.add('aberta'); montaLista(); if (abriu) som('abre', undefined, .4); else som('tecla', undefined, .4);
  if (alvo) { const e = ui.lista.querySelector(`[data-p="${alvo}"]`); if (e) { ui.lista.scrollTop = e.offsetTop - (alvo.startsWith('pag_') ? 40 : 0); if (alvo.startsWith('pag_')) e.classList.add('olha'); vigia(); } }
}
function fechaGaveta() { if (!ui.aberta) return; ui.aberta = false; ui.busca.blur(); ui.raiz.classList.remove('aberta'); som('fecha', undefined, .35); salvaOp(); }
function montaGaveta() {
  const G = ui.gaveta = el('div'); G.id = 'gaveta'; const troca = (k, v) => { if (k === 'aba') cfg.aba = v; else cfg.sub = v; ui.busca.value = ''; som('tecla', undefined, .5); montaLista(); };
  ui.abas1 = el('div', 'abas deg', [['itens', 'ITENS', FIG.bau], ['mundo', 'MUNDO', FIG.brilho], ['opcoes', 'OPÇÕES', FIG.roda]].map(([id, n, f]) => { const b = toqueEm('deg', n, () => troca('aba', id), f(), el('span', '', n)); b.dataset.a = id; return b; })); ui.abas1.id = 'abas1'; ui.abas2 = el('div', 'abas deg', SUBS.map(([id, n]) => { const b = toqueEm('deg', n, () => troca('sub', id), n); b.dataset.a = id; return b; })); ui.abas2.id = 'abas2';
  ui.busca = el('input'); ui.busca.type = 'text'; ui.busca.placeholder = 'BUSCAR ITENS'; ui.busca.maxLength = 24; ui.busca.autocomplete = 'off'; ui.busca.spellcheck = false; ui.busca.setAttribute('aria-label', 'Buscar itens'); ui.busca.setAttribute('enterkeyhint', 'done'); ui.busca.addEventListener('input', () => montaLista()); ui.busca.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ui.busca.blur(); if (e.key === 'Escape') { if (ui.busca.value) { ui.busca.value = ''; montaLista(); } else fechaGaveta(); } }); ui.limpaBusca = toqueEm('', 'Limpar a busca', () => { ui.busca.value = ''; montaLista(); }, 'x'); const bu = el('div', 'deg', FIG.lupa(), ui.busca, ui.limpaBusca); bu.id = 'busca';
  ui.tira = el('div'); ui.tira.id = 'tira'; ui.lista = el('div'); ui.lista.id = 'lista'; ui.rolo = el('div'); ui.rolo.id = 'rolo'; let espera = 0; ui.lista.addEventListener('scroll', () => { if (!espera) espera = requestAnimationFrame(() => { espera = 0; vigia(); }); }, { passive: true });
  { let y0 = 0, s0 = 0, on = false; ui.rolo.addEventListener('pointerdown', e => { e.preventDefault(); on = true; y0 = e.clientY; s0 = ui.lista.scrollTop; try { ui.rolo.setPointerCapture(e.pointerId); } catch (_) { /* dedo ja saiu */ } }); ui.rolo.addEventListener('pointermove', e => { if (!on) return; const l = ui.lista; l.scrollTop = s0 + (e.clientY - y0) * (l.scrollHeight - l.clientHeight) / Math.max(1, l.clientHeight - ui.rolo._a); }); for (const n of ['pointerup', 'pointercancel']) ui.rolo.addEventListener(n, () => { on = false; }); }
  if (window.IntersectionObserver) _olho = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { _olho.unobserve(e.target); if (e.target._f) { e.target._f(); e.target._f = null; } } }, { root: ui.lista, rootMargin: '160px 0px' });
  const px = toqueEm('', 'Fechar o menu', fechaGaveta, FIG.seta('#ffab5c')); px.id = 'puxador'; const meio = el('div', '', ui.tira, ui.lista, ui.rolo); meio.id = 'meio'; G.append(ui.abas1, el('div', 'risco'), ui.abas2, bu, meio, px); return G;
}
