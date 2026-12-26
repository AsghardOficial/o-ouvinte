// loja.js — a loja nova (alfaiataria): foto 3D de cada item, cartoes com raridade, abas com desenho, ficha do item em cima do
// provador, compra com carimbo e moedas, e o palco (camera que chega perto de cada parte, luz que pisca na troca, gestos e faiscas).
// As fotos sao tiradas pelo proprio jogo (tools/loja) e ficam em 39_loja_dados.js (pequenas) e assets/loja (nitidas).
J.fotosLoja = (() => {
  const D = J.fotosDados || {}, regra = {}, pedida = {}; let vale = true, folha = null;
  const blob = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return URL.createObjectURL(new Blob([u], { type: 'image/webp' })); };
  function estilo(cat, url) { // uma regra de CSS por categoria: quando a versao nitida chega, todas as fotos trocam juntas
    if (!folha) { folha = document.createElement('style'); document.head.appendChild(folha); }
    const d = D[cat]; regra[cat] = '.foto[data-cat=' + cat + ']{background-image:url("' + url + '");background-size:' + d.cols * 100 + '% ' + d.lin * 100 + '%}'; folha.textContent = Object.values(regra).join('\n');
  }
  function preparar(cat) {
    const d = D[cat]; if (!d || !vale) return false; if (!regra[cat] && d.img) { try { estilo(cat, blob(d.img)); d.img = null; } catch (e) { vale = false; return false; } } // (sem a pequena: so a nitida, que pode nao chegar; quem chama confere com pronta())
    if (!pedida[cat]) { pedida[cat] = true; const im = new Image(), u = (J.RAIZ || '') + 'assets/' + d.arq; im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { d.ok = true; estilo(cat, u); (d.espera || []).splice(0).forEach(f => f()); }); im.onerror = () => { pedida[cat] = false; d.erros = (d.erros || 0) + 1; if (d.erros < 4) setTimeout(() => preparar(cat), d.erros * 4000); }; im.src = u; } // (internet que caiu no meio: tenta de novo sozinha e quando a pessoa abrir a parte outra vez)
    return true;
  }
  const tem = (cat, id) => !!(vale && D[cat] && D[cat].ids.includes(id));
  function criar(cat, id) { // <i class="foto"> com a foto do item (null se nao houver)
    if (!tem(cat, id) || !preparar(cat)) return null; const d = D[cat], n = d.ids.indexOf(id), i = document.createElement('i'); i.className = 'foto'; i.dataset.cat = cat;
    i.style.backgroundPosition = (d.cols > 1 ? n % d.cols / (d.cols - 1) * 100 : 0) + '% ' + (d.lin > 1 ? Math.floor(n / d.cols) / (d.lin - 1) * 100 : 0) + '%'; return i;
  }
  if (D.moeda) { try { // a moeda de ouro com a orelha entra no lugar da bolinha amarela em todas as telas
    const u = blob(D.moeda), im = new Image(); im.onload = () => { const s = document.createElement('style'); s.textContent = '.moeda{background:url("' + u + '") center/contain no-repeat;border-radius:0;box-shadow:none;width:1.25em;height:1.25em;vertical-align:-.28em}.carteira .moeda{width:26px;height:26px}'; document.head.appendChild(s); }; im.onerror = () => { vale = false; }; im.src = u; // (navegador que nao abre WebP: ficam os desenhos antigos)
  } catch (e) { vale = false; } }
  return { criar, preparar, tem, pronta: cat => !!(D[cat] && D[cat].ok), quando(cat, f) { const d = D[cat]; if (!d) return; if (d.ok) f(); else { (d.espera = d.espera || []).push(f); preparar(cat); } } };
})();

