/* ============================================================================
   18_interface: tudo o que fica por cima da cena. Botoes de cima, cinto com o
   item da mao, painel do boneco, girar e tamanho, faixa CAOS, dicas e avisos.
   O menu que abre do lado (itens, mundo e opcoes) fica em 18b_gaveta.
   ========================================================================== */
const el = (t, c, ...f) => { const e = document.createElement(t); if (c) e.className = c; for (const x of f.flat()) if (x !== null && x !== undefined) e.append(x); return e; };
const toqueEm = (c, nome, f, ...d) => { const b = el('button', c, ...d); b.type = 'button'; if (nome) { b.setAttribute('aria-label', nome); b.title = nome; } b.addEventListener('click', e => { e.stopPropagation(); Som.liga(); f(b); }); return b; };
const bota = (c, nome, f, ...d) => toqueEm('bt' + (c ? ' ' + c : ''), nome, f, ...d); // botao com a moldura escura
const ui = {};                                    // pecas da tela
const cfg = Object.assign({ som: 8, musica: 5, mudo: false, faixa: true, combo: true, segue: true, bonito: true, passeia: true, larga: false, fecha: true, painel: true, gosma: 'vermelha', corpo: 'normal', mapa: 'lab', boneco: 'boneco', item: 'estrela', antes: 'taco', tam: 3, aba: 'itens', sub: 'objetos', viu: false }, guarda.le('ajustes2', {})); if (!cfg.rubro) { cfg.rubro = 1; cfg.gosma = 'vermelha'; } // o sangue agora e vermelho, ate para quem ja jogava
const salvaOp = () => guarda.poe('ajustes2', cfg);

/* ---------- medidas: um quadradinho da tela vale um numero inteiro de pontos ---------- */
const med = { u: 6, w: 5, v: 4, dpr: 1, pe: false }; // u, w e v em pontos do aparelho
function medeTela() {
  const dpr = window.devicePixelRatio || 1, L = innerWidth, A = innerHeight, pe = A > L * 1.05, u = Math.max(1, Math.floor(Math.max(1.3, pe ? Math.min(L / 195, A / 330) : Math.min(A / 190, L / 400)) * dpr + .2)); med.dpr = dpr; med.pe = pe; med.u = u; med.w = Math.max(1, Math.round(u * .87)); med.v = Math.max(1, Math.round(u * .667));
  const st = document.documentElement.style; for (const k of ['u', 'w', 'v']) st.setProperty('--' + k, med[k] / dpr + 'px'); document.body.classList.toggle('pe', pe);
}

