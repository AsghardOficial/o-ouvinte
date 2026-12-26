// motor/59_guardar.js — baixa o jogo na primeira vez e guarda no aparelho (junto com o sw.js): da segunda vez em diante abre sem baixar de novo.
// A lista do que cada tipo de aparelho precisa vem de assets/baixar.json (gerada por tools/lista_arquivos.py).
(function () {
  'use strict';
  const J = window.J;
  if (!J || !('serviceWorker' in navigator) || !window.caches || (location.protocol !== 'https:' && location.hostname !== 'localhost')) return;
  navigator.serviceWorker.register('sw.js').catch(() => {});

  const CAIXA = 'ouvinte-arquivos-v1', MARCA = 'o-ouvinte-guardado'; // (o mesmo nome de caixa do sw.js)
  const st = J.guardado = { total: 0, feito: 0, falhas: 0, pronto: false, baixando: false };
  let feitos = {}, seguidas = 0, caixa = null, el = null, minimizado = false, ultimaGravacao = 0;
  try { feitos = JSON.parse(localStorage.getItem(MARCA)) || {}; } catch (e) {}
  const gravar = agora => { if (!agora && Date.now() - ultimaGravacao < 1500) return; ultimaGravacao = Date.now(); try { localStorage.setItem(MARCA, JSON.stringify(feitos)); } catch (e) {} };
  const perfil = () => J.desemp ? 'fraco' : J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte) ? 'simples' : J.mobile ? 'bom' : 'pc';
  const MB = b => Math.max(1, Math.round(b / 1e6));
  const jogando = () => !!(J.partida && J.partida.ativo);
  const espera = ms => new Promise(r => setTimeout(r, ms));

  function painel() {
    if (el) return el;
    const s = document.createElement('style');
    s.textContent = `#guarda{position:fixed;z-index:70;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(440px,calc(100vw - 24px));box-sizing:border-box;padding:12px 14px;background:rgba(10,8,8,.96);border:1px solid rgba(233,226,208,.22);border-left:3px solid #a3201d;color:#e9e2d0;font:14px/1.35 "Special Elite",monospace;box-shadow:0 8px 30px rgba(0,0,0,.6)}
#guarda .t{font-size:15px;margin-bottom:2px}#guarda .s{opacity:.7;font-size:12px}#guarda .b{height:5px;background:rgba(233,226,208,.14);margin:8px 0}#guarda .b i{display:block;height:100%;width:0;background:#b3261f}
#guarda button{font:13px "Special Elite",monospace;color:#e9e2d0;background:transparent;border:1px solid rgba(233,226,208,.35);padding:6px 12px;cursor:pointer}
#guarda.min{left:auto;right:8px;transform:none;width:auto;padding:5px 9px;font-size:12px;cursor:pointer}#guarda.min>*:not(.m){display:none}#guarda:not(.min) .m{display:none}#guarda.some{display:none}`;
    document.head.appendChild(s);
    el = document.createElement('div'); el.id = 'guarda'; el.setAttribute('role', 'status');
    el.innerHTML = '<div class="t"></div><div class="b"><i></i></div><div class="s"></div><div style="margin-top:8px;text-align:right"><button type="button" class="d">Depois</button> <button type="button" class="p"></button></div><div class="m"></div>';
    el.addEventListener('click', ev => {
      if (ev.target.classList.contains('d')) { el.classList.add('some'); el.dataset.fechado = '1'; }
      else if (ev.target.tagName === 'BUTTON') { if (st.falhas && !st.baixando) { comecar(); return; } minimizado = true; desenhar(); ev.stopPropagation(); }
      else if (minimizado && el.classList.contains('min')) { minimizado = false; desenhar(); }
    });
    document.body.appendChild(el); return el;
  }
  function desenhar() {
    const e = painel(), pct = st.total ? Math.min(100, Math.floor(st.feito * 100 / st.total)) : 0, falhou = st.falhas > 0 && !st.baixando;
    e.classList.toggle('some', jogando() || e.dataset.fechado === '1');
    e.querySelector('.d').style.display = falhou ? '' : 'none';
    e.classList.toggle('min', minimizado && !falhou && !st.pronto);
    e.querySelector('.t').textContent = st.pronto ? 'Jogo guardado no aparelho' : falhou ? 'Não deu para baixar tudo' : 'Baixando o jogo… ' + pct + '%';
    e.querySelector('.b i').style.width = (st.pronto ? 100 : pct) + '%';
    e.querySelector('.s').textContent = st.pronto ? 'Da próxima vez ele abre sem baixar de novo.' : falhou ? 'Confira a internet. O que já veio ficou guardado.' : MB(st.feito) + ' de ' + MB(st.total) + ' MB. Só acontece na primeira vez.';
    e.querySelector('.p').textContent = falhou ? 'Tentar de novo' : st.pronto ? 'Fechar' : 'Jogar enquanto baixa';
    e.querySelector('.m').textContent = 'Baixando ' + pct + '%';
  }

  // sem internet (ou varios arquivos falhando em seguida): para tudo e avisa, em vez de insistir um por um
  const caiu = () => navigator.onLine === false || seguidas >= 4;

  async function um(item) {
    const [arq, tam, resumo] = item, url = new URL(arq, location.href).href;
    if (feitos[arq] === resumo && await caixa.match(url)) return tam;
    await caixa.delete(url); // (se o arquivo mudou, o sw.js nao pode devolver o antigo)
    for (let n = 0; n < 3 && !caiu(); n++) {
      try {
        const r = await fetch(url, { cache: 'no-cache' });
        if (r.status !== 200) throw new Error('http ' + r.status);
        await caixa.put(url, r); feitos[arq] = resumo; seguidas = 0; gravar(); return tam;
      } catch (e) { if (e && e.name === 'QuotaExceededError') throw e; await espera(1200 * (n + 1)); }
    }
    seguidas++; return -1;
  }

  async function comecar() {
    if (st.baixando) return;
    if (el) delete el.dataset.fechado;
    st.baixando = true; st.falhas = 0; st.pronto = false; seguidas = 0;
    let relogio = 0;
    try {
      const r = await fetch('assets/baixar.json', { cache: 'no-cache' }); if (!r.ok) return;
      const lista = (await r.json())[perfil()]; if (!lista) return;
      caixa = await caches.open(CAIXA);
      const tem = new Set((await caixa.keys()).map(k => k.url));
      const falta = lista.filter(([a, , h]) => feitos[a] !== h || !tem.has(new URL(a, location.href).href));
      st.total = lista.reduce((s, x) => s + x[1], 0); st.feito = st.total - falta.reduce((s, x) => s + x[1], 0);
      if (!falta.length) { st.pronto = true; return; } // ja esta tudo guardado: nao mostra nada
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      desenhar(); relogio = setInterval(desenhar, 400);
      let prox = 0;
      const fila = async () => {
        while (prox < falta.length && !caiu()) {
          while (jogando()) await espera(1000); // durante a partida nao baixa, para nao engasgar
          const x = falta[prox++], t = await um(x);
          if (t < 0) st.falhas++; else st.feito += t;
        }
      };
      await Promise.all([fila(), fila(), fila(), fila()]);
      if (prox < falta.length) st.falhas++;
      st.pronto = !st.falhas;
    } catch (e) { st.falhas++; // (sem espaco no aparelho ou sem internet)
    } finally {
      st.baixando = false; gravar(true); if (relogio) clearInterval(relogio);
      if (el) { minimizado = false; desenhar(); if (st.pronto) setTimeout(() => el.classList.add('some'), 6000); }
    }
  }
  J.guardarJogo = comecar;
  setTimeout(comecar, 1500);
  window.addEventListener('online', () => { if (st.falhas) comecar(); });
})();