(() => { const s = document.createElement('style'); s.id = 'cssLoja'; s.textContent = `
#loja{padding:0;background:none;align-items:stretch;justify-content:stretch;overflow:hidden}
.loja{--lt:206,164,96;position:relative;flex:1;display:grid;grid-template-columns:minmax(0,1fr) clamp(452px,41vw,680px);font-family:"Barlow Condensed","Arial Narrow",sans-serif}
.loja button{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:600}
.vitrine{position:relative;cursor:grab;touch-action:none;overflow:hidden}.vitrine:active{cursor:grabbing}
.vitrine::before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgba(7,5,4,.62),transparent 46%),linear-gradient(0deg,rgba(7,5,4,.82),transparent 42%)}
.vitrineTopo{position:absolute;z-index:2;top:20px;left:22px;right:22px;display:flex;justify-content:space-between;align-items:center;gap:10px}
.vitrineTopo button{display:flex;align-items:center;gap:8px;padding:8px 18px 8px 12px;border-radius:99px;border-color:rgba(var(--lt),.35);background:rgba(12,9,7,.72);font-size:17px}.vitrineTopo button svg{width:18px;height:18px}
.carteira{display:flex;align-items:center;gap:9px;padding:7px 18px 7px 10px;border:1px solid rgba(var(--lt),.45);border-radius:99px;background:linear-gradient(180deg,rgba(44,31,14,.86),rgba(16,11,7,.86));color:#f2cf7c;font-size:22px;line-height:1}
.carteira b{min-width:1ch;font:600 24px/1 "Barlow Condensed","Arial Narrow",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.02em}.carteira.pulsa{animation:cartPulsa .5s ease-out}@keyframes cartPulsa{30%{transform:scale(1.12);box-shadow:0 0 34px rgba(242,190,90,.55)}}
.girar{position:absolute;z-index:1;bottom:16px;right:22px;margin:0;color:rgba(225,212,190,.42);font-size:14px;pointer-events:none;transition:opacity .6s}.vitrine.mexeu .girar{opacity:0}
.ficha{--r:150,143,132;position:absolute;z-index:1;left:30px;bottom:30px;width:min(372px,calc(100% - 60px));padding:2px 0 2px 20px;pointer-events:none;text-shadow:0 1px 3px #000,0 2px 14px rgba(0,0,0,.8);display:grid;gap:6px}
.ficha::before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;border-radius:4px;background:linear-gradient(180deg,rgb(var(--r)),rgba(var(--r),.25));box-shadow:0 0 18px rgba(var(--r),.7)}
.ficha>*{animation:fichaVem .32s both cubic-bezier(.2,.8,.3,1)}.ficha>:nth-child(2){animation-delay:.04s}.ficha>:nth-child(3){animation-delay:.08s}.ficha>:nth-child(n+4){animation-delay:.12s}@keyframes fichaVem{from{opacity:0;transform:translateX(-14px)}}
.selos{display:flex;align-items:center;gap:10px;margin:0;font-weight:600;font-size:15px;line-height:1;letter-spacing:.09em;text-transform:uppercase;color:rgb(var(--r))}
.selos span+span{padding-left:10px;border-left:1px solid rgba(255,255,255,.22);color:#b9ae9c}.selos .nv{color:#ff5a68}
.ficha #detNome{font:400 31px/1.08 "Special Elite","Courier New",monospace;color:#f6efe2;text-wrap:balance}
.ficha #detInfo{color:#cbbfab;font-size:16.5px;line-height:1.32;text-wrap:pretty}
.cofre{display:flex;align-items:center;gap:10px;color:#cdb98d;font-size:15px}.cofre i{position:relative;flex:1;height:7px;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden}.cofre i::after{content:'';position:absolute;inset:0;width:var(--p,0%);border-radius:9px;background:linear-gradient(90deg,#a8741f,#f3cf7a)}
.ficha button{pointer-events:auto;justify-self:start;display:flex;align-items:center;justify-content:center;gap:9px;min-width:212px;min-height:50px;margin-top:6px;padding:8px 26px;border-radius:10px;font-size:20px;letter-spacing:.02em;text-shadow:none}
.ficha button.comprar{background:linear-gradient(180deg,#f8d987,#d39a34 55%,#a86f1b);border-color:#ffe9b0;color:#241503;box-shadow:0 10px 34px rgba(230,170,60,.30),inset 0 1px 0 rgba(255,255,255,.65)}.ficha button.comprar:hover{background:linear-gradient(180deg,#ffe6a2,#e2a93f 55%,#b87d22);box-shadow:0 12px 40px rgba(240,180,70,.5),inset 0 1px 0 rgba(255,255,255,.7)}
.ficha button.usar{background:linear-gradient(180deg,#f7f0e3,#cfc4b0);border-color:#fffaf0;color:#1c140c;box-shadow:0 10px 30px rgba(0,0,0,.45)}.ficha button.usar:hover{background:linear-gradient(180deg,#fff,#ded4c1)}
.ficha button:disabled{opacity:1;background:rgba(16,12,9,.72);border-color:rgba(255,255,255,.18);color:#b9ae9c;box-shadow:none}.ficha button.nega{animation:nega .34s}@keyframes nega{25%{transform:translateX(-7px)}60%{transform:translateX(6px)}85%{transform:translateX(-3px)}}
.balcao{position:relative;display:flex;flex-direction:column;min-height:0;border-left:1px solid rgba(var(--lt),.30);background:radial-gradient(110% 34% at 50% 0,rgba(var(--lt),.13),transparent 72%),repeating-linear-gradient(90deg,rgba(255,220,170,.012) 0 2px,transparent 2px 7px),linear-gradient(180deg,#191310,#0c0907);box-shadow:-40px 0 80px rgba(0,0,0,.6)}
.abasLoja{flex:none;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));padding:0 8px;border-bottom:1px solid rgba(var(--lt),.20);background:rgba(0,0,0,.26)}
.abasLoja button{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;min-height:0;padding:15px 1px 12px;border:0;border-radius:0;background:none;box-shadow:none;transform:none;color:#958a7a;font-size:14.5px;line-height:1;white-space:nowrap}
.abasLoja button:hover:not(:disabled){background:rgba(var(--lt),.07);box-shadow:none;transform:none;color:#d9ccb5}.abasLoja svg{width:27px;height:27px;transition:transform .2s}
.abasLoja button.ativa{color:#f8e6c2;background:linear-gradient(0deg,rgba(var(--lt),.20),transparent 80%)}.abasLoja button.ativa svg{transform:translateY(-1px) scale(1.08);filter:drop-shadow(0 0 9px rgba(var(--lt),.65))}
.abasLoja button.ativa::after{content:'';position:absolute;left:10%;right:10%;bottom:-1px;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,rgb(var(--lt)) 22%,#ffe7b4 50%,rgb(var(--lt)) 78%,transparent)}
.abasLoja .novid{position:absolute;top:11px;left:calc(50% + 11px);width:8px;height:8px;border-radius:50%;background:var(--sangue);box-shadow:0 0 0 2px #17110e,0 0 10px var(--sangue)}
.linhaLoja{flex:none;display:flex;align-items:center;gap:10px;padding:16px 20px 12px}.linhaLoja h2{margin:0;font-size:27px;line-height:1}.linhaLoja .conta{color:#a3957f;font-weight:600;font-size:16px;font-variant-numeric:tabular-nums}
.filtros{display:flex;margin-left:auto;padding:3px;border-radius:99px;background:rgba(0,0,0,.38);box-shadow:inset 0 0 0 1px rgba(var(--lt),.17)}
.loja .filtros button,.loja .bCod,.loja .cor,.loja .carta,.loja .abasLoja button{min-height:0}.filtros button,.bCod{border-radius:99px;font-size:15px;line-height:1}.filtros button{padding:7px 13px;border:0;background:none;box-shadow:none;transform:none;color:#a3957f}.filtros button:hover:not(:disabled){background:none;box-shadow:none;transform:none;color:#efe3cc}.filtros button.ativa,.filtros button.ativa:hover{background:rgb(var(--lt));color:#1d1206}
.bCod{display:flex;align-items:center;gap:6px;padding:9px 13px;border:1px dashed rgba(var(--lt),.5);background:rgba(var(--lt),.07);color:#e6cd9c}.bCod svg{width:17px;height:17px}
.coresLoja{flex:none;display:flex;align-items:center;gap:9px;padding:3px 20px 14px;overflow-x:auto;scrollbar-width:none}.coresLoja::-webkit-scrollbar{display:none}.coresLoja .rot{flex:none;margin-right:3px;color:#a3957f;font-weight:600;font-size:15px}
.cor{flex:none;position:relative;width:42px;height:42px;min-height:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:0 0 0 1px rgba(255,255,255,.16),0 4px 10px rgba(0,0,0,.5)}.cor:hover:not(:disabled){background:none;transform:scale(1.08)}
.cor .foto,.cor .lisa{position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(12,9,7,.55),inset 0 -8px 14px rgba(0,0,0,.35)}.cor.usando{box-shadow:0 0 0 2px #efe6d6}.cor.sel{box-shadow:0 0 0 3px #15100c,0 0 0 5px rgb(var(--lt)),0 0 20px rgba(var(--lt),.6)}
.cor .moeda{position:absolute;right:-4px;bottom:-4px;width:18px;height:18px;filter:drop-shadow(0 1px 2px #000)}.cor.usando::after{content:'';position:absolute;right:-3px;bottom:-3px;width:17px;height:17px;border-radius:50%;background:#efe6d6 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M3 6.2l2.200 2.200L9.200 4' fill='none' stroke='%23181008' stroke-width='1.900' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/13px no-repeat}
.prateleira{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(auto-fill,minmax(126px,1fr));grid-auto-rows:max-content;gap:12px;align-content:start;padding:6px 20px 26px;scrollbar-width:thin;scrollbar-color:rgba(var(--lt),.35) transparent}
.carta{--r:150,143,132;position:relative;display:flex;flex-direction:column;min-height:0;padding:0;overflow:hidden;border:1px solid rgba(var(--r),.34);border-radius:13px;background:radial-gradient(96% 60% at 50% 40%,rgba(var(--r),.72),rgba(var(--r),.30) 52%,rgba(var(--r),.07) 84%,transparent),linear-gradient(180deg,#1f1814,#120d0b);color:#efe7da;text-align:left;box-shadow:0 5px 14px rgba(0,0,0,.35);transition:transform .16s,border-color .16s,box-shadow .16s;animation:cartaVem .34s both cubic-bezier(.2,.8,.3,1);animation-delay:calc(var(--i,0)*16ms)}
@keyframes cartaVem{from{opacity:0;transform:translateY(14px) scale(.97)}}
.carta:hover:not(:disabled){background:radial-gradient(104% 66% at 50% 40%,rgba(var(--r),.86),rgba(var(--r),.38) 54%,rgba(var(--r),.10) 86%,transparent),linear-gradient(180deg,#241c17,#150f0c);border-color:rgba(var(--r),.75);transform:translateY(-3px);box-shadow:0 12px 26px rgba(0,0,0,.5)}
.carta::after{content:'';position:absolute;left:0;right:0;bottom:0;height:3px;background:rgb(var(--r));box-shadow:0 0 14px 1px rgba(var(--r),.75)}
.foto{display:block;background-repeat:no-repeat}.carta .foto{width:100%;aspect-ratio:1;margin-bottom:-14px;transition:transform .28s cubic-bezier(.2,.8,.3,1)}.carta:hover .foto,.carta.sel .foto{transform:scale(1.06)}
.carta .icone{display:grid;place-items:center;width:100%;aspect-ratio:1;margin-bottom:-14px}.carta .icone svg{width:62%;height:62%}
.carta .nome{position:relative;display:flex;align-items:flex-end;min-height:2.3em;padding:0 11px;font-weight:600;font-size:16px;line-height:1.08;text-shadow:0 1px 3px #000,0 0 10px rgba(0,0,0,.8);text-wrap:balance}
.carta .pe{display:flex;align-items:center;gap:5px;padding:5px 11px 11px;font-weight:600;font-size:16px;line-height:1;color:#a89c8a}.carta .preco{display:flex;align-items:center;gap:5px;color:#f2cf7c}.carta.caro .preco{color:#b39a68}.carta.usando .pe{color:#fff6e6}
.carta .selo{position:absolute;z-index:1;top:8px;left:8px;padding:3px 7px 2px;border-radius:4px;background:rgba(10,7,6,.74);color:#d8ccb8;font-weight:600;font-size:11.5px;line-height:1.05;letter-spacing:.08em;text-transform:uppercase}.carta .selo.nv{background:var(--sangue);color:#fff}
.carta .meu{position:absolute;z-index:1;top:7px;right:7px;width:21px;height:21px;border-radius:50%;background:rgba(10,7,6,.66);color:#cfc4b2;display:grid;place-items:center}.carta .meu svg{width:13px;height:13px}.carta.usando .meu{background:#f3eadb;color:#181008}
.carta.sel{border-color:#fff4dc;box-shadow:0 0 0 2px #fff4dc,0 0 30px rgba(var(--r),.55),0 12px 28px rgba(0,0,0,.5)}
.carta.r-exclusivo::after,.carta.r-lendario::after{background:linear-gradient(90deg,rgb(var(--r)),#fff3d6,rgb(var(--r)));background-size:200% 100%;animation:raroPassa 2.6s linear infinite}@keyframes raroPassa{to{background-position:-200% 0}}
.carta.secreta{border-style:dashed;border-color:rgba(var(--lt),.45)}.carta.secreta::after{display:none}.carta.secreta .icone{color:rgba(var(--lt),.75)}
.vazia{grid-column:1/-1;margin:26px 0;text-align:center;color:#a3957f;font-size:17px}
.carimbo{position:absolute;z-index:3;left:50%;top:38%;padding:5px 10px 2px;border:3px solid #ff3348;border-radius:6px;color:#ff3348;background:rgba(24,4,6,.52);font:400 21px/1 "Special Elite","Courier New",monospace;letter-spacing:.06em;pointer-events:none;transform:translate(-50%,-50%) rotate(-13deg);animation:carimbo 1.7s both}
@keyframes carimbo{0%{opacity:0;transform:translate(-50%,-50%) rotate(-24deg) scale(2.6)}12%{opacity:1;transform:translate(-50%,-50%) rotate(-13deg) scale(.94)}18%,78%{opacity:1;transform:translate(-50%,-50%) rotate(-13deg) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) rotate(-13deg) scale(1.02)}}
.painelCodigo{position:absolute;z-index:4;inset:0;display:flex;align-items:flex-start;justify-content:center;padding:74px 24px 24px;background:rgba(8,5,4,.80);animation:surgir .2s}
.vale{position:relative;width:min(400px,100%);padding:22px 24px 18px;border-radius:5px;background:radial-gradient(130% 120% at 15% 0,rgba(255,244,214,.55),transparent 55%),linear-gradient(160deg,#ddcda4,#bfa977);color:#2a1a0e;box-shadow:0 24px 70px #000,inset 0 0 40px rgba(94,58,20,.35);transform:rotate(-1.2deg);-webkit-mask:radial-gradient(circle 9px at 0 50%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 9px at 100% 50%,transparent 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 9px at 0 50%,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 9px at 100% 50%,transparent 98%,#000) right/51% 100% no-repeat}
.vale h3{margin:0;font:400 25px/1.1 "Special Elite","Courier New",monospace}.vale p{margin:4px 0 12px;font-size:16px;line-height:1.3;color:#5a4126}.vale form{display:flex;gap:9px}
.vale input[type=text]{flex:1;min-width:0;padding:9px 11px;border:0;border-bottom:2px dashed #6a4a26;border-radius:3px 3px 0 0;background:rgba(255,250,232,.55);color:#1c1007;font:400 18px/1.2 "Special Elite","Courier New",monospace;text-transform:uppercase;letter-spacing:.05em}.vale input::placeholder{color:#8d7248;text-transform:none;letter-spacing:0}
.vale button{min-height:44px;border-radius:7px;border-color:#1c1007;background:#2c1a0d;color:#f3e4c2;font-size:17px}.vale .fecha{position:absolute;top:8px;right:8px;min-height:0;width:34px;height:34px;padding:0;border:0;background:none;color:#5a4126;font-size:25px;line-height:1;box-shadow:none}
.codigoMsg{margin:10px 0 0!important;min-height:1.3em;font-weight:600}.codigoMsg.ok{color:#235c1c}.codigoMsg.erro{color:#a01020}
@media(min-width:1500px){.prateleira{grid-template-columns:repeat(auto-fill,minmax(146px,1fr));gap:14px}.carta .nome{font-size:18px}.carta .pe{font-size:18px}.ficha{left:44px;bottom:44px;width:420px}.ficha #detNome{font-size:36px}.ficha #detInfo{font-size:18px}}
@media(max-height:720px) and (min-width:821px){.abasLoja button{padding:11px 1px 9px}.linhaLoja{padding:12px 20px 9px}.prateleira{grid-template-columns:repeat(auto-fill,minmax(114px,1fr));gap:10px}.carta .nome{font-size:15px;padding:0 9px}.carta .pe{padding:4px 9px 10px;font-size:15px}}
/* celular deitado: provador a esquerda com a ficha embaixo, cartoes a direita */
@media(max-height:540px) and (orientation:landscape){
.loja{grid-template-columns:minmax(0,1fr) clamp(400px,49vw,540px)}
.vitrineTopo{top:calc(9px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left));right:12px}.vitrineTopo button{min-height:38px;padding:6px 15px 6px 9px;font-size:16px}.carteira{padding:5px 14px 5px 8px}.carteira b{font-size:21px}.carteira .moeda{width:23px;height:23px}
.vitrine::before{background:linear-gradient(0deg,rgba(7,5,4,.94),rgba(7,5,4,.60) 24%,transparent 46%)}
.ficha{left:calc(14px + env(safe-area-inset-left));right:14px;bottom:calc(10px + env(safe-area-inset-bottom));width:auto;padding-left:14px;grid-template-columns:minmax(0,1fr) auto;gap:3px 14px;align-items:end}
.ficha>*{grid-column:1}.ficha #detNome{font-size:22px}.ficha #detInfo{font-size:14.5px;line-height:1.22;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.selos{font-size:13px}.ficha button{grid-column:2;grid-row:1/6;align-self:end;min-width:132px;min-height:46px;margin:0;padding:6px 16px;font-size:17.5px;line-height:1.05}.cofre{font-size:13.5px}
.girar{display:none}
.balcao{padding-right:env(safe-area-inset-right)}.abasLoja{padding:0 4px}.abasLoja button{gap:4px;padding:9px 0 8px;font-size:13px}.abasLoja svg{width:24px;height:24px}.abasLoja .novid{top:7px}
.linhaLoja{gap:7px;padding:8px 12px 7px}.linhaLoja h2{font-size:21px}.linhaLoja .conta{font-size:14.5px}.filtros button{padding:10px 11px;font-size:14px}.bCod{padding:10px 11px;font-size:14px}
.coresLoja{gap:8px;padding:2px 12px 9px}.coresLoja .rot{font-size:13.5px}.cor{width:37px;height:37px}
.prateleira{grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px;padding:3px 12px calc(14px + env(safe-area-inset-bottom))}.carta{border-radius:11px}.carta .foto,.carta .icone{margin-bottom:-12px}.carta .nome{font-size:14px;padding:0 8px;min-height:2.2em}.carta .pe{padding:4px 8px 9px;font-size:14px}.carta .selo{top:6px;left:6px;font-size:10px;padding:3px 5px 1px}.carta .meu{top:5px;right:5px;width:18px;height:18px}.carimbo{font-size:17px}
.painelCodigo{padding:16px 14px}.vale{padding:16px 18px 12px}.vale p{margin:2px 0 9px;font-size:15px}}
/* celular em pe: provador em cima, cartoes embaixo */
@media(max-width:820px) and (orientation:portrait){
.loja{grid-template-columns:none;grid-template-rows:47vh minmax(0,1fr)}.balcao{border-left:0;border-top:1px solid rgba(var(--lt),.30);box-shadow:0 -30px 60px rgba(0,0,0,.6)}
.vitrineTopo{top:calc(12px + env(safe-area-inset-top));left:12px;right:12px}.vitrineTopo button{min-height:40px;font-size:16px}
.vitrine::before{background:linear-gradient(0deg,rgba(7,5,4,.94),rgba(7,5,4,.60) 24%,transparent 46%)}
.ficha{left:14px;right:14px;bottom:10px;width:auto;padding-left:14px;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;align-items:end}.ficha>*{grid-column:1}.ficha #detNome{font-size:22px}.ficha #detInfo{font-size:14.5px;line-height:1.22;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.ficha button{grid-column:2;grid-row:1/6;align-self:end;min-width:112px;min-height:46px;margin:0;padding:6px 14px;font-size:17px;line-height:1.05}
.girar{display:none}.abasLoja{padding:0 2px}.abasLoja button{gap:4px;padding:10px 0 8px;font-size:11.5px}.abasLoja svg{width:23px;height:23px}
.linhaLoja{gap:7px;padding:10px 12px 8px}.linhaLoja h2{font-size:21px}.filtros button{padding:7px 9px;font-size:14px}.bCod{padding:8px 10px;font-size:14px}.coresLoja{padding:2px 12px 10px}
.prateleira{grid-template-columns:repeat(auto-fill,minmax(102px,1fr));gap:9px;padding:4px 12px calc(18px + env(safe-area-inset-bottom))}.carta .nome{font-size:14.5px;padding:0 9px}.carta .pe{padding:4px 9px 10px;font-size:14.5px}}
@media(prefers-reduced-motion:reduce){.carta,.ficha>*,.carta.r-exclusivo::after,.carta.r-lendario::after{animation:none}}
body.naLoja #versaoJogo,body.naLoja #amigosCanto{display:none}
`; document.head.appendChild(s); })();

