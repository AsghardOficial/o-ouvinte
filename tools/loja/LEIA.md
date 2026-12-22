# Fotos da loja

Cada item da loja tem uma foto 3D feita com os modelos do proprio jogo.

1. `cabine.js` monta o estudio de fotos dentro da pagina do jogo (`window.CB`): luz, fio de cabide, enquadramento automatico.
2. `lista_fotos.py <categoria> [ids]` escreve a lista de fotos; `foto_item.js` tira cada uma (rodam num navegador com Playwright).
3. `moeda.js` faz a foto da moeda.
4. `monta_fotos.py <pasta com os PNG>` junta tudo em `assets/loja/*.webp` (nitidas) e em `motor/39_loja_dados.js` (pequenas, dentro do jogo).

Item novo na loja: tirar a foto, rodar o passo 4 e depois `tools/montar_motor.py`.
Sem foto, a loja mostra o desenho antigo.
