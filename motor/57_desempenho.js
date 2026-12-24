// desempenho.js — Modo desempenho: o cartao em Configuracoes > Graficos e o aviso que aparece quando o aparelho esta sofrendo
window.J = window.J || {};
J.telaDesempenho = (() => {
  const C = () => J.cfg.d; let css = false, ruim = 0, aviso = null, certeza = 0;
  function estilo() {
    if (css) return; css = true; const st = document.createElement('style'); st.textContent = `
    .dzCartao{display:flex;align-items:center;gap:clamp(14px,2vw,26px);width:100%;margin:0 0 18px;padding:clamp(12px,2.4vh,18px) clamp(16px,2vw,24px);border:0;border-radius:4px;text-align:left;text-transform:none;letter-spacing:0;color:#e9e1d0;cursor:pointer;-webkit-column-span:all;column-span:all;break-inside:avoid;background:linear-gradient(100deg,rgba(74,48,18,.62),rgba(26,20,14,.72) 62%,rgba(16,14,13,.72));box-shadow:0 0 0 1px rgba(180,138,74,.55),0 0 0 4px rgba(6,5,4,.55),0 0 0 5px rgba(180,138,74,.20),0 12px 30px rgba(0,0,0,.4)}
    .dzCartao:hover{background:linear-gradient(100deg,rgba(92,60,22,.7),rgba(34,26,17,.78) 62%,rgba(18,16,14,.78))}.dzCartao:focus-visible{outline:2px solid #e2bd7c;outline-offset:7px}
    .dzCartao b{display:block;font:700 clamp(24px,2.5vw,31px)/1 'Cormorant SC','Cormorant Garamond',Georgia,serif;color:#f3e6c8;text-shadow:0 1px 10px #000}
    .dzCartao small{display:block;margin-top:5px;max-width:64ch;font:400 clamp(15px,1.5vw,18px)/1.25 'Barlow Condensed',Arial,sans-serif;color:#c9bda6}.dzCartao span{flex:1;min-width:0}
    .dzChave{position:relative;flex:none;width:62px;height:32px;border-radius:17px;background:linear-gradient(180deg,#0b0906,#241b10);box-shadow:0 0 0 1.5px #8a6636,0 0 0 2.5px rgba(0,0,0,.6),inset 0 2px 5px rgba(0,0,0,.8)}
    .dzChave::before{content:"";position:absolute;left:3px;top:3px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 36% 30%,#f7e0ac,#c0924f 42%,#6b4a20 88%);box-shadow:0 2px 5px rgba(0,0,0,.8);transition:transform .22s cubic-bezier(.3,.8,.3,1)}
    .ligado .dzChave{background:linear-gradient(180deg,#5c3a09,#c98a2c)}.ligado .dzChave::before{transform:translateX(30px)}
    #dzAviso{position:fixed;z-index:40;right:calc(20px + env(safe-area-inset-right));bottom:calc(20px + env(safe-area-inset-bottom));width:min(400px,calc(100vw - 40px));padding:18px 20px 16px;border-radius:4px;color:#e9e1d0;background:linear-gradient(160deg,rgba(38,27,16,.97),rgba(12,11,11,.97));box-shadow:0 0 0 1px rgba(180,138,74,.6),0 0 0 4px rgba(6,5,4,.6),0 0 0 5px rgba(180,138,74,.22),0 24px 60px rgba(0,0,0,.7);animation:dzSobe .4s cubic-bezier(.2,.8,.25,1) both}
    @keyframes dzSobe{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
    #dzAviso h3{margin:0 0 6px;font:700 25px/1.05 'Cormorant SC',Georgia,serif;letter-spacing:0;text-transform:none;color:#f3e6c8}#dzAviso p{margin:0 0 14px;font:400 17px/1.3 'Barlow Condensed',Arial,sans-serif;color:#cdc2ad}
    #dzAviso div{display:flex;gap:10px}#dzAviso button{flex:1;min-height:46px;margin:0;border:0;border-radius:3px;font:600 17px/1 'Barlow Condensed',Arial,sans-serif;letter-spacing:.02em;text-transform:none;cursor:pointer}
    #dzAviso .sim{color:#1a1006;background:linear-gradient(180deg,#f0d59c,#b98a45);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 2px 8px rgba(0,0,0,.6)}#dzAviso .nao{color:#d9cfbb;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(210,190,150,.28)}`;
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
