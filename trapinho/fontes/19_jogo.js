/* ============================================================================
   19_jogo: dedos, mouse e teclado, o relogio do jogo e a partida.
   ========================================================================== */
const dedos = new Map(); let pinca = null, _panMao = 0;
const jogo = { rodando: false, ult: 0, sobra: 0, n: 0, media: 16.7, ruins: 0 };

/* ---------- dedos na cena ---------- */
function usaDedo(D, id) { // o dedo comeca a usar a ferramenta escolhida
  clearTimeout(D.r); const [x, y] = daTela(D.x0, D.y0); let f = item1; if (tocaMaquina(x, y, f.tipo === 'mao')) { D.modo = 'nada'; return; } if (acendePote(x, y) || empurraChoque(x)) { D.modo = 'nada'; return; } if (f.tipo === 'mao' && achaTigela(x, y) >= 0 || placaTigela(x, y)) f = FTIGELA; if (f.tipo === 'mao' && !corpoNoPonto(x, y, 6 + 6 / cam.z, PEGAVEL)) { D.modo = 'camera'; return; } if (x < -6 || y < -6 || x > W + 6 || y > H + 6) { D.modo = 'camera'; return; }
  fotografa(); D.modo = 'usa'; const p = corpoNoPonto(x, y, 10, b => b.boneco && !b.solto); if (p) bonecoVisto = p.b.boneco; poeToque(id, lim(x, 1, W - 2), lim(y, 1, H - 2), f); const [a, b] = daTela(D.x, D.y); moveToque(id, a, b);
}
function comecaPinca() { const l = [...dedos.values()].filter(d => d.modo !== 'usa'); if (l.length < 2) return; const [a, b] = l; for (const d of [a, b]) { clearTimeout(d.r); d.modo = 'pinca'; } const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pinca = { a, b, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), z: cam.z, p: daTela(mx, my) }; _panMao = jogo.n; }
function zoomEm(z, sx, sy, p) { cam.tz = z; prendeCam(); cam.z = cam.tz; cam.tx = p[0] - (sx - cam.larg / 2) / cam.z; cam.ty = p[1] - (sy - cam.alt / 2) / cam.z; prendeCam(); cam.x = cam.tx; cam.y = cam.ty; }
function andaCamera(dx, dy) { cam.tx = cam.x - dx / cam.z; cam.ty = cam.y - dy / cam.z; prendeCam(); cam.x = cam.tx; cam.y = cam.ty; _panMao = jogo.n; }
function ligaDedos() {
  const cv = video.canvas, onde = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); Som.liga(); if (ui.aberta || !jogo.rodando) return; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); const [x, y] = onde(e), D = { x, y, x0: x, y0: y, t0: jogo.n, modo: 'espera', r: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* dedo ja saiu */ }
    if (e.pointerType === 'mouse' && e.button !== 0) { D.modo = 'camera'; dedos.set(e.pointerId, D); return; } dedos.set(e.pointerId, D); if (e.pointerType === 'mouse') { usaDedo(D, e.pointerId); return; }
    const usando = [...dedos.values()].some(d => d.modo === 'usa'); if (dedos.size === 2 && !usando) { comecaPinca(); return; } if (dedos.size > 2 && pinca) { D.modo = 'nada'; return; }
    D.r = setTimeout(() => { if (D.modo === 'espera') usaDedo(D, e.pointerId); }, usando ? 10 : 70); // espera um tiquinho: pode ser o comeco de uma pinca
  });
  cv.addEventListener('pointermove', e => {
    const [x, y] = onde(e), D = dedos.get(e.pointerId); if (!D) { const p = daTela(x, y); foco.x = p[0]; foco.y = p[1]; return; } const dx = x - D.x, dy = y - D.y; D.x = x; D.y = y; const p = daTela(x, y); foco.x = p[0]; foco.y = p[1];
    if (D.modo === 'espera' && Math.hypot(x - D.x0, y - D.y0) > 9) usaDedo(D, e.pointerId); if (D.modo === 'usa') { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (l && l.length > 2 && item1.tipo === 'corta') for (const q of l) { const [a, b] = onde(q), w = daTela(a, b); moveToque(e.pointerId, w[0], w[1]); } else moveToque(e.pointerId, p[0], p[1]); }
    else if (D.modo === 'camera') andaCamera(dx, dy); else if (D.modo === 'pinca' && pinca) { const { a, b } = pinca, d = Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); zoomEm(pinca.z * d / pinca.d, (a.x + b.x) / 2, (a.y + b.y) / 2, pinca.p); _panMao = jogo.n; }
  });
  const solta1 = e => { const D = dedos.get(e.pointerId); if (!D) return; dedos.delete(e.pointerId); clearTimeout(D.r); if (D.modo === 'espera' && e.type === 'pointerup') { usaDedo(D, e.pointerId); if (D.modo === 'usa') { const id = e.pointerId; D.modo = 'fim'; jogo.soltar.push([id, 3]); } } else if (D.modo === 'usa') tiraToque(e.pointerId); if (D.modo === 'pinca') { pinca = null; for (const d of dedos.values()) if (d.modo === 'pinca') d.modo = 'nada'; } };
  cv.addEventListener('pointerup', solta1); cv.addEventListener('pointercancel', solta1); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = onde(e); if (e.shiftKey) { andaCamera(-e.deltaY, 0); return; } zoomEm(cam.z * Math.exp(-lim(e.deltaY, -120, 120) * .0016), x, y, daTela(x, y)); _panMao = jogo.n; }, { passive: false });
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (e.target === cv || n === 'gesturestart') e.preventDefault(); }, { passive: false });
}
jogo.soltar = []; // toques curtinhos: duram alguns quadros para a ferramenta funcionar
function ligaTeclas() {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey) { if (e.key.toLowerCase() === 'z') { e.preventDefault(); ui.desfaz.click(); } return; } if (!jogo.rodando) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'Escape' || k === 'g') { if (ui.aberta) fechaGaveta(); else abreGaveta(); return; } if (ui.aberta) return;
    const T = { 1: ui.atual, 2: ui.antes, 3: ui.luva, 4: ui.borracha, z: ui.desfaz, v: ui.vel, c: ui.cura, l: ui.limpa, r: ui.refaz, ' ': ui.pausa }[k]; if (T) { e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); if (!e.repeat) { if (k === '1' && item1 === atual) return; T.click(); } } else if (k === 'q') gira(-PI / 24); else if (k === 'e') gira(PI / 24); else if (k === 'x') detonaTudo(); else if (k === '+' || k === '=') mudaTamanho(1); else if (k === '-') mudaTamanho(-1); else if (k.startsWith('Arrow')) { e.preventDefault(); const d = 60; andaCamera(k === 'ArrowLeft' ? d : k === 'ArrowRight' ? -d : 0, k === 'ArrowUp' ? d : k === 'ArrowDown' ? -d : 0); }
  });
}

