# Laboratório do Caos

Parquinho de física em pixel art com um boneco branco numa sala de teste. O jogo inteiro é o arquivo `index.html`: abre no navegador, sem internet.

## Como jogar
- Toque em **JOGAR** e toque na cena para usar o item da vez.
- O quadrado grande embaixo, à esquerda, abre o menu: **ITENS** (objetos, poderes, bonecos e busca), **MUNDO** (mapas, clima e limpar) e **OPÇÕES**.
- Ao lado dele: mão (segure e arraste), borracha e recomeçar. À direita: tamanho ou girar.
- Em cima: pausa, velocidade, **CURAR**, **LIMPAR**, desfazer, menu e **CAOS** (um acontecimento sorteado).
- Nas salas do laboratório, toque no botão da parede para ligar a máquina.

## Para mexer no código
Edite os arquivos em `fontes/` (não o `index.html`) e rode `python3 montar.py`.
- Testes: `node testes/elementos.mjs`, `node testes/corpos.mjs`, `node testes/boneco.mjs 1` (também `2` e `3`), `node testes/salas.mjs`, `node testes/caos.mjs`, `node testes/tudo.mjs todos 0 1`.
- As salas do laboratório têm miniatura desenhada (`mini`). Mudou outro mapa? `node ferramentas/capas.mjs` refaz as fotos; rode `montar.py` de novo.
