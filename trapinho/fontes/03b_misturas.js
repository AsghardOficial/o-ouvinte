/* ============================================================================
   03b_misturas: o que acontece quando um ingrediente encosta no outro.
   junta(a, b, chance, f): reacao que vale dos dois lados; em f, i e sempre quem
   esta em "a" e j quem esta em "b". A maioria segue o que acontece de verdade.
   ========================================================================== */
const MUDOU = [], ESFRIA = [], AGITA = [], ACENDEU = [];
const junta = (a, b, p, f) => { reacao(a, b, p, f); reacao([].concat(b).filter(m => VIVO[m]), a, p, (i, j) => f(j, i)); };
const lugarX = i => i % W, lugarY = i => (i / W) | 0;
const topoDe = i => { let j = i; for (let k = 0; k < 120 && j > W * 2; k++) { if (livre(j)) return j; if (TIPO[mat[j]] === T_SOLIDO) return -1; j -= W; } return -1; };
/* espuma e respingo que saem por cima do pote */
function jorra(i, m, n, v, cor = 0, t, abre = 26) { const j = topoDe(i); if (j < 0) return; const x = lugarX(j), y = lugarY(j), q = j + W * 9; if (q < N - W && livre(q - 7) && livre(q + 7)) { abre += 130; v *= .5; } for (let k = 0; k < n; k++) goteja(x, y, rs(abre), -v * (.25 + rnd() * .75), m, t, cor); }

/* ---------- cor: reparte o corante entre dois vizinhos ---------- */
const _dona = p => { const r = p & 255, y = (p >> 8) & 255, b = (p >> 16) & 255; if ((p >>> 24) > 20) return ''; return r > 24 && r > 4 * (y + b) ? 'r' : y > 24 && y > 4 * (r + b) ? 'y' : b > 24 && b > 4 * (r + y) ? 'b' : ''; };
const _par = { ry: 'corlaranja', yr: 'corlaranja', yb: 'corverde', by: 'corverde', rb: 'corroxo', br: 'corroxo' };
function espalhaCor(i, j, m, n) {
  if (TIPO[m] === T_SOLIDO || TIPO[n] === T_SOLIDO || (TIPO[m] !== T_LIQ && TIPO[n] !== T_LIQ) || rnd() > Math.max(.14, Math.min(ESCORRE[m], ESCORRE[n]))) return;
  const a = pig[i], b = pig[j]; let c = 0, d = 0, df = 0;
  for (let e = 0; e < 32; e += 8) { const u = (a >>> e) & 255, v = (b >>> e) & 255, s = u + v, h = s >> 1; df = Math.max(df, Math.abs(u - v)); c |= (u >= v ? s - h : h) << e; d |= (u >= v ? h : s - h) << e; }
  if (df < 2) return; pig[i] = c >>> 0; pig[j] = d >>> 0; acorda(i); acorda(j);
  if (df > 24 && rnd() < .3) { const q = _par[_dona(a) + _dona(b)]; if (q) descobre(q); }
}
/* liquidos parecidos vao se embaralhando ate ficar tudo igual */
function seMistura(i, j, m, n) {
  if (!seJunta(m, n) || corpoEm[i] || corpoEm[j] || rnd() > .3 * Math.max(.16, Math.min(ESCORRE[m], ESCORRE[n]))) return false;
  let s = 0; for (let k = 0; k < 8; k++) if (mat[i + D8[k]] === m) s++; if (s < 4) return false; // ja esta bem misturado
  troca(i, j); vis[j] = tique; return true;
}
/* quem ja virou mistura puxa o resto, se for a maioria em volta */
const puxa = (a, b, p = .1, q = 5) => reacao(a, b, p, (i, j) => { let s = 0; for (let k = 0; k < 8; k++) if (mat[j + D8[k]] !== mat[j] && TIPO[mat[j + D8[k]]] === T_LIQ) s++; if (s >= q) vira1(j, mat[i]); });
/* po que se dissolve: o liquido vira outro; gasta = quanto do po some a cada quadradinho */
const some = (liq, pos, novo, p, id, gasta = .25, cor = 0, se) => junta(liq, pos, p, (i, j) => { if (se && !se(i, j)) return; const c = ACEITA[mat[j]] ? pig[j] : 0; vira1(i, novo); if (c || cor) pig[i] = maisPig(pig[i], maisPig(c, cor)); if (rnd() < gasta) tira(j); if (id) descobre(id); });
/* dois liquidos que viram outra coisa; sobra = chance de os dois virarem */
const vira2 = (a, b, novo, p, id, sobra = .8, f) => junta(a, b, p, (i, j) => { const c = maisPig(pig[i], pig[j]); vira1(i, novo); pig[i] = ACEITA[novo] ? c : 0; if (rnd() < sobra) { const d = pig[j]; vira1(j, novo); pig[j] = ACEITA[novo] ? d : 0; } else tira(j); if (f) f(i, j); if (id) descobre(id); });
const quente = g => (i, j) => tem[i] > g || tem[j] > g;