/* ---------- duas ferramentas que ficam sempre no cinto ---------- */
const MAO = { id: 'mao', nome: 'Mão', dica: 'Segure e arraste. No vazio, move a câmera.', tipo: 'mao', fig: 'luva' };
const APAGADOR = { id: 'borracha', nome: 'Borracha', dica: 'Apaga elementos e some com o que tocar.', tipo: 'apaga', fig: 'borracha' };
ITEM.mao = MAO; ITEM.borracha = APAGADOR;
TIPOS.apaga = {
  desce(t) { t.d = { n: 0 }; TIPOS.apaga.passa(t, true); },
  segura(t) { TIPOS.apaga.passa(t, false); },
  passa(t, primeiro) {
    const r = RAIOPINCEL[tamanho] + 1, n = Math.max(1, Math.ceil(Math.hypot(t.x - t.ax, t.y - t.ay) / 3)); for (let k = 1; k <= n; k++) pinta(lerp(t.ax, t.x, k / n), lerp(t.ay, t.y, k / n), r, VAZIO, 1, true); if (t.t % 7 === 0) som('neve', t.x, .25);
    const p = corpoNoPonto(t.x, t.y, 3, b => !b.domapa && !b.escondido); if (!p) return; const bo = p.b.boneco && !p.b.solto ? p.b.boneco : null; if (bo && !primeiro && t.t < 30) return; if (bo) { const C = bo.corpo(); poeira(C.x, C.y, 26, '#eef0f5', 90); bo.some(); } else { poeira(p.b.x, p.b.y, 9, '#eef0f5'); tiraCorpo(p.b); } som('pop', t.x, .7);
  }, sobe() { },
  desenha(t) { anel(t.x, t.y, RAIOPINCEL[tamanho] + 1, 0x00ffffff, 170); },
};
/* boneco escolhido na aba BONECOS: nasce onde o dedo tocar, no tamanho escolhido */
TIPOS.nasce = {
  desce(t) { const b = novoBoneco(t.f.pele, ESCALA[tamanho], t.x, t.y); if (!b) { t.livre = true; return; } const p = corpoNoPonto(t.x, t.y, 12, PEGAVEL); if (p && p.b.boneco === b) agarra(t, p.b, p.x, p.y); },
  segura(t) { TIPOS.mao.segura(t); }, sobe(t) { largou(t); }, desenha(t) { TIPOS.mao.desenha(t); },
};
const BONECOS = Object.keys(PELES).map(k => ITEM['b_' + k] = { id: 'b_' + k, cat: 'boneco', nome: PELES[k].nome, dica: PELES[k].frase, tipo: 'nasce', pele: k });
const comTamanho = f => ['pincel', 'apaga', 'nasce'].includes(f.tipo) || !!f.tam, comGiro = f => !comTamanho(f) && (['mao', 'bate', 'tiro', 'treco', 'serra'].includes(f.tipo) || !!f.girar);

/* ---------- item na mao ---------- */
let atual = ITEM[cfg.item] || ITEM.taco, antes = ITEM[cfg.antes] || ITEM.marreta; if (antes === atual) antes = atual === ITEM.marreta ? ITEM.taco : ITEM.marreta;
let item1 = atual;                                // o que esta na mao agora: o item, a Mao ou a Borracha
function escolhe(f, quieto) {
  if (f !== item1) { giroMao = 0; giraIcone(); } item1 = f; if (f !== MAO && f !== APAGADOR && f !== atual) { antes = atual; atual = f; cfg.item = f.id; cfg.antes = antes.id; pintaCinto(); }
  marcaEscolhido(); if (!quieto) { som('tecla', undefined, .5); mostraDica(f); } salvaOp();
}
function marcaEscolhido() {
  ui.atual.classList.toggle('sel', item1 === atual); ui.luva.classList.toggle('sel', item1 === MAO); ui.borracha.classList.toggle('sel', item1 === APAGADOR); marcaCartas();
  ui.tam.style.display = comTamanho(item1) ? '' : 'none'; ui.giro.style.display = comGiro(item1) ? '' : 'none';
}
function mostraDica(f) { const d = ui.dica; d.replaceChildren(el('b', '', f.nome), f.dica || ''); d.classList.add('ver'); clearTimeout(d._t); d._t = setTimeout(() => d.classList.remove('ver'), 3000); }
function pintaCinto() {
  const por = (b, f, n) => { b.replaceChildren(el('span', 'giravel', figura(f, n)), ...(b === ui.atual ? [ui.lista3] : [])); b.setAttribute('aria-label', f.nome); b.title = f.nome; }; por(ui.atual, atual, 23); por(ui.antes, antes, 14); giraIcone();
}
const corDe = f => f.tipo === 'nasce' || f.cat === 'bicho' ? CORES.bonecos : f.cat === 'poder' || f.cat === 'elem' ? CORES.poderes : CORES.objetos;
function giraIcone() { if (!ui.atual || !ui.atual.firstChild) return; ui.atual.firstChild.style.transform = giroMao ? `rotate(${giroMao.toFixed(3)}rad)` : ''; ui.atual.style.setProperty('--cor', corDe(atual)); ui.atual.querySelectorAll('.listrinha').forEach(l => l.replaceChildren(FIG.listrinha(corDe(atual)))); }
function gira(a) { for (const t of toques.values()) if (t.d && t.d.T && t.f === FTIGELA) { t.d.T.man += a; return; } // gira o proximo golpe, o tiro, o objeto que vai nascer ou o que esta na mao agora
  giroMao = Math.atan2(Math.sin(giroMao + a), Math.cos(giroMao + a)); if (Math.abs(giroMao) < .001) giroMao = 0; giraIcone();
  for (const t of toques.values()) if (['mao', 'treco', 'nasce'].includes(t.f.tipo)) giraNaMao(t, a);
}
function mudaTamanho(d) { const a = tamanho; tamanho = lim(tamanho + d, 1, 5); cfg.tam = tamanho; ui.numTam.textContent = tamanho; if (d) { som(a === tamanho ? 'erro' : 'tecla', undefined, .4); salvaOp(); } }

