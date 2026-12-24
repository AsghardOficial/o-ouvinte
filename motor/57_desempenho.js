// desempenho.js — Modo desempenho: o cartao em Configuracoes > Graficos e o aviso que aparece quando o aparelho esta sofrendo
window.J = window.J || {};
J.telaDesempenho = (() => {
  const C = () => J.cfg.d; let css = false, ruim = 0, aviso = null, certeza = 0;
  function estilo() {
    if (css) return; css = true; const st = document.createElement('style'); st.textContent = `
    .dzCartao{position:relative;overflow:hidden;display:flex;align-items:center;gap:clamp(14px,2vw,26px);width:100%;margin:0 0 14px;padding:clamp(10px,2.2vh,16px) clamp(14px,1.7vw,20px);border:1px solid rgba(238,224,210,.16);border-radius:12px;text-align:left;text-transform:none;letter-spacing:0;color:#f2ece4;cursor:pointer;-webkit-column-span:all;column-span:all;break-inside:avoid;background:linear-gradient(90deg,transparent 4%,rgba(240,32,58,.8) 26%,transparent 62%) 0 0/100% 1px no-repeat,linear-gradient(90deg,rgba(150,18,38,.34),rgba(48,38,36,.62) 46%,rgba(26,20,19,.72));box-shadow:inset 0 1px 0 rgba(255,244,232,.07)}
    .dzCartao:hover:not(:disabled){border-color:rgba(240,32,58,.6);box-shadow:none;transform:none;color:#fff}.dzCartao:focus-visible{outline:2px solid #fff;outline-offset:3px}
    .dzCartao b{display:block;font:400 21px/1.1 'Special Elite','Courier New',monospace;color:#f2ece4}
    .dzCartao small{display:block;margin-top:4px;max-width:64ch;font:400 clamp(16px,1.6vw,17.5px)/1.28 'Barlow Condensed',Arial,sans-serif;color:#b5aea7}.dzCartao span{flex:1;min-width:0}
    .dzChave{position:relative;flex:none;width:52px;height:30px;border:1px solid rgba(238,224,210,.25);border-radius:15px;box-sizing:border-box;background:rgba(9,7,7,.85);box-shadow:inset 0 1px 4px rgba(0,0,0,.6)}
    .dzChave::before{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:linear-gradient(180deg,#a59c91,#7d756c);box-shadow:0 1px 3px rgba(0,0,0,.6);transition:transform .22s cubic-bezier(.3,.8,.3,1)}
    .ligado .dzChave{border-color:rgba(255,110,125,.55);background:linear-gradient(180deg,#b80a22,#e6203a)}.ligado .dzChave::before{transform:translateX(22px);background:linear-gradient(180deg,#fffaf1,#dcd2c1)}
    #dzAviso{position:fixed;z-index:40;right:calc(20px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));width:min(400px,calc(100vw - 40px));padding:18px 20px 16px;border:1px solid rgba(238,224,210,.16);border-radius:12px;color:#f2ece4;background:linear-gradient(90deg,transparent 14%,rgba(240,32,58,.75) 50%,transparent 86%) 0 0/100% 1px no-repeat,radial-gradient(110% 78% at 50% 0,rgba(122,16,32,.36),transparent 62%),linear-gradient(180deg,#171313,#0b0909);box-shadow:0 26px 70px rgba(0,0,0,.6);animation:dzSobe .4s cubic-bezier(.2,.8,.25,1) both}
    @keyframes dzSobe{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
    #dzAviso h3{margin:0 0 6px;font:400 21px/1.15 'Special Elite','Courier New',monospace;letter-spacing:0;text-transform:none;color:#f2ece4}#dzAviso p{margin:0 0 14px;font:400 17px/1.32 'Barlow Condensed',Arial,sans-serif;color:#b5aea7}
    #dzAviso div{display:flex;gap:10px}#dzAviso button{flex:1;min-height:46px;margin:0;padding:.2em 10px 0;border:1px solid rgba(238,224,210,.25);border-radius:8px;font:400 17px/1.1 'Special Elite','Courier New',monospace;letter-spacing:-.01em;text-transform:none;cursor:pointer;color:#f2ece4;background:linear-gradient(180deg,rgba(46,40,38,.88),rgba(20,16,15,.92));box-shadow:inset 0 1px 0 rgba(255,244,232,.10)}
    #dzAviso .sim{border:0;border-radius:7px;background:linear-gradient(180deg,#f3283f,#b8001a);box-shadow:inset 0 1px 0 rgba(255,255,255,.28);color:#fff;font:400 18px/1 'Special Elite','Courier New',monospace}`;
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
