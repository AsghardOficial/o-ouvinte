# O Silêncio e o Sino

Batalha 3D de dez minutos entre dois lutadores originais: **Breu** (ninja de tinta) e **Bronze** (monge dos sinos).
Tudo é desenhado ao vivo no navegador com Three.js. Não é vídeo gravado: dá para pausar e girar a câmera.

## Como abrir

O filme precisa de um servidor local (abrir o `index.html` com dois cliques não funciona, o navegador bloqueia).

1. Abra um terminal **dentro desta pasta** (`duelo`).
2. Rode `python3 -m http.server 8123` (ou `npx serve -l 8123`).
3. Abra `http://localhost:8123` no Chrome, Edge, Firefox ou Safari.
4. Clique em **Começar**.

Se ficar pesado: **Ajustes** → **Qualidade da imagem** → **Leve**.

## Onde fica cada coisa

| Pasta ou arquivo | O que tem |
|---|---|
| `index.html`, `estilo.css`, `js/cinema.js` | a página: capa, controles, capítulos e ajustes |
| `js/atos/` | o roteiro de cada capítulo: golpes, câmeras, falas e efeitos, segundo a segundo |
| `js/cenarios/` | lago, bambuzal, mundo de papel, torre, tempestade e eclipse |
| `js/lutador.js`, `js/rig.js` | esqueleto, movimento, pés no chão, mãos no alvo |
| `js/golpes.js` | as poses e os golpes dos dois |
| `js/pano.js` | física dos panos e das caudas |
| `js/efeitos.js`, `js/motor.js` | tinta, som visível, faíscas, luz, foco e cor |
| `dados/` | os modelos 3D já prontos (Breu, Bronze e a serpente) |
| `som/` | a trilha com música e efeitos, e a narração |
| `ferramentas/` | programas usados para esculpir, compor e revisar o filme (não são precisos para assistir) |
| `licencas/` | licenças do Three.js e das letras |

## Para mexer

- Mudou um golpe ou uma câmera: edite o arquivo do capítulo em `js/atos/` e recarregue a página.
- Não mude a **duração** das cenas sem refazer a trilha: música e efeitos estão presos ao segundo do filme.
- Conferir duração, sons e cortes: `node --experimental-default-type=module ferramentas/roteiro.mjs`.