/* ---------- desenho de qualquer coisa: item do jogo ou figura da tela ---------- */
const _icB = new Map();
function icone(f, un = 26) { // un: lado do desenho em quadradinhos da tela; o desenho em si tem perto de 54 pixels
  const dev = un * med.u; let k = Math.max(1, Math.round(dev / 54)); if (k === 1 && dev > 60) k = 2; const n = Math.max(16, Math.floor(dev / k)), ch = f.id + '|' + n; let b = _icB.get(ch); if (!b) { b = desenhaIcone(f, n); _icB.set(ch, b); }
  const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(b, 0, 0); c.className = 'ic'; c.style.width = c.style.height = n * k / med.dpr + 'px'; return c;
}
const figura = (f, un) => typeof f === 'function' ? f() : f.fig ? FIG[f.fig]() : icone(f, un);

/* ---------- painel do boneco ---------- */
const CAUSA = { pancada: 'Pancada forte', queda: 'Caiu feio', corte: 'Cortado', recheio: 'Ficou sem sangue', fogo: 'Queimou', frio: 'Congelou', choque: 'Levou choque', afogado: 'Ficou sem ar', esmagado: 'Foi esmagado', cabeca: 'Perdeu a cabeça', pescoco: 'Pescoço quebrado', cintura: 'Partiu ao meio', desmontado: 'Desmontou', energia: 'Virou pó de estrela', ferroada: 'Ferroadas', mordida: 'Virou lanche', tiro: 'Levou um tiro', explosao: 'Explodiu' };
let bonecoVisto = null;
const qualBoneco = () => bonecos.includes(bonecoVisto) ? bonecoVisto : (bonecoVisto = bonecos[0] || null);
const poeTexto = (e, s) => { if (e._s !== s) { e._s = s; e.textContent = s; } };
const MED = [['ativo', 'ATIVO', '#8ce799', '#5cde6e', '#7ee78a'], ['gosma', 'SANGUE', '#f08a80', '#d8362e', '#e8665a'], ['dor', 'DOR', '#f0b070', '#d9822e', '#8a6840'], ['ar', 'AR', '#7ddce9', '#46cee0', '#6fdcea'], ['temp', 'FRIO', '#c4e4ff', '#8ab8e6', '#5f7890']];
function montaPainel() {
  const E = ui.et = { nome: el('div', 'nome'), corpo: document.createElement('canvas'), cora: document.createElement('canvas'), bat: el('div', 'bat'), M: { y: null, x: 0 } }; E.raiz = el('button', '', E.nome, el('div', 'corpo', E.corpo), el('div', 'tela', E.cora), E.bat); E.raiz.type = 'button'; E.raiz.id = 'painel'; E.raiz.setAttribute('aria-label', 'Estado do boneco');
  MED.forEach(([k, n, a, b, c], q) => { const u = el('u'), s = el('span', '', n), m = el('div', 'med', el('i', '', u), s); m.style.top = `calc(var(--v)*${78 + q * 7.5})`; m.style.setProperty('--m1', a); m.style.setProperty('--m2', b); m.style.setProperty('--m3', c); E[k] = { m, u, s }; E.raiz.append(m); });
  E.raiz.addEventListener('click', () => { if (!cfg.painel) { poePainel(true); return; } const L = bonecos; if (L.length > 1) bonecoVisto = L[(L.indexOf(qualBoneco()) + 1) % L.length]; const b = qualBoneco(), C = b && b.corpo(); if (C) { cam.tx = C.x; cam.ty = C.y; b.gesto = 'viva'; b.tGesto = 40; som('tecla', undefined, .4); } });
  ui.esconde = bota('', 'Esconder o painel', () => { som('tecla', undefined, .4); poePainel(!cfg.painel); }, FIG.traco()); ui.esconde.id = 'esconde'; return E.raiz;
}
function poePainel(v) { cfg.painel = v; ui.raiz.classList.toggle('semPainel', !v); salvaOp(); }
const barraV = (o, v) => { v = lim(v, 0, 1); if (Math.abs((o.v === undefined ? -1 : o.v) - v) > .006) { o.v = v; o.u.style.transform = `scaleX(${v.toFixed(3)})`; } };
const corV = (o, a, b, c) => { if (o.c !== a + c) { o.c = a + c; o.m.style.setProperty('--m1', a); o.m.style.setProperty('--m2', b); o.m.style.setProperty('--m3', c); } };
function passoPainel(n) {
  const E = ui.et, b = qualBoneco(), tem = !!b; if (E.tem !== tem) { E.tem = tem; E.raiz.style.display = ui.esconde.style.display = tem ? '' : 'none'; } if (!tem) return; if (n % 2 === 0 && cfg.painel) pintaCoracao(E.cora, b, E.M); if (n % 6) return;
  poeTexto(E.nome, b.f.apelido || (b.pele === 'boneco' ? 'RAGDOLL' : b.nome.toUpperCase())); if (!cfg.painel) return; poeTexto(E.bat, b.morto ? '--' : String(Math.round(b.bat))); pintaCorpo(E.corpo, b);
  barraV(E.ativo, b.morto ? 0 : b.cons); barraV(E.gosma, b.rech); barraV(E.dor, b.dor); barraV(E.ar, b.ar); const quente = b.temp > 41; barraV(E.temp, quente ? (b.temp - 38) / 70 : (18 - b.temp) / 34);
  poeTexto(E.ativo.s, b.morto ? 'MORTO' : b.cons <= .3 ? 'SONO' : b.tonto > 0 ? 'TONTO' : 'ATIVO'); corV(E.ativo, '#8ce799', '#5cde6e', b.morto ? '#ff7a80' : '#7ee78a'); poeTexto(E.temp.s, quente ? 'CALOR' : 'FRIO'); if (quente) corV(E.temp, '#ffb070', '#f2682c', '#ff9a4a'); else corV(E.temp, '#c4e4ff', '#8ab8e6', b.temp < 8 ? '#a8d4ff' : '#5f7890'); corV(E.dor, '#f0b070', '#d9822e', b.dor > .15 ? '#e89a4c' : '#8a6840');
}