/* ---------- cores ---------- */
const MISTURAM = []; for (let m = 0; m < NMAT2; m++) if (MIS[m] && m !== CORANTE) MISTURAM.push(m);
junta(CORANTE, MISTURAM, .3, (i, j) => { vira1(i, mat[j]); descobre('corante'); });
junta(MISTURAM, POCOR, .3, (i, j) => { pig[i] = maisPig(pig[i], pig[j]); if (rnd() < .3) tira(j); descobre('corante'); });
reacao(AGUADOS, CARVAO, .3, (i, j) => { if (mat[i] === CORANTE) vira1(i, AGUA); if (pig[i]) { pig[i] = 0; descobre('carvaofiltro'); } });
reacao(AGUADOS, PAPELAO, .05, (i, j) => { if (pig[i]) { pig[j] = maisPig(pig[j], pig[i], .4); descobre('papelcor'); } });
reacao([LIMAO, LEITE, VINAGRE], PAPELAO, .2, (i, j) => { if (!pig[j]) pig[j] = 2 << 8; });
QUENTE[PAPELAO] = 105; QUENTEV[PAPELAO] = PAPELAO; MUDA[PAPELAO] = .05; MUDOU[PAPELAO] = i => { if (pig[i] === 2 << 8) { pig[i] = pigDe([130, 120, 60, 0]); descobre('tintainvisivel'); } return true; };
junta(SANITARIA, MISTURAM.filter(m => m !== SANITARIA), .1, (i, j) => { if (mat[j] === CORANTE) vira1(j, AGUA); if (pig[j]) { pig[j] = 0; descobre('descora'); } });
/* detergente corta a tensao do leite e as cores saem correndo */
junta(SABAO, LEITE, .25, (i, j) => {
  let cor = false; const x = lugarX(i), y = lugarY(i); for (let k = 0; k < 12; k++) { const a = rnd() * TAU, d = 2 + rnd() * 9, X = x + Math.cos(a) * d | 0, Y = y + Math.sin(a) * d * .6 | 0, X2 = x + Math.cos(a) * (d + 4) | 0, Y2 = y + Math.sin(a) * (d + 4) * .6 | 0; if (!dentro(X, Y) || !dentro(X2, Y2)) continue; const p = Y * W + X, q = Y2 * W + X2; if (mat[p] === LEITE && mat[q] === LEITE) { if (pig[p] !== pig[q]) cor = true; const c = pig[p]; pig[p] = pig[q]; pig[q] = c; acorda(p); } }
  if (cor) descobre('leitecolorido'); if (rnd() < .03) vira1(i, LEITE);
});
/* repolho roxo mostra o que e azedo e o que e basico */
const AZEDOS = [VINAGRE, LIMAO, LIMAGUA, ACIDO], BASICOS = [AGUASODA, SANITARIA, AGUACAL, CALTURVA];
junta(INDIC, AZEDOS, .3, (i, j) => { pig[i] = pigDe([90, 0, 0, 160]); if (rnd() < .2) vira1(j, INDIC); descobre('phacido'); });
junta(INDIC, BASICOS, .3, (i, j) => { pig[i] = pigDe([0, 255, 90, 0]); if (rnd() < .2) vira1(j, INDIC); descobre('phbase'); });
junta(INDIC, [BICARB, SODA, CALVIVA], .2, (i, j) => { pig[i] = pigDe(mat[j] === BICARB ? [0, 70, 220, 0] : [0, 255, 90, 0]); if (rnd() < .06) tira(j); descobre('phbase'); });
IDADE[GUACHE] = (i, x, y) => { if (rnd() < .0015 && livre(i - W) && TIPO[mat[i + W]] === T_SOLIDO) { mancha(x, y + 1, pinte(CORB[GUACHE], GUACHE, pig[i]), 210); tira(i); return true; } return false; };

