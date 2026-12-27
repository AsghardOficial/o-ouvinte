// Letreiro: tudo que aparece escrito por cima do filme. Cada texto e desenhado em funcao do tempo, entao pausar congela e pular funciona.
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const prende = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// quanto tempo cada tipo leva para entrar e para sair
const RITMO = { fala: [.75, .45], titulo: [1.7, .9], nome: [.55, .4], cap: [.8, .5], golpe: [.42, .4], num: [.10, .22], creditos: [1.2, 1.2] };

const palavras = (pai, txt) => { const p = txt.split(' '); p.forEach((w, i) => { const s = el('span', 'p', w); s.style.setProperty('--i', (i / Math.max(1, p.length)).toFixed(3)); pai.append(s, i < p.length - 1 ? ' ' : ''); }); };
const letras = (pai, txt) => { const p = [...txt]; p.forEach((w, i) => { const s = el('span', 'l', w === ' ' ? '\u00a0' : w); s.style.setProperty('--i', (i / Math.max(1, p.length)).toFixed(3)); pai.append(s); }); pai.setAttribute('aria-label', txt); };

const MONTA = {
  fala(e, o) { palavras(e, o.txt); },
  titulo(e, o) {
    if (o.txt === 'O Silêncio e o Sino') { for (const [c, t] of [['breu', 'O Silêncio'], ['liga', 'e o'], ['bronze', 'Sino']]) { const s = el('span', c); letras(s, t); e.append(s, ' '); } }
    else { const s = el('span', 'bronze'); letras(s, o.txt); e.append(s); e.classList.add('fim'); if (o.sub) e.append(el('small', '', o.sub)); }
  },
  nome(e, o) { const b = el('b', o.txt === 'Breu' ? 'breu' : 'bronze'); letras(b, o.txt); e.append(b, el('small', '', o.sub)); e.classList.add(o.lado === 'd' ? 'direita' : 'esquerda', o.txt.toLowerCase()); },
  cap(e, o) { const s = el('span', 'selo'); s.append(el('i', '', o.n)); const t = el('span', 'tit'); palavras(t, o.txt); e.append(s, t); },
  golpe(e, o) { const b = el('b'); letras(b, o.txt); if (o.q === 'b') e.append(el('i', 'anel'), el('i', 'anel dois')); else e.append(el('i', 'risco')); e.append(b); e.classList.add(o.q === 'b' ? 'bronze' : 'breu'); },
  num(e, o) { e.append(el('b', '', o.txt)); if (o.txt === 'XII') e.classList.add('ultima'); },
  creditos(e) {
    e.innerHTML = `<h3><span class="breu">Breu</span> <i>e</i> <span class="bronze">Bronze</span></h3>
      <dl><dt>Personagens, cenários, golpes e história</dt><dd>originais, feitos em código</dd>
      <dt>Música e efeitos sonoros</dt><dd>compostos e sintetizados para este filme</dd>
      <dt>Voz do narrador</dt><dd>sintética, com Kokoro-82M (Apache 2.0)</dd>
      <dt>Desenho 3D no navegador</dt><dd>three.js (MIT)</dd>
      <dt>Letras</dt><dd>Protest Revolution, Uncial Antiqua e Alegreya (OFL)</dd></dl>`;
  },
};

export class Letreiro {
  constructor(caixa) { this.caixa = caixa; this.vivos = new Map(); this.ligado = true; }
  limpar() { for (const e of this.vivos.values()) e.remove(); this.vivos.clear(); }
  // ato = ato atual, t = segundos dentro do ato, claro = o fundo e papel
  quadro(ato, t, claro) {
    this.caixa.classList.toggle('claro', !!claro); const leg = this.ligado && ato ? ato.leg : [];
    for (const [o, e] of this.vivos) if (!leg.includes(o) || t < o.T0 || t >= o.T1) { e.remove(); this.vivos.delete(o); }
    for (const o of leg) {
      if (t < o.T0 || t >= o.T1) continue; let e = this.vivos.get(o); const tipo = MONTA[o.tipo] ? o.tipo : 'fala';
      if (!e) { e = el('div', 'txt ' + tipo); MONTA[tipo](e, o); this.caixa.append(e); this.vivos.set(o, e); }
      const [a, z] = RITMO[tipo], d = t - o.T0, s = e.style; s.setProperty('--a', prende(d / a).toFixed(3)); s.setProperty('--z', prende((o.T1 - t) / z).toFixed(3)); s.setProperty('--d', d.toFixed(3)); s.setProperty('--u', prende(d / (o.T1 - o.T0)).toFixed(4));
    }
  }
}
