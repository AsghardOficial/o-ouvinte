#!/bin/bash
# Revisa os atos pedidos em paralelo (com o servidor da pasta duelo ligado em 8123):  bash revisar.sh torre tempestade ...
AQUI=$(cd "$(dirname "$0")" && pwd); export PW=${PW:-$(npm root -g)/playwright}
for a in "$@"; do timeout "${LIMITE:-110}" node "$AQUI/revisar.mjs" "$a" "${FPS:-60}" & done; wait