// ---------- a interface: abas, cartoes, ficha, compra e codigo ----------
// o: { $, el, C, visiveis, icone, desc(it), resgatar(texto) }  ->  { loja(cat, aoPrevia) }
J.criarLojaUI = function (o) {
  const { $, el, C } = o, SVG = (d, extra) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>';
  const ABAS = [
    { id: 'skin', nome: 'Skins', d: '<path d="M4.500 5.200c4.600 1.700 10.400 1.700 15 0v6.600c0 4.800-3.200 7.900-7.500 9-4.300-1.100-7.500-4.200-7.500-9z"/><path d="M7.800 10.600c1-.9 2.300-.9 3.100.1M13.100 10.700c.8-1 2.100-1 3.100-.1M8.800 14.800c1.900 1.900 4.500 1.900 6.400 0"/>' },
    { id: 'roupa', nome: 'Roupas', d: '<path d="M8.600 3.800L3.300 7l1.900 4.400 2.300-.8v9.600h9v-9.600l2.300.8L20.700 7l-5.300-3.200c-.6 1.700-1.900 2.700-3.400 2.700S9.200 5.500 8.600 3.800z"/><path d="M12 6.500v13.700"/>' },
    { id: 'cabelo', nome: 'Cabelo', d: '<path d="M3.500 6.500h17v4.300h-17z"/><path d="M5.300 10.800v7.700M7.990 10.800v7.700M10.670 10.800v7.700M13.350 10.800v7.700M16.030 10.800v7.700M18.700 10.800v7.700"/>', cores: 'tinta', rotulo: 'Cor' },
    { id: 'chapeu', nome: 'Cabeça', d: '<ellipse cx="12" cy="16.600" rx="9.700" ry="2.700"/><path d="M6.300 15.400c0-6 1.500-10 3.700-10 1 0 1.200.8 2 .8s1-.8 2-.8c2.200 0 3.700 4 3.700 10"/><path d="M6.500 12.700c3.200 1.300 7.800 1.300 11 0"/>' },
    { id: 'extra', nome: 'Acessórios', d: '<path d="M6.200 10.200a5.800 5.800 0 0 1 11.600 0v9.600H6.200z"/><path d="M9.600 4.700V3h4.800v1.700M9 13.200h6v4H9z"/><path d="M6.200 12H4.300v5.200h1.900M17.800 12h1.900v5.200h-1.900"/>' },
    { id: 'lanterna', nome: 'Lanternas', d: '<path d="M2.500 9.800h9.200v4.400H2.500zM11.700 9.800l4-2.800v10l-4-2.800"/><path d="M18.600 8.200l2.400-1.500M19 12h3M18.600 15.800l2.400 1.500M5.500 9.800v-1.200h2"/>' },
    { id: 'pele', nome: 'Pele', d: '<path d="M12 3.200c4.300 0 6.800 3 6.800 7.300 0 5.400-3.100 10.300-6.800 10.300s-6.800-4.900-6.800-10.300c0-4.300 2.500-7.300 6.800-7.300z"/><path d="M8.300 10.600h2M13.700 10.600h2M12 11.500v2.600M10.200 16.700c1.200.7 2.400.7 3.600 0"/>', cores: 'olho', rotulo: 'Olhos' },
    { id: 'monstro', nome: 'Monstro', d: '<path d="M12 3.500c2.900 0 4.200 2.300 4.200 5.400 0 4.200-1.900 11.600-4.200 11.600S7.800 13.100 7.800 8.900c0-3.100 1.300-5.400 4.200-5.400z"/><path d="M7.900 9.700C5.600 5.300 2.300 5.600 2.300 9c0 3.200 2.900 5.500 6 4.800M16.100 9.700c2.300-4.400 5.600-4.100 5.600-.7 0 3.200-2.900 5.500-6 4.800"/><path d="M9.700 15.200h4.600M10.600 15.200v1.700M12 15.200v2.200M13.400 15.200v1.700"/>' }];
  const CHECK = SVG('<path d="M5.500 12.500l4.300 4.300L18.500 8"/>', ' style="stroke-width:3.200"'), CADEADO = SVG('<rect x="5.500" y="10.500" width="13" height="9.500" rx="2"/><path d="M8.300 10.500V7.700a3.700 3.700 0 0 1 7.400 0v2.800M12 14.200v2.200"/>');
  const RAR = { comum: ['Comum', '150,143,132'], incomum: ['Incomum', '128,166,86'], raro: ['Raro', '64,152,186'], epico: ['Épico', '182,84,178'], lendario: ['Lendário', '232,176,62'], exclusivo: ['Exclusivo', '236,40,58'] };
  const raridade = it => { if (it.exclusivo) return 'exclusivo'; const p = it.preco | 0; return p >= 400 ? 'lendario' : p >= 220 ? 'epico' : p >= 120 ? 'raro' : p > 0 ? 'incomum' : 'comum'; };
  let sel = null, previa = null, aba = 'roupa', filtro = 'todos', desenhada = '', conta = null;
  const dadosAba = id => ABAS.find(a => a.id === id), donoDe = cat => { const a = ABAS.find(x => x.cores === cat); return a ? a.id : cat; }; // (cor do cabelo mora na aba Cabelo; cor dos olhos, na aba Pele)
  const moeda = () => el('i', { class: 'moeda' }), txt = t => document.createTextNode(t);
  function desenho(cat, it) { // a foto 3D; sem foto (navegador antigo ou "Nenhum") o desenho simples
    const f = J.fotosLoja.criar(cat, it.id); if (f) return f; const s = el('span', { class: 'icone' }); s.innerHTML = it.tipo === 'nada' && cat !== 'skin' ? '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" opacity=".5"><circle cx="24" cy="24" r="14"/><path d="M14.200 33.800L33.800 14.200"/></svg>' : o.icone(cat, it); return s;
  }
  function contar(de, ate) { // a carteira conta as moedas ate o valor novo
    const alvo = $('moedasLoja'); if (conta) cancelAnimationFrame(conta); conta = null; if (de === ate) { alvo.textContent = ate; return; }
    const t0 = performance.now(), dur = Math.min(1100, 380 + Math.abs(ate - de) * 2), cart = alvo.closest('.carteira'); cart.classList.remove('pulsa'); void cart.offsetWidth; cart.classList.add('pulsa');
    const passo = () => { const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3); alvo.textContent = Math.round(de + (ate - de) * e); conta = k < 1 ? requestAnimationFrame(passo) : null; }; passo();
  }
  function batida() { const S = J.audio && J.audio.sint; if (!S || !J.audio.ctx) return; const t = S.agora() + 0.05, o = S.saidaEm(null, 0, 0, 'telas'); S.rajada(o, t, 0.07, 210, 0.8, 0.5, 'lowpass'); S.rajada(o, t, 0.02, 2400, 1, 0.09); } // carimbo batendo no balcao
  function montarAbas(c) {
    const box = $('lojaAbas'); box.innerHTML = ''; const vistas = c.lojaVista || [];
    for (const a of ABAS) {
      const b = el('button', { type: 'button', class: 'aba' + (a.id === aba ? ' ativa' : ''), 'data-aba': a.id, 'aria-label': a.nome }); b.innerHTML = SVG(a.d); b.append(el('span', {}, a.nome));
      const nova = !vistas.includes(a.id) && o.visiveis(a.id, c).concat(a.cores ? o.visiveis(a.cores, c) : []).some(i => i.novo && !c.itens.includes(i.id)); if (nova) b.append(el('i', { class: 'novid' })); box.append(b);
    }
  }
  function montarFiltros(c) {
    const box = $('lojaFiltros'), temNovo = o.visiveis(aba, c).some(i => i.novo); if (!temNovo && filtro === 'novos') filtro = 'todos'; box.innerHTML = '';
    for (const [k, n] of [['todos', 'Todos'], ['meus', 'Meus'], ['novos', 'Novos']]) { if (k === 'novos' && !temNovo) continue; box.append(el('button', { type: 'button', 'data-filtro': k, class: k === filtro ? 'ativa' : '' }, n)); }
  }
  function montarCores(c) {
    const a = dadosAba(aba), box = $('lojaCores'); box.classList.toggle('oculto', !a.cores); box.innerHTML = ''; if (!a.cores) return; box.append(el('span', { class: 'rot' }, a.rotulo));
    for (const it of o.visiveis(a.cores, c)) {
      const b = el('button', { type: 'button', class: 'cor', 'data-cat': a.cores, 'data-id': it.id, 'aria-label': it.nome, title: it.nome }), f = J.fotosLoja.criar(a.cores, it.id); if (f) b.append(f); else { const l = el('i', { class: 'lisa' }); l.style.background = '#' + ((it.cor === undefined ? 0x6a4a30 : it.cor) >>> 0).toString(16).padStart(6, '0'); b.append(l); }
      box.append(b);
    }
  }
  function montarCartas(c) {
    const g = $('lojaItens'), todos = o.visiveis(aba, c); g.innerHTML = ''; let lista = todos.map((it, i) => [it, i]).sort((a, b) => (a[0].preco | 0) - (b[0].preco | 0) || a[1] - b[1]).map(x => x[0]);
    if (filtro === 'meus') lista = lista.filter(i => c.itens.includes(i.id)); else if (filtro === 'novos') lista = lista.filter(i => i.novo);
    lista.forEach((it, i) => {
      const r = raridade(it), b = el('button', { type: 'button', class: 'carta r-' + r, 'data-cat': aba, 'data-id': it.id }); b.style.setProperty('--r', RAR[r][1]); b.style.setProperty('--i', Math.min(i, 14));
      b.append(desenho(aba, it)); if (it.novo) b.append(el('span', { class: 'selo nv' }, 'Novo')); else if (it.ref) b.append(el('span', { class: 'selo' }, it.ref)); b.append(el('span', { class: 'nome' }, it.nome), el('span', { class: 'pe' })); g.append(b);
    });
    if (aba === 'skin' && filtro === 'todos') { const b = el('button', { type: 'button', class: 'carta secreta', 'data-codigo': '1' }), ic = el('span', { class: 'icone' }); ic.innerHTML = CADEADO; b.append(ic, el('span', { class: 'nome' }, 'Skin secreta'), el('span', { class: 'pe' }, 'Tem um código?')); g.append(b); }
    if (!lista.length && !g.children.length) g.append(el('p', { class: 'vazia' }, 'Nada por aqui ainda.'));
  }
  // marca o que e seu, o que esta em uso e o escolhido (sem desenhar tudo de novo: a lista nao pula)
  function marcar(c) {
    for (const b of document.querySelectorAll('#lojaItens .carta[data-id],#lojaCores .cor')) {
      const cat = b.dataset.cat, it = J.peca(cat, b.dataset.id), tem = c.itens.includes(it.id), uso = c.boneco[cat] === it.id; b.classList.toggle('sel', sel.cat === cat && sel.id === it.id); b.classList.toggle('usando', uso); b.classList.toggle('bloq', !tem); b.classList.toggle('caro', !tem && c.moedas < it.preco);
      if (b.classList.contains('cor')) { const m = b.querySelector('.moeda'); if (tem && m) m.remove(); else if (!tem && !m) b.append(moeda()); continue; }
      const pe = b.querySelector('.pe'), quer = uso ? 'uso' : tem ? 'seu' : 'preco'; if (pe.dataset.e === quer) continue; pe.dataset.e = quer; pe.innerHTML = ''; const v = b.querySelector('.meu'); if (v) v.remove();
      if (tem) { const m = el('span', { class: 'meu' }); m.innerHTML = CHECK; b.append(m); pe.append(txt(uso ? 'Em uso' : 'Seu')); } else { const p = el('span', { class: 'preco' }); p.append(moeda(), txt(it.preco)); pe.append(p); }
    }
    const vis = o.visiveis(aba, c); $('lojaConta').textContent = vis.filter(i => c.itens.includes(i.id)).length + ' de ' + vis.length;
  }
  function ficha(c, mudou) {
    const it = J.peca(sel.cat, sel.id), tem = c.itens.includes(it.id), uso = c.boneco[sel.cat] === it.id, r = raridade(it), box = $('lojaFicha'), skinPosta = c.boneco.skin && c.boneco.skin !== 'skin0' && !['skin', 'lanterna', 'monstro'].includes(sel.cat);
    box.style.setProperty('--r', RAR[r][1]); if (mudou) { for (const f of box.children) { f.style.animation = 'none'; } void box.offsetWidth; for (const f of box.children) f.style.animation = ''; }
    const s = $('detSelos'); s.innerHTML = ''; s.append(el('span', {}, RAR[r][0])); if (sel.cat === 'tinta') s.append(el('span', {}, 'cor do cabelo')); if (sel.cat === 'olho') s.append(el('span', {}, 'cor dos olhos')); if (it.ref) s.append(el('span', {}, it.ref)); if (it.novo && !tem) s.append(el('span', { class: 'nv' }, 'novo'));
    $('detNome').textContent = it.nome; $('detInfo').textContent = skinPosta ? 'Você está com uma skin, e ela cobre esta peça.' + (tem ? ' Ao usar, a skin sai.' : '') : (o.desc(it) || (tem ? 'Você já tem este item.' : 'Experimente no provador antes de comprar.'));
    const b = $('detBotao'), cofre = $('detCofre'), falta = !tem && c.moedas < it.preco; cofre.classList.toggle('oculto', !falta); if (falta) { cofre.querySelector('i').style.setProperty('--p', Math.max(2, c.moedas / it.preco * 100) + '%'); cofre.querySelector('span').textContent = c.moedas + ' de ' + it.preco; }
    b.className = 'forte'; b.disabled = false; b.innerHTML = ''; if (uso && !(skinPosta && tem)) { b.disabled = true; const m = el('span'); m.innerHTML = CHECK; m.firstChild.style.width = m.firstChild.style.height = '18px'; b.append(m.firstChild, txt('Em uso')); } else if (tem) { b.classList.add('usar'); b.textContent = 'Usar'; } else if (falta) { b.disabled = true; b.append(txt('Faltam ' + (it.preco - c.moedas)), moeda()); } else { b.classList.add('comprar'); b.append(txt('Comprar'), moeda(), txt(it.preco)); }
    b.onclick = () => usar(it, tem, skinPosta);
    // mostra no provador: sem a skin quando ela esconderia a peca e sem chapeu quando o assunto e cabelo, pele ou olhos
    if (previa) previa(Object.assign({}, c.boneco, skinPosta ? { skin: 'skin0' } : {}, ['cabelo', 'tinta', 'pele', 'olho'].includes(sel.cat) ? { chapeu: 'chapeu0', extra: 'extra1' } : sel.cat === 'chapeu' ? { extra: 'extra1' } : {}, { [sel.cat]: sel.id }), sel.cat, sel.id, box);
  }
  function usar(it, tem, skinPosta) {
    const c = C(), antes = c.moedas, cat = sel.cat; if (!tem && c.moedas < it.preco) { J.audio.ui('erro'); const b = $('detBotao'); b.classList.remove('nega'); void b.offsetWidth; b.classList.add('nega'); return; }
    if (!tem) { c.moedas -= it.preco; c.itens.push(it.id); J.audio.ui('compra'); batida(); } else J.audio.ui('vestir');
    if (tem && skinPosta) c.boneco.skin = 'skin0'; c.boneco[cat] = it.id; J.cfg.salvar(); if (!tem) contar(antes, c.moedas); marcar(c); ficha(c, false);
    if (!tem) { const carta = document.querySelector('#lojaItens .carta[data-id="' + it.id + '"]'); if (carta) { const s = el('span', { class: 'carimbo' }, 'VENDIDO'); carta.append(s); setTimeout(() => s.remove(), 1750); } }
    if (J.palcoLoja) J.palcoLoja.festa(cat, it, !tem);
  }
  function escolher(cat, id) { if (sel && sel.cat === cat && sel.id === id) return; sel = { cat, id }; const c = C(); marcar(c); ficha(c, true); }
  function loja(cat, aoPrevia) {
    if (aoPrevia) { previa = aoPrevia; desenhada = ''; } const c = C(), quer = cat || (sel && sel.cat) || aba, nova = donoDe(quer), trocou = nova !== aba || !desenhada; if (nova !== aba) filtro = 'todos'; aba = nova;
    if (!sel || donoDe(sel.cat) !== aba) sel = { cat: quer, id: c.boneco[quer] };
    c.lojaVista = c.lojaVista || []; if (!conta) $('moedasLoja').textContent = c.moedas; montarAbas(c); if (!c.lojaVista.includes(aba)) { c.lojaVista.push(aba); J.cfg.salvar(); }
    const chave = aba + '|' + filtro + '|' + o.visiveis(aba, c).length; if (chave !== desenhada) { desenhada = chave; $('lojaTitulo').textContent = dadosAba(aba).nome; montarFiltros(c); montarCores(c); montarCartas(c); if (trocou) $('lojaItens').scrollTop = 0; }
    marcar(c); ficha(c, true); if (trocou) { const s = document.querySelector('#lojaItens .carta.sel'); if (s) { const g = $('lojaItens'); g.scrollTop = Math.max(0, s.offsetTop - g.offsetTop - g.clientHeight / 2 + s.offsetHeight / 2); } }
  }
  $('lojaAbas').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.aba !== aba) { sel = null; loja(b.dataset.aba); } });
  $('lojaFiltros').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.filtro === filtro) return; filtro = b.dataset.filtro; const s = sel; loja(aba); sel = s; });
  $('lojaItens').addEventListener('click', e => { const b = e.target.closest('.carta'); if (!b) return; if (b.dataset.codigo) { painel(true); return; } J.audio.som('clique'); escolher(b.dataset.cat, b.dataset.id); });
  $('lojaCores').addEventListener('click', e => { const b = e.target.closest('.cor'); if (!b) return; J.audio.som('clique'); escolher(b.dataset.cat, b.dataset.id); });
  // codigo: um vale de papel em cima dos cartoes
  function painel(v) { $('painelCodigo').classList.toggle('oculto', !v); $('codigoMsg').textContent = ''; $('codigoMsg').className = 'codigoMsg'; if (v && !J.mobile) $('codigoLoja').focus(); }
  $('bAbrirCodigo').onclick = () => painel(true); $('bFecharCodigo').onclick = () => painel(false); $('painelCodigo').addEventListener('pointerdown', e => { if (e.target === $('painelCodigo')) painel(false); });
  $('formCodigo').addEventListener('submit', e => {
    e.preventDefault(); const antes = C().moedas, r = o.resgatar($('codigoLoja').value), msg = $('codigoMsg'); msg.textContent = r.msg; msg.className = 'codigoMsg ' + (r.ok ? 'ok' : 'erro'); if (!r.ok) { J.audio.som('clique'); return; }
    $('codigoLoja').value = ''; $('codigoLoja').blur(); J.audio.som('moeda'); batida(); if (C().moedas !== antes) contar(antes, C().moedas); if (r.item) sel = { cat: r.item[0], id: r.item[1] }; loja(r.item ? r.item[0] : undefined); if (J.palcoLoja) J.palcoLoja.festa(sel.cat, J.peca(sel.cat, sel.id), true); setTimeout(() => painel(false), 1500);
  });
  return { loja, painel };
};

