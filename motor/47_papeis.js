// papeis.js — o que se le e se escuta pela casa: bilhetes escritos a mao, fitas no gravador e fotos antigas.
// J.papeis.abrir(titulo, texto, aoFechar, id) mostra um deles por cima de tudo; as imagens (assets/papeis) sao feitas em tools/telas/papeis.
window.J = window.J || {};
J.papeis = (() => {
  const P = (J.RAIZ || '') + 'assets/papeis/', $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const toque = () => !!(J.mobile || J.toque && J.toque.ativo), dica = (t, k) => toque() ? t : t + ' (' + k + ')';

  // ---------- as letras: cada pessoa escreve do seu jeito; so baixa a que o bilhete aberto precisa ----------
  const baixadas = {};
  function letra(quem) {
    if (!baixadas[quem]) baixadas[quem] = (async () => { try { const f = new FontFace('Letra ' + quem, 'url(' + P + 'letra_' + quem + '.woff2)'); await f.load(); document.fonts.add(f); return true; } catch (e) { delete baixadas[quem]; return false; } })();
    return baixadas[quem];
  }
  const imagem = (src, alt) => { const i = new Image(); i.alt = alt || ''; i.draggable = false; i.decoding = 'async'; if (J.RAIZ) i.crossOrigin = 'anonymous'; i.src = P + src; i.pronta = new Promise(r => { i.onload = () => r(true); i.onerror = () => r(false); }); return i; };

  // medidas em centesimos da largura do papel: w, h da imagem; onde o texto comeca (x, y), largura (l), tamanho da letra (t), espaco entre linhas (e)
  const NOTAS = {
    b1: { arq: 'papel_b1.webp', w: 1000, h: 700, quem: 'helena', cor: '#26315c', x: 13.6, y: 9.61, l: 81, t: 4.9, e: 6.2, linhas: x => [['3 de maio de 1987', 'data'], [x]] },
    b2: { arq: 'papel_b2.webp', w: 960, h: 760, quem: 'helena', cor: '#2a2430', x: 9, y: 14, l: 86, t: 4.95, e: 8.4, linhas: x => { const l = x.split('\n'); return l.map((q, i) => [q, i === 0 ? 'titulo' : i === l.length - 1 ? 'risco' : '']); } },
    b3: { arq: 'papel_b3.webp', w: 1068, h: 808, desenho: true },
    b4: { arq: 'papel_b4.webp', w: 1000, h: 700, quem: 'artur', cor: '#1d2a52', x: 9.6, y: 9.74, l: 84, t: 3.95, e: 7.8, linhas: x => [[x]] },
    b5: { arq: 'papel_b5.webp', w: 1000, h: 600, quem: 'artur', cor: '#2b2a35', x: 9, y: 17.5, l: 82, t: 5, e: 8.8, gira: -1.2, linhas: x => { const i = x.indexOf(' Se alguém'); return [[x.slice(0, i)], [x.slice(i + 1)]]; } },
    b6: { arq: 'papel_b6.webp', w: 1000, h: 680, quem: 'davi', cor: '#3c3c44', x: 15.4, y: 7.28, l: 80, t: 4.9, e: 5.6, linhas: x => { const i = x.indexOf(' ') + 1; return [[x.slice(0, i - 1)], [x.slice(i, i + 1).toUpperCase() + x.slice(i + 1)]]; } },
    b7: { arq: 'papel_b7.webp', w: 1000, h: 700, quem: 'artur', cor: '#3b3a44', x: 11, y: 15, l: 79, t: 4.5, e: 8, linhas: x => { const i = x.indexOf(': '), c = x.slice(i + 2); return [[c[0].toUpperCase() + c.slice(1)], [x.slice(0, i), 'assina']]; } },
    mochila: { arq: 'papel_b6.webp', w: 1000, h: 680, quem: 'davi', cor: '#3c3c44', x: 15.4, y: 7.28, l: 78, t: 4.9, e: 5.6, linhas: x => [[(x.match(/"([^"]+)"/) || [0, x])[1]]] }
  };
  const FOTOS = {
    ft1: { arq: 'foto_natal.webp', w: 1252, h: 962, gira: -1.4, verso: 'Nosso último Natal antes do rádio.', data: 'dezembro de 1986', quem: 'helena' },
    ft2: { arq: 'foto_antena.webp', w: 1252, h: 962, gira: 1.2, verso: 'A antena, enfim de pé. Agora eu escuto o mundo inteiro.', data: 'abril de 1987', quem: 'artur' },
    ft3: { arq: 'foto_corredor.webp', w: 900, h: 1025, gira: -1.8 },
    ft4: { arq: 'foto_jornal.webp', w: 1160, h: 872, gira: .8 }
  };
  // etiqueta das fitas: o que esta escrito, a letra e a cor do papel (sem isso, a fita nao tem etiqueta)
  const ETIQ = {
    f1: ['Aniversário da Clara', '12 / 03 / 87', 'helena', '#f3cfc8'], f2: ['PY2-ARM', '14 / 06 / 87', 'artur', '#f4efe2'], f4: ['Experimento nº 9', '', 'artur', '#cfdfe6'],
    f5: ['A Clara e o amigo', '', 'clara', '#f5e49a'], f6: ['31 de outubro de 1987', '', 'artur', '#d9d2c0'], f7: ['DAVI, NÃO APAGUE', '', 'davi', '#ffffff']
  };

  let at = null; // o que esta aberto agora
  // o papel, a foto ou o gravador ocupa o maior espaco que couber; tudo o que vai por cima usa em (1em = 1% da largura)
  function medir() {
    if (!at || !at.obj) return; const b = $('bilheteImg'), W = b.clientWidth, H = b.clientHeight, w = Math.max(60, Math.min(W, H * at.r)); at.obj.style.width = w + 'px'; at.obj.style.height = w / at.r + 'px'; at.obj.style.fontSize = w / 100 + 'px';
  }
  const mostrar = (o, ...esperas) => Promise.race([Promise.all(esperas), new Promise(r => setTimeout(r, 2500))]).then(() => o.classList.add('on'));

  function nota(n, texto) {
    const o = el('div', 'pvNota'), im = imagem(n.arq); o.appendChild(im); if (n.desenho) { mostrar(o, im.pronta); return o; }
    const t = el('div', 'pvLetra'); t.style.cssText = `left:${n.x}em;top:${n.y}em;width:${n.l}em;color:${n.cor};font-family:"Letra ${n.quem}","Special Elite",monospace` + (n.gira ? `;transform:rotate(${n.gira}deg)` : '');
    n.linhas(texto).forEach(([x, c]) => { const p = el('p', c || '', x); p.style.cssText = `font-size:${n.t}em;line-height:${n.e / n.t}`; t.appendChild(p); }); o.appendChild(t);
    im.pronta.then(ok => { if (!ok) o.classList.add('semImagem'); }); mostrar(o, im.pronta, letra(n.quem)); return o;
  }

  function foto(id) {
    const f = FOTOS[id], o = el('div', 'pvFoto'), g = el('div', 'pvGira'), im = imagem(f.arq, J.FOTOS[id][0]); o.style.setProperty('--g', f.gira + 'deg'); g.appendChild(im); const z = el('div', 'pvPerto'); z.appendChild(g); o.appendChild(z);
    if (f.verso) { const v = el('div', 'pvVerso'); v.appendChild(imagem('foto_verso.webp')); const t = el('p', 'pvLetra', f.verso); t.style.fontFamily = `"Letra ${f.quem}","Special Elite",monospace`; const d = el('small', '', f.data); t.appendChild(d); v.appendChild(t); g.appendChild(v); }
    im.pronta.then(ok => { if (!ok) o.classList.add('semImagem'); }); mostrar(o, im.pronta); return o;
  }

  // ---------- gravador ----------
  function gravador(id) {
    const o = el('div', 'pvFita'), im = imagem('gravador.webp'), e = ETIQ[id]; o.appendChild(im);
    if (!e) o.appendChild(Object.assign(imagem('gravador_semetiq.webp'), { className: 'pvSem' })); else {
      const c = el('i', 'pvCor'); c.style.background = e[3]; o.appendChild(c); const a = el('span', 'pvEtiq', e[0]); a.style.fontFamily = `"Letra ${e[2]}","Special Elite",monospace`; o.appendChild(a); if (e[1]) { const b = el('span', 'pvEtiq pvData', e[1]); b.style.fontFamily = a.style.fontFamily; o.appendChild(b); }
      letra(e[2]).then(() => { const cabe = 38 / Math.max(1, a.offsetWidth / (o.clientWidth / 100 || 1)); if (cabe < 1) a.style.fontSize = 4.4 * cabe + 'em'; });
    }
    ['e', 'd'].forEach(l => o.appendChild(Object.assign(imagem('carretel.webp'), { className: 'pvRolo ' + l }))); o.appendChild(Object.assign(imagem('gravador_solta.webp'), { className: 'pvTecla' })); const vu = el('i', 'pvVu'); vu.appendChild(el('b')); o.appendChild(vu); o.appendChild(el('i', 'pvLuz'));
    // as teclas do proprio aparelho funcionam: tocar, voltar e parar
    [['tocar', 'Tocar', () => at && at.tocar()], ['voltar', 'Voltar do começo', () => at && at.tocar()], ['parar', 'Parar', () => at && at.parar(true)]].forEach(([c, t, fn]) => { const b = el('button', 'pvT ' + c); b.type = 'button'; b.setAttribute('aria-label', t); b.tabIndex = -1; b.onclick = fn; o.appendChild(b); });
    mostrar(o, im.pronta); return o;
  }
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  // a gravacao escrita: quem fala fica em destaque, os sons entre parenteses mais apagados
  function transcrito(box, texto) {
    texto.split('\n').forEach(l => {
      const p = el('p'), m = l.match(/^([A-ZÇÃÁÉÍÓÚÂÊÔ]{3,}(?: \([^)]*\))?:)\s*/); if (!l) { box.appendChild(el('p', 'vao')); return; } if (m) { p.appendChild(el('b', '', m[1])); l = ' ' + l.slice(m[0].length); }
      if (/^\([^)]*\)$/.test(l)) p.className = 'som'; p.appendChild(document.createTextNode(l)); box.appendChild(p);
    });
  }

  function abrir(titulo, texto, aoFechar, id) {
    if (at) at.fechar(true); if (!id && titulo === 'Mochila do Davi') id = 'mochila';
    const R = $('bilhete'), box = $('bilheteImg'), tx = $('bilheteTexto'), ac = $('bilheteAcoes'), t00 = performance.now(), tipo = J.FITAS && J.FITAS[id] ? 'fita' : FOTOS[id] ? 'foto' : NOTAS[id] ? 'nota' : 'texto', eu = at = { r: 1.4, obj: null, t: t00 };
    $('bilheteTitulo').textContent = titulo; box.innerHTML = tx.innerHTML = ac.innerHTML = ''; R.className = 'tela pv-' + tipo; R.scrollTop = tx.scrollTop = 0;
    const botao = (t, fn) => { const b = el('button', '', t); b.type = 'button'; b.onclick = () => { fn(b); b.blur(); }; ac.appendChild(b); return b; }, atalho = {};
    if (tipo === 'nota') {
      const n = NOTAS[id]; eu.r = n.w / n.h; eu.obj = nota(n, texto); tx.textContent = texto;
      if (!n.desenho) { const d = J.cfg.d, ver = () => { R.classList.toggle('simples', !!d.letraSimples); b.textContent = dica(d.letraSimples ? 'Só o papel' : 'Letra simples', 'L'); medir(); }, b = botao('', () => { d.letraSimples = !d.letraSimples; J.cfg.salvar(); ver(); }); atalho.KeyL = () => b.click(); setTimeout(ver); R.classList.toggle('simples', !!d.letraSimples); } else R.classList.add('simples');
    } else if (tipo === 'foto') {
      const f = FOTOS[id], [frente, verso] = texto.split(/\n\n(?=No verso)/); eu.r = f.w / f.h; const o = eu.obj = foto(id); tx.textContent = frente;
      if (f.verso) { letra(f.quem); const b = botao(dica('Virar a foto', 'V'), () => { perto(false); const v = o.classList.toggle('virada'); J.audio.som('pagina'); b.textContent = dica(v ? 'Ver a frente' : 'Virar a foto', 'V'); tx.textContent = v && verso ? verso : frente; }); atalho.KeyV = () => b.click(); }
      // chegar perto: toca na foto (no lugar que quer ver), arrasta para olhar em volta e toca de novo para afastar
      let z = false, x = 0, y = 0, p0 = null, andou = 0; const g = o.firstChild, por = () => { const k = 2.3, w = o.clientWidth, h = o.clientHeight, lx = w * (k - 1) / 2 + 20, ly = h * (k - 1) / 2 + 20; x = Math.max(-lx, Math.min(lx, x)); y = Math.max(-ly, Math.min(ly, y)); g.style.transform = z ? `translate(${eu.cx + x}px,${eu.cy + y}px) scale(${k})` : ''; };
      const perto = (v, e) => { if (v === z) return; z = v; o.classList.remove('mexe'); R.classList.toggle('perto', v); if (v) { const b = o.getBoundingClientRect(), k = 2.3; eu.cx = innerWidth / 2 - (b.left + b.width / 2); eu.cy = innerHeight / 2 - (b.top + b.height / 2); x = e ? (b.left + b.width / 2 - e.clientX) * k : 0; y = e ? (b.top + b.height / 2 - e.clientY) * k : 0; } por(); }; eu.perto = perto; eu.z = () => z;
      o.onpointerdown = e => { p0 = { x: e.clientX, y: e.clientY, a: x, b: y }; andou = 0; if (z) { o.setPointerCapture(e.pointerId); o.classList.add('mexe'); } }; o.onpointermove = e => { if (!p0) return; andou = Math.max(andou, Math.hypot(e.clientX - p0.x, e.clientY - p0.y)); if (z && andou > 6) { x = p0.a + e.clientX - p0.x; y = p0.b + e.clientY - p0.y; por(); } };
      o.onpointerup = e => { if (p0 && andou < 8) perto(!z, e); p0 = null; o.classList.remove('mexe'); }; o.onpointercancel = () => { p0 = null; o.classList.remove('mexe'); }; ac.prepend(el('span', 'pvDica', toque() ? 'Toque na foto para ver de perto' : 'Clique na foto (ou aperte Z) para ver de perto')); atalho.KeyZ = () => perto(!z);
      eu.rato = e => { if (!document.pointerLockElement) return; e.stopPropagation(); if (e.type === 'mousedown') perto(!z); else if (z && e.type === 'mousemove') { x -= e.movementX * 1.3; y -= e.movementY * 1.3; o.classList.add('mexe'); por(); } }; // (na partida, no computador, o mouse fica preso na tela)
    } else if (tipo === 'fita') {
      eu.r = 1300 / 851; const o = eu.obj = gravador(id), dur = J.audio.durFala(id); transcrito(tx, texto);
      if (dur) {
        const barra = el('div', 'pvTempo'), fio = el('i'), num = el('span', '', mmss(0) + ' / ' + mmss(dur)); barra.appendChild(fio); fio.appendChild(el('b')); barra.appendChild(num); ac.appendChild(barra); let fala = null, t0 = 0, rel = 0, b;
        const estado = v => { o.classList.toggle('toca', v); b.textContent = dica(v ? 'Parar a fita' : 'Ouvir de novo', 'R'); }, anda = () => { if (!fala) return; if (!t0 && fala.fonte) t0 = performance.now() + 700; const s = t0 ? Math.max(0, Math.min(dur, (performance.now() - t0) / 1000)) : 0; fio.firstChild.style.width = s / dur * 100 + '%'; num.textContent = mmss(s) + ' / ' + mmss(dur); };
        eu.parar = botaoSolto => { if (fala) fala.parar(.3); fala = null; clearInterval(rel); if (botaoSolto) { J.audio.som('clique'); estado(false); } };
        eu.tocar = () => { eu.parar(); t0 = 0; fala = J.audio.falar(id, { atraso: .75, aoFim: () => { if (at !== eu) return; clearInterval(rel); fala = null; fio.firstChild.style.width = '100%'; estado(false); } }); estado(!!fala); rel = setInterval(anda, 200); anda(); };
        b = botao('', () => { if (fala) eu.parar(true); else { J.audio.som('fita'); eu.tocar(); } }); atalho.KeyR = () => b.click(); eu.tocar();
      }
    } else tx.textContent = texto;
    if (eu.obj) box.appendChild(eu.obj); R.classList.remove('oculto'); document.body.classList.add('lendoPapel'); medir(); addEventListener('resize', medir); if (eu.rato) ['mousedown', 'mousemove'].forEach(k => document.addEventListener(k, eu.rato, true));
    const fechar = eu.fechar = troca => { if (at !== eu) return; if (eu.parar) eu.parar(); at = null; removeEventListener('keydown', tecla, true); removeEventListener('resize', medir); if (eu.rato) ['mousedown', 'mousemove'].forEach(k => document.removeEventListener(k, eu.rato, true)); if (!troca) { R.classList.add('oculto'); box.innerHTML = ''; document.body.classList.remove('lendoPapel'); } if (aoFechar) aoFechar(); };
    const tecla = e => {
      if (at !== eu) return; if (atalho[e.code] && !e.repeat) { e.preventDefault(); e.stopPropagation(); atalho[e.code](); return; }
      if (['KeyE', 'Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); if (e.repeat) return; if (eu.z && eu.z()) eu.perto(false); else fechar(); }
    };
    setTimeout(() => { if (at === eu) addEventListener('keydown', tecla, true); }, 150); const bf = $('bBilhete'); bf.textContent = dica('Fechar', 'E'); bf.onclick = () => fechar();
  }

  // ---------- o mesmo papel, foto ou fita no objeto que fica pela casa ----------
  const LADO = { b1: .19, b2: .15, b3: .2, b4: .19, b5: .17, b6: .19, b7: .17, ft1: .125, ft2: .125, ft3: .088, ft4: .16 }, feitas = {}; // largura em metros
  const quebra = (g, x, l) => { const o = []; let a = ''; x.split(' ').forEach(p => { const b = a ? a + ' ' + p : p; if (a && g.measureText(b).width > l) { o.push(a); a = p; } else a = b; }); o.push(a); return o; };
  function peca(id) { // { map, w, h }: ja existe na hora (cor de papel) e ganha o desenho de verdade quando a imagem chega
    if (feitas[id]) return feitas[id]; const f = J.FITAS[id], n = NOTAS[id] || FOTOS[id]; if (!f && !n) return null; const r = f ? 1.02 / .655 : n.w / n.h, L = J.desemp ? 256 : 512, A = Math.round(L / r), e = L / 100; let G;
    const map = J.textura(L, A, g => { G = g; g.fillStyle = f ? '#1b1a1b' : '#d9cdb0'; g.fillRect(0, 0, L, A); }); map.anisotropy = 4; G = G || map.image.getContext('2d'); const pronto = () => { map.needsUpdate = true; };
    (async () => {
      if (f) {
        const im = imagem('gravador.webp'), ro = imagem('carretel.webp'), E = ETIQ[id]; if (!await im.pronta) return; await ro.pronta; if (E) await letra(E[2]); const w = im.naturalWidth, h = im.naturalHeight, X0 = .4159, Y0 = .1927, LW = .4636, LH = .4549; // o pedaco do gravador onde fica a fita
        G.drawImage(im, X0 * w, Y0 * h, LW * w, LH * h, 0, 0, L, A); if (!E) { const s = imagem('gravador_semetiq.webp'); if (await s.pronta) G.drawImage(s, (X0 - .33) / .635 * s.naturalWidth, (Y0 - .16) / .475 * s.naturalHeight, LW / .635 * s.naturalWidth, LH / .475 * s.naturalHeight, 0, 0, L, A); }
        else { G.save(); G.globalCompositeOperation = 'multiply'; G.fillStyle = E[3]; G.fillRect(L * .044, A * .05, L * .912, A * .72); G.restore(); G.fillStyle = '#232a4e'; G.textAlign = 'center'; let t = L * .095; const F = () => { G.font = t + 'px "Letra ' + E[2] + '"'; }; F(); const m = G.measureText(E[0]).width; if (m > L * .84) { t *= L * .84 / m; F(); } G.fillText(E[0], L / 2, A * .185); if (E[1]) { t = L * .07; F(); G.fillText(E[1], L / 2, A * .70); } }
        if (ro.naturalWidth) [.2917, .7083].forEach(x => { const d = L * .108; G.drawImage(ro, x * L - d / 2, A * .4466 - d / 2, d, d); });
      } else {
        const im = imagem(n.arq); if (!await im.pronta) return; if (n.linhas) await letra(n.quem); G.clearRect(0, 0, L, A); G.drawImage(im, 0, 0, L, A);
        if (n.linhas) { G.fillStyle = n.cor; G.textBaseline = 'middle'; let y = (n.y + n.e / 2) * e; n.linhas(J.BILHETES[id][1]).forEach(([x, c]) => { G.font = n.t * e + 'px "Letra ' + n.quem + '"'; const dir = c === 'data' || c === 'assina'; G.textAlign = dir ? 'right' : 'left'; quebra(G, x, n.l * e).forEach(q => { G.fillText(q, (n.x + (dir ? n.l : 0)) * e, y); y += n.e * e; }); }); }
      } pronto();
    })().catch(() => { /* sem internet: fica o papel liso */ });
    return feitas[id] = { map, fita: !!f, w: LADO[id] || .1, h: (LADO[id] || .1) / r };
  }
  { const r = document.documentElement.style; r.setProperty('--pv-mesa', 'url("' + P + 'mesa.webp")'); r.setProperty('--pv-minis', 'url("' + P + 'minis.webp")'); r.setProperty('--pv-folha', 'url("' + P + 'folha.webp")'); }

  // figurinha da colecao: um pedaco de assets/papeis/minis.webp (4 colunas x 3 linhas)
  const ORDEM = ['ft1', 'ft2', 'ft3', 'ft4', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'f']; const mini = id => { const i = ORDEM.indexOf(J.FITAS[id] ? 'f' : id), e = el('i', 'pvMini'); e.style.backgroundPosition = (i % 4) * 100 / 3 + '% ' + Math.floor(i / 4) * 50 + '%'; if (ETIQ[id]) { e.classList.add('cor'); e.style.setProperty('--c', ETIQ[id][3]); } return e; };
  return { abrir, mini, peca, letra, imagem, get aberto() { return at; }, get cobre() { return !!at && performance.now() - at.t > (J.desemp ? 0 : 300) /* (a tela termina de escurecer em 0,28 s) */; } };
})();