/* ---------- a camera acompanha o boneco quando a cena esta de perto ---------- */
function segueBoneco() {
  for (const [id, D] of dedos) if (D.modo === 'usa' && toques.has(id)) { const t = toques.get(id), m = 34, v = 3.2, L = cam.larg - cam.dir, dx = D.x < m + cam.esq ? -v : D.x > L - m ? v : 0, dy = D.y < m ? -v : D.y > cam.alt - cam.baixo - 12 ? v : 0; if ((dx || dy) && t.t > 12) { cam.tx = cam.x + dx * 4; cam.ty = cam.y + dy * 4; prendeCam(); const p = daTela(D.x, D.y); moveToque(id, p[0], p[1]); _panMao = jogo.n; } return; }
  if (cfg.segue && segueDuelo(!dedos.size && jogo.n - _panMao > 120)) return; if (!cfg.segue || jogo.n - _panMao < 200 || dedos.size) return; const b = qualBoneco(), C = b && b.corpo(); if (!C) return; const [x, y] = paraTela(C.x, C.y), L = cam.larg, A = cam.alt - cam.baixo, mx = L * .24, my = A * .2; if (x < mx) cam.tx = cam.x - (mx - x) / cam.z * 1.6; else if (x > L - mx) cam.tx = cam.x + (x - L + mx) / cam.z * 1.6; if (y < my) cam.ty = cam.y - (my - y) / cam.z * 1.6; else if (y > A - my) cam.ty = cam.y + (y - A + my) / cam.z * 1.6;
}