/* ---------- avisos e nome do poder ---------- */
function aviso(titulo, texto, f, aoTocar, dura = 3400, classe = '') {
  for (const a of ui.avisos.children) if (a._t === titulo) { clearTimeout(a._r); a._r = setTimeout(a._vai, dura); return; } while (ui.avisos.children.length > 1) ui.avisos.firstChild.remove();
  const a = el('button', 'aviso ' + classe, f ? figura(f, 17) : null, el('span', '', el('b', '', titulo), texto || '')); a.type = 'button'; a._t = titulo; a._vai = () => { a.classList.add('vai'); setTimeout(() => a.remove(), 220); }; a._r = setTimeout(a._vai, dura); a.addEventListener('click', () => { a._vai(); if (aoTocar) aoTocar(); }); ui.avisos.append(a);
}
function faixa(s, cor) { if (!cfg.faixa) return; const f = ui.faixa; f.textContent = s + '!'; f.classList.toggle('longa', s.length > 17); f.style.color = cor || '#ffffff'; f.classList.remove('ver'); void f.offsetWidth; f.classList.add('ver'); }
const COR_PODER = { despertar: '#ffd040', duelo: '#ffffff', choque: '#d8c8ff', nula: '#d8d8ff', flecha: '#ffb04a', juizo: '#ffe48a', fio: '#ffb0b8', agulhas: '#ffe07a', solar: '#ffd23f', dragao: '#ff9a4a', fenix: '#ffb04a', buraco: '#c9a0ff', corte: '#ffffff', punho: '#ffcf8a', rajada: '#ffe0a0', polar: '#a8ecff', cristal: '#d0a8ff', pausa: '#d8e8ff', domo: '#c8d4ff', mente: '#f0b0ff', meteoro: '#ff8a5a', redemoinho: '#c8f4e4', portal: '#a0b4ff', onda: '#7cd4ff', terremoto: '#e8c08a', raio: '#fff48a', estrelas: '#ffb0e8', gigante: '#a8f09a', mini: '#ffb8d8', tecido: '#f4d0ff', disco2: '#ffd24a', lua: '#ff5a6a', negra: '#ff3a4a', elastico: '#ffc8a0', fogopunho: '#ff9a3c', eragelo: '#a8f0ff', bombeiro: '#ff6a5a', espelhos: '#a8ecff', tita: '#8af0b0', flor: '#ffa8ee' };