/* ---------- leite, chocolate e cafe ---------- */
some([LEITE, LEITEDOCE], CACAU, ACHOCO, .16, 'achocolatado', .22); some(AGUA, CACAU, ACHOCO, .08, 'chocoagua', .3);
junta([LEITE, LEITEDOCE], CHOCOLIQ, .08, (i, j) => { vira1(i, ACHOCO); if (rnd() < .2) vira1(j, ACHOCO); descobre('achocolatado'); });
some(AGUA, LEITEPO, LEITE, .16, 'leitepo', .2); puxa(LEITE, AGUA, .05, 6);
some(AGUA, CAFEPO, CAFE, .2, 'cafe', .12, 0, quente(55)); some(AGUA, ERVA, CHA, .16, 'cha', .05, 0, quente(50));
vira2(CAFE, [LEITE, LEITEDOCE], CAFELEITE, .1, 'cafeleite', 1); some(CAFELEITE, CACAU, CAPUCCINO, .14, 'capuccino', .2); vira2(CAFE, ACHOCO, CAPUCCINO, .1, 'capuccino', 1);
junta(CHA, LIMAO, .12, (i, j) => { pig[i] = maisPig(pig[i], pigDe([0, 40, 0, 0])); vira1(j, CHA); descobre('chalimao'); });
puxa(ACHOCO, [LEITE, AGUA, LEITEDOCE]); puxa([CAFE, CHA], AGUA); puxa(CAFELEITE, [LEITE, CAFE]); puxa(CAPUCCINO, [CAFELEITE, CAFE, ACHOCO]);

/* ---------- acucar, doces e gelados ---------- */
some(AGUA, ACUCAR, AGUADOCE, .1, 'aguadoce', .3); some(AGUADOCE, ACUCAR, XAROPE, .03, 'calda', .5); some(LEITE, ACUCAR, LEITEDOCE, .1, 'leitedoce', .3); puxa(AGUADOCE, AGUA); puxa(LEITEDOCE, LEITE);
some(LEITEDOCE, LEITEPO, LEITECON, .1, 'leitecondensado', .5); some(LEITECON, CACAU, MASSABRI, .14, 'massabrigadeiro', .25); puxa(MASSABRI, LEITECON, .05);
vira2(LEITECON, LIMAO, MOUSSE, .12, 'mousse', .9); puxa(MOUSSE, LEITECON, .05); some(CREME, ACUCAR, CHANTILLY, .12, 'chantilly', .5); vira2(CREME, CHOCOLIQ, BRIGA, .1, 'ganache', 1);
some(AGUA, SUCOPO, SUCO, .16, 'suco', .16); some([AGUADOCE, AGUAGAS], SUCOPO, SUCO, .16, 'suco', .16); puxa(SUCO, [AGUA, AGUADOCE]);
vira2(AGUA, LIMAO, LIMAGUA, .08, '', 1); some([LIMAGUA, LIMAO], ACUCAR, LIMONADA, .14, 'limonada', .3); vira2([LIMAGUA, LIMAO], AGUADOCE, LIMONADA, .1, 'limonada', 1); puxa(LIMONADA, [LIMAGUA, AGUA, LIMAO]);
some(AGUAGAS, ACUCAR, REFRI, .1, 'refricaseiro', .3); vira2(AGUAGAS, XAROPE, REFRI, .1, 'refricaseiro', 1);
junta(SORVETE, [LEITE, LEITEDOCE], .05, (i, j) => { vira1(i, LEITEMOR); vira1(j, LEITEMOR); descobre('milkshake'); });
junta(SORVETE, REFRI, .1, (i, j) => { jorra(j, ESPUMA, 2, 60); if (rnd() < .3) vira1(i, LEITEMOR); if (rnd() < .3) tira(j); descobre('vacapreta'); });
junta(CARALIQ, PIPOCA, .12, (i, j) => { vira1(j, PIPDOCE); if (rnd() < .3) tira(i); descobre('pipocadoce'); });
junta(CARALIQ, [LEITE, CREME], .1, (i, j) => { vira1(i, DOCELEITE); if (rnd() < .5) vira1(j, DOCELEITE); else vira1(j, VAPOR); descobre('doceleite'); });
junta([CARALIQ, CHOCOLIQ], AGUADOS.filter(m => ![LEITE, LEITEDOCE, ACHOCO, CAFE, CORANTE].includes(m)), .04, (i, j) => { esquenta(j, Math.max(0, tem[i] - tem[j]) * .3); });
MUDOU[ACUCAR] = () => { descobre('caramelo'); }; ESFRIA[CARALIQ] = 'bala'; ESFRIA[LEITEDOCE] = ESFRIA[LEITEMOR] = 'sorvete'; MUDOU[LEITECON] = () => { descobre('doceleite'); }; MUDOU[MASSABRI] = () => { descobre('brigadeiro'); };
for (const m of [SUCO, LIMONADA, LIMAGUA, LIMAO, AGUADOCE, ACHOCO]) ESFRIA[m] = 'picole';
reacao(NITROG, [CREME, LEITEDOCE, LEITEMOR, LEITECON], .3, (i, j) => { esquenta(j, -30); if (tem[j] < 2) { vira1(j, SORVETE); descobre('sorvetenitro'); } });
junta(AGUADOCE, SAL, .1, (i, j) => { if (rnd() < .6) tira(j); descobre('soro'); });

