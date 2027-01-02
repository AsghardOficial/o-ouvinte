/* ============================================================================
   17_laco: a ordem em que tudo acontece em cada quadro, os dedos na tela,
   a camera lenta, a pausa e o DESFAZER.
   ========================================================================== */
const tempo = { vel: 1, acum: 0 };                // vel: 1 normal, .25 camera lenta, 0 pausado

/* ---------- dedos: cada um segura uma ferramenta ---------- */
function poeToque(id, x, y, f) { const t = { id, f, x, y, ax: x, ay: y, vx: 0, vy: 0, t: 0, d: {} }; toques.set(id, t); avisar('usou', f); const T = TIPOS[f.tipo]; if (T && T.desce) T.desce(t); return t; }
function moveToque(id, x, y) { const t = toques.get(id); if (t) { t.x = lim(x, 1, W - 2); t.y = lim(y, 1, H - 2); } }
function tiraToque(id) { const t = toques.get(id); if (!t) return; toques.delete(id); t.ax = t.x - t.vx; t.ay = t.y - t.vy; const T = TIPOS[t.f.tipo]; if (T && T.sobe) T.sobe(t); }
function soltaToques() { for (const id of [...toques.keys()]) tiraToque(id); }
function usaToques(parado) {
  for (const t of toques.values()) {
    t.t++; t.vx = lerp(t.vx, t.x - t.ax, .45); t.vy = lerp(t.vy, t.y - t.ay, .45); const T = TIPOS[t.f.tipo]; if (T && T.segura) T.segura(t);
    if (parado && t.d.j && t.d.b && !t.d.b.morto && t.d.j.tx !== undefined) arrastaParado(t); t.ax = t.x; t.ay = t.y;
  }
}
function arrastaParado(t) { // com o tempo parado da para mudar as coisas de lugar com o dedo
  const b = t.d.b, p = paraMundo(b, t.d.j.bx, t.d.j.by); let dx = (t.x - p[0]) * .4, dy = (t.y - p[1]) * .4; const l = Math.hypot(dx, dy); if (l < .3) return; if (l > 13) { dx *= 13 / l; dy *= 13 / l; } const L = b.boneco && !b.solto ? Object.values(b.boneco.p).filter(q => !q.morto && !q.solto) : [b];
  const cabe = (u, v) => L.every(q => { const x = (q.x + u) | 0, y = (q.y + v) | 0; return x > 3 && y > 3 && x < W - 4 && y < H - 4 && TIPO[mat[y * W + x]] !== T_SOLIDO; }); if (!cabe(dx, dy)) { if (cabe(dx, 0)) dy = 0; else if (cabe(0, dy)) dx = 0; else return; }
  for (const q of L) { q.x += dx; q.y += dy; q.vx = q.vy = 0; } if (b.boneco && !b.solto) { b.boneco.xAlvo += dx; for (const q of b.boneco.pes) { q.x += dx; q.y += dy; } }
}

/* ---------- um quadro de simulacao ---------- */
function umQuadro() {
  const v = tempo.vel, parado = cena.parado > 0 || v <= 0; if (cena.parado > 0 && v > 0) cena.parado--;
  if (parado) { usaToques(true); for (const b of corpos) b.fx = b.fy = b.tq = 0; passoDepois(); for (let i = corpos.length - 1; i >= 0; i--) if (corpos[i].morto) tiraCorpo(corpos[i]); carimba(); passoEfeitos(1 / 60, true); passoOndas(1 / 60); cena.quadro++; return; }
  const dt = v / 60; tempo.acum += v; const cheio = tempo.acum > .999, lento = v < 1; if (cheio) tempo.acum -= 1;
  if (cheio) { // em camera lenta, itens e elementos andam a cada 4 quadros; a fisica anda sempre
    if (lento) for (const b of corpos) { b.gx = b.fx; b.gy = b.fy; b.gq = b.tq; } usaToques(false); passoItens(1 / 60); for (const m of maquinas) if (m.passo) m.passo(1 / 60); for (const b of bonecos.slice()) b.passo1(1 / 60); passoLuta(1 / 60);
    if (lento) for (const b of corpos) { b.gx = b.fx - (b.gx || 0); b.gy = b.fy - (b.gy || 0); b.gq = b.tq - (b.gq || 0); }
  } else for (const b of corpos) if (b.gx !== undefined) { b.fx += b.gx; b.fy += b.gy; b.tq += b.gq; }
  passoFisica(dt); passoDepois(); passoExp(); passoCorpos(dt); carimba(); deslocaCelulas();
  if (cheio) { passoCelulas(); if (cena.quadro & 1 || lento) passoCalor(); passoEletrico(); passoAr(); passoBum(); }
  passoParticulas(dt, v); passoOndas(dt); passoEfeitos(dt, false); cena.quadro++; cena.tempo += dt; if (portais.length && !efeitos.includes(passoPortais)) portais.length = 0;
}