/* ---------- velocidade, pausa, curar e recomecar ---------- */
const VELOC = [[1, '1x'], [.5, '0,5x'], [.2, '0,2x'], [2, '2x']];
function mudaVeloc(k) { tempo.k = ((k % 4) + 4) % 4; tempo.x = VELOC[tempo.k][0]; if (tempo.vel) tempo.vel = Math.min(1, tempo.x); ui.vel.firstChild.textContent = VELOC[tempo.k][1]; ui.vel.classList.toggle('lig', tempo.k !== 0); }
function pausa(v) { tempo.vel = v ? 0 : Math.min(1, tempo.x); vePausa(); }
function vePausa() { const p = tempo.vel === 0; ui.pausa.classList.toggle('lig', p); ui.pausa.replaceChildren(p ? FIG.toca() : FIG.pausa()); ui.pausa.setAttribute('aria-label', p ? 'Continuar' : 'Pausar'); }
function costuraTodos() { fotografa(true); soltaToques(); if (!bonecos.length) { novoBoneco(cfg.boneco, 1); return; } for (const b of bonecos.slice()) b.costura(); som('cura', undefined, .8); }
function recomeca() { vaiPara(mapaAtual.id, true); som('tempo', undefined, .4, 1.3); }
const lugarNovo = () => { let me = null, m = -1; for (const x of [cam.x, W * .5, W * .3, W * .7, W * .2, W * .8]) { const X = lim(x, 26, W - 26), d = Math.min(...bonecos.map(b => Math.abs(b.corpo().x - X)), 200); if (d > m + 12) { m = d; me = X; } } return me; };
function novoBoneco(tipo, esc, tx, ty) { // com tx e ty: nasce em volta do ponto tocado
  if (bonecos.length >= 6) { som('erro', undefined, .4); aviso('Já tem 6 bonecos', 'Use a Borracha para tirar um.', FIG.gente); return null; } fotografa(true); let x, y; if (tx === undefined) { x = lugarNovo(); y = mapaAtual.nasceY || achaPiso(x, 40); } else { x = lim(tx, 16 * esc, W - 16 * esc); y = Math.min(ty + 38 * esc, achaPiso(x, Math.min(ty, H - 24))); y = Math.max(y, 62 * esc); }
  const b = new Boneco(x, y, tipo, { esc }); bonecoVisto = b; brilhos(b.corpo().x, b.corpo().y, 24, ['#ffffff', '#ffd166']); som('magia', x, .7); return b;
}