/* ---------- forno e fogao ---------- */
some(AGUA, FARINHA, MASSA, .14, 'massa', .45); some(MASSA, FARINHA, MASSA, .05, '', .4); some([LEITE, OVO, LEITEDOCE], FARINHA, MASSABOLO, .14, 'massabolo', .4); some(MASSABOLO, [FARINHA, ACUCAR], MASSABOLO, .05, '', .4); puxa(MASSABOLO, [OVO, LEITE], .06, 4);
junta([MASSA, MASSABOLO], FERMENTO, .05, (i, j) => { const q = topoDe(i), m = mat[i], c = pig[i]; if (q > 0) { poe(q, m, tem[i]); pig[q] = c; } if (rnd() < .07) tira(j); descobre('cresce'); });
junta(MASSABOLO, CACAU, .12, (i, j) => { pig[i] = pigDe('marrom'); if (rnd() < .25) tira(j); descobre('bolochoco'); });
MUDOU[MASSA] = () => { descobre('pao'); }; MUDOU[MASSABOLO] = () => { descobre('bolo'); }; MUDOU[OVO] = () => { descobre('ovofrito'); }; MUDOU[MANTEIGA] = () => { descobre('manteigaderrete'); }; MUDOU[OOBLECK] = () => { descobre('mingau'); };
MUDOU[MILHO] = i => { const x = lugarX(i), y = lugarY(i), j = topoDe(i); tira(i); goteja(x, j > 0 ? lugarY(j) : y - 1, rs(70), -110 - rnd() * 170, PIPOCA, 90); if (rnd() < .5) som('pop', x, .35); descobre('pipoca'); return true; };
some(AGUA, AMIDO, OOBLECK, .14, 'oobleck', .5); some(OOBLECK, AMIDO, OOBLECK, .04, '', .4); some([LEITE, LEITEDOCE], AMIDO, MINGAU, .12, 'mingau', .2, 0, quente(60)); puxa(OOBLECK, AGUA, .06, 5);
some(AGUA, GELPO, GELALIQ, .14, 'gelatinamole', .1, 0, quente(40)); puxa(GELALIQ, AGUA, .08); ESFRIA[GELALIQ] = 'gelatina';
junta(OVO, [OLEO, MANTLIQ], .03, (i, j) => { if (tem[i] > 45) return; vira1(j, MAIONESE); if (rnd() < .12) vira1(i, MAIONESE); descobre('maionese'); }); puxa(MAIONESE, OVO, .05);
vira2(KETCHUP, MAIONESE, ROSE, .08, 'rose', 1); puxa(ROSE, [KETCHUP, MAIONESE], .05);
junta(IOGURTE, LEITE, .03, (i, j) => { if (tem[j] > 30 && tem[j] < 55) { vira1(j, IOGURTE); descobre('iogurte'); } });
junta(FERMENTO, [AGUADOCE, LEITEDOCE, XAROPE, SUCO], .05, (i, j) => { const q = topoDe(i); if (rnd() < .06) vira1(j, CO2); else if (q > 0 && rnd() < .5) poe(q, ESPUMA); if (rnd() < .05) tira(i); descobre('fermenta'); });
reacao([VINAGRE, ACIDO, LIMAO], [LEITE, LEITEDOCE], .06, (i, j) => { vira1(j, COALHO); if (rnd() < .4) vira1(i, AGUA); descobre('coalhada'); });
reacao(BICARB, COALHO, .08, (i, j) => { vira1(j, COLA); if (rnd() < .2) tira(i); descobre('colacaseira'); });