/* ---------- desfazer: guarda uma copia do mundo antes de cada acao ---------- */
const historia = []; let _tHist = -99;
function fotografa(forca) {
  if (!forca && (cena.quadro - _tHist < 24 && historia.length)) return; _tHist = cena.quadro; const vistos = new Map(), fila = [];
  const ve = o => { if (!o || typeof o !== 'object' || vistos.has(o) || o.des || o === MUNDO || o instanceof Forma || o instanceof Map || o instanceof Set || _peles.has(o)) return; vistos.set(o, null); fila.push(o); };
  for (const r of [corpos, juntas, bonecos, maquinas, portais, cravadas]) ve(r);
  while (fila.length) { const o = fila.pop(); if (ArrayBuffer.isView(o)) { vistos.set(o, o.slice()); continue; } if (Array.isArray(o)) { vistos.set(o, o.slice()); for (const q of o) ve(q); continue; } const c = {}; for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k)) { const v = o[k]; c[k] = v; if (v && typeof v === 'object') ve(v); } vistos.set(o, c); }
  historia.push({ vistos, mapa: mapaAtual, W, H, mat: mat.slice(), tem: tem.slice(), vid: vid.slice(), tin: tin.slice(), vel: vel.slice(), clima: Object.assign({}, clima) }); if (historia.length > 6) historia.shift();
}
const _peles = new Set(Object.values(PELES));
function desfaz() {
  soltaToques(); const f = historia.pop(); if (!f || f.mapa !== mapaAtual || f.W !== W || f.H !== H) return false;
  for (const [o, c] of f.vistos) { if (ArrayBuffer.isView(o)) o.set(c); else if (Array.isArray(o)) { o.length = 0; for (const q of c) o.push(q); } else { for (const k in o) if (Object.prototype.hasOwnProperty.call(o, k) && !(k in c)) delete o[k]; Object.assign(o, c); } }
  mat.set(f.mat); tem.set(f.tem); vid.set(f.vid); tin.set(f.tin); vel.set(f.vel); Object.assign(clima, f.clima); pares.clear(); listaPares = []; efeitos.length = 0; video.dominio = null; tiros.length = 0; if (luta) acabaLuta(); portais.length = 0; filaDepois.length = 0; pN = 0; cena.parado = 0; video.buraco = null; corpoEm.fill(0);
  for (const j of juntas.slice()) if (j.nome === 'dedo' || j.nome === 'fio') tiraJunta(j); for (const b of corpos.slice()) { b.agarrado = false; if (b.naMao && !b.fixo) tiraCorpo(b); } acordaArea(0, 0, W - 1, H - 1); chQuente.fill(3); return true;
}

/* ---------- limpar ---------- */
function limpa(modo) { // 'objetos', 'restos' ou 'tudo'
  soltaToques(); fotografa(true); const doMapa = b => b.domapa; let n = 0;
  for (const b of corpos.slice()) { const vivo = b.boneco && !b.solto; if (doMapa(b) || vivo) continue; if (modo === 'restos' && b.item && !b.pedaco && !b.bala) continue; if (modo !== 'restos') { solta(P_POEIRA, b.x, b.y, rs(20), -20, hex('#d8c4a8'), 24); } tiraCorpo(b); n++; }
  if (modo !== 'objetos') for (let i = 0; i < N; i++) { const t = TIPO[mat[i]]; if (t !== T_VAZIO && t !== T_SOLIDO) { tira(i); tem[i] = clima.temp; n++; } }
  if (modo !== 'objetos') { limpaManchas(); cravadas.length = 0; pN = 0; } if (modo === 'tudo') { for (const j of juntas.slice()) if (j.nome === 'corda' || j instanceof Linha && !j.domapa) tiraJunta(j); portais.length = 0; } efeitos.length = 0; video.buraco = null; cena.parado = 0; som('vento', W / 2, .8); return n;
}