/* ---------- a faixa CAOS: um acontecimento maluco de surpresa ---------- */
const caos = { t: 0, n: 0, x: 0 };
const ESPERACAOS = 45 * 60;                        // quadros ate poder usar de novo
function apertaCaos() { if (caos.t > 0) { som('erro', undefined, .4); aviso('CAOS recarregando', `Volta em ${Math.ceil(caos.t / 60)} segundos.`, null, null, 1500); return; } fotografa(true); const e = sorteiaCaos(); caos.t = ESPERACAOS; som('descoberta', undefined, .6); som('trovao', undefined, .35); faixa(e.nome, e.cor); e.faz(); passoCaos(0); }
function passoCaos(n) {
  if (caos.t > 0 && tempo.vel > 0) caos.t--; if (n % 6 === 0 && !ui.aberta) { caos.x += caos.t > 0 ? .12 : .5; pintaCaos(ui.caosTela, caos.x); }
  const s = Math.ceil(caos.t / 60), p = caos.t <= 0; pintaRelogio(ui.caosHora, p ? 'VAI!' : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, p); if (ui._ce !== p) { ui._ce = p; ui.caos.classList.toggle('espera', !p); }
}

/* ---------- montar a tela ---------- */
function montaUi() {
  const R = ui.raiz = document.getElementById('ui'); { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#151720'; x.fillRect(1, 1, 1, 1); document.documentElement.style.setProperty('--pontos', `url(${c.toDataURL()})`); }
  
  // barra de cima
  ui.pausa = bota('', 'Pausar', () => { som('tecla', undefined, .5); pausa(tempo.vel !== 0); }, FIG.pausa()); ui.vel = bota('', 'Velocidade', () => { mudaVeloc((tempo.k || 0) + 1); som('tempo', undefined, .3, lim(tempo.x, .6, 1.5)); }, el('span', '', '1x')); ui.cura = bota('cura', 'Curar', costuraTodos, el('span', '', 'CURAR')); ui.limpa = bota('limpa', 'Limpar', () => { limpa('tudo'); }, el('span', '', 'LIMPAR'));
  ui.desfaz = bota('', 'Desfazer', () => { if (desfaz()) som('rasga', undefined, .3, 1.5); else { som('erro', undefined, .4); aviso('Nada para desfazer', '', null, null, 1300); } }, FIG.desfaz()); ui.menu = bota('', 'Menu', () => abreGaveta(), FIG.menu()); ui.cima = el('div', '', ui.pausa, ui.vel, ui.cura, ui.limpa, ui.desfaz, ui.menu); ui.cima.id = 'cima';
  ui.caosTela = document.createElement('canvas'); ui.caosTela.className = 'ic'; ui.caosHora = document.createElement('canvas'); ui.caos = toqueEm('', 'Caos: acontecimento surpresa', apertaCaos, ui.caosTela, ui.caosHora); ui.caos.id = 'caos';
  ui.numGente = el('b', '', '1'); ui.gente = bota('', 'Bonecos', () => abreGaveta('itens', 'bonecos'), FIG.gente(), ui.numGente); ui.gente.id = 'gente';
  // cinto
  ui.lista3 = el('span', 'listrinha', FIG.listrinha('#ffab5c')); ui.lista3.addEventListener('click', e => { e.stopPropagation(); Som.liga(); abreGaveta('itens'); }); ui.atual = bota('atual', 'Item', () => { if (item1 === atual) abreGaveta('itens'); else escolhe(atual); }); ui.antes = bota('antes', 'Item anterior', () => escolhe(antes));
  ui.luva = bota('luva', 'Mão', () => escolhe(MAO), FIG.luva()); ui.borracha = bota('borracha', 'Borracha', () => escolhe(APAGADOR), FIG.borracha()); ui.refaz = bota('refaz', 'Recomeçar o mapa', recomeca, FIG.reinicia()); ui.cinto = el('div', '', ui.antes, ui.atual, ui.luva, ui.borracha, ui.refaz); ui.cinto.id = 'cinto';
  // girar e tamanho
  const roda = (nome, fig, s) => { const b = bota('', nome, () => { }, fig); let r = 0; const para = () => { cancelAnimationFrame(r); r = 0; }, vai = t0 => { let ult = t0; const passo = t => { const dt = Math.min(.05, (t - ult) / 1000); ult = t; if (t - t0 > 240) gira(s * dt * 2.4); r = requestAnimationFrame(passo); }; r = requestAnimationFrame(passo); }; b.addEventListener('pointerdown', () => { Som.liga(); gira(s * PI / 12); som('tecla', undefined, .4); para(); vai(performance.now()); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, para); b.addEventListener('keydown', e => { if (e.key === 'Enter') gira(s * PI / 12); }); return b; };
  ui.giro = el('div', '', roda('Girar para a esquerda', FIG.giraE(), -1), roda('Girar para a direita', FIG.giraD(), 1)); ui.giro.id = 'giro'; ui.numTam = el('b', '', '3'); ui.tam = el('div', '', bota('', 'Diminuir', () => mudaTamanho(-1), FIG.menos()), el('div', 'bt num', el('span', '', 'TAM'), ui.numTam), bota('', 'Aumentar', () => mudaTamanho(1), FIG.mais())); ui.tam.id = 'tam';
  ui.detona = bota('', 'Detonar', () => detonaTudo(), 'DETONAR'); ui.detona.id = 'detona'; ui.detona.style.display = 'none';
  ui.dica = el('div'); ui.dica.id = 'dica'; ui.avisos = el('div'); ui.avisos.id = 'avisos'; ui.faixa = el('div'); ui.faixa.id = 'faixa'; ui.sombra = el('div'); ui.sombra.id = 'sombra'; ui.sombra.addEventListener('pointerdown', e => { e.preventDefault(); fechaGaveta(); });
  const painel = montaPainel(); R.append(painel, ui.esconde, ui.cinto, ui.dica, ui.faixa, ui.cima, ui.caos, ui.sombra, ui.gente, montaGaveta(), ui.giro, ui.tam, ui.detona, ui.avisos); poePainel(cfg.painel); tamanho = lim(cfg.tam | 0 || 3, 1, 5); mudaTamanho(0); mudaVeloc(0); pintaCinto(); marcaEscolhido(); passoCaos(0);
}
function passoUi(n) {
  if (!ui.raiz) return; passoPainel(n); passoCaos(n); if (n % 12) return; const g = String(bonecos.length); poeTexto(ui.numGente, g); const d = corpos.some(b => b.item && b.item.id === 'controle' && !b.pedaco); if (ui._d !== d) { ui._d = d; ui.detona.style.display = d ? '' : 'none'; }
}
function refazUi() { // o aparelho girou ou mudou de tamanho: os desenhos mudam junto
  _icB.clear(); limpaGaveta(); pintaCinto(); ui.et.corpo._x = ''; ui.caosHora._x = ''; if (ui.aberta) montaLista(); marcaEscolhido();
}

/* ---------- mapas e opcoes ---------- */
function mudaLuz(v) { video.claridade = v; const a = mapaAtual.ambiente || [.6, .56, .6]; video.ambiente = a.map((c, k) => c * (v < 1 ? v * [.9, .95, 1.15][k] : 1)); }
function vaiPara(id, mesmo) { soltaToques(); historia.length = 0; bonecoVisto = null; abreMapa(id, { boneco: cfg.boneco }); cfg.mapa = mapaAtual.id; if (video.claridade < 1) mudaLuz(video.claridade); ajeita(true); Som.musica(mapaAtual.musica || 'lab'); if (!mesmo) aviso(mapaAtual.nome, mapaAtual.dica, null, null, 2600); salvaOp(); }
function ajeita(ja) { cam.cima = cam.esq = cam.dir = 0; cam.baixo = 0; enquadra(ja); }
const GOSMAS = { azul: null, verde: ['#1f8a3c', '#3cc25a', '#8af09a'], vermelha: ['#7e0f16', '#b01820', '#d8302c'], rosa: ['#c2347e', '#f05aa8', '#ffa8d4'], arcoiris: ['#e0483e', '#f0a03a', '#f4dc4a', '#5cc46a', '#4a9ae0', '#a060d8'] };
let _corRech = null;
function mudaGosma(id) { const o = TINTA * 16; if (!_corRech) _corRech = [COR.slice(o, o + 16), CORB[TINTA]]; tinta.liga = id !== 'nada'; const c = GOSMAS[id]; if (!c) { COR.set(_corRech[0], o); CORB[TINTA] = _corRech[1]; return; } for (let k = 0; k < 16; k++) COR[o + k] = c.length > 3 ? hex(c[(k / 16 * c.length) | 0]) : mix(hex(c[0]), hex(c[2]), k * 16); CORB[TINTA] = hex(c[1]); }
function aplicaOp() { Som.volume(cfg.mudo ? 0 : cfg.som / 10); Som.volMusica(cfg.mudo ? 0 : cfg.musica / 10 * .8); ajustes.passeia = cfg.passeia; ajustes.larga = cfg.larga; ajustes.dano = { fraco: 1.4, normal: 1, forte: .7 }[cfg.corpo] || 1; const q = cfg.bonito ? 1 : 0; if (video.qual !== q) { video.qual = q; mede(); } mudaGosma(cfg.gosma); salvaOp(); }

/* ---------- o que o jogo avisa ---------- */
ouvir('descoberta', p => { som('descoberta', undefined, .8); if (ui.avisos) aviso('Descoberta: ' + p.nome, p.fato, ITEM[p.icone] || FIG.livro, () => abreGaveta('opcoes', null, 'pag_' + p.id), 4800, 'nova'); });
ouvir('dominio', f => { if (!ui.raiz) return; ui.avisos.replaceChildren(); const v = document.getElementById('dominio'); if (v) v.remove(); const e = el('div', '', el('i'), el('span', '', el('small', '', 'Domínio aberto'), el('b', '', f.nome)), el('i')); e.id = 'dominio'; e.style.setProperty('--d', f.cor); e.style.setProperty('--d2', f.cor2); ui.raiz.append(e); setTimeout(() => e.remove(), 2300); });
ouvir('poder', f => { if (ui.faixa && !f.dominio) faixa(f.nome, COR_PODER[f.id]); });
ouvir('morreu', (b, porque) => { if (ui.avisos && jogo.rodando) aviso(CAUSA[porque] || 'Apagou', 'Toque aqui ou em CURAR.', null, costuraTodos, 2600); });
ouvir('cheio', () => aviso('Tem coisa demais aqui', 'Toque em LIMPAR.', null, () => limpa('tudo')));
ouvir('dicaLinha', () => aviso('Arraste de uma coisa até a outra', 'Comece em cima do boneco ou de um objeto.', ITEM.corda));
ouvir('dicaCola', () => aviso('Toque onde duas coisas se encostam', '', ITEM.gruda2));
ouvir('dicaFeitico', () => aviso('Toque no boneco', 'O feitiço precisa acertar alguém.', ITEM.gigante));
ouvir('precisaCostura', () => aviso('Ele parou de funcionar', 'Toque em CURAR ou use o Choque no peito.', null, costuraTodos));
ouvir('voltou', () => aviso('Ele voltou!', '', null, null, 1800));
ouvir('tempoParou', () => aviso('O tempo parou', 'Mexa nas coisas: elas só andam quando ele voltar.', ITEM.pausa));