/* ---------- relogio: 60 passos por segundo em qualquer aparelho ---------- */
function volta(t) {
  requestAnimationFrame(volta); if (document.hidden) { jogo.ult = t; return; } const ms = Math.min(100, t - (jogo.ult || t)); jogo.ult = t; jogo.sobra += ms * .06; let n = Math.floor(jogo.sobra + .12); if (n > 2) { n = 2; jogo.sobra = 0; } else jogo.sobra -= n; jogo.n++; const a = performance.now();
  for (let k = 0; k < n; k++) { umQuadro(); if (tempo.x > 1 && tempo.vel && !cena.parado) umQuadro(); for (let i = jogo.soltar.length - 1; i >= 0; i--) if (--jogo.soltar[i][1] <= 0) { tiraToque(jogo.soltar[i][0]); jogo.soltar.splice(i, 1); } } segueBoneco(); passoCamera(ms / 1000);
  video.cinza = lerp(video.cinza, cena.parado > 0 ? .85 : 0, .12); if (Som.A.cx) Som.A.ritmo = lerp(Som.A.ritmo, tempo.vel && tempo.x < 1 ? .55 : tempo.x > 1 ? 1.2 : 1, .15); if (n) desenhaQuadro(); Som.adianta(); Som.passoMus(); if (jogo.n % 6 === 0) { medeAmbiente(); Som.passoAmb(); } passoUi(jogo.n); passoTelaLuta(jogo.n);
  const g = performance.now() - a; jogo.media += (g - jogo.media) * .03; if (cfg.bonito && jogo.n > 240) { jogo.ruins = ms > 27 && jogo.media > 9 ? jogo.ruins + 1 : Math.max(0, jogo.ruins - .5); if (jogo.ruins > 150) { jogo.ruins = -1e6; video.qual = 0; mede(); } } // aparelho lento: tira o brilho extra sozinho
}
function medeAmbiente() { let f = 0; for (let i = 0; i < lC.length; i += 3) f += lC[i]; Som.quer.fogo = tempo.vel === 0 ? 0 : Math.min(1, f / 60); avisar('ambiente'); }
ouvir('sobreTela', () => { for (const m of maquinas) if (m.desenha) m.desenha(); mostraBotoes(); for (const t of toques.values()) { const T = TIPOS[t.f.tipo]; if (T && T.desenha) T.desenha(t); } pintaPregos(); pintaRastros(); pintaCoracoes(); pintaCravadas(); pintaBichos(); pintaAbelhas(); });