/* ---------- mexer com a colher (ou com o que passar depressa) ---------- */
AGITA[CREME] = i => { if (rnd() < .012) { vira1(i, MANTEIGA); descobre('manteiga'); } };
AGITA[OLEO] = i => { const j = i + D8[ri(8)]; if (AZEDOS.includes(mat[j]) && mat[j] !== ACIDO) { vira1(i, MOLHOSAL); vira1(j, MOLHOSAL); descobre('molho'); } };
AGITA[SABAO] = AGITA[SABAOFORTE] = AGITA[PEROXSAB] = i => { if (rnd() < .05) { const q = topoDe(i); if (q > 0) { poe(q, rnd() < .4 ? BOLHA : ESPUMA); if (rnd() < .05) tira(i); descobre('espumar'); } } };
AGITA[REFRI] = AGITA[AGUAGAS] = i => { if (rnd() < .05) { jorra(i, rnd() < .6 ? ESPUMA : mat[i], 2, 190); if (mat[i] === AGUAGAS) vira1(i, AGUA); else if (rnd() < .3) tira(i); descobre('sacudir'); } };
AGITA[GELOQUENTE] = i => { if (rnd() < .03) cristaliza(i); };
IDADE[MOLHOSAL] = i => { acorda(i); if (rnd() < .0016) { vira1(i, rnd() < .6 ? OLEO : VINAGRE); return true; } return false; };
function agita(i, longe = 3) {
  const m = mat[i], t = TIPO[m]; if ((t !== T_LIQ && t !== T_PO) || corpoEm[i]) return; if (AGITA[m]) AGITA[m](i); const j = i + ri(longe * 2 + 1) - longe + (ri(longe * 2 + 1) - longe) * W; if (j < W || j >= N - W) return;
  const n = TIPO[mat[j]]; if ((n === T_LIQ || n === T_PO) && !corpoEm[j] && m !== LAVA && mat[j] !== LAVA) { troca(i, j); acorda(i); acorda(j); }
}

/* ---------- slime ---------- */
some(AGUA, BORICO, BORICADA, .14, 'boricada', .2); puxa(BORICADA, AGUA, .05);
junta(COLA, BORICADA, .16, (i, j) => { const c = maisPig(pig[i], pig[j]), cheio = c !== 0; vira1(i, SLIME); pig[i] = c; if (rnd() < .2) tira(j); else vira1(j, SLIME); descobre('slime'); if (cheio) descobre('slimecor'); });
junta(COLA, BORICO, .05, (i, j) => { vira1(i, SLIME); if (rnd() < .15) tira(j); descobre('slime'); });
reacao(SLIMES, COLA, .2, (i, j) => { for (let k = 0; k < 8; k++) if (mat[i + D8[k]] === BORICADA || mat[j + D8[k]] === BORICADA) { vira1(j, mat[i]); return; } }); reacao(SLIMES, BORICADA, .3, (i, j) => { pig[i] = maisPig(pig[i], pig[j], .25); if (rnd() < .06) tira(j); else troca(i, j); });
const noSlime = (b, novo, id, gasta = .5) => junta(SLIME, b, .1, (i, j) => { const c = pig[i]; vira1(i, novo); pig[i] = c; if (rnd() < gasta) tira(j); descobre(id); });
noSlime(ESPBARB, SLIMEFOFO, 'slimefofo', .4); noSlime(GLITTER, SLIMEGL, 'slimeglitter', .25); noSlime(FERRO, SLIMEMAG, 'slimemag', .4); noSlime(ISOBOL, SLIMECROC, 'slimecroc', .3); noSlime(NEON, SLIMENEON, 'slimeneon', .3);
for (const [a, b] of [[SLIMEFOFO, ESPBARB], [SLIMEGL, GLITTER], [SLIMEMAG, FERRO], [SLIMECROC, ISOBOL], [SLIMENEON, NEON]]) puxa(a, SLIME, .03, 5);
junta(SLIMES, [VINAGRE, LIMAO], .04, (i, j) => { const c = pig[i]; vira1(i, COLA); pig[i] = c; if (rnd() < .25) tira(j); descobre('slimederrete'); });
reacao(GLICERINA, AREIA, .1, (i, j) => { vira1(j, AREIACIN); if (rnd() < .25) tira(i); descobre('areiamodelar'); });

