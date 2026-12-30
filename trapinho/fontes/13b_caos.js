/* ============================================================================
   13b_caos: os acontecimentos da faixa CAOS. Cada um dura poucos segundos e
   usa a mesma fisica do resto do jogo, entao tudo se mistura com o que ja
   estiver na cena. O sorteio nunca repete o ultimo.
   ========================================================================== */
const CAOS = []; let _ultCaos = null;
function acordaTudo() { acordaArea(0, 0, W - 1, H - 1); }
const acontece = (nome, cor, faz, pode) => CAOS.push({ nome, cor, faz, pode });
function sorteiaCaos() { const L = CAOS.filter(e => e !== _ultCaos && (!e.pode || e.pode())); _ultCaos = um(L); return _ultCaos; }
/* repete f(k) a cada 'cada' segundos durante 'dur' */
function chuvaDe(dur, cada, f, fim) { let p = 0, k = 0; f(k++); efeito(dur, { passo(dt) { p += dt; while (p >= cada) { p -= cada; f(k++); } }, fim }); }
const cabeMais = (n = 150) => corpos.length < n, xis = () => rr(16, W - 16), pertoDele = () => { const b = um(bonecos), C = b && b.corpo(); return C ? lim(C.x + rs(26), 12, W - 12) : xis(); };
/* usa um poder como se fosse um dedo invisivel */
function dedoFantasma(id, dur, x, y, move) { const f = ITEM[id], t = { id: 'caos', f, x, y, ax: x, ay: y, vx: 0, vy: 0, t: 0, d: {} }; if (f.desce) f.desce(t, t.d); efeito(dur, { passo() { t.t++; if (move) move(t, this.t / dur); if (f.segura) f.segura(t, t.d); t.ax = t.x; t.ay = t.y; }, desenha() { if (f.desenha) f.desenha(t, t.d); }, fim() { if (f.sobe) f.sobe(t, t.d); } }); }
/* muda uma coisa do clima por um tempo e devolve como estava, se ninguem mexeu no meio */
function climaPor(dur, k, v, muda) { const era = clima[k]; muda(v); efeito(dur, { livre: true, passo() { }, fim() { if (clima[k] === v) muda(era); } }); }

acontece('Chuva de meteoros', '#ff8a5a', () => chuvaDe(4.6, .8, k => { if (cabeMais()) ITEM.meteoro.um(k === 1 ? pertoDele() : xis(), H - 30); }));
acontece('Gravidade ao contrário', '#c9a0ff', () => { som('lua', undefined, .8); for (const b of corpos) if (soltos(b)) b.vy -= 60; acordaTudo(); climaPor(5, 'g', -.55, v => { clima.g = v; acordaTudo(); }); });
acontece('Tempestade de raios', '#fff48a', () => chuvaDe(4.4, .5, k => caiRaio(k % 3 === 1 ? pertoDele() : xis())));
acontece('Chuva de bigornas', '#c9cfe6', () => chuvaDe(3.6, .5, k => { if (!cabeMais()) return; const b = poeItem('bigorna', k % 2 ? pertoDele() : xis(), 16); b.vy = 90; b.a = rs(.5); b.some = 900; }));
acontece('Boliche maluco', '#6fe08a', () => chuvaDe(3.4, .42, k => { if (!cabeMais()) return; const l = k & 1 ? 1 : -1, b = poeItem('boliche', l > 0 ? 14 : W - 14, achaPiso(W / 2, H * .5) - 24 - ri(40)); b.vx = l * rr(330, 460); b.vy = -30; b.w = l * 20; b.some = 700; for (let q = 0; q < 26; q++) goteja(xis(), ceuY(), rs(60), rnd() * 60, CONFETE); }));
acontece('Chuva de gasolina', '#ffb84a', () => chuvaDe(3.4, .05, () => { for (let q = 0; q < 5; q++) goteja(xis(), ceuY(), rs(24), 90 + rnd() * 90, GASOLINA); }, () => { som('fogo', undefined, .8); for (let q = 0; q < 3; q++) goteja(W * (q + 1) / 4, ceuY(), rs(20), 60, BRASA, 900); }));
acontece('Tornado', '#c8f4e4', () => { const l = rnd() < .5 ? 1 : -1; dedoFantasma('redemoinho', 6, l > 0 ? 24 : W - 24, H * .6, (t, k) => { t.x = lim(l > 0 ? 24 + k * (W - 48) : W - 24 - k * (W - 48), 12, W - 12); }); });
acontece('Nevasca', '#a8ecff', () => { climaPor(7, 'temp', -45, mudaTemperatura); climaPor(7, 'vento', um([-1.2, 1.2]), v => { clima.vento = v; }); som('sopro', undefined, 1, .7); chuvaDe(6, .05, () => { for (let q = 0; q < 4; q++) goteja(xis(), ceuY(), clima.vento * 80, 60 + rnd() * 60, NEVE, -30); }); });
acontece('Todo mundo gigante', '#a8f09a', () => { for (const b of bonecos.slice()) trocaBoneco(b, { esc: 1.6, som: .7 }); }, () => bonecos.some(b => b.esc < 1.3));
acontece('Todo mundo miniatura', '#ffb8d8', () => { for (const b of bonecos.slice()) trocaBoneco(b, { esc: .62, som: 1.5 }); }, () => bonecos.some(b => b.esc > .8));
acontece('Enxame de abelhas', '#ffe07a', () => { som('zum', undefined, .8); for (let k = 0; k < 14; k++) if (cabeMais()) poeItem('_abelha', k & 1 ? 12 : W - 12, 24 + rnd() * H * .4); });
acontece('Terremoto', '#e8c08a', () => dedoFantasma('terremoto', 3, W / 2, H - 30));
acontece('Chuva de bombas', '#ff6a5a', () => chuvaDe(3, .5, k => { if (!cabeMais()) return; const b = poeItem(um(['bombinha', 'bomba', 'granada', 'bombinha']), k === 2 ? pertoDele() : xis(), 14); b.w = rs(8); }));
acontece('Festa de rojões', '#ffb0e8', () => chuvaDe(3, .4, () => { if (!cabeMais()) return; const x = xis(), b = poeItem('rojao', x, achaPiso(x, H * .5) - 20); b.d.t = 3; }));
acontece('Chuva ácida', '#a6f04a', () => chuvaDe(4, .06, () => { for (let q = 0; q < 3; q++) goteja(xis(), ceuY(), rs(16), 90 + rnd() * 70, ACIDO); }));
acontece('Enchente', '#7cd4ff', () => { som('mare', undefined, .9); chuvaDe(3.6, .03, () => { for (let q = 0; q < 9; q++) goteja(xis(), ceuY(), rs(30), 120 + rnd() * 90, AGUA); }); });
acontece('Chuva de bolas', '#ffab5c', () => chuvaDe(3, .24, () => { if (!cabeMais()) return; const b = poeItem(um(['basquete', 'praia', 'praia', 'basquete', 'melancia']), xis(), 18); b.vx = rs(260); b.vy = 120; b.some = 800; }));
acontece('Super ímã', '#8ab4ff', () => dedoFantasma('mente', 4.5, W / 2, H * .42, (t, k) => { t.x = W / 2 + Math.sin(k * 9) * W * .26; t.y = H * .42 + Math.cos(k * 7) * 20; }));