/* ---------- partida ---------- */
function comeca() {
  if (jogo.rodando) return; jogo.rodando = true; Som.liga(); Som.musica(mapaAtual.musica || 'lab'); som('descoberta', undefined, .5); const a = document.getElementById('abertura'); a.classList.add('sai'); setTimeout(() => a.remove(), 400);
  if (!cfg.viu) { cfg.viu = true; salvaOp(); setTimeout(() => aviso('Bem-vindo ao laboratório!', 'Toque na cena para usar o item. Toque no item, embaixo na esquerda, para trocar.', ITEM.estrela, () => abreGaveta('itens'), 7000), 600); }
}
/* titulo da abertura: LABORATORIO em branco e DO CAOS com as listras da faixa colorida */
function pintaTitulo(cv, t) {
  const A = leLetras('LABORATÓRIO'), B = leLetras('DO CAOS'), sa = 2, sb = 4, w = Math.max(A.w * sa, B.w * sb) + 16, h = 74; if (cv.width !== w) { cv.width = w; cv.height = h; const k = Math.min(1, (innerWidth * med.dpr / med.u - 16) / w); medida(cv, w * k, h * k); } const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); const xa = (w - A.w * sa) >> 1, xb = (w - B.w * sb) >> 1; x.fillStyle = 'rgba(0,0,0,.45)';
  letrona(x, A, xa, 4, sa, () => 'rgba(0,0,0,.5)', 2, 'rgba(0,0,0,.2)'); letrona(x, A, xa, 0, sa, (u, v) => v < 5 ? '#ffffff' : v > 8 ? '#c3c8de' : '#eef1fa', 3); for (let v = 0; v < B.h; v++) for (let u = 0; u < B.w; u++) if (B.p[v * B.w + u]) { x.fillStyle = '#110d1e'; x.fillRect(xb + u * sb - 4, 18 + v * sb - 3, sb + 8, sb + 10); }
  for (let v = 0; v < B.h; v++) for (let u = 0; u < B.w; u++) if (B.p[v * B.w + u]) for (let b = 0; b < sb; b++) for (let a = 0; a < sb; a++) { const X = xb + u * sb + a, Y = 18 + v * sb + b, [k, e] = listra(X * .62, Y * .62, t); x.fillStyle = v < 5 && b < 1 ? ARCOCLARO[k] : v > 9 && b > 1 || e ? ARCO[k][1] : ARCO[k][0]; x.fillRect(X, Y, 1, 1); }
}
function poeAbertura() { const cv = document.createElement('canvas'), b = bota('', 'Jogar', comeca, 'JOGAR'); b.id = 'jogar'; const a = el('div', '', cv, b, el('p', '', 'Pegue, bata, queime, congele e exploda. Depois é só tocar em CURAR.')); a.id = 'abertura'; a.addEventListener('pointerdown', () => Som.liga()); document.body.append(a); let t = 0; const passo = () => { if (jogo.rodando) return; pintaTitulo(cv, t += .18); setTimeout(passo, 60); }; passo(); }
async function parte() {
  medeTela(); try { await Promise.race([Promise.all(['8px Lab', '8px LabN'].map(f => document.fonts.load(f, 'CAOS'))), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* segue com a letra comum */ }
  ligaVideo(document.getElementById('tela')); mede(); montaUi(); abreMapa(MAPA[cfg.mapa] ? cfg.mapa : 'lab', { boneco: PELES[cfg.boneco] ? cfg.boneco : 'boneco' }); aplicaOp(); ajeita(true); ligaDedos(); ligaTeclas(); for (let k = 0; k < 40; k++) umQuadro(); desenhaQuadro(); poeAbertura();
  let r1 = 0, w0 = innerWidth; const mudou = () => { clearTimeout(r1); r1 = setTimeout(() => { if (document.activeElement === ui.busca && innerWidth === w0) return; w0 = innerWidth; medeTela(); mede(); refazUi(); ajeita(true); }, 120); }; addEventListener('resize', mudou); addEventListener('orientationchange', mudou); ui.busca.addEventListener('blur', () => setTimeout(mudou, 200)); // teclado do celular aberto: a tela nao muda
  document.addEventListener('visibilitychange', () => { Som.esconde(document.hidden); if (document.hidden) { soltaToques(); dedos.clear(); pinca = null; } }); addEventListener('blur', () => { soltaToques(); dedos.clear(); pinca = null; }); requestAnimationFrame(volta);
}
if (typeof document !== 'undefined' && document.getElementById && document.getElementById('tela')) parte();
