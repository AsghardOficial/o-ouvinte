# Trapinho: a oficina do caos

Parquinho de física em pixel art com um boneco de pano. O jogo inteiro é o arquivo `index.html`: abre no navegador, sem internet.

## Como jogar
- Toque em **JOGAR**, escolha algo na gaveta e toque na cena.
- **Mão**: segure e arraste o boneco. Dois dedos: aproximar e mover a tela.
- Em cima: pausa, câmera lenta, costurar (conserta o boneco), desfazer e **Menu** (Mapas, Bonecos, Caderno, Clima, Limpar, Ajustes, Como jogar).

## Para mexer no código
Edite os arquivos em `fontes/` (não o `index.html`) e rode `python3 montar.py`.
- Testes: `node testes/elementos.mjs`, `node testes/corpos.mjs`, `node testes/boneco.mjs 1` (também `2` e `3`), `node testes/tudo.mjs todos 0 1`.
- Mudou um mapa? `node ferramentas/capas.mjs` refaz as miniaturas; rode `montar.py` de novo.
