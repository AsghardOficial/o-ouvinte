#!/bin/bash
# Fotografa paginas de teste em paralelo:  bash fotos.sh saida1 LARGxALT 'consulta1' [saida2 LARGxALT 'consulta2' ...]
# Antes, na pasta duelo:  python3 -m http.server 8123     PAG = pagina de teste, PASTA = onde salvar
AQUI=$(cd "$(dirname "$0")" && pwd); export NODE_PATH=$(npm root -g); PASTA=${PASTA:-$AQUI/fotos}; PAG=${PAG:-ferramentas/filme.html}; mkdir -p "$PASTA"
while [ $# -gt 2 ]; do timeout "${LIMITE:-58}" node "$AQUI/foto.mjs" "http://localhost:8123/$PAG?$3" "$PASTA/$1.png" "${2%x*}" "${2#*x}" & shift 3; done
wait
