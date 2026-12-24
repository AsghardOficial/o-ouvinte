// desempenho.js — Modo desempenho: o cartao em Configuracoes > Graficos e o aviso que aparece quando o aparelho esta sofrendo
window.J = window.J || {};
J.telaDesempenho = (() => {
  const C = () => J.cfg.d; let css = false, ruim = 0, aviso = null, certeza = 0;
  function estilo() {
    if (css) return; css = true; const st = document.createElement('style'); st.textContent = `
    .dzCartao{display:flex;align-items:center;gap:clamp(14px,2vw,26px);width:100%;margin:0 0 14px;padding:clamp(10px,2.2vh,16px) clamp(14px,1.7vw,20px);border:1px solid rgba(255,255,255,.26);border-radius:4px;text-align:left;text-transform:none;letter-spacing:0;color:#f2f0ed;cursor:pointer;-webkit-column-span:all;column-span:all;break-inside:avoid;background:none;box-shadow:none}
    .dzCartao:hover:not(:disabled){background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.48);box-shadow:none;transform:none}.dzCartao:focus-visible{outline:2px solid #fff;outline-offset:3px}
    .dzCartao b{display:block;font:600 21px/1.1 'Barlow Condensed',Arial,sans-serif;color:#f2f0ed}
    .dzCartao small{display:block;margin-top:4px;max-width:64ch;font:400 clamp(16px,1.6vw,17.5px)/1.28 'Barlow Condensed',Arial,sans-serif;color:#b0ada9}.dzCartao span{flex:1;min-width:0}
    .dzChave{position:relative;flex:none;width:52px;height:30px;border:1px solid rgba(255,255,255,.36);border-radius:15px;box-sizing:border-box}
    .dzChave::before{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#b0ada9;transition:transform .22s cubic-bezier(.3,.8,.3,1)}
    .ligado .dzChave{border-color:#f2f0ed;background:#f2f0ed}.ligado .dzChave::before{transform:translateX(22px);background:#101011}
    #dzAviso{position:fixed;z-index:40;right:calc(20px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));width:min(400px,calc(100vw - 40px));padding:18px 20px 16px;border:1px solid rgba(255,255,255,.26);border-radius:6px;color:#f2f0ed;background:#0d0d0f;animation:dzSobe .4s cubic-bezier(.2,.8,.25,1) both}
    @keyframes dzSobe{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
    #dzAviso h3{margin:0 0 6px;font:600 21px/1.1 'Barlow Condensed',Arial,sans-serif;letter-spacing:0;text-transform:none;color:#f2f0ed}#dzAviso p{margin:0 0 14px;font:400 17px/1.32 'Barlow Condensed',Arial,sans-serif;color:#b0ada9}
    #dzAviso div{display:flex;gap:10px}#dzAviso button{flex:1;min-height:46px;margin:0;border:1px solid rgba(255,255,255,.26);border-radius:4px;font:500 18px/1 'Barlow Condensed',Arial,sans-serif;letter-spacing:.01em;text-transform:none;cursor:pointer;color:#f2f0ed;background:rgba(255,255,255,.04)}
    #dzAviso .sim{border-color:#f2f0ed;background:#f2f0ed;color:#101011;font-weight:600}`;
    document.head.appendChild(st);
  }
  const TXT = { ligar: 'Para celular fraco ou jogo travando: imagem mais simples, menos efeitos, mesmos sustos. O jogo abre de novo ao mudar.', desligar: 'Ligado: imagem leve, menos efeitos, mesmos sustos. Desligue para voltar aos gráficos completos.' };
  function cartao() {
    estilo(); const b = document.createElement('button'), t = document.createElement('small'); b.type = 'button'; b.className = 'dzCartao' + (J.desemp ? ' ligado' : ''); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', J.desemp ? 'true' : 'false');
    const s = document.createElement('span'), n = document.createElement('b'), i = document.createElement('i'); n.textContent = 'Modo desempenho'; t.textContent = J.desemp ? TXT.desligar : TXT.ligar; s.append(n, t); i.className = 'dzChave'; b.append(s, i);
    b.onclick = () => {
      if (J.partida && J.partida.ativo && Date.now() - certeza > 6000) { certeza = Date.now(); t.textContent = 'A partida atual vai fechar. Toque de novo para confirmar.'; return; }
      b.classList.toggle('ligado'); t.textContent = 'Abrindo o jogo de novo…'; setTimeout(() => J.mudarDesempenho(!J.desemp), 260);
    };
    return b;
  }
  // chamado uma vez por segundo no meio da partida (so fora do Modo desempenho)
  function mede(fps) { if (J.desemp || C().sugereLeve) return; ruim = fps < 23 ? ruim + 1 : Math.max(0, ruim - 1); if (ruim >= 14) { C().sugereLeve = 1; J.cfg.salvar(); } }
  // nas telas paradas (pausa, menu, fim): se o jogo sofreu, oferece o modo leve uma vez
  function talvez(id) {
    if (aviso && !['menu', 'clique', 'fim'].includes(id)) { aviso.remove(); aviso = null; } if (aviso || J.desemp || C().sugereLeve !== 1 || !['menu', 'clique', 'fim'].includes(id)) return;
    estilo(); aviso = document.createElement('div'); aviso.id = 'dzAviso'; aviso.setAttribute('role', 'dialog'); aviso.innerHTML = '<h3>O jogo está pesado aqui</h3><p>O Modo desempenho deixa tudo mais leve neste aparelho. Dá para desligar depois em Configurações, aba Gráficos.</p><div><button type="button" class="sim">Ligar agora</button><button type="button" class="nao">Agora não</button></div>';
    const some = () => { C().sugereLeve = 2; J.cfg.salvar(); if (aviso) aviso.remove(); aviso = null; }; aviso.querySelector('.nao').onclick = some; aviso.querySelector('.sim').onclick = () => { some(); J.mudarDesempenho(true); }; document.body.appendChild(aviso);
  }
  return { cartao, mede, talvez };
})();