// ---------- o palco: personagem (ou monstro) no tablado, camera por categoria, troca com a luz piscando, gestos e faiscas ----------
// o: { cena, camera, vitrine, ficha, luzes, corrigir(cena), casa, mudo(monstro), boneco() }
J.criarPalcoLoja = function (o) {
  const { cena, camera, vitrine, luzes: L } = o, V = (x, y, z) => new THREE.Vector3(x, y, z), lim = (v, a, b) => Math.max(a, Math.min(b, v)), sv = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); }, PI = Math.PI, GR = PI / 180, volta = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
  let bn = null, mon = null, ultimo = null, chave = '', fila = null, escuro = 0, cat = 'roupa', id = null, altura = 1.78, giro = 0.35, vel = 0, base = 0.35, livre = 99, roda = 9, zoom = 1, desce = 0, gesto = null, pulso = 0, feixe = null, boca = 0, solto = [], plEx = null, mexeu = false; const P = { brilho: 1, cam: null, area: null }; // (plEx: o enquadramento pedido pelo "Construa personagem", 42_construa.js; area: quanto da tela os paineis dele cobrem)
  const F = { y: 0.9, h: 1, l: 0.5, alt: 0, dx: 0, dy: 0, cx: 1, cy: 1, x: 0 }; let area = { L: 0, B: 0, T: 0, R: 0 }, primeira = true, mx = 0, my = 0, temMouse = false; camera.fov = 30;
  const guarda = { cor: L.recorteFrio.color.clone(), f: L.recorteFrio.intensity, pos: L.recorteFrio.position.clone(), alvo: L.recorteFrio.target.position.clone(), ang: L.recorteFrio.angle, chave: L.luzLoja.intensity, quente: L.recorte.intensity, fraca: L.preenche.intensity };
  const LONGAS = ['roupa7', 'roupa11', 'roupa12', 'roupa13', 'roupa19'], EXTRA = { mochila: [2.58, 1.16, 0.52], protons: [2.58, 1.16, 0.55], capa: [2.70, 0.98, 0.84], capaVerde: [2.93, 1.02, 0.80], espada: [2.70, 1.16, 0.66], taco: [2.79, 1.12, 0.62], cachecol: [0.32, 1.36, 0.42], manobra: [-2.62, 0.98, 0.56], garras: [0.49, 1.02, 0.52], radio: [-0.52, 1.02, 0.42], caderno: [1.08, 1.02, 0.42] };
  // o que precisa caber na foto de cada categoria: altura do centro, meia altura, meia largura, giro da pessoa e inclinacao da camera
  function plano() {
    if (cat === 'mt' && plEx) return plEx; const it = id && cat ? J.peca(cat, id) : null, t = it && it.tipo;
    if (cat === 'monstro') return { y: 0.80, h: 0.90, l: 0.80, g: 0.30, alt: -0.07, a: 0.28, lz: 1.35 }; if (cat === 'skin') return { y: altura * 0.5, h: altura * 0.5 + 0.08, l: 0.62, g: 0.35, alt: 0.02, a: 0.35 };
    if (cat === 'cabelo' || cat === 'tinta') return { y: 1.60, h: 0.265, l: 0.22, g: id === 'cab9' ? -2.2 : 0.46, alt: 0.05, a: cat === 'tinta' ? 0.5 : 0.42, lz: 0.62 }; if (cat === 'chapeu') return { y: 1.64, h: 0.285, l: 0.26, g: 0.46, alt: 0.03, a: 0.36, lz: 0.62 }; if (cat === 'pele') return { y: 1.585, h: 0.235, l: 0.20, g: 0.34, alt: 0.02, a: 0.28, lz: 0.58 }; if (cat === 'olho') return { y: 1.607, h: 0.092, l: 0.11, g: 0.10, alt: 0, a: 0.10, lz: 0.52 };
    if (cat === 'lanterna') return { y: 1.06, h: 0.80, l: 0.66, g: -0.80, alt: 0.03, a: 0.14 }; if (cat === 'extra' && EXTRA[t]) { const e = EXTRA[t]; return { y: e[1], h: e[2], l: 0.40, g: e[0], alt: 0.03, a: 0.26 }; }
    return LONGAS.includes(id) ? { y: 0.93, h: 0.90, l: 0.52, g: 0.35, alt: 0.02, a: 0.35 } : { y: 1.04, h: 0.77, l: 0.46, g: 0.35, alt: 0.02, a: 0.35 };
  }
  // espaco livre na vitrine: a ficha ocupa o canto (computador) ou a faixa de baixo (celular)
  function medir() {
    if (P.area) { area = Object.assign({ L: 0, B: 0, T: 0, R: 0 }, P.area()); return; } const a = vitrine.getBoundingClientRect(), b = o.ficha.getBoundingClientRect(); if (!a.width || !b.width) return; const faixa = b.width > a.width * 0.72;
    area = faixa ? { L: 0, B: (a.bottom - b.top) * 0.86 / a.height, T: 0.045, R: 0 } : { L: Math.min(0.46, (b.right - a.left) * 0.74 / a.width), B: 0.02, T: 0.05, R: 0 };
  }
  addEventListener('resize', () => setTimeout(medir, 60));
  function pontoSprite() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function brilhoSuave() { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.min(1, Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2)), v = Math.pow(1 - r, 3.2) * 0.9 + Math.pow(Math.max(0, 1 - r * 3.2), 2) * 0.6, i = (y * n + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.min(255, v * 255); } g.putImageData(im, 0, 0); return new THREE.CanvasTexture(c); }
  const tPonto = pontoSprite(), tBrilho = brilhoSuave(), marca = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; m.fog = false; m.depthWrite = false; m.transparent = true; m.blending = THREE.AdditiveBlending; return m; };
  // faiscas douradas da compra
  const NF = 90, fp = new Float32Array(NF * 3), fv = [], gF = new THREE.BufferGeometry(); gF.setAttribute('position', new THREE.BufferAttribute(fp, 3)); let tF = 9;
  const faiscas = new THREE.Points(gF, marca(new THREE.PointsMaterial({ map: tPonto, size: 0.05, sizeAttenuation: true, color: new THREE.Color(2.6, 1.55, 0.5) }))); faiscas.frustumCulled = false; faiscas.visible = false; cena.add(faiscas);
  function solta() { const c = plano(), k = Math.max(0.25, c.h); tF = 0; fv.length = 0; for (let i = 0; i < NF; i++) { const a = Math.random() * 2 * PI, r = (0.20 + Math.random() * 0.22) * Math.min(1, k * 1.5); fp[i * 3] = Math.cos(a) * r; fp[i * 3 + 1] = c.y - k * 0.75 + Math.random() * k * 0.5; fp[i * 3 + 2] = Math.sin(a) * r; fv.push([Math.cos(a) * (0.1 + Math.random() * 0.5) * k, (0.7 + Math.random() * 1.5) * k, Math.sin(a) * (0.1 + Math.random() * 0.5) * k, Math.random() * 6]); } faiscas.material.size = 0.02 + 0.03 * k; faiscas.visible = true; }
  // facho da lanterna escolhida: cascas de cone (luz no ar) + brilho na lente; a luz de recorte fria vira a luz dela
  function acender() {
    if (!bn || !bn.luzGrupo || !bn.novo) return; const it = J.peca('lanterna', id), cl = new THREE.Color(it.luz).convertSRGBToLinear(), forte = cl.clone().multiply(cl).lerp(cl, 0.4), g = new THREE.Group(), c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,.62)'); gr.addColorStop(0.25, 'rgba(255,255,255,.26)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 128); const tx = new THREE.CanvasTexture(c), mats = [];
    for (let k = 0; k < 7; k++) { const f = (k + 0.6) / 7, ge = new THREE.CylinderGeometry(0.50 * f, 0.026 * f, 2.1, 40, 1, true); ge.rotateX(PI / 2); ge.translate(0, 0, 1.05); const m = marca(new THREE.MeshBasicMaterial({ map: tx, color: forte.clone().multiplyScalar(0.62 * (it.forca || 1) * (1 - 0.5 * f)), side: THREE.DoubleSide })); mats.push(m); g.add(new THREE.Mesh(ge, m)); }
    const b = new THREE.Sprite(marca(new THREE.SpriteMaterial({ map: tBrilho, color: forte.clone().multiplyScalar(1.7) }))); b.scale.setScalar(0.42); mats.push(b.material); g.add(b); bn.luzGrupo.add(g); g.position.z = 0.15; feixe = { g, mats, t: 0, cor: cl, f: it.forca || 1 }; mats.forEach(m => { m.userData.c = m.color.clone(); });
  }
  // memoria da placa: cada prova cria malhas novas; quem sai do tablado devolve as suas (as que forem de uso comum voltam sozinhas quando precisar)
  let meus = [], arteDe = null; const contaGeo = () => { const g = new THREE.BufferGeometry(); return g.id; };
  function guardar(raiz, n0) { const v = new Set(); raiz.traverse(x => { if (x.geometry && x.geometry.id > n0) v.add(x.geometry); if (x.skeleton) v.add(x.skeleton); }); meus = [...v]; }
  function esvaziar() { feixe = null; const FV = bn && bn.pele && bn.pele.formaAgora && bn.pele.formaAgora(); if (FV && FV.viva) { const st = J.pessoa.estado; FV.nomes.forEach(n => { const p = st.partes[n]; if (p) p.geo.dispose(); }); for (const k in st.idx) if (k.includes(FV.k)) st.idx[k].dispose(); J.forma.solta(FV); } if (bn) { cena.remove(bn.grupo); bn = null; } if (mon) { mon.destruir(); mon = null; } meus.forEach(g => { try { g.dispose(); } catch (e) {} }); meus = []; }
  function trocar(b, c) {
    ultimo = [b, c]; esvaziar(); const n0 = contaGeo(), veste = c === 'monstro' ? null : (b || o.boneco()).roupa; if (arteDe && arteDe !== veste && J.vestuario && J.vestuario.soltarArte) J.vestuario.soltarArte(arteDe); arteDe = veste;
    if (c === 'monstro') { mon = o.mudo(J.criarMonstro(cena, o.casa, (b || o.boneco()).monstro)); mon.fixo = true; mon.grupo.scale.setScalar(0.62); mon.ry = giro; guardar(mon.grupo, n0); o.corrigir(cena); return; }
    bn = J.criarBoneco(b || o.boneco(), { relaxado: c !== 'lanterna' }); bn.grupo.traverse(x => { if (x.isMesh) x.castShadow = true; }); bn.grupo.rotation.y = giro; cena.add(bn.grupo);
    altura = 1.78; if (!bn.novo) { bn.grupo.updateMatrixWorld(true); const cx = new THREE.Box3().setFromObject(bn.grupo); if (isFinite(cx.max.y)) altura = lim(cx.max.y, 0.6, 2.1); } else if (c === 'lanterna') acender(); else bn.semLanterna(true); // (so segura a lanterna quando o assunto e lanterna: maos livres para ajeitar a roupa)
    solto = bn.novo ? bn.bracos.map(B => [B.ombro, B.cot, B.mao].map(x => [x, x.quaternion.clone()])).flat() : []; guardar(bn.grupo, n0);
    o.corrigir(cena);
  }
  // chamado pela interface a cada escolha: enquadra ja; o personagem troca no escuro do pisca
  // (pl: so o "Construa personagem" manda: { y, h, l, g, alt, a, lz, x, fixa }. Nele a troca e na hora, sem a luz piscar)
  function previa(b, c, i, pl) {
    const k = c === 'monstro' ? 'm' + b.monstro : JSON.stringify(b) + (c === 'lanterna'), outro = c !== cat || (c === 'mt' && i !== id); if (outro) { zoom = 1; desce = 0; mexeu = false; } plEx = pl || null; cat = c; id = i; base = plano().g; if (outro || c !== 'mt') livre = 99; requestAnimationFrame(medir); if (k === chave) return; chave = k; if (!ultimo) { trocar(b, c); return; }
    const f = fila = [b, c]; f.ja = c === 'mt'; f.t = 0; f.ok = c === 'monstro' || !(J.pessoa && J.pessoa.preparar); if (!f.ok) { const pronto = () => { f.ok = true; }; try { J.pessoa.preparar(b).then(pronto, pronto); } catch (e) { pronto(); } } // (so apaga a luz quando a roupa ja chegou)
  }
  // o editor: muda o corpo no lugar enquanto a pessoa arrasta. fim: largou (as roupas soltas e as alcas se ajeitam). Devolve false quando ainda nao da (arquivo chegando)
  function moldar(b, fim) { if (!bn || !bn.formar || !ultimo || (fila && fila[1] !== 'mt')) return false; if (fila) { fila[0] = b; return true; } if (!bn.formar(b.forma || {})) return false; ultimo = [b, cat]; chave = JSON.stringify(b) + false; if (fim) { bn.pele.mudou(); o.corrigir(cena); } return true; }
  function abrir() { chave = ''; ultimo = null; primeira = true; escuro = 0; fila = null; giro = 0.35; roda = 9; vitrine.classList.remove('mexeu'); }
  function sair() { fila = null; escuro = 0; gesto = null; esvaziar(); ultimo = null; chave = ''; } // (nada fica na cena da loja enquanto se joga)
  const refazer = () => { if (ultimo && (bn || mon)) { trocar(ultimo[0], ultimo[1]); base = plano().g; } }; // chegou coisa nova da internet (corpo, texturas)
  const GESTO = { roupa: ['gola', 2.3], cabelo: ['cabelo', 2.2], tinta: ['cabelo', 2.2], chapeu: ['aba', 2.1], pele: ['pisca', 1.3], olho: ['pisca', 1.3], extra: ['olha', 2.4], skin: ['olha', 2.4], lanterna: ['liga', 0.9], mt: ['olha', 2.4] };
  function rosnar() { const S = J.cenaDavi && J.cenaDavi.sons; if (J.audio.ctx && S && S.rosna) S.rosna(null, 1.5, 0.9); }
  function festa(c, it, comprou) {
    if (fila) { setTimeout(() => festa(c, it, comprou), 160); return; } pulso = comprou ? 1 : 0.35; if (comprou) solta(); if (mon) { boca = comprou ? 1.9 : 1.2; rosnar(); if (comprou) roda = 0; return; }
    const g = it && it.tipo === 'garras' ? ['garras', 2.6] : it && it.tipo === 'cachecol' ? ['gola', 2.3] : GESTO[c]; gesto = g ? { n: g[0], d: g[1], t: 0 } : null; if (comprou && (c === 'roupa' || c === 'skin' || c === 'extra')) roda = 0;
  }
  const a1 = V(0, 0, 0), a2 = V(0, 0, 0), a3 = V(0, 0, 0), dir = (v, x, y, z) => v.set(x, y, z).applyQuaternion(bn.grupo.quaternion);
  function gesticular(dt) { // por cima da animacao de parado
    if (!gesto) return; gesto.t += dt; const q = gesto.t / gesto.d; if (q >= 1) { gesto = null; return; } const w = sv(q / 0.24) * sv((1 - q) / 0.26), n = gesto.n, T = bn.tronco, C = bn.cab;
    if (!bn.novo) { bn.grupo.position.y = n === 'olha' ? Math.abs(Math.sin(q * PI * 3)) * 0.05 * (1 - q) : 0; return; }
    if (n === 'gola') { const puxa = Math.sin(q * PI * 6) * 0.008; for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; T.updateWorldMatrix(true, false); T.localToWorld(a1.set(s * 0.128, 0.245 + puxa, 0.188)); bn.alcancar(i, a1, w, dir(a2, -s * 0.34, 0.92, -0.16), dir(a3, -s * 0.62, 0, -0.78), 0.66); } C.rotation.x += 0.20 * w; }
    else if (n === 'aba') { C.updateWorldMatrix(true, false); C.localToWorld(a1.set(0.150, -0.055, 0.165)); bn.alcancar(1, a1, w, dir(a2, -0.52, 0.84, -0.10), dir(a3, -0.75, -0.30, -0.55), 0.46); C.rotation.x += 0.10 * w; C.rotation.z -= 0.05 * w; }
    else if (n === 'cabelo') { const k = sv((q - 0.18) / 0.62); C.updateWorldMatrix(true, false); C.localToWorld(a1.set(0.066 + 0.030 * k, 0.098 + 0.030 * k, 0.168 - 0.130 * k)); bn.alcancar(1, a1, w, dir(a2, -0.46, 0.52 - 0.22 * k, -0.72), dir(a3, -0.45, -0.88, -0.10), 0.16); C.rotation.z -= 0.07 * w; C.rotation.x += 0.06 * w; }
    else if (n === 'olha') { bn.bracos.forEach((B, i) => { const s = i ? 1 : -1; B.ombro.rotation.z += s * 0.30 * w; B.ombro.rotation.x -= 0.18 * w; B.cot.rotation.x -= 0.42 * w; }); C.rotation.x += 0.34 * w * sv((0.72 - q) / 0.2); T.rotation.y += Math.sin(q * PI * 2) * 0.13 * w; }
    else if (n === 'garras') { const k = Math.sin(q * PI * 2.2) * 0.5; T.updateWorldMatrix(true, false); T.localToWorld(a1.set(0.17, 0.50, 0.27)); bn.alcancar(1, a1, w, dir(a2, -0.1, 0.96, 0.22), dir(a3, -0.55 + 0.5 * k, 0, -1), 0.10 + 0.18 * Math.max(0, k)); C.rotation.y += 0.22 * w; }
    else if (n === 'pisca') { const f = Math.max(0, 1 - Math.abs(q - 0.35) / 0.13); bn.olhos.forEach(e => e.piscar(f)); C.rotation.z += 0.06 * w; }
  }
  function olhar(t) { // a cabeca e os olhos procuram quem esta olhando (no computador seguem o mouse)
    const rel = volta(-giro), mira = cat === 'mt' && (mexeu || (plEx && plEx.fixa)) ? 0 : Math.abs(rel) < 1.9 ? rel : 0, dx = P.parado ? 0 : temMouse ? mx * 0.50 : Math.sin(t * 0.43) * 0.10, dy = P.parado ? 0 : temMouse ? my * 0.16 : Math.sin(t * 0.31) * 0.03, /* (parado: a pessoa esta puxando o rosto) */ vai = bn.novo ? 0.92 : 0.28; bn.cab.rotation.y = lim(mira * 0.72 + dx, -vai, vai); bn.cab.rotation.x = bn.novo ? dy : 0; if (bn.olhos && bn.novo) bn.olhos.forEach(e => e.olhar(lim(mira * 0.28 + dx * 0.4 + Math.sin(t * 1.13) * 0.03, -0.42, 0.42), -dy * 0.6));
  }
  let cabS = 0, clar = 0.88; const wp = V(0, 0, 0), wq = new THREE.Quaternion(), wd = V(0, 0, 0);
  let atraso = 0, tAntes = 0;
  function quadro(dt, t, w, h) {
    if (P.parado === 2) atraso += t - tAntes; tAntes = t; t -= atraso; // (com o dedo numa bolinha do "Puxar" o personagem fica parado de vez: nem respira nem pisca)
    // troca de roupa: a luz da loja falha por um instante e ele aparece vestido
    if (fila && fila.ja) { if (fila.ok || (fila.t += dt) > 6) { const f = fila; fila = null; trocar(f[0], f[1]); } escuro = Math.max(0, escuro - dt / 0.26); } else if (fila && (fila.ok || (fila.t += dt) > 1.6)) { escuro = Math.min(1, escuro + dt / 0.10); if (escuro >= 1) { trocar(fila[0], fila[1]); fila = null; if (gesto) gesto = null; if (mon) { boca = 1.3; rosnar(); } } } else escuro = Math.max(0, escuro - dt / 0.26); P.brilho = 1 - 0.95 * sv(escuro);
    const p = plano(), k = primeira ? 1 : 1 - Math.exp(-dt * 5.2); if (primeira) medir();
    livre += dt; if (livre > 5 && !arrasta.size && !(cat === 'mt' && mexeu)) { if (Math.abs(vel) < 0.002) { const alvo = base + (P.parado ? 0 : Math.sin(t * 0.42) * p.a); giro += volta(alvo - giro) * (primeira ? 1 : 1 - Math.exp(-dt * 2.6)); } } if (!arrasta.size) { vel *= Math.pow(0.02, dt); giro += vel; }
    roda += dt; const extra = roda < 1.5 ? sv(roda / 1.5) * 2 * PI : 0, g = giro + extra;
    if (bn) {
      bn.grupo.rotation.y = g; bn.grupo.position.y = 0; solto.forEach(q => q[0].quaternion.copy(q[1])); bn.animar(t * 1.5, 0, false, { t }); if (cat !== 'lanterna' && bn.novo && bn.fecharMao) bn.fecharMao(0, 0.26 + 0.03 * Math.sin(t * 0.6)); if (bn.cab) { olhar(t); cabS += (bn.cab.rotation.y - cabS) * (1 - Math.exp(-dt * 5)); bn.cab.rotation.y = cabS; } gesticular(dt);
    } else if (mon) { boca = Math.max(0, boca - dt); mon.estado = boca > 0 ? 'cacando' : 'ouvindo'; mon.ry = g; mon.animar(dt, t, true); }
    // luzes: brilho da compra e a lanterna acesa
    pulso = Math.max(0, pulso - dt / 1.1); const pu = sv(pulso); clar += ((p.lz || 0.88) - clar) * k; L.luzLoja.intensity = guarda.chave * clar * (1 + 0.7 * pu) * (feixe ? 0.62 : 1); L.preenche.intensity = guarda.fraca * (1 + Math.max((0.88 - clar) * 3.4, (clar - 0.88) * 1.6)); const perto = lim((0.88 - clar) / 0.30, 0, 1); L.luzLoja.position.set(1.55 + 0.95 * perto, 3.05 - 0.35 * perto, 2.9 - 1.0 * perto); L.recorte.intensity = guarda.quente * (1 + 1.1 * pu) * (feixe ? 0.7 : 1);
    const f = L.recorteFrio; if (feixe && bn) { feixe.t += dt; const te = feixe.t, liga = te < 0.35 ? 0 : te < 0.42 ? 1 : te < 0.50 ? 0.15 : 1; if (gesto && gesto.n === 'liga' && gesto.t < 0.3) feixe.t = 0.2; feixe.mats.forEach(m => { m.color.copy(m.userData.c).multiplyScalar(liga); }); feixe.g.getWorldPosition(wp); feixe.g.getWorldQuaternion(wq); wd.set(0, 0, 1).applyQuaternion(wq); f.position.copy(wp); f.target.position.copy(wp).addScaledVector(wd, 2); f.color.copy(feixe.cor); f.angle = 0.34; f.intensity = 5 * feixe.f * liga; }
    else { f.position.copy(guarda.pos); f.target.position.copy(guarda.alvo); f.color.copy(guarda.cor); f.angle = guarda.ang; f.intensity = guarda.f * (1 + 1.1 * pu); }
    if (tF < 1.7) { tF += dt; for (let i = 0; i < NF; i++) { const q = fv[i], m = i * 3; q[1] -= 1.5 * dt; fp[m] += (q[0] + Math.sin(tF * 7 + q[3]) * 0.08) * dt; fp[m + 1] += q[1] * dt; fp[m + 2] += (q[2] + Math.cos(tF * 7 + q[3]) * 0.08) * dt; } gF.attributes.position.needsUpdate = true; const v = 1 - sv(tF / 1.7); faiscas.material.color.setRGB(2.6 * v, 1.55 * v, 0.5 * v); } else faiscas.visible = false;
    // camera: chega perto da parte do corpo de que se fala, com a ficha do lado (ou embaixo)
    const T2 = Math.tan(camera.fov * GR / 2), ay = Math.max(0.3, 1 - area.B - area.T), ax = Math.max(0.3, 1 - area.L - area.R), alvoY = lim(p.y + desce, 0.12, Math.max(0.9, altura)); F.y += (alvoY - F.y) * k; F.h += (p.h * zoom - F.h) * k; F.l += (p.l * zoom - F.l) * k; F.alt += (p.alt - F.alt) * k; F.cy += (ay - F.cy) * k; F.cx += (ax - F.cx) * k; F.dx += ((area.L - area.R) / 2 - F.dx) * k; F.x += ((p.x || 0) - F.x) * k; F.dy += ((area.T - area.B) / 2 - F.dy) * k; primeira = false;
    camera.aspect = w / h; if (P.cam) { const c = P.cam; camera.clearViewOffset(); camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); camera.updateProjectionMatrix(); return; }
    const d = Math.max(F.h / T2 / F.cy, F.l / (T2 * camera.aspect) / F.cx), mv = temMouse && !P.parado, az = mv ? mx * 0.035 : 0, el = F.alt + (mv ? -my * 0.02 : 0); camera.near = lim(d * 0.12, 0.03, 0.1); camera.position.set(F.x + Math.sin(az) * d, Math.max(0.1, F.y + Math.sin(el) * d), Math.cos(az) * Math.cos(el) * d); camera.lookAt(F.x, F.y, 0); camera.setViewOffset(w, h, -F.dx * w, -F.dy * h, w, h); espelhar(k); if (P.depois) P.depois(camera, w, h);
  }
  // o espelho acompanha a camera: sempre reflete quem esta no tablado
  const eP = V(0, 0, 0), eA = V(0, 0, 0), eB = V(0, 0, 0);
  function espelhar(k) { const e = o.movel; if (!e) return; if (e.userData.ry0 === undefined) e.userData.ry0 = e.rotation.y; e.getWorldPosition(eP); eA.copy(camera.position).sub(eP).setY(0).normalize(); eB.set(0, 0, 0).sub(eP).setY(0).normalize(); eA.add(eB); const a = e.userData.ry0 + lim(volta(Math.atan2(eA.x, eA.z) - e.userData.ry0), -0.5, 0.5); e.rotation.y += (a - e.rotation.y) * k; }
  // dedo/mouse: gira, sobe e desce, aproxima com dois dedos ou a roda; toque duplo volta ao normal; toque no monstro = rosnado
  const arrasta = new Map(); let pinca = 0, toque = 0, andou = 0;
  vitrine.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; arrasta.set(e.pointerId, [e.clientX, e.clientY]); try { vitrine.setPointerCapture(e.pointerId); } catch (x) {} andou = 0; if (arrasta.size === 2) { const a = [...arrasta.values()]; pinca = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); } });
  vitrine.addEventListener('pointermove', e => {
    const q = arrasta.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; andou += Math.abs(dx) + Math.abs(dy); if (andou > 12) { vitrine.classList.add('mexeu'); mexeu = true; }
    if (arrasta.size >= 2) { const a = [...arrasta.values()], d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinca > 0 && d > 0) zoom = lim(zoom * pinca / d, 0.35, 1.5); pinca = d; livre = 0; return; } vel = dx * 0.010; giro += vel; livre = 0; desce = lim(desce + dy * 0.0022 * Math.min(1, F.h), -1.2, 1.0);
  });
  const larga = e => { arrasta.delete(e.pointerId); if (arrasta.size < 2) pinca = 0; if (e.type === 'pointerup' && andou < 8 && !e.target.closest('button')) { const n = performance.now(); if (n - toque < 330) { zoom = 1; desce = 0; livre = 99; mexeu = false; } else if (mon) { boca = 1.4; rosnar(); } else if (!gesto && !fila) gesto = { n: 'pisca', d: 1.3, t: 0 }; toque = n; } };
  vitrine.addEventListener('pointerup', larga); vitrine.addEventListener('pointercancel', larga);
  vitrine.addEventListener('wheel', e => { e.preventDefault(); zoom = lim(zoom * Math.exp(e.deltaY * 0.0012), 0.35, 1.5); vitrine.classList.add('mexeu'); }, { passive: false });
  if (!J.mobile) addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; temMouse = true; mx = lim(e.clientX / innerWidth * 2 - 0.7, -1, 1.3); my = lim(e.clientY / innerHeight * 2 - 0.8, -1, 1); });
  J.palcoLoja = P; Object.defineProperties(P, Object.getOwnPropertyDescriptors({ arg: o, trocar, previa, moldar, abrir, sair, refazer, festa, quadro, medir, get bn() { return bn; }, get mon() { return mon; }, get ocupado() { return !!(bn || mon); }, girar(v) { giro = v; vel = 0; livre = 0; }, get estado() { return { cat, id, giro, zoom, escuro, gesto, F, area, fila: !!fila }; } })); return P;
};