/* ---------- espumas e gases ---------- */
vira2(PEROX, SABAO, PEROXSAB, .16, 'oxisabao', 1); puxa(PEROXSAB, [PEROX, SABAO], .12, 4);
junta(PEROXSAB, [FERMENTO, IODETO], .4, (i, j) => { const c = pig[i], forte = mat[j] === IODETO; jorra(i, ESPEL, forte ? 9 : 6, forte ? 250 : 120, c, 70, 20); tira(i); if (rnd() < (forte ? .05 : .08)) tira(j); arP[(lugarY(i) >> 2) * AW + (lugarX(i) >> 2)] += .12; descobre('elefante'); if (c) descobre('elefantecor'); });
junta(PEROX, [FERMENTO, IODETO], .16, (i, j) => { const c = pig[i]; if (rnd() < .5) vira1(i, OXIG); else { vira1(i, AGUA); pig[i] = c; } esquenta(i, 34); if (rnd() < .05) tira(j); descobre('oxigenada'); });
IDADE[ESPEL] = i => { acorda(i); if (rnd() < .0006) { if (rnd() < .05) vira1(i, AGUA); else tira(i); return true; } return false; };
IDADE[ESPBARB] = i => { acorda(i); if (rnd() < .0005) { tira(i); return true; } return false; };
junta([VINAGRE, LIMAO, LIMAGUA], BICARB, .24, (i, j) => { const c = pig[i], az = mat[i]; jorra(i, ESPUMA, 2, 170, c); vira1(i, rnd() < .5 ? CO2 : AGUA); if (rnd() < .5) tira(j); arP[(lugarY(i) >> 2) * AW + (lugarX(i) >> 2)] += .2; descobre(az === VINAGRE ? 'vulcao' : 'limaobicarb'); if (az === VINAGRE && c) descobre('vulcaocor'); });
junta([VINAGRE, LIMAO, ACIDO], [GIZ, CALTURVA], .14, (i, j) => { vira1(j, CO2); if (rnd() < .5) vira1(i, AGUA); descobre('giz'); });
junta([AGUA, AGUASAL, AGUADOCE, SUCO], EFERV, .14, (i, j) => { const c = pig[i]; if (rnd() < .5) { if (rnd() < .1) vira1(i, CO2); const o = topoDe(j); if (o > 0) poe(o, rnd() < .3 ? ESPUMA : CO2); } else pig[i] = maisPig(c, pigDe('laranjada'), .2); if (rnd() < .05) tira(j); descobre('efervescente'); let q = j; for (let k = 0; k < 70 && q > W; k++) { q -= W; if (mat[q] === OLEO) { descobre('lampada'); break; } } });
reacao(CO2, AGUA, .02, (i, j) => { vira1(j, AGUAGAS); tira(i); descobre('aguagas'); });
IDADE[AGUAGAS] = i => { if (rnd() < .0016) { const u = i - W; if (mat[u] === VAZIO) { poe(u, CO2); vira1(i, AGUA); return true; } } return false; };
junta(AGUAGAS, MENTA, .3, (i, j) => { jorra(i, ESPUMA, 2, 260); tira(i); if (rnd() < .05) tira(j); descobre('menta'); });
reacao(CO2, AGUACAL, .3, (i, j) => { vira1(j, CALTURVA); tira(i); descobre('calturva'); }); puxa(CALTURVA, AGUACAL, .04, 4);
vira2(SABAO, GLICERINA, SABAOFORTE, .12, 'bolhona', 1); puxa(SABAOFORTE, [SABAO, GLICERINA]);
reacao(SABAOFORTE, AGUAS, .06, i => { const q = topoDe(i); if (q > 0) { poe(q, BOLHA); descobre('bolha'); } });
junta(SANITARIA, AZEDOS, .12, (i, j) => { vira1(i, CLORO); if (rnd() < .5) vira1(j, AGUASAL); descobre('toxico'); });

