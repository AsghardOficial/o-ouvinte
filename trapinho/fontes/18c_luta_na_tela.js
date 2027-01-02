/* ============================================================================
   18c_luta_na_tela: barras do duelo, contagem de golpes, aviso do choque e a
   musica de luta.
   ========================================================================== */
const combo = { n: 0, dano: 0, ult: -999, de: null, e: null }, NOTAS = [[3, 'D', '#9aa4c0'], [6, 'C', '#6ad0ff'], [10, 'B', '#6affa0'], [16, 'A', '#ffd24a'], [24, 'S', '#ff8a3c'], [36, 'SS', '#ff4a6a'], [52, 'SSS', '#e06aff']];
ouvir('bateu', (b, q, porque) => {
  if (!cfg.combo || q < .7 || /frio|afogado|fogo|recheio|cabeca/.test(porque)) return; const Q = cena.quadro; if (Q < combo.ult || Q - combo.ult > 130 || luta && combo.de !== b) { combo.n = 0; combo.dano = 0; } combo.de = b; combo.dano += q; if (Q - combo.ult < 3 && combo.n) { combo.ult = Q; return; } combo.ult = Q; combo.n++; combo.mudou = true;
});
function pintaCombo() {
  const e = combo.e || (ui.raiz && (combo.e = el('div', '', el('b'), el('span', '', 'golpes'), el('i')))); if (!e) return; if (!e.id) { e.id = 'combo'; ui.raiz.append(e); } const Q = cena.quadro, vivo = combo.n >= 3 && Q >= combo.ult && Q - combo.ult < 130; e.classList.toggle('ver', vivo); if (!vivo || !combo.mudou) return; combo.mudou = false;
  let r = NOTAS[0]; for (const q of NOTAS) if (combo.n >= q[0]) r = q; const [b, , i] = e.children; b.textContent = combo.n; i.textContent = r[1]; e.style.setProperty('--d', r[2]); b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula'); if (combo.nota !== r[1]) { combo.nota = r[1]; i.classList.remove('pula'); void i.offsetWidth; i.classList.add('pula'); }
}
function montaDuelo(L) {
  const v = document.getElementById('duelo'); if (v) v.remove(); ui.duelo = null; if (!L || !ui.raiz) return; const lado = (o, c) => { const d = el('div', c, el('b', '', o.luz.f.nome), el('i', '', el('s'), el('u')), el('em')); d.style.setProperty('--d', o.luz.f.cor); d.style.setProperty('--d2', o.luz.f.cor2); return d; }, a = lado(L.a, 'esq'), b = lado(L.b, 'dir'), e = el('div', '', a, el('strong', '', 'VS'), b); e.id = 'duelo'; ui.raiz.append(e); ui.duelo = [[L.a, a], [L.b, b]];
}
ouvir('duelo', montaDuelo); ouvir('grito', (s, cor) => { const f = ui.faixa; if (!f) return; f.textContent = s + '!'; f.style.color = cor; combo.ult = -999; f.classList.remove('ver'); f.classList.toggle('longa', s.length > 13); void f.offsetWidth; f.classList.add('ver'); });
ouvir('musica', id => Som.musica(id || (luta ? 'luta' : mapaAtual.musica) || 'lab'));
ouvir('choque', (a, b) => {
  const v = document.getElementById('choque'); if (v) v.remove(); if (!ui.raiz) return; const d = document.getElementById('dominio'); if (d) d.remove(); if (!a) { if (ui.faixa) ui.faixa.classList.remove('longa'); faixa(b.nome, b.cor); return; } const n = f => { const e = el('b', '', f.nome); e.style.color = f.cor; return e; }, e = el('div', '', el('small', '', 'Choque de domínios'), el('span', '', n(a), el('i', '', 'X'), n(b)), el('p', '', 'Toque no lado que deve vencer')); e.id = 'choque'; if (a.nome.length + b.nome.length > 24) e.className = 'longo'; ui.raiz.append(e); setTimeout(() => e.remove(), 9000);
});
function passoTelaLuta(n) { if (n % 4) return; pintaCombo(); if (ui.duelo) for (const [b, e] of ui.duelo) { const v = Math.max(0, b.morto ? 0 : b.vida), i = e.children[1]; i.children[1].style.width = v + '%'; i.children[0].style.width = v + '%'; e.children[2].style.width = (b.luz ? b.luz.en * 100 : 0) + '%'; e.classList.toggle('cheio', !!b.luz && b.luz.en >= 1); } const c = document.getElementById('choque'); if (c && !(video.dominio && video.dominio.choque)) c.remove(); }
