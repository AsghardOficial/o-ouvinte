# Tela de carregar (o rádio)

1. `python3 texturas.py` (com `RADIO=<pasta de trabalho>`) desenha o mostrador, o tecido e o olho mágico e copia as letras.
2. `sh final.sh <pasta de trabalho>` manda o Blender fazer as quatro imagens (`cena.py`).
3. `python3 tools/telas/radio/tela.py <pasta de trabalho>` aperta as imagens e escreve o bloco entre
   `<!-- RADIO: inicio -->` e `<!-- RADIO: fim -->` do `index.html` (o texto da tela fica em `tela.html`).

`monstro.npz` é o vulto do corredor (tirado do próprio jogo) e `familia.webp` o retrato dos Moura (pessoas inventadas, feitas em 3D).