/* ---------- experiencias ---------- */
junta(IODO, [AMIDO, FARINHA, OOBLECK, MINGAU, MASSA], .2, (i, j) => { vira1(i, AZULIODO); if (MIS[mat[j]] && rnd() < .5) vira1(j, AZULIODO); descobre('iodoamido'); });
reacao([IODO, AZULIODO], [PAO, BOLO, PIPOCA], .2, (i, j) => { pig[j] = pigDe([255, 200, 255, 0]); descobre('iodoamido'); }); ACEITA[PIPOCA] = 1;
junta([IODO, AZULIODO], [EFERV, LIMAO], .2, (i, j) => { vira1(i, AGUA); if (mat[j] === EFERV && rnd() < .1) tira(j); descobre('iodovitamina'); }); puxa(AZULIODO, IODO, .1, 3);
some(AGUA, SULFATO, SOLCOBRE, .1, 'aguaazul', .16); puxa(SOLCOBRE, AGUA, .06);
junta(SOLCOBRE, FERRO, .12, (i, j) => { vira1(j, COBREPO); vira1(i, SOLFERRO); descobre('cobre'); });
reacao(SOLCOBRE, METAL, .02, (i, j) => { vira1(j, COBRE); vira1(i, SOLFERRO); descobre('cobre'); });
junta(FERRO, ENXOFRE, .4, (i, j) => { if (tem[i] < 140 && tem[j] < 140) return; vira1(i, SULFETO); vira1(j, SULFETO); esquenta(i, 260); esquenta(j, 260); vid[i] = vid[j] = 0; descobre('sulfeto'); });
junta([VINAGRE, ACIDO, LIMAO], [MAGNESIO, FERRO], .05, (i, j) => { const mg = mat[j] === MAGNESIO; if (!mg && rnd() < .8) return; vira1(i, HIDROG); esquenta(i, 20); if (rnd() < .4) tira(j); descobre('magacido'); });
junta([AGUASAL, AGUA], FERRO, .0008, (i, j) => { vira1(j, FERRUGEM); descobre('ferrugem'); });
reacao([VINAGRE, LIMAO], FERRUGEM, .05, (i, j) => { vira1(j, FERRO); if (rnd() < .5) vira1(i, SOLFERRO); descobre('limpaferrugem'); });
some(ALCOOL, [BORICO, SULFATO], ALCVERDE, .14, 'alcoolverde', .12); puxa(ALCVERDE, ALCOOL, .08);
some(AGUA, CALVIVA, AGUACAL, .14, 'cal', .2, 0, i => { esquenta(i, 74); return true; }); puxa(AGUACAL, AGUA, .06);
some(AGUA, GESSOPO, GESSOMOLE, .16, '', .5); some(GESSOMOLE, GESSOPO, GESSOMOLE, .05, '', .4); IDADE[GESSOMOLE] = i => { acorda(i); if (rnd() < .0022) { vira1(i, GESSO); tem[i] += 12; descobre('gesso'); return true; } return false; };
some(AGUA, SODA, AGUASODA, .14, 'soda', .14, 0, i => { esquenta(i, 46); return true; }); puxa(AGUASODA, AGUA, .06);
junta(AGUASODA, [OLEO, MANTLIQ], .03, (i, j) => { vira1(j, SABAODURO); if (rnd() < .5) vira1(i, GLICERINA); descobre('sabao'); });
junta(ACIDO, [AGUASODA, SODA, AGUACAL, CALVIVA], .2, (i, j) => { vira1(i, AGUASAL); if (TIPO[mat[j]] === T_LIQ) vira1(j, AGUASAL); else if (rnd() < .5) tira(j); esquenta(i, 40); descobre('neutro'); });
junta(ACIDO, ACUCAR, .2, (i, j) => { vira1(j, CARVAO); if (rnd() < .4) vira1(i, VAPOR); tem[i] = 130; const q = topoDe(j); if (q > 0 && rnd() < .5) poe(q, CARVAO, 120); descobre('cobracarvao'); });
some(AGUA, CLORETO, AGUACLO, .14, 'calorquimico', .14, 0, i => { esquenta(i, 42); return true; }); puxa(AGUACLO, AGUA, .06);
junta(AGUAS, UREIA, .12, (i, j) => { esquenta(i, -26); if (rnd() < .16) tira(j); descobre('frioquimico'); });
junta(ALGINATO, AGUACLO, .3, (i, j) => { const c = maisPig(pig[i], pig[j]); vira1(i, BOLINHA); pig[i] = c; if (rnd() < .1) vira1(j, AGUA); descobre('esferas'); });
junta(LATEX, [VINAGRE, LIMAO, ACIDO], .1, (i, j) => { const c = pig[i]; vira1(i, BORRACHA); pig[i] = c; if (rnd() < .4) vira1(j, AGUA); descobre('borracha'); });
junta(LAMA, ALUMEN, .1, (i, j) => { vira1(i, rnd() < .25 ? TERRA : AGUA); if (rnd() < .05) tira(j); descobre('limpaagua'); });
junta(AGUADOS, POLIMERO, .2, (i, j) => { const c = pig[i]; vira1(i, NEVEFALSA); pig[i] = c; for (let k = 0; k < 2; k++) { const q = topoDe(j); if (q > 0) { poe(q, NEVEFALSA); pig[q] = c; } } if (rnd() < .3) vira1(j, NEVEFALSA); descobre('nevefalsa'); });
reacao(SAL, NEVEFALSA, .1, (i, j) => { vira1(j, AGUASAL); if (rnd() < .2) tira(i); descobre('nevesal'); });
reacao([ACETONA, GASOLINA], [ISOPOR, ISOBOL], .35, (i, j) => { if (mat[i] === ACETONA || rnd() < .3) { if (rnd() < .06) vira1(j, COLA); else tira(j); if (rnd() < .02) tira(i); descobre('isopor'); } });
IDADE[ACETONA] = i => { if (rnd() < .0008 && livre(i - W)) { tira(i); return true; } return false; };
function cristaliza(i) { vira1(i, CRISSAL); tem[i] = Math.max(tem[i], 50); chQuente[CHI[i]] = 3; descobre('geloquente'); }
reacao(GELOQUENTE, CRISSAL, .4, i => cristaliza(i)); reacao(GELOQUENTE, [SAL, ACUCAR, BICARB, AREIA, GELO, CRISAZUL], .03, i => cristaliza(i));
vira2(LUMIA, PEROX, NEON, .14, 'pulseira', 1); puxa(NEON, [LUMIA, PEROX], .08, 4); IDADE[NEON] = i => { if (rnd() < .00012) { vira1(i, AGUA); return true; } return false; };
junta(OLEO, FERRO, .08, (i, j) => { vira1(i, FERROFLU); if (rnd() < .25) tira(j); descobre('ferrofluido'); });
reacao(AGUAS, AREIA, .03, (i, j) => { let p = 0; for (let k = 0; k < 8; k++) if (mat[j + D8[k]] === AREIA) p++; if (p < 3) return; vira1(j, AREIAMOL); if (rnd() < .5) tira(i); descobre('castelo'); });
reacao(AGUAS, AREIAMAG, .1, () => { descobre('areiamagica'); });

/* peneira: o liquido passa, o po fica */
function coa(i) { const u = i - W; if (TIPO[mat[u]] !== T_LIQ || corpoEm[u]) return; acorda(i); let j = i + W, k = 0; while (mat[j] === PENEIRA && k++ < 9 && j < N - W) j += W; if (!livre(j)) return; for (const d of [-1, 1, -W, -W - 1, -W + 1]) if (TIPO[mat[u + d]] === T_PO) descobre('filtro'); troca(u, j); vis[j] = tique; }

/* ---------- pegar fogo ---------- */
ACENDEU[MAGNESIO] = 'magnesio'; ACENDEU[ENXOFRE] = 'enxofre'; ACENDEU[FERRO] = 'fagulha'; ACENDEU[ALCVERDE] = 'fogoverde'; RESTO[ENXOFRE] = ENXOGAS; RESTOP[ENXOFRE] = .9;
const VERDEIA = new Uint8Array(256); VERDEIA[BORICO] = VERDEIA[SULFATO] = VERDEIA[COBREPO] = 1;
reacao(NITROG, AGUADOS, .12, (i, j) => { esquenta(j, -40); descobre('nitrogenio'); if (mat[j] === LEITEDOCE && tem[j] < 0) descobre('sorvetenitro'); });
